const Database = require("better-sqlite3"), fs = require("fs"), path = require("path"), vm = require("vm");
const dir = path.join(__dirname, "..", "data");
fs.mkdirSync(dir, { recursive: true });
const db = new Database(path.join(dir, "slayer.db"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY, name TEXT, ign TEXT, email TEXT, role TEXT, experience TEXT, status TEXT DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, name TEXT, email TEXT, subject TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT, role TEXT, img TEXT, profile_img TEXT, uid TEXT, real_name TEXT, quote TEXT, city TEXT, state TEXT, instagram TEXT, youtube TEXT, matches TEXT, kd TEXT, win_rate TEXT, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS resets(token_hash TEXT PRIMARY KEY, expires INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, email TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS media(id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, title TEXT, caption TEXT, url TEXT, thumb TEXT, sort INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS news(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, date TEXT, body TEXT, image TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS achievements(id TEXT PRIMARY KEY, icon TEXT, title TEXT, sub TEXT, year TEXT, placement TEXT, descr TEXT, photos TEXT, sort INTEGER DEFAULT 0);
`);
try { db.exec("ALTER TABLE applications ADD COLUMN accepted_mail_at TEXT"); } catch (e) {}
// First start: copy the players from js/config.js into the database.
if (!db.prepare("SELECT COUNT(*) c FROM players").get().c) {
  try {
    const C = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "config.js"), "utf8") + "\n;SITE_CONFIG", {});
    const ins = db.prepare("INSERT OR IGNORE INTO players(id,name,role,img,profile_img,uid,real_name,quote,city,state,instagram,youtube,matches,kd,win_rate,sort) VALUES(@id,@name,@role,@img,@profile_img,@uid,@real_name,@quote,@city,@state,@instagram,@youtube,@matches,@kd,@win_rate,@sort)");
    C.players.forEach((p, i) => ins.run({ id: p.id, name: p.name, role: p.role, img: p.img, profile_img: p.profileImg || "", uid: p.uid || "", real_name: p.realName || "", quote: p.quote || "", city: p.city || "", state: p.state || "", instagram: p.social?.instagram || "", youtube: p.social?.youtube || "", matches: p.stats?.[0]?.[1] || "", kd: p.stats?.[1]?.[1] || "", win_rate: p.stats?.[2]?.[1] || "", sort: i }));
    console.log(`Seeded ${C.players.length} players from js/config.js`);
  } catch (e) { console.warn("Player seed skipped:", e.message); }
}
if (!db.prepare("SELECT COUNT(*) c FROM achievements").get().c) {
  try {
    const C = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "config.js"), "utf8") + "\n;SITE_CONFIG", {});
    const ins = db.prepare("INSERT OR IGNORE INTO achievements(id,icon,title,sub,year,placement,descr,photos,sort) VALUES(@id,@icon,@title,@sub,@year,@placement,@descr,@photos,@sort)");
    (C.achievements || []).forEach((a, i) => ins.run({ id: a.id, icon: a.icon || "fa-trophy", title: a.title || "", sub: a.sub || "", year: a.year || "", placement: a.placement || "", descr: a.desc || "", photos: JSON.stringify(a.photos || []), sort: i }));
    console.log(`Seeded ${(C.achievements || []).length} achievements from js/config.js`);
  } catch (e) { console.warn("Achievement seed skipped:", e.message); }
}
if (!db.prepare("SELECT COUNT(*) c FROM news").get().c) {
  const ins = db.prepare("INSERT INTO news(title,date,body,image) VALUES(?,?,?,?)");
  // top card of the news page = highest id, so insert from the bottom card up
  [...[
   [
    "ALL SET FOR AHEMDABAD LAN - 22ND NOVEMBER",
    "November 1, 2026",
    "Slayer Esports is all set for Ahmedabad LAN on 22nd November. The team has been putting in consistent scrims and preparation to deliver their best performance on LAN. We're ready to represent with full focus and intent. See you in Ahmedabad.",
    "assets/images/set for ahemdabad.jpeg"
   ],
   [
    "SLAYER ESPORTS 2026 OFFICIAL JERSEY - COMING SOON",
    "December 1, 2026",
    "The Slayer Esports 2026 Official Jersey has been finalized and will be dropping soon. Built in our signature white and midnight blue, the jersey represents our identity on and off the server. Official launch announcement coming shortly. Stay tuned.",
    "assets/images/new-jersey.jpeg"
   ],
   [
    "UPCOMING CONTENT - LAN VLOG & HIGHLIGHTS",
    "December 1, 2026",
    "Post Ahmedabad LAN, Slayer Esports will be dropping exclusive LAN vlog, official photos, and match highlights across our socials. From backstage to on-stage moments — all content will be live right after the LAN.",
    ""
   ],
   [
    "SLAYER ESPORTS IS RECRUITING",
    "December 1, 2026",
    "Slayer Esports is actively looking for competitive talent and staff. If you have the skill, discipline and mindset to go Beyond Limits, this is your window. Fill the recruitment form and our management will review your profile.",
    "assets/images/lineup.jpeg"
   ]
  ]].reverse().forEach(n => ins.run(...n));
}
module.exports = db;