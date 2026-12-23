// Owner's paintings (static/img/animals/, made by scripts/animal-images.py). See CLAUDE.md "Animal paintings".
// Banners carry a plain alt; thumbnails sit next to a text label, so they are decorative (alt="").
import fs from 'node:fs';
import { esc } from './util.mjs';

const DIR = '/img/animals';
// Animals with a page texture (static/img/tex/<slug>.svg, made by scripts/textures.py; CSS in pages.css).
export const ANIMAL_TEX = new Set(['beef', 'pork', 'lamb', 'goat', 'bison', 'chicken', 'turkey', 'duck']);
// Animal group slug (data/aliases.json groups) -> painting. pos = object-position for the 3:1 desktop crop.
export const ANIMAL_ART = {
  beef: { file: 'cattle', alt: 'Watercolour of three cows in a grassy field', pos: '50% 40%' },
  pork: { file: 'pigs', alt: 'Watercolour of three piglets in the grass', pos: '50% 45%' },
  lamb: { file: 'sheep', alt: 'Watercolour of three sheep grazing in a field', pos: '50% 80%' },
  goat: { file: 'goats', alt: 'Watercolour of three white goats in a field', pos: '50% 45%' },
  bison: { file: 'bison', alt: 'Watercolour of three bison grazing on a prairie', pos: '50% 60%' },
  chicken: { file: 'chickens', alt: 'Watercolour of three chickens in a meadow', pos: '50% 50%' },
  turkey: { file: 'turkeys', alt: 'Watercolour of three turkeys in a field', pos: '50% 45%' },
  duck: { file: 'geese', alt: 'Watercolour of three white geese in a pond', pos: '50% 55%' },
};
// Thumbnails only (no banner): non-group species rows on facility pages.
const THUMB_ONLY = { eggs: 'hen-eggs', catfish: 'catfish' };

const thumbFile = (key) => ANIMAL_ART[key]?.file ?? THUMB_ONLY[key] ?? null;

// 48px rounded tile for an animal row (12px radius, .ath): the home card crop (4:3, covered to a square), 128x96 for
// 1x/2x screens and the 320x240 card for 3x. Decorative: every row names the animal in its text. null when there
// is no painting (callers draw animalTile instead).
export function thumbImg(key, cls = 'row-ico ath') {
  const f = thumbFile(key);
  return f ? `<img class="${cls}" src="${DIR}/${f}-card-128.webp" srcset="${DIR}/${f}-card-128.webp 128w, ${DIR}/${f}-card.webp 320w" sizes="64px" width="48" height="48" alt="" loading="lazy" decoding="async">` : null;
}

// Same tile for an animal with no painting (rabbit): its first letter on a colour.
export const animalTile = (color, letter) => `<span class="row-ico ath ath-l" style="background:${color}" aria-hidden="true">${esc(letter)}</span>`;

// Facility species rows: the group slug, or the two non-group species that have a painting.
export function speciesArtKey(group, label = '') {
  if (group) return ANIMAL_ART[group] ? group : null;
  if (/egg/i.test(label)) return 'eggs';
  if (/catfish|siluriform/i.test(label)) return 'catfish';
  return null;
}

const SIZES = '(min-width: 900px) 900px, calc(100vw - 32px)';

// Top-of-page banner for an animal (5:2 strip, 3:1 from 900px). Eager + high priority: it is the page's first image.
export function animalBanner(slug) {
  const a = ANIMAL_ART[slug];
  if (!a) return '';
  const src = (w) => `${DIR}/${a.file}-${w}.webp`;
  return `<figure class="art-banner"><img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="${SIZES}" width="1344" height="538" alt="${esc(a.alt)}" style="object-position:${a.pos}" fetchpriority="high" decoding="async"></figure>`;
}

// Farm land banner (4:1 strip). Not a real US place: never caption it as one. First image of the page: high priority.
export function farmBanner() {
  const src = (w) => `${DIR}/farmland-${w}.webp`;
  return `<figure class="art-banner art-farm"><img src="${src(1600)}" srcset="${src(800)} 800w, ${src(1600)} 1600w" sizes="${SIZES}" width="1600" height="400" alt="Green farm fields beside a river at sunrise" fetchpriority="high" decoding="async"></figure>`;
}

