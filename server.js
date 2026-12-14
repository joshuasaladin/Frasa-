// Frasa Brand Catalog server: serves the catalog behind a login, and lets
// admins change product photos and remove items or brands from the website.
//
// Environment (Render dashboard > Environment):
//   SITE_USER / SITE_PASSWORD  login for everyone (sales team), on the /login page.
//                              Changing SITE_PASSWORD signs everyone out.
//   ADMIN_PASSWORD             extra password that unlocks Edit mode; editing is off if unset
//   DATABASE_URL               Postgres where edits are kept (local runs use .data/ instead)
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const openStore = require("./lib/store");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const USER = process.env.SITE_USER || "frasa";
const PASS = process.env.SITE_PASSWORD;
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "";
if (!PASS) { console.error("SITE_PASSWORD is not set; refusing to start."); process.exit(1); }

const PUBLIC = ["index.html", "assets", "data/catalog.js", "images", "photos", "manifest.webmanifest", "sw.js"];
// Served without signing in: the login page's own files and what phones need to
// install the app (name, icons). Nothing about products, prices or stock.
const OPEN = ["login", "logout", "healthz", "manifest.webmanifest", "sw.js", "assets/frasa-logo.png", "assets/icons/", "assets/login/"];
const TYPES = { ".webmanifest": "application/manifest+json", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };
const MAX_UPLOAD = 25 * 1024 * 1024;

// Item numbers and brand codes that exist in the catalog; edits only accept these.
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog.js"), "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, ""));
const ITEMS = new Set(CATALOG.products.map((p) => p.id));
const BRANDS = new Set(Object.keys(CATALOG.brands));

let store = null;      // set once storage is open (see boot below)
// The edit list is small; keep it in memory and reload it after every change.
let stateCache = null;
const EMPTY = { photos: {}, removed: {} };
const getState = async () => (store ? (stateCache ||= await store.state()) : EMPTY);
const changed = () => { stateCache = null; };

