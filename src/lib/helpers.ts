import { business, hours, forms, brands, categories } from '../data/site';
import type { Dictionary } from '../i18n';

/** Build an image URL at a given width. Unsplash URLs get resized; local files pass through. */
export function imgUrl(src: string, width: number, height?: number): string {
  if (!src.includes('images.unsplash.com')) return src;
  const params = new URLSearchParams({ w: String(width), q: '70', auto: 'format', fit: 'crop' });
  if (height) params.set('h', String(height));
  return `${src}?${params}`;
}

export function srcset(src: string, widths: number[], ratio?: number): string | undefined {
  if (!src.includes('images.unsplash.com')) return undefined;
  return widths.map((w) => `${imgUrl(src, w, ratio ? Math.round(w * ratio) : undefined)} ${w}w`).join(', ');
}

export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${business.whatsapp.number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const telUrl = () => `tel:${business.phone.tel}`;
export const mailUrl = () => `mailto:${business.email}`;
/** Who receives a form: quotes go to purchasing, general messages to customer service. */
export const formRecipient = (kind: 'foodservice' | 'retail' | 'contact' = 'contact') =>
  forms.to || (kind === 'contact' ? business.emails.customerService || business.emails.purchasing : business.emails.purchasing);

export function fullAddress(): string {
  const a = business.address;
  return `${a.street}, ${a.city}, ${a.country}`;
}

export function mapsUrl(): string {
  if (business.mapsUrl) return business.mapsUrl;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress())}`;
}

/** Google Maps embed for the address (no API key needed) */
export function mapsEmbedUrl(): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(fullAddress())}&output=embed`;
}

export interface HoursRow {
  label: string;
  value: string;
}

/** Turn the hours config into display rows, e.g. "Monday – Friday: 08:00 – 17:00" */
export function hoursRows(t: Dictionary, closedLabel: string, short = false): HoursRow[] {
  const names = short ? t.daysShort : t.days;
  return hours.map((h) => {
    const days = h.days as readonly (keyof typeof names)[];
    const label = days.length > 1 ? `${names[days[0]]} – ${names[days[days.length - 1]]}` : names[days[0]];
    const value = 'closed' in h && h.closed ? closedLabel : `${(h as any).opens} – ${(h as any).closes}`;
    return { label, value };
  });
}

const schemaDays: Record<string, string> = {
  Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday', Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday',
};

/** schema.org LocalBusiness structured data */
export function localBusinessSchema(description: string, image: string) {
  const sameAs = Object.values(business.social).filter(Boolean);
  return {
    '@type': ['WholesaleStore', 'Organization'],
    '@id': `${business.url}/#business`,
    name: business.name,
    alternateName: ['Frasa', 'Frasa Aruba', 'Frasa International Trading Aruba'],
    description,
    slogan: "A leading food distributor in Aruba",
    url: `${business.url}/`,
    image,
    logo: { '@type': 'ImageObject', url: `${business.url}/logo@2x.png`, width: 960, height: 200 },
    telephone: business.phone.tel,
    email: business.email,
    priceRange: '$$',
    currenciesAccepted: 'AWG, USD',
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressCountry: business.address.countryCode,
    },
    geo: { '@type': 'GeoCoordinates', latitude: business.geo.lat, longitude: business.geo.lng },
    hasMap: mapsUrl(),
    areaServed: { '@type': 'Country', name: 'Aruba' },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: business.phone.tel,
        email: business.email,
        areaServed: 'AW',
        availableLanguage: ['English', 'Papiamento', 'Spanish', 'Dutch'],
      },
    ],
    knowsAbout: [
      'Food distribution in Aruba',
      'Wholesale food',
      'Foodservice supply',
      'Frozen food distribution',
      'Seafood wholesale',
      'Beverage distribution',
      'Disposables and packaging',
      'Cash & Carry',
      'Food import',
    ],
    brand: brands.map((b) => ({ '@type': 'Brand', name: b.name })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Wholesale food, drinks and disposables',
      itemListElement: categories.map((c) => ({
        '@type': 'OfferCatalog',
        name: c.name.en,
      })),
    },
    openingHoursSpecification: hours
      .filter((h) => !('closed' in h && h.closed))
      .map((h: any) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: h.days.map((d: string) => schemaDays[d]),
        opens: h.opens,
        closes: h.closes,
      })),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteSchema(description: string) {
  return {
    '@type': 'WebSite',
    '@id': `${business.url}/#website`,
    url: `${business.url}/`,
    name: business.name,
    alternateName: 'Frasa Aruba',
    description,
    inLanguage: 'en',
    publisher: { '@id': `${business.url}/#business` },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  };
}

export function faqSchema(faq: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}
