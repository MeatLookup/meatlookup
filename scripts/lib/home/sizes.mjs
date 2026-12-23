// Home section "Small vs big" (owner plan 6c): active plants by the MPI Directory `size` field, three numbers plus
// "not listed" (FSIS gives "N / A" or a blank for some plants), and one stacked bar. Definitions are FSIS's own,
// from docs/Data-Documentation-MPI-Directory-Documentation.pdf ("size"), quoted in the text below.
// Input: d.facilities (the array page-home already has); without it, reads data/out/facilities.json.
import { p, readJSON } from '../util.mjs';
import { chev } from '../icons.mjs';
import { sceneBanner } from '../art.mjs';

const KINDS = [
  { key: 'Very small', label: 'Very small', cls: 'sz-vs' },
  { key: 'Small', label: 'Small', cls: 'sz-s' },
  { key: 'Large', label: 'Large', cls: 'sz-l' },
  { key: null, label: 'Size not listed', cls: 'sz-na' },
];

export function sizesSection(d = {}) {
  const facilities = d.facilities ?? readJSON(p('data', 'out', 'facilities.json'));
  const total = facilities.length;
  if (!total) return '';
  const num = (n) => n.toLocaleString('en-US');
  const known = new Set(KINDS.map((k) => k.key).filter(Boolean));
  const parts = KINDS.map((k) => {
    const n = facilities.filter((f) => (k.key ? f.size === k.key : !known.has(f.size))).length;
    return { ...k, n, pct: Math.round((n / total) * 100) };
  }).filter((k) => k.n);
  const pctText = (k) => (k.pct < 1 ? 'under 1%' : `${k.pct}%`);

  return `<section class="hs hs-sizes" id="sizes">
<h2 class="sec-h">Small vs big</h2>
${sceneBanner('processing')}
<div class="group">
<div class="group-pad">
<div class="sz-tiles" role="list">${parts.map((k) => `<div class="sz-tile" role="listitem"><b>${num(k.n)}</b><span><i class="sz-key ${k.cls}" aria-hidden="true"></i>${k.label} · ${pctText(k)}</span></div>`).join('')}</div>
<div class="sz-bar" role="img" aria-label="${parts.map((k) => `${k.label} ${pctText(k)}`).join(', ')} of ${num(total)} plants">${parts.map((k) => `<span class="${k.cls}" style="flex-grow:${k.n}"></span>`).join('')}</div>
<p class="sz-note">These are USDA business-size categories by employees and sales, not pounds. FSIS defines Large as "500 or more employees", Small as "10 or more employees but fewer than 500 employees", and Very Small as "fewer than 10 employees or annual sales of less than $2.5 million". FSIS adds that size "does not correlate highly with production volume".</p>
</div>
<a class="row row-sep row-link" href="#finder"><span class="row-main"><span class="row-title">Need a small processor? Find one in your state.</span></span>${chev()}</a>
</div>
<p class="group-foot">All ${num(total)} active USDA-inspected plants in the latest FSIS directory, by its size field.${parts.some((k) => !k.key) ? ' "Size not listed" means FSIS shows N/A or leaves the size blank.' : ''}</p>
</section>`;
}
