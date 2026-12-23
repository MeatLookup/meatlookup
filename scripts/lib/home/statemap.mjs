// Home v2 "Browse by state": the shared tile grid (TILE_MAP in scripts/lib/usmap.mjs) drawn as HTML links, each
// tile shaded in 4 steps by its active plant count, with a text legend (colour is never the only cue: every tile
// also prints its count once the map box is 520px wide, and its accessible name says it). Desktop: the 10 states with the most plants
// beside it. Phones: the map, then the Browse rows. Counts are stateIndexItems (active plants per state).
import { esc } from '../util.mjs';
import { TILE_MAP } from '../usmap.mjs';

// Puerto Rico and the Virgin Islands move to the bottom row with the Pacific territories, as in the owner's mockup.
const MOVE = { PR: [8, 10], VI: [8, 11] };
export const STEPS = [[60, 'under 60'], [150, '60 to 150'], [300, '150 to 300'], [Infinity, 'over 300']];
const step = (n) => (n < 60 ? 1 : n < 150 ? 2 : n <= 300 ? 3 : 4);

// The tile grid and legend alone, shared by the home "Browse by state" section and the /state/ hub
// (scripts/lib/state-hub.mjs). CSS: static/css/home-map.css (linked on both pages).
export function tileGrid(stateIndexItems) {
  const num = (n) => n.toLocaleString('en-US');
  const by = Object.fromEntries(stateIndexItems.map((s) => [s.st, s]));
  return `<ol class="hm-grid">${TILE_MAP.map(([code, r, c]) => {
    const [row, col] = MOVE[code] ?? [r, c];
    const s = by[code];
    const pos = `grid-area:${row + 1}/${col + 1}`;
    if (!s) return `<li style="${pos}"><span class="hm-t hm-0" aria-hidden="true"><b>${code}</b></span></li>`;
    return `<li style="${pos}"><a class="hm-t hm-${step(s.n)}" href="/state/${s.slug}/" aria-label="${esc(s.name)}, ${num(s.n)} facilities"><b>${code}</b><span>${num(s.n)}</span></a></li>`;
  }).join('')}</ol>`;
}
export const mapLegend = () => `<ul class="hm-legend" aria-label="Legend">${STEPS.map(([, t], i) => `<li><i class="hm-${i + 1}"></i>${t}</li>`).join('')}</ul>`;

export function stateMapSection(d) {
  const { stateIndexItems, rowHtml, sectionThumb, browseN } = d;
  const num = (n) => n.toLocaleString('en-US');
  const top = [...stateIndexItems].sort((a, b) => b.n - a.n).slice(0, 10);
  const all = stateIndexItems.length;
  const list = `<div class="hm-side desk-only"><div class="group hm-top">${top.map((s) => rowHtml({ url: `/state/${s.slug}/`, title: s.name, val: num(s.n) })).join('')}${rowHtml({ url: '/state/', title: `All ${all} states & territories, A to Z` })}</div>
  <p class="group-foot">Most facilities first. Puerto Rico, Guam, the Virgin Islands, American Samoa and the N. Mariana Islands are on the map's bottom row.</p></div>`;
  const browse = `<div class="mob-only" id="browse"><h2 class="sec-h">Browse</h2><div class="group">
    ${rowHtml({ url: '/state/', title: 'Processors by state', val: all, ico: sectionThumb('states') })}
    ${rowHtml({ url: '/changes/', title: 'New & no-longer-listed', val: browseN, ico: sectionThumb('changes') })}
    ${rowHtml({ url: '/cell-cultured/', title: 'Cell-cultured facilities', ico: sectionThumb('cell-cultured') })}
    ${rowHtml({ url: '/about/methodology/', title: 'Methodology & data sources', ico: sectionThumb('methodology') })}
  </div></div>`;
  return `<section class="hm" id="states" aria-labelledby="hm-h">
<div class="hm-head"><h2 class="sec-h" id="hm-h">Browse by state<span class="desk-only"> · ${all} states &amp; territories</span></h2><p class="hm-note desk-only">Darker = more inspected facilities · tap a state</p></div>
<div class="hm-wrap">
  <div class="hm-map">${tileGrid(stateIndexItems)}${mapLegend()}<p class="hm-note mob-only">Darker = more inspected facilities. Tap a state.</p></div>
  ${list}
</div>
${browse}
</section>`;
}
