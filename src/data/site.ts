/**
 * ============================================================================
 *  FRASA SITE DATA. Edit your business details here.
 * ============================================================================
 *
 *  Everything factual about the business lives in this one file: contact
 *  details, hours, brands, categories and photos. The page layouts read from
 *  it, so you never need to touch the layout files to update facts.
 *
 *  - Anything marked  // PLACEHOLDER  still needs Frasa's real information.
 *  - Photos with `placeholder: true` are Unsplash stock photos. Replace them
 *    with your own (see README > "Replacing photos").
 *  - Text that needs translating (category names, one-liners) is written as
 *    { en: '...' }. To add a language later, add e.g.  es: '...'  next to it.
 *
 *  Page copy (headlines, paragraphs, button labels) lives in
 *  src/i18n/en.ts, not here.
 * ============================================================================
 */

import type { Localized } from '../i18n';

export interface Photo {
  /** Full image URL, or a path in /public such as '/images/seafood.jpg' */
  src: string;
  /** Describe what is in the photo, for screen readers and search engines */
  alt: Localized;
  /** true = stock placeholder that should be replaced with a Frasa photo */
  placeholder?: boolean;
}

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`;

// ---------------------------------------------------------------------------
// Business details
// ---------------------------------------------------------------------------
export const business = {
  name: 'Frasa International Trading',
  shortName: 'Frasa',
  /** Public URL of the live site, used for SEO tags and the sitemap. */
  url: 'https://frasa-website.onrender.com', // PLACEHOLDER: change to your domain when you have one

  phone: {
    display: '+297 641 6796',
    tel: '+2976416796', // digits only, with +297, used for tap-to-call
  },
  whatsapp: {
    /** International number without + or spaces, used for wa.me links */
    number: '2976416796', // CONFIRM: assumed to be the same number as the phone
    display: '+297 641 6796',
  },
  email: 'purchasing@frasaaruba.com',
  /**
   * Department email addresses. Empty ones are hidden. Labels are in
   * src/i18n/en.ts under contact.departments.
   *  - Quote and price-list forms go to `purchasing`.
   *  - The general contact form goes to `customerService` (or purchasing if empty).
   */
  emails: {
    purchasing: 'purchasing@frasaaruba.com',
    customerService: '', // PLACEHOLDER: e.g. the customer service address
    marketing: '', // PLACEHOLDER: e.g. the marketing address
  },

  address: {
    street: 'Gutenbergstraat 2',
    city: 'Oranjestad',
    country: 'Aruba',
    countryCode: 'AW',
  },
  /** Used for the "Open in Google Maps" link and structured data */
  geo: { lat: 12.5211, lng: -70.0353 }, // APPROXIMATE: Oranjestad. Replace with the exact pin from Google Maps (right-click the location)
  /** Optional: paste a Google Maps "share" link to override the generated one */
  mapsUrl: '',

  social: {
    facebook: 'https://www.facebook.com/arubafrasa',
    instagram: 'https://www.instagram.com/frasaaruba/',
    linkedin: '', // PLACEHOLDER
  },
};

// ---------------------------------------------------------------------------
// Cash & Carry opening hours
// days: Mo Tu We Th Fr Sa Su. Times use the 24h clock. Leave `closed: true`
// for days you are closed.
// ---------------------------------------------------------------------------
export const hours = [
  { days: ['Mo', 'Tu', 'We', 'Th', 'Fr'], opens: '08:00', closes: '17:00' }, // PLACEHOLDER
  { days: ['Sa'], opens: '08:00', closes: '12:00' },
  { days: ['Su'], closed: true }, // PLACEHOLDER
] as const;

// ---------------------------------------------------------------------------
// Contact forms
// ---------------------------------------------------------------------------
export const forms = {
  /**
   * Leave empty to use email (mailto): the form opens the visitor's email app
   * with the message filled in, addressed to `business.email`.
   *
   * To receive form submissions without the visitor's email app, create a free
   * form at https://formspree.io and paste its endpoint here, for example:
   *   endpoint: 'https://formspree.io/f/abcdwxyz'
   * Any service that accepts a standard POST with JSON works the same way.
   */
  endpoint: '',
  /** Where mailto messages go. Defaults to the main email address. */
  to: '', // e.g. 'sales@frasa.example'
};

// ---------------------------------------------------------------------------
// Brands we represent
// `logo`: path to a logo in /public/brands/, e.g. '/brands/acme.svg'.
// While `logo` is empty, the brand name is shown as text instead.
// ---------------------------------------------------------------------------
export interface Brand {
  /** The name shoppers know (shown large) */
  name: string;
  /** Optional company or line shown small under the name */
  company?: string;
  logo?: string;
  url?: string;
  /** Show in the 'Brands we bring to Aruba' strip on the home page (pick 6) */
  showOnHome?: boolean;
}

export const brands: Brand[] = [
  { name: 'Kimberly-Clark', logo: '/brands/kimberly-clark.svg', showOnHome: true },
  { name: 'General Mills', logo: '/brands/general-mills.svg', showOnHome: true },
  { name: 'La Palma' },
  { name: 'Superfry', company: 'Alianza Team' },
  { name: 'Limar', company: 'Ardil Comercial' },
  { name: 'AriZona', logo: '/brands/arizona.svg', showOnHome: true },
  { name: 'ABIL', company: 'Associated Brands' },
  { name: 'Aviko', logo: '/brands/aviko.png' },
  { name: 'Helados Bon' },
  { name: 'Häagen-Dazs', logo: '/brands/haagen-dazs.png', showOnHome: true },
  { name: 'XL Energy' },
  { name: 'Domino', company: 'Domino Foods', logo: '/brands/domino.svg' }, // CONFIRM: written as "Dominos Foods"
  { name: 'Frost Acres' },
  { name: 'Par Excellence' },
  { name: 'Bajo Cero' },
  { name: "Smucker's", company: 'J.M. Smucker', logo: '/brands/smuckers.png', showOnHome: true },
  { name: 'Café Santo Domingo' },
  { name: 'Hyper Malt' },
  { name: 'Sparkling Ice' },
  { name: 'Badia', logo: '/brands/badia.png', showOnHome: true },
  { name: 'Super Blanko' },
  { name: 'American Fresh' },
];

/** Frasa's own private label, shown as its own highlighted feature */
export const privateLabel = {
  name: 'Del Caribe / Frasa',
  logo: '', // PLACEHOLDER: e.g. '/brands/del-caribe.svg'
  photo: {
    src: unsplash('1551462147-ff29053bfc14'),
    alt: { en: 'Dry spaghetti in a glass jar with fresh pasta beside it' },
    placeholder: true,
  } as Photo,
};

// ---------------------------------------------------------------------------
// Product categories
// `featured: true` makes a category larger on the grid (used for seafood).
// `audiences` controls which audience pages show the category.
// ---------------------------------------------------------------------------
export type Audience = 'foodservice' | 'retail' | 'cashcarry';

export interface Category {
  id: string;
  name: Localized;
  line: Localized;
  photo: Photo;
  featured?: boolean;
  audiences: Audience[];
}

// PLACEHOLDER: confirm the final category list with Frasa
export const categories: Category[] = [
  {
    id: 'frozen-foods',
    name: { en: 'Frozen foods' },
    line: { en: 'Fries, vegetables, fruit, ice cream and ready-to-cook items, kept frozen all the way.' },
    photo: { src: unsplash('1590779033100-9f60a05a013d'), alt: { en: 'Broccoli, sweet potato, peppers and other vegetables' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'seafood',
    name: { en: 'Seafood' },
    line: { en: 'Shrimp, fish fillets and shellfish, frozen at sea and kept frozen all the way to Aruba.' },
    photo: { src: unsplash('1565680018434-b513d5e5fd47'), alt: { en: 'Bowl of whole pink shrimp' }, placeholder: true },
    featured: true,
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'meat-poultry',
    name: { en: 'Meat and poultry' },
    line: { en: 'Beef, pork, chicken and turkey in foodservice cuts and retail packs.' },
    photo: { src: unsplash('1607623814075-e51df1bdc82f'), alt: { en: 'Raw steaks, sausages and minced meat on a wooden board' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'dairy-eggs',
    name: { en: 'Dairy and eggs' },
    line: { en: 'Milk, cheese, butter and eggs for kitchens and dairy aisles.' },
    photo: { src: unsplash('1550583724-b2692b85b150'), alt: { en: 'Milk being poured into a glass' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'dry-grocery',
    name: { en: 'Dry grocery' },
    line: { en: 'Rice, flour, pasta, oils, sauces and canned goods by the case.' },
    photo: { src: unsplash('1586201375761-83865001e31c'), alt: { en: 'Close-up of uncooked white rice' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'beverages',
    name: { en: 'Beverages' },
    line: { en: 'Juices, soft drinks and water for bars, shelves and coolers.' },
    photo: { src: unsplash('1497534446932-c925b458314e'), alt: { en: 'Three glasses of fruit juice with strawberries and lime' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'bakery',
    name: { en: 'Bakery' },
    line: { en: 'Frozen breads, rolls and pastries you bake off fresh each day.' },
    photo: { src: unsplash('1509440159596-0249088772ff'), alt: { en: 'Rustic loaves of bread with wheat stalks' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
  {
    id: 'disposables-non-food',
    name: { en: 'Disposables and non-food' },
    line: { en: 'Take-out containers, cups, cutlery, gloves, cleaning and household products.' },
    photo: { src: unsplash('1585421514738-01798e348b17'), alt: { en: 'Two hands in blue disposable gloves' }, placeholder: true },
    audiences: ['foodservice', 'retail', 'cashcarry'],
  },
];

// ---------------------------------------------------------------------------
// Other photos used across the site
// ---------------------------------------------------------------------------
export const photos = {
  hero: { src: unsplash('1615141982883-c7ad0e69fd62'), alt: { en: 'Seafood on crushed ice: fish, shrimp, lobster and shellfish' }, placeholder: true },
  foodservice: { src: unsplash('1600565193348-f74bd3c7ccdf'), alt: { en: 'Chef cooking over a flaming stove in a professional kitchen' }, placeholder: true },
  foodserviceDish: { src: unsplash('1600891964599-f61ba0e24092'), alt: { en: 'Table full of restaurant dishes seen from above' }, placeholder: true },
  retail: { src: unsplash('1578916171728-46686eac8d58'), alt: { en: 'Long supermarket aisle with full shelves' }, placeholder: true },
  cashcarry: { src: unsplash('1542838132-92c53300491e'), alt: { en: 'Well-stocked shelves of fresh produce' }, placeholder: true },
  story: { src: unsplash('1519708227418-c8fd9a32b7a2'), alt: { en: 'Grilled salmon fillet with greens on a dark plate' }, placeholder: true },
  seafoodPlate: { src: unsplash('1559737558-2f5a35f4523b'), alt: { en: 'Cooked prawns on a white plate' }, placeholder: true },
  seafoodPan: { src: unsplash('1625943553852-781c6dd46faa'), alt: { en: 'Garlic shrimp sizzling in a cast-iron pan' }, placeholder: true },
  salmon: { src: unsplash('1519708227418-c8fd9a32b7a2'), alt: { en: 'Grilled salmon fillet with greens' }, placeholder: true },
} satisfies Record<string, Photo>;

/** Cash & Carry "What you'll find" gallery */
export const cashCarryGallery: (Photo & { caption: Localized })[] = [
  { src: unsplash('1565680018434-b513d5e5fd47'), alt: { en: 'Bowl of whole pink shrimp' }, caption: { en: 'Frozen shrimp and fish' }, placeholder: true },
  { src: unsplash('1607623814075-e51df1bdc82f'), alt: { en: 'Assorted raw meats on a board' }, caption: { en: 'Meat and poultry in family and bulk packs' }, placeholder: true },
  { src: unsplash('1474979266404-7eaacbcd87c5'), alt: { en: 'Bottle of olive oil with olives' }, caption: { en: 'Oils, sauces and pantry staples' }, placeholder: true },
  { src: unsplash('1586201375761-83865001e31c'), alt: { en: 'Uncooked white rice' }, caption: { en: 'Rice, flour and pasta in bulk' }, placeholder: true },
  { src: unsplash('1497534446932-c925b458314e'), alt: { en: 'Glasses of fruit juice' }, caption: { en: 'Drinks for your cooler' }, placeholder: true },
  { src: unsplash('1563453392212-326f5e854473'), alt: { en: 'Gloved hand holding a yellow spray bottle' }, caption: { en: 'Disposables and cleaning supplies' }, placeholder: true },
];

// ---------------------------------------------------------------------------
// Display settings
// ---------------------------------------------------------------------------
export const settings = {
  /**
   * Shows a small "Placeholder photo" tag on every stock photo, so you can see
   * at a glance which photos still need replacing. Set to false before launch.
   */
  markPlaceholderPhotos: false,
  /**
   * Google Search Console verification code (the content="…" value of the
   * HTML tag method). Leave empty if you verify with DNS instead.
   */
  googleSiteVerification: '',
  /** Bing Webmaster Tools verification code (msvalidate.01), optional. */
  bingSiteVerification: '',
};
