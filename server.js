// Frasa Brand Catalog server: serves the static site behind a login.
// Set SITE_USER and SITE_PASSWORD in the Render dashboard (Environment).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const USER = process.env.SITE_USER || "frasa";
const PASS = process.env.SITE_PASSWORD;
if (!PASS) { console.error("SITE_PASSWORD is not set; refusing to start."); process.exit(1); }

const PUBLIC = ["index.html", "assets", "data/catalog.js", "images", "photos"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };

const safeEq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function authorized(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Basic ")) return false;
  const [u, ...rest] = Buffer.from(h.slice(6), "base64").toString().split(":");
  const okUser = safeEq(u, USER), okPass = safeEq(rest.join(":"), PASS);
  return okUser && okPass;
}

http.createServer((req, res) => {
  const headers = { "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  if (req.url === "/healthz") { res.writeHead(200, headers); return res.end("ok"); }
  if (!authorized(req)) {
    res.writeHead(401, { ...headers, "WWW-Authenticate": 'Basic realm="Frasa Brand Catalog", charset="UTF-8"', "Content-Type": "text/plain" });
    return res.end("Login required");
  }
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  // /img/<item>: a real photo from photos/ if one exists, otherwise the drawn image.
  const m = rel.match(/^img\/([A-Za-z0-9_-]+)$/);
  if (m) {
    const found = ["jpg", "jpeg", "png", "webp"].map((e) => `photos/${m[1]}.${e}`).find((f) => fs.existsSync(path.join(ROOT, f)));
    rel = found || `images/products/${m[1]}.svg`;
  }
  const file = path.normalize(path.join(ROOT, rel));
  const allowed = file.startsWith(ROOT + path.sep) && PUBLIC.some((p) => rel === p || rel.startsWith(p + "/"));
  if (!allowed) { res.writeHead(404, headers); return res.end("Not found"); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, headers); return res.end("Not found"); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { ...headers, "Content-Type": TYPES[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" || rel === "data/catalog.js" || m ? "no-cache" : "private, max-age=86400" });
    res.end(buf);
  });
}).listen(PORT, () => console.log("Frasa catalog listening on " + PORT));
