"""Draws a clean product image (SVG, white background) for a catalog item.

The package shape is picked from the product description (jar, can, bottle,
bag, box, ...). Colors come from the brand and from flavor words in the
description, and the label carries the brand, product name and pack size.
"""
import hashlib
import re
from xml.sax.saxutils import escape

W = H = 400

# ---------------------------------------------------------------- colors

BRAND_COLORS = {
    "BADIA": "#c8102e", "ROLAND": "#1f4e8c", "AMERICA FRESH": "#0a7bc2",
    "HAAGEN DZ": "#5b1f3a", "HUGGIES": "#e2231a", "EMERALD": "#1b8a5a",
    "KELLOGGS": "#d52b1e", "BON": "#e30613", "BETTY CRK": "#d71920",
    "HAK": "#2c6e3f", "DEL MONTE": "#e4002b", "OH": "#5a7d2a",
    "SPARK ICE": "#7d3c98", "VERKADE": "#a0122a", "KOTEX": "#1c1c1c",
    "JUMEX": "#00843d", "NATURE V": "#2e7d32", "AVIKO": "#f39200",
    "OLD EL PS": "#c8102e", "SMUCKERS": "#b5121b", "FROSTY AC": "#0076c0",
    "DEL CARIBE": "#00818a", "SUNSHINE SNACKS": "#f6a600", "EURO BAKE": "#8b5a2b",
    "DEPEND": "#5c2d91", "PAR EXCEL": "#1d4f91", "LIMAR": "#00a3e0",
    "SUPER BLANKO": "#0057b8", "CAFE ST DOMINGO": "#6b3e26",
    "DOMINO (FL CRS)": "#f2c500", "CONIMEX": "#c4161c", "LA PALMA": "#1e7b34",
    "NATRUE": "#7aa33a", "HUNGRY JA": "#1d3f8f", "EGGO": "#f4b400",
    "OTIS SPUN": "#7a1f2b", "BAJO CERO": "#0093d0", "GWOON": "#e85d04",
    "POISE": "#7a4ea3", "BLUEBIRD": "#2a62b8", "GOLD MEDAL": "#1b4d9b",
    "CHEX MIX": "#d0202f", "BUGLES": "#e4572e", "JIF": "#1f6fb2",
    "COUNTRE": "#3a86c8", "SULTANA": "#c2185b", "KUHNE": "#00733c",
    "REDBAND": "#e2001a", "COTTONLE": "#2f7cc4", "RYC": "#8b1e1e",
    "GREEN GNT": "#2f8f3a", "FIBER  ONE": "#3b5ca8", "SWEETDISC": "#8d5524",
    "CARRS": "#b0122a", "HONIG": "#e30613", "KLEENEX": "#0072ce",
    "XL ENERGY": "#111111", "CRISCO": "#0055a5", "MIA BEEF": "#9b1b1b",
    "VENCO": "#222222", "QUALIKO": "#f5a300", "SUPER FRY": "#f2a900",
    "JONES DY": "#7c2529", "DOVE": "#4b2a1a", "SCOTT": "#0062b1",
    "NALDONI": "#2e5d34", "ORO": "#d4a017", "SNICKERS": "#5a3018",
    "M&M": "#6b3a1f", "TWIX": "#c8102e", "MC.VITE": "#c8102e",
    "DAILY DUT": "#2a6fdb",
}
PALETTE = ["#c0392b", "#2471a3", "#1e8449", "#b9770e", "#6c3483", "#117a65",
           "#a04000", "#1a5276", "#922b21", "#7d6608"]

