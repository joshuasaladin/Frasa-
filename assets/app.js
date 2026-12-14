(function () {
  "use strict";
  const C = window.CATALOG;
  const $ = (id) => document.getElementById(id);
  const amount = (v) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v) => (v == null ? "—" : "AWG " + amount(v));
  const moneyHtml = (v) => (v == null ? "—" : `<small>AWG</small>${amount(v)}`);
  const num = (v) => (v == null || v === "" ? "—" : Number(v).toLocaleString("en-US"));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (d) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—");

  const brandName = (code) => C.brands[code] || code;
  const allProducts = C.products.map((p) => ({
    ...p,
    bn: brandName(p.b),
    hay: [p.id, p.d, p.b, brandName(p.b), p.p, p.u].join(" ").toLowerCase(),
  }));
  const allBrandCodes = Object.keys(C.brands).sort((a, b) => brandName(a).localeCompare(brandName(b)));
  const byId = new Map(allProducts.map((p) => [p.id, p]));

  const state = { q: "", brand: "", inStock: false, sort: "name", photo: "" };
  // Edits made on the website (loaded from the server): photo changes and removals.
  let edits = { photos: {}, removed: {}, editing: false };
  let products = allProducts, brandCodes = allBrandCodes;
  const isRemoved = (kind, id) => !!edits.removed[kind + ":" + id];
  function applyEdits() {
    brandCodes = allBrandCodes.filter((b) => !isRemoved("brand", b));
    products = allProducts.filter((p) => !isRemoved("item", p.id) && !isRemoved("brand", p.b));
    if (state.brand && isRemoved("brand", state.brand)) state.brand = "";
  }
  const photoEdit = (p) => edits.photos[p.id];
  const hasPhoto = (p) => { const e = photoEdit(p); return e ? !e.removed : p.ph; };
  const imgUrl = (p) => { const e = photoEdit(p); return e ? `${p.img}?v=${e.v}` : p.img; };

  function stockBadge(q) {
    const n = Number(q) || 0;
    if (n <= 0) return '<span class="badge out">Out of stock</span>';
    if (n < 10) return `<span class="badge low">Low · ${num(n)}</span>`;
    return `<span class="badge ok">In stock · ${num(n)}</span>`;
  }

  const sorters = {
    name: (a, b) => a.d.localeCompare(b.d),
    item: (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }),
    priceAsc: (a, b) => (a.$ ?? 1e12) - (b.$ ?? 1e12),
    priceDesc: (a, b) => (b.$ ?? -1) - (a.$ ?? -1),
    stock: (a, b) => (b.q || 0) - (a.q || 0),
    ytd: (a, b) => (b.y || 0) - (a.y || 0),
  };

  function filtered() {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) =>
      (!state.brand || p.b === state.brand) &&
      (!state.inStock || (Number(p.q) || 0) > 0) &&
      (!state.photo || (state.photo === "real") === hasPhoto(p)) &&
      terms.every((t) => p.hay.includes(t)));
  }

  function card(p) {
    return `<button class="card" data-id="${esc(p.id)}">
      <div class="img"><img loading="lazy" src="${esc(imgUrl(p))}" alt="${esc(p.bn + " " + p.d)}"></div>
      ${editMode ? '<span class="edit-tag">Edit</span>' : ""}
      <div class="body">
        <div class="item">Item # ${esc(p.id)}</div>
        <div class="desc">${esc(p.d)}</div>
        <div class="pack">${esc(p.p || "—")} · ${esc(p.u || "")}</div>
        <div class="row"><span class="price">${moneyHtml(p.$)}</span>${stockBadge(p.q)}</div>
      </div>
    </button>`;
  }

  function render() {
    const list = filtered();
    const groups = new Map();
    for (const p of list) {
      if (!groups.has(p.b)) groups.set(p.b, []);
      groups.get(p.b).push(p);
    }
    let html = "";
    for (const code of brandCodes) {
      const items = groups.get(code);
      if (!items) continue;
      items.sort(sorters[state.sort]);
      const inStock = items.filter((p) => (Number(p.q) || 0) > 0).length;
      html += `<section class="brand-sec" id="brand-${encodeURIComponent(code)}">
        <div class="brand-head"><h2>${esc(brandName(code))}</h2>
          <span class="meta">${items.length} product${items.length === 1 ? "" : "s"} · ${inStock} in stock</span>
          ${brandName(code).toUpperCase() !== code ? `<span class="code">Code: ${esc(code)}</span>` : ""}
          ${editMode ? `<button class="btn danger small" data-remove-brand="${esc(code)}">Remove brand</button>` : ""}</div>
        <div class="grid">${items.map(card).join("")}</div>
      </section>`;
    }
    $("sections").innerHTML = html;
    $("empty").hidden = list.length > 0;
    const brandsShown = groups.size;
    $("summary").textContent = `Showing ${list.length.toLocaleString()} of ${products.length.toLocaleString()} products across ${brandsShown} brand${brandsShown === 1 ? "" : "s"}` + (state.brand ? ` — ${brandName(state.brand)}` : "");
    renderNav();
  }

  function renderNav() {
    const f = $("brandFilter").value.toLowerCase();
    const counts = {};
    for (const p of products) counts[p.b] = (counts[p.b] || 0) + 1;
    let html = `<li class="all"><a href="#" data-brand="" class="${state.brand ? "" : "active"}">All brands <span class="n">${products.length}</span></a></li>`;
    for (const code of brandCodes) {
      const name = brandName(code);
      if (f && !name.toLowerCase().includes(f) && !code.toLowerCase().includes(f)) continue;
      html += `<li><a href="#" data-brand="${esc(code)}" class="${state.brand === code ? "active" : ""}">${esc(name)} <span class="n">${counts[code]}</span></a></li>`;
    }
    $("brandList").innerHTML = html;
    $("brandCount").textContent = `(${brandCodes.length})`;
  }

  function openModal(p) {
    current = p;
    $("mImg").src = imgUrl(p);
    $("mImg").alt = p.bn + " " + p.d;
    $("mBrand").textContent = p.bn;
    $("mTitle").textContent = p.d;
    const facts = [
      ["Item #", p.id],
      ["Brand", p.bn + (p.bn.toUpperCase() !== p.b ? ` (${p.b})` : "")],
      ["Pack size", p.p || "—"],
      ["Unit", p.u || "—"],
      ["Price (Level 1)", money(p.$)],
      ["On hand", num(p.q)],
      ["YTD qty sold", num(p.y)],
      ["Last sold", fmtDate(p.l)],
      ["Image", imageNote(p)],
    ];
    $("mFacts").innerHTML = facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    renderModalEdit(p);
    $("modal").hidden = false;
    $("mClose").focus();
  }
  const closeModal = () => { $("modal").hidden = true; };


  // ---------- Edit mode (admins only) ----------
  let editMode = false, current = null;
  const adminPass = () => sessionStorage.getItem("frasaAdmin") || "";

  async function adminFetch(url, opts = {}) {
    const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), "X-Admin-Password": adminPass() } });
    if (r.status === 401) { location.href = "/login?next=" + encodeURIComponent(location.pathname + location.hash); throw new Error("Please sign in again."); }
    if (!r.ok) {
      let msg = "Something went wrong. Please try again.";
      try { msg = (await r.json()).error || msg; } catch {}
      if (r.status === 403) { sessionStorage.removeItem("frasaAdmin"); setEditMode(false); }
      throw new Error(msg);
    }
    return r;
  }
  async function reloadEdits() {
    try {
      const r = await fetch("api/state", { cache: "no-store" });
      if (r.status === 401) { location.href = "/login"; return; }
      if (r.ok) edits = await r.json();
    } catch {}
    applyEdits();
    $("editBtn").hidden = !edits.editing;
    $("removedBtn").hidden = !editMode;
    $("removedBtn").textContent = `Removed (${Object.keys(edits.removed).length})`;
  }
  function setEditMode(on) {
    editMode = on;
    document.body.classList.toggle("editing", on);
    $("editBtn").textContent = on ? "Done editing" : "Edit";
    $("editBtn").classList.toggle("on", on);
    $("removedBtn").hidden = !on;
    $("editBar").hidden = !on;
    render();
    if (current && !$("modal").hidden) renderModalEdit(current);
  }
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3500);
  }
  function imageNote(p) {
    const e = photoEdit(p);
    if (e && e.removed) return "Drawn placeholder (photo removed on the website)";
    if (e) return "Photo uploaded on the website" + (e.at ? ` (${new Date(e.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })})` : "");
    if (p.ph) return p.src && p.src.s ? `Photo from ${p.src.s}` + (p.src.m ? ` (matched “${p.src.m}”)` : "") : "Photo";
    return "Drawn placeholder (no photo yet)";
  }

  function renderModalEdit(p) {
    const box = $("mEdit");
    if (!editMode) { box.hidden = true; box.innerHTML = ""; return; }
    const e = photoEdit(p);
    const canRemovePhoto = hasPhoto(p);
    const canReset = !!e && (p.ph || !e.removed);
    box.hidden = false;
    box.innerHTML = `
      <div class="edit-title">Edit this product</div>
      <div class="edit-actions">
        <button class="btn primary" data-act="upload">${hasPhoto(p) ? "Change photo" : "Add photo"}</button>
        ${canRemovePhoto ? '<button class="btn" data-act="removePhoto">Remove photo</button>' : ""}
        ${canReset ? `<button class="btn" data-act="reset">${p.ph ? "Go back to original photo" : "Undo photo change"}</button>` : ""}
      </div>
      <div class="edit-actions">
        <button class="btn danger" data-act="removeItem">Remove item from catalog</button>
      </div>`;
  }

  // Step-by-step confirmation so nothing is removed by accident.
  // steps: [{title, text, button, type?}] ; type = text the user must type to continue.
  function confirmSteps(steps) {
    return new Promise((resolve) => {
      let i = 0;
      const dlg = $("confirm");
      const show = () => {
        const s = steps[i];
        $("cStep").textContent = `Step ${i + 1} of ${steps.length}`;
        $("cTitle").textContent = s.title;
        $("cText").innerHTML = s.text;
        $("cTypeWrap").hidden = !s.type;
        $("cType").value = "";
        $("cTypeLabel").innerHTML = s.type ? `Type <b>${esc(s.type)}</b> to continue:` : "";
        $("cOk").textContent = s.button;
        $("cOk").disabled = !!s.type;
        dlg.hidden = false;
        (s.type ? $("cType") : $("cCancel")).focus();
      };
      const done = (ok) => { dlg.hidden = true; cleanup(); resolve(ok); };
      const onOk = () => { if (++i < steps.length) show(); else done(true); };
      const onCancel = () => done(false);
      const onType = () => {
        const want = steps[i].type || "";
        $("cOk").disabled = $("cType").value.trim().toUpperCase() !== want.toUpperCase();
      };
      const onKey = (e) => { if (e.key === "Enter" && !$("cOk").disabled) onOk(); };
      const cleanup = () => {
        $("cOk").removeEventListener("click", onOk); $("cCancel").removeEventListener("click", onCancel);
        $("cType").removeEventListener("input", onType); $("cType").removeEventListener("keydown", onKey);
      };
      $("cOk").addEventListener("click", onOk); $("cCancel").addEventListener("click", onCancel);
      $("cType").addEventListener("input", onType); $("cType").addEventListener("keydown", onKey);
      show();
    });
  }

  async function removeItem(p) {
    const ok = await confirmSteps([
      { title: `Remove “${p.d}”?`, button: "Yes, continue",
        text: `Item # <b>${esc(p.id)}</b> (${esc(p.bn)}) will be hidden from the catalog for everyone.<br>You can bring it back later under <b>Removed</b>.` },
      { title: "Confirm the item number", button: "Continue", type: p.id,
        text: "To make sure this is the right product, type its item number." },
      { title: "Last check", button: "Remove item",
        text: `Remove <b>${esc(p.d)}</b> from the catalog now?` },
    ]);
    if (!ok) return;
    await adminFetch("api/admin/remove", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "item", id: p.id, label: `${p.bn} · ${p.d}` }) });
    closeModal(); await reloadEdits(); render();
    toast(`Removed ${p.d}. Restore it any time under Removed.`);
  }
  async function removeBrand(code) {
    const name = brandName(code);
    const n = products.filter((p) => p.b === code).length;
    const ok = await confirmSteps([
      { title: `Remove the brand “${name}”?`, button: "Yes, continue",
        text: `This hides <b>${name === code ? esc(name) : esc(name) + " (" + esc(code) + ")"}</b> and all <b>${n}</b> of its products from the catalog for everyone.<br>You can bring it back later under <b>Removed</b>.` },
      { title: "Confirm the brand name", button: "Continue", type: name,
        text: "To make sure this is the right brand, type its name." },
      { title: "Last check", button: `Remove ${name}`,
        text: `Remove <b>${esc(name)}</b> and its <b>${n}</b> products now?` },
    ]);
    if (!ok) return;
    await adminFetch("api/admin/remove", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "brand", id: code, label: name }) });
    await reloadEdits(); render();
    toast(`Removed ${name}. Restore it any time under Removed.`);
  }
  async function removePhoto(p) {
    const ok = await confirmSteps([
      { title: "Remove this photo?", button: "Yes, continue",
        text: `The photo of <b>${esc(p.d)}</b> will be replaced by the drawn placeholder.` },
      { title: "Last check", button: "Remove photo", text: "Remove the photo now?" },
    ]);
    if (!ok) return;
    await adminFetch(`api/admin/photo/${encodeURIComponent(p.id)}`, { method: "DELETE" });
    await afterPhotoChange(p, "Photo removed.");
  }
  async function resetPhoto(p) {
    const ok = await confirmSteps([
      { title: p.ph ? "Go back to the original photo?" : "Undo the photo change?", button: "Yes, do it",
        text: "The photo uploaded on the website will be thrown away." },
    ]);
    if (!ok) return;
    await adminFetch(`api/admin/photo/${encodeURIComponent(p.id)}/reset`, { method: "POST" });
    await afterPhotoChange(p, p.ph ? "Original photo is back." : "Photo change undone.");
  }
  async function afterPhotoChange(p, msg) {
    await reloadEdits(); render();
    if (!$("modal").hidden) { $("mImg").src = imgUrl(p); openModal(p); }
    toast(msg);
  }

  // ---- photo editor: pick a file, preview the cleaned image, save ----
  const pe = { file: null, jpeg: null, method: "", item: null };
  function openPhotoEditor(p) {
    pe.item = p; pe.file = null; pe.jpeg = null;
    $("peTitle").textContent = `${hasPhoto(p) ? "Change" : "Add"} photo · ${p.d}`;
    $("peBefore").removeAttribute("src"); $("peAfter").removeAttribute("src");
    $("peCurrent").src = imgUrl(p);
    $("pePick").hidden = false; $("peResult").hidden = true; $("peSave").disabled = true;
    $("peMsg").textContent = "";
    if (er.on) stopErase();
    $("peSave").disabled = true;
    document.querySelector('input[name="peBg"][value="auto"]').checked = true;
    $("photoEditor").hidden = false;
  }
  async function processPhoto() {
    if (!pe.file) return;
    if (er.on) stopErase();
    const mode = document.querySelector('input[name="peBg"]:checked').value;
    $("pePick").hidden = true; $("peResult").hidden = false;
    $("peBefore").src = URL.createObjectURL(pe.file);
    $("peAfter").removeAttribute("src");
    $("peWorking").hidden = false; $("peSave").disabled = true;
    $("peMsg").textContent = "Cleaning up the photo… (this can take up to 15 seconds)";
    try {
      const r = await adminFetch("api/admin/preview", { method: "POST", headers: { "X-Background": mode }, body: pe.file });
      pe.method = r.headers.get("X-Clean-Method") || "";
      pe.jpeg = await r.blob();
      $("peAfter").src = URL.createObjectURL(pe.jpeg);
      $("peSave").disabled = false;
      $("peMsg").textContent = describeClean(pe.method);
    } catch (e) {
      $("peMsg").textContent = e.message;
    } finally { $("peWorking").hidden = true; }
  }
  function describeClean(m) {
    let msg = m.startsWith("removed background") ? "Background removed and replaced with white."
      : m.startsWith("used transparent") ? "Used the photo's transparent background."
      : m === "kept background" ? "Background kept; trimmed and centered."
      : m.startsWith("background removal found no product") ? "Couldn't find the product, so the background was kept."
      : m === "recentered" ? "Erased parts removed; photo trimmed and centered again." : m;
    const extra = m.match(/removed (\d+) extra item/);
    if (extra) msg += ` Also removed ${extra[1]} separate logo/label/icon${extra[1] === "1" ? "" : "s"}.`;
    return msg + " Something left over? Use \u201cErase parts\u201d to paint it out.";
  }

  // ---- eraser: paint over leftovers (labels, stickers, watermarks) with white ----
  const er = { on: false, drawing: false, undo: [], last: null };
  function startErase() {
    if (!pe.jpeg) return;
    const c = $("peCanvas"), ctx = c.getContext("2d");
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 700, 700);
      er.on = true; er.undo = []; $("peUndo").disabled = true;
      $("peAfter").hidden = true; c.hidden = false;
      $("peEraseTools").hidden = false; $("peErase").hidden = true;
      $("peSave").disabled = true;
      $("peAfterCap").textContent = "Paint over anything that should be removed";
      $("peMsg").textContent = "Paint over the parts you want gone, then click Apply.";
    };
    img.src = $("peAfter").src;
  }
  function stopErase() {
    er.on = false;
    $("peCanvas").hidden = true; $("peAfter").hidden = false;
    $("peEraseTools").hidden = true; $("peErase").hidden = false;
    $("peAfterCap").textContent = "How it will look";
    $("peSave").disabled = !pe.jpeg;
  }
  function canvasPoint(e) {
    const c = $("peCanvas"), r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
  }
  function paint(from, to) {
    const ctx = $("peCanvas").getContext("2d");
    const size = Number($("peBrush").value) * ($("peCanvas").width / $("peCanvas").getBoundingClientRect().width);
    ctx.strokeStyle = "#fff"; ctx.fillStyle = "#fff"; ctx.lineCap = "round"; ctx.lineWidth = size;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(to.x, to.y, size / 2, 0, Math.PI * 2); ctx.fill();
  }
  async function applyErase() {
    const blob = await new Promise((r) => $("peCanvas").toBlob(r, "image/jpeg", 0.95));
    stopErase();
    $("peWorking").hidden = false; $("peSave").disabled = true;
    $("peMsg").textContent = "Applying…";
    try {
      const r = await adminFetch("api/admin/preview", { method: "POST", headers: { "X-Background": "recenter" }, body: blob });
      pe.jpeg = await r.blob();
      pe.method = (pe.method ? pe.method + "; " : "") + "erased by hand";
      $("peAfter").src = URL.createObjectURL(pe.jpeg);
      $("peMsg").textContent = describeClean("recentered");
    } catch (e) { $("peMsg").textContent = e.message; }
    finally { $("peWorking").hidden = true; $("peSave").disabled = !pe.jpeg; }
  }

  async function savePhoto() {
    if (!pe.jpeg || !pe.item) return;
    $("peSave").disabled = true;
    $("peMsg").textContent = "Saving…";
    try {
      await adminFetch(`api/admin/photo/${encodeURIComponent(pe.item.id)}`, { method: "POST",
        headers: { "Content-Type": "image/jpeg", "X-Clean-Method": pe.method }, body: pe.jpeg });
      $("photoEditor").hidden = true;
      await afterPhotoChange(pe.item, "Photo saved.");
    } catch (e) { $("peMsg").textContent = e.message; $("peSave").disabled = false; }
  }
  function pickFile(f) {
    if (!f) return;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?)$/i.test(f.name || "")) { $("peMsg").textContent = "Please choose an image file."; return; }
    pe.file = f; processPhoto();
  }

  async function showRemoved() {
    await reloadEdits();
    const list = Object.values(edits.removed).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    $("rmList").innerHTML = list.length ? list.map((r) => `<li>
        <span><b>${r.kind === "brand" ? "Brand" : "Item"}</b> · ${esc(r.label || r.id)}
        <small>${r.kind === "item" ? "Item # " + esc(r.id) + " · " : ""}removed ${r.at ? new Date(r.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}</small></span>
        <button class="btn" data-restore-kind="${esc(r.kind)}" data-restore-id="${esc(r.id)}">Restore</button></li>`).join("")
      : '<li class="none">Nothing has been removed.</li>';
    $("removedPanel").hidden = false;
  }

  async function login() {
    $("loginMsg").textContent = "";
    $("loginPass").value = "";
    $("login").hidden = false;
    $("loginPass").focus();
  }
  async function submitLogin() {
    const pw = $("loginPass").value;
    if (!pw) return;
    sessionStorage.setItem("frasaAdmin", pw);
    try {
      await adminFetch("api/admin/check");
      $("login").hidden = true;
      setEditMode(true);
      toast("Edit mode is on.");
    } catch (e) { sessionStorage.removeItem("frasaAdmin"); $("loginMsg").textContent = e.message; }
  }

  // events
  let t;
  $("search").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; render(); }, 120); });
  $("inStock").addEventListener("change", (e) => { state.inStock = e.target.checked; render(); });
  $("sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  $("photoFilter").addEventListener("change", (e) => { state.photo = e.target.value; render(); });
  $("brandFilter").addEventListener("input", renderNav);
  $("brandList").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-brand]");
    if (!a) return;
    e.preventDefault();
    state.brand = a.dataset.brand;
    $("brandNav").classList.remove("open");
    render();
    window.scrollTo({ top: 0 });
    history.replaceState(null, "", state.brand ? "#" + encodeURIComponent(state.brand) : location.pathname);
  });
  $("sections").addEventListener("click", (e) => {
    const rb = e.target.closest("[data-remove-brand]");
    if (rb) { removeBrand(rb.dataset.removeBrand).catch((err) => toast(err.message)); return; }
    const c = e.target.closest(".card");
    if (c) openModal(byId.get(c.dataset.id));
  });
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  $("mClose").addEventListener("click", closeModal);
  $("mEdit").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !current) return;
    const p = current, run = { upload: () => openPhotoEditor(p), removePhoto: () => removePhoto(p), reset: () => resetPhoto(p), removeItem: () => removeItem(p) }[b.dataset.act];
    Promise.resolve(run && run()).catch((err) => toast(err.message));
  });
  $("editBtn").addEventListener("click", () => {
    if (editMode) { setEditMode(false); toast("Edit mode is off."); }
    else if (adminPass()) adminFetch("api/admin/check").then(() => setEditMode(true)).catch(login);
    else login();
  });
  $("loginGo").addEventListener("click", submitLogin);
  $("loginPass").addEventListener("keydown", (e) => { if (e.key === "Enter") submitLogin(); });
  $("loginCancel").addEventListener("click", () => { $("login").hidden = true; });
  $("removedBtn").addEventListener("click", () => showRemoved().catch((err) => toast(err.message)));
  $("rmClose").addEventListener("click", () => { $("removedPanel").hidden = true; });
  $("rmList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-restore-id]");
    if (!b) return;
    b.disabled = true;
    try {
      await adminFetch("api/admin/restore", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: b.dataset.restoreKind, id: b.dataset.restoreId }) });
      await showRemoved(); render(); toast("Restored.");
    } catch (err) { toast(err.message); b.disabled = false; }
  });
  $("peFile").addEventListener("change", (e) => { pickFile(e.target.files[0]); e.target.value = ""; });
  $("peDrop").addEventListener("dragover", (e) => { e.preventDefault(); $("peDrop").classList.add("over"); });
  $("peDrop").addEventListener("dragleave", () => $("peDrop").classList.remove("over"));
  $("peDrop").addEventListener("drop", (e) => { e.preventDefault(); $("peDrop").classList.remove("over"); pickFile(e.dataTransfer.files[0]); });
  document.addEventListener("paste", (e) => {
    if ($("photoEditor").hidden || !$("pePick").offsetParent) return;
    const f = [...(e.clipboardData?.files || [])][0];
    if (f) pickFile(f);
  });
  document.querySelectorAll('input[name="peBg"]').forEach((r) => r.addEventListener("change", processPhoto));
  $("peAgain").addEventListener("click", () => { $("pePick").hidden = false; $("peResult").hidden = true; $("peSave").disabled = true; $("peMsg").textContent = ""; });
  $("peSave").addEventListener("click", savePhoto);
  $("peErase").addEventListener("click", startErase);
  $("peEraseCancel").addEventListener("click", () => { stopErase(); $("peMsg").textContent = describeClean(pe.method); });
  $("peEraseApply").addEventListener("click", applyErase);
  $("peUndo").addEventListener("click", () => {
    const prev = er.undo.pop();
    if (prev) $("peCanvas").getContext("2d").putImageData(prev, 0, 0);
    $("peUndo").disabled = !er.undo.length;
  });
  $("peCanvas").addEventListener("pointerdown", (e) => {
    if (!er.on) return;
    const ctx = $("peCanvas").getContext("2d");
    er.undo.push(ctx.getImageData(0, 0, 700, 700)); if (er.undo.length > 20) er.undo.shift();
    $("peUndo").disabled = false;
    er.drawing = true; er.last = canvasPoint(e);
    $("peCanvas").setPointerCapture(e.pointerId);
    paint(er.last, er.last);
  });
  $("peCanvas").addEventListener("pointermove", (e) => {
    if (!er.drawing) return;
    const p = canvasPoint(e); paint(er.last, p); er.last = p;
  });
  ["pointerup", "pointercancel"].forEach((t) => $("peCanvas").addEventListener(t, () => { er.drawing = false; }));
  $("peCancel").addEventListener("click", () => { $("photoEditor").hidden = true; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("confirm").hidden) { $("cCancel").click(); return; }
      if (!$("photoEditor").hidden) { $("photoEditor").hidden = true; return; }
      if (!$("login").hidden) { $("login").hidden = true; return; }
      if (!$("removedPanel").hidden) { $("removedPanel").hidden = true; return; }
      closeModal(); $("brandNav").classList.remove("open");
    }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); $("search").focus(); }
  });
  $("menuBtn").addEventListener("click", () => $("brandNav").classList.toggle("open"));

  const fromHash = decodeURIComponent(location.hash.slice(1));
  if (fromHash && C.brands[fromHash]) state.brand = fromHash;
  applyEdits();
  $("foot").textContent = `Frasa internal use only · Catalog built ${fmtDate(C.generated)} from ${C.source}`;
  render();
  // ---------- Home-screen app ----------
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  document.body.classList.toggle("standalone", standalone);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  // Android / Chrome / Edge: offer an "Install app" button when the browser allows it.
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; $("installBtn").hidden = false; });
  $("installBtn").addEventListener("click", async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    installEvt = null; $("installBtn").hidden = true;
  });
  window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; toast("Frasa was added to your Home Screen."); });
  // iPhone / iPad Safari has no install button: show how, once.
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios && !standalone && !localStorage.getItem("frasaIosTip")) $("iosTip").hidden = false;
  $("iosTipClose").addEventListener("click", () => { $("iosTip").hidden = true; localStorage.setItem("frasaIosTip", "1"); });
  window.addEventListener("offline", () => toast("You're offline. Showing the products saved on this device."));
  window.addEventListener("online", () => toast("Back online."));

  reloadEdits().then(() => {
    render();
    if (edits.editing && adminPass()) adminFetch("api/admin/check").then(() => setEditMode(true)).catch(() => {});
  });
})();
