const express = require("express"), path = require("path"), crypto = require("crypto"), fs = require("fs"), nodemailer = require("nodemailer"), vm = require("vm");
const db = require("./db"), S = require("./settings");
const app = express();
app.set("trust proxy", "loopback");   // behind Caddy/Nginx on the same server: use the real visitor IP (needed for the login lockout)
app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));
app.use((req, res, next) => { res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" }); next(); });

// ---- static website (never serve server code, database or config files)
const BLOCK = /^\/(server|data|node_modules)(\/|$)|^\/(package|readme-backend)|\/\./i;
const ALLOW = /\.(html|css|js|png|jpe?g|webp|gif|svg|ico|mp4|webm|woff2?|txt)$/i;
app.use((req, res, next) => {
  let p; try { p = decodeURIComponent(req.path).replace(/\\/g, "/"); } catch { return res.status(400).end(); }
  if (p === "/" || p.startsWith("/api/")) return next();
  if (BLOCK.test(p) || !ALLOW.test(p)) return res.status(404).end();
  next();
});
app.use(express.static(path.join(__dirname, ".."), { dotfiles: "deny" }));

// ---- helpers
const t = (v, n) => String(v ?? "").trim().slice(0, n);
const emailOk = e => /^\S+@\S+\.\S+$/.test(e);
const hits = new Map();
const limit = (req, res, next) => {
  const now = Date.now(), a = (hits.get(req.ip) || []).filter(x => now - x < 3600e3);
  if (a.length >= S.MAX_SUBMISSIONS_PER_HOUR) return res.status(429).json({ error: "Too many submissions. Please try again later." });
  a.push(now); hits.set(req.ip, a); next();
};
// ---- admin login: email + password, kept in an HttpOnly session cookie
const ADMIN_FILE = path.join(__dirname, "..", "data", "admin.json"), SESSION_MS = 8 * 3600e3;
const sha = x => crypto.createHash("sha256").update(x).digest("hex");
const cookies = req => Object.fromEntries((req.headers.cookie || "").split(";").map(c => c.trim().split(/=(.*)/s)).filter(x => x[0]).map(x => [x[0], x[1] || ""]));
function adminAccount() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH) { const [salt, hash] = process.env.ADMIN_PASSWORD_HASH.split(":"); return { email: process.env.ADMIN_EMAIL.toLowerCase(), salt, hash }; }
  try { return JSON.parse(fs.readFileSync(ADMIN_FILE, "utf8")); } catch { return null; }
}
function passwordOk(acc, password) {
  const h = crypto.scryptSync(String(password), acc ? acc.salt : "00".repeat(16), 64);      // always hash, so timing does not reveal anything
  return !!acc && crypto.timingSafeEqual(h, Buffer.from(acc.hash, "hex"));
}
const admin = (req, res, next) => {
  const tok = cookies(req).slayer_admin, s = tok && db.prepare("SELECT * FROM sessions WHERE token_hash=? AND expires>?").get(sha(tok), Date.now());
  if (!s) return res.status(401).json({ error: "Please log in." });
  if (req.method !== "GET" && req.get("x-requested-with") !== "slayer-admin") return res.status(403).json({ error: "Bad request." });
  req.adminEmail = s.email; next();
};
const fails = new Map();
app.post("/api/admin/login", async (req, res) => {
  const now = Date.now(), a = (fails.get(req.ip) || []).filter(x => now - x < 15 * 60e3);
  if (a.length >= 5) return res.status(429).json({ error: "Too many failed attempts. Try again in 15 minutes." });
  const acc = adminAccount(), email = t(req.body.email, 150).toLowerCase(), ok = passwordOk(acc, req.body.password ?? "");
  if (!acc || email !== acc.email || !ok) { a.push(now); fails.set(req.ip, a); await new Promise(r => setTimeout(r, 600)); return res.status(401).json({ error: "Wrong email or password." }); }
  fails.delete(req.ip);
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires < ?").run(now);
  db.prepare("INSERT INTO sessions(token_hash,email,expires) VALUES(?,?,?)").run(sha(token), acc.email, now + SESSION_MS);
  res.set("Set-Cookie", `slayer_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${req.secure || req.get("x-forwarded-proto") === "https" ? "; Secure" : ""}`);
  res.json({ ok: true, email: acc.email });
});
app.post("/api/admin/logout", (req, res) => {
  const tok = cookies(req).slayer_admin; if (tok) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(sha(tok));
  res.set("Set-Cookie", "slayer_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"); res.json({ ok: true });
});
app.post("/api/admin/account", admin, (req, res) => {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH) return res.status(400).json({ error: "This account is set in the server settings and cannot be changed here." });
  const acc = adminAccount(), b = req.body;
  if (!acc || !passwordOk(acc, b.currentPassword ?? "")) return res.status(403).json({ error: "Current password is wrong." });
  const email = t(b.email, 150).toLowerCase() || acc.email; if (!emailOk(email)) return res.status(400).json({ error: "Enter a valid email address." });
  let { salt, hash } = acc;
  if (b.newPassword) {
    if (String(b.newPassword).length < 10) return res.status(400).json({ error: "New password must be at least 10 characters." });
    if (b.newPassword !== b.repeatPassword) return res.status(400).json({ error: "The new passwords do not match." });
    salt = crypto.randomBytes(16).toString("hex"); hash = crypto.scryptSync(String(b.newPassword), salt, 64).toString("hex");
  } else if (email === acc.email) return res.status(400).json({ error: "Nothing to change." });
  fs.writeFileSync(ADMIN_FILE, JSON.stringify({ email, salt, hash }), { mode: 0o600 });
  const me = sha(cookies(req).slayer_admin);                                        // keep this login, sign out every other one
  db.prepare("DELETE FROM sessions WHERE token_hash != ?").run(me); db.prepare("UPDATE sessions SET email=? WHERE token_hash=?").run(email, me);
  res.json({ ok: true, email });
});
// ---- forgot password: a one-time link (valid 30 min) is emailed to the admin email
const SITE_URL = (S.SITE_URL || process.env.SITE_URL || "http://localhost:" + S.PORT).replace(/\/$/, "");
async function sendResetMail(to, link) {
  const tr = getTransport(), M = S.MAIL; if (!tr) return { status: "not_configured" };
  const text = `Hello,\n\nSomeone asked to reset the admin password for ${M.FROM_NAME}. Open this link within 30 minutes to choose a new password:\n\n${link}\n\nIf this was not you, ignore this email. Your password stays the same.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#12264B;line-height:1.6"><div style="border-top:4px solid #2789E8;padding:20px 0 6px"><h2 style="margin:0;color:#071638">Reset your admin password</h2></div>
    <p>Someone asked to reset the admin password for <b>${esc(M.FROM_NAME)}</b>. This link works for <b>30 minutes</b> and only once.</p>
    <p><a href="${esc(link)}" style="display:inline-block;background:#071638;color:#fff;padding:12px 22px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
    <p style="font-size:13px;color:#506784">If this was not you, ignore this email. Your password stays the same.</p></div>`;
  try {
    await tr.sendMail({ from: { name: M.FROM_NAME, address: M.FROM_EMAIL || M.USER || "noreply@localhost.test" }, to, subject: `Reset your ${M.FROM_NAME} admin password`, text, html });
    if (M.TEST_MODE) console.log(`\n[TEST MODE - email not really sent]\nTo: ${to}\n\n${text}\n`);
    return { status: "sent" };
  } catch (e) { console.error("Mail error:", e.message); return { status: "failed", error: e.message }; }
}
const resetHits = new Map();
app.post("/api/admin/forgot", (req, res) => {
  const now = Date.now(), a = (resetHits.get(req.ip) || []).filter(x => now - x < 3600e3);
  if (a.length >= 3) return res.status(429).json({ error: "Too many requests. Please try again in an hour." });
  a.push(now); resetHits.set(req.ip, a);
  const acc = adminAccount(), email = t(req.body.email, 150).toLowerCase();
  if (acc && email === acc.email && !process.env.ADMIN_PASSWORD_HASH) {
    const token = crypto.randomBytes(32).toString("hex"), link = `${SITE_URL}/admin.html#reset=${token}`;
    db.prepare("DELETE FROM resets").run(); db.prepare("INSERT INTO resets(token_hash,expires) VALUES(?,?)").run(sha(token), now + 30 * 60e3);
    sendResetMail(acc.email, link).then(r => { if (r.status !== "sent" && r.status !== "ok") console.log(`\n[PASSWORD RESET] The email could not be sent (${r.status}). Open this link within 30 minutes:\n${link}\n`); });
  }
  res.json({ ok: true, message: "If that email belongs to the admin account, a reset link has been sent. It works for 30 minutes." });     // same answer either way
});
app.post("/api/admin/reset", (req, res) => {
  const b = req.body, tok = String(b.token || ""), now = Date.now();
  const row = /^[0-9a-f]{64}$/.test(tok) && db.prepare("SELECT 1 FROM resets WHERE token_hash=? AND expires>?").get(sha(tok), now);
  if (!row) return res.status(400).json({ error: "This reset link is invalid or has expired. Please request a new one." });
  const np = String(b.newPassword || ""), acc = adminAccount();
  if (!acc) return res.status(400).json({ error: "No admin account found." });
  if (np.length < 10) return res.status(400).json({ error: "New password must be at least 10 characters." });
  if (np !== b.repeatPassword) return res.status(400).json({ error: "The two passwords do not match." });
  const salt = crypto.randomBytes(16).toString("hex"), hash = crypto.scryptSync(np, salt, 64).toString("hex");
  fs.writeFileSync(ADMIN_FILE, JSON.stringify({ email: acc.email, salt, hash }), { mode: 0o600 });
  db.prepare("DELETE FROM resets").run(); db.prepare("DELETE FROM sessions").run(); fails.clear();
  res.json({ ok: true });
});
app.get("/api/admin/me", admin, (req, res) => res.json({ email: req.adminEmail }));

