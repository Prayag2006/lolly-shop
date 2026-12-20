// Festival themes — storefront side.
//
// One list drives everything: the theme that is drawn on the site (FestivalTheme.jsx), the
// festival pop-up (FestivalPopup.jsx) and the admin screen (pages/AdminFestivalThemes.jsx).
// The server keeps a matching list of ids and pop-up defaults in server/festivals.js — add a
// new festival in both places.

export const FESTIVALS = [
  {
    id: 'christmas',
    name: 'Christmas',
    emoji: '🎄',
    summary: 'A Santa hat on the logo, Christmas icons and snowy touches.',
    sky: { label: 'Falling snow', hint: 'Snowflakes drifting down over every page.' },
    ground: {
      label: 'Bulldozer clearing snow',
      hint: 'A snow bank along the bottom of the screen that a little bulldozer keeps pushing away.'
    },
    popupArt: ['🎄', '🎁', '⛄'],
    popupDefaults: {
      title: 'Merry Christmas!',
      description: 'Treat someone sweet this Christmas. Lollies, chocolates and gift ideas delivered across NZ.',
      buttonText: 'Shop Christmas Treats'
    }
  },
  {
    id: 'diwali',
    name: 'Diwali',
    emoji: '🪔',
    summary: 'A glowing diya on the logo, a marigold garland and festival-of-lights icons.',
    sky: { label: 'Fireworks and sparkles', hint: 'Soft firework bursts and twinkling sparkles behind the page.' },
    ground: {
      label: 'Row of diyas',
      hint: 'Oil lamps along the bottom of the screen that light up one after another.'
    },
    popupArt: ['🪔', '🎆', '🪔'],
    popupDefaults: {
      title: 'Happy Diwali!',
      description: 'Celebrate the festival of lights with something sweet. Lollies and chocolates delivered across NZ.',
      buttonText: 'Shop Diwali Treats'
    }
  },
  {
    id: 'easter',
    name: 'Easter',
    emoji: '🐣',
    summary: 'Bunny ears on the logo, a peeking bunny and Easter icons.',
    sky: { label: 'Falling petals', hint: 'Pastel flower petals drifting down over every page.' },
    ground: {
      label: 'Hopping bunny and eggs',
      hint: 'Grass and painted eggs along the bottom of the screen, with a bunny hopping across.'
    },
    popupArt: ['🐰', '🥚', '🐣'],
    popupDefaults: {
      title: 'Happy Easter!',
      description: 'Hop in for Easter treats. Chocolates, lollies and sweet gifts delivered across NZ.',
      buttonText: 'Shop Easter Treats'
    }
  }
];

export const FESTIVAL_POPUP_DEFAULT_LINK = '/shop';

export const getFestival = (id) => FESTIVALS.find(festival => festival.id === id) || null;

// Settings may be missing the whole block (older saved data) or parts of it. This always
// returns the full shape, with the same defaults the server uses: nothing active, both extras
// on, and each festival's greeting pop-up ready.
export const normalizeFestivalThemes = (raw) => {
  const source = raw && typeof raw === 'object' ? raw : {};
  const themes = { active: getFestival(source.active) ? source.active : '' };

  for (const festival of FESTIVALS) {
    const saved = source[festival.id] && typeof source[festival.id] === 'object' ? source[festival.id] : {};
    const popup = saved.popup && typeof saved.popup === 'object' ? saved.popup : {};
    themes[festival.id] = {
      sky: saved.sky !== false,
      ground: saved.ground !== false,
      popup: {
        enabled: popup.enabled !== false,
        title: popup.title || festival.popupDefaults.title,
        description: popup.description || festival.popupDefaults.description,
        couponCode: popup.couponCode || '',
        buttonText: popup.buttonText || festival.popupDefaults.buttonText,
        buttonLink: popup.buttonLink || FESTIVAL_POPUP_DEFAULT_LINK
      }
    };
  }

  return themes;
};

// A coupon is only ever shown to shoppers if checkout will really accept it. Checkout accepts
// the code of any offer that is not switched off (see resolveCouponDiscount in server.js), so
// this applies the same rule.
export const findUsableOffer = (offers, couponCode) => {
  const code = String(couponCode || '').trim().toUpperCase();
  if (!code) return null;
  return (offers || []).find(offer =>
    offer && offer.active !== false && String(offer.code || '').toUpperCase() === code
  ) || null;
};

// "15% off", "$5.00 off" — worked out from the offer itself so the pop-up can never promise
// something different from what checkout applies.
export const describeOffer = (offer) => {
  if (!offer) return '';
  const value = Number(offer.discountValue) || 0;
  if (value <= 0) return '';
  const saving = offer.discountType === 'flat' ? `$${value.toFixed(2)} off` : `${value}% off`;
  const minimum = Number(offer.minPurchase) || 0;
  return minimum > 0 ? `${saving} orders over $${minimum.toFixed(2)}` : saving;
};
