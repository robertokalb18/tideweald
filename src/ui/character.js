// Recovered from the Tideweald v16.11 build. Module: ui/character
import * as jsxRuntime from 'react/jsx-runtime';
import { atlasUrl } from '../render/tile-cache.js';

// v20: the cast has its own sheet of twelve medallions, 3 x 4 (art-source/v20/faces.js), in the order of FACE.
export const FACE = { thora: 0, ivar: 1, astrid: 2, hallvard: 3, hild: 4, una: 5, unaGrown: 6, colman: 7, runa: 8, unaGrave: 9, hallvardBare: 10, thoraOld: 11 };
function Character({ person: e = 0, className: t = '' }) {
  let a = { x: (e % 3) * 384, y: Math.floor(e / 3) * 384, w: 384, h: 384, iw: 1152, ih: 1536 };
  return (0, jsxRuntime.jsx)('span', {
    'aria-hidden': 'true',
    className: `character-portrait ${t}`,
    children: (0, jsxRuntime.jsx)('span', {
      style: {
        backgroundImage: `url('${atlasUrl('faces')}')`,
        backgroundSize: `${(a.iw / a.w) * 100}% ${(a.ih / a.h) * 100}%`,
        backgroundPosition: `${(a.x / (a.iw - a.w)) * 100}% ${(a.y / (a.ih - a.h)) * 100}%`,
      },
    }),
  });
}
var dT =
  '<defs><radialGradient id="tw-disc" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#fbf3dc"/><stop offset="1" stop-color="#e2d0a4"/></radialGradient><clipPath id="tw-clip"><circle cx="50" cy="51" r="34"/></clipPath></defs><circle cx="50" cy="51" r="37.5" fill="none" stroke="#c8962e" stroke-width="3"/><circle cx="50" cy="51" r="34" fill="url(#tw-disc)"/><g clip-path="url(#tw-clip)"><path d="M10 64q20-5 40-2t40 1V95H10Z" fill="#8aa05a"/><rect x="10" y="66.5" width="80" height="30" fill="#3f7ea3"/><path d="M24 73q4.5-3 9 0t9 0 9 0 9 0 9 0 9 0M29 80q4.25-2.6 8.5 0t8.5 0 8.5 0 8.5 0 8.5 0" fill="none" stroke="#e9f1ee" stroke-width="2" stroke-linecap="round" opacity=".9"/></g><circle cx="50" cy="51" r="34" fill="none" stroke="#2b2118" stroke-width="2"/><circle cx="50" cy="51" r="30" fill="none" stroke="#2b2118" stroke-width=".8" stroke-dasharray="1.2 3.4" opacity=".7"/><path d="M50 10.5 54.6 21H45.4Z" fill="#b8452f" stroke="#2b2118" stroke-width="1.2" stroke-linejoin="round"/><path d="M50 24 60 37.5H55.5L64 49H57.5L67 61H33L42.5 49H36L44.5 37.5H40Z" fill="#2f6b55" stroke="#1d3a2e" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 24 60 37.5H55.5L64 49H57.5L67 61H50Z" fill="#24513f"/><rect x="47.4" y="61" width="5.2" height="5.5" fill="#6b4a2b" stroke="#2b2118" stroke-width="1"/>';
function Emblem({ size: e = 64, plate: t = !1, className: a }) {
  return (0, jsxRuntime.jsx)('svg', {
    className: a,
    width: e,
    height: e,
    viewBox: '0 0 100 100',
    'aria-hidden': 'true',
    dangerouslySetInnerHTML: {
      __html:
        (t
          ? '<defs><linearGradient id="tw-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23605a"/><stop offset="1" stop-color="#153a38"/></linearGradient></defs><rect width="100" height="100" rx="23" fill="url(#tw-plate)"/>'
          : '') + dT,
    },
  });
}

export { Character, Emblem };