const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Sign-in: a signed cookie, so the login works inside home-screen apps (the
// browser's own password popup does not). The signing key comes from the site
// password, so changing SITE_PASSWORD signs everyone out.
const SESSION_KEY = crypto.createHash("sha256").update("frasa-session\n" + USER + "\n" + PASS).digest();
const COOKIE = "frasa_session";
const DAY = 86400000, REMEMBER_DAYS = 180;
const sign = (data) => crypto.createHmac("sha256", SESSION_KEY).update(data).digest("base64url");
function makeToken(remember) {
  const data = Buffer.from(JSON.stringify({ u: USER, r: remember ? 1 : 0, e: Date.now() + (remember ? REMEMBER_DAYS * DAY : DAY) })).toString("base64url");
  return data + "." + sign(data);
}
function readSession(req) {
  const m = (req.headers.cookie || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)"));
  if (!m) return null;
  const [data, sig] = m[1].split(".");
  if (!data || !sig || !safeEq(sig, sign(data))) return null;
  try { const t = JSON.parse(Buffer.from(data, "base64url").toString()); return t.e > Date.now() && t.u === USER ? t : null; } catch { return null; }
}
const isHttps = (req) => (req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https";
function sessionCookie(req, token, remember) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${isHttps(req) ? "; Secure" : ""}` + (remember ? `; Max-Age=${REMEMBER_DAYS * 86400}` : "");
}
function basicOk(req) {   // still accepted, for scripts and tools
  const h = req.headers.authorization || "";
  if (!h.startsWith("Basic ")) return false;
  const [u, ...rest] = Buffer.from(h.slice(6), "base64").toString().split(":");
  const okUser = safeEq(u, USER), okPass = safeEq(rest.join(":"), PASS);
  return okUser && okPass;
}

// Slow down password guessing: after 8 wrong tries from one address in 15 minutes,
// that address must wait 15 minutes.
const failures = new Map();
const clientIp = (req) => (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "";
function tooManyTries(ip) {
  const f = failures.get(ip);
  if (!f) return false;
  if (Date.now() - f.first > 15 * 60000) { failures.delete(ip); return false; }
  return f.n >= 8;
}
function noteFailure(ip) {
  const f = failures.get(ip);
  if (!f || Date.now() - f.first > 15 * 60000) failures.set(ip, { n: 1, first: Date.now() });
  else f.n++;
  if (failures.size > 5000) failures.clear();
}

const LOGIN_HTML = fs.readFileSync(path.join(ROOT, "login.html"), "utf8");
const escHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeNext = (n) => (typeof n === "string" && /^\/(?!\/)[^\\]*$/.test(n) && !n.startsWith("/login") ? n : "/");
function loginPage(req, res, { error = "", user = "", next = "/" } = {}, status = 200) {
  const html = LOGIN_HTML
    .replace("{{error}}", escHtml(error)).replace("{{errorHidden}}", error ? "" : "hidden")
    .replace("{{user}}", escHtml(user)).replace("{{next}}", escHtml(safeNext(next)))
    .replace("{{focusUser}}", user ? "" : "autofocus").replace("{{focusPass}}", user ? "autofocus" : "");
  res.writeHead(status, { ...BASE_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(html);
}
async function handleLogin(req, res, url) {
  if (req.method === "GET") {
    if (readSession(req)) { res.writeHead(303, { ...BASE_HEADERS, Location: safeNext(url.searchParams.get("next")) }); return res.end(); }
    return loginPage(req, res, { next: url.searchParams.get("next") || "/" });
  }
  if (req.method !== "POST") return send(req, res, 405, "Method not allowed", "text/plain");
  const form = new URLSearchParams((await readBody(req, 10000)).toString());
  const user = (form.get("username") || "").trim(), pass = form.get("password") || "", next = form.get("next") || "/";
  const ip = clientIp(req);
  if (tooManyTries(ip)) {
    return loginPage(req, res, { user, next, error: "Too many wrong tries. Wait 15 minutes, then sign in again." }, 429);
  }
  const ok = safeEq(user.toLowerCase(), USER.toLowerCase()) & safeEq(pass, PASS);
  if (!ok) {
    noteFailure(ip);
    await new Promise((r) => setTimeout(r, 700));
    return loginPage(req, res, { user, next, error: "That username or password isn't right. Check both and try again." }, 401);
  }
  failures.delete(ip);
  const remember = form.get("remember") === "1";
  res.writeHead(303, { ...BASE_HEADERS, "Set-Cookie": sessionCookie(req, makeToken(remember), remember), Location: safeNext(next), "Cache-Control": "no-store" });
  res.end();
}

// Returns true if the request may see the catalog. Renews "keep me signed in"
// cookies that are past half their life, so regular users are never logged out.
function authorized(req, res) {
  if (basicOk(req)) return true;
  const t = readSession(req);
  if (!t) return false;
  if (t.r && t.e - Date.now() < (REMEMBER_DAYS / 2) * DAY) res.setHeader("Set-Cookie", sessionCookie(req, makeToken(true), true));
  return true;
}
const isAdmin = (req) => !!ADMIN_PASS && safeEq(req.headers["x-admin-password"] || "", ADMIN_PASS);

const BASE_HEADERS = { "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
function send(req, res, status, body, type, extra = {}) {
  const h = { ...BASE_HEADERS, "Cache-Control": "no-cache", ...extra };
  if (status === 200 && Buffer.isBuffer(body) && !extra.ETag) {
    h.ETag = '"' + crypto.createHash("sha1").update(body).digest("base64url").slice(0, 20) + '"';
  }
  // Render's proxy may weaken the ETag (W/"..."), so compare without that prefix.
  const inm = (req.headers["if-none-match"] || "").replace(/^W\//, "");
  if (status === 200 && h.ETag && inm === h.ETag.replace(/^W\//, "")) { res.writeHead(304, h); return res.end(); }
  if (type) h["Content-Type"] = type;
  res.writeHead(status, h);
  res.end(body);
}
const json = (req, res, status, obj) => send(req, res, status, JSON.stringify(obj), "application/json; charset=utf-8");

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error("File is too large (25 MB max)."), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

// One photo is cleaned at a time, each in its own short-lived process,
// so the memory used by background removal is given back right away.
let queue = Promise.resolve();
function cleanPhoto(buf, mode) {
  const run = () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, "lib/clean_worker.js"), mode], { stdio: ["pipe", "pipe", "pipe"] });
    const out = [], err = [];
    const timer = setTimeout(() => child.kill("SIGKILL"), 90000);
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("close", (code) => {
      clearTimeout(timer);
      const lines = Buffer.concat(err).toString().trim().split("\n");
      let info = {}; try { info = JSON.parse(lines[lines.length - 1]); } catch {}
      if (code === 0 && out.length) resolve({ jpeg: Buffer.concat(out), method: info.method || "" });
      else reject(Object.assign(new Error(info.error || "Could not process this image. Try a JPG or PNG file."), { status: 422 }));
    });
    child.stdin.on("error", () => {});
    child.stdin.end(buf);
  });
  const p = queue.then(run, run);
  queue = p.catch(() => {});
  return p;
}

async function checkFinishedJpeg(buf) {
  const sharp = require("sharp");
  const m = await sharp(buf).metadata().catch(() => ({}));
  if (m.format !== "jpeg" || m.width !== 700 || m.height !== 700) throw Object.assign(new Error("Unexpected image; please try the upload again."), { status: 400 });
}

async function api(req, res, rel) {
  const method = req.method;
  if (rel === "api/state" && method === "GET") {
    return json(req, res, 200, { ...(await getState()), editing: !!ADMIN_PASS && !!store });
  }
  if (!rel.startsWith("api/admin/")) return json(req, res, 404, { error: "Not found" });
  if (!ADMIN_PASS) return json(req, res, 403, { error: "Editing is turned off (ADMIN_PASSWORD is not set)." });
  if (!store) return json(req, res, 503, { error: "Editing is still starting up. Please try again in a minute." });
  if (!isAdmin(req)) {
    await new Promise((r) => setTimeout(r, 800));   // slow down password guessing
    return json(req, res, 403, { error: "Wrong admin password." });
  }
  if (rel === "api/admin/check") return json(req, res, 200, { ok: true });
  if (method !== "POST" && method !== "DELETE") return json(req, res, 405, { error: "Method not allowed" });

  // Upload a photo; returns the cleaned 700x700 preview (not saved yet).
  if (rel === "api/admin/preview" && method === "POST") {
    const mode = ["auto", "always", "never", "recenter"].includes(req.headers["x-background"]) ? req.headers["x-background"] : "auto";
    const buf = await readBody(req, MAX_UPLOAD);
    if (!buf.length) return json(req, res, 400, { error: "No file received." });
    const { jpeg, method: how } = await cleanPhoto(buf, mode);
    return send(req, res, 200, jpeg, "image/jpeg", { "X-Clean-Method": how, ETag: '"none"', "Cache-Control": "no-store" });
  }

  let m = rel.match(/^api\/admin\/photo\/([A-Za-z0-9_-]+)(\/reset)?$/);
  if (m) {
    const item = m[1];
    if (!ITEMS.has(item)) return json(req, res, 404, { error: "Unknown item number." });
    if (m[2] && method === "POST") { await store.resetPhoto(item); changed(); return json(req, res, 200, { ok: true }); }
    if (method === "DELETE") { await store.removePhoto(item); changed(); return json(req, res, 200, { ok: true }); }
    const buf = await readBody(req, 3 * 1024 * 1024);
    await checkFinishedJpeg(buf);
    await store.putPhoto(item, buf, String(req.headers["x-clean-method"] || "").slice(0, 80));
    changed();
    return json(req, res, 200, { ok: true });
  }

  m = rel.match(/^api\/admin\/(remove|restore)$/);
  if (m && method === "POST") {
    let body; try { body = JSON.parse((await readBody(req, 10000)).toString()); } catch { body = {}; }
    const { kind, id } = body;
    const known = kind === "item" ? ITEMS.has(id) : kind === "brand" ? BRANDS.has(id) : false;
    if (!known) return json(req, res, 400, { error: "Unknown item or brand." });
    if (m[1] === "remove") await store.remove(kind, id, String(body.label || "").slice(0, 200));
    else await store.restore(kind, id);
    changed();
    return json(req, res, 200, { ok: true });
  }
  return json(req, res, 404, { error: "Not found" });
}

async function handle(req, res) {
  let url, rel;
  try {
    url = new URL(req.url, "http://x");
    rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  } catch { return send(req, res, 400, "Bad request", "text/plain"); }

  if (rel === "healthz") { res.writeHead(200, BASE_HEADERS); return res.end("ok"); }
  if (rel === "login") return handleLogin(req, res, url);
  if (rel === "logout") {
    res.writeHead(303, { ...BASE_HEADERS, "Set-Cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`, Location: "/login", "Clear-Site-Data": '"cache", "storage"' });
    return res.end();
  }
  const open = OPEN.some((p) => (p.endsWith("/") ? rel.startsWith(p) : rel === p));
  if (!open && !authorized(req, res)) {
    // Pages go to the sign-in page; data and images just answer 401.
    const wantsPage = req.method === "GET" && (rel === "" || rel === "index.html" || (req.headers.accept || "").includes("text/html"));
    if (wantsPage) {
      res.writeHead(303, { ...BASE_HEADERS, Location: "/login" + (rel ? "?next=" + encodeURIComponent("/" + rel + url.search) : ""), "Cache-Control": "no-store" });
      return res.end();
    }
    return json(req, res, 401, { error: "Please sign in again.", login: "/login" });
  }
  rel = rel || "index.html";

  if (rel.startsWith("api/")) return api(req, res, rel);

  // /img/<item>: a photo uploaded on the website, else a photo from photos/,
  // else the drawn image. "Remove photo" on the website skips photos/.
  const m = rel.match(/^img\/([A-Za-z0-9_-]+)$/);
  if (m) {
    const item = m[1];
    const st = await getState();
    const edit = st.photos[item];
    if (edit && !edit.removed) {
      const buf = await store.getPhoto(item);
      if (buf) return send(req, res, 200, buf, "image/jpeg");
    }
    const found = edit && edit.removed ? null
      : ["jpg", "jpeg", "png", "webp"].map((e) => `photos/${item}.${e}`).find((f) => fs.existsSync(path.join(ROOT, f)));
    rel = found || `images/products/${item}.svg`;
  }
  const file = path.normalize(path.join(ROOT, rel));
  const allowed = file.startsWith(ROOT + path.sep) && PUBLIC.some((p) => rel === p || rel.startsWith(p + "/"));
  if (!allowed) return send(req, res, 404, "Not found", "text/plain");
  fs.readFile(file, (err, buf) => {
    if (err) return send(req, res, 404, "Not found", "text/plain");
    send(req, res, 200, buf, TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
  });
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    if (!e.status) console.error(e);
    if (!res.headersSent) json(req, res, e.status || 500, { error: e.status ? e.message : "Something went wrong. Please try again." });
    else res.end();
  });
}).listen(PORT, () => console.log("Frasa catalog listening on " + PORT));