FLAVORS = [
    (r"STRAWB|RASPB|CHERRY|BERRIES|ROSES|PINK|RED VELVET|TOMATO|PIRIPIRI|CRANBERRY|PUNCH|HIBISCUS|JAMAICA|BEET|BIETEN|PAPRIKA|CAYENNE|SRIRACHA|CHILI|GHOST|HABANERO|AARDBEI", "#d8344a"),
    (r"CHOC|COCOA|MOCHA|BROWNIE|FUDGE|COFFEE|ESPRESSO|CAFE|CARACOLILLO|DROP|PUUR|COLA|CINNAMON|NUTMEG|CLOVES|ALL SPICE|BBQ|SMOKE|BRISKET|KETJAP|BALSAMIC|HOISIN|OYSTER SAUCE|SOY", "#6b3a22"),
    (r"VANILLA|VANILLE|CREAM|COCONUT|WHITE|MILK|MELK|OAT|ALMOND|RICE|SUGAR|FLOUR|SALT|GARLIC|ONION|YUCA|POTATO|FRIES|CHURRO|PASTRY|DOUGH|NOODLE|RAMEN|MIE", "#efe3c4"),
    (r"MANGO|ORANGE|PEACH|APRICOT|PUMPKIN|CARROT|WORTEL|TURMERIC|CURRY|SAFFRON|ANNATTO|SAZON|CHEESE|CHEDDAR|NACHO|QUESO|CHEETO|PAPAYA|PASSION|SWEET POTATO|PLANTAIN|SAMBAL", "#ef8a17"),
    (r"LEMON|LIME|CITRUS|PINEAPPLE|ANANAS|BANANA|CORN|HONEY|GOLD|YELLOW|AMARILLO|MUSTARD|MAIZ|EGG|WAFFLE|PANCAKE|BRINTA|GRANOLA|OATS|CRACK|DEMERARA|TURBINADO|GINGER", "#f2c12e"),
    (r"GREEN|PEAS|BEANS|BONEN|BROCCOLI|OKRA|SPINA|BASIL|PARSLEY|CILANTRO|OREGANO|THYME|ROSEMARY|DILL|MINT|MATCHA|PISTACHIO|OLIVE|KIWI|APPLE|PEAR|EUCALY|AUGURK|PICKLE|CAPERS|HERB|ARTICHOKE|SPINACH|SPERZIE|HARICOT", "#5a9e3a"),
    (r"BLUE|BLUEBERRY|BOSVRUCHT|GRAPE|LAVENDER|VIOLET|PURPLE|BLACKBERRY|PLUM|RAISIN|WINTER|SPRING|FRESH|OCEAN|BRIZA|WATER", "#5b6fd6"),
    (r"BEEF|STEAK|PORK|BIRRIA|CHURRASCO|FAJITA|SAUSAGE|PATT", "#b23a3a"),
    (r"CHICKEN|POULTRY|GRILLERS", "#e9b48a"),
    (r"SHRIMP|SALMON|CRAB|SEAFOOD|CLAMS|OYSTER|MUSSEL|SARDINE|ANCHOV|MACKEREL|TUNA|SWAI", "#f19a7b"),
]


def h(text):
    return int(hashlib.md5(text.encode()).hexdigest(), 16)


def brand_color(brand):
    return BRAND_COLORS.get(brand) or PALETTE[h(brand) % len(PALETTE)]


def flavor_color(desc, fallback):
    for pat, col in FLAVORS:
        if re.search(pat, desc):
            return col
    return fallback


def mix(c1, c2, t):
    a = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def dark(c, t=0.35):
    return mix(c, "#000000", t)


def light(c, t=0.55):
    return mix(c, "#ffffff", t)


def is_light(c):
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    return (0.299 * r + 0.587 * g + 0.114 * b) > 170


# ---------------------------------------------------------------- shape choice

def oz_of(pack):
    """Rough single-unit size in ounces from a pack string like '12/10.5 OZ'."""
    p = (pack or "").upper()
    m = re.search(r"/\s*([\d.]+)\s*(OZ|LB|GR|G|KG|ML|L|LT|LTR)\b", p)
    if not m:
        return None
    v = float(m.group(1))
    unit = m.group(2)
    return v * {"OZ": 1, "LB": 16, "GR": 0.035, "G": 0.035, "KG": 35.3,
                "ML": 0.034, "L": 33.8, "LT": 33.8, "LTR": 33.8}[unit]


