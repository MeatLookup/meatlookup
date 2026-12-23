// Pieces of the home "Where your meat comes from" section (meatmap.mjs): the tile grid, the legend chips, the side
// panel with facts computed from the data, and the small JSON the panel script (static/js/meatmap.js) reads.
// CSS: static/css/home-meatmap.css. See CLAUDE.md "Home maps".
import fs from 'node:fs';
import { esc } from '../util.mjs';
import { stateSlug } from '../states.mjs';
import { TILE_MAP } from '../usmap.mjs';
import { ANIMAL_ART } from '../art.mjs';
import { plural } from './maputil.mjs';

// Watercolour tile colours for this map only (owner spec 2026-12-23: beef #a0522d, pork #d9738a, chicken #d4a017,
// none #b8b0a4). White text needs 4.5:1, so pork, chicken and none are the same hues darkened until white passes
// (measured on the real pixels, gradient included; see CLAUDE.md). Other animals only show up as half of a tie.
export const MAP_COLORS = { beef: '#a0522d', pork: '#b04a72', chicken: '#856300', lamb: '#5f5f66', goat: '#74502f', bison: '#5a4838', turkey: '#9a4a10', duck: '#28627b', rabbit: '#65558a' };
export const MAP_NONE = '#706b64';
const card128 = (slug) => (ANIMAL_ART[slug] ? `/img/animals/${ANIMAL_ART[slug].file}-card-128.webp` : null);
const animalImg = (slug, cls, px) => {
  const src = card128(slug);
  return src ? `<img class="${cls}" src="${src}" width="${px}" height="${px}" alt="" loading="lazy" decoding="async">` : '';
};
const STATE_DIR = new URL('../../../static/img/states/', import.meta.url);
const hasArt = (slug) => fs.existsSync(new URL(`${slug}-800.webp`, STATE_DIR));

// US Census Bureau regions (the four statistical regions; DC is in the South). Territories are in no region.
const REGIONS = {
  West: 'AK AZ CA CO HI ID MT NV NM OR UT WA WY', Midwest: 'IL IN IA KS MI MN MO NE ND OH SD WI',
  South: 'AL AR DE DC FL GA KY LA MD MS NC OK SC TN TX VA WV', Northeast: 'CT ME MA NH NJ NY PA RI VT',
};
const REGION_OF = Object.fromEntries(Object.entries(REGIONS).flatMap(([r, s]) => s.split(' ').map((c) => [c, r])));
const WHERE = { West: 'out West', Midwest: 'in the Midwest', South: 'in the South', Northeast: 'in the Northeast' };

const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const ariaFor = (name, s, t, label) => {
  const top = !t.slugs.length ? 'no animal listed' : t.slugs.length > 1
    ? `top animals ${andList(t.slugs.map((g) => label[g].toLowerCase()))} (tie)` : `top animal ${label[t.slugs[0]].toLowerCase()}`;
  return `${name}: ${top}, ${plural(s.n, 'plant')} in all`;
};

// The 12 x 9 grid of state links (same layout as the shared TILE_MAP). Without JS each tile is a plain link to the
// state page; meatmap.js adds the panel on hover, focus and tap.
export function mapGrid({ per, tops, label, name }) {
  const cells = TILE_MAP.map(([code, r, c]) => {
    const pos = `grid-area:${r + 1}/${c + 1}`;
    const s = per[code];
    if (!s) return `<li style="${pos}"><span class="mm-t mm-t0" aria-hidden="true" title="${esc(name(code))}: no USDA plants in this data"><b>${code}</b></span></li>`;
    const t = tops[code];
    const c1 = t.slugs.length ? MAP_COLORS[t.slugs[0]] : MAP_NONE;
    const c2 = t.slugs.length > 1 ? MAP_COLORS[t.slugs[1]] : c1;
    const ico = t.slugs.length === 1 ? animalImg(t.slugs[0], 'mm-ico', 18) : '';
    return `<li style="${pos}"><a class="mm-t" href="/state/${stateSlug(code)}/" data-c="${code}" style="--c1:${c1};--c2:${c2}" aria-label="${esc(ariaFor(name(code), s, t, label))}"><b>${code}</b>${ico}</a></li>`;
  }).join('');
  return `<ol class="mm-grid" aria-label="Map: the animal handled by the most USDA plants in each state">${cells}</ol>`;
}

