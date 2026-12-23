// The /state/ hub (owner's design v2 "Processors by state · wide", 2026-12-23): a full-bleed painting with a card
// over it (kicker, H1, intro, a state box that filters and jumps, "Use my location", the data line, a plain stat
// chip), "On the map" (the home tile map from home/statemap.mjs, top 10 beside it on desktop), the A to Z list in
// three columns (states, D.C. and Puerto Rico in name order, then the four Pacific and Caribbean territories), and the
// plants-by-type table (state-table.mjs) in a closed <details>. Script: static/js/statehub.js. CSS: home-map.css +
// static/css/state-hub.css. Location: /data/state-points.json (statePoints() below), fetched by the script only
// after the visitor allowed location; the location itself never leaves the device.
import { esc } from './util.mjs';
import { icon } from './icons.mjs';
import { tileGrid, mapLegend } from './home/statemap.mjs';
import { stateTable } from './state-table.mjs';

const LAST = ['GU', 'VI', 'AS', 'MP'];  // after the states, as in the mockup; D.C. and Puerto Rico sort by name
const num = (n) => n.toLocaleString('en-US');

// Painting: the owner's farm scene (red barn, silo, cows), the 5:2 strips from scripts/scene-images.py.
function heroImg() {
  const src = (w) => `/img/scenes/farm-${w}.webp`;
  return `<img class="shb-img" src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="Watercolor painting of a red barn and silo beside a pasture with grazing cows" fetchpriority="high" decoding="async">`;
}

export function azOrder(items) {
  const byName = (a, b) => a.name.localeCompare(b.name);
  return [...items.filter((s) => !LAST.includes(s.st)).sort(byName), ...LAST.map((c) => items.find((s) => s.st === c)).filter(Boolean)];
}

export function stateHubHero({ stateIndexItems, dataDate }) {
  const all = stateIndexItems.length;
  const plants = stateIndexItems.reduce((t, s) => t + s.n, 0);
  const opts = azOrder(stateIndexItems).map((s) => `<li role="option" id="shq-${s.slug}" data-slug="${s.slug}" data-st="${s.st}" aria-selected="false"><span>${esc(s.name)}</span><span class="shq-n">${num(s.n)}</span></li>`).join('');
  return `<section class="shb" aria-labelledby="shb-h">
<div class="shb-art">${heroImg()}</div>
<div class="shb-card">
  <p class="shb-stat"><b>${all}</b> states &amp; territories <span aria-hidden="true">·</span> <b>${num(plants)}</b> plants</p>
  <p class="shb-kicker">Directory</p>
  <h1 id="shb-h">Processors by state</h1>
  <p class="shb-sub">USDA-inspected meat, poultry and egg product facilities in ${all} states and territories. Pick a state, then an animal, then call the plant.</p>
  <form class="shb-find" action="#az" role="search">
    <div class="shb-field">${icon('search')}<label class="sr-only" for="shq">State</label><input id="shq" type="text" autocomplete="off" spellcheck="false" placeholder="Type a state, e.g. Alabama" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="shq-list" aria-describedby="shq-help"></div>
    <button type="button" class="btn shb-loc" id="shb-loc">${icon('pin')}Use my location</button>
    <ul class="shq-list" id="shq-list" role="listbox" aria-label="States and territories" hidden>${opts}</ul>
  </form>
  <noscript><style>.shb-loc { display: none !important; }</style></noscript>
  <p class="sr-only" id="shq-help">Type to filter, then press Enter or pick a state from the list.</p>
  <p class="shb-status" id="shb-status" aria-live="polite"></p>
  <p class="shb-meta">Counts are plants with an active grant of inspection <span aria-hidden="true">·</span> USDA data updated ${esc(dataDate)} <span aria-hidden="true">·</span> Independent site, not affiliated with USDA or FSIS.</p>
</div>
</section>`;
}

export function stateHubMap({ stateIndexItems, rowHtml }) {
  const top = [...stateIndexItems].sort((a, b) => b.n - a.n).slice(0, 10);
  return `<section class="shm" aria-labelledby="shm-h">
<div class="sh-head"><h2 class="sec-h" id="shm-h">On the map <span aria-hidden="true">·</span> darker = more inspected facilities</h2><p class="sh-note desk-only">Tap a state</p></div>
<div class="shm-wrap">
  <div class="hm-map">${tileGrid(stateIndexItems)}${mapLegend()}</div>
  <div class="shm-side desk-only"><h3 class="sr-only">Most facilities</h3><div class="group">${top.map((s) => rowHtml({ url: `/state/${s.slug}/`, title: s.name, val: num(s.n) })).join('')}${rowHtml({ url: '#az', title: 'Jump to the A to Z list below' })}</div>
  <p class="group-foot">Most facilities first. Puerto Rico, Guam, the Virgin Islands, American Samoa and the N. Mariana Islands are on the map's bottom row.</p></div>
</div>
</section>`;
}

export function stateHubList({ stateIndexItems, facilities, rowHtml }) {
  const az = azOrder(stateIndexItems);
  const per = Math.ceil(az.length / 3);
  const cols = [0, 1, 2].map((i) => az.slice(i * per, (i + 1) * per)).filter((c) => c.length);
  return `<section class="sha" id="az" aria-labelledby="sha-h">
<div class="sh-head"><h2 class="sec-h" id="sha-h">All states &amp; territories <span aria-hidden="true">·</span> A to Z</h2><p class="sh-note">D.C. and Puerto Rico are in name order; Guam, the Virgin Islands, American Samoa and the N. Mariana Islands follow the states.</p></div>
<div class="sha-cols">${cols.map((c) => `<div class="group">${c.map((s) => rowHtml({ url: `/state/${s.slug}/`, title: s.name, val: num(s.n) })).join('')}</div>`).join('')}</div>
<details class="sht">
<summary>Plant types by state <span class="sht-sub">slaughter, process only, very small</span></summary>
${stateTable(facilities, stateIndexItems)}
</details>
</section>`;
}

// ItemList JSON-LD of every state page, A to Z order.
export function stateHubLd(stateIndexItems, SITE) {
  const az = azOrder(stateIndexItems);
  return { '@context': 'https://schema.org', '@type': 'ItemList', name: 'USDA-inspected processors by state', numberOfItems: az.length, itemListElement: az.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/state/${s.slug}/`, name: s.name })) };
}

// Points for "Use my location": every active plant's coordinates rounded to 0.2 degrees, de-duplicated, grouped by
// state slug. The script picks the state of the nearest point. { slug: [lat, lon, lat, lon, ...] }
export function statePoints(facilities, stateIndexItems) {
  const slugOf = Object.fromEntries(stateIndexItems.map((s) => [s.st, s.slug]));
  const out = {};
  const seen = new Set();
  for (const f of facilities) {
    const slug = slugOf[f.state];
    if (!slug || !f.geo || !isFinite(f.geo.lat) || !isFinite(f.geo.lon)) continue;
    const la = Math.round(f.geo.lat * 5) / 5, lo = Math.round(f.geo.lon * 5) / 5;
    const k = `${slug}|${la}|${lo}`;
    if (seen.has(k)) continue;
    seen.add(k);
    (out[slug] ??= []).push(la, lo);
  }
  return out;
}