// ---- public API
app.post("/api/recruitment", limit, (req, res) => {
  const d = { name: t(req.body.name, 100), ign: t(req.body.ign, 100), email: t(req.body.email, 150), role: t(req.body.role, 60), experience: t(req.body.exp ?? req.body.experience, 2000) };
  if (!d.name || !d.ign || !emailOk(d.email) || !d.role || !d.experience) return res.status(400).json({ error: "Please fill in all fields with valid values." });
  db.prepare("INSERT INTO applications(name,ign,email,role,experience) VALUES(@name,@ign,@email,@role,@experience)").run(d);
  res.json({ message: "Application received. We will contact you by email." });
});
app.post("/api/contact", limit, (req, res) => {
  const d = { name: t(req.body.name, 100), email: t(req.body.email, 150), subject: t(req.body.subject, 150), message: t(req.body.message, 3000) };
  if (!d.name || !emailOk(d.email) || !d.subject || !d.message) return res.status(400).json({ error: "Please fill in all fields with valid values." });
  db.prepare("INSERT INTO messages(name,email,subject,message) VALUES(@name,@email,@subject,@message)").run(d);
  res.json({ message: "Message received. Thank you for contacting us." });
});
const toPlayer = r => ({ id: r.id, name: r.name, role: r.role, img: r.img || "assets/images/single-player.png", profileImg: r.profile_img || undefined,
  page: "player.html?id=" + encodeURIComponent(r.id), uid: r.uid, realName: r.real_name, quote: r.quote, city: r.city, state: r.state, bio: "",
  social: { instagram: r.instagram || "", youtube: r.youtube || "" }, stats: [["Matches", r.matches || "—"], ["K/D", r.kd || "—"], ["Win rate", r.win_rate || "—"]] });
