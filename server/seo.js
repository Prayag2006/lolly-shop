// Search-engine support for the single-page storefront.
//
// The storefront is one index.html plus JavaScript, so on its own every URL returns the same
// HTML: the home page's title and description, and a 200 status even for pages that do not
// exist. This module fixes that on the server:
//
//   * /sitemap.xml is built from the live catalogue, so new products appear without a deploy
//     and deleted ones drop out.
//   * Every page request gets index.html with that page's own <head> written in (title,
//     description, canonical link, social preview tags, structured data) and the right status:
//     404 for a product or page that does not exist, 301 for an outdated product address.
//
// The reverse proxy sends page requests here and keeps serving real files itself (see
// deploy/oracle/setup.sh). The text for each page comes from the same shared modules the
// storefront uses, so what a crawler reads first matches what the app shows once loaded.
import fs from 'fs';
import path from 'path';
import { getProductSlugUrl, getProductIdFromSlug } from '../src/utils/productUtils.js';
import {
  SITE_ORIGIN, SITE_NAME, HOME_SEO, STATIC_PAGE_SEO, PRIVATE_PAGE_TITLES, DEFAULT_OG_IMAGE,
  PRIVACY_PATH, TERMS_PATH, shareImageUrl, getProductSeo, buildProductSchemas
} from '../src/data/seoDefaults.js';
import { parentGroups, getCategorySeoInfo, getShopPath, categoryHasProducts } from '../src/data/categorySeo.js';

const FRESH_FOR_MS = 60 * 1000;        // how long a loaded snapshot is served before refreshing
const RETRY_AFTER_MS = 5 * 1000;       // refresh sooner while the database is unreachable
const FIRST_LOAD_WAIT_MS = 3000;       // the longest a request waits for the very first snapshot

const SEO_START = '<!--seo:start-->';
const SEO_END = '<!--seo:end-->';

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const escapeXml = (value) => escapeHtml(value).replace(/'/g, '&apos;');

// JSON inside a <script> tag: "<" must not be able to close the tag.
const jsonForScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const normalisePath = (value) => {
  const text = String(value || '').trim().split(/[?#]/)[0].toLowerCase();
  if (!text.startsWith('/')) return '';
  return text.length > 1 ? text.replace(/\/+$/, '') : '/';
};

const toIsoDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : '';
};

const productCategories = (product) => (
  typeof product.category === 'string'
    ? product.category.split(',').map((c) => c.trim()).filter(Boolean)
    : (Array.isArray(product.category) ? product.category : [product.category].filter(Boolean))
);

// Only a real profile link (not a bare "https://facebook.com" placeholder) is worth publishing.
const realSocialLink = (value) => {
  try {
    const url = new URL(String(value || '').trim());
    return /^https?:$/.test(url.protocol) && url.pathname.replace(/\/+$/, '').length > 0 ? url.toString() : '';
  } catch {
    return '';
  }
};

const toInternationalPhone = (value) => {
  const digits = String(value || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('64')) return `+${digits}`;
  if (digits.startsWith('0')) return `+64${digits.slice(1)}`;
  return '';
};

// "17 Braid Road, St Andrews, Hamilton 3200, New Zealand" -> a structured address.
const parseNzAddress = (value) => {
  const match = String(value || '').trim().match(/^(.+),\s*([A-Za-z .'-]+?)\s+(\d{4})(?:,\s*New Zealand)?$/i);
  if (!match) return null;
  return {
    '@type': 'PostalAddress',
    streetAddress: match[1].trim(),
    addressLocality: match[2].trim(),
    postalCode: match[3],
    addressCountry: 'NZ'
  };
};

// The shop and the website, described once for every page. Contact details come from the
// admin's Contact settings, so they stay in step with what the Contact page shows.
const buildSiteSchema = (settings) => {
  const contact = settings?.contactUs || {};
  const store = {
    '@type': 'OnlineStore',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/logo.png`,
    image: DEFAULT_OG_IMAGE,
    description: 'Online lolly shop in Hamilton, New Zealand. Kiwi lollies, sour lollies, chocolates and imported sweets delivered across NZ.',
    areaServed: { '@type': 'Country', name: 'New Zealand' }
  };
  if (contact.email) store.email = String(contact.email).trim();
  const phone = toInternationalPhone(contact.phone);
  if (phone) store.telephone = phone;
  const address = parseNzAddress(contact.address);
  if (address) store.address = address;
  const social = [contact.facebookLink, contact.instagramLink, contact.tiktokLink].map(realSocialLink).filter(Boolean);
  if (social.length > 0) store.sameAs = social;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      store,
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        url: `${SITE_ORIGIN}/`,
        name: SITE_NAME,
        alternateName: `${SITE_NAME} NZ`,
        inLanguage: 'en-NZ',
        publisher: { '@id': `${SITE_ORIGIN}/#organization` }
      }
    ]
  };
};

const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: url
  }))
});