def choose_shape(brand, desc, pack, uom):
    d = desc.upper()
    p = (pack or "").upper()
    b = brand

    def has(*words):
        return any(w in d for w in words)

    def word(*words):
        return any(re.search(r"\b" + re.escape(w) + r"\b", d) for w in words)

    if has("INDENT"):
        return "box"
    if uom == "PAIL" or has("BUCKET 4KG") or "BUCKET" in p:
        return "bucket"
    # ice cream
    if b in ("HAAGEN DZ", "BON", "SNICKERS", "M&M", "TWIX", "DOVE"):
        if has("BULK") or "GAL" in p or uom == "TUB":
            return "bucket"
        if has("CUPS"):
            return "tub"
        if has("BAR", "POPSICLE", "COOKIE", "TWIX IC", "DOVEBAR", "SANDWICH"):
            return "bar"
        if has("BULK") or "GAL" in p or uom == "TUB":
            return "bucket"
        return "tub"
    if b == "SWEETDISC":
        return "bucket"
    # seafood tins
    if has("SARDINE", "ANCHOV", "MACKEREL FILL", "MUSSELS", "OYSTERS SMOKED", "OYSTERS  SMOKED", "SNAIL"):
        if has("JAR"):
            return "jar"
        if has("TOMATO", "TOM.SCE", "IN WATER") and "4.38" not in p:
            return "can"
        return "tin"
    if has("SKEWER", "TOOTHPICK", "STIRRER", "WOODEN"):
        return "box"
    if has("RAMEN"):
        return "pouch"
    if has("NOODLES CUP"):
        return "cup"
    # paper goods / disposables
    if b in ("FROSTY AC", "GREEN GNT", "AVIKO", "BAJO CERO"):
        return "bag"
    if has("CUP RIPPLE", "CUP DOUBLE", "PET CUP", "SOUP CUP", "SAUCE CUP", "TUMBLER", "PAPER STRAW", "BOWL") or (b == "EMERALD" and word("LID", "GLASS")):
        return "cup"
    if has("CLAMSHELL", "BOX PIZZA", "HAMBURGER BOX", "PAPER BOX", "ICE BUCKET"):
        return "box"
    if b in ("EURO BAKE", "OTIS SPUN") and not has("PUFF PASTRY"):
        return "bread"
    if has("TOILET PAPER", "KITCHEN TOWEL", "TOWEL", "NAPKIN", "ROLLS"):
        return "pack"
    if has("TISSUE", "KLEENEX", "POCKET PACK") or b == "KLEENEX":
        return "box"
    if b in ("HUGGIES", "DEPEND") or has("DIAPER", "UNDERWEAR", "PULLUPS", "GOODNITES"):
        if has("WIPES", "NATURAL CARE", "SIMPLY CLEAN", "SIMP CLEAN", "REFRESHING CLEAN"):
            return "wipes"
        return "pack"
    if b == "COTTONLE":
        return "pack" if has("ROLLS") else "wipes"
    if b in ("POISE", "KOTEX"):
        return "box"
    # meat & seafood
    if b in ("RYC", "MIA BEEF", "JONES DY", "QUALIKO"):
        return "tray"
    if b == "DEL CARIBE":
        return "bag"
    # bakery
    if b in ("EURO BAKE",) or has("MUFFIN", "DANISH", "CROISSANT", "BAGUETTE", "CIABATTA"):
        return "bread"
    if has("PUFF PASTRY"):
        return "box"
    # cleaning
    if has("POWDER DETERGENT"):
        return "bucket" if ("5KG" in d or "5 KG" in p or "4KG" in d) else "box"
    if has("SCENT BOOSTER"):
        return "jug"
    if has("LIQUID DETERGENT", "SOFTENER", "BLEACH"):
        return "jug"
    if has("DISH SOAP", "CLEANER", "DISINFECTANT"):
        return "bottle"
    if b == "ORO" or has("JABON"):
        return "soap"
    if has("COOKING SPRAY"):
        return "spray"
    # drinks
    if b == "XL ENERGY":
        return "slimcan"
    if word("CAN") or has("LYCHEES", "MANGO SLICED", "IN JUICE", "IN LIGHT SYRUP", "HEAVY SYRUP", "CLAMS", "OYSTERS WHOLE", "COCONUT MILK", "PEACH HALVES", "PEAR HALVES"):
        return "can"
    if b == "SPARK ICE":
        return "bottle"
    if b in ("NATRUE", "DAILY DUT", "JUMEX"):
        return "carton"
    if b == "COUNTRE":
        return "bottle"
    if b == "BLUEBIRD":
        return "can" if "11.5" in p else "bottle"
    if (word("OIL", "VINEGAR", "SYRUP", "KETJAP", "SAUCE", "MARINADE", "EXTRACT", "JUICE")
            or has("VANILLA IMIT", "COLORING YELLOW")) and not has("SAUCE PIZZA", "SATESAUS", "IN OIL", "MINCED"):
        if b == "BADIA" and has("COLORING") and (oz_of(p) or 0) < 10:
            return "jar"
        return "bottle"
    if has("SAUCE PIZZA"):
        return "can"
    # pantry
    if b in ("HAK", "KUHNE", "SMUCKERS", "JIF") or has("PRESERVES", "JAM", "JELLY", "PEANUT BUTTER", "OLIVES", "CAPERS", "SAMBAL", "SATESAUS", "MINCED", "CHUTNEY", "ONIONS COCKTAIL", "GLASS JAR", "PICCALILLY"):
        if "6/10" == p.strip() or "QTS" in p:
            return "can" if "6/10" == p.strip() else "jar"
        return "jar"
    if p.strip().startswith("6/10") or "#10" in d:
        return "can"
    if b in ("DEL MONTE", "LA PALMA", "OH", "GWOON") or has("BEANS", "COCONUT MILK", "HEARTS OF PALM", "MUSHROOM", "BAMBOO SHOOT", "WATER CHESTNUT", "BABY CORN", "LYCHEES", "MANGO SLICED", "TUNA", "CRAB MEAT", "CLAMS", "OYSTERS WHOLE", "MACKEREL", "SHRIMP IN WATER", "ARTICHOKE", "SHORTENING", "SNAIL"):
        return "can"
    if b == "CAFE ST DOMINGO":
        if has("CAN"):
            return "can"
        if has("POUCH"):
            return "pouch"
        return "bag"
    if b == "BADIA":
        if has("TEA"):
            return "box"
        if has("GRINDER"):
            return "grinder"
        o = oz_of(p) or 1
        if o <= 1.6 and p.startswith(("12/", "10/", "8/")):
            return "pouch"
        if o >= 16:
            return "tubjar"
        return "jar"
    # bags
    if b in ("FROSTY AC", "GREEN GNT", "AVIKO", "BAJO CERO", "PAR EXCEL", "NALDONI", "GOLD MEDAL", "REDBAND", "VENCO", "SUNSHINE SNACKS", "BUGLES", "CHEX MIX") or has("RICE", "FLOUR", "SUGAR WHITE BAG", "SUGAR BROWN BAG", "POTATO", "QUINOA", "COUSCOUS"):
        if has("SUGAR WHITE PC", "TURBINADO"):
            return "box"
        if has("SUN MIX") or (b == "BUGLES" and has("SINGLES")) or (b == "CHEX MIX" and "60/" in p):
            return "box"
        return "bag"
    if b == "DOMINO (FL CRS)":
        return "bag" if has("BAG") or "2 LBS" in p else "box"
    if b == "CONIMEX" and has("MIX VOOR"):
        return "pouch"
    if has("SOEP", "SEASONING", "MASHED POT"):
        return "pouch"
    if b == "VERKADE" and has("REPEN"):
        return "bar"
    if has("BAR", "BARS"):
        return "box"
    return "box"


