import React, { useState } from 'react';
import { ExternalLink, Eye } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  FESTIVALS,
  normalizeFestivalThemes,
  findUsableOffer,
  describeOffer
} from '../components/festivals/festivals';
import { FestivalPopupPreview } from '../components/festivals/FestivalPopup';
import './AdminFestivalThemes.css';

// Admin → Festival Themes.
//
// One card per festival (Christmas, Diwali, Easter). Each has:
//   • a master switch — only one festival can be on, so switching one on switches the others off
//   • two switches for its animated extras
//   • its own offer pop-up: on/off, text, an optional coupon and the button
//
// Switches save the moment they are flipped. The pop-up text is typed first and saved with its
// own button. Everything goes through one small endpoint that only writes the festival
// settings, so nothing here can disturb the other settings forms in the admin panel.
// What a festival actually does on the storefront lives in components/festivals/.

const Switch = ({ checked, disabled, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    className={`festival-admin-switch${checked ? ' is-on' : ''}`}
    onClick={() => onChange(!checked)}
  >
    <span className="festival-admin-switch-knob" />
  </button>
);

export const AdminFestivalThemes = () => {
  const { settings, offers, updateFestivalThemes, logout } = useStore();
  const [saving, setSaving] = useState(false);
  // Result of the last save, shown inside the card it belongs to.
  const [notice, setNotice] = useState(null); // { festivalId, type: 'success' | 'error', text, needsLogin? }
  // Pop-up text that has been typed but not saved yet, per festival id.
  const [drafts, setDrafts] = useState({});
  const [previewId, setPreviewId] = useState('');

  // What is saved right now, always in its complete shape.
  const themes = normalizeFestivalThemes(settings?.festivalThemes);
  const activeFestival = FESTIVALS.find(festival => festival.id === themes.active) || null;

  // Coupons checkout will really accept: offers that are not switched off.
  const usableOffers = (offers || []).filter(offer => offer && offer.active !== false && offer.code);

  const save = async (festivalId, nextThemes, successText) => {
    if (saving) return false;
    setSaving(true);
    setNotice(null);
    try {
      await updateFestivalThemes(nextThemes);
      setNotice({ festivalId, type: 'success', text: successText });
      return true;
    } catch (err) {
      if (err?.code === 'NOT_SIGNED_IN') {
        // Expired login, or an offline/demo login: the fix is always to sign in again.
        setNotice({
          festivalId,
          type: 'error',
          needsLogin: true,
          text: 'Could not save — nothing was changed. Your admin login in this browser has expired or is not a full login. Log in again, then try once more.'
        });
      } else {
        setNotice({
          festivalId,
          type: 'error',
          text: `Could not save — nothing was changed. ${err?.message || 'Please try again.'}`
        });
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const withFestival = (festivalId, changes) => ({
    ...themes,
    [festivalId]: { ...themes[festivalId], ...changes }
  });

  const switchFestival = (festival, on) =>
    save(
      festival.id,
      { ...themes, active: on ? festival.id : '' },
      on
        ? `${festival.name} theme is ON. Shoppers will see it within about a minute.`
        : `${festival.name} theme is OFF. The website goes back to its normal look within about a minute.`
    );

  const switchExtra = (festival, key, on) =>
    save(festival.id, withFestival(festival.id, { [key]: on }), 'Saved.');

  const switchPopup = (festival, on) =>
    save(
      festival.id,
      withFestival(festival.id, { popup: { ...themes[festival.id].popup, enabled: on } }),
      on ? 'Pop-up switched on.' : 'Pop-up switched off.'
    );

  // The pop-up fields as they should appear in the form: unsaved typing if there is any,
  // otherwise what is saved.
  const popupFields = (festivalId) => drafts[festivalId] || themes[festivalId].popup;

  const editPopup = (festivalId, field, value) =>
    setDrafts(prev => ({ ...prev, [festivalId]: { ...popupFields(festivalId), [field]: value } }));

  // What the preview shows: the form as typed, with any box left empty filled in the same way
  // the server fills it when saving (the festival's standard wording).
  const previewFields = (festivalId) => {
    const fields = popupFields(festivalId);
    const defaults = FESTIVALS.find(festival => festival.id === festivalId).popupDefaults;
    return {
      ...fields,
      title: fields.title.trim() || defaults.title,
      description: fields.description.trim() || defaults.description,
      buttonText: fields.buttonText.trim() || defaults.buttonText
    };
  };

  const savePopup = async (festival) => {
    const fields = popupFields(festival.id);
    const saved = await save(
      festival.id,
      // The on/off switch saves on its own, so keep whatever it is set to right now.
      withFestival(festival.id, { popup: { ...fields, enabled: themes[festival.id].popup.enabled } }),
      'Pop-up saved.'
    );
    if (saved) {
      setDrafts(prev => {
        const next = { ...prev };
        delete next[festival.id];
        return next;
      });
    }
  };

  return (
    <div className="admin-tab-content">
      <h2>Festival Themes</h2>
      <p className="tab-subtitle">Dress the website up for a festival, with its own offer pop-up, using one switch</p>

      <div className="glass-card festival-admin-intro">
        <div>
          <strong>
            {activeFestival
              ? `${activeFestival.emoji} ${activeFestival.name} theme is on right now.`
              : 'No festival is on — the website has its normal look.'}
          </strong>
          <ul className="festival-admin-notes">
            <li>Only one festival can be on at a time. Switching one on switches the others off.</li>
            <li>A festival adds decorations only. Your shop colours stay as they are.</li>
            <li>Switches save straight away. Shoppers see the change the next time they open or refresh a page — allow up to a minute.</li>
            <li>This admin panel always keeps its normal look, and the bottom-of-screen animation is hidden on the checkout page.</li>
          </ul>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-secondary festival-admin-view">
          View website <ExternalLink size={15} />
        </a>
      </div>

      {FESTIVALS.map(festival => {
        const config = themes[festival.id];
        const isOn = themes.active === festival.id;
        const fields = popupFields(festival.id);
        const hasUnsavedPopup = !!drafts[festival.id];
        const chosenOffer = findUsableOffer(offers, fields.couponCode);
        const couponMissing = !!fields.couponCode && !chosenOffer;

        return (
          <div key={festival.id} className="glass-card animate-fade-in festival-admin-card">
            {/* Master switch */}
            <div className={`festival-admin-master${isOn ? ' is-on' : ''}`}>
              <div className="festival-admin-master-icon" aria-hidden="true">{festival.emoji}</div>
              <div className="festival-admin-master-text">
                <h3>
                  {festival.name} theme is <span className="festival-admin-state">{isOn ? 'ON' : 'OFF'}</span>
                </h3>
                <p>{festival.summary}</p>
              </div>
              <Switch
                checked={isOn}
                disabled={saving}
                onChange={(value) => switchFestival(festival, value)}
                label={`${festival.name} theme`}
              />
            </div>

            {/* Animated extras */}
            <div className="festival-admin-options">
              <h4>Animated extras</h4>
              <p className="festival-admin-hint">These only show while the {festival.name} theme is on.</p>

              <div className="festival-admin-option">
                <div>
                  <strong>{festival.sky.label}</strong>
                  <span>{festival.sky.hint}</span>
                </div>
                <Switch
                  checked={config.sky}
                  disabled={saving}
                  onChange={(value) => switchExtra(festival, 'sky', value)}
                  label={`${festival.name}: ${festival.sky.label}`}
                />
              </div>

              <div className="festival-admin-option">
                <div>
                  <strong>{festival.ground.label}</strong>
                  <span>{festival.ground.hint}</span>
                </div>
                <Switch
                  checked={config.ground}
                  disabled={saving}
                  onChange={(value) => switchExtra(festival, 'ground', value)}
                  label={`${festival.name}: ${festival.ground.label}`}
                />
              </div>
            </div>

            {/* Offer pop-up */}
            <div className="festival-admin-options">
              <h4>{festival.name} offer pop-up</h4>
              <p className="festival-admin-hint">
                Shown to each shopper once a day while the {festival.name} theme is on. While it is on, your normal
                promotion pop-ups are paused so shoppers never get two in a row.
              </p>

              <div className="festival-admin-option">
                <div>
                  <strong>Show the {festival.name} pop-up</strong>
                  <span>Switch off to keep the decorations but show no pop-up (your normal pop-ups then run as usual).</span>
                </div>
                <Switch
                  checked={config.popup.enabled}
                  disabled={saving}
                  onChange={(value) => switchPopup(festival, value)}
                  label={`${festival.name}: show the offer pop-up`}
                />
              </div>

              <div className="festival-admin-form">
                <label className="festival-admin-field">
                  <span>Heading</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={fields.title}
                    onChange={(e) => editPopup(festival.id, 'title', e.target.value)}
                  />
                </label>

                <label className="festival-admin-field">
                  <span>Message</span>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={fields.description}
                    onChange={(e) => editPopup(festival.id, 'description', e.target.value)}
                  />
                </label>

                <label className="festival-admin-field">
                  <span>Coupon to show</span>
                  <select
                    value={fields.couponCode}
                    onChange={(e) => editPopup(festival.id, 'couponCode', e.target.value)}
                  >
                    <option value="">No coupon — greeting only</option>
                    {usableOffers.map(offer => (
                      <option key={offer.id || offer.code} value={String(offer.code).toUpperCase()}>
                        {String(offer.code).toUpperCase()} — {describeOffer(offer) || offer.title}
                      </option>
                    ))}
                    {couponMissing && (
                      <option value={fields.couponCode}>{fields.couponCode} — not available any more</option>
                    )}
                  </select>
                  <small>
                    {usableOffers.length === 0
                      ? 'You have no active coupons yet. Create one in “Offers & Coupons”, then choose it here.'
                      : 'Only coupons from “Offers & Coupons” are listed, so the code in the pop-up always works at checkout.'}
                  </small>
                  {couponMissing && (
                    <small className="festival-admin-warning">
                      The coupon {fields.couponCode} was deleted or switched off, so the pop-up is showing without a
                      coupon. Choose another one or “No coupon”.
                    </small>
                  )}
                </label>

                <div className="festival-admin-field-row">
                  <label className="festival-admin-field">
                    <span>Button text</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={fields.buttonText}
                      onChange={(e) => editPopup(festival.id, 'buttonText', e.target.value)}
                    />
                  </label>
                  <label className="festival-admin-field">
                    <span>Button opens</span>
                    <input
                      type="text"
                      maxLength={300}
                      value={fields.buttonLink}
                      onChange={(e) => editPopup(festival.id, 'buttonLink', e.target.value)}
                    />
                    <small>A page on your site, for example /shop</small>
                  </label>
                </div>

                <div className="festival-admin-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={saving || !hasUnsavedPopup}
                    onClick={() => savePopup(festival)}
                  >
                    {hasUnsavedPopup ? 'Save pop-up' : 'Pop-up saved'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setPreviewId(festival.id)}>
                    <Eye size={15} /> Preview pop-up
                  </button>
                  {hasUnsavedPopup && <span className="festival-admin-unsaved">You have unsaved changes</span>}
                </div>
              </div>
            </div>

            {notice && notice.festivalId === festival.id && (
              <div className={`festival-admin-notice is-${notice.type}`} role="status">
                <span>{notice.text}</span>
                {/* Logging out sends the admin page straight to the login screen, and back here after */}
                {notice.needsLogin && (
                  <button type="button" className="festival-admin-relogin" onClick={logout}>
                    Log in again
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {previewId && (
        <FestivalPopupPreview
          festivalId={previewId}
          popup={previewFields(previewId)}
          onClose={() => setPreviewId('')}
        />
      )}
    </div>
  );
};

export default AdminFestivalThemes;
