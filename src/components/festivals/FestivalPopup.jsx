import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, Copy, Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getFestival, findUsableOffer, describeOffer, FESTIVAL_POPUP_DEFAULT_LINK } from './festivals';
import '../PromoModal.css';
import './festival-popup.css';

// The offer pop-up that belongs to the festival that is switched on.
//
// It reuses the look of the shop's normal promotion pop-up (PromoModal) and adds a festive
// banner. While a festival pop-up is on, the normal promotion pop-ups are paused (see
// PromoModal.jsx) so shoppers never get two pop-ups in a row.
//
// A coupon is only shown if it is the code of an offer checkout will really accept — the text
// "15% off" is read from that offer too, so the pop-up can't promise something else.

const SHOW_DELAY_MS = 2500;
const REPEAT_AFTER_MS = 24 * 60 * 60 * 1000; // show again after a day…
const NO_POPUP_PATHS = ['/admin', '/checkout', '/login', '/reset-password'];

const seenKey = (festivalId) => `lolly_festival_popup_seen_${festivalId}`;

// …or straight away if staff changed what the pop-up says.
const signatureOf = (popup) =>
  [popup.title, popup.description, popup.couponCode, popup.buttonText, popup.buttonLink].join('|');

const wasSeenRecently = (festivalId, signature) => {
  try {
    const saved = JSON.parse(localStorage.getItem(seenKey(festivalId)) || 'null');
    return !!saved && saved.signature === signature && Date.now() - saved.at < REPEAT_AFTER_MS;
  } catch {
    return false;
  }
};

const markSeen = (festivalId, signature) => {
  try {
    localStorage.setItem(seenKey(festivalId), JSON.stringify({ signature, at: Date.now() }));
  } catch {
    // Private browsing etc. — the pop-up may simply show again next visit.
  }
};

const matchesPath = (pathname, prefixes) =>
  prefixes.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));

// Only a path on this site or a normal web address is ever followed (the server applies the
// same rule when the link is saved).
const safeLink = (link) => {
  const value = String(link || '').trim();
  return /^\/(?!\/)/.test(value) || /^https?:\/\//i.test(value) ? value : FESTIVAL_POPUP_DEFAULT_LINK;
};

// The pop-up itself. Used by the live pop-up below and by the admin preview.
const FestivalPopupCard = ({ festival, popup, offer, onClose, onCta }) => {
  const [copied, setCopied] = useState(false);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const saving = describeOffer(offer);

  // Keep the latest onClose without re-running the set-up below every time the page behind
  // the pop-up re-renders (which would keep pulling keyboard focus back to the close button).
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Once, when the pop-up opens: focus the close button and let Escape close it.
  useEffect(() => {
    closeButtonRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available — the code is still visible to type in by hand.
    }
  };

  return (
    <div className="promo-modal-backdrop" onClick={onClose}>
      <div
        className={`promo-modal-card glass-card festival-popup-card festival-popup-${festival.id}`}
        role="dialog"
        aria-modal="true"
        aria-label={popup.title}
        onClick={(event) => event.stopPropagation()}
      >
        <button ref={closeButtonRef} className="promo-close-btn" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <div className="festival-popup-art" aria-hidden="true">
          {festival.popupArt.map((emoji, index) => (
            <span key={index}>{emoji}</span>
          ))}
        </div>

        <div className="promo-modal-content">
          <h2 className="promo-title">{popup.title}</h2>
          <p className="promo-description">{popup.description}</p>

          {offer && (
            <div className="promo-code-container">
              <span className="promo-code-label">
                {saving ? `${saving} with code` : 'Promo code'}
              </span>
              <div className="promo-code-box">
                <span className="promo-code-text">{offer.code}</span>
                <button
                  type="button"
                  className={`promo-copy-btn ${copied ? 'copied' : ''}`}
                  onClick={copyCode}
                  title="Copy promo code"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          <button type="button" className="btn btn-primary promo-shop-btn" onClick={onCta}>
            {popup.buttonText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Live pop-up on the storefront: waits a moment, shows once a day per visitor, and stays away
// from the staff panel, login and checkout.
export const FestivalPopup = ({ festivalId, popup }) => {
  const { offers } = useStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const festival = getFestival(festivalId);
  const signature = signatureOf(popup);
  const allowedHere = !matchesPath(pathname, NO_POPUP_PATHS);
  const enabled = !!festival && popup.enabled;

  useEffect(() => {
    if (!enabled || !allowedHere || wasSeenRecently(festivalId, signature)) return undefined;
    const timer = setTimeout(() => {
      setOpen(true);
      markSeen(festivalId, signature);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, allowedHere, festivalId, signature]);

  if (!open || !enabled || !allowedHere) return null;

  const close = () => setOpen(false);
  const followButton = () => {
    setOpen(false);
    const link = safeLink(popup.buttonLink);
    if (link.startsWith('/')) {
      navigate(link);
    } else {
      window.location.assign(link);
    }
  };

  return (
    <FestivalPopupCard
      festival={festival}
      popup={popup}
      offer={findUsableOffer(offers, popup.couponCode)}
      onClose={close}
      onCta={followButton}
    />
  );
};

// Admin "Preview pop-up": shows exactly what shoppers will see, straight away, without
// leaving the admin screen. The button just closes it.
export const FestivalPopupPreview = ({ festivalId, popup, onClose }) => {
  const { offers } = useStore();
  const festival = getFestival(festivalId);
  if (!festival) return null;

  return (
    <FestivalPopupCard
      festival={festival}
      popup={popup}
      offer={findUsableOffer(offers, popup.couponCode)}
      onClose={onClose}
      onCta={onClose}
    />
  );
};
