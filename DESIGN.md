# Frasa International Trading — Design System

This is the source of truth for how the Frasa website looks, reads and behaves.
The site is built from these tokens. Change a value here, then change the matching
CSS custom property in `src/styles/global.css`, which uses the same names.

---

## 1. The idea

**"Cold chain, warm island."**

Frasa ships frozen and dry food, drinks and non-food products to Aruba in containers that come directly from suppliers around the world.
The visual language comes from two things a Frasa buyer sees every day:

1. **The sea route and the cargo.** Deep reef blue, container markings,
   wide heavy lettering like the stencils on a reefer box, and a route line
   from around the world to Oranjestad.
2. **The Frasa brand and the food itself.** The orange of the Frasa logo, warm
   like a Caribbean sunset, and large photos of food on ice, in the pan or on the plate.

The design should feel like a serious, reliable distributor (it is) that also
loves food (it does). It is **not** a resort brochure: there are no palm trees,
no beach gradients and no script fonts.

### The one bold thing

The **wide, heavy display type** set large over full-bleed food photography.
Headlines are short promises in extra-wide Archivo, the way cargo is labelled.
Everything around them stays quiet: plain body copy, generous space, no
decorative gradients and no badge clutter.

---

## 2. Color

The orange and grey come straight from the Frasa logo (`public/logo.png`).
Deep reef blue is the supporting color: it stands for the sea route and gives
the orange something calm to sit against. Every color is a CSS custom property.

| Token          | Hex       | Role |
|----------------|-----------|------|
| `--reef`       | `#0B3D4C` | Primary. Header, footer, dark sections, headline text on light backgrounds. |
| `--lagoon`     | `#17717F` | Secondary. Links, icons, route line, focus accents on light backgrounds. |
| `--frost`      | `#EAF3F2` | Cool, icy light background for alternating sections. Not cream. |
| `--flame`      | `#FB4C01` | Frasa logo orange. The logo, the closing call-to-action band, the route line and numbers. Large areas only; text on it is `--ink`. |
| `--flame-deep` | `#C83C00` | Orange for buttons ("Contact us", "Request a quote"), links and tags, always with white text. |
| `--flame-light`| `#FF8A4F` | Orange text on `--reef` (links, "How we work"). |
| `--stone`      | `#848484` | Frasa logo grey. Reserved for the logo; not used for text. |
| `--ink`        | `#14262C` | Body text on light backgrounds. |
| `--white`      | `#FFFFFF` | Cards and the main background. |
| `--whatsapp`   | `#25D366` | Only the WhatsApp button, with `--ink` text. |

**Contrast (WCAG AA), all checked:**

- `--ink` on `--white`: 15.6:1; `--ink` on `--frost`: 13.8:1
- white on `--flame-deep`: 5.1:1 (buttons); `--ink` on `--flame`: 4.6:1 (CTA band)
- `--flame-light` on `--reef`: 5.0:1
- White text on the pure logo orange is only 3.4:1, which fails AA for normal
  text. That is why buttons use the deeper `--flame-deep`.
- `--white` on `--reef`: 11.8:1; secondary text `#d3e3e6` on `--reef`: 8.9:1
- `--lagoon` on `--white`: 5.7:1 (links at body size); on `--frost`: 5.0:1
- `--ink` on `--whatsapp`: 7.9:1
- Text over photos always sits on a `--reef` scrim of at least 70% opacity
  behind the text block.

**Rules**

- Orange is the action and brand color. Use it on buttons, the closing
  call-to-action band and small accents, never as body text and never as a
  background for long passages.
- Use one dark section per page at most, apart from the header and footer, so
  the photos carry the color.

---

## 3. Typography

One family, **Archivo** (Google Fonts, variable: width 62–125, weight 100–900).
Its width axis gives two clearly different voices from one font file:

| Role | Settings | Use |
|------|----------|-----|
| Display | `wdth 125`, `wght 800`, tracking `-0.01em`, line-height 0.95 | Hero headline and page titles. |
| Heading | `wdth 112`, `wght 700`, line-height 1.1 | Section headings and card titles. |
| Body | `wdth 100`, `wght 400`, 1.0625rem (17px) to 1.125rem, line-height 1.6 | Paragraphs and lists. |
| UI | `wdth 100`, `wght 600`, 0.9375rem | Nav, buttons, form labels. |