// Per-state banner: the owner's painting of that state when static/img/states/<slug>-800.webp and -1280.webp exist
// (made by scripts/state-images.py), else the farm land banner. Adding a state = dropping its two files in (plus an
// alt line below; without one the alt is a generic "Watercolor of a farm landscape in <State>").
const STATE_DIR = new URL('../../static/img/states/', import.meta.url);
const STATE_ALT = {
  alabama: 'Watercolor of a white farmhouse with chickens and planted rows in Alabama',
  alaska: 'Watercolor of a log cabin with a blue roof and caribou in a meadow below snowy peaks and a glacier in Alaska',
  arizona: 'Watercolor of saguaro cactus, a windmill and a small ranch house below red cliffs in Arizona',
  arkansas: 'Watercolor of a red barn and farmhouse beside a pond in Arkansas',
  california: 'Watercolor of a farmhouse with a red tile roof and golden hills in California',
  colorado: 'Watercolor of a ranch house and wooden barns below snowy peaks in Colorado',
  connecticut: 'Watercolor of a white farmhouse, a church steeple and autumn trees in Connecticut',
  delaware: 'Watercolor of a farmhouse on a green rise above a pond in Delaware',
  florida: 'Watercolor of a white farmhouse among palms and orange trees with egrets beside a pond in Florida',
  georgia: 'Watercolor of a white farmhouse on a dirt road with blossoming peach trees in Georgia',
  hawaii: 'Watercolor of a white farmhouse above the ocean with palm trees in Hawaii',
  idaho: 'Watercolor of green crop fields and a white barn below mountains in Idaho',
  illinois: 'Watercolor of a red barn, a silo and a white farmhouse beyond a cornfield in Illinois',
  indiana: 'Watercolor of a round red barn beyond a cornfield in Indiana',
  iowa: 'Watercolor of a red barn, silos and a white farmhouse above a cornfield in Iowa',
  kansas: 'Watercolor of a white farmhouse, a grain elevator and a cow beside a wheat field in Kansas',
  kentucky: 'Watercolor of a barn on rolling green pastures with wooden fences in Kentucky',
  louisiana: 'Watercolor of a white house among oak trees beside a lily pond in Louisiana',
  maine: 'Watercolor of a lighthouse and white houses with red roofs above a harbor in Maine',
  maryland: 'Watercolor of a brick farmhouse on a dirt lane above a bay with sailboats in Maryland',
  massachusetts: 'Watercolor of a white colonial house among autumn trees above a stone wall and a gate in Massachusetts',
  michigan: 'Watercolor of a red barn beside blossoming trees and a pond with grazing cows in Michigan',
  minnesota: 'Watercolor of a red barn and a lake framed by birch trees in Minnesota',
  mississippi: 'Watercolor of a white farmhouse with a rusty tin roof beyond cotton rows and a pond in Mississippi',
  missouri: 'Watercolor of a farmhouse and a red barn on rolling green hills with grazing cattle in Missouri',
  montana: 'Watercolor of a log cabin on a wildflower prairie with bison below rugged mountains in Montana',
  nebraska: 'Watercolor of a white farmhouse and a windmill on the open plains in Nebraska',
  nevada: 'Watercolor of a white ranch house with wooden corrals and sagebrush below mountains in Nevada',
  'new-hampshire': 'Watercolor of a covered bridge and a white farmhouse among autumn trees in New Hampshire',
  'new-jersey': 'Watercolor of a stone farmhouse behind rows of vegetables and chickens in New Jersey',
  'new-mexico': 'Watercolor of an adobe house with red chiles and cactus below a red mesa in New Mexico',
  'new-york': 'Watercolor of a white farmhouse and a silo among apple orchards below green mountains in New York',
  'north-carolina': 'Watercolor of a white farmhouse with a red roof among wooded hills and garden rows in North Carolina',
  'north-dakota': 'Watercolor of a white farmhouse beyond a wide field of sunflowers in North Dakota',
  ohio: 'Watercolor of a red barn with a painted star and pigs on a green hillside in Ohio',
  oklahoma: 'Watercolor of a white farmhouse with a red roof and a windmill on the open prairie in Oklahoma',
  oregon: 'Watercolor of a weathered wooden barn below forested hills in Oregon',
  pennsylvania: 'Watercolor of a stone barn, a silo and grazing cows on a green hillside in Pennsylvania',
  'rhode-island': 'Watercolor of a shingled cottage above the sea with a sailboat and grazing cows in Rhode Island',
  'south-carolina': 'Watercolor of a white farmhouse with a wide porch under spreading oak trees in South Carolina',
  'south-dakota': 'Watercolor of bison grazing near a red barn below dark wooded hills at sunset in South Dakota',
  tennessee: 'Watercolor of a log cabin among wildflowers and rolling green hills in Tennessee',
  texas: 'Watercolor of a white farmhouse, a windmill and a longhorn steer at dusk in Texas',
  utah: 'Watercolor of a red brick farmhouse below towering red rock buttes in Utah',
  vermont: 'Watercolor of a red barn and a white farmhouse on a hill among autumn maples in Vermont',
  virginia: 'Watercolor of a brick manor house behind a white fence among rolling hills in Virginia',
  washington: 'Watercolor of a weathered barn and grazing cows below a snowy volcano in Washington',
  'west-virginia': 'Watercolor of a wooden cabin in a green mountain valley with grazing cattle and sheep in West Virginia',
  wisconsin: 'Watercolor of red barns, blue silos and a white farmhouse on rolling green fields in Wisconsin',
  wyoming: 'Watercolor of a log ranch house and an antler gate with bison below jagged mountains in Wyoming',
};
// Desktop crop (4:1 box over the 3:1 strip, so phones show the whole strip and ignore it): object-position per state.
const STATE_POS = { oklahoma: '50% 100%' };
const hasStateArt = (slug) => [800, 1280].every((w) => fs.existsSync(new URL(`${slug}-${w}.webp`, STATE_DIR)));
export function stateBanner(slug, name) {
  if (!hasStateArt(slug)) return farmBanner();
  const src = (w) => `/img/states/${slug}-${w}.webp`;
  const alt = STATE_ALT[slug] ?? `Watercolor of a farm landscape in ${name}`;
  return `<figure class="art-banner art-farm"><img src="${src(1280)}" srcset="${src(800)} 800w, ${src(1280)} 1280w" sizes="${SIZES}" width="1280" height="427" alt="${esc(alt)}"${STATE_POS[slug] ? ` style="object-position:${STATE_POS[slug]}"` : ''} fetchpriority="high" decoding="async"></figure>`;
}

