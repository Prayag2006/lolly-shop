import React from 'react';
import { buildFallingItems } from './fallingItems';
import './easter.css';

// Easter extras: falling flower petals ("sky") and grass with painted eggs and a hopping
// bunny ("ground").

const PETAL_COLOURS = 5; // matches .easter-petal-0 … .easter-petal-4 in easter.css

const PETALS = buildFallingItems({
  count: 44,
  seed: 20260405,
  pickSize: (rand) => 8 + rand() * 9,
  fall: [10, 20],
  sway: [2.6, 5.4],
  opacity: [0.6, 0.95]
});

export const EasterSky = () => (
  <div className="festival-sky" aria-hidden="true">
    {PETALS.map(petal => (
      <span key={petal.id} className="festival-fall" style={petal.fallStyle}>
        <span
          className={`festival-sway easter-petal easter-petal-${petal.index % PETAL_COLOURS}`}
          style={petal.swayStyle}
        />
      </span>
    ))}
  </div>
);

const EGG_SHAPE = 'M20 2 C30 2 38 20 38 32 C38 44 30 50 20 50 C10 50 2 44 2 32 C2 20 10 2 20 2 Z';

const EGG_STYLES = [
  { shell: '#f9a8d4', mark: '#ffffff', pattern: 'zigzag' },
  { shell: '#93c5fd', mark: '#fde68a', pattern: 'stripes' },
  { shell: '#fde68a', mark: '#f472b6', pattern: 'dots' },
  { shell: '#a7f3d0', mark: '#34d399', pattern: 'zigzag' },
  { shell: '#c4b5fd', mark: '#ffffff', pattern: 'stripes' }
];

// Where each egg sits along the bottom edge (% from the left) and how much it leans.
const EGGS = [
  { left: 6, tilt: -12 },
  { left: 17, tilt: 8 },
  { left: 29, tilt: -6 },
  { left: 41, tilt: 14 },
  { left: 53, tilt: -9 },
  { left: 66, tilt: 6 },
  { left: 78, tilt: -14 },
  { left: 90, tilt: 10 }
];

const EggPattern = ({ pattern, colour }) => {
  if (pattern === 'zigzag') {
    return (
      <path
        d="M5 27 L11 21 L17 27 L23 21 L29 27 L35 21"
        fill="none"
        stroke={colour}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (pattern === 'stripes') {
    return (
      <g fill="none" stroke={colour} strokeWidth="3.5" strokeLinecap="round">
        <path d="M5.5 21 Q20 16 34.5 21" />
        <path d="M3.5 35 Q20 40 36.5 35" />
      </g>
    );
  }
  return (
    <g fill={colour}>
      <circle cx="13" cy="16" r="2.4" />
      <circle cx="27" cy="16" r="2.4" />
      <circle cx="20" cy="27" r="2.4" />
      <circle cx="10" cy="35" r="2.4" />
      <circle cx="30" cy="35" r="2.4" />
      <circle cx="20" cy="43" r="2.4" />
    </g>
  );
};

const Egg = ({ left, tilt, look }) => (
  <span className="easter-egg" style={{ left: `${left}%`, transform: `rotate(${tilt}deg)` }}>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 52" focusable="false">
      <path d={EGG_SHAPE} fill={look.shell} stroke="rgba(0, 0, 0, 0.14)" strokeWidth="1" />
      <EggPattern pattern={look.pattern} colour={look.mark} />
    </svg>
  </span>
);

export const EasterGround = () => (
  <div className="festival-ground easter-ground" aria-hidden="true">
    {EGGS.map((egg, index) => (
      <Egg key={index} left={egg.left} tilt={egg.tilt} look={EGG_STYLES[index % EGG_STYLES.length]} />
    ))}

    <div className="easter-bunny festival-mover">
      <div className="easter-bunny-body">
        <div className="easter-bunny-hop">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 90" width="92" height="75" focusable="false">
            <g fill="#ffffff" stroke="#cdb9c1" strokeWidth="1.5">
              {/* tail, far ear, body, back leg, head, near ear, front leg */}
              <circle cx="16" cy="54" r="8" />
              <ellipse cx="77" cy="15" rx="5" ry="15" transform="rotate(-14 77 28)" />
              <ellipse cx="48" cy="58" rx="30" ry="21" />
              <ellipse cx="34" cy="77" rx="17" ry="8" />
              <circle cx="81" cy="41" r="16" />
              <ellipse cx="88" cy="16" rx="5" ry="15" transform="rotate(12 88 29)" />
              <ellipse cx="71" cy="78" rx="6.5" ry="9" />
            </g>
            <ellipse cx="88" cy="17" rx="2.4" ry="10" fill="#f9b4c8" transform="rotate(12 88 29)" />
            <circle cx="87" cy="38" r="2.5" fill="#3b2f3a" />
            <circle cx="87.8" cy="37.2" r="0.8" fill="#ffffff" />
            <circle cx="96.5" cy="44" r="2" fill="#f48fb1" />
            <circle cx="84" cy="47" r="3.6" fill="#f9b4c8" opacity=".55" />
          </svg>
        </div>
      </div>
    </div>

    <div className="easter-grass" />
  </div>
);