**Type scale** (ratio about 1.333, fluid with `clamp()`):

| Token | Size |
|-------|------|
| `--step--1` | 0.875rem |
| `--step-0` | 1.0625rem → 1.125rem |
| `--step-1` | 1.33rem → 1.5rem |
| `--step-2` | 1.6rem → 2rem |
| `--step-3` | 2rem → 2.75rem |
| `--step-4` | 2.5rem → 4rem |
| `--step-5` | 3rem → 6rem (hero only) |

**Rules**

- Sentence case everywhere. No all-caps eyebrow labels above headings.
- Don't put a single word of a headline in a different color or italic.
- Keep body text under about 68 characters per line (`max-width: 34em`).
- No arrows appended to button text. Buttons say what happens:
  "Request a quote", "Chat on WhatsApp", "Call us".

---

## 4. Space, shape and depth

- **Spacing scale:** `--space-2xs` 0.25rem, `--space-xs` 0.5rem, `--space-s` 1rem,
  `--space-m` 1.5rem, `--space-l` 2.5rem, `--space-xl` 4rem, `--space-2xl` 6rem.
- **Section rhythm:** `padding-block: clamp(4rem, 9vw, 7rem)`.
- **Container:** `max-width: 76rem`, side gutter `clamp(1rem, 4vw, 2.5rem)`
  (16px at phone width).
- **Radius:** the hierarchy is deliberate.
  - Photos: `--radius-photo: 4px`, almost square, like printed photos.
  - Buttons: `--radius-pill: 999px`, so they are easy to spot and tap.
  - Inputs: `6px`.
- **Shadows:** none on cards. Depth comes from photography and color blocks.
  The sticky header gets a single hairline border once the page scrolls.

---

## 5. Layout concepts

All content is **left-aligned**. Only the closing call-to-action band is centered.

### Home

```
┌───────────────────────────────────────────────┐
│ [FRASA]  What we do  Categories …  (Contact us)│ sticky, white
├───────────────────────────────────────────────┤
│ █ full-bleed photo: seafood on ice ████████████│
│ ███ ARUBA'S PARTNER                 ████████████│
│ ███ FOR FROZEN AND                  ████████████│
│ ███ DRY FOODS                       ████████████│
│ ███ one-line promise                ████████████│
│ ███ (Request a quote) (WhatsApp)    ████████████│
│ ███ ─ Around the world ─── Aruba ─── ████████████│ route tag
├───────────────────────────────────────────────┤
│  Who we work with                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐        │ three tall photo panels
│  │ photo    │ │ photo    │ │ photo    │        │ with text in a reef
│  │ Hotels & │ │Supermkts │ │ Cash &   │        │ block at the bottom
│  │ restaur. │ │          │ │ Carry    │        │
│  └──────────┘ └──────────┘ └──────────┘        │
├───────────────────────────────────────────────┤
│  Brands we bring in:  [logo] [logo] [logo] …  │ frost strip
├───────────────────────────────────────────────┤
│  What we sell                                 │
│  ┌─────────────┬──────┬──────┐                 │ mosaic: seafood is
│  │  SEAFOOD    │ meat │dairy │                 │ 2×2, the rest 1×1
│  │  (2×2)      ├──────┼──────┤                 │
│  │             │ veg  │ dry  │                 │
│  ├──────┬──────┼──────┴──────┘                 │
│  │ bev  │bakery│                               │
├───────────────────────────────────────────────┤
│ ███ ORANGE BAND: Let's talk supply. (buttons)██│ centered
├───────────────────────────────────────────────┤
│ footer: reef — contact, hours, links, social  │
└───────────────────────────────────────────────┘
```

On phones the audience panels stack, the mosaic becomes 2 columns with seafood
spanning both, and a **fixed bottom action bar** shows "Call" and "WhatsApp".

### What we do — the route

