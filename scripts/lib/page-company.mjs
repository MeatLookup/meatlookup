// /company/ (index) and /company/<slug>/ pages: active plants grouped by the company name on their USDA grant
// (scripts/lib/companies.mjs). Pages only for names with COMPANY_PAGE_MIN or more plants. Returns page specs for
// build-site's page(url, spec): [{ url, title, description, crumbs, jsonld, body }].
// Input: d.facilities (else data/out/facilities.json) and d.SITE (absolute URLs in JSON-LD; else site.config.json);
// for the v3 company pages also d.crumbTrail, d.groupLabel, d.allGroups and d.head (lay-state.css link) from
// build-site. Company pages (v3 2026-12-23, branch companyv3) reuse the list pages v3 blocks (page-list.mjs): the
// processing scene painting as hero (a generic illustration, not the company's plant), white card, filters, number
// cards, the plants table grouped by state, aside with the notice, CSV, print, grouping note and grant spellings.
import { p, readJSON, esc, loadConfig } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { groupCompanies, COMPANY_PAGE_MIN } from './companies.mjs';
import { listHero, listTools, listBlock } from './page-list.mjs';
import { sceneHero } from './art.mjs';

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

  const groupLabel = d.groupLabel ?? ((x) => x);
  const allGroups = d.allGroups ?? ((f) => [...new Set([...f.animals.slaughter, ...f.animals.processing])]);
  const crumbTrail = d.crumbTrail;
  for (const g of groups) {
    const n = g.plants.length;
    const byState = new Map();
    for (const f of g.plants) {
      if (!byState.has(f.stateName)) byState.set(f.stateName, []);
      byState.get(f.stateName).push(f);
    }
    // Grouped by state (most plants first): a company's plants span states, and "where are its plants" is what the
    // page answers; size is a chip on each row (a size band per state would split the list into tiny groups).
    const states = [...byState].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const list = states.flatMap(([, l]) => l);
    const large = g.plants.filter((f) => f.size === 'Large').length;
    const nS = g.plants.filter((f) => f.animals.slaughter.length).length;
    const nP = g.plants.filter((f) => !f.animals.slaughter.length && f.animals.processing.length).length;
    const nO = n - nS - nP;
    const animalCount = new Map();
    for (const f of g.plants) for (const a of allGroups(f)) animalCount.set(a, (animalCount.get(a) ?? 0) + 1);
    const animals = [...animalCount].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([a]) => groupLabel(a).toLowerCase());
    const andList = (l) => (l.length < 3 ? l.join(' and ') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
    const work = [nS && `${num(nS)} slaughter`, nP && `${num(nP)} process without slaughtering`, nO && `${num(nO)} list other work, such as storage, freezing or export certification`].filter(Boolean);
    const lede = `${plural(n, 'active USDA-inspected plant')} in ${plural(g.states.length, 'state')} ${n === 1 ? 'holds a grant' : 'hold grants'} under this company name: ${andList(work)}.${animals.length ? ` Animals on file: ${esc(andList(animals))}.` : ''}`;
    const crumbs = [{ name: 'Companies', url: '/company/' }, { name: g.name, url: g.url }];
    const groupsHtml = states.map(([stateName, l]) => ({
      list: l,
      headHtml: `<span class="bst">${esc(stateName)}</span><span class="bn">${plural(l.length, 'plant')}</span><span class="bnote"><a href="/state/${l[0].stateSlug}/">All ${num(stateCount.get(l[0].stateSlug))} USDA plants in ${esc(stateName)}</a></span>`,
    }));
    const asideExtra = `<h2 class="sec-h">How companies are grouped</h2>
<div class="group group-pad"><p>${esc(NOTE)}</p></div>
<h2 class="sec-h">Names on the USDA grants</h2>
<div class="group group-pad"><p>${g.spellings.map(esc).join('; ')}</p></div>
<p class="group-foot"><a href="/#leaderboard">Who owns the most plants</a> · <a href="/company/">All companies</a></p>`;
    pages.push({
      url: g.url,
      title: `${g.name}: ${plural(n, 'USDA-Inspected Plant')}`,
      description: `The ${plural(n, 'active USDA-inspected plant')} under the company name ${g.name} on USDA grants of inspection, in ${plural(g.states.length, 'state')}, with EST numbers and towns.`,
      crumbs,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${g.name} USDA-inspected plants`, numberOfItems: n, itemListElement: g.plants.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: `${f.company}, ${[f.city, f.state].filter(Boolean).join(', ')}`, url: SITE + f.url })) }],
      scripts: ['list.js'], head: d.head ?? '', bodyClass: 'lay-st lay-co',
      body: `${listHero({
        img: sceneHero('processing'),
        chip: `${plural(n, 'plant')} under USDA inspection`,
        crumbsHtml: crumbTrail ? crumbTrail(crumbs) : '',
        titleHtml: esc(g.name),
        ledeHtml: lede,
        toolsHtml: listTools(list),
        cards: [[g.states.length, g.states.length === 1 ? 'state' : 'states'], [nS, 'slaughter'], [nP, 'process only'], [large, 'large (500+ staff)']],
      })}
<div class="pp pp-list pp-sub pp-co" data-animal="company" data-state="${esc(g.name)}" data-st="" data-csv="${esc(g.slug)}-usda-plants.csv">
${listBlock({
        heading: `${esc(g.name)} · ${plural(n, 'plant')}`, caption: `${g.name} USDA-inspected plants`, list, ctx: { groupLabel, allGroups },
        groups: groupsHtml, withState: true, cityHead: 'City · State', order: 'by state', hideHead: true, toolsInHero: true, asideExtra,
        foot: `<p class="group-foot">Slaughter and processing are what FSIS recorded for each plant in the past 360 days; plants with neither hold grants for other work such as storage, freezing, export certification, egg products or species testing. Active plants only. Distance is a straight line from your location, which stays on this device.</p>`,
      })}
</div>`,
    });
  }
  return pages;
}
