// Where edits made on the website are kept.
// On Render: a Postgres database (DATABASE_URL), so edits survive every redeploy.
// Locally (no DATABASE_URL): files under .data/ next to the project.
//
// Stored:
//   photo edits: an uploaded photo for an item, or "removed" (show the drawn image)
//   removed items and brands: hidden from the catalog, and can be restored
const fs = require("fs");
const path = require("path");

const now = () => new Date().toISOString();

class FileStore {
  constructor(dir) {
    this.dir = dir;
    fs.mkdirSync(path.join(dir, "photos"), { recursive: true });
    this.file = path.join(dir, "edits.json");
  }
  async init() {
    try { this.s = JSON.parse(fs.readFileSync(this.file, "utf8")); } catch { this.s = { photos: {}, removed: {} }; }
  }
  save() { fs.writeFileSync(this.file + ".tmp", JSON.stringify(this.s, null, 1)); fs.renameSync(this.file + ".tmp", this.file); }
  async state() { return JSON.parse(JSON.stringify(this.s)); }
  async getPhoto(item) {
    const e = this.s.photos[item];
    if (!e || e.removed) return null;
    try { return fs.readFileSync(path.join(this.dir, "photos", item + ".jpg")); } catch { return null; }
  }
  async putPhoto(item, jpeg, method) {
    fs.writeFileSync(path.join(this.dir, "photos", item + ".jpg"), jpeg);
    this.s.photos[item] = { v: Date.now().toString(36), method, at: now() };
    this.save();
  }
  async removePhoto(item) {
    this.s.photos[item] = { v: Date.now().toString(36), removed: true, at: now() };
    this.save();
  }
  async resetPhoto(item) {
    delete this.s.photos[item];
    try { fs.unlinkSync(path.join(this.dir, "photos", item + ".jpg")); } catch {}
    this.save();
  }
  async remove(kind, id, label) { this.s.removed[kind + ":" + id] = { kind, id, label, at: now() }; this.save(); }
  async restore(kind, id) { delete this.s.removed[kind + ":" + id]; this.save(); }
}

class PgStore {
  constructor(url) {
    const { Pool } = require("pg");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || !/\./.test(new URL(url).hostname);
    this.pool = new Pool({ connectionString: url, max: 4, ssl: local ? false : { rejectUnauthorized: false } });
  }
  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS photo_edits (
        item text PRIMARY KEY, jpeg bytea, removed boolean NOT NULL DEFAULT false,
        method text, version text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS removed_entries (
        kind text NOT NULL, id text NOT NULL, label text, removed_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (kind, id));`);
  }
  async state() {
    const photos = {}, removed = {};
    for (const r of (await this.pool.query("SELECT item, removed, method, version, updated_at FROM photo_edits")).rows)
      photos[r.item] = { v: r.version, removed: r.removed || undefined, method: r.method || undefined, at: r.updated_at };
    for (const r of (await this.pool.query("SELECT kind, id, label, removed_at FROM removed_entries")).rows)
      removed[r.kind + ":" + r.id] = { kind: r.kind, id: r.id, label: r.label, at: r.removed_at };
    return { photos, removed };
  }
  async getPhoto(item) {
    const r = await this.pool.query("SELECT jpeg FROM photo_edits WHERE item = $1 AND NOT removed", [item]);
    return r.rows[0] ? r.rows[0].jpeg : null;
  }
  async putPhoto(item, jpeg, method) {
    await this.pool.query(`INSERT INTO photo_edits (item, jpeg, removed, method, version, updated_at)
      VALUES ($1, $2, false, $3, $4, now())
      ON CONFLICT (item) DO UPDATE SET jpeg = $2, removed = false, method = $3, version = $4, updated_at = now()`,
      [item, jpeg, method, Date.now().toString(36)]);
  }
  async removePhoto(item) {
    await this.pool.query(`INSERT INTO photo_edits (item, jpeg, removed, version, updated_at) VALUES ($1, NULL, true, $2, now())
      ON CONFLICT (item) DO UPDATE SET jpeg = NULL, removed = true, method = NULL, version = $2, updated_at = now()`,
      [item, Date.now().toString(36)]);
  }
  async resetPhoto(item) { await this.pool.query("DELETE FROM photo_edits WHERE item = $1", [item]); }
  async remove(kind, id, label) {
    await this.pool.query(`INSERT INTO removed_entries (kind, id, label) VALUES ($1, $2, $3)
      ON CONFLICT (kind, id) DO UPDATE SET label = $3, removed_at = now()`, [kind, id, label]);
  }
  async restore(kind, id) { await this.pool.query("DELETE FROM removed_entries WHERE kind = $1 AND id = $2", [kind, id]); }
}

module.exports = function openStore() {
  return process.env.DATABASE_URL ? new PgStore(process.env.DATABASE_URL)
    : new FileStore(process.env.DATA_DIR || path.join(__dirname, "..", ".data"));
};
