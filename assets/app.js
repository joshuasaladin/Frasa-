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
  const products = C.products.map((p) => ({
    ...p,
    bn: brandName(p.b),
    hay: [p.id, p.d, p.b, brandName(p.b), p.p, p.u].join(" ").toLowerCase(),
  }));
  const brandCodes = Object.keys(C.brands).sort((a, b) => brandName(a).localeCompare(brandName(b)));
  const byId = new Map(products.map((p) => [p.id, p]));

  const state = { q: "", brand: "", inStock: false, sort: "name", photo: "" };
  const hasPhoto = (p) => p.ph;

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
      <div class="img"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.bn + " " + p.d)}"></div>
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
          ${brandName(code).toUpperCase() !== code ? `<span class="code">Code: ${esc(code)}</span>` : ""}</div>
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
    $("mImg").src = p.img;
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
      ["Image", hasPhoto(p) ? (p.src && p.src.s ? `Photo from ${p.src.s}` + (p.src.m ? ` (matched “${p.src.m}”)` : "") : "Photo") : "Drawn placeholder (no photo yet)"],
    ];
    $("mFacts").innerHTML = facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    $("modal").hidden = false;
    $("mClose").focus();
  }
  const closeModal = () => { $("modal").hidden = true; };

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
    const c = e.target.closest(".card");
    if (c) openModal(byId.get(c.dataset.id));
  });
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  $("mClose").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeModal(); $("brandNav").classList.remove("open"); }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); $("search").focus(); }
  });
  $("menuBtn").addEventListener("click", () => $("brandNav").classList.toggle("open"));

  const fromHash = decodeURIComponent(location.hash.slice(1));
  if (fromHash && C.brands[fromHash]) state.brand = fromHash;
  $("foot").textContent = `Frasa internal use only · Catalog built ${fmtDate(C.generated)} from ${C.source}`;
  render();
})();