app.get("/api/players", (req, res) => res.json(db.prepare("SELECT * FROM players ORDER BY sort, name").all().map(toPlayer)));

// ---- admin API (needs an admin login)
app.get("/api/admin/applications", admin, (q, res) => res.json(db.prepare("SELECT * FROM applications ORDER BY id DESC").all()));
// ---- selection email
const esc = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let smtp = null;
const getTransport = () => {
  const M = S.MAIL;
  if (M.TEST_MODE) return nodemailer.createTransport({ jsonTransport: true });
  if (!M.USER || !M.PASS) return null;
  return smtp || (smtp = nodemailer.createTransport({ host: M.HOST, port: M.PORT, secure: M.SECURE, auth: { user: M.USER, pass: M.PASS } }));
};
let DISCORD = ""; try { DISCORD = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "config.js"), "utf8") + "\n;SITE_CONFIG", {}).social.discord || ""; } catch (e) {}
async function sendAcceptedMail(a) {
  const tr = getTransport(), M = S.MAIL; if (!tr) return { status: "not_configured" };
  const subject = `You are selected for trials - ${M.FROM_NAME}`;
  const text = `Hello ${a.name},\n\nCongratulations! After reviewing your application for the ${a.role} role, we are pleased to inform you that you have been selected for trials with ${M.FROM_NAME}.\n\n${M.TRIAL_MESSAGE}\n` +
    (DISCORD ? `\nPlease join our Discord server so we can reach you: ${DISCORD}\n` : "") + `\nIf you have any questions, simply reply to this email.\n\nBest regards,\nTeam ${M.FROM_NAME}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#12264B;line-height:1.6">
    <div style="border-top:4px solid #2789E8;padding:24px 0 8px"><h2 style="margin:0;color:#071638">You are selected for trials</h2></div>
    <p>Hello ${esc(a.name)},</p>
    <p><b>Congratulations!</b> After reviewing your application for the <b>${esc(a.role)}</b> role, we are pleased to inform you that you have been selected for trials with <b>${esc(M.FROM_NAME)}</b>.</p>
    <p>${esc(M.TRIAL_MESSAGE)}</p>
    ${DISCORD ? `<p>Please join our Discord server so we can reach you: <a href="${esc(DISCORD)}">${esc(DISCORD)}</a></p>` : ""}
    <p>If you have any questions, simply reply to this email.</p>
    <p>Best regards,<br><b>Team ${esc(M.FROM_NAME)}</b></p></div>`;
  try {
    const info = await tr.sendMail({ from: { name: M.FROM_NAME, address: M.FROM_EMAIL || M.USER || "noreply@localhost.test" }, replyTo: M.REPLY_TO || undefined, to: a.email, subject, text, html });
    if (M.TEST_MODE) console.log(`\n[TEST MODE - email not really sent]\nTo: ${a.email}\nSubject: ${subject}\n\n${text}\n`);
    return { status: "sent" };
  } catch (e) { console.error("Mail error:", e.message); return { status: "failed", error: e.message }; }
}

