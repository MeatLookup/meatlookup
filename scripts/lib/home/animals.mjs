// Home: animal cards under the numbers (owner's hero redesign, 2026-12-23). Each card is the owner's watercolour,
// the name and a plant count from data/out. Group animals count like the meatmap rows (slaughter or process the
// group) and link to their national page /animal/<slug>/ (scripts/lib/page-animal.mjs). Eggs and catfish are FSIS species, not animal groups: a plant counts when
// its slaughter or processing species list has "Egg products" / "Catfish (Siluriformes)" (the same rows the
// facility page shows). Eggs link to the EST letters help (egg plants carry G numbers); catfish has no page, no link.
import { esc } from '../util.mjs';
import { cardImg } from '../art.mjs';

const num = (n) => n.toLocaleString('en-US');
const ORDER = ['beef', 'pork', 'chicken', 'turkey', 'eggs', 'lamb', 'goat', 'duck', 'bison', 'catfish'];
const NAME = { lamb: 'Lamb', duck: 'Duck & goose', eggs: 'Eggs', catfish: 'Catfish' };
const SPECIES = { eggs: /^egg products$/i, catfish: /siluriform/i };
const LINK = { eggs: '/help/est-prefixes/' };

export function animalsSection(d) {
  const { facilities, GROUPS } = d;
  const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.slug, g.label]));
  const count = (k) => (SPECIES[k]
    ? facilities.filter((f) => [...f.slaughter, ...f.processing].some((s) => SPECIES[k].test(s.label))).length
    : facilities.filter((f) => f.animals.slaughter.includes(k) || f.animals.processing.includes(k)).length);
  const cards = ORDER.map((k) => {
    const url = LINK[k] ?? (SPECIES[k] ? null : `/animal/${k}/`);
    const inner = `${cardImg(k)}<span class="ha-name">${esc(NAME[k] ?? groupLabel[k] ?? k)}</span><span class="ha-n">${num(count(k))} plants</span>`;
    return `<li>${url ? `<a class="ha-card" href="${url}">${inner}</a>` : `<div class="ha-card">${inner}</div>`}</li>`;
  }).join('');
  return `<section class="hs hs-animals" id="animals"><h2 class="sec-h">Plants by animal</h2>
<ul class="ha-row">${cards}</ul>
<p class="group-foot">USDA plants that slaughter or process each animal; a plant counts once for each animal it handles. Eggs: plants FSIS lists for egg products. Catfish: plants FSIS lists for catfish (Siluriformes).</p></section>`;
}