// Every category that would show at least one product on the shop page. An empty category
// page has nothing for a searcher, so it is left out of the sitemap.
const listedCategories = (products) => {
  const names = new Set();
  products.forEach((product) => {
    productCategories(product).forEach((name) => names.add(name));
    if (product.mainCategory) names.add(String(product.mainCategory).trim());
  });
  Object.entries(parentGroups).forEach(([key, group]) => {
    if (key !== 'All') names.add(group.name);
  });
  names.delete('');
  names.delete('All');
  names.delete('Other');
  return [...names].filter((name) => categoryHasProducts(name, products)).sort((a, b) => a.localeCompare(b));
};

const findCustomPage = (customPages, slugs) => (customPages || []).find((page) =>
  page && page.enabled !== false && slugs.includes(String(page.slug || '').toLowerCase().trim())
);

const notFoundPage = () => ({
  status: 404,
  noindex: true,
  title: STATIC_PAGE_SEO.notFound.title,
  description: STATIC_PAGE_SEO.notFound.description
});

const policyPage = (data, key, canonicalPath, slugs) => {
  // Mirrors the storefront: an admin-written page with real content replaces the built-in text.
  const custom = findCustomPage(data.customPages, slugs);
  const useCustom = custom && String(custom.content || '').trim();
  return {
    status: 200,
    title: useCustom ? (custom.seoTitle || custom.title) : STATIC_PAGE_SEO[key].title,
    description: (useCustom && custom.seoDescription) || STATIC_PAGE_SEO[key].description,
    canonical: `${SITE_ORIGIN}${canonicalPath}`
  };
};

