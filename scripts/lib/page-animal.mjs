// /animal/ and /animal/<slug>/ ("Plants by animal", 2026-12-23). The home "Plants by animal" cards link here.
// One national page per animal group the home section shows (beef, pork, chicken, turkey, lamb, goat, duck, bison):
// hero with the owner's painting and a white card, national counts, then every state and territory with at least
// one such plant, linked to /state/<state>/<animal>/. Same definitions as the state + animal list pages: a plant
// counts when its slaughter or processing groups (FSIS species, past 360 days) include the animal; "slaughter" =
// slaughters it; "processing only" = processes it and does not slaughter it. Active plants only.
// Eggs and catfish are FSIS species, not animal groups: no state lists, so no page (hub cards as on the home page).
// CSS: static/css/lay-animal.css (body.lay-an, prefix an-), sort buttons: static/js/animal.js.
import { esc } from './util.mjs';
import { STATES, stateSlug } from './states.mjs';
import { ANIMAL_ART, cardImg } from './art.mjs';
import { chev } from './icons.mjs';

const num = (n) => Number(n).toLocaleString('en-US');
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
// Home section order and names (scripts/lib/home/animals.mjs); only these get a page.
export const ANIMAL_PAGES = ['beef', 'pork', 'chicken', 'turkey', 'lamb', 'goat', 'duck', 'bison'];
const HUB_ORDER = ['beef', 'pork', 'chicken', 'turkey', 'eggs', 'lamb', 'goat', 'duck', 'bison', 'catfish'];
const NAME = { lamb: 'Lamb', duck: 'Duck & goose', eggs: 'Eggs', catfish: 'Catfish' };
const SPECIES = { eggs: /^egg products$/i, catfish: /siluriform/i };
const HUB_LINK = { eggs: '/help/est-prefixes/' };
// H1 wording per animal ("Chicken processors by state").
const H1 = { lamb: 'Lamb and sheep', duck: 'Duck and goose' };

const crumbsHtml = (steps) => `<nav class="crumbs an-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>${steps.map((s, i) => `<li>${i === steps.length - 1 ? `<span aria-current="page">${esc(s.name)}</span>` : `<a href="${s.url}">${esc(s.name)}</a>`}</li>`).join('')}</ol></nav>`;

function heroImg(file, alt, pos) {
  const src = (w) => `${file}-${w}.webp`;
  return `<img class="an-hero-img" src="${src(1344)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="${esc(alt)}"${pos ? ` style="object-position:${pos}"` : ''} fetchpriority="high" decoding="async">`;
}

