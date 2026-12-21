// Creates (or replaces) the ONE admin account. Run:  npm run create-admin
const fs = require("fs"), path = require("path"), crypto = require("crypto"), readline = require("readline");
const FILE = path.join(__dirname, "..", "data", "admin.json");
function save(email, password) {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Please enter a valid email address.");
  if (password.length < 10) throw new Error("Password must be at least 10 characters.");
  const salt = crypto.randomBytes(16).toString("hex"), hash = crypto.scryptSync(password, salt, 64).toString("hex");
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({ email: email.toLowerCase(), salt, hash }), { mode: 0o600 });
  try { require("./db").prepare("DELETE FROM sessions").run(); } catch (e) {}      // log out any old sessions
  console.log("\nAdmin account saved for " + email.toLowerCase() + ". You can now log in at /admin.html");
}
if (process.argv[2] && process.argv[3]) { try { save(process.argv[2], process.argv[3]); } catch (e) { console.error(e.message); process.exit(1); } }
else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let muted = false; rl._writeToOutput = s => { if (!muted) rl.output.write(s); else if (/[\r\n]/.test(s)) rl.output.write("\n"); };
  const ask = (q, hide) => new Promise(r => { rl.output.write(q); muted = !!hide; rl.question("", a => { muted = false; r(a.trim()); }); });
  (async () => {
    const email = await ask("Admin email: "), p1 = await ask("Password (min 10 characters, hidden): ", true), p2 = await ask("Repeat password: ", true); rl.close();
    if (p1 !== p2) { console.error("Passwords do not match."); process.exit(1); }
    try { save(email, p1); } catch (e) { console.error(e.message); process.exit(1); }
  })();
}