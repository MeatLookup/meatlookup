// One shared U.S. tile map, drawn at build time as inline SVG (no map service, no runtime fetch).
// Equal squares in the owner's EBTNearby layout (~/ebtnearby scripts/lib/pages.mjs TILE_MAP, the NPR-style grid),
// plus Puerto Rico, the Northern Mariana Islands and American Samoa, which have USDA plants here.
// Every tile with a page is a link to /state/<slug>/ with an accessible name; colour is never the only cue:
// callers also print what the colours mean as text (legend and lists). See CLAUDE.md "Home maps".
import { esc } from './util.mjs';
import { STATES, stateSlug } from './states.mjs';

// [code, row, col]
export const TILE_MAP = [
  ['AK', 0, 0], ['ME', 0, 11], ['VT', 1, 10], ['NH', 1, 11],
  ['WA', 2, 1], ['ID', 2, 2], ['MT', 2, 3], ['ND', 2, 4], ['MN', 2, 5], ['IL', 2, 6], ['WI', 2, 7], ['MI', 2, 8], ['NY', 2, 9], ['RI', 2, 10], ['MA', 2, 11],
  ['OR', 3, 1], ['NV', 3, 2], ['WY', 3, 3], ['SD', 3, 4], ['IA', 3, 5], ['IN', 3, 6], ['OH', 3, 7], ['PA', 3, 8], ['NJ', 3, 9], ['CT', 3, 10],
  ['CA', 4, 1], ['UT', 4, 2], ['CO', 4, 3], ['NE', 4, 4], ['MO', 4, 5], ['KY', 4, 6], ['WV', 4, 7], ['VA', 4, 8], ['MD', 4, 9], ['DE', 4, 10],
  ['AZ', 5, 2], ['NM', 5, 3], ['KS', 5, 4], ['AR', 5, 5], ['TN', 5, 6], ['NC', 5, 7], ['SC', 5, 8], ['DC', 5, 9],
  ['OK', 6, 4], ['LA', 6, 5], ['MS', 6, 6], ['AL', 6, 7], ['GA', 6, 8],
  ['HI', 7, 0], ['TX', 7, 4], ['FL', 7, 8], ['PR', 7, 10], ['VI', 7, 11],
  ['GU', 8, 0], ['MP', 8, 1], ['AS', 8, 2],
];
const S = 40, GAP = 4, PITCH = S + GAP;
const COLS = 12, ROWS = 9;

// Tile colours used when a caller gives none. Ink colours are measured 4.5:1 or better on their fill.
export const EMPTY_TILE = { fill: '#e9e9ee', ink: '#636366' }; // --side-bg + --text2 (4.95)

/**
 * usMap({ label, cls, tile(code) }) -> '<svg ...>'
 * tile(code) returns { fill, fill2?, ink, href?, name } or null (drawn empty, no link).
 * fill2 colours the lower-right half (a tie). name is the accessible name and hover text.
 */
export function usMap({ label, cls = '', tile }) {
  const w = COLS * PITCH - GAP, h = ROWS * PITCH - GAP;
  const cells = TILE_MAP.map(([code, r, c]) => {
    const x = c * PITCH, y = r * PITCH;
    const t = tile(code) ?? {};
    const fill = t.fill ?? EMPTY_TILE.fill, ink = t.ink ?? EMPTY_TILE.ink;
    const name = t.name ?? STATES[code];
    const shape = `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="6" fill="${fill}"/>`
      + (t.fill2 ? `<path d="M${x + S} ${y + 6}V${y + S - 6}a6 6 0 0 1-6 6H${x + 6}z" fill="${t.fill2}"/>` : '')
      + `<text x="${x + S / 2}" y="${y + S / 2}" fill="${ink}">${code}</text>`;
    return t.href
      ? `<a href="${esc(t.href)}" aria-label="${esc(name)}"><title>${esc(name)}</title>${shape}</a>`
      : `<g aria-hidden="true"><title>${esc(name)}</title>${shape}</g>`;
  }).join('');
  return `<svg class="usmap${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${cells}</svg>`;
}

export const stateUrl = (code) => `/state/${stateSlug(code)}/`;
