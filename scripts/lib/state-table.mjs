// The /state/ hub table (moved off the home page 2026-12-23): every state and territory, counts by type, each row
// linking to its state page. Same definitions as the state pages in build-site.mjs. CSS: static/css/state-hub.css
// (a white card, header row sticky under the top bar, no inner scroll box; under 700px each state is a stacked row).
import { esc } from './util.mjs';

const POULTRY = ['chicken', 'turkey', 'duck'];
const COLS = [
  ['all', 'All plants', () => true],
  ['meat', 'Slaughter livestock', (f) => f.slaughter.some((s) => s.group && !POULTRY.includes(s.group))],
  ['poultry', 'Slaughter poultry', (f) => f.animals.slaughter.some((g) => POULTRY.includes(g))],
  ['proc', 'Process only', (f) => !f.animals.slaughter.length && f.animals.processing.length > 0],
  ['vsmall', 'Very small', (f) => f.sizeRank === 0],
];
const num = (n) => n.toLocaleString('en-US');

export function stateTable(facilities, stateIndexItems) {
  const count = (list) => COLS.map(([, , test]) => list.filter(test).length);
  const rows = [...stateIndexItems].sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => ({ s, c: count(facilities.filter((f) => f.state === s.st)) }));
  const total = count(facilities);
  const SHORT = ['All', 'Livestock', 'Poultry', 'Process only', 'Very small'];
  return `<div class="sh-card"><table class="sh-table">
<caption class="sr-only">USDA-inspected plants in each state and territory, by type</caption>
<thead><tr><th scope="col">State</th>${COLS.map(([, l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
<tbody>${rows.map(({ s, c }) => `<tr><th scope="row"><a href="/state/${s.slug}/">${esc(s.name)}</a></th>${c.map((n, i) => `<td data-l="${SHORT[i]}">${num(n)}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr><th scope="row">All ${rows.length}</th>${total.map((n, i) => `<td data-l="${SHORT[i]}">${num(n)}</td>`).join('')}</tr></tfoot>
</table></div>
<p class="group-foot">Slaughter livestock covers cattle, hogs, sheep, goats, bison and rabbits; poultry covers chickens, turkeys, ducks and geese. Process only means the plant processes these animals but slaughters none of them. Very small is FSIS's size category. A plant can count in more than one column.</p>`;
}
