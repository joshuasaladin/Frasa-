# Frasa Brand Catalog (internal)

An online catalog for Frasa sales people. It shows every brand Frasa carries
and every product under each brand, with an image, item #, pack size, unit,
price (Level 1), stock on hand, YTD quantity sold and last sold date.

**Internal use only:** it contains pricing and stock data. Host it somewhere private.

## Open it
Open `index.html` in a browser, or serve the folder from any static web host
(an internal server, SharePoint, a private hosting service). No server code
or database is needed.

- Search box: product name, item number, brand or pack size (press `/` to jump to it)
- Sidebar: pick one brand, or "All brands" to see every brand in its own section
- "In stock only" and sort options (name, item #, price, stock, best sellers)
- Click a product to see all of its details

## Update the catalog
1. Export a new `INVENTORY_BRANDS.xlsx` with the same columns and save it as
   `data/INVENTORY_BRANDS.xlsx`.
2. Run `python3 tools/build_catalog.py` (needs `pip install openpyxl`).

This rebuilds `data/catalog.js` and the product images.

## Product images
Each product shows a real photo when there is one in `photos/` named after its item
number (`photos/111173.jpg`, `.png`, `.jpeg` or `.webp`); otherwise it shows a drawn
placeholder from `images/products/`.

**To fix a wrong photo or add a missing one** (no tools needed):
1. On GitHub, open the `photos/` folder on the branch Render deploys.
2. Choose **Add file → Upload files** and upload the photo named with the item
   number, for example `7100075.jpg`. To replace a wrong photo, upload one with the
   same name (it overwrites the old one).
3. Commit. Render redeploys within a few minutes and the new photo shows.

To remove a wrong photo without a replacement, delete its file from `photos/`.

Photos were collected from manufacturers' public product pages and Target's public
product listing; `data/photo_sources.json` records where each one came from and
what it matched. Use the "Still needs photo" filter on the site to see products
without one. The tools in `tools/` (`crawl_site.py`, `slug_match.py`,
`match_brand.py`, `fetch_photos.py`, `share_photos.py`) can collect more; photos
you upload yourself are never overwritten by them.

## Hosting on Render
The site runs on Render as a small Node web service (`server.js`) that asks for a
username and password before showing anything. Set these in the Render dashboard
under the service's **Environment**:

- `SITE_USER`: login name (default `frasa`)
- `SITE_PASSWORD`: the shared password for the sales team (required)

Render redeploys automatically when this branch changes.
