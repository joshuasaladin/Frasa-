"""Download matched photos listed in data/photo_sources.json into photos/.

Usage: python3 tools/fetch_photos.py [matches.json ...]
Each matches file maps item number -> {"url", "match", "score", "source", ...};
it is merged into data/photo_sources.json first. Items marked "locked": true
(photos you replaced by hand) are never overwritten.
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_match import ROOT, download_photo, load_sources, save_sources  # noqa: E402

src = load_sources()
for f in sys.argv[1:]:
    for item, rec in json.load(open(f)).items():
        if not src.get(item, {}).get("locked"):
            src[item] = rec

todo = [(i, r) for i, r in src.items()
        if not r.get("locked") and not os.path.exists(os.path.join(ROOT, "photos", f"{i}.jpg"))]


def get(job):
    item, rec = job
    try:
        download_photo(rec["url"], item)
        return item, None
    except Exception as e:  # noqa: BLE001
        return item, str(e)[:120]


errors = {}
with ThreadPoolExecutor(8) as ex:
    for item, err in ex.map(get, todo):
        if err:
            errors[item] = err
for item in errors:
    src.pop(item, None)
save_sources(src)
print(f"downloaded {len(todo) - len(errors)}, failed {len(errors)}, total with photos {len(src)}")
for k, v in list(errors.items())[:10]:
    print("  fail", k, v)
