import React from 'react';
import { buildFallingItems } from './fallingItems';
import './christmas.css';

// Christmas extras: falling snow ("sky") and a bulldozer clearing a snow bank ("ground").

// Every fourth flake is a plain round dot, the rest are six-armed snowflakes.
const isDot = (index) => index % 4 === 3;

const FLAKES = buildFallingItems({
  count: 56,
  seed: 20251225,
  pickSize: (rand, index) => (isDot(index) ? 4 + rand() * 4 : 11 + rand() * 15)
});

export const ChristmasSky = () => (
  <div className="festival-sky" aria-hidden="true">
    {FLAKES.map(flake => (
      <span key={flake.id} className="festival-fall" style={flake.fallStyle}>
        <span
          className={`festival-sway ${isDot(flake.index) ? 'xmas-flake-dot' : 'xmas-flake'}`}
          style={flake.swayStyle}
        />
      </span>
    ))}
  </div>
);

export const ChristmasGround = () => (
  <div className="festival-ground xmas-ground" aria-hidden="true">
    <div className="xmas-drift" />
    <div className="xmas-dozer festival-mover">
      <div className="xmas-dozer-body">
        <i className="xmas-puff xmas-puff-1" />
        <i className="xmas-puff xmas-puff-2" />
        <i className="xmas-puff xmas-puff-3" />
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 84" width="210" height="84" focusable="false">
          {/* Cab, engine and a Santa hat on the roof — this group bobs gently while driving */}
          <g className="xmas-dozer-chassis">
            <rect x="96" y="12" width="6" height="18" rx="2" fill="#374151" />
            <rect x="34" y="10" width="40" height="32" rx="5" fill="#f5b301" stroke="#b07d00" strokeWidth="1.5" />
            <rect x="40" y="15" width="28" height="17" rx="3" fill="#cfeaff" stroke="#8a6200" strokeWidth="1.5" />
            <rect x="24" y="36" width="92" height="26" rx="5" fill="#f7c21a" stroke="#b07d00" strokeWidth="1.5" />
            <rect x="74" y="28" width="42" height="14" rx="4" fill="#f5b301" stroke="#b07d00" strokeWidth="1.5" />
            <rect x="30" y="47" width="80" height="5" rx="2.5" fill="#1f2937" opacity=".85" />
            <path d="M40 11 Q48 -8 66 2 L72 14 Q66 6 60 8 Q63 10 64 11 Z" fill="#d42426" />
            <rect x="35" y="7" width="32" height="7" rx="3.5" fill="#ffffff" stroke="#e3eaf2" strokeWidth=".8" />
            <circle cx="72" cy="15" r="3.8" fill="#ffffff" stroke="#e3eaf2" strokeWidth=".8" />
          </g>
          {/* Caterpillar track */}
          <rect x="16" y="58" width="108" height="25" rx="12.5" fill="#2b2f36" />
          <rect className="xmas-dozer-tread" x="20" y="62" width="100" height="17" rx="8.5" fill="none" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6 6" />
          <circle cx="31" cy="70.5" r="5.5" fill="#6b7280" />
          <circle cx="57" cy="70.5" r="5.5" fill="#6b7280" />
          <circle cx="83" cy="70.5" r="5.5" fill="#6b7280" />
          <circle cx="109" cy="70.5" r="5.5" fill="#6b7280" />
          {/* Push arm, blade, and the heap of snow being pushed */}
          <path d="M108 50 L148 62" stroke="#8a6200" strokeWidth="6" strokeLinecap="round" />
          <path d="M152 30 Q138 56 152 83 L158 83 Q146 56 158 30 Z" fill="#9aa3ae" stroke="#4b5563" strokeWidth="1.5" />
          <path d="M155 84 Q155 56 168 50 Q182 45 190 58 Q202 62 208 84 Z" fill="#ffffff" stroke="#c7ddf0" strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  </div>
);