// Legend: one pill per colour, with the animal's painting, its name and how many states it leads.
export function legendChips({ shown, byTop, ties, none, tops, label }) {
  const chip = (pic, text, n) => `<li class="mm-chip">${pic}<span>${text}</span> <span class="mm-n">${n}</span></li>`;
  const sw = (bg) => `<span class="mm-sw40" style="background:${bg}" aria-hidden="true"></span>`;
  const t0 = ties.length ? tops[ties[0]].slugs : null;
  return `<ul class="mm-chips" aria-label="Legend">${shown.map((g) => chip(animalImg(g, 'mm-pic', 40) || sw(MAP_COLORS[g]), esc(label[g]), plural(byTop[g].length, 'state'))).join('')}`
    + (ties.length ? chip(sw(`linear-gradient(135deg, ${MAP_COLORS[t0[0]]} 50%, ${MAP_COLORS[t0[1]]} 50%)`), 'Tie, two colours', plural(ties.length, 'state')) : '')
    + (none.length ? chip(sw(MAP_NONE), 'No animal listed', plural(none.length, 'place')) : '')
    + '</ul>';
}

// Two or three facts, all computed: how many places each of the top three animals leads, with a region only when
// more than half of those places are in one Census region ("all" when every one is), and the names when 6 or fewer.
export function mapFacts({ byTop, label, name }) {
  const ranked = Object.keys(byTop).sort((a, b) => byTop[b].length - byTop[a].length).slice(0, 3);
  return ranked.map((g, i) => {
    const codes = byTop[g];
    const states = codes.filter((c) => REGION_OF[c] && c !== 'DC');
    const other = codes.filter((c) => !states.includes(c)).map(name);
    const count = new Map();
    for (const c of codes) if (REGION_OF[c]) count.set(REGION_OF[c], (count.get(REGION_OF[c]) ?? 0) + 1);
    const [reg, k] = [...count].sort((a, b) => b[1] - a[1])[0] ?? [];
    const where = reg && k * 2 > codes.length ? `, ${k === codes.length ? 'all' : 'mostly'} ${WHERE[reg]}` : '';
    const most = i === 0 && codes.length > (byTop[ranked[1]]?.length ?? 0) ? ', more than any other animal' : '';
    const what = codes.length <= 6 ? andList(codes.map(name))
      : `${plural(states.length, 'state')}${other.length ? ` and ${other.length <= 2 ? andList(other) : plural(other.length, 'territory', 'territories')}` : ''}`;
    return `<li><b>${esc(label[g])}</b> leads in ${esc(what)}${where}${most}.</li>`;
  }).join('');
}

// Side panel: the default view (pasture painting, headline, facts) and an empty state view meatmap.js fills. Both sit
// in one grid cell, so the panel is as tall as the taller one and swapping never moves the page.
export function panel(factsHtml) {
  const f = (w) => `/img/hero-field-${w}.webp`;
  return `<div class="mm-panel" id="mm-panel">
<div class="mm-view mm-def"><img class="mm-art" src="${f(800)}" srcset="${f(800)} 800w, ${f(1200)} 1200w" sizes="(min-width: 1000px) 440px, 100vw" width="1600" height="686" alt="Watercolor painting of a red barn and green fields with grazing cows" loading="lazy" decoding="async">
<h3 class="mm-ph">Beef, pork or chicken?</h3><ul class="mm-facts">${factsHtml}</ul><p class="mm-hint">Hover or tap a state to see its plants.</p></div>
<div class="mm-view mm-st" hidden><img class="mm-art" src="${f(800)}" width="1280" height="426" alt="" loading="lazy" decoding="async">
<h3 class="mm-ph" data-mm="name">&nbsp;</h3><p class="mm-tot" data-mm="tot">&nbsp;</p><ul class="mm-bars" data-mm="bars">${'<li><span></span><span class="mm-bl">&nbsp;</span><span class="mm-bn"></span><i></i></li>'.repeat(3)}</ul>
<a class="btn mm-go" data-mm="go" href="/state/">See all plants</a></div>
</div>`;
}

// { a: { slug: [label, image, colour] }, s: { code: [name, slug, plants, hasPainting, slug1, n1, slug2, n2, slug3, n3] } }
export function panelData({ per, label, name }) {
  const a = {}, s = {};
  for (const [code, st] of Object.entries(per)) {
    const top = Object.entries(st.a).sort((x, y) => y[1] - x[1]).slice(0, 3);
    for (const [g] of top) a[g] ??= [label[g], card128(g) ?? '', MAP_COLORS[g] ?? MAP_NONE];
    const slug = stateSlug(code);
    s[code] = [name(code), slug, st.n, hasArt(slug) ? 1 : 0, ...top.flat()];
  }
  return JSON.stringify({ a, s }).replace(/</g, '\\u003c');
}
