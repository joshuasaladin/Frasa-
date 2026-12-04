# Frasa International Trading website

The marketing website for Frasa International Trading, a food distributor in Aruba.
It is a static site: no store, no login and no backend. Every page leads visitors
to call, WhatsApp, email or send a form.

- **Built with:** [Astro](https://astro.build), which outputs plain HTML and CSS
  with a little JavaScript (menu, form and scroll reveal).
- **Hosted on:** Render, as a free static site (see [Deploy](#deploy-on-render)).
- **Design system:** [`DESIGN.md`](DESIGN.md) covers colors, type, layout,
  components and the reasoning behind them.

## Pages

| URL | Page |
|-----|------|
| `/` | Home: hero, audience panels, brand strip, product mosaic |
| `/what-we-do/` | Story, the route from suppliers worldwide to Aruba, strengths |
| `/categories/` | Product categories, with seafood featured |
| `/brands/` | Del Caribe / Frasa private label and the brand logo wall |
| `/restaurants-hotels/` | HORECA: hotels, resorts, restaurants, bars and catering, with a quote / account form |
| `/supermarkets/` | Retail: supermarkets, grocery, convenience stores and independent retailers, with its own form |
| `/cash-and-carry/` | Wholesale & Cash & Carry: Entrance directions, address, hours, Google Map, "what you'll find" gallery |
| `/contact/` | Phone, WhatsApp, email, address, form |
| `/blog/` | News and guides (linked from the footer, not the main menu) |
| `/blog/about-frasa/` | About Frasa, with FAQ |

On phones, a fixed **Call / WhatsApp** bar is always visible at the bottom of the screen.

---

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:4321. Changes appear as soon as you save a file.

To build the finished site into the `dist/` folder and preview it:

```bash
npm run build
```

```bash
npm run preview
```

---

## Edit the content

You only need two files for day-to-day changes.

### 1. Business facts: `src/data/site.ts`

| What | Where in the file |
|------|-------------------|
| Phone, WhatsApp, email, address, map link | `business` |
| Department emails (purchasing, customer service, marketing) | `business.emails` (empty ones are hidden; quote forms go to purchasing, the contact form to customer service) |
| Social media links | `business.social` (empty links are hidden) |
| Cash & Carry opening hours | `hours` |
| Brands we represent | `brands` |
| Del Caribe / Frasa private label | `privateLabel` |
| Product categories (name, one line, photo) | `categories` |
| Other photos (hero, audience pages) | `photos` |
| Cash & Carry gallery | `cashCarryGallery` |
| Form delivery | `forms` (see [Forms](#forms)) |
| Placeholder photo tags on/off | `settings.markPlaceholderPhotos` |

Every value that still needs Frasa's real information is marked `// PLACEHOLDER`.
Search the file for that word to find them all.

**Adding a brand logo:** put the file (SVG or PNG, ideally with a transparent
background) in `public/brands/`, then set the brand's logo path:

```ts
{ name: 'Acme Foods', logo: '/brands/acme.svg' },
```

Brands without a logo show a simple tile with the brand name. Set
`showOnHome: true` on a brand to show it in the home page brand strip.

**Changing categories:** edit, add or remove entries in `categories`. The one
with `featured: true` (Seafood) gets the large tile and its own section on the
Products page. `audiences` controls which audience pages show the category.

### 2. Page text: `src/i18n/en.ts`

All headlines, paragraphs, button labels and form labels are in this one file,
grouped by page. Change the text between the quotes and keep everything else
the same.

### Logo and colors

- **Logo:** `public/logo.png` and `public/logo@2x.png` (a sharper copy for
  high-resolution screens) are the Frasa logo, cropped with a transparent
  background. If you have an SVG version, add it as `public/logo.svg` and change
  the `<img>` in `src/components/Header.astro` and `Footer.astro` to use it.
  `public/favicon.svg` is a simple orange "F" based on the logo.
- **Colors:** the palette is taken from the logo: Frasa orange `--flame`
  (#FB4C01) and grey `--stone`, with sea blue `--reef` as the supporting color.
  They are set at the top of `src/styles/global.css`. DESIGN.md explains what
  each color is for and which contrast rules to keep.

---

## Replacing photos

All photos are currently Unsplash stock placeholders. Each one has
`placeholder: true` in `src/data/site.ts`, so you can find the ones that still
need replacing. To see them marked on the site with a small "Placeholder photo"
tag, set `settings.markPlaceholderPhotos` to `true` (it is off now).

To use your own photo:

1. Save it as a JPG or WebP, about 2000px wide, in `public/images/`,
   for example `public/images/warehouse.jpg`.
2. In `src/data/site.ts`, change the `src` to `'/images/warehouse.jpg'`,
   update the `alt` text so it describes the photo, and remove `placeholder: true`.


| Photo | Used on | Replace with |
|-------|---------|--------------|
| `photos.hero` (seafood on ice) | Home hero, social share image | Your best product shot, landscape |
| `categories[*].photo` | Home mosaic, Products, audience pages | One photo per category |
| `photos.foodservice` (chef) | Home, Restaurants & hotels | A customer kitchen or your foodservice products |
| `photos.retail` (supermarket aisle) | Home, Supermarkets | Your products on a customer's shelf |
| `photos.cashcarry` (produce shelves) | Home, Cash & Carry | The inside of your Cash & Carry |
| `photos.story` (salmon) | What we do | Your warehouse, team or a container |
| `photos.seafoodPan`, `photos.seafoodPlate` | Products (seafood section) | Your seafood range |
| `privateLabel.photo` (pasta) | Brands, Supermarkets | Del Caribe / Frasa products |
| `cashCarryGallery` (6 photos) | Cash & Carry | Aisles and products in the store |

---

## Forms

The forms work without a backend. There are two modes, set in `src/data/site.ts`
under `forms`.

**1. Email (the current default).** With `forms.endpoint` empty, pressing
"Send" opens the visitor's own email app with a message to `business.email`
(or `forms.to`), already filled in with their details. The visitor then presses
send. This needs no setup but relies on the visitor having an email app.

**2. Formspree (recommended once you are ready).** The message goes straight
to your inbox and the visitor sees a "Thank you" message on the page.

1. Create a free account at https://formspree.io and add a form.
2. Copy its endpoint, which looks like `https://formspree.io/f/abcdwxyz`.
3. Paste it into `forms.endpoint` and redeploy.

Any similar service that accepts a JSON `POST` (Getform, Basin, a Make or Zapier
webhook) works the same way. Each submission includes the form name in
`_subject`, so you can tell which page it came from. A hidden `_gotcha` field
catches simple spam bots.

---

## Adding Papiamento, Spanish or Dutch

The site is ready for more languages. English is at `/`; other languages build
under `/pap/`, `/es/` and `/nl/`.

1. Copy `src/i18n/en.ts` to `src/i18n/pap.ts` (or `es.ts`, `nl.ts`) and translate
   the text in quotes. Keep the keys (the words before the colons) the same.
2. In `src/i18n/index.ts`, import the file, add it to `dictionaries`, and add the
   code to `enabledLocales`, for example `['en', 'pap']`.
3. Optional: translate category names and photo captions in `src/data/site.ts`
   by adding the language next to English, for example
   `name: { en: 'Seafood', es: 'Mariscos' }`.

A language switcher appears in the menu and footer once more than one language
is enabled, and `hreflang` tags are added for search engines.

---

## Deploy on Render

The repository includes `render.yaml`, so Render knows how to build the site.

- **Build command:** `npm ci && npm run build`
- **Publish directory:** `dist`
- **Node version:** 22 (from `.node-version`)

### First-time setup (dashboard)

1. In the Render dashboard, choose **New → Static Site** and connect this GitHub repository.
2. Choose the branch to deploy.
3. Set **Build Command** to `npm ci && npm run build` and **Publish Directory** to `dist`.
4. Click **Create Static Site**. Every push to that branch redeploys automatically.

Or choose **New → Blueprint** and point it at this repository to use `render.yaml`.

### Custom domain

In the Render service go to **Settings → Custom Domains**, add your domain
(for example `www.frasaaruba.com`) and follow the DNS instructions. Then update the
site address in three places so search engines and share links use it:

- `business.url` in `src/data/site.ts`
- `site` in `astro.config.mjs`
- the `Sitemap:` line in `public/robots.txt`

### Other hosts

The `dist/` folder is plain static files, so it also works on Netlify,
Cloudflare Pages, GitHub Pages or any web server, using the same build command.

---

## SEO and accessibility built in

- A keyword-focused title and description on every page ("food distributor in
  Aruba", "wholesale", "foodservice supplier"…), a canonical URL, and Open Graph
  and Twitter tags.
- Structured data (JSON-LD) on every page: the business as a `WholesaleStore`
  with address, map, hours, phone, brands, product categories and social links;
  the website; breadcrumbs; and on articles `BlogPosting` and `FAQPage`.
- A blog at `/blog/`, written in `src/i18n/blog.en.ts`. Add articles there; each
  one is added to the sitemap automatically.
- `sitemap-index.xml` and `robots.txt`.
- Search Console and Bing verification: paste the code into
  `settings.googleSiteVerification` / `settings.bingSiteVerification` in
  `src/data/site.ts`.
- Semantic HTML, one `h1` per page, a skip link, visible keyboard focus, a
  keyboard-friendly menu (Esc closes it, focus stays inside), form labels and
  error messages, alt text on every photo, WCAG AA contrast, and full support
  for `prefers-reduced-motion`.

### Getting found on Google: what to do outside the website

The website is ready for search engines, but most of the ranking for "food
distributor Aruba" comes from these steps:

1. **Google Business Profile** (https://business.google.com): claim or create
   "Frasa International Trading" at Gutenbergstraat 2, category "Food products
   supplier" / "Wholesale food store", add photos, hours and the website link.
   This is what puts Frasa on Google Maps and in the local results.
2. **Ask customers for Google reviews.** Reviews are the biggest local ranking
   factor. Never write them yourself.
3. **Google Search Console** (https://search.google.com/search-console): add the
   site, verify it, and submit `sitemap-index.xml`.
4. **Use the real domain** (frasaaruba.com) on Render, see Custom domain above.
5. **Get links from other sites:** Aruba business directories, the Chamber of
   Commerce, suppliers' "where to buy" pages, and the Facebook and Instagram
   profiles should all link to the website.
6. **Publish a new article now and then** in `src/i18n/blog.en.ts`.

Do not add hidden text or keyword lists: Google treats that as spam and can
remove the site from its results.

## Project structure

```
DESIGN.md              Design system (start here for visual changes)
render.yaml            Render deploy settings
public/                Logo, favicon, robots.txt, your photos and brand logos
src/data/site.ts       Business facts, brands, categories, hours, photos
src/i18n/en.ts         All English text
src/i18n/index.ts      Language setup and page URLs
src/styles/global.css  Design tokens and all styles
src/layouts/Base.astro Page shell: SEO tags, header, footer, mobile bar
src/components/        Header, footer, forms, tiles, logos…
src/views/             One file per page layout
src/pages/[...slug].astro  Generates every page in every language
```
