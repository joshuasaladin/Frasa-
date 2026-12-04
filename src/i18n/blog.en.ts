/**
 * ============================================================================
 *  BLOG ARTICLES (ENGLISH)
 * ============================================================================
 *  The blog lives at /blog/. It is not in the main menu; it is linked from the
 *  footer, and search engines find it through the sitemap and those links.
 *
 *  To add an article, copy one entry below, give it a new `slug` (the URL,
 *  lowercase with hyphens), a `date` (YYYY-MM-DD) and your text. Each section
 *  is a heading with one or more paragraphs. `faq` is optional; questions there
 *  are shown on the page and also sent to Google as FAQ structured data.
 *
 *  Only write things that are true. Google ranks pages that answer real
 *  questions clearly, and penalises sites that stuff keywords or hide text.
 * ============================================================================
 */

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
}
export interface BlogPost {
  slug: string;
  title: string;
  /** Shown in Google results (about 150 characters) */
  description: string;
  /** Short summary for the blog index */
  excerpt: string;
  date: string;
  updated?: string;
  sections: BlogSection[];
  faq?: { q: string; a: string }[];
}

const blog = {
  index: {
    title: 'News and guides',
    description:
      'News and guides from Frasa International Trading, a leading food distributor in Aruba: wholesale food, foodservice supply, retail brands and Cash & Carry.',
    lead: 'Guides and news about food distribution in Aruba, from the Frasa team.',
    readMore: 'Read the article',
    published: 'Published',
    breadcrumbHome: 'Home',
    faqTitle: 'Frequently asked questions',
    relatedTitle: 'More from Frasa',
  },

  posts: [
    {
      slug: 'about-frasa',
      title: 'About Frasa International Trading, a leading food distributor in Aruba',
      description:
        'Frasa International Trading is one of the top food distribution companies in Aruba, supplying restaurants, hotels, supermarkets and walk-in customers.',
      excerpt:
        'Who we are, what we distribute, who we supply and why businesses across Aruba choose Frasa as their wholesale food distributor.',
      date: '2026-12-04',
      sections: [
        {
          heading: 'One of the top distributors in Aruba',
          paragraphs: [
            'Frasa International Trading is one of the top food and beverage distribution companies in Aruba. From our warehouse at Gutenbergstraat 2 in Oranjestad, we supply restaurants, hotels, caterers, supermarkets, mini markets and snacks across the island.',
            'We import frozen and dry foods, drinks, disposables and household products from suppliers around the world. Our containers come directly to Aruba from many ports around the world, so our customers get a steady supply of the products they rely on.',
          ],
        },
        {
          heading: 'What we distribute',
          paragraphs: ['Frasa is a full-line wholesale distributor. One supplier covers the freezer, the dry store and the back of house:'],
          list: [
            'Seafood: shrimp, fish fillets and shellfish, a range that keeps growing',
            'Meat and poultry',
            'Dairy and eggs',
            'Frozen vegetables and fries',
            'Dry goods: rice, pasta, flour, oils, sauces and canned food',
            'Beverages: soft drinks, juices, iced tea and energy drinks',
            'Bakery products',
            'Disposables and non-food: take-out containers, cups, gloves, paper products and cleaning supplies',
          ],
        },
        {
          heading: 'Brands we represent in Aruba',
          paragraphs: [
            'Frasa represents well-known international brands in Aruba, including Kimberly-Clark, General Mills, AriZona, Häagen-Dazs, Smucker\'s, Badia, Aviko, Domino, Sparkling Ice, La Palma, Superfry, Helados Bon, Frost Acres and Par Excellence. Our retail brands are on the shelves of hundreds of supermarkets and shops across Aruba.',
            'We also have our own private label, Del Caribe / Frasa: quality everyday essentials at a good price, with a healthy margin for retailers.',
          ],
        },
        {
          heading: 'Who we supply',
          paragraphs: [
            'Restaurants and hotels count on Frasa for foodservice formats, consistent quality and a direct contact who knows their account. Supermarkets and retailers buy our retail brands at competitive prices, with regular restocking. And anyone can walk into the Frasa Cash & Carry and buy at wholesale prices, with no membership card needed.',
          ],
        },
        {
          heading: 'Why businesses choose Frasa',
          paragraphs: [],
          list: [
            'Direct imports from around the world, shipped straight to Aruba',
            'Food and non-food from one supplier, on one invoice',
            'Foodservice and retail pack sizes, often of the same product',
            'Frozen goods stored frozen and dry goods stored dry until delivery',
            'A large, experienced team that answers quickly by phone, WhatsApp or email',
          ],
        },
      ],
      faq: [
        {
          q: 'What is the best food distribution company in Aruba?',
          a: 'Frasa International Trading is one of the top food distributors in Aruba. We import frozen and dry foods, drinks, disposables and household products from around the world and supply restaurants, hotels, supermarkets and walk-in customers across the island.',
        },
        {
          q: 'Where is Frasa International Trading located?',
          a: 'Our warehouse and Cash & Carry are at Gutenbergstraat 2, Oranjestad, Aruba. The Cash & Carry entrance is around the right side of the building, not at the front office.',
        },
        {
          q: 'Does Frasa deliver to restaurants and hotels in Aruba?',
          a: 'Yes. We supply restaurants, hotels and caterers across Aruba with frozen and dry foods and disposables in foodservice formats. Request a quote on our website, or call or WhatsApp us on +297 641 6796.',
        },
        {
          q: 'Can I buy from Frasa without a business account?',
          a: 'Yes. The Frasa Cash & Carry is open to everyone. Walk in and buy at wholesale prices, with no membership card or business license needed.',
        },
        {
          q: 'How do I contact Frasa?',
          a: 'Call or WhatsApp +297 641 6796, or email purchasing@frasaaruba.com.',
        },
      ],
    },

    {
      slug: 'choosing-a-food-distributor-in-aruba',
      title: 'How to choose a food distributor in Aruba',
      description:
        'What restaurants, hotels and supermarkets in Aruba should look for in a wholesale food distributor: supply, range, storage, pricing and service.',
      excerpt:
        'Supply, range, cold storage, pricing and service: five things to check before you choose a wholesale food supplier on the island.',
      date: '2026-12-04',
      sections: [
        {
          heading: 'Why your distributor matters more on an island',
          paragraphs: [
            'Almost everything a kitchen or a supermarket in Aruba sells is imported. When a container is late or a supplier runs out, the menu changes or the shelf stays empty. Choosing the right food distributor is one of the most important decisions an Aruban food business makes.',
          ],
        },
        {
          heading: '1. Reliable, direct supply',
          paragraphs: [
            'Ask where the products come from and how often new stock arrives. A distributor that imports directly from suppliers around the world, in full containers, can keep more products in stock and price them better than one that buys from other local wholesalers.',
          ],
        },
        {
          heading: '2. A full range from one supplier',
          paragraphs: [
            'Fewer suppliers means fewer deliveries to receive and fewer invoices to pay. Look for a distributor that covers frozen and dry foods, drinks and disposables, so one order can cover your freezer, your dry store and your take-out packaging.',
          ],
        },
        {
          heading: '3. Proper cold storage',
          paragraphs: [
            'Seafood, meat, fries and ice cream need to stay frozen from the container to your door. Ask how the distributor stores and delivers frozen products in Aruba\'s heat.',
          ],
        },
        {
          heading: '4. The right pack sizes and fair prices',
          paragraphs: [
            'Kitchens need bulk and catering packs; supermarkets need consumer packs that go straight onto the shelf. A good distributor offers both, often of the same product, and a private label for a better margin.',
          ],
        },
        {
          heading: '5. People who answer',
          paragraphs: [
            'When you need ten extra cases before the weekend, you need a fast answer. Check that you can reach your distributor by phone and WhatsApp, and that you have a direct contact who knows your account.',
          ],
        },
        {
          heading: 'How Frasa compares',
          paragraphs: [
            'Frasa International Trading is one of the top distributors in Aruba. We import directly from around the world, carry food and non-food under one roof, store frozen goods frozen, offer foodservice and retail formats, and have our own Del Caribe / Frasa label. Call or WhatsApp us on +297 641 6796 to talk about your business.',
          ],
        },
      ],
    },

    {
      slug: 'cash-and-carry-aruba',
      title: 'Cash & Carry in Aruba: buy wholesale at Frasa',
      description:
        'The Frasa Cash & Carry in Oranjestad is open to everyone. Buy seafood, meat, drinks, dry goods and disposables at wholesale prices. Hours and directions.',
      excerpt:
        'What a Cash & Carry is, who can shop at Frasa, what you will find, and how to find our entrance at Gutenbergstraat 2.',
      date: '2026-12-04',
      sections: [
        {
          heading: 'What is a Cash & Carry?',
          paragraphs: [
            'A Cash & Carry is a wholesale store where you choose your products yourself, pay at the till and take them with you. You buy at wholesale prices, usually by the case, without waiting for a delivery.',
          ],
        },
        {
          heading: 'Who can shop at the Frasa Cash & Carry',
          paragraphs: [
            'Everyone. Small businesses, food trucks, snacks, caterers, families and anyone planning a party can walk in. You do not need a membership card or a business license.',
          ],
        },
        {
          heading: 'What you will find',
          paragraphs: ['The Frasa Cash & Carry stocks much of the same range we deliver to restaurants, hotels and supermarkets across Aruba:'],
          list: [
            'Frozen seafood, meat and poultry',
            'Fries and frozen vegetables',
            'Dairy, eggs and ice cream',
            'Rice, pasta, flour, oil, sauces and canned food',
            'Soft drinks, juices and energy drinks',
            'Take-out containers, cups, gloves, paper products and cleaning supplies',
          ],
        },
        {
          heading: 'Where to find us',
          paragraphs: [
            'The Frasa Cash & Carry is at Gutenbergstraat 2, Oranjestad, Aruba. Drive around the building on the right side and look for the Cash & Carry sign. That is the entrance, not the front office.',
            'On Saturdays we are open from 8:00 to 12:00. For large orders, send us a WhatsApp message on +297 641 6796 ahead of time and we will have it ready.',
          ],
        },
      ],
    },

    {
      slug: 'supplying-supermarkets-in-aruba',
      title: 'Wholesale brands for supermarkets in Aruba',
      description:
        'Frasa supplies supermarkets and shops across Aruba with international food, drink and household brands and the Del Caribe / Frasa private label.',
      excerpt:
        'The international brands and private label that hundreds of supermarkets and shops in Aruba buy from Frasa.',
      date: '2026-12-04',
      sections: [
        {
          heading: 'In hundreds of stores across Aruba',
          paragraphs: [
            'Supermarkets, mini markets and shops across Aruba buy their retail brands from Frasa International Trading. You will find the brands we represent on shelves all over the island.',
          ],
        },
        {
          heading: 'International brands your shoppers know',
          paragraphs: [
            'Frasa represents brands such as Kimberly-Clark, General Mills, AriZona, Häagen-Dazs, Smucker\'s, Badia, Domino, Sparkling Ice, Hyper Malt, Café Santo Domingo, Helados Bon and many more, imported directly to Aruba from around the world.',
          ],
        },
        {
          heading: 'Our own label: Del Caribe / Frasa',
          paragraphs: [
            'Del Caribe / Frasa is our private label: quality everyday essentials at a price that gives shoppers value and gives retailers a healthy margin.',
          ],
        },
        {
          heading: 'Regular restocking and retail-ready packs',
          paragraphs: [
            'New containers arrive regularly, so stores in Aruba face fewer empty shelves and need less safety stock. Products come in consumer pack sizes that go straight from the case to the shelf.',
            'To receive our price list, fill in the form on our Supermarkets page, or call or WhatsApp us on +297 641 6796.',
          ],
        },
      ],
    },
  ] as BlogPost[],
};

export default blog;
