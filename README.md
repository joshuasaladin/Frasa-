# Frasa Brand Catalog (internal)

An online catalog for Frasa sales people. It shows every brand Frasa carries
and every product under each brand, with an image, item #, pack size, unit,
YTD quantity sold and last sold date. Prices and stock on hand are deliberately left
out: `tools/build_catalog.py` does not copy them from the spreadsheet.

**Internal use only:** it contains sales data. Host it somewhere private.

## Install it on a phone
Open the site in the phone's browser and sign in (leave **Keep me signed in on this
device** checked), then:
- **iPhone / iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome):** tap **Install app** at the top of the catalog, or the browser
  menu, then **Install app** / **Add to Home screen**.

It opens full screen like an app, with the Frasa icon. With no signal it still shows
the products and photos already viewed on that phone; it refreshes whenever there
is a connection. **Sign out** (top right) also clears that saved copy.

## Open it
Open `index.html` in a browser, or serve the folder from any static web host
(an internal server, SharePoint, a private hosting service). No server code
or database is needed.

- Search box: product name, item number, brand or pack size (press `/` to jump to it)
- Sidebar: pick one brand, or "All brands" to see every brand in its own section
- Sort options (name, item #, best sellers)
- In Edit mode only: filter by image (all, with real photo, still needs photo)
- On a phone, ☰ opens the brand list; tap outside it to close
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

### Editing on the website (easiest)
1. Click **Edit** at the top right and enter the admin password.
2. Click a product, then **Add photo** / **Change photo**. Choose a photo (or drag or
   paste one; on a phone you can take one with the camera).
3. The site cleans it up automatically: it removes the background, keeps only the
   main product (separate logos, website labels, watermarks and icons are dropped),
   puts it on white, centers it and sizes it like the other photos.
4. If something is still left (for example a label that overlaps the product), click
   **Erase parts**, paint over it, and click **Apply**; the photo is re-centered.
   Then **Save photo**.

In Edit mode you can also:
- **Remove photo** (show the drawn placeholder) or **Go back to original photo**.
- **Remove item from catalog**, or **Remove brand** next to a brand name. Removing
  takes three steps (including typing the item number or brand name), and nothing is
  deleted for good: **Removed** at the top lists everything hidden, with **Restore**.

Edits are saved in the Render Postgres database, so they survive redeploys, and take
priority over the files in `photos/`. Background removal uses the U2-Net "u2netp"
model (`models/u2netp.onnx`, Apache-2.0) and runs on the server
(`lib/clean_image.js`), one photo at a time.

### Through GitHub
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
The site runs on Render as a small Node web service (`server.js`) that shows a
sign-in page (`login.html`) before anything else. Signed-in devices stay signed in
for 180 days; changing `SITE_PASSWORD` signs everyone out. Only the sign-in page,
the app icon and the app name file (`manifest.webmanifest`, `sw.js`) load without
signing in. Set these in the Render dashboard
under the service's **Environment**:

- `SITE_USER`: login name (default `frasa`)
- `SITE_PASSWORD`: the shared password for the sales team (required)
- `ADMIN_PASSWORD`: unlocks Edit mode; give it only to people who may change the
  catalog. Without it, editing is off.
- `DATABASE_URL`: the Postgres database where website edits are kept (set to the
  database's *Internal Database URL*).

Build command: `npm ci --omit=dev` (if the build step skips installing packages,
the server installs them itself on start; the catalog works meanwhile and Edit mode
turns on when they are ready).

Render redeploys automatically when this branch changes.