// The catalog is served right away; editing switches on once storage is open.
// If the image/database packages are missing (Render build command without
// "npm install"), they are installed here first.
function depsPresent() {
  try { ["sharp", "pg", "onnxruntime-web"].forEach((m) => require.resolve(m)); return true; } catch { return false; }
}
function installDeps() {
  return new Promise((resolve, reject) => {
    console.log("Installing packages for editing (npm ci)…");
    const npm = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["ci", "--omit=dev", "--no-audit", "--no-fund"], { cwd: ROOT, stdio: "inherit" });
    npm.on("close", (code) => (code === 0 ? resolve() : reject(new Error("npm ci failed with code " + code))));
    npm.on("error", reject);
  });
}
async function boot() {
  // On Render the disk is wiped at every deploy, so edits must go to the database.
  if (process.env.RENDER && !process.env.DATABASE_URL) {
    console.log("Editing is off: set DATABASE_URL to the Postgres Internal Database URL to turn it on.");
    return;
  }
  if (!depsPresent()) await installDeps();
  const s = openStore();
  await s.init();
  store = s;
  console.log(ADMIN_PASS ? "Editing is on" : "Editing is off (set ADMIN_PASSWORD to turn it on)");
}
(async function retry(delay) {
  try { await boot(); }
  catch (e) { console.error("Editing not available yet:", e.message); setTimeout(() => retry(Math.min(delay * 2, 300000)), delay); }
})(15000);
