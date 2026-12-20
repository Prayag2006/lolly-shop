import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { FESTIVALS, normalizeFestivalThemes } from './festivals';
import { ChristmasSky, ChristmasGround } from './ChristmasEffects';
import { DiwaliSky, DiwaliGround } from './DiwaliEffects';
import { EasterSky, EasterGround } from './EasterEffects';
import { FestivalPopup } from './FestivalPopup';
import './shared.css';

// Festival look for the storefront (Christmas, Diwali, Easter).
//
// Everything is driven by one setting, `settings.festivalThemes`, which staff control from
// Admin → Festival Themes:
//   • active  – which festival is on ('' = none). Adds the `festival-<name>` class to <html>;
//               every decoration in that festival's stylesheet hangs off that class, so
//               switching it off restores the normal site with nothing left behind. A festival
//               only adds decorations — the shop's own colours are never changed.
//   • sky     – that festival's animation over the page (snow, fireworks, petals).
//   • ground  – that festival's animation along the bottom edge (bulldozer, diyas, bunny).
//   • popup   – that festival's offer pop-up (see FestivalPopup.jsx).
//
// The staff panel is left in the normal look so a festival never gets in the way of admin
// work, and the bottom-edge animation is skipped at checkout so nothing moves over the
// payment form.

const EFFECTS = {
  christmas: { Sky: ChristmasSky, Ground: ChristmasGround },
  diwali: { Sky: DiwaliSky, Ground: DiwaliGround },
  easter: { Sky: EasterSky, Ground: EasterGround }
};

const NO_THEME_PATHS = ['/admin'];
const NO_GROUND_PATHS = ['/checkout'];

const rootClass = (id) => `festival-${id}`;
const ALL_ROOT_CLASSES = FESTIVALS.map(festival => rootClass(festival.id));

const matchesPath = (pathname, prefixes) =>
  prefixes.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const FestivalTheme = () => {
  const { settings } = useStore();
  const { pathname } = useLocation();

  const themes = normalizeFestivalThemes(settings?.festivalThemes);
  const activeId = themes.active && !matchesPath(pathname, NO_THEME_PATHS) ? themes.active : '';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(...ALL_ROOT_CLASSES);
    if (activeId) root.classList.add(rootClass(activeId));
    return () => root.classList.remove(...ALL_ROOT_CLASSES);
  }, [activeId]);

  if (!activeId) return null;

  const config = themes[activeId];
  const { Sky, Ground } = EFFECTS[activeId];
  const showGround = config.ground && !matchesPath(pathname, NO_GROUND_PATHS);

  return (
    <>
      {config.sky && <Sky />}
      {showGround && <Ground />}
      {/* key: a fresh pop-up (and fresh "seen today?" check) whenever the festival changes */}
      <FestivalPopup key={activeId} festivalId={activeId} popup={config.popup} />
    </>
  );
};

export default FestivalTheme;
