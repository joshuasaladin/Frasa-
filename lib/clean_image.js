// Turns any uploaded product photo into a catalog image: product centered on a
// plain white 700x700 square, matching the rest of the catalog.
//
// 1. A small background-removal model (U2-Net "u2netp", Apache-2.0) finds the
//    product (a transparent PNG's own transparency is used instead).
// 2. Only the main product is kept: smaller separate things such as website
//    labels, watermarks and icons are dropped, and everything else is painted white.
// 3. The product is trimmed, centered with an even margin, resized and lightly sharpened.
const path = require("path");
const sharp = require("sharp");
const ort = require("onnxruntime-web");

const SIZE = 700;          // final image is SIZE x SIZE
const MARGIN = 1.12;       // square side = product size * MARGIN (same as tools/photo_match.py)
const WORK = 1000;         // longest side used while processing
const NET = 320;           // model input size
const MODEL = path.join(__dirname, "..", "models", "u2netp.onnx");

ort.env.wasm.numThreads = 1;
sharp.cache(false);        // keep memory low on the small server
sharp.concurrency(1);
let session = null;
async function model() {
  if (!session) session = await ort.InferenceSession.create(MODEL, { executionProviders: ["wasm"], enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: "all" });
  return session;
}

// Returns a mask (0..1 per pixel, 1 = product) at w x h, or null if the model fails.
async function productMask(px, w, h) {
  const small = await sharp(px, { raw: { width: w, height: h, channels: 3 } })
    .resize(NET, NET, { fit: "fill" }).raw().toBuffer();
  let max = 1;
  for (let i = 0; i < small.length; i++) if (small[i] > max) max = small[i];
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  const input = new Float32Array(3 * NET * NET);
  for (let i = 0; i < NET * NET; i++)
    for (let c = 0; c < 3; c++) input[c * NET * NET + i] = (small[i * 3 + c] / max - mean[c]) / std[c];
  const s = await model();
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, NET, NET]) });
  const d = out[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity;
  for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (!(hi > lo)) return null;
  const m8 = Buffer.alloc(NET * NET);
  for (let i = 0; i < d.length; i++) m8[i] = Math.round(((d[i] - lo) / (hi - lo)) * 255);
  const big = await sharp(m8, { raw: { width: NET, height: NET, channels: 1 } })
    .resize(w, h, { fit: "fill", kernel: "cubic" }).extractChannel(0).raw().toBuffer();
  const mask = new Float32Array(w * h);
  let covered = 0;
  for (let i = 0; i < mask.length; i++) {
    // Sharpen the soft edge a little so the background goes fully white.
    const v = Math.min(1, Math.max(0, (big[i] / 255 - 0.15) / 0.7));
    mask[i] = v;
    if (v > 0.5) covered++;
  }
  const share = covered / mask.length;
  if (share < 0.02 || share > 0.98) return null;   // model found nothing sensible
  return mask;
}

// Keeps only the main product: the biggest connected shape in the mask, plus any
// shape at least KEEP_SHARE of its size (so packs of several items stay whole).
// Smaller separate shapes -- website labels, watermarks, icons, price stickers,
// stray objects -- are dropped. Returns how many shapes were dropped.
const KEEP_SHARE = 0.2;
function keepMainObject(mask, w, h) {
  const n = w * h, label = new Int32Array(n), areas = [0];
  const stack = new Int32Array(n);
  for (let start = 0; start < n; start++) {
    if (label[start] || mask[start] <= 0.5) continue;
    const id = areas.length; let area = 0, top = 0;
    stack[top++] = start; label[start] = id;
    while (top) {
      const i = stack[--top]; area++;
      const x = i % w, y = (i - x) / w;
      if (x > 0 && !label[i - 1] && mask[i - 1] > 0.5) { label[i - 1] = id; stack[top++] = i - 1; }
      if (x < w - 1 && !label[i + 1] && mask[i + 1] > 0.5) { label[i + 1] = id; stack[top++] = i + 1; }
      if (y > 0 && !label[i - w] && mask[i - w] > 0.5) { label[i - w] = id; stack[top++] = i - w; }
      if (y < h - 1 && !label[i + w] && mask[i + w] > 0.5) { label[i + w] = id; stack[top++] = i + w; }
    }
    areas.push(area);
  }
  if (areas.length < 2) return 0;
  const biggest = Math.max(...areas);
  const keep = areas.map((a, i) => i > 0 && a >= biggest * KEEP_SHARE);
  // Everything farther than a few pixels from a kept shape becomes white, which
  // also clears faint leftovers (mask below 0.5) such as see-through icons.
  let near = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (keep[label[i]]) near[i] = 1;
  const r = Math.max(3, Math.round(Math.min(w, h) * 0.012));
  for (let pass = 0; pass < r; pass++) {
    const next = near.slice();
    for (let i = 0; i < n; i++) {
      if (near[i]) continue;
      const x = i % w;
      if ((x > 0 && near[i - 1]) || (x < w - 1 && near[i + 1]) || (i >= w && near[i - w]) || (i < n - w && near[i + w])) next[i] = 1;
    }
    near = next;
  }
  for (let i = 0; i < n; i++) if (!near[i]) mask[i] = 0;
  return keep.filter((k, i) => i > 0 && !k).length;
}

