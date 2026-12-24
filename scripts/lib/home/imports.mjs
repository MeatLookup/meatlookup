// Home section "Where imported meat is checked" (plan v3 section 6d) and the /imports/ list page.
// Plants holding an "I" establishment number (official import inspection establishments) from the directory.
// Map shading uses three count bands cut from the data (terciles of the non-zero state counts).
// Usage: importsSection(d) for the home page; importsPages(d) -> [{ url, ...page() options }] for build-site.
import { esc, loadConfig } from '../util.mjs';
import { STATES, stateSlug } from '../states.mjs';
import { usMap } from '../usmap.mjs';
import { mapData, num, plural, row, hasI } from './maputil.mjs';
import { sceneBanner, sceneHero } from '../art.mjs';
import { listHero, listTools, listBlock } from '../page-list.mjs';
import { SIZE_CHIP } from '../page-facility.mjs';

// URL found in a web search of fsis.usda.gov on 2026-12-23 (page title "FSIS Import Procedures for Meat, Poultry
// & Egg Products"); not fetched, FSIS blocks scripts.
export const FSIS_IMPORT_URL = 'https://www.fsis.usda.gov/inspection/import-export/import-guidance/fsis-import-procedures-meat-poultry-egg-products';
const EXPLAIN = 'Imported meat is re-inspected at these USDA-approved facilities before it can be sold in the U.S.';
// Fill and ink per band, lightest first; ink measured 4.5:1 or better on each fill.
const BANDS = [{ fill: '#f3d3c8', ink: '#1c1c1e' }, { fill: '#d9826b', ink: '#1c1c1e' }, { fill: '#b5452b', ink: '#ffffff' }];

function importData(d) {
  const { facilities } = mapData(d);
  const list = facilities.filter(hasI).sort((a, b) => (a.stateName ?? '').localeCompare(b.stateName ?? '') || a.company.localeCompare(b.company));
  const byState = {};
  for (const f of list) if (f.state) (byState[f.state] ??= []).push(f);
  // Band edges from the data: terciles of the non-zero counts.
  const counts = Object.values(byState).map((x) => x.length).sort((a, b) => a - b);
  const q = (t) => counts[Math.min(counts.length - 1, Math.floor(t * counts.length))];
  const cut1 = q(1 / 3), cut2 = Math.max(cut1 + 1, q(2 / 3));
  const band = (n) => (n <= cut1 ? 0 : n < cut2 ? 1 : 2);
  const ranges = [[counts[0], cut1], [cut1 + 1, cut2 - 1], [cut2, counts[counts.length - 1]]]
    .map(([a, b], i) => ({ ...BANDS[i], text: a >= b ? num(a) : `${num(a)}-${num(b)}`, used: counts.some((n) => band(n) === i) }));
  return { list, byState, band, ranges };
}

function importMap({ byState, band, ranges }, linkTo) {
  const svg = usMap({
    label: 'Map: number of official import inspection plants in each state',
    cls: 'usmap-small',
    tile: (code) => {
      const n = byState[code]?.length ?? 0;
      if (!n) return { name: `${STATES[code]}: none` };
      return { ...BANDS[band(n)], href: linkTo(code), name: `${STATES[code]}: ${plural(n, 'import inspection plant')}` };
    },
  });
  const legend = `<ul class="mm-legend">${ranges.filter((r) => r.used).map((r) => `<li><span class="mm-sw mm-sw-line" style="background:${r.fill}" aria-hidden="true"></span>${r.text} plants</li>`).join('')}<li><span class="mm-sw mm-sw-line" style="background:#e9e9ee" aria-hidden="true"></span>None</li></ul>`;
  return svg + legend;
}

const iNums = (f) => f.numbers.filter((n) => /^I/.test(n));

