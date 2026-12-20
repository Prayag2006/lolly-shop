import React from 'react';
import './diwali.css';

// Diwali extras: firework bursts and sparkles ("sky") and a row of diyas ("ground").

// Fixed positions, colours and timings — hand-placed towards the edges so the bursts frame
// the page instead of going off on top of the text in the middle.
const BURSTS = [
  { left: '8%', top: '22%', color: '#f59e0b', delay: 0, duration: 8 },
  { left: '88%', top: '18%', color: '#db2777', delay: 2.4, duration: 9 },
  { left: '72%', top: '46%', color: '#7c3aed', delay: 5.1, duration: 10 },
  { left: '24%', top: '54%', color: '#0ea5e9', delay: 3.6, duration: 11 },
  { left: '50%', top: '13%', color: '#ef4444', delay: 6.3, duration: 9.5 },
  { left: '94%', top: '64%', color: '#16a34a', delay: 1.2, duration: 10.5 },
  { left: '4%', top: '70%', color: '#f97316', delay: 7.4, duration: 8.5 }
];

const SPARKLES = [
  { left: '3%', top: '34%', size: 16, delay: 0.2, duration: 3.6 },
  { left: '12%', top: '58%', size: 12, delay: 1.9, duration: 4.4 },
  { left: '19%', top: '18%', size: 14, delay: 0.9, duration: 3.2 },
  { left: '31%', top: '76%', size: 11, delay: 2.6, duration: 4.8 },
  { left: '38%', top: '30%', size: 10, delay: 1.3, duration: 3.9 },
  { left: '46%', top: '62%', size: 15, delay: 3.1, duration: 4.2 },
  { left: '57%', top: '24%', size: 12, delay: 0.5, duration: 3.4 },
  { left: '63%', top: '72%', size: 13, delay: 2.2, duration: 4.6 },
  { left: '70%', top: '14%', size: 16, delay: 1.6, duration: 3.8 },
  { left: '79%', top: '56%', size: 11, delay: 2.9, duration: 4.1 },
  { left: '86%', top: '34%', size: 14, delay: 0.7, duration: 3.3 },
  { left: '92%', top: '80%', size: 12, delay: 3.4, duration: 4.9 },
  { left: '97%', top: '44%', size: 10, delay: 1.1, duration: 3.7 },
  { left: '26%', top: '40%', size: 9, delay: 3.8, duration: 4.3 }
];

export const DiwaliSky = () => (
  <div className="festival-sky" aria-hidden="true">
    {BURSTS.map((burst, index) => (
      <span
        key={`burst-${index}`}
        className="diwali-burst"
        style={{
          left: burst.left,
          top: burst.top,
          color: burst.color,
          animationDelay: `${burst.delay}s`,
          animationDuration: `${burst.duration}s`
        }}
      />
    ))}
    {SPARKLES.map((sparkle, index) => (
      <span
        key={`sparkle-${index}`}
        className="diwali-sparkle"
        style={{
          left: sparkle.left,
          top: sparkle.top,
          width: `${sparkle.size}px`,
          height: `${sparkle.size}px`,
          animationDelay: `${sparkle.delay}s`,
          animationDuration: `${sparkle.duration}s`
        }}
      />
    ))}
  </div>
);

const DIYA_COUNT = 16;

// One clay lamp. The flame (and its glow) is a separate group so it can be lit, put out and
// made to flicker without moving the bowl.
const Diya = ({ index }) => (
  <span className="diwali-diya" style={{ '--i': index }}>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 60" focusable="false">
      <defs>
        <radialGradient id={`diya-glow-${index}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd54a" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffd54a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`diya-flame-${index}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff7a00" />
          <stop offset=".6" stopColor="#ffc533" />
          <stop offset="1" stopColor="#fff3b0" />
        </linearGradient>
        <linearGradient id={`diya-clay-${index}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e07a2f" />
          <stop offset="1" stopColor="#a8481a" />
        </linearGradient>
      </defs>
      <g className="diwali-flame">
        <circle cx="32" cy="19" r="19" fill={`url(#diya-glow-${index})`} />
        <g className="diwali-flicker">
          <path d="M32 3 C38 12 40 19 36.5 25 C34.5 28.5 29.5 28.5 27.5 25 C24 19 26 12 32 3 Z" fill={`url(#diya-flame-${index})`} />
          <path d="M32 14 C34.5 18 35 21 33.5 23.5 C32.7 25 31.3 25 30.5 23.5 C29 21 29.5 18 32 14 Z" fill="#fff7cf" />
        </g>
      </g>
      <path d="M8 32 Q32 26 56 32 Q54 50 32 54 Q10 50 8 32 Z" fill={`url(#diya-clay-${index})`} />
      <ellipse cx="32" cy="32" rx="24" ry="5" fill="#f2a65a" />
      <ellipse cx="32" cy="32" rx="19" ry="3.2" fill="#7a3210" />
      <circle cx="20" cy="42" r="1.8" fill="#ffd54a" />
      <circle cx="32" cy="45" r="1.8" fill="#ffd54a" />
      <circle cx="44" cy="42" r="1.8" fill="#ffd54a" />
    </svg>
  </span>
);

export const DiwaliGround = () => (
  <div className="festival-ground diwali-ground" aria-hidden="true">
    {Array.from({ length: DIYA_COUNT }, (_, index) => (
      <Diya key={index} index={index} />
    ))}
  </div>
);
