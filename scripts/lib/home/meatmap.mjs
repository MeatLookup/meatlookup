// Home section "Where your meat comes from" (plan v3 section 2 and part 4).
// Counts USDA plants per state per animal from the supplement's slaughter and processing species fields
// (f.animals.slaughter + f.animals.processing, one count per plant per animal), colours each state by its top
// animal, and prints fact lines "Most chicken plants: <State> (N)". Plants, not pounds. Everything from data/out.
// Usage: meatmapSection(d) with d = { facilities?, groups? } (read from data/out when missing).
import { esc } from '../util.mjs';
import { STATES, stateSlug } from '../states.mjs';
import { usMap } from '../usmap.mjs';
import { thumbImg } from '../art.mjs';
import { mapData, num, plural, row } from './maputil.mjs';

// ANIMAL_COLORS from build-site.mjs, except pork: its rose (#a8435a) is too close to beef's rust on a map, so the
// map and this section use violet #6b4bb0 (white on it 6.44). White text on every colour 5.81 or more.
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
  const svg = usMap({
    label: 'Map: the animal handled by the most USDA plants in each state',
    cls: 'usmap-meat',
    tile: (code) => {
      const s = per[code];
      if (!s) return { name: `${name(code)}: no USDA plants in this data` };
      const t = tops[code];
      const href = `/state/${stateSlug(code)}/`;
      if (!t.slugs.length) return { fill: NO_ANIMAL, ink: '#fff', href, name: `${name(code)}: ${plural(s.n, 'USDA plant')}, none list an animal` };
      const tie = t.slugs.length > 1;
      return {
        fill: ANIMAL_COLORS[t.slugs[0]], fill2: tie ? ANIMAL_COLORS[t.slugs[1]] : null, ink: '#fff', href,
        name: `${name(code)}: ${tie ? `tie, ${words(t.slugs)}` : label[t.slugs[0]].toLowerCase()}, ${plural(t.max, 'USDA plant')}${tie ? ' each' : ''}`,
      };
    },
  });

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
  const legend = `<ul class="mm-legend">${shown.map((g) => `<li><span class="mm-sw" style="background:${ANIMAL_COLORS[g]}" aria-hidden="true"></span>${esc(label[g])} <span class="mm-n">${plural(byTop[g].length, 'state')}</span></li>`).join('')}${ties.length ? `<li><span class="mm-sw" style="background:linear-gradient(135deg, ${ANIMAL_COLORS[tops[ties[0]].slugs[0]]} 50%, ${ANIMAL_COLORS[tops[ties[0]].slugs[1]]} 50%)" aria-hidden="true"></span>Tie, two colours <span class="mm-n">${plural(ties.length, 'state')}</span></li>` : ''}${none.length ? `<li><span class="mm-sw" style="background:${NO_ANIMAL}" aria-hidden="true"></span>No animal listed <span class="mm-n">${plural(none.length, 'place')}</span></li>` : ''}</ul>`;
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
      ico: thumbImg(g) ?? `<span class="row-ico" style="background:${ANIMAL_COLORS[g] ?? NO_ANIMAL}" aria-hidden="true">${esc(label[g].charAt(0))}</span>`,
    });
  }).join('');

  return `<section class="hs hs-meatmap" id="meatmap">
<h2 class="sec-h">Where your meat comes from</h2>
<div class="group group-pad mm-card">
<p class="mm-lede">Each state is coloured by the animal that the most USDA plants there slaughter or process. Tap a state to see its plants.</p>
${svg}
${legend}
<p class="mm-note">Number of USDA plants, not pounds of meat. A plant counts once for each animal it handles.</p>
</div>
<h3 class="sec-h">Most plants by animal</h3>
<div class="group">${facts}</div>
<details class="mm-all"><summary>Top animal in every state</summary><div class="mm-lists">${lists}</div></details>
<p class="group-foot">From the species fields in FSIS's establishment demographic data. Deer and wild game are not in this USDA data.</p>
</section>`;
}
