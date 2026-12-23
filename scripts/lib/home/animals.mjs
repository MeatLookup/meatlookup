// Home: animal cards under the numbers (owner's hero redesign, 2026-12-23). Each card is the owner's watercolour,
// the name and a plant count from data/out. Animals count like the meatmap rows (slaughter or process the group)
// and link to their national page /animal/<slug>/ (scripts/lib/page-animal.mjs, same ANIMAL_PAGES order).
// Eggs and catfish cards were removed 2026-12-23 (owner); their paintings stay for facility species rows.
import { esc } from '../util.mjs';
import { cardImg } from '../art.mjs';
import { ANIMAL_PAGES } from '../page-animal.mjs';

const num = (n) => n.toLocaleString('en-US');
const NAME = { lamb: 'Lamb', duck: 'Duck & goose' };

export function animalsSection(d) {
  const { facilities, GROUPS } = d;
  const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.slug, g.label]));
  const count = (k) => facilities.filter((f) => f.animals.slaughter.includes(k) || f.animals.processing.includes(k)).length;
  const cards = ANIMAL_PAGES.filter((k) => count(k) > 0).map((k) => {
    const inner = `${cardImg(k)}<span class="ha-name">${esc(NAME[k] ?? groupLabel[k] ?? k)}</span><span class="ha-n">${num(count(k))} plants</span>`;
    return `<li><a class="ha-card" href="/animal/${k}/">${inner}</a></li>`;
  }).join('');
  return `<section class="hs hs-animals" id="animals"><h2 class="sec-h">Plants by animal</h2>
<ul class="ha-row">${cards}</ul>
<p class="group-foot">USDA plants that slaughter or process each animal; a plant counts once for each animal it handles.</p></section>`;
}
