// Home box "Lab-grown meat in America" (plan v3 section 6b) and the explainer also used on /cell-cultured/.
// Plants come from the supplement's four cell-cultured grant columns (meat/poultry x harvest/further process),
// parsed by build-data into f.cellGrants = [{ type, edited }]. `edited` is that grant's own
// "<column>_last_edit_date" (FSIS demographic documentation: the most recent date the grant was edited or
// changed), so it is labelled "Cell-cultured grant last changed", never "approved on". The plant's directory grant
// date is shown only as "Plant's USDA grant date" when that field is blank. On 2026-12-23 FSIS's file has the four
// columns but every value is blank: 0 plants, and the box says so.
// Usage: labgrownSection(d) with d = { facilities? }.
import { esc } from '../util.mjs';
import { STATES, stateSlug } from '../states.mjs';
import { usMap } from '../usmap.mjs';
import { mapData, plural, row, fmtLong } from './maputil.mjs';

// Facts checked 2026-12-23 on FDA's "Human Food Made with Cultured Animal Cells" page (fda.gov). Neutral, no opinion.
export const CELL_FDA_URL = 'https://www.fda.gov/food/food-ingredients-packaging/human-food-made-cultured-animal-cells';
export function cellExplainerHtml() {
  return `<p>Cell-cultured meat (also called lab-grown or cultivated meat) is food made by taking a small number of cells from a living animal and growing them in a controlled environment. For livestock and poultry, the FDA oversees collecting and growing the cells. USDA's Food Safety and Inspection Service takes over at harvest and oversees processing and labeling, under a grant of inspection. <a href="${CELL_FDA_URL}" rel="nofollow noopener" target="_blank">How FDA explains it</a>.</p>
<p>Some states restrict the sale of lab-grown meat. Check your state's laws.</p>`;
}

export const cellPlants = (facilities) => facilities.filter((f) => f.cellCultured).sort((a, b) => a.company.localeCompare(b.company));

export function labgrownSection(d) {
  const { facilities } = mapData(d);
  const cell = cellPlants(facilities);
  const byState = {};
  for (const f of cell) if (f.state) byState[f.state] = (byState[f.state] ?? 0) + 1;
  const dateOf = (f) => {
    const dates = (f.cellGrants ?? []).map((g) => g.edited).filter(Boolean).sort();
    if (dates.length) return `Cell-cultured grant last changed ${fmtLong(dates[dates.length - 1])}`;
    return f.grantDate ? `Plant's USDA grant date ${fmtLong(f.grantDate)}` : '';
  };
  const map = cell.length ? usMap({
    label: 'Map: states with a plant holding a cell-cultured grant',
    cls: 'usmap-small',
    tile: (code) => byState[code]
      ? { fill: '#b5452b', ink: '#fff', href: `/state/${stateSlug(code)}/`, name: `${STATES[code]}: ${plural(byState[code], 'plant')} with a cell-cultured grant` }
      : { name: `${STATES[code]}: none` },
  }) : '';
  const rows = cell.map((f) => row({
    url: f.url, title: f.company,
    sub: [[f.city, f.state].filter(Boolean).join(', '), (f.cellGrants ?? []).map((g) => g.type).join(', '), dateOf(f)].filter(Boolean).join(' · '),
  })).join('');
  return `<section class="hs hs-labgrown" id="labgrown">
<h2 class="sec-h">Lab-grown meat in America</h2>
<div class="group group-pad lg-card">
<p class="lg-count"><b>${cell.length}</b> ${cell.length === 1 ? 'plant has' : 'plants have'} a USDA grant for cell-cultured meat or poultry in this week's FSIS data.</p>
${cell.length ? `${map}<p class="lg-key"><span class="mm-sw" style="background:#b5452b" aria-hidden="true"></span>State with a plant that has a cell-cultured grant</p>` : '<p class="lg-none">FSIS\'s establishment data has columns for these grants, but no plant has one listed this week.</p>'}
${cellExplainerHtml()}
</div>
${rows ? `<div class="group">${rows}</div>` : ''}
<div class="group lg-more">${row({ url: '/cell-cultured/', title: 'Cell-cultured facilities', sub: 'The full list, updated weekly' })}</div>
</section>`;
}