// Decides what one URL is: its tags, its status, or where it has moved to.
// `data` is null when nothing could be loaded; `data.authoritative` is false when the list
// came from the offline fallback rather than the database. In both cases a product or page we
// cannot find is NOT reported as missing: the server may simply not know about it right now.
const resolvePage = (pathname, query, data) => {
  const canTrustMissing = Boolean(data && data.authoritative);
  const settings = data?.settings || {};
  const products = data?.products || [];
  const segments = pathname.split('/').filter(Boolean);
  const first = (segments[0] || '').toLowerCase();

  if (segments.length === 0) {
    const override = settings.seoOverrides?.home || settings.seoOverrides?.['/'];
    return {
      status: 200,
      title: override?.title || HOME_SEO.title,
      description: override?.description || HOME_SEO.description,
      keywords: override?.keywords || HOME_SEO.keywords,
      image: override?.ogImage,
      canonical: `${SITE_ORIGIN}/`
    };
  }

  if (first === 'shop' && segments.length === 1) {
    const category = typeof query.category === 'string' && query.category.trim() ? query.category.trim() : 'All';
    const info = getCategorySeoInfo(category, settings.seoOverrides?.shop || settings.seoOverrides?.['/shop']);
    const canonical = `${SITE_ORIGIN}${getShopPath(category)}`;
    const trail = [['Home', `${SITE_ORIGIN}/`], ['Shop', `${SITE_ORIGIN}/shop`]];
    if (category !== 'All') trail.push([category, canonical]);
    // Search results are endless combinations of the same products: followed, not indexed.
    const isSearch = typeof query.search === 'string' && query.search.trim() !== '';
    // The category name comes from the URL and ends up in the page title. Only categories that
    // really hold products are indexable; otherwise anyone could mint "pages" on this site
    // with a title of their choosing just by linking to a made-up category.
    const isEmptyCategory = category !== 'All' && canTrustMissing && !categoryHasProducts(category, products);
    return {
      status: 200,
      title: info.title,
      description: info.description,
      canonical,
      noindex: isSearch || isEmptyCategory,
      schema: [breadcrumbs(trail)]
    };
  }

  if (first === 'product' && segments.length === 2) {
    const productId = getProductIdFromSlug(segments[1]);
    const product = products.find((p) => String(p.id) === String(productId));
    if (!product) {
      return canTrustMissing
        ? { ...notFoundPage(), title: 'Product Not Found - Best Lolly Shop NZ' }
        : { status: 200, title: HOME_SEO.title, description: HOME_SEO.description };
    }
    const canonicalPath = getProductSlugUrl(product);
    // An old or shortened address (a renamed product, or just the id) moves to the current one.
    if (pathname !== canonicalPath) return { redirect: canonicalPath };
    const seo = getProductSeo(product);
    return {
      status: 200,
      title: seo.title,
      description: seo.description,
      canonical: `${SITE_ORIGIN}${canonicalPath}`,
      ogType: 'product',
      image: product.image,
      schema: buildProductSchemas(product)
    };
  }

  if (segments.length === 1) {
    if (first === 'about') {
      return {
        status: 200,
        title: settings.aboutUs?.seoTitle || STATIC_PAGE_SEO.about.title,
        description: settings.aboutUs?.seoDescription || STATIC_PAGE_SEO.about.description,
        image: settings.aboutUs?.ogImage,
        canonical: `${SITE_ORIGIN}/about`
      };
    }
    if (first === 'contact') return { status: 200, ...STATIC_PAGE_SEO.contact, canonical: `${SITE_ORIGIN}/contact` };
    if (first === 'faq') {
      return {
        status: 200,
        ...STATIC_PAGE_SEO.faq,
        canonical: `${SITE_ORIGIN}/faq`,
        schema: [breadcrumbs([['Home', `${SITE_ORIGIN}/`], ['FAQ', `${SITE_ORIGIN}/faq`]])]
      };
    }
    if (first === 'privacy' || first === 'privacy-policy') {
      return policyPage(data || {}, 'privacy', PRIVACY_PATH, ['privacy', 'privacy-policy']);
    }
    if (first === 'terms' || first === 'terms-of-service') {
      return policyPage(data || {}, 'terms', TERMS_PATH, ['terms', 'terms-of-service']);
    }
  }

  // Account, checkout and admin screens: reachable, but never something to index.
  if (Object.hasOwn(PRIVATE_PAGE_TITLES, first) && (segments.length === 1 || first === 'track-order' || first === 'admin')) {
    return { status: 200, noindex: true, title: PRIVATE_PAGE_TITLES[first], description: HOME_SEO.description };
  }

  // Admin-written pages: /<slug>, and the older /page/<slug> and /pages/<slug> forms.
  const slug = (
    segments.length === 1 ? first
      : (segments.length === 2 && (first === 'page' || first === 'pages') ? segments[1].toLowerCase() : '')
  );
  if (slug) {
    if (slug === 'privacy' || slug === 'privacy-policy') {
      return policyPage(data || {}, 'privacy', PRIVACY_PATH, ['privacy', 'privacy-policy']);
    }
    if (slug === 'terms' || slug === 'terms-of-service') {
      return policyPage(data || {}, 'terms', TERMS_PATH, ['terms', 'terms-of-service']);
    }
    const page = findCustomPage(data?.customPages, [slug]);
    if (page) {
      return {
        status: 200,
        title: `${page.seoTitle || page.title} - Best Lolly Shop NZ`,
        description: page.seoDescription || `Read ${page.title} at Best Lolly Shop NZ.`,
        canonical: `${SITE_ORIGIN}/${slug}`
      };
    }
    return canTrustMissing ? notFoundPage() : { status: 200, title: HOME_SEO.title, description: HOME_SEO.description };
  }

  // No route in the storefront matches this address at all.
  return notFoundPage();
};

