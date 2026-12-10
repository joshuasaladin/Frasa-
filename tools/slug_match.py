"""Match a brand's items to product pages by the page address, then read only
the matched pages for their main image.

Usage: python3 tools/slug_match.py "BRAND CODE" https://site 'url-regex' out.json "source" [words to ignore...]
"""
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from crawl_site import Robots, page_info, sitemap_urls  # noqa: E402
from photo_match import ROOT, best_match, load_sources, size_oz  # noqa: E402


def main():
    code, base, pat, out, source = sys.argv[1:6]
    drop = [w.upper() for w in sys.argv[6:]]
    rx = re.compile(pat, re.I)
    rb = Robots(base)
    urls = [u for u in dict.fromkeys(sitemap_urls(base, None)) if rx.search(u) and rb.can_fetch("", u)]
    cands = []
    for u in urls:
        slug = u.rstrip("/").rsplit("/", 1)[-1]
        t = re.sub(r"^\d+-", "", slug).replace("-", " ").replace("_", " ")
        for w in drop:
            t = re.sub(r"\b" + re.escape(w) + r"\b", " ", t.upper())
        cands.append({"title": t, "page": u, "url": u, "size_oz": size_oz(t)})
    cat = json.loads(open(os.path.join(ROOT, "data", "catalog.js")).read()[len("window.CATALOG = "):-2])
    have = load_sources()
    items = [p for p in cat["products"] if p["b"] == code and p["id"] not in have]
    picked = {}
    for p in items:
        desc = p["d"].upper()
        for w in drop:
            desc = re.sub(r"\b" + re.escape(w) + r"\b", " ", desc)
        r = best_match(desc, p["p"], cands)
        if r:
            picked[p["id"]] = (r[0], r[1]["page"])
    with ThreadPoolExecutor(4) as ex:
        infos = dict(zip(picked, ex.map(page_info, [v[1] for v in picked.values()])))
    res = {}
    for k, info in infos.items():
        if info:
            res[k] = {"url": info["url"], "match": info["title"], "page": info["page"],
                      "score": round(picked[k][0], 2), "source": source}
            d = next(p["d"] for p in items if p["id"] == k)
            print(f"   {picked[k][0]:.2f}  {d[:38]:38} -> {info['title'][:60]}")
    json.dump(res, open(out, "w"), indent=1)
    print(f"{code}: {len(urls)} pages, {len(items)} items without photo, {len(res)} matched")


if __name__ == "__main__":
    main()