// Home hero: the owner's field watercolour (1680x720), full width behind the headline and search. The page's first
// image: eager, high priority. Text sits on the sky, so the crop keeps the top (object-position in home-hero.css).
export function heroImg() {
  const src = (w) => `/img/hero-field-${w}.webp`;
  return `<img class="hero-img" src="${src(1200)}" srcset="${src(1200)} 1200w, ${src(1680)} 1680w" sizes="(min-width: 900px) calc(100vw - 248px), 100vw" width="1680" height="720" alt="Watercolor painting of a red barn and green fields with grazing cows" fetchpriority="high" decoding="async">`;
}

// Home animal cards: 320x240 crops (<file>-card.webp). Lazy, with width/height so nothing shifts.
const CARD_ALT = {
  cattle: 'Watercolor painting of three cows in a grassy field', pigs: 'Watercolor painting of three piglets in the grass',
  chickens: 'Watercolor painting of three chickens in a meadow', turkeys: 'Watercolor painting of three turkeys in a field',
  'hen-eggs': 'Watercolor painting of a hen beside a basket of eggs', sheep: 'Watercolor painting of sheep grazing in a field',
  goats: 'Watercolor painting of three white goats in a field', geese: 'Watercolor painting of white geese in a pond',
  bison: 'Watercolor painting of bison grazing on a prairie', catfish: 'Watercolor painting of catfish swimming underwater',
};
export function cardImg(key) {
  const f = thumbFile(key);
  return f ? `<img src="${DIR}/${f}-card.webp" width="320" height="240" alt="${esc(CARD_ALT[f])}" loading="lazy" decoding="async">` : '';
}

// /saved/ empty state: the calm pasture, decorative.
export function pastureImg() {
  return `<img class="art-saved" src="${DIR}/pasture-480.webp" width="480" height="240" alt="" loading="lazy" decoding="async">`;
}

// Scene paintings (static/img/scenes/, made by scripts/scene-images.py): 5:2 strips, 3:1 from 900px like the
// animal banners. Illustrations, not real places or plants: never caption them as one.
const SCENES = {
  farm: { alt: 'Watercolor painting of a red barn and silo with cows grazing at sunset', pos: '50% 55%' },
  processing: { alt: 'Watercolor painting of a bright processing room with workers in hairnets at steel tables', pos: '50% 60%' },
  butcher: { alt: 'Watercolor painting of a butcher counter with sausages in a glass case', pos: '50% 70%' },
  family: { alt: 'Watercolor painting of a family sharing a meal at an outdoor table', pos: '50% 40%' },
  port: { alt: 'Watercolor of a container ship at a port with cranes and stacked shipping containers', pos: '50% 60%' },
  ribbon: { alt: 'Watercolor of a factory building wrapped in a big red ribbon and bow', pos: '50% 100%' },
  kitchen: { alt: 'Watercolor of a sunny kitchen with wrapped meat on a wooden island', pos: '50% 60%' },
};
// eager = the page's first image (help pages); home sections are further down, so lazy.
export function sceneBanner(name, eager = false) {
  const s = SCENES[name];
  if (!s) return '';
  const src = (w) => `/img/scenes/${name}-${w}.webp`;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<figure class="art-banner art-scene"><img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="${SIZES}" width="1344" height="538" alt="${esc(s.alt)}" style="object-position:${s.pos}" ${load} decoding="async"></figure>`;
}