export function animalPages({ facilities, GROUPS }) {
  const groupBySlug = Object.fromEntries(GROUPS.map((g) => [g.slug, g]));
  const has = (f, k) => f.animals.slaughter.includes(k) || f.animals.processing.includes(k);
  const countOf = (k) => (SPECIES[k]
    ? facilities.filter((f) => [...f.slaughter, ...f.processing].some((s) => SPECIES[k].test(s.label))).length
    : facilities.filter((f) => has(f, k)).length);
  const pages = [];
  const hubCrumb = { name: 'Plants by animal', url: '/animal/' };

  for (const k of ANIMAL_PAGES) {
    const g = groupBySlug[k];
    const art = ANIMAL_ART[k];
    if (!g || !art) continue;
    const all = facilities.filter((f) => has(f, k));
    if (!all.length) continue;
    const nS = all.filter((f) => f.animals.slaughter.includes(k)).length;
    const nP = all.length - nS;
    // Same state set as the state + animal pages (build-site.mjs: states in STATES with at least one such plant).
    const rows = Object.keys(STATES).map((st) => {
      const list = all.filter((f) => f.state === st);
      if (!list.length) return null;
      const s = list.filter((f) => f.animals.slaughter.includes(k)).length;
      return { st, name: STATES[st], url: `/state/${stateSlug(st)}/${k}/`, n: list.length, s, p: list.length - s };
    }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    const top = [...rows].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 3);
    const title = `${H1[k] ?? g.label} processors by state`;
    const url = `/animal/${k}/`;
    const lname = g.label.toLowerCase();
    const hero = `<section class="an-hero">
${heroImg(`/img/animals/${art.file}`, art.alt, art.pos)}
<div class="an-card">
${crumbsHtml([hubCrumb, { name: NAME[k] ?? g.label, url }])}
<p class="an-total">FSIS · ${plural(all.length, 'plant')}</p>
<h1>${esc(title)}</h1>
<p class="an-lede">${plural(all.length, 'USDA-inspected plant')} slaughtered or processed ${esc(lname)} in the past 360 days: ${num(nS)} slaughter ${esc(g.noun)} and ${num(nP)} process ${esc(lname)} only. They are in ${plural(rows.length, 'state or territory', 'states and territories')}. Pick one to see every plant, smallest first, with phone numbers.</p>
<ul class="an-stats" aria-label="${esc(g.label)} plant numbers">
<li><b>${num(all.length)}</b><span>plants</span></li>
<li><b>${num(nS)}</b><span>slaughter</span></li>
<li><b>${num(nP)}</b><span>processing only</span></li>
<li><b>${num(rows.length)}</b><span>states and territories</span></li>
</ul>
</div>
</section>`;
    const tr = (r) => `<tr data-name="${esc(r.name)}" data-n="${r.n}">
<th scope="row"><a href="${r.url}">${esc(r.name)}</a><span class="an-sub">${num(r.s)} slaughter · ${num(r.p)} processing only</span></th>
<td class="an-n">${num(r.n)}<span class="an-unit"> ${r.n === 1 ? 'plant' : 'plants'}</span></td>
<td class="an-c">${num(r.s)}</td>
<td class="an-c">${num(r.p)}</td>
<td class="an-go" aria-hidden="true">${chev()}</td>
</tr>`;
    const table = `<section class="an-list" aria-labelledby="an-states">
<div class="an-lhead">
<h2 id="an-states">${esc(g.label)} plants in each state</h2>
<div class="an-sort an-js" role="group" aria-label="Sort states"><button type="button" class="an-sb" data-sort="name" aria-pressed="true">A to Z</button><button type="button" class="an-sb" data-sort="n" aria-pressed="false">Most plants</button></div>
</div>
<div class="an-wrap"><table class="an-tbl">
<caption class="sr-only">USDA-inspected ${esc(lname)} plants by state and territory</caption>
<thead><tr><th scope="col">State or territory</th><th scope="col" class="an-n">Plants</th><th scope="col" class="an-c">Slaughter</th><th scope="col" class="an-c">Processing only</th><th class="an-go"><span class="sr-only">Open</span></th></tr></thead>
<tbody id="an-rows">
${rows.map(tr).join('\n')}
</tbody></table></div>
<p class="an-foot">Counts are active plants that slaughtered or processed ${esc(lname)} in the past 360 days, from the FSIS MPI directory and supplement. A plant counts in the state of its address. Most plants: ${top.map((r) => `${esc(r.name)} (${num(r.n)})`).join(', ')}.</p>
</section>`;
    const more = `<section class="an-more" aria-label="More ways to find a plant">
<a class="an-link" href="/?animal=${k}#finder"><span>Find ${esc(lname)} plants near you</span>${chev()}</a>
<a class="an-link" href="/state/"><span>All processors by state</span>${chev()}</a>
<a class="an-link" href="/animal/"><span>Other animals</span>${chev()}</a>
</section>
<p class="an-fine">Plants are listed as FSIS records them; a plant can stop taking outside animals before FSIS updates its files. Call to check availability and prices.</p>`;
    pages.push({
      url, title: `USDA ${g.label} Processors by State (${num(all.length)})`,
      description: `${num(all.length)} USDA-inspected ${lname} plants in ${rows.length} states and territories: ${num(nS)} slaughter ${g.noun}, ${num(nP)} process only. Counts per state, linked to each state's list with phone numbers.`,
      crumbs: [hubCrumb, { name: NAME[k] ?? g.label, url }],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `USDA ${lname} processors by state`, numberOfItems: rows.length, itemListElement: rows.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: `${g.label} processors in ${r.name}`, url: r.url })) }],
      body: `<div class="an">${hero}${table}${more}</div>`,
    });
  }

  // ----- hub /animal/ -----
  const cards = HUB_ORDER.map((k) => {
    const g = groupBySlug[k];
    const url = ANIMAL_PAGES.includes(k) && pages.some((p) => p.url === `/animal/${k}/`) ? `/animal/${k}/` : (HUB_LINK[k] ?? null);
    const inner = `${cardImg(k)}<span class="an-cname">${esc(NAME[k] ?? g?.label ?? k)}</span><span class="an-cn">${plural(countOf(k), 'plant')}</span>`;
    return `<li>${url ? `<a class="an-acard" href="${url}">${inner}</a>` : `<div class="an-acard">${inner}</div>`}</li>`;
  }).join('');
  const hubHero = `<section class="an-hero an-hero-hub">
${heroImg('/img/scenes/farm', 'Watercolor painting of a red barn and silo with cows grazing at sunset', '50% 55%')}
<div class="an-card">
${crumbsHtml([hubCrumb])}
<h1>Plants by animal</h1>
<p class="an-lede">${plural(facilities.length, 'USDA-inspected plant')} in this data. Pick an animal to see how many plants slaughter or process it in each state, then open a state's list for names and phone numbers.</p>
</div>
</section>`;
  pages.push({
    url: '/animal/',
    title: 'USDA Meat & Poultry Processors by Animal',
    description: 'USDA-inspected plants that slaughter or process beef, pork, chicken, turkey, lamb, goat, duck and goose, and bison, counted by state.',
    crumbs: [hubCrumb],
    body: `<div class="an">${hubHero}<section class="an-hub" aria-labelledby="an-hub-h"><h2 class="an-h2" id="an-hub-h">Animals</h2><ul class="an-cards">${cards}</ul>
<p class="an-foot">A plant counts once for each animal it slaughtered or processed in the past 360 days. Eggs: plants FSIS lists for egg products; they open the help page on EST letters (egg plants carry G numbers). Catfish: plants FSIS lists for catfish (Siluriformes); there is no catfish page yet.</p></section>
<section class="an-more" aria-label="More ways to find a plant"><a class="an-link" href="/#finder"><span>Find plants near you</span>${chev()}</a><a class="an-link" href="/state/"><span>All processors by state</span>${chev()}</a></section></div>`,
  });
  return pages;
}
