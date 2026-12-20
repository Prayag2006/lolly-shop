import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Gift, Copy, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizeFestivalThemes } from './festivals/festivals';
import './PromoModal.css';

// "Shown recently" mark for each offer, keyed by its position in settings.popupOffers.
const lastShownKey = (index) => `lolly_popup_last_shown_${index}`;

// The offers that may be shown on this page right now, each with its position in
// settings.popupOffers: switched on, inside their start/end dates, meant for this page, and
// not already shown to this visitor within their "show again after" days.
const pickEligibleOffers = (popupOffers, pathname, now) =>
  (popupOffers || [])
    .map((offer, index) => ({ offer, index }))
    .filter(({ offer, index }) => {
      if (!offer || !offer.enabled) return false;

      // Check scheduling dates
      if (offer.startDate && now < new Date(offer.startDate)) return false;
      if (offer.endDate && now > new Date(offer.endDate)) return false;

      // Check page targeting
      if (offer.targetPages && offer.targetPages.length > 0) {
        const match = offer.targetPages.some(page => page === '*' || page.toLowerCase() === pathname.toLowerCase());
        if (!match) return false;
      }

      // Check frequency (don't show if shown recently based on frequencyDays setting)
      const frequencyDays = offer.frequencyDays || 1;
      let lastShown = null;
      try {
        lastShown = localStorage.getItem(lastShownKey(index));
      } catch {
        // Storage unavailable (private browsing etc.) — treat as never shown.
      }
      if (lastShown) {
        const diffDays = (now.getTime() - new Date(lastShown).getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays < frequencyDays) return false;
      }

      return true;
    });

export const PromoModal = () => {
  const { settings } = useStore();
  const { pathname } = useLocation();

  // The offer on screen right now ({ offer, index }) or null. It is kept here rather than
  // worked out again on every render: the "shown recently" mark is saved the moment an offer
  // opens, so re-checking the list afterwards would drop the open offer — that used to make
  // the pop-up vanish by itself at the next background refresh of the page.
  const [shown, setShown] = useState(null);
  const [copied, setCopied] = useState(false);

  const shownRef = useRef(null);       // same as `shown`, readable from timers
  const queueRef = useRef([]);         // offers still to show on this visit, after the current one
  const blockedRef = useRef(false);    // admin page, or a festival pop-up has taken over
  const timerRef = useRef(null);       // waiting to open the next offer
  const autoCloseTimerRef = useRef(null);

  // While a festival is switched on and its own pop-up is enabled, that pop-up takes over
  // (see festivals/FestivalPopup.jsx) and these normal promotion pop-ups are paused, so
  // shoppers never get two pop-ups in a row.
  const festivalThemes = normalizeFestivalThemes(settings?.festivalThemes);
  const festivalPopupOn = !!festivalThemes.active && festivalThemes[festivalThemes.active].popup.enabled;
  const onAdmin = pathname.startsWith('/admin');
  const popupOffers = settings?.popupOffers;

  // These helpers only touch refs and state setters, so the copies held by timers set up on an
  // earlier render still behave correctly.
  const openOffer = (entry) => {
    shownRef.current = entry;
    setShown(entry);
    try {
      // Save last shown timestamp
      localStorage.setItem(lastShownKey(entry.index), new Date().toISOString());
    } catch {
      // Storage unavailable — the offer may simply show again on the next visit.
    }

    // Handle auto close if configured
    if (entry.offer.autoCloseSeconds || entry.offer.autoClose) {
      const secs = entry.offer.autoCloseSeconds || 8;
      autoCloseTimerRef.current = setTimeout(closeOffer, secs * 1000);
    }
  };

  function closeOffer() {
    shownRef.current = null;
    setShown(null);
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);

    // Check if there is a next offer to show
    const [next, ...rest] = queueRef.current;
    queueRef.current = rest;
    if (next && !blockedRef.current) {
      timerRef.current = setTimeout(() => {
        if (!blockedRef.current && !shownRef.current) openOffer(next);
      }, next.offer.delay || 4000);
    }
  }

  useEffect(() => {
    blockedRef.current = onAdmin || festivalPopupOn;
    // The page first draws from the settings it remembered from the last visit, then swaps in
    // the fresh ones a moment later. If those fresh settings say a festival pop-up has taken
    // over while one of these is already open, step aside so shoppers don't get two at once.
    if (festivalPopupOn && shownRef.current) {
      queueRef.current = [];
      closeOffer();
    }
    // closeOffer only uses refs and setters, so it is deliberately left out of the list.
  }, [onAdmin, festivalPopupOn]);

  // Show the first offer after its configured delay. Runs again when the offers change or the
  // shopper moves to another page — but never while an offer is already on screen.
  useEffect(() => {
    if (onAdmin || festivalPopupOn || shownRef.current) return undefined;

    const [first, ...rest] = pickEligibleOffers(popupOffers, pathname, new Date());
    if (!first) return undefined;

    timerRef.current = setTimeout(() => {
      if (blockedRef.current || shownRef.current) return;
      queueRef.current = rest;
      openOffer(first);
    }, first.offer.delay || 3000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // openOffer only uses refs and setters, so it is deliberately left out of the list.
  }, [popupOffers, pathname, onAdmin, festivalPopupOn]);

  // Stop the auto-close timer if the pop-up component goes away.
  useEffect(() => () => {
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
  }, []);

  const handleClose = closeOffer;

  const handleCopyCode = () => {
    if (!shown?.offer?.code) return;
    navigator.clipboard.writeText(shown.offer.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!shown || onAdmin) return null;

  const { title, description, code, buttonText, buttonLink, image } = shown.offer;

  const handleCtaClick = () => {
    handleClose();
    if (buttonLink) {
      window.location.href = buttonLink;
    }
  };

  return (
    <AnimatePresence>
      <div className="promo-modal-backdrop">
        <motion.div 
          className="promo-modal-card glass-card"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <div className="promo-modal-glow pink"></div>
          <div className="promo-modal-glow purple"></div>

          <button 
            className="promo-close-btn" 
            onClick={handleClose}
            aria-label="Close promotion"
          >
            <X size={18} />
          </button>

          <div className="promo-modal-content">
            {image ? (
              <div className="promo-modal-image-container" style={{ width: '100%', maxHeight: '180px', overflow: 'hidden', borderRadius: '12px', marginBottom: '16px' }}>
                <img src={image} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ) : (
              <div className="promo-icon-badge">
                <Gift size={28} className="gift-icon" />
              </div>
            )}

            <h2 className="promo-title">{title}</h2>
            <p className="promo-description">{description}</p>

            {code && (
              <div className="promo-code-container">
                <span className="promo-code-label">PROMO CODE</span>
                <div className="promo-code-box">
                  <span className="promo-code-text">{code}</span>
                  <button 
                    className={`promo-copy-btn ${copied ? 'copied' : ''}`}
                    onClick={handleCopyCode}
                    title="Copy promo code"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}

            <button className="btn btn-primary promo-shop-btn" onClick={handleCtaClick}>
              {buttonText || 'Start Shopping Now'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
