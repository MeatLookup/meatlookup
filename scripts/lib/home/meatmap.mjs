// Home section "Where your meat comes from" (plan v3 section 2 and part 4).
// Counts USDA plants per state per animal from the supplement's slaughter and processing species fields
// (f.animals.slaughter + f.animals.processing, one count per plant per animal), colours each state by its top
// animal, and prints fact lines "Most chicken plants: <State> (N)". Plants, not pounds. Everything from data/out.
// Usage: meatmapSection(d) with d = { facilities?, groups? } (read from data/out when missing).
import { esc } from '../util.mjs';
import { STATES, stateSlug } from '../states.mjs';
import { mapGrid, legendChips, mapFacts, panel, panelData } from './meatmap-parts.mjs';
import { thumbImg, animalTile } from '../art.mjs';
import { mapData, num, plural, row } from './maputil.mjs';

// Letter tiles of the "Most plants by animal" rows (only for an animal with no painting). The map itself uses the
// watercolour MAP_COLORS in meatmap-parts.mjs. White text on every colour 5.81 or more.
export const ANIMAL_COLORS = { beef: '#a63d26', pork: '#6b4bb0', lamb: '#5f5f66', goat: '#74502f', bison: '#5a4838', chicken: '#7d5c00', turkey: '#9a4a10', duck: '#28627b', rabbit: '#65558a' };
const NO_ANIMAL = '#636366'; // white on it 5.99
const FACT_MIN = 50; // fact lines for animals handled by at least this many plants nationwide

export function meatmapSection(d) {
  const { facilities, groups } = mapData(d);
  const label = Object.fromEntries(groups.map((g) => [g.slug, g.label]));
  const order = groups.map((g) => g.slug);
  const per = {}; // code -> { n, a: { slug: count } }
  for (const f of facilities) {
    if (!f.state) continue;
    const s = (per[f.state] ??= { n: 0, a: {} });
    s.n++;
    for (const g of new Set([...f.animals.slaughter, ...f.animals.processing])) s.a[g] = (s.a[g] ?? 0) + 1;
  }
  const tops = {}; // code -> [slugs tied at the top], count
  for (const [code, s] of Object.entries(per)) {
    const max = Math.max(0, ...Object.values(s.a));
    tops[code] = { max, slugs: max ? order.filter((g) => s.a[g] === max) : [] };
  }
  const name = (code) => STATES[code] ?? code;
  const words = (slugs) => slugs.map((g) => label[g].toLowerCase()).join(' and ');
  // Legend and the plain-text list of states by top animal (ties listed under "Tie").
  const byTop = {};
  const ties = [], none = [];
  for (const code of Object.keys(per).sort((a, b) => name(a).localeCompare(name(b)))) {
    const t = tops[code];
    if (!t.slugs.length) none.push(code);
    else if (t.slugs.length > 1) ties.push(code);
    else (byTop[t.slugs[0]] ??= []).push(code);
  }
  const shown = order.filter((g) => byTop[g]);
  const link = (code, extra = '') => `<a href="/state/${stateSlug(code)}/">${esc(name(code))}</a>${extra}`;
  const lists = shown.map((g) => `<p><b>${esc(label[g])}</b> (${byTop[g].length}): ${byTop[g].map((c) => link(c)).join(', ')}</p>`).join('')
    + (ties.length ? `<p><b>Tie</b> (${ties.length}): ${ties.map((c) => link(c, ` (${words(tops[c].slugs)})`)).join(', ')}</p>` : '')
    + (none.length ? `<p><b>No animal listed</b> (${none.length}): ${none.map((c) => link(c)).join(', ')}</p>` : '');

  // Fact lines: the state with the most plants for each animal (ties named together).
  const facts = order.map((g) => {
    const rows = Object.entries(per).map(([code, s]) => [code, s.a[g] ?? 0]).filter(([, n]) => n);
    const total = facilities.filter((f) => f.animals.slaughter.includes(g) || f.animals.processing.includes(g)).length;
    if (total < FACT_MIN || !rows.length) return '';
    const max = Math.max(...rows.map(([, n]) => n));
    const lead = rows.filter(([, n]) => n === max).map(([c]) => c).sort((a, b) => name(a).localeCompare(name(b)));
    return row({
      url: `/state/${stateSlug(lead[0])}/${g}/`,
      title: `Most ${label[g].toLowerCase()} plants: ${lead.map(name).join(' and ')}`,
      sub: `${num(total)} plants nationwide`,
      val: `${num(max)}${lead.length > 1 ? ' each' : ''}`,
      ico: thumbImg(g) ?? animalTile(ANIMAL_COLORS[g] ?? NO_ANIMAL, label[g].charAt(0)),
    });
  }).join('');

  const map = mapGrid({ per, tops, label, name });
  const chips = legendChips({ shown, byTop, ties, none, tops, label });
  const facts3 = mapFacts({ byTop, label, name });
  return `<section class="hs hs-meatmap" id="meatmap" aria-labelledby="mm-h">
<div class="mm-head"><h2 class="mm-h" id="mm-h">Where your meat comes from</h2>
<p class="mm-lede">Each state is coloured by the animal that the most USDA plants there slaughter or process. Tap a state to see its plants.</p></div>
<div class="mm-card">
<div class="mm-map">${map}
${chips}
<p class="mm-note">Number of USDA plants, not pounds of meat. A plant counts once for each animal it handles.</p></div>
${panel(facts3)}
</div>
<script type="application/json" id="mm-data">${panelData({ per, label, name })}</script>
<h3 class="sec-h">Most plants by animal</h3>
<div class="group">${facts}</div>
<details class="mm-all"><summary>Top animal in every state</summary><div class="mm-lists">${lists}</div></details>
<p class="group-foot">From the species fields in FSIS's establishment demographic data. Deer and wild game are not in this USDA data.</p>
</section>`;
}
