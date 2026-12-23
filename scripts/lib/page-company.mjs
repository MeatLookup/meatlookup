// /company/ (index) and /company/<slug>/ pages: active plants grouped by the company name on their USDA grant
// (scripts/lib/companies.mjs). Pages only for names with COMPANY_PAGE_MIN or more plants. Returns page specs for
// build-site's page(url, spec): [{ url, title, description, crumbs, jsonld, body }].
// Input: d.facilities (else data/out/facilities.json) and d.SITE (absolute URLs in JSON-LD; else site.config.json).
import { p, readJSON, esc, loadConfig } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { groupCompanies, COMPANY_PAGE_MIN } from './companies.mjs';

const num = (n) => n.toLocaleString('en-US');
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
const row = ({ url, title, sub = '', val = null }) => `<a class="row" href="${esc(url)}"><span class="row-main"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>${val != null ? `<span class="row-val">${num(val)}</span>` : ''}${chev()}</a>`;

const NOTE = 'Grouped by the company name on each USDA grant of inspection, with spellings of the same name counted together. It is not parent ownership: USDA\'s directory does not say who owns a plant, so a plant run by a related company under another name is not listed here.';

export function companyPages(d = {}) {
  const facilities = d.facilities ?? readJSON(p('data', 'out', 'facilities.json'));
  const SITE = (d.SITE ?? loadConfig().siteUrl).replace(/\/$/, '');
  const groups = (d.companies ?? groupCompanies(facilities)).filter((g) => g.hasPage);
  if (!groups.length) return [];
  const pages = [];
  const stateCount = new Map();
  for (const f of facilities) stateCount.set(f.stateSlug, (stateCount.get(f.stateSlug) ?? 0) + 1);

  pages.push({
    url: '/company/',
    title: 'Companies With the Most USDA-Inspected Plants',
    description: `The ${num(groups.length)} company names with ${COMPANY_PAGE_MIN} or more active USDA-inspected plants, by the name on each grant of inspection, with each plant listed by state.`,
    crumbs: [{ name: 'Companies', url: '/company/' }],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Companies by number of USDA-inspected plants', numberOfItems: groups.length, itemListElement: groups.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: SITE + g.url })) }],
    body: `<div class="pg-head"><h1>Companies by number of plants</h1><p class="pg-sub">Company names with ${COMPANY_PAGE_MIN} or more active USDA-inspected plants: ${num(groups.length)} names, ${num(groups.reduce((s, g) => s + g.plants.length, 0))} plants.</p></div>
<div class="notice">${icon('info')}<p>${esc(NOTE)}</p></div>
<h2 class="sec-h">By company name on USDA grants</h2>
<div class="group">${groups.map((g) => row({ url: g.url, title: g.name, sub: `${plural(g.states.length, 'state')} · ${num(g.makers)} slaughter or process`, val: g.plants.length })).join('')}</div>
<p class="group-foot">Names with fewer than ${COMPANY_PAGE_MIN} plants have no page here; find them with the <a href="/">lookup</a> or on their <a href="/state/">state page</a>.</p>`,
  });

  for (const g of groups) {
    const n = g.plants.length;
    const byState = new Map();
    for (const f of g.plants) {
      if (!byState.has(f.stateName)) byState.set(f.stateName, []);
      byState.get(f.stateName).push(f);
    }
    const states = [...byState].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const large = g.plants.filter((f) => f.size === 'Large').length;
    const tiles = [[n, n === 1 ? 'plant' : 'plants'], [g.states.length, g.states.length === 1 ? 'state' : 'states'], [g.makers, 'slaughter or process'], [large, 'large (500+ staff)']];
    const sections = states.map(([stateName, list]) => `<h2 class="sec-h">${esc(stateName)} · ${num(list.length)}</h2>
<div class="group">${list.map((f) => row({ url: f.url, title: [f.city, f.state].filter(Boolean).join(', '), sub: [f.primary, f.company, f.size].filter(Boolean).join(' · ') })).join('')}${row({ url: `/state/${list[0].stateSlug}/`, title: `All USDA plants in ${stateName}`, val: stateCount.get(list[0].stateSlug) })}</div>`).join('\n');
    pages.push({
      url: g.url,
      title: `${g.name}: ${plural(n, 'USDA-Inspected Plant')}`,
      description: `The ${plural(n, 'active USDA-inspected plant')} under the company name ${g.name} on USDA grants of inspection, in ${plural(g.states.length, 'state')}, with EST numbers and towns.`,
      crumbs: [{ name: 'Companies', url: '/company/' }, { name: g.name, url: g.url }],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${g.name} USDA-inspected plants`, numberOfItems: n, itemListElement: g.plants.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: `${f.company}, ${[f.city, f.state].filter(Boolean).join(', ')}`, url: SITE + f.url })) }],
      body: `<div class="pg-head"><h1>${esc(g.name)}</h1><p class="pg-sub">${plural(n, 'active USDA-inspected plant')} in ${plural(g.states.length, 'state')} under this company name.</p></div>
<div class="notice">${icon('info')}<p>${esc(NOTE)}</p></div>
<div class="tiles" role="list">${tiles.map(([v, l]) => `<div class="tile" role="listitem"><b>${num(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
${sections}
<h2 class="sec-h">Names on the USDA grants</h2>
<div class="group group-pad"><p>${g.spellings.map(esc).join('; ')}</p></div>
<p class="group-foot">"Slaughter or process" counts plants FSIS lists for slaughter or processing; the others hold grants for storage, freezing, export certification or species testing. Active plants only. <a href="/#leaderboard">Who owns the most plants</a> · <a href="/company/">All companies</a></p>`,
    });
  }
  return pages;
}
