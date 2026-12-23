// Home section "Who owns the most plants" (owner plan part 6): active plants counted by the company name on their
// USDA grant, spellings merged by scripts/lib/companies.mjs + data/company-aliases.json. Top 20 with a bar each.
// Input: d.facilities (the array page-home already has); without it, reads data/out/facilities.json.
import { p, readJSON, esc } from '../util.mjs';
import { chev } from '../icons.mjs';
import { groupCompanies, COMPANY_PAGE_MIN } from '../companies.mjs';

const TOP = 20;

export function leaderboardSection(d = {}) {
  const facilities = d.facilities ?? readJSON(p('data', 'out', 'facilities.json'));
  const groups = d.companies ?? groupCompanies(facilities);
  const top = groups.slice(0, TOP);
  if (!top.length) return '';
  const num = (n) => n.toLocaleString('en-US');
  const max = top[0].plants.length;
  const last = top[top.length - 1].plants.length;
  const tiedOut = groups.slice(TOP).filter((g) => g.plants.length === last).length;
  const withPages = groups.filter((g) => g.hasPage).length;

  const rows = top.map((g, i) => {
    const n = g.plants.length;
    const sub = `${g.states.length === 1 ? '1 state' : `${num(g.states.length)} states`} · ${num(g.makers)} slaughter or process`;
    return `<li><a class="row lb-row" href="${g.url}"><span class="lb-rank" aria-hidden="true">${i + 1}</span><span class="row-main"><span class="row-title">${esc(g.name)}</span><span class="row-sub">${sub}</span><span class="lb-bar" aria-hidden="true"><span style="width:${Math.max(2, Math.round((n / max) * 100))}%"></span></span></span><span class="row-val"><span class="sr-only">Rank ${i + 1}, </span>${num(n)}<span class="sr-only"> plants</span></span>${chev()}</a></li>`;
  }).join('');

  return `<section class="hs hs-leaderboard" id="leaderboard">
<h2 class="sec-h">Who owns the most plants</h2>
<p class="lb-label">By company name on USDA grants</p>
<ol class="group lb-list">${rows}</ol>
<p class="group-foot">Active USDA-inspected plants per company name, with spellings of the same name counted together (Tyson Foods and Tyson Fresh Meats, for example). This is the name on each grant of inspection, not parent ownership: a plant owned by another company counts under its own grant name. Cold storage companies rank high because their warehouses hold USDA grants for freezing, export checks and species testing; the line under each name says how many of its plants slaughter or process.${tiedOut ? ` ${num(tiedOut)} more ${tiedOut === 1 ? 'name also has' : 'names also have'} ${num(last)} plants.` : ''} <a href="/company/">All ${num(withPages)} companies with ${COMPANY_PAGE_MIN} or more plants</a>.</p>
</section>`;
}
