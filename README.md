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
Every product gets a drawn image on a white background in `images/products/`.
The package shape (jar, can, bottle, bag, box, …) is chosen from the description,
and the label shows the brand and product name.

To use a real photo, save it in `photos/` named after the item number
(`photos/111173.jpg`, `.png` or `.webp`, ideally on a white background) and run the
build script again. Real photos always replace the drawn image.

## Hosting on Render
The site runs on Render as a small Node web service (`server.js`) that asks for a
username and password before showing anything. Set these in the Render dashboard
under the service's **Environment**:

- `SITE_USER`: login name (default `frasa`)
- `SITE_PASSWORD`: the shared password for the sales team (required)

Render redeploys automatically when this branch changes.