app.patch("/api/admin/applications/:id", admin, async (req, res) => {
  const s = t(req.body.status, 20); if (!["new", "reviewing", "accepted", "rejected"].includes(s)) return res.status(400).json({ error: "Bad status." });
  const a = db.prepare("SELECT * FROM applications WHERE id=?").get(req.params.id); if (!a) return res.status(404).json({ error: "Not found." });
  db.prepare("UPDATE applications SET status=? WHERE id=?").run(s, a.id);
  let mail = null;
  if (s === "accepted") {
    if (a.accepted_mail_at) mail = { status: "already_sent" };
    else { mail = await sendAcceptedMail(a); if (mail.status === "sent") db.prepare("UPDATE applications SET accepted_mail_at=CURRENT_TIMESTAMP WHERE id=?").run(a.id); }
  }
  res.json({ ok: true, mail });
});
app.delete("/api/admin/applications/:id", admin, (req, res) => { db.prepare("DELETE FROM applications WHERE id=?").run(req.params.id); res.json({ ok: true }); });
app.get("/api/admin/messages", admin, (q, res) => res.json(db.prepare("SELECT * FROM messages ORDER BY id DESC").all()));
app.delete("/api/admin/messages/:id", admin, (req, res) => { db.prepare("DELETE FROM messages WHERE id=?").run(req.params.id); res.json({ ok: true }); });
app.get("/api/admin/players", admin, (q, res) => res.json(db.prepare("SELECT * FROM players ORDER BY sort, name").all()));
app.put("/api/admin/players/:id", admin, (req, res) => {
  const id = req.params.id.toLowerCase(); if (!/^[a-z0-9-]{2,40}$/.test(id)) return res.status(400).json({ error: "id: 2-40 chars, a-z 0-9 and - only." });
  const b = req.body, d = { id, name: t(b.name, 60), role: t(b.role, 60), img: t(b.img, 200), profile_img: t(b.profile_img, 200), uid: t(b.uid, 40), real_name: t(b.real_name, 80),
    quote: t(b.quote, 200), city: t(b.city, 60), state: t(b.state, 60), instagram: t(b.instagram, 300), youtube: t(b.youtube, 300), matches: t(b.matches, 20), kd: t(b.kd, 20), win_rate: t(b.win_rate, 20), sort: parseInt(b.sort) || 0 };
  if (!d.name || !d.role) return res.status(400).json({ error: "Name and role are required." });
  db.prepare("INSERT OR REPLACE INTO players(id,name,role,img,profile_img,uid,real_name,quote,city,state,instagram,youtube,matches,kd,win_rate,sort) VALUES(@id,@name,@role,@img,@profile_img,@uid,@real_name,@quote,@city,@state,@instagram,@youtube,@matches,@kd,@win_rate,@sort)").run(d);
  res.json({ ok: true });
});
app.post("/api/admin/players-order", admin, (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String).slice(0, 200) : [];
  const up = db.prepare("UPDATE players SET sort=? WHERE id=?");
  db.transaction(() => ids.forEach((id, i) => up.run(i, id)))();
  res.json({ ok: true });
});
app.delete("/api/admin/players/:id", admin, (req, res) => { db.prepare("DELETE FROM players WHERE id=?").run(req.params.id); res.json({ ok: true }); });