# ---------------------------------------------------------------- label text

CLEAN_PATTERNS = [
    r"\[[^\]]*\]", r"\(SRP[^)]*\)?", r"SRP\s*\(?[\d.]+\)?", r"\bSRP\b", r"\bXXX\b",
    r"\b\d{5,}[A-Z]?\b", r"#\d+", r"\(\d+\.\d+\)",
]


def clean_name(desc):
    s = desc.upper()
    for pat in CLEAN_PATTERNS:
        s = re.sub(pat, " ", s)
    s = re.sub(r"\s+", " ", s).strip(" -_`")
    return s or desc.upper()


def wrap(text, width, max_lines):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        if len(w) > width:
            w = w[:width]
        if not cur:
            cur = w
        elif len(cur) + 1 + len(w) <= width:
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        last = lines[-1]
        lines[-1] = (last[: max(0, width - 1)]).rstrip() + "…"
    return lines


def label_block(cx, top, width, height, brand_name, name, size, ink, accent):
    """Brand name, product name and size centered in a label area."""
    # characters per line from width; product name font scales down to fit
    out = []
    bsize = min(22, max(9, width / max(6, len(brand_name)) * 1.3))
    out.append(f'<text x="{cx}" y="{top + bsize + 2:.1f}" text-anchor="middle" '
               f'font-family="Arial Black, Helvetica, Arial, sans-serif" font-weight="900" '
               f'font-size="{bsize:.1f}" fill="{accent}" letter-spacing="0.5">{escape(brand_name.upper())}</text>')
    y = top + bsize + 8
    avail = height - (y - top) - (16 if size else 4)
    for fs in (15, 13.5, 12, 10.5, 9.5):
        per = max(6, int(width / (fs * 0.6)))
        max_lines = max(1, int(avail / (fs * 1.18)))
        lines = wrap(name, per, max_lines)
        if len(lines) <= max_lines and not lines[-1].endswith("…"):
            break
    lh = fs * 1.18
    block = lh * len(lines)
    y0 = y + max(0, (avail - block) / 2) + fs
    for i, ln in enumerate(lines):
        out.append(f'<text x="{cx}" y="{y0 + i * lh:.1f}" text-anchor="middle" '
                   f'font-family="Helvetica, Arial, sans-serif" font-weight="700" '
                   f'font-size="{fs}" fill="{ink}">{escape(ln)}</text>')
    if size:
        out.append(f'<text x="{cx}" y="{top + height - 4:.1f}" text-anchor="middle" '
                   f'font-family="Helvetica, Arial, sans-serif" font-size="10.5" '
                   f'fill="{ink}" opacity="0.7">{escape(size)}</text>')
    return "\n".join(out)


# ---------------------------------------------------------------- shapes
# Each shape returns (svg_body, label_rect) where label_rect = (x, y, w, h, bg, ink)


def shape_box(c, f, wide=False):
    x, y, w, hh = (95, 95, 210, 230) if wide else (115, 55, 170, 290)
    d = 26
    s = [
        f'<path d="M{x+w},{y} l{d},-{d*0.6} v{hh} l-{d},{d*0.6} z" fill="{dark(c,0.3)}"/>',
        f'<path d="M{x},{y} l{d},-{d*0.6} h{w} l-{d},{d*0.6} z" fill="{light(c,0.25)}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{c}"/>',
        f'<rect x="{x}" y="{y+hh-34}" width="{w}" height="34" fill="{f}" opacity="0.9"/>',
        f'<rect x="{x+12}" y="{y+40}" width="{w-24}" height="{hh-90}" rx="8" fill="#ffffff"/>',
    ]
    return s, (x + 12, y + 44, w - 24, hh - 96)


