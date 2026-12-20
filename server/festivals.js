// Festival themes — shared by the Settings schema (models/Settings.js) and the API (server.js).
//
// Staff switch a festival on from Admin → Festival Themes. Only one festival can be active at
// a time. Each festival has two animated extras ("sky" and "ground") and its own offer pop-up.
//
// The storefront keeps a matching list (names, labels, artwork) in
// src/components/festivals/festivals.js — add a new festival in both places.

export const FESTIVAL_IDS = ['christmas', 'diwali', 'easter'];

// Starting text for each festival's pop-up. Deliberately a greeting with no discount: a
// discount is the shop owner's decision, and a coupon only appears once they pick one.
export const FESTIVAL_POPUP_DEFAULTS = {
  christmas: {
    title: 'Merry Christmas!',
    description: 'Treat someone sweet this Christmas. Lollies, chocolates and gift ideas delivered across NZ.',
    buttonText: 'Shop Christmas Treats'
  },
  diwali: {
    title: 'Happy Diwali!',
    description: 'Celebrate the festival of lights with something sweet. Lollies and chocolates delivered across NZ.',
    buttonText: 'Shop Diwali Treats'
  },
  easter: {
    title: 'Happy Easter!',
    description: 'Hop in for Easter treats. Chocolates, lollies and sweet gifts delivered across NZ.',
    buttonText: 'Shop Easter Treats'
  }
};

export const FESTIVAL_POPUP_DEFAULT_LINK = '/shop';

const cleanText = (value, fallback, maxLength) => {
  const text = typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
  return text || fallback;
};

// Only a path on this site ("/shop") or a normal web address — never "javascript:" or any
// other scheme, since this ends up as a button link shown to every shopper.
const cleanLink = (value) => {
  const link = typeof value === 'string' ? value.trim().slice(0, 300) : '';
  const isSitePath = /^\/(?!\/)/.test(link);
  const isWebAddress = /^https?:\/\//i.test(link);
  return isSitePath || isWebAddress ? link : FESTIVAL_POPUP_DEFAULT_LINK;
};

const cleanCouponCode = (value) =>
  typeof value === 'string'
    ? value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30)
    : '';

// Turns whatever the browser sent into a complete, well-formed festivalThemes object.
// Anything missing or unexpected falls back to the safe default, so a bad request can never
// store junk or switch a theme on by accident.
export const sanitizeFestivalThemes = (input) => {
  const body = input && typeof input === 'object' ? input : {};
  const clean = { active: FESTIVAL_IDS.includes(body.active) ? body.active : '' };

  for (const id of FESTIVAL_IDS) {
    const theme = body[id] && typeof body[id] === 'object' ? body[id] : {};
    const popup = theme.popup && typeof theme.popup === 'object' ? theme.popup : {};
    const defaults = FESTIVAL_POPUP_DEFAULTS[id];

    clean[id] = {
      sky: theme.sky !== false,
      ground: theme.ground !== false,
      popup: {
        enabled: popup.enabled !== false,
        title: cleanText(popup.title, defaults.title, 80),
        description: cleanText(popup.description, defaults.description, 300),
        couponCode: cleanCouponCode(popup.couponCode),
        buttonText: cleanText(popup.buttonText, defaults.buttonText, 40),
        buttonLink: cleanLink(popup.buttonLink)
      }
    };
  }

  return clean;
};
