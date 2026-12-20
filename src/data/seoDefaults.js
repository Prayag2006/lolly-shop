// Search-engine defaults shared by the storefront (src/components/SEO.jsx and the pages) and
// the server (server/seo.js), so the tags in the first HTML response and the tags the app sets
// once it has loaded always agree. Plain JavaScript only: the server imports this file directly.
import { getProductSlugUrl } from '../utils/productUtils.js';

// The one address search engines should index. The bare domain and the staging hostname both
// serve the same site, so every canonical link and structured-data URL uses this origin.
export const SITE_ORIGIN = 'https://www.bestlollyshop.co.nz';
export const SITE_NAME = 'Best Lolly Shop';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

export const HOME_SEO = {
  title: 'Best Lolly Shop NZ | #1 Online Lollyshop, Sweets & Chocolate in NZ',
  description: 'Best lolly shop in NZ! Buy lollies online new zealand with fast delivery across Hamilton, Auckland, Wellington, Christchurch, Tauranga, Dunedin, Queenstown, Rotorua, Palmerston North, Nelson & all NZ cities.',
  keywords: 'best lolly shop nz, lolly shop nz, buy lollies online nz, online lolly shop, kiwi lollies, sour lollies nz, chocolate nz, american candy nz, bulk lollies nz, lolly shop hamilton'
};

export const STATIC_PAGE_SEO = {
  about: {
    title: 'About Us - Best Lolly Shop',
    description: "Read our story and mission. Learn how Best Lolly Shop became New Zealand's favorite online sweet candy store."
  },
  contact: {
    title: 'Contact Us - Best Lolly Shop',
    description: 'Get in touch with Best Lolly Shop. Submit queries about wholesale lollies, corporate gifts, and bulk orders.'
  },
  faq: {
    title: 'FAQ | Lollies Delivery NZ Questions - Best Lolly Shop',
    description: 'Got questions about bulk lollies NZ delivery, payment methods, local Hamilton delivery, or party sweet plans? Find all the answers here.'
  },
  privacy: {
    title: 'Privacy Policy - Best Lolly Shop NZ',
    description: 'Read our privacy policy detailing how we collect and protect your customer data in compliance with the New Zealand Privacy Act 2020.'
  },
  terms: {
    title: 'Terms of Service - Best Lolly Shop NZ',
    description: 'Read our terms of service governing purchases and deliveries under the New Zealand Consumer Guarantees Act.'
  },
  notFound: {
    title: 'Page Not Found - Best Lolly Shop NZ',
    description: 'The requested page could not be found.'
  }
};

// Pages that are private or have no value in search results. They get a "noindex" tag.
export const PRIVATE_PAGE_TITLES = {
  login: 'Sign In - Best Lolly Shop',
  checkout: 'Checkout - Best Lolly Shop',
  profile: 'My Account - Best Lolly Shop',
  admin: 'Admin - Best Lolly Shop',
  'reset-password': 'Reset Password - Best Lolly Shop',
  'track-order': 'Track Your Order - Best Lolly Shop'
};

// The policy pages answer on two addresses each; these are the ones the footer links to.
export const PRIVACY_PATH = '/privacy-policy';
export const TERMS_PATH = '/terms-of-service';

export const absoluteUrl = (pathOrUrl) => {
  const value = String(pathOrUrl || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_ORIGIN}${value.startsWith('/') ? '' : '/'}${value}`;
};

// The picture shown when a page is shared (Facebook, WhatsApp, Messenger). Only a real web
// address works there; an image stored inline as data (older products) falls back to the
// shop's own picture.
export const shareImageUrl = (value) => {
  const image = String(value || '').trim();
  if (/^https?:\/\//i.test(image)) return image;
  if (image.startsWith('/') && !image.startsWith('//')) return `${SITE_ORIGIN}${image}`;
  return DEFAULT_OG_IMAGE;
};

const cleanText = (value) => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const truncateText = (value, max = 160) => {
  const text = cleanText(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.!-]+$/, '')}…`;
};

// Placeholder text the admin form saves when no description is typed. It says nothing about
// the product, so it is never used as that product's search description.
const PLACEHOLDER_DESCRIPTIONS = new Set(['delicious gourmet treats for sweet lovers.']);

const ownDescription = (product) => {
  const text = cleanText(product?.description);
  return text && !PLACEHOLDER_DESCRIPTIONS.has(text.toLowerCase()) ? text : '';
};

export const getProductSeo = (product) => {
  const name = cleanText(product?.name);
  const title = cleanText(product?.seoTitle) || `${name} NZ | Buy Online at Best Lolly Shop`;
  const custom = cleanText(product?.seoDescription);
  const own = ownDescription(product);
  const description = custom || truncateText(
    `Buy ${name} online in New Zealand at Best Lolly Shop. ${own || 'Fast courier delivery NZ-wide.'}`
  );
  return { title, description };
};

// The price a shopper sees when the product page first opens: the first size option when the
// product has its own size prices, otherwise the base price.
export const getProductDefaultPrice = (product) => {
  const weightPrices = product?.weightPrices;
  if (weightPrices && typeof weightPrices === 'object') {
    const first = Object.values(weightPrices)[0];
    if (first !== undefined && Number(first) > 0) return Number(first);
  }
  const base = Number(product?.price);
  return base > 0 ? base : 0;
};

const isIsoDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value);

// Structured data for a product page. Ratings are included only when real customer reviews
// exist: Google treats invented ratings as spam and can remove the whole site's rich results.
export const buildProductSchemas = (product) => {
  const url = absoluteUrl(getProductSlugUrl(product));
  const images = [...new Set([product.image, ...(Array.isArray(product.images) ? product.images : [])])]
    .filter((img) => typeof img === 'string' && /^https?:\/\//i.test(img));
  const price = getProductDefaultPrice(product);

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: cleanText(product.name),
    description: ownDescription(product) || getProductSeo(product).description,
    sku: cleanText(product.sku) || String(product.id),
    url
  };
  if (images.length > 0) productSchema.image = images;
  if (price > 0) {
    productSchema.offers = {
      '@type': 'Offer',
      url,
      priceCurrency: 'NZD',
      price: price.toFixed(2),
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      seller: { '@id': `${SITE_ORIGIN}/#organization` }
    };
  }

  const reviews = (Array.isArray(product.reviews) ? product.reviews : [])
    .filter((r) => r && Number(r.rating) >= 1 && Number(r.rating) <= 5);
  if (reviews.length > 0) {
    const total = reviews.reduce((sum, r) => sum + Number(r.rating), 0);
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: (total / reviews.length).toFixed(1),
      reviewCount: reviews.length
    };
    productSchema.review = reviews.slice(0, 10).map((r) => {
      const review = {
        '@type': 'Review',
        author: { '@type': 'Person', name: cleanText(r.name) || 'Anonymous' },
        reviewRating: { '@type': 'Rating', ratingValue: Number(r.rating) }
      };
      if (cleanText(r.comment)) review.reviewBody = cleanText(r.comment);
      if (isIsoDate(r.date)) review.datePublished = r.date.slice(0, 10);
      return review;
    });
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_ORIGIN}/shop` },
      { '@type': 'ListItem', position: 3, name: cleanText(product.name), item: url }
    ]
  };

  return [productSchema, breadcrumbSchema];
};