def shape_can(c, f, slim=False, big=False):
    if slim:
        x, w, y, hh = 160, 80, 50, 300
    elif big:
        x, w, y, hh = 105, 190, 75, 270
    else:
        x, w, y, hh = 120, 160, 90, 250
    rx, ry = w / 2, w * 0.12
    cx = x + rx
    s = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{c}"/>',
        f'<ellipse cx="{cx}" cy="{y+hh}" rx="{rx}" ry="{ry}" fill="{dark(c,0.25)}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{c}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="12" fill="#c9ccd1"/>',
        f'<rect x="{x}" y="{y+hh-12}" width="{w}" height="12" fill="#b6b9bf"/>',
        f'<ellipse cx="{cx}" cy="{y}" rx="{rx}" ry="{ry}" fill="#dfe2e6" stroke="#aeb2b8" stroke-width="2"/>',
        f'<ellipse cx="{cx}" cy="{y}" rx="{rx*0.8}" ry="{ry*0.75}" fill="none" stroke="#c3c6cb" stroke-width="2"/>',
        f'<rect x="{x}" y="{y+hh*0.72}" width="{w}" height="{hh*0.28-12}" fill="{f}" opacity="0.85"/>',
        f'<rect x="{x+w*0.08}" y="{y+22}" width="{w*0.84}" height="{hh*0.62}" rx="6" fill="#ffffff"/>',
        f'<rect x="{x+w*0.06}" y="{y}" width="{w*0.08}" height="{hh}" fill="#ffffff" opacity="0.18"/>',
    ]
    return s, (x + w * 0.08, y + 24, w * 0.84, hh * 0.62 - 4)


def shape_tin(c, f):
    x, y, w, hh = 70, 130, 260, 150
    s = [
        f'<rect x="{x}" y="{y+14}" width="{w}" height="{hh}" rx="34" fill="{dark(c,0.35)}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="34" fill="#c9ccd1"/>',
        f'<rect x="{x+8}" y="{y+8}" width="{w-16}" height="{hh-16}" rx="28" fill="{c}"/>',
        f'<circle cx="{x+36}" cy="{y+hh/2}" r="14" fill="none" stroke="#e6e8eb" stroke-width="5"/>',
        f'<rect x="{x+70}" y="{y+18}" width="{w-90}" height="{hh-36}" rx="8" fill="#ffffff"/>',
        f'<rect x="{x+70}" y="{y+hh-30}" width="{w-90}" height="12" rx="4" fill="{f}" opacity="0.9"/>',
    ]
    return s, (x + 74, y + 18, w - 98, hh - 50)


def shape_jar(c, f, big=False):
    x, y, w, hh = (110, 115, 180, 225) if big else (125, 120, 150, 220)
    s = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="26" fill="{light(f,0.15)}" stroke="{dark(f,0.15)}" stroke-width="2"/>',
        f'<rect x="{x+10}" y="{y+14}" width="14" height="{hh-40}" rx="7" fill="#ffffff" opacity="0.35"/>',
        f'<rect x="{x+8}" y="{y-44}" width="{w-16}" height="48" rx="8" fill="{c}"/>',
        f'<rect x="{x+8}" y="{y-44}" width="{w-16}" height="10" rx="5" fill="{light(c,0.3)}"/>',
    ] + [f'<line x1="{x+14+i*12}" y1="{y-30}" x2="{x+14+i*12}" y2="{y}" stroke="{dark(c,0.25)}" stroke-width="2"/>' for i in range(int((w - 28) / 12) + 1)] + [
        f'<rect x="{x}" y="{y+40}" width="{w}" height="{hh-80}" fill="#ffffff"/>',
        f'<rect x="{x}" y="{y+40}" width="{w}" height="8" fill="{c}"/>',
        f'<rect x="{x}" y="{y+hh-48}" width="{w}" height="8" fill="{c}"/>',
    ]
    return s, (x + 6, y + 50, w - 12, hh - 102)


def shape_bottle(c, f, wide=False):
    cx = 200
    bw = 150 if wide else 120
    top, shoulder, bottom = 40, 135, 355
    nw = 34
    s = [
        f'<rect x="{cx-nw/2-4}" y="{top}" width="{nw+8}" height="34" rx="5" fill="{c}"/>',
        f'<path d="M{cx-nw/2},{top+32} L{cx-nw/2},{shoulder-40} C{cx-nw/2},{shoulder-10} {cx-bw/2},{shoulder-15} {cx-bw/2},{shoulder+15} '
        f'L{cx-bw/2},{bottom-14} Q{cx-bw/2},{bottom} {cx-bw/2+14},{bottom} L{cx+bw/2-14},{bottom} Q{cx+bw/2},{bottom} {cx+bw/2},{bottom-14} '
        f'L{cx+bw/2},{shoulder+15} C{cx+bw/2},{shoulder-15} {cx+nw/2},{shoulder-10} {cx+nw/2},{shoulder-40} L{cx+nw/2},{top+32} Z" '
        f'fill="{light(f,0.1)}" stroke="{dark(f,0.2)}" stroke-width="2"/>',
        f'<rect x="{cx-bw/2+10}" y="{shoulder+20}" width="12" height="{bottom-shoulder-40}" rx="6" fill="#ffffff" opacity="0.35"/>',
        f'<rect x="{cx-bw/2}" y="{shoulder+38}" width="{bw}" height="{bottom-shoulder-70}" fill="#ffffff"/>',
        f'<rect x="{cx-bw/2}" y="{shoulder+38}" width="{bw}" height="9" fill="{c}"/>',
        f'<rect x="{cx-bw/2}" y="{bottom-41}" width="{bw}" height="9" fill="{c}"/>',
    ]
    return s, (cx - bw / 2 + 5, shoulder + 50, bw - 10, bottom - shoulder - 96)


