"""Give items without a photo the photo of the same product in another pack size
(same brand and same description). Run after fetching photos, before building."""
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_match import ROOT, load_sources, save_sources  # noqa: E402

cat = json.loads(open(os.path.join(ROOT, "data", "catalog.js")).read()[len("window.CATALOG = "):-2])
src = load_sources()
key = lambda p: (p["b"], re.sub(r"\s+", " ", p["d"].replace("XXX", "")).strip())  # noqa: E731
donors = {}
for p in cat["products"]:
    f = os.path.join(ROOT, "photos", f"{p['id']}.jpg")
    if os.path.exists(f):
        donors.setdefault(key(p), p["id"])
n = 0
for p in cat["products"]:
    f = os.path.join(ROOT, "photos", f"{p['id']}.jpg")
    d = donors.get(key(p))
    if d and not os.path.exists(f) and not any(os.path.exists(f[:-3] + e) for e in ("png", "jpeg", "webp")):
        shutil.copyfile(os.path.join(ROOT, "photos", f"{d}.jpg"), f)
        src[p["id"]] = dict(src.get(d, {}), shared_from=d)
        n += 1
save_sources(src)
print(f"shared photos to {n} more items")