// Home section: on wide screens (1000px+) a two-column card like the meat map (map 3fr, side panel 2fr); stacked below.
// Side panel facts are all computed here: top five states, their share, states with none, I-only vs other numbers.
export function importsSection(d) {
  const data = importData(d);
  const ranked = Object.entries(data.byState).sort((a, b) => b[1].length - a[1].length || STATES[a[0]].localeCompare(STATES[b[0]]));
  const top = ranked.slice(0, 5);
  const n = data.list.length;
  const nStates = ranked.length;
  const nAll = Object.keys(STATES).length;
  const topSum = top.reduce((s, [, l]) => s + l.length, 0);
  const onlyI = data.list.filter((f) => f.numbers.every((x) => /^I/.test(x))).length;
  const facts = [
    `The top ${top.length} hold <b>${num(topSum)}</b> of the ${num(n)} plants (${Math.round((topSum / n) * 100)}%).`,
    `<b>${num(nAll - nStates)}</b> of the ${num(nAll)} states and territories on the map have none.`,
    `<b>${num(onlyI)}</b> hold only an I number; ${num(n - onlyI)} also hold other EST numbers.`,
  ];
  return `<section class="hs hs-imports" id="imports">
<h2 class="sec-h">Where imported meat is checked</h2>
${sceneBanner('port')}
<div class="group group-pad im-card">
<div class="im-map">
<p class="im-count"><b>${num(n)}</b> official import inspection plants in ${plural(nStates, 'state or territory', 'states and territories')}. Their EST numbers start with I.</p>
${importMap(data, (code) => `/imports/#${stateSlug(code)}`)}
</div>
<div class="im-side">
<h3 class="im-h">Most import plants</h3>
<div class="group im-top">${top.map(([code, l]) => row({ url: `/imports/#${stateSlug(code)}`, title: STATES[code], val: num(l.length) })).join('')}</div>
<ul class="im-facts">${facts.map((x) => `<li>${x}</li>`).join('')}</ul>
<a class="btn im-go" href="/imports/">See all ${num(n)} plants by state</a>
</div>
<p class="im-explain">${EXPLAIN} <a href="${FSIS_IMPORT_URL}" rel="nofollow noopener" target="_blank">FSIS import procedures</a>.</p>
</div>
</section>`;
}

// /imports/ in the list pages v3 design (page-list.mjs listHero + listBlock, lay-state.css): the port painting
// full width, the white card (chip, crumbs, h1, lede from real counts, Use my location), four number cards, state
// jump pills, the table grouped by state (Facility + I number, City · State, Work chips, Phone pill, Save), and the
// aside (notice about what an I number means, CSV, print, the count map, related links).
export function importsPages(d) {
  const data = importData(d);
  const SITE = loadConfig().siteUrl.replace(/\/$/, '');
  const codes = Object.keys(data.byState).sort((a, b) => STATES[a].localeCompare(STATES[b]));
  const n = data.list.length;
  const onlyI = data.list.filter((f) => f.numbers.every((x) => /^I/.test(x))).length;
  const other = n - onlyI;
  const crumbsHtml = `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><span aria-current="page">Import inspection</span></li></ol></nav>`;
  const fsis = `<a href="${FSIS_IMPORT_URL}" rel="nofollow noopener" target="_blank">FSIS import procedures</a>`;
  const extra = (f) => [
    f.size && `<span class="chip sz ${SIZE_CHIP[f.size] ?? ''}">${esc(f.size)}</span>`,
    f.activities.includes('Imported Product') && '<span class="chip chip-imp">Imported product</span>',
    f.activities.includes('Export certification') && '<span class="chip chip-imp">Export certification</span>',
  ].filter(Boolean).join('');
  const related = `<h2 class="sec-h">Where they are</h2>
<div class="group group-pad im-card">${importMap(data, (code) => `#${stateSlug(code)}`)}</div>
<h2 class="sec-h">Related</h2>
<div class="group">${row({ url: FSIS_IMPORT_URL, title: 'FSIS import procedures', sub: 'fsis.usda.gov', external: true })}${row({ url: '/state/', title: 'Processors by state' })}${row({ url: '/recalls/', title: 'Recalls and alerts' })}${row({ url: '/about/methodology/', title: 'Where this data comes from' })}</div>`;
  const body = `${listHero({
    img: sceneHero('port'), crumbsHtml,
    chip: `${num(n)} import inspection ${n === 1 ? 'facility' : 'facilities'}`,
    titleHtml: 'Import inspection plants',
    ledeHtml: `${plural(n, 'facility', 'facilities')} in ${plural(codes.length, 'state or territory', 'states and territories')} hold an FSIS establishment number that starts with I. They are official import inspection establishments, where FSIS re-inspects imported meat, poultry and egg products before they can be sold in the U.S. ${num(onlyI)} hold only an I number; ${num(other)} also hold other EST numbers. ${fsis}.`,
    toolsHtml: listTools(data.list, { noSeg: true, noSizePill: true, noCustomPill: true, noRelPill: true }),
    cards: [[n, 'facilities'], [codes.length, 'states and territories'], [onlyI, 'hold only an I number'], [other, 'also hold other EST numbers']],
  })}
<div class="pp pp-list pp-sub pp-imp" data-state="import-inspection" data-animal="facilities" data-csv="import-inspection-facilities.csv">
<nav class="im-jump" aria-label="Jump to a state">${codes.map((c) => `<a class="pill" href="#${stateSlug(c)}">${esc(STATES[c])} <span class="mm-n">${data.byState[c].length}</span></a>`).join('')}</nav>
${listBlock({
    heading: `Import inspection · ${plural(n, 'facility', 'facilities')}`, caption: 'Official import inspection plants by state', list: data.list, hideHead: true, toolsInHero: true,
    order: 'by state', groupBy: (f) => ({ key: f.state, label: f.stateName ?? f.state, id: stateSlug(f.state) }), stateCell: true, cityHead: 'City · State', sizeChip: false,
    estOf: (f) => iNums(f).join(', '), extra,
    notice: `An I number covers the re-inspection of imported product. It says nothing about slaughter or custom work for farms; for that, see <a href="/state/">Processors by state</a>.`,
    asideExtra: related,
    foot: `<p class="group-foot">From FSIS's MPI directory. A plant can hold other EST numbers too; its page lists them all. Distance is a straight line from your location, which stays on this device.</p>`,
  })}
</div>`;
  return [{
    url: '/imports/',
    title: `USDA Import Inspection Plants by State (${data.list.length})`,
    description: `${data.list.length} official import inspection plants (EST numbers starting with I) in ${codes.length} states and territories, where FSIS re-inspects imported meat and poultry before it can be sold in the U.S.`,
    crumbs: [{ name: 'Imports', url: '/imports/' }],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Official import inspection plants', numberOfItems: data.list.length, itemListElement: data.list.slice(0, 100).map((f, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + f.url, name: f.company })) }],
    body,
  }];
}