def shape_jug(c, f):
    x, y, w, hh = 110, 90, 190, 255
    s = [
        f'<rect x="{x+20}" y="{y-38}" width="44" height="40" rx="6" fill="{c}"/>',
        f'<path d="M{x+w-70},{y+10} q60,-10 60,50 v40 q0,20 -20,20" fill="none" stroke="{f}" stroke-width="22" stroke-linecap="round"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="28" fill="{f}"/>',
        f'<rect x="{x+12}" y="{y+16}" width="14" height="{hh-40}" rx="7" fill="#ffffff" opacity="0.3"/>',
        f'<rect x="{x+18}" y="{y+52}" width="{w-36}" height="{hh-90}" rx="10" fill="#ffffff"/>',
        f'<rect x="{x+18}" y="{y+52}" width="{w-36}" height="10" rx="4" fill="{c}"/>',
    ]
    return s, (x + 22, y + 64, w - 44, hh - 108)


def shape_carton(c, f, small=False):
    x, y, w, hh = (145, 150, 110, 190) if small else (130, 110, 140, 235)
    d = 22
    s = [
        f'<path d="M{x},{y} L{x+w/2},{y-48} L{x+w},{y} Z" fill="{light(c,0.2)}"/>',
        f'<rect x="{x+w/2-8}" y="{y-62}" width="16" height="18" fill="{dark(c,0.2)}"/>',
        f'<path d="M{x+w},{y} l{d},-{d*0.5} v{hh} l-{d},{d*0.5} z" fill="{dark(c,0.3)}"/>',
        f'<path d="M{x+w},{y} L{x+w/2},{y-48} l{d},-{d*0.5} L{x+w+d},{y-d*0.5} Z" fill="{dark(c,0.15)}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{c}"/>',
        f'<rect x="{x}" y="{y+hh*0.7}" width="{w}" height="{hh*0.3}" fill="{f}"/>',
        f'<rect x="{x+10}" y="{y+18}" width="{w-20}" height="{hh*0.62}" rx="6" fill="#ffffff"/>',
    ]
    return s, (x + 10, y + 20, w - 20, hh * 0.62 - 4)


def zigzag(x1, x2, y, up, n=12, amp=7):
    step = (x2 - x1) / n
    pts = []
    for i in range(n + 1):
        yy = y + (0 if i % 2 == 0 else (-amp if up else amp))
        pts.append(f"{x1 + i*step:.1f},{yy:.1f}")
    return " L".join(pts)


def shape_bag(c, f, window=True):
    x1, x2, top, bot = 100, 300, 60, 345
    s = [
        f'<path d="M{zigzag(x1, x2, top, True)} Q{x2+10},{(top+bot)/2} {x2},{bot} '
        f'L{zigzag(x2, x1, bot, False)} Q{x1-10},{(top+bot)/2} {x1},{top} Z" fill="{c}"/>',
        f'<rect x="{x1}" y="{top}" width="{x2-x1}" height="16" fill="{dark(c,0.2)}" opacity="0.6"/>',
        f'<rect x="{x1}" y="{bot-16}" width="{x2-x1}" height="16" fill="{dark(c,0.2)}" opacity="0.6"/>',
    ]
    if window:
        s.append(f'<ellipse cx="200" cy="{bot-62}" rx="70" ry="34" fill="{f}" stroke="#ffffff" stroke-width="4"/>')
        for i in range(9):
            hx = 145 + (h(str(i) + c) % 110)
            hy = bot - 82 + (h(c + str(i)) % 40)
            s.append(f'<circle cx="{hx}" cy="{hy}" r="7" fill="{dark(f,0.15)}" opacity="0.6"/>')
    s.append(f'<rect x="{x1+18}" y="{top+34}" width="{x2-x1-36}" height="{(bot-top)*(0.5 if window else 0.68)}" rx="10" fill="#ffffff"/>')
    lh = (bot - top) * (0.5 if window else 0.68)
    return s, (x1 + 22, top + 36, x2 - x1 - 44, lh - 4)


def shape_pouch(c, f):
    x1, x2, top, bot = 120, 280, 70, 345
    s = [
        f'<path d="M{x1},{top} L{x2},{top} Q{x2+12},{(top+bot)/2} {x2+6},{bot} L{x1-6},{bot} Q{x1-12},{(top+bot)/2} {x1},{top} Z" fill="{c}"/>',
        f'<rect x="{x1}" y="{top}" width="{x2-x1}" height="20" fill="{dark(c,0.2)}"/>',
        f'<circle cx="{x1+14}" cy="{top+30}" r="5" fill="#ffffff"/>',
        f'<rect x="{x1+12}" y="{top+48}" width="{x2-x1-24}" height="{bot-top-110}" rx="8" fill="#ffffff"/>',
        f'<ellipse cx="200" cy="{bot-30}" rx="48" ry="16" fill="{f}"/>',
    ]
    return s, (x1 + 14, top + 50, x2 - x1 - 28, bot - top - 116)