The route is a real sequence, so it is numbered:

```
 (1) Suppliers worldwide ── (2) Direct to Aruba ── (3) Oranjestad warehouse ── (4) Your kitchen or shelf
```

The line is horizontal on desktop and vertical on phones. Each stop has a short
line of copy. It is drawn with CSS, not an image, so it stays sharp and easy to edit.

### Audience pages (restaurants and hotels, supermarkets)

Split hero (photo on the right, copy on the left) → "How we help" list
(heading and short paragraph pairs, two columns) → relevant categories →
quote form beside a contact aside.

### Cash & Carry

Hero with a walk-in message → entrance directions → info grid (address, hours table, Google Map)
→ "What you'll find" photo gallery → walk-in FAQ lines.

### Contact

Big tap targets for phone, WhatsApp and email first, then the form and the address.

---

## 6. Components

| Component | Notes |
|-----------|-------|
| `Header` | Sticky and white, so the orange logo sits on the background it was designed for. Logo on the left, nav, then an orange "Contact us" pill. Below 1080px the nav collapses into a menu button that opens a full-height panel, keeps focus inside, and closes with Esc. |
| `MobileActionBar` | Fixed to the bottom below 768px: "Call" and "WhatsApp", each half the width and 56px tall. Respects the safe-area inset. |
| `Button` | Variants: `primary` (orange, `--flame-deep`), `whatsapp`, `ghost-light` (white outline on dark), `ghost-dark`. At least 48px tall. |
| `AudiencePanel` | Photo on top at a fixed 4:3 ratio (16:9 on phones) with a reef text block below; all three panels are the same height. The whole panel is a link. |
| `CategoryTile` | Photo, name and one line. Seafood has a `featured` variant. |
| `BrandLogo` | Shows the logo image when supplied, otherwise a tile with the brand name (and parent company, if set). |
| `PrivateLabelFeature` | Del Caribe / Frasa highlight: a large split panel on frost. |
| `QuoteForm` | Name, business, email, phone, what you need, message. Posts to a form service if one is configured, otherwise opens a pre-filled email. |
| `RouteLine` | The suppliers worldwide → Aruba sequence. |
| `CtaBand` | Frasa-orange closing band on every page (not on Contact). |

---

## 7. Motion

- **One orchestrated moment:** the hero headline lines rise in sequence on page
  load (staggered by 80ms, 600ms total).
- **One scroll reveal:** the route stops on "What we do" and the category mosaic
  tiles fade in as they enter the viewport. Nothing else animates on scroll.
- **Responses to actions:** the menu panel slides in, buttons darken on hover,
  and photos zoom very slightly (1.03) when their link is hovered.
- `prefers-reduced-motion: reduce` turns all of this off.

---

## 8. Imagery

- Large, close-up, appetizing food, with ice, steam and texture. People appear
  only in context (a chef at the stove, a shopper in an aisle).
- Every placeholder photo is an Unsplash URL in `src/data/site.ts` with
  `placeholder: true` and alt text. Replace it by dropping a file into
  `public/images/` and changing the `src` (see the README).
- Photos are cropped by CSS `object-fit: cover`, so any landscape photo of 1600px
  or wider works.

---

## 9. Voice

- Plain, confident and specific. Talk like the person who answers the phone at
  the warehouse.
- Speak to one audience at a time: "your kitchen", "your shelves", "your shop".
- Use concrete facts instead of adjectives: "shipped directly to Aruba" rather than "fast",
  "frozen and dry" rather than "a wide range of solutions".
- Every page ends with a way to get in touch.

---

## 10. Accessibility floor

- WCAG 2.1 AA contrast (see section 2).
- Visible focus ring: a 3px `--flame` outline with a `--reef` halo, which
  shows on both light and dark backgrounds.
- A "Skip to content" link, landmarks (`header`, `nav`, `main`, `footer`), and
  one `h1` per page.
- Every image has alt text. Decorative shapes are `aria-hidden`.
- Tap targets are at least 44×44px.
- Every form field has a real label, required fields are marked, and errors are
  announced in an `aria-live` region.