/**
 * @param {Buffer} input any image (jpg, png, webp, heic support depends on sharp)
 * @param {{removeBackground?: "auto"|"always"|"never"|"recenter"}} opts
 *   auto/always: remove the background; never: keep it, only trim and center;
 *   recenter: same as never without sharpening (used after erasing by hand,
 *   on an image this function already made).
 * @returns {Promise<{jpeg: Buffer, method: string}>}
 */
async function cleanImage(input, opts = {}) {
  const mode = opts.removeBackground || "auto";
  let img = sharp(input, { failOn: "none" }).rotate();   // honor phone photo orientation
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error("This file is not an image we can read.");
  img = img.resize(WORK, WORK, { fit: "inside", withoutEnlargement: true });

  // Transparent PNG/WebP: the transparency already marks the background.
  let hadAlpha = false;
  if (meta.hasAlpha) {
    const { data, info } = await img.clone().ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    let clear = 0;
    for (let i = 0; i < data.length; i++) if (data[i] < 200) clear++;
    hadAlpha = clear / (info.width * info.height) > 0.03;
  }
  const { data: px, info } = await img.flatten({ background: "#ffffff" }).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;

  let method = "kept background";
  let out = px;
  let mask = null;
  if (hadAlpha) {
    // Transparent PNG/WebP: the transparency already marks the product.
    const { data: al } = await img.clone().ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    mask = Float32Array.from(al, (v) => v / 255);
    method = "used transparent background";
  } else if (mode !== "never" && mode !== "recenter") {
    mask = await productMask(px, w, h);
    method = mask ? "removed background" : "background removal found no product; kept background";
  }
  if (mask) {
    const dropped = keepMainObject(mask, w, h);
    if (dropped) method += `; removed ${dropped} extra item${dropped === 1 ? "" : "s"} (logos, labels, icons)`;
    out = Buffer.alloc(px.length);
    for (let i = 0; i < w * h; i++) {
      const a = mask[i];
      for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(px[i * 3 + c] * a + 255 * (1 - a));
    }
  }

  // Trim to the product (anything clearly not white), then center on a white square.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    if (out[i] < 245 || out[i + 1] < 245 || out[i + 2] < 245) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const side = Math.round(Math.max(cw, ch) * MARGIN);
  const product = await sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .extract({ left: x0, top: y0, width: cw, height: ch }).png().toBuffer();
  const jpeg = await sharp({ create: { width: side, height: side, channels: 3, background: "#ffffff" } })
    .composite([{ input: product, left: Math.floor((side - cw) / 2), top: Math.floor((side - ch) / 2) }])
    .png().toBuffer()
    .then((b) => {
      let im = sharp(b).resize(SIZE, SIZE, { kernel: "lanczos3" });
      if (mode !== "recenter") im = im.sharpen({ sigma: 0.7 });   // crisper text on small or soft photos
      return im.jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    });
  return { jpeg, method };
}

module.exports = { cleanImage };
