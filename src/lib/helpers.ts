import { business, hours, forms } from '../data/site';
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
export const formRecipient = () => forms.to || business.email;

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
    '@context': 'https://schema.org',
    '@type': 'WholesaleStore',
    '@id': `${business.url}/#business`,
    name: business.name,
    description,
    url: business.url,
    image,
    logo: `${business.url}/logo@2x.png`,
    telephone: business.phone.tel,
    email: business.email,
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressCountry: business.address.countryCode,
    },
    geo: { '@type': 'GeoCoordinates', latitude: business.geo.lat, longitude: business.geo.lng },
    areaServed: { '@type': 'Country', name: 'Aruba' },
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