const buildHeadHtml = (page, siteSchema) => {
  const title = page.title || HOME_SEO.title;
  const description = page.description || HOME_SEO.description;
  const image = shareImageUrl(page.image);
  const canonical = page.noindex ? '' : (page.canonical || '');
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    page.keywords ? `<meta name="keywords" content="${escapeHtml(page.keywords)}" />` : '',
    `<meta name="robots" content="${page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}" />` : '',
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    '<meta property="og:locale" content="en_NZ" />',
    `<meta property="og:type" content="${escapeHtml(page.ogType || 'website')}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}" />` : '',
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    `<script type="application/ld+json" id="seo-schema-site">${jsonForScript(siteSchema)}</script>`,
    page.schema && page.schema.length > 0
      ? `<script type="application/ld+json" id="seo-schema-jsonld">${jsonForScript(page.schema)}</script>`
      : ''
  ];
  return tags.filter(Boolean).join('\n    ');
};

const buildSitemapXml = (data) => {
  const products = data.products || [];
  const newestProduct = products.reduce((latest, p) => {
    const day = toIsoDate(p.updatedAt || p.createdAt);
    return day > latest ? day : latest;
  }, '');

  const entries = [
    { loc: `${SITE_ORIGIN}/`, lastmod: newestProduct },
    { loc: `${SITE_ORIGIN}/shop`, lastmod: newestProduct },
    ...listedCategories(products).map((name) => ({ loc: `${SITE_ORIGIN}${getShopPath(name)}` })),
    ...products.map((product) => ({
      loc: `${SITE_ORIGIN}${getProductSlugUrl(product)}`,
      lastmod: toIsoDate(product.updatedAt || product.createdAt),
      image: typeof product.image === 'string' && /^https?:\/\//i.test(product.image) ? product.image : ''
    })),
    { loc: `${SITE_ORIGIN}/about` },
    { loc: `${SITE_ORIGIN}/contact` },
    { loc: `${SITE_ORIGIN}/faq` },
    { loc: `${SITE_ORIGIN}${PRIVACY_PATH}` },
    { loc: `${SITE_ORIGIN}${TERMS_PATH}` },
    ...(data.customPages || [])
      .filter((page) => page && page.enabled !== false && page.slug)
      .map((page) => String(page.slug).toLowerCase().trim())
      .filter((slug) => !['privacy', 'privacy-policy', 'terms', 'terms-of-service'].includes(slug))
      .map((slug) => ({ loc: `${SITE_ORIGIN}/${encodeURIComponent(slug)}` }))
  ];

  const body = entries.map((entry) => [
    '  <url>',
    `    <loc>${escapeXml(entry.loc)}</loc>`,
    entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>` : '',
    entry.image ? `    <image:image><image:loc>${escapeXml(entry.image)}</image:loc></image:image>` : '',
    '  </url>'
  ].filter(Boolean).join('\n')).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    body,
    '</urlset>',
    ''
  ].join('\n');
};

/**
 * @param {object} options
 * @param {() => Promise<{authoritative: boolean, products: object[], settings: object, customPages: object[], redirects: object[]}>} options.loadData
 *   Reads the catalogue. `authoritative` must be false when the result is an offline fallback.
 * @param {string} options.distDir  Folder holding the built storefront (dist/).
 */
export const createSeo = ({ loadData, distDir }) => {
  const indexFile = path.join(distDir, 'index.html');
  let snapshot = null;
  let loading = null;
  let template = null;
  let templateMtime = 0;

  const refresh = () => {
    if (!loading) {
      loading = Promise.resolve()
        .then(loadData)
        .then((data) => { snapshot = { ...data, loadedAt: Date.now() }; })
        .catch((error) => { console.warn('SEO data refresh failed:', error.message); })
        .finally(() => { loading = null; });
    }
    return loading;
  };

  // Returns the latest snapshot without making the visitor wait: a stale one is served while
  // a new one loads in the background. Only the very first request waits, and only briefly.
  const getData = async () => {
    if (!snapshot) {
      await Promise.race([refresh(), new Promise((resolve) => setTimeout(resolve, FIRST_LOAD_WAIT_MS))]);
    } else {
      const maxAge = snapshot.authoritative ? FRESH_FOR_MS : RETRY_AFTER_MS;
      if (Date.now() - snapshot.loadedAt > maxAge) refresh();
    }
    return snapshot;
  };

  const getTemplate = () => {
    try {
      const { mtimeMs } = fs.statSync(indexFile);
      if (!template || mtimeMs !== templateMtime) {
        template = fs.readFileSync(indexFile, 'utf8');
        templateMtime = mtimeMs;
      }
    } catch {
      // Mid-build or not built yet: keep serving the last copy we read, if any.
    }
    return template;
  };

  const findRedirect = (pathname, data) => {
    const from = normalisePath(pathname);
    const rule = (data?.redirects || []).find((r) => r && normalisePath(r.fromPath) === from);
    if (!rule) return null;
    const target = String(rule.toPath || '').trim();
    const isLocal = target.startsWith('/') && !target.startsWith('//');
    if (!isLocal && !/^https?:\/\//i.test(target)) return null;
    if (isLocal && normalisePath(target) === from) return null; // would loop
    return { target, status: Number(rule.statusCode) === 302 ? 302 : 301 };
  };

  const sitemapHandler = async (req, res) => {
    const data = await getData();
    if (!data || !data.authoritative) {
      // Better to ask the crawler to come back than to hand it a list of the wrong products.
      res.set('Retry-After', '120');
      return res.status(503).type('text/plain').send('Sitemap is temporarily unavailable.');
    }
    res.set('Cache-Control', 'public, max-age=300');
    return res.type('application/xml').send(buildSitemapXml(data));
  };

  const pageHandler = async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let pathname;
    try {
      pathname = decodeURIComponent(req.path);
    } catch {
      return res.status(400).type('text/plain').send('Bad request');
    }
    if (pathname === '/api' || pathname.startsWith('/api/')) return next();

    // A missing file (an image, or a script from an older build) is a plain 404, never the app.
    if (pathname.startsWith('/assets/') || /\.[a-z0-9]{1,8}$/i.test(pathname)) {
      return res.status(404).type('text/plain').send('Not found');
    }

    const html = getTemplate();
    if (!html) return next();

    try {
      const queryString = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';

      // One address per page: no trailing slash, no doubled slashes. Backslashes and doubled
      // slashes are collapsed first, so the redirect target always starts with a single "/"
      // and can never be read by a browser as a link to another website ("//example.com").
      const tidyPath = pathname.replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
      if (tidyPath !== pathname) return res.redirect(301, `${tidyPath}${queryString}`);

      const data = await getData();

      const rule = findRedirect(pathname, data);
      if (rule) return res.redirect(rule.status, rule.target);

      const page = resolvePage(pathname, req.query || {}, data);
      if (page.redirect) return res.redirect(301, `${page.redirect}${queryString}`);

      const start = html.indexOf(SEO_START);
      const end = html.indexOf(SEO_END);
      const body = start !== -1 && end > start
        ? `${html.slice(0, start)}${SEO_START}\n    ${buildHeadHtml(page, buildSiteSchema(data?.settings))}\n    ${html.slice(end)}`
        : html;

      // The same site answers on a staging hostname; only the main address belongs in search.
      const host = String(req.headers.host || '').toLowerCase().split(':')[0];
      const mainHost = new URL(SITE_ORIGIN).hostname;
      if (host && host !== mainHost && host !== 'localhost' && host !== '127.0.0.1') {
        res.set('X-Robots-Tag', 'noindex');
      }

      res.set('Cache-Control', 'no-cache');
      return res.status(page.status || 200).type('html').send(body);
    } catch (error) {
      // Never let a tagging problem take a page down: fall back to the plain app shell.
      console.error('SEO page render failed:', error);
      res.set('Cache-Control', 'no-cache');
      return res.status(200).type('html').send(html);
    }
  };

  return { sitemapHandler, pageHandler, refresh };
};
