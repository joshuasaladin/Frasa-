"""Build the Frasa brand catalog website data from the inventory spreadsheet.

Usage:
    python3 tools/build_catalog.py [path/to/INVENTORY_BRANDS.xlsx]

Reads the sheet (columns: Item Number, Description Line 1, Brand Name,
Pack Size, Unit of Measure, On Hand Quantity, Level 1, Item YTD Quantity,
Item Last Sold Date), draws a white-background product image for every
item into images/products/, and writes data/catalog.js for index.html.

Real product photos: put a file named after the item number in photos/
(for example photos/111173.jpg, .jpeg, .png or .webp) and run this script
again. The photo then replaces the drawn image for that item.
"""
import datetime
import json
import os
import sys

import openpyxl

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from product_art import render  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Spreadsheet brand codes -> full brand names shown on the site.
BRAND_NAMES = {
    "FROSTY AC": "Frosty Acres", "HAAGEN DZ": "Häagen-Dazs", "BETTY CRK": "Betty Crocker",
    "NATURE V": "Nature Valley", "OLD EL PS": "Old El Paso", "HUNGRY JA": "Hungry Jack",
    "GREEN GNT": "Green Giant", "PAR EXCEL": "Par Excellence", "OTIS SPUN": "Otis Spunkmeyer",
    "COTTONLE": "Cottonelle", "JONES DY": "Jones Dairy Farm", "MIA BEEF": "Miami Beef",
    "MC.VITE": "McVitie's", "DOMINO (FL CRS)": "Domino", "SPARK ICE": "Sparkling Ice",
    "FIBER  ONE": "Fiber One", "KUHNE": "Kühne", "GWOON": "G'woon", "DEL MONTE": "Del Monte",
    "KELLOGGS": "Kellogg's", "SMUCKERS": "Smucker's", "M&M": "M&M's", "XL ENERGY": "XL Energy",
    "AMERICA FRESH": "America Fresh", "CAFE ST DOMINGO": "Café Santo Domingo",
    "SUNSHINE SNACKS": "Sunshine Snacks", "DEL CARIBE": "Del Caribe", "EURO BAKE": "Euro Bake",
    "SUPER BLANKO": "Super Blanko", "SUPER FRY": "Super Fry", "LA PALMA": "La Palma",
    "BAJO CERO": "Bajo Cero", "GOLD MEDAL": "Gold Medal", "CHEX MIX": "Chex Mix",
    "REDBAND": "Red Band", "CARRS": "Carr's", "SWEETDISC": "Sweetdisc", "DAILY DUT": "Daily Dut",
}
SHORT_LABEL = {"CAFE ST DOMINGO": "Santo Domingo", "SUNSHINE SNACKS": "Sunshine",
               "AMERICA FRESH": "America Fresh", "OTIS SPUN": "Otis Spunkmeyer"}


def brand_name(code):
    code = (code or "").strip()
    if code in BRAND_NAMES:
        return BRAND_NAMES[code]
    if len(code) <= 3:
        return code
    return " ".join(w.capitalize() for w in code.split())


def find_photo(item):
    for ext in ("jpg", "jpeg", "png", "webp"):
        p = os.path.join(ROOT, "photos", f"{item}.{ext}")
        if os.path.exists(p):
            return f"photos/{item}.{ext}"
    return None


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data", "INVENTORY_BRANDS.xlsx")
    ws = openpyxl.load_workbook(src, data_only=True, read_only=True).active
    rows = ws.iter_rows(values_only=True)
    header = [str(h).strip() if h else "" for h in next(rows)]
    col = {name: header.index(name) for name in header if name}

    def get(r, name):
        i = col.get(name)
        return r[i] if i is not None and i < len(r) else None

    srcfile = os.path.join(ROOT, "data", "photo_sources.json")
    photo_src = json.load(open(srcfile)) if os.path.exists(srcfile) else {}

    out_dir = os.path.join(ROOT, "images", "products")
    os.makedirs(out_dir, exist_ok=True)
    keep = set()
    products, shapes = [], {}
    for r in rows:
        item = get(r, "Item Number")
        if item in (None, ""):
            continue
        item = str(item).strip()
        if item.endswith(".0"):
            item = item[:-2]
        desc = str(get(r, "Description Line 1") or "").strip()
        code = str(get(r, "Brand Name") or "OTHER").strip()
        pack = str(get(r, "Pack Size") or "").strip()
        uom = str(get(r, "Unit of Measure") or "").strip()
        last = get(r, "Item Last Sold Date")
        if isinstance(last, (datetime.date, datetime.datetime)):
            last = last.strftime("%Y-%m-%d")
        price = get(r, "Level 1")
        name = brand_name(code)

        svg, shape = render(item, code, SHORT_LABEL.get(code, name), desc, pack, uom)
        fname = f"{item}.svg"
        with open(os.path.join(out_dir, fname), "w", encoding="utf-8") as fh:
            fh.write(svg)
        keep.add(fname)
        shapes[shape] = shapes.get(shape, 0) + 1

        products.append({
            "id": item,
            "d": desc,
            "b": code,
            "p": pack,
            "u": uom,
            "q": get(r, "On Hand Quantity"),
            "$": round(float(price), 2) if isinstance(price, (int, float)) else None,
            "y": get(r, "Item YTD Quantity"),
            "l": last,
            "img": f"img/{item}",
            "ph": bool(find_photo(item)),
        })
        ps = photo_src.get(item)
        if find_photo(item) and ps:
            products[-1]["src"] = {"m": ps.get("match"), "s": ps.get("source"), "pg": ps.get("page"),
                                   "k": ps.get("score"), "lock": ps.get("locked", False)}

    for f in os.listdir(out_dir):  # drop images of items no longer in the sheet
        if f.endswith(".svg") and f not in keep:
            os.remove(os.path.join(out_dir, f))

    brands = {}
    for p in products:
        brands.setdefault(p["b"], brand_name(p["b"]))
    payload = {
        "generated": datetime.date.today().isoformat(),
        "source": os.path.basename(src),
        "brands": brands,
        "products": products,
    }
    with open(os.path.join(ROOT, "data", "catalog.js"), "w", encoding="utf-8") as fh:
        fh.write("window.CATALOG = ")
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print(f"{len(products)} products, {len(brands)} brands")
    print("image shapes:", dict(sorted(shapes.items(), key=lambda kv: -kv[1])))


if __name__ == "__main__":
    main()
