"""Match one brand's catalog items to a list of candidate photos.

Usage: python3 tools/match_brand.py "BRAND CODE" candidates.json out.json "source name" [brand words to ignore...]
Candidates: [{"title", "url", "page"?, "size_oz"?}]. Items that already have a
photo from an earlier source are skipped. Output maps item -> match record,
ready for tools/fetch_photos.py.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_match import ROOT, best_match, load_sources  # noqa: E402


def main():
    code, cand_file, out_file, source = sys.argv[1:5]
    drop = [w.upper() for w in sys.argv[5:]]
    cands = json.load(open(cand_file))
    for c in cands:
        t = c["title"].upper()
        for w in drop:
            t = re.sub(r"\b" + re.escape(w) + r"\b", " ", t)
        c["title_clean"] = re.sub(r"\s+", " ", t).strip()
    cat = json.loads(open(os.path.join(ROOT, "data", "catalog.js")).read()[len("window.CATALOG = "):-2])
    have = load_sources()
    res, miss = {}, []
    for it in cat["products"]:
        if it["b"] != code or it["id"] in have:
            continue
        desc = it["d"]
        for w in drop:
            desc = re.sub(r"\b" + re.escape(w) + r"\b", " ", desc.upper())
        r = best_match(desc, it["p"], [dict(c, title=c["title_clean"]) for c in cands])
        if r:
            res[it["id"]] = {"url": r[1]["url"], "match": r[1]["title"], "page": r[1].get("page"),
                             "score": round(r[0], 2), "source": source}
            for c in cands:  # keep the readable title for the record
                if c["url"] == r[1]["url"]:
                    res[it["id"]]["match"] = c["title"]
                    break
        else:
            miss.append(it["d"])
    json.dump(res, open(out_file, "w"), indent=1)
    print(f"{code}: matched {len(res)}, no match {len(miss)}")
    for k, v in res.items():
        d = next(p["d"] for p in cat["products"] if p["id"] == k)
        print(f"   {v['score']:.2f}  {d[:40]:40} -> {v['match'][:70]}")


if __name__ == "__main__":
    main()
