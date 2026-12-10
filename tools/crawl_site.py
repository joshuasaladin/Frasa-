"""Collect product photos from a brand's public website.

Reads the site's sitemap(s), keeps pages whose URL matches a pattern, and reads
each page's title and main image (og:image). Honors robots.txt.

Usage: python3 tools/crawl_site.py https://www.example.com 'regex-for-product-urls' out.json [max_pages]
"""
import gzip
import html
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlparse

sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from photo_match import size_oz  # noqa: E402

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-US,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    return data.decode("utf-8", "replace")


class Robots:
    """robots.txt rules for user-agent * with standard wildcard (*, $) and longest-match semantics."""

    def __init__(self, base):
        self.rules = []
        try:
            text = fetch(urljoin(base, "/robots.txt"))
        except Exception:  # noqa: BLE001
            return
        agents, active, seen_rule = [], False, False
        for raw in text.splitlines():
            line = raw.split("#", 1)[0].strip()
            if ":" not in line:
                continue
            k, v = (x.strip() for x in line.split(":", 1))
            k = k.lower()
            if k == "user-agent":
                if seen_rule:
                    agents, seen_rule = [], False
                agents.append(v)
                active = "*" in agents
            elif k in ("allow", "disallow") and active:
                seen_rule = True
                if v:
                    pat = re.escape(v if v.startswith(("/", "*")) else "/" + v).replace(r"\*", ".*")
                    if pat.endswith(r"\$"):
                        pat = pat[:-2] + "$"
                    self.rules.append((len(v), k == "allow", re.compile(pat)))

    def can_fetch(self, _ua, url):
        u = urlparse(url)
        path = (u.path or "/") + ("?" + u.query if u.query else "")
        hits = [(n, allow) for n, allow, rx in self.rules if rx.match(path)]
        return not hits or max(hits)[1]


def sitemap_urls(base, rp):
    maps = []
    try:
        for line in fetch(urljoin(base, "/robots.txt")).splitlines():
            if line.lower().startswith("sitemap:"):
                maps.append(line.split(":", 1)[1].strip())
    except Exception:  # noqa: BLE001
        pass
    maps = maps or [urljoin(base, "/sitemap.xml"), urljoin(base, "/sitemap_index.xml")]
    seen, pages = set(), []
    while maps and len(seen) < 60:
        m = maps.pop(0)
        if m in seen:
            continue
        seen.add(m)
        try:
            xml = fetch(m)
        except Exception:  # noqa: BLE001
            continue
        locs = [html.unescape(x) for x in re.findall(r"<loc>\s*([^<]+?)\s*</loc>", xml)]
        if "<sitemapindex" in xml:
            maps += locs
        else:
            pages += locs
    return pages


def meta(page_html, prop):
    for pat in (rf'<meta[^>]+(?:property|name)=["\']{prop}["\'][^>]+content=["\']([^"\']+)',
                rf'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']{prop}["\']'):
        m = re.search(pat, page_html, re.I)
        if m:
            return html.unescape(m.group(1)).strip()
    return None


def page_info(url):
    try:
        h = fetch(url)
    except Exception:  # noqa: BLE001
        return None
    img = meta(h, "og:image") or meta(h, "twitter:image")
    title = meta(h, "og:title") or (re.search(r"<title>([^<]+)", h, re.I) or [None, None])[1]
    if not img or not title:
        return None
    img = urljoin(url, img)
    title = re.split(r"\s+[|–-]\s+", html.unescape(title))[0].strip()
    return {"title": title, "url": img, "page": url, "size_oz": size_oz(title) or size_oz(url.replace("-", " "))}


def main():
    base, pattern, out = sys.argv[1], re.compile(sys.argv[2], re.I), sys.argv[3]
    limit = int(sys.argv[4]) if len(sys.argv) > 4 else 600
    rp = Robots(base)
    host = urlparse(base).netloc.replace("www.", "")
    pages = [u for u in dict.fromkeys(sitemap_urls(base, rp)) if pattern.search(u) and host in u]
    pages = [u for u in pages if not rp or rp.can_fetch(UA, u)][:limit]
    with ThreadPoolExecutor(4) as ex:
        cands = [c for c in ex.map(page_info, pages) if c]
    json.dump(cands, open(out, "w"), indent=1)
    print(f"{base}: {len(pages)} product pages, {len(cands)} with images")


if __name__ == "__main__":
    main()