def shape_tub(c, f):
    s = [
        f'<path d="M115,110 L285,110 L265,340 L135,340 Z" fill="{c}"/>',
        f'<path d="M115,110 L285,110 L281,150 L119,150 Z" fill="{f}"/>',
        f'<ellipse cx="200" cy="110" rx="88" ry="20" fill="{dark(c,0.2)}"/>',
        f'<ellipse cx="200" cy="104" rx="88" ry="20" fill="{light(c,0.2)}"/>',
        f'<rect x="138" y="160" width="124" height="150" rx="8" fill="#ffffff"/>',
    ]
    return s, (140, 162, 120, 144)


def shape_bucket(c, f):
    s = [
        f'<path d="M95,120 Q200,10 305,120" fill="none" stroke="#9aa0a6" stroke-width="6"/>',
        f'<path d="M95,120 L305,120 L285,345 L115,345 Z" fill="{c}"/>',
        f'<rect x="92" y="108" width="216" height="24" rx="6" fill="{dark(c,0.2)}"/>',
        f'<rect x="120" y="150" width="160" height="160" rx="10" fill="#ffffff"/>',
        f'<rect x="120" y="292" width="160" height="18" rx="4" fill="{f}"/>',
    ]
    return s, (124, 154, 152, 136)


def shape_bar(c, f):
    s = [
        f'<g transform="rotate(-12 200 210)">',
        f'<path d="M40,150 L60,150 L60,270 L40,270 L48,255 L40,240 L48,225 L40,210 L48,195 L40,180 L48,165 Z" fill="{dark(c,0.2)}"/>',
        f'<path d="M360,150 L340,150 L340,270 L360,270 L352,255 L360,240 L352,225 L360,210 L352,195 L360,180 L352,165 Z" fill="{dark(c,0.2)}"/>',
        f'<rect x="58" y="150" width="284" height="120" rx="6" fill="{c}"/>',
        f'<rect x="58" y="244" width="284" height="26" fill="{f}"/>',
        f'<rect x="90" y="160" width="220" height="80" rx="8" fill="#ffffff"/>',
        '</g>',
    ]
    return s, None  # text drawn rotated separately


def shape_pack(c, f):
    x, y, w, hh = 90, 70, 220, 275
    s = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="30" fill="{c}"/>',
        f'<rect x="{x+70}" y="{y-22}" width="{w-140}" height="40" rx="16" fill="none" stroke="{light(c,0.3)}" stroke-width="12"/>',
        f'<rect x="{x}" y="{y+hh-60}" width="{w}" height="60" rx="30" fill="{f}" opacity="0.9"/>',
        f'<rect x="{x+20}" y="{y+30}" width="{w-40}" height="{hh-110}" rx="14" fill="#ffffff"/>',
        f'<rect x="{x+10}" y="{y+18}" width="14" height="{hh-60}" rx="7" fill="#ffffff" opacity="0.2"/>',
    ]
    return s, (x + 24, y + 34, w - 48, hh - 118)


def shape_wipes(c, f):
    x, y, w, hh = 80, 150, 240, 170
    s = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="40" fill="{c}"/>',
        f'<rect x="{x+70}" y="{y-12}" width="{w-140}" height="34" rx="14" fill="{dark(c,0.25)}"/>',
        f'<rect x="{x+82}" y="{y-6}" width="{w-164}" height="20" rx="8" fill="{light(f,0.3)}"/>',
        f'<rect x="{x+20}" y="{y+30}" width="{w-40}" height="{hh-50}" rx="14" fill="#ffffff"/>',
    ]
    return s, (x + 24, y + 32, w - 48, hh - 56)


def shape_tray(c, f):
    s = [
        f'<path d="M60,200 L340,200 L318,320 L82,320 Z" fill="#2b2b2b"/>',
        f'<path d="M78,200 L322,200 L306,300 L94,300 Z" fill="#3c3c3c"/>',
        f'<path d="M100,215 Q150,180 210,205 Q260,185 300,215 Q310,260 290,290 Q200,305 110,290 Q90,260 100,215 Z" fill="{f}"/>',
        f'<path d="M120,230 Q170,215 220,235 M150,265 Q200,250 260,268" stroke="#ffffff" stroke-width="5" opacity="0.5" fill="none"/>',
        f'<rect x="120" y="60" width="160" height="130" rx="8" fill="#ffffff" stroke="{c}" stroke-width="4"/>',
        f'<rect x="120" y="60" width="160" height="12" rx="4" fill="{c}"/>',
    ]
    return s, (124, 74, 152, 112)


def shape_bread(c, f):
    s = [
        f'<rect x="85" y="110" width="230" height="220" rx="24" fill="#f3f4f6" stroke="#d5d8dc" stroke-width="2"/>',
        f'<path d="M110,300 Q120,220 200,215 Q280,220 290,300 Z" fill="#d9a35b"/>',
        f'<path d="M140,262 Q170,240 200,262 M200,262 Q230,240 260,262" stroke="#b97a32" stroke-width="5" fill="none"/>',
        f'<rect x="110" y="88" width="180" height="40" rx="6" fill="{c}"/>',
        f'<rect x="125" y="128" width="150" height="80" rx="6" fill="#ffffff" stroke="{c}" stroke-width="2"/>',
    ]
    return s, (128, 92, 144, 112)