// ---- achievements
const toAch = r => ({ id: r.id, icon: r.icon, title: r.title, sub: r.sub, year: r.year, placement: r.placement, desc: r.descr, photos: JSON.parse(r.photos || "[]"), sort: r.sort });
app.get("/api/achievements", (req, res) => res.json(db.prepare("SELECT * FROM achievements ORDER BY sort, rowid").all().map(toAch)));
app.get("/api/admin/achievements", admin, (q, res) => res.json(db.prepare("SELECT * FROM achievements ORDER BY sort, rowid").all().map(toAch)));
app.put("/api/admin/achievements/:id", admin, (req, res) => {
  const id = req.params.id.toLowerCase(); if (!/^[a-z0-9-]{2,60}$/.test(id)) return res.status(400).json({ error: "id: 2-60 chars, a-z 0-9 and - only." });
  const b = req.body, icon = t(b.icon, 40) || "fa-trophy";
  if (!/^fa-[a-z0-9-]{2,30}$/.test(icon)) return res.status(400).json({ error: "Icon must look like fa-trophy." });
  const photos = Array.isArray(b.photos) ? b.photos.map(p => String(p).trim()).filter(Boolean).slice(0, 80) : [];
  if (photos.some(p => !/^assets\/images\/[^\\"<>`]*$/.test(p) || p.includes(".."))) return res.status(400).json({ error: "Photo paths must start with assets/images/." });
  const d = { id, icon, title: t(b.title, 120), sub: t(b.sub, 120), year: t(b.year, 20), placement: t(b.placement, 80), descr: t(b.desc, 1000), photos: JSON.stringify(photos), sort: parseInt(b.sort) || 0 };
  if (!d.title) return res.status(400).json({ error: "Title is required." });
  db.prepare("INSERT OR REPLACE INTO achievements(id,icon,title,sub,year,placement,descr,photos,sort) VALUES(@id,@icon,@title,@sub,@year,@placement,@descr,@photos,@sort)").run(d);
  res.json({ ok: true });
});
app.post("/api/admin/achievements-order", admin, (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String).slice(0, 200) : [];
  const up = db.prepare("UPDATE achievements SET sort=? WHERE id=?");
  db.transaction(() => ids.forEach((id, i) => up.run(i, id)))();
  res.json({ ok: true });
});
app.delete("/api/admin/achievements/:id", admin, (req, res) => { db.prepare("DELETE FROM achievements WHERE id=?").run(req.params.id); res.json({ ok: true }); });
const UPLOAD_ROOT = path.join(__dirname, "..", "assets", "images");
app.post("/api/admin/upload", admin, express.raw({ type: () => true, limit: "10mb" }), (req, res) => {
  const b = req.body; if (!Buffer.isBuffer(b) || b.length < 12) return res.status(400).json({ error: "No image received." });
  const ext = (b[0] === 0xFF && b[1] === 0xD8) ? "jpg" : b.subarray(0, 4).toString("hex") === "89504e47" ? "png" : (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") ? "webp" : b.subarray(0, 3).toString() === "GIF" ? "gif" : null;
  if (!ext) return res.status(400).json({ error: "Only JPG, PNG, WEBP or GIF images are allowed." });
  const base = String(req.query.name || "photo").replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "photo";
  const folder = ["achievements", "news", "gallery"].includes(req.query.folder) ? req.query.folder : "achievements";
  fs.mkdirSync(path.join(UPLOAD_ROOT, folder), { recursive: true });
  const file = `${base}-${Date.now()}.${ext}`; fs.writeFileSync(path.join(UPLOAD_ROOT, folder, file), b);
  res.json({ path: `assets/images/${folder}/${file}` });
});

// ---- news
const newsData = b => { const image = t(b.image, 250); if (image && (!/^assets\/images\/[^\\"<>`]*$/.test(image) || image.includes(".."))) return null;
  return { title: t(b.title, 200), date: t(b.date, 40), body: t(b.body, 5000), image }; };
app.get("/api/news", (req, res) => res.json(db.prepare("SELECT id,title,date,body,image FROM news ORDER BY id DESC").all()));
app.get("/api/admin/news", admin, (q, res) => res.json(db.prepare("SELECT * FROM news ORDER BY id DESC").all()));
app.post("/api/admin/news", admin, (req, res) => {
  const d = newsData(req.body); if (!d) return res.status(400).json({ error: "Image path must start with assets/images/." }); if (!d.title) return res.status(400).json({ error: "Title is required." });
  res.json({ ok: true, id: db.prepare("INSERT INTO news(title,date,body,image) VALUES(@title,@date,@body,@image)").run(d).lastInsertRowid });
});
app.put("/api/admin/news/:id", admin, (req, res) => {
  const d = newsData(req.body); if (!d) return res.status(400).json({ error: "Image path must start with assets/images/." }); if (!d.title) return res.status(400).json({ error: "Title is required." });
  db.prepare("UPDATE news SET title=@title,date=@date,body=@body,image=@image WHERE id=@id").run({ ...d, id: req.params.id }); res.json({ ok: true });
});
app.delete("/api/admin/news/:id", admin, (req, res) => { db.prepare("DELETE FROM news WHERE id=?").run(req.params.id); res.json({ ok: true }); });

// ---- media: photos, videos, highlights
const MEDIA_TYPES = ["photo", "video", "highlight"], YT = /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i;
const okPath = p => /^assets\/(images|videos)\/[^\\"<>`]*$/.test(p) && !p.includes("..");
function mediaData(b, type) {
  const url = t(b.url, 400), thumb = t(b.thumb, 250);
  const urlOk = type === "photo" ? okPath(url) : (YT.test(url) ? !/[\s"<>`]/.test(url) : okPath(url));
  if (!url || !urlOk || (thumb && !okPath(thumb))) return null;
  return { title: t(b.title, 150), caption: t(b.caption, 500), url, thumb };
}
app.get("/api/media", (req, res) => res.json(MEDIA_TYPES.includes(req.query.type) ? db.prepare("SELECT id,type,title,caption,url,thumb FROM media WHERE type=? ORDER BY sort, id DESC").all(req.query.type) : []));
app.get("/api/admin/media", admin, (req, res) => res.json(MEDIA_TYPES.includes(req.query.type) ? db.prepare("SELECT * FROM media WHERE type=? ORDER BY sort, id DESC").all(req.query.type) : []));
app.post("/api/admin/media", admin, (req, res) => {
  const type = req.body.type; if (!MEDIA_TYPES.includes(type)) return res.status(400).json({ error: "Bad type." });
  const d = mediaData(req.body, type); if (!d) return res.status(400).json({ error: type === "photo" ? "A photo needs an uploaded image." : "Add a YouTube link or upload a video file." });
  const sort = db.prepare("SELECT COALESCE(MIN(sort),0)-1 s FROM media WHERE type=?").get(type).s;     // new items go first
  res.json({ ok: true, id: db.prepare("INSERT INTO media(type,title,caption,url,thumb,sort) VALUES(@type,@title,@caption,@url,@thumb,@sort)").run({ ...d, type, sort }).lastInsertRowid });
});
app.put("/api/admin/media/:id", admin, (req, res) => {
  const m = db.prepare("SELECT type FROM media WHERE id=?").get(req.params.id); if (!m) return res.status(404).json({ error: "Not found." });
  const d = mediaData(req.body, m.type); if (!d) return res.status(400).json({ error: "Invalid link or file path." });
  db.prepare("UPDATE media SET title=@title,caption=@caption,url=@url,thumb=@thumb WHERE id=@id").run({ ...d, id: req.params.id }); res.json({ ok: true });
});
app.delete("/api/admin/media/:id", admin, (req, res) => { db.prepare("DELETE FROM media WHERE id=?").run(req.params.id); res.json({ ok: true }); });
app.post("/api/admin/media-order", admin, (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger).slice(0, 500) : [];
  const up = db.prepare("UPDATE media SET sort=? WHERE id=?"); db.transaction(() => ids.forEach((id, i) => up.run(i, id)))(); res.json({ ok: true });
});
app.post("/api/admin/upload-video", admin, express.raw({ type: () => true, limit: "100mb" }), (req, res) => {
  const b = req.body; if (!Buffer.isBuffer(b) || b.length < 16) return res.status(400).json({ error: "No video received." });
  const ext = b.subarray(4, 8).toString() === "ftyp" ? "mp4" : b.subarray(0, 4).toString("hex") === "1a45dfa3" ? "webm" : null;
  if (!ext) return res.status(400).json({ error: "Only MP4 or WEBM videos are allowed." });
  const base = String(req.query.name || "video").replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "video";
  const dir = path.join(__dirname, "..", "assets", "videos"); fs.mkdirSync(dir, { recursive: true });
  const file = `${base}-${Date.now()}.${ext}`; fs.writeFileSync(path.join(dir, file), b); res.json({ path: `assets/videos/${file}` });
});

// ---- export a table as CSV (opens in Excel)
const csvCell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
app.get("/api/admin/export/:table", admin, (req, res) => {
  const name = req.params.table;
  if (!["applications", "messages", "players", "achievements", "news", "media"].includes(name)) return res.status(404).json({ error: "Unknown table." });
  const cols = db.prepare(`PRAGMA table_info(${name})`).all().map(c => c.name);
  const rows = db.prepare(`SELECT * FROM ${name}`).all();
  const csv = "\ufeff" + [cols.map(csvCell).join(","), ...rows.map(r => cols.map(c => csvCell(r[c])).join(","))].join("\r\n");
  res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="slayer-${name}.csv"` }).send(csv);
});

app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));
app.listen(S.PORT, "127.0.0.1", () => {
  console.log(`\nSlayer Esports running:  http://localhost:${S.PORT}\nAdmin panel:             http://localhost:${S.PORT}/admin.html`);
  if (!adminAccount()) console.warn("\nNo admin account yet. Create one with:  npm run create-admin");
});
