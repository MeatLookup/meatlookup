// Group active plants by the company name on their USDA grant of inspection (home leaderboard, /company/ pages).
// Spellings are merged in two steps: normalizeCompany() drops case, punctuation and legal suffixes (Inc., LLC, Co.,
// Corp., Company, Ltd. ...), then data/company-aliases.json joins hand-checked variants of the same company name
// (Tyson Foods + Tyson Fresh Meats). Parent ownership is never added: a plant counts under the name on its grant.
import { p, readJSON, slugify } from './util.mjs';

// Company pages exist only for names with at least this many active plants (fewer would be thin pages that repeat
// the facility page). The home leaderboard links only to names that have a page.
export const COMPANY_PAGE_MIN = 3;

const SUFFIX = /\b(inc|incorporated|llc|l l c|llp|lp|l p|ltd|limited|co|corp|corporation|company|the)\b/g;

export function normalizeCompany(name) {
  return String(name ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(SUFFIX, ' ').replace(/\s+/g, ' ').trim();
}

// Plants that make food (slaughter or process meat, poultry or egg products), as opposed to storage, freezing,
// export certification or species testing only.
const MAKES = /^(processes |slaughters |voluntary (processing|slaughter) |egg products$|voluntary egg products)/i;
export const makesFood = (f) => f.activities.some((a) => MAKES.test(a)) || f.animals.slaughter.length > 0 || f.animals.processing.length > 0;

// "Wayne Farms, LLC" -> "Wayne Farms": drop a trailing legal suffix for display (the exact grant spellings stay listed).
export function displayName(s) {
  let out = String(s).trim(), prev;
  do { prev = out; out = out.replace(/,?\s+(inc|llc|l\.l\.c|ltd|lp|l\.p|corp|incorporated)\.?,?$/i, '').replace(/,\s*(co|company)\.?$/i, '').trim(); } while (out !== prev);
  return out || String(s).trim();
}

// Returns every company group, most plants first: { name, slug, plants, states, spellings, makers, hasPage }.
export function groupCompanies(facilities, aliases = readJSON(p('data', 'company-aliases.json'))) {
  const aliasOf = new Map();
  for (const g of aliases.groups) for (const n of g.names) aliasOf.set(normalizeCompany(n), g.name);
  const groups = new Map();
  for (const f of facilities) {
    const key = normalizeCompany(f.company);
    if (!key) continue;
    const alias = aliasOf.get(key);
    const id = alias ? `alias:${alias}` : key;
    if (!groups.has(id)) groups.set(id, { alias, plants: [] });
    groups.get(id).plants.push(f);
  }
  const used = new Set();
  const out = [...groups.values()].map((g) => {
    const spell = {};
    for (const f of g.plants) spell[f.company] = (spell[f.company] ?? 0) + 1;
    const spellings = Object.entries(spell).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
    const name = g.alias ?? displayName(spellings[0]);
    return {
      name,
      plants: g.plants.sort((a, b) => a.stateName.localeCompare(b.stateName) || a.city.localeCompare(b.city) || a.primary.localeCompare(b.primary)),
      states: [...new Set(g.plants.map((f) => f.state))],
      spellings,
      makers: g.plants.filter(makesFood).length,
      baseSlug: slugify(normalizeCompany(name)) || 'company',
    };
  }).sort((a, b) => b.plants.length - a.plants.length || a.name.localeCompare(b.name));
  for (const g of out) {
    let slug = g.baseSlug, i = 2;
    while (used.has(slug)) slug = `${g.baseSlug}-${i++}`;
    used.add(slug);
    g.slug = slug;
    g.url = `/company/${slug}/`;
    g.hasPage = g.plants.length >= COMPANY_PAGE_MIN;
    delete g.baseSlug;
  }
  return out;
}
