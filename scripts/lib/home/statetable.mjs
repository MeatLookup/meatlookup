// Home section 6: plants by state (plan section 3). Every state and territory with plants, counts by type, each row
// linking to its state page. Same definitions as the state pages in build-site.mjs. Uses the page-home data object
// (d): facilities, stateIndexItems. On phones the table scrolls sideways inside its own box (state column sticks).
import { esc } from '../util.mjs';

const POULTRY = ['chicken', 'turkey', 'duck'];
const COLS = [
  ['all', 'All plants', () => true],
  ['meat', 'Slaughter livestock', (f) => f.slaughter.some((s) => s.group && !POULTRY.includes(s.group))],
  ['poultry', 'Slaughter poultry', (f) => f.animals.slaughter.some((g) => POULTRY.includes(g))],
  ['proc', 'Process only', (f) => !f.animals.slaughter.length && f.animals.processing.length > 0],
  ['vsmall', 'Very small', (f) => f.sizeRank === 0],
];
const num = (n) => n.toLocaleString('en-US');

export function statetableSection(d) {
  const { facilities, stateIndexItems } = d;
  const count = (list) => COLS.map(([, , test]) => list.filter(test).length);
  const rows = [...stateIndexItems].sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => ({ s, c: count(facilities.filter((f) => f.state === s.st)) }));
  const total = count(facilities);
  return `<section class="hs hs-statetable" id="statetable"><h2 class="sec-h">Plants by state</h2>
<p class="group-foot st-hint mob-only">Swipe the table sideways for more columns.</p>
<div class="st-box" tabindex="0" role="region" aria-labelledby="st-cap"><table class="st-table">
<caption id="st-cap" class="sr-only">USDA-inspected plants in each state and territory, by type</caption>
<thead><tr><th scope="col">State</th>${COLS.map(([, l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
<tbody>${rows.map(({ s, c }) => `<tr><th scope="row"><a href="/state/${s.slug}/">${esc(s.name)}</a></th>${c.map((n) => `<td>${num(n)}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr><th scope="row">All ${rows.length}</th>${total.map((n) => `<td>${num(n)}</td>`).join('')}</tr></tfoot>
</table></div>
<p class="group-foot">Slaughter livestock covers cattle, hogs, sheep, goats, bison and rabbits; poultry covers chickens, turkeys, ducks and geese. Process only means the plant processes these animals but slaughters none of them. Very small is FSIS's size category. A plant can count in more than one column.</p></section>`;
}