def shape_cup(c, f):
    s = [
        f'<path d="M140,70 L260,70 L245,330 L155,330 Z" fill="#f1f2f4" stroke="#c9cdd2" stroke-width="2"/>',
        f'<path d="M132,96 L268,96 L250,330 L150,330 Z" fill="#ffffff" stroke="#c9cdd2" stroke-width="2"/>',
        f'<rect x="124" y="84" width="152" height="16" rx="6" fill="#e5e7ea"/>',
        f'<path d="M140,150 L260,150 L253,250 L147,250 Z" fill="{c}"/>',
        f'<rect x="150" y="270" width="100" height="40" rx="6" fill="#ffffff" stroke="{c}" stroke-width="2"/>',
    ]
    return s, (150, 160, 100, 84)


def shape_spray(c, f):
    x, w, y, hh = 145, 110, 110, 235
    s = [
        f'<rect x="{x+25}" y="{y-60}" width="{w-50}" height="64" rx="10" fill="{dark(c,0.1)}"/>',
        f'<rect x="{x+w/2-6}" y="{y-70}" width="30" height="14" rx="4" fill="#666"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="12" fill="{c}"/>',
        f'<rect x="{x+10}" y="{y+40}" width="{w-20}" height="{hh-90}" rx="6" fill="#ffffff"/>',
        f'<rect x="{x}" y="{y+hh-40}" width="{w}" height="28" fill="{f}"/>',
    ]
    return s, (x + 12, y + 44, w - 24, hh - 98)


def shape_soap(c, f):
    s = [
        f'<path d="M80,200 l40,-40 h200 l-40,40 z" fill="{light(c,0.3)}"/>',
        f'<path d="M280,200 l40,-40 v100 l-40,40 z" fill="{dark(c,0.3)}"/>',
        f'<rect x="80" y="200" width="200" height="100" fill="{c}"/>',
        f'<rect x="92" y="208" width="176" height="84" rx="8" fill="#ffffff"/>',
    ]
    return s, (96, 210, 168, 78)


def shape_grinder(c, f):
    s = [
        f'<rect x="150" y="60" width="100" height="80" rx="16" fill="{dark(c,0.1)}"/>',
    ] + [f'<line x1="{158+i*12}" y1="66" x2="{158+i*12}" y2="134" stroke="{dark(c,0.35)}" stroke-width="3"/>' for i in range(8)]
    jar, lab = shape_jar(c, f)
    return s + jar[:2] + jar[4:], lab


SHAPES = {
    "box": lambda c, f: shape_box(c, f),
    "can": lambda c, f: shape_can(c, f),
    "slimcan": lambda c, f: shape_can(c, f, slim=True),
    "tin": shape_tin,
    "jar": shape_jar,
    "tubjar": lambda c, f: shape_jar(c, f, big=True),
    "bottle": shape_bottle,
    "jug": shape_jug,
    "carton": shape_carton,
    "bag": shape_bag,
    "pouch": shape_pouch,
    "tub": shape_tub,
    "bucket": shape_bucket,
    "bar": shape_bar,
    "pack": shape_pack,
    "wipes": shape_wipes,
    "tray": shape_tray,
    "bread": shape_bread,
    "cup": shape_cup,
    "spray": shape_spray,
    "soap": shape_soap,
    "grinder": shape_grinder,
}


def render(item, brand_code, brand_name, desc, pack, uom):
    shape = choose_shape(brand_code, desc.upper(), pack or "", uom or "")
    c = brand_color(brand_code)
    f = flavor_color(desc.upper(), light(c, 0.4))
    name = clean_name(desc)
    if shape == "can" and (pack or "").strip().startswith("6/10"):
        body, lab = shape_can(c, f, big=True)
    elif shape == "bag" and brand_code in ("PAR EXCEL", "NALDONI", "GOLD MEDAL", "DOMINO (FL CRS)", "REDBAND", "VENCO", "SUNSHINE SNACKS", "BUGLES", "CHEX MIX", "CAFE ST DOMINGO"):
        body, lab = shape_bag(c, f, window=False)
    else:
        body, lab = SHAPES[shape](c, f)

    ink = "#1d1d1f"
    accent = c if not is_light(c) else dark(c, 0.45)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{escape(brand_name)} {escape(name)}">',
        f'<rect width="{W}" height="{H}" fill="#ffffff"/>',
        f'<ellipse cx="200" cy="362" rx="140" ry="14" fill="#000000" opacity="0.08"/>',
    ]
    parts += body
    if lab is None:  # bar: rotated label
        parts.append('<g transform="rotate(-12 200 210)">')
        parts.append(label_block(200, 160, 216, 80, brand_name, name, "", ink, accent))
        parts.append('</g>')
    else:
        x, y, w, hh = lab
        parts.append(label_block(x + w / 2, y, w, hh, brand_name, name, pack or "", ink, accent))
    parts.append("</svg>")
    return "\n".join(parts), shape
