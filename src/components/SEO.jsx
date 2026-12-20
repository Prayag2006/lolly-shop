import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_ORIGIN, SITE_NAME, HOME_SEO, absoluteUrl, shareImageUrl } from '../data/seoDefaults';

const upsertTag = (selector, tagName, attributes) => {
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement(tagName);
    document.head.appendChild(tag);
  }
  Object.entries(attributes).forEach(([name, value]) => tag.setAttribute(name, value));
  return tag;
};

const removeTag = (selector) => {
  const tag = document.head.querySelector(selector);
  if (tag) tag.remove();
};

/**
 * Keeps the page's search-engine tags (title, description, canonical link, robots, social
 * preview tags and JSON-LD structured data) in step with the page being shown.
 *
 * The server writes the same tags into the first HTML response for every URL (server/seo.js);
 * this component takes over once the app has loaded and on every in-app navigation. It updates
 * the existing tags in place, so there is never more than one of each.
 *
 * Pass `noindex` for pages that must stay out of search results (missing pages, search
 * results, account pages).
 */
export const SEO = ({ title, description, keywords, canonicalUrl, ogType, ogImage, image, schema, noindex = false }) => {
  const location = useLocation();
  const schemaJson = schema ? JSON.stringify(schema) : '';
  const shareImage = ogImage || image;

  useEffect(() => {
    const pageTitle = title || HOME_SEO.title;
    const pageDescription = description || HOME_SEO.description;

    document.title = pageTitle;
    upsertTag('meta[name="description"]', 'meta', { name: 'description', content: pageDescription });

    if (keywords) {
      upsertTag('meta[name="keywords"]', 'meta', { name: 'keywords', content: keywords });
    } else {
      removeTag('meta[name="keywords"]');
    }

    upsertTag('meta[name="robots"]', 'meta', {
      name: 'robots',
      content: noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'
    });

    // Canonical: always on the main www address. Only "category" changes what the page shows
    // in a way worth indexing; tracking and sort parameters are dropped.
    let canonicalHref = canonicalUrl ? absoluteUrl(canonicalUrl) : '';
    if (!canonicalHref) {
      const path = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, '') : '/';
      const category = new URLSearchParams(location.search).get('category');
      canonicalHref = `${SITE_ORIGIN}${path}${category ? `?category=${encodeURIComponent(category)}` : ''}`;
    }
    if (noindex) {
      // A page we ask search engines to drop should not also name itself as the page to keep.
      removeTag('link[rel="canonical"]');
    } else {
      upsertTag('link[rel="canonical"]', 'link', { rel: 'canonical', href: canonicalHref });
    }

    const imageUrl = shareImageUrl(shareImage);
    const ogTags = {
      'og:site_name': SITE_NAME,
      'og:locale': 'en_NZ',
      'og:type': ogType || 'website',
      'og:title': pageTitle,
      'og:description': pageDescription,
      'og:url': canonicalHref,
      'og:image': imageUrl
    };
    Object.entries(ogTags).forEach(([property, content]) => {
      upsertTag(`meta[property="${property}"]`, 'meta', { property, content });
    });

    const twitterTags = {
      'twitter:card': 'summary_large_image',
      'twitter:title': pageTitle,
      'twitter:description': pageDescription,
      'twitter:image': imageUrl
    };
    Object.entries(twitterTags).forEach(([name, content]) => {
      upsertTag(`meta[name="${name}"]`, 'meta', { name, content });
    });

    // Page-specific structured data. The site-wide block (shop + website) is a separate script
    // written by the server / index.html and is left alone.
    const existing = document.getElementById('seo-schema-jsonld');
    if (existing) existing.remove();
    if (schemaJson) {
      const script = document.createElement('script');
      script.id = 'seo-schema-jsonld';
      script.type = 'application/ld+json';
      script.textContent = schemaJson;
      document.head.appendChild(script);
    }
  }, [title, description, keywords, canonicalUrl, ogType, shareImage, schemaJson, noindex, location.pathname, location.search]);

  return null;
};
