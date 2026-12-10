"""Match catalog items to product photos from a brand's public product list,
then download them into photos/<item>.jpg on a white square background.

Each brand source is a JSON list of candidates: {"title", "url", "size_oz"?, "page"?}.
Results (and match scores, for review) go to data/photo_sources.json.
"""
import io
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES = os.path.join(ROOT, "data", "photo_sources.json")

STOP = {"W", "WITH", "AND", "THE", "OF", "IN", "&", "A", "FOR", "XXX", "SRP", "CT", "OZ", "LB", "LBS",
        "GR", "G", "KG", "ML", "L", "LT", "LTR", "FL", "PACK", "PK", "CASE", "JAR", "BOTTLE", "BTL"}
SYN = {"GRND": "GROUND", "GRD": "GROUND", "PWD": "POWDER", "PWDR": "POWDER", "SEAS": "SEASONING",
       "SEASON": "SEASONING", "LEAVES": "LEAF", "SEEDS": "SEED", "STICKS": "STICK", "FLAKES": "FLAKE",
       "PEPPERCORN": "PEPPER", "GRANULATED": "GRANULATED", "WITHOUT": "NO", "W/O": "NO",
       "IMIT": "IMITATION", "CRUSHED": "CRUSHED", "ANNATO": "ANNATTO", "CHOC": "CHOCOLATE",
       "ORG": "ORGANIC", "CUMMIN": "CUMIN", "SPRINKLE": "SPRINKLES", "TEAS": "TEA"}
GENERIC = {"LEAF", "WHOLE", "GROUND", "POWDER", "SEED", "SEASONING", "ORGANIC", "TEA", "NO", "SALT",
           "PEPPER", "SAUCE", "MIX", "FLAKE", "STICK", "MINCED", "OIL", "CUT", "SLICED", "ORIGINAL", "JUICE",
           "SWEET", "HOT", "RED", "WHITE", "BLACK", "GREEN", "YELLOW", "EXTRA", "CLASSIC", "REGULAR", "FREE",
           "SUGAR", "LARGE", "SMALL", "MINI", "BIG", "VALUE", "FAMILY", "SIZE", "BAG", "BOX", "CAN"}
UNIT_OZ = {"OZ": 1, "LB": 16, "LBS": 16, "G": 0.03527, "GR": 0.03527, "KG": 35.27, "ML": 0.0338,
           "L": 33.8, "LT": 33.8, "LTR": 33.8, "LITER": 33.8, "LITRE": 33.8, "FLOZ": 1}


def tokens(text):
    t = text.upper().replace("ALL SPICE", "ALLSPICE").replace("M.S.G", "MSG").replace("&", " ").replace("/", " ").replace("-", " ")
    t = re.sub(r"\b\d+([.,]\d+)?\s*(OZ|LB|LBS|G|GR|KG|ML|L|LT|LTR|CT)\b", " ", t)
    t = re.sub(r"[^A-Z ]", " ", t)
    out = set()
    for w in t.split():
        w = SYN.get(w, w)
        if w in STOP or len(w) < 2:
            continue
        if w.endswith("S") and len(w) > 4 and w not in ("SPRINKLES", "HERBS", "MOLASSES", "GRASS"):
            w = w[:-1]
        out.add(w)
    return out


def size_oz(text):
    """First size found in text, in ounces (handles '10.5 OZ', '10-5-oz', '1 liter', '2 LB')."""
    t = text.upper().replace(",", ".")
    t = re.sub(r"(\d+)-(\d+)-(OZ|LB|FL)", r"\1.\2 \3", t)
    t = t.replace("-", " ")
    m = re.search(r"(\d+(?:\.\d+)?)\s*(FL\s*OZ|OZ|LBS?|KG|GR|G|ML|LTR|LITERS?|LITRES?|LT|L)\b", t)
    if not m:
        return None
    unit = m.group(2).replace(" ", "")
    unit = {"FLOZ": "FLOZ", "LITERS": "LITER", "LITRES": "LITRE"}.get(unit, unit)
    return float(m.group(1)) * UNIT_OZ.get(unit, 1)


def unit_size(pack):
    p = (pack or "").upper()
    if "/" in p:
        p = p.split("/")[-1]
    return size_oz(p)


def score(desc, pack, cand):
    a = tokens(desc)
    b = tokens(cand["title"])
    if not a or not b:
        return 0
    if (a - GENERIC) and not ((a & b) - GENERIC):
        return 0  # only generic words in common (e.g. "leaf", "ground"): not the same product
    key = {w for w in a - GENERIC if len(w) > 2}
    if key and len(key & b) / len(key) < 0.6:
        return 0  # most of the product's key words are missing: likely another flavor/variant
    inter = len(a & b)
    s = inter / len(a | b) + 0.25 * inter / len(a)
    for flag in ("ORGANIC", "NO", "SALT", "SMOKED", "WHOLE", "GROUND", "SUGAR", "FREE", "LITE", "DECAF", "SPICY",
                 "CRUNCHY", "CREAMY", "CHILI", "BLACK", "REDUCED", "MINI", "LIGHT", "DIET", "ZERO"):
        if (flag in a) != (flag in b):
            s -= 0.4
    us, cs = unit_size(pack), cand.get("size_oz")
    if us and cs:
        r = max(us, cs) / min(us, cs)
        s += 0.25 if r < 1.08 else (-0.1 if r > 1.5 else 0)
    return s


def best_match(desc, pack, cands, threshold=0.6):
    ranked = sorted(((score(desc, pack, c), c) for c in cands), key=lambda x: -x[0])
    if ranked and ranked[0][0] >= threshold:
        return ranked[0]
    return None


def load_sources():
    if os.path.exists(SOURCES):
        return json.load(open(SOURCES))
    return {}


def save_sources(src):
    with open(SOURCES, "w") as fh:
        json.dump(src, fh, indent=1, sort_keys=True)


def download_photo(url, item, size=700):
    from PIL import Image
    url = re.sub(r"^http://", "https://", url)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (FrasaCatalog)"})
    data = urllib.request.urlopen(req, timeout=60).read()
    im = Image.open(io.BytesIO(data))
    im.load()
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert("RGB")
    # trim near-white margins, then center on a white square with even padding
    gray = im.convert("L").point(lambda v: 255 if v < 245 else 0)
    box = gray.getbbox()
    if box:
        im = im.crop(box)
    w, h = im.size
    side = int(max(w, h) * 1.12)
    canvas = Image.new("RGB", (side, side), (255, 255, 255))
    canvas.paste(im, ((side - w) // 2, (side - h) // 2))
    canvas = canvas.resize((size, size), Image.LANCZOS)
    out = os.path.join(ROOT, "photos", f"{item}.jpg")
    canvas.save(out, "JPEG", quality=84, optimize=True)
    return out
