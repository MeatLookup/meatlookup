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
// Rabbit (owner's painting, 2026-12-23) joins ANIMAL_ART only when all six files are in static/img/animals/
// (made by scripts/animal-images.py from the owner's rabbit.png, see CLAUDE.md "Animal paintings"); if any is
// missing, every rabbit card, hero, banner and row is drawn without a picture and the build warns once.
const ANIMAL_FILES = new URL('../../static/img/animals/', import.meta.url);
const RABBIT_FILES = ['480', '960', '1344', 'card', 'card-128', 'thumb'].map((s) => `rabbits-${s}.webp`);
export const RABBIT_ART = RABBIT_FILES.every((f) => fs.existsSync(new URL(f, ANIMAL_FILES)));
if (RABBIT_ART) ANIMAL_ART.rabbit = { file: 'rabbits', alt: 'Watercolour of three rabbits in clover under a blue sky', pos: '50% 35%' };
else console.warn(`WARN rabbit painting missing (static/img/animals/${RABBIT_FILES.join(', ')}): rabbit cards and hero drawn without a picture`);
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

// Same tile for an animal with no painting: its first letter on a colour.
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

// State paintings: static/img/states/<slug>-800.webp and -1280.webp (made by scripts/state-images.py). Adding a state
// = dropping its two files in. Alt is the owner's plain "Watercolor painting of farmland in <State>" for every state.
const STATE_DIR = new URL('../../static/img/states/', import.meta.url);
// Full-bleed page hero (.ph, CSS in pages.css): the painting fills a 240px (phones) / 340px (900px+) band edge to
// edge with object-fit cover, the title sits on it bottom-left over a dark gradient. Default object-position is
// center 60%; STATE_POS moves a state whose house would be cropped (x matters on phones, y on desktop).
const STATE_POS = {
  hawaii: '15% 60%', kansas: '15% 60%', montana: '20% 60%', nebraska: '20% 60%', tennessee: '25% 60%',
  virginia: '75% 60%', minnesota: '80% 60%', missouri: '80% 60%', washington: '80% 100%',
  oklahoma: '50% 100%', colorado: '50% 100%',
};
const HERO_SIZES = '(min-width: 900px) calc(100vw - 248px), 100vw';
const hasStateArt = (slug) => [800, 1280].every((w) => fs.existsSync(new URL(`${slug}-${w}.webp`, STATE_DIR)));
const heroBox = (cls, img, text) => `<div class="ph ${cls}">${img}<div class="ph-text">${text}</div></div>`;
// State and list pages (v2, page-list.mjs): the painting as a rounded image card (.st-art, CSS in lay-state.css):
// 16:9 on phones, 4:3 in the desktop right column, cropped with object-fit cover. It is the page's first image:
// eager, high priority, width/height set. No state painting (North Dakota, territories): the home field painting,
// with its own neutral alt (it is not a picture of that place).
const ART_SIZES = '(min-width: 1100px) 640px, 100vw';
const artFig = (img) => `<figure class="st-art">${img}</figure>`;
export function stateArt(slug, name) {
  if (!hasStateArt(slug)) return artFig(fieldImg('', ART_SIZES));
  const src = (w) => `/img/states/${slug}-${w}.webp`;
  const pos = STATE_POS[slug] ? ` style="object-position:${STATE_POS[slug]}"` : '';
  return artFig(`<img src="${src(1280)}" srcset="${src(800)} 800w, ${src(1280)} 1280w" sizes="${ART_SIZES}" width="1280" height="426" alt="${esc(`Watercolor painting of farmland in ${name}`)}"${pos} fetchpriority="high" decoding="async">`);
}
// Same card from an animal painting (state + animal lists). '' when the animal has none. lazy: below the
// fold (list pages v3: the card sits in the aside, under the state painting hero).
export function animalArt(slug, lazy = false) {
  const a = ANIMAL_ART[slug];
  if (!a) return '';
  const src = (w) => `${DIR}/${a.file}-${w}.webp`;
  return artFig(`<img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="${lazy ? '280px' : ART_SIZES}" width="1344" height="538" alt="${esc(a.alt)}" style="object-position:${a.pos}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`);
}
// List pages v3 hero (page-list.mjs listHero, CSS .lh-img in lay-state.css): the state painting full width, the
// page's first image. No state painting (North Dakota, territories): the home field painting, its own neutral alt.
export function stateHero(slug, name) {
  if (!hasStateArt(slug)) return fieldImg('lh-img', '100vw');
  const src = (w) => `/img/states/${slug}-${w}.webp`;
  const pos = STATE_POS[slug] ? ` style="object-position:${STATE_POS[slug]}"` : '';
  return `<img class="lh-img" src="${src(1280)}" srcset="${src(800)} 800w, ${src(1280)} 1280w" sizes="100vw" width="1280" height="426" alt="${esc(`Watercolor painting of farmland in ${name}`)}"${pos} fetchpriority="high" decoding="async">`;
}
const fieldImg = (cls = '', sizes = HERO_SIZES) => {
  const src = (w) => `/img/hero-field-${w}.webp`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${src(1200)}" srcset="${src(800)} 800w, ${src(1200)} 1200w, ${src(1600)} 1600w" sizes="${sizes}" width="1600" height="686" alt="Watercolor painting of a red barn and green fields with grazing cows" fetchpriority="high" decoding="async">`;
};

// Section paintings (static/img/sections/<name>-800/-1344/-thumb.webp, made by scripts/section-images.py from the
// scene sources): hero on the section page, 48px thumbnail on the home browse rows (decorative, next to a label).
const SECTIONS = {
  recalls: { w: 1324, h: 530, alt: 'Watercolor painting of a sunny kitchen with wrapped meat on a wooden island' },
  changes: { w: 1344, h: 538, alt: 'Watercolor painting of a factory building wrapped in a big red ribbon and bow' },
  'cell-cultured': { w: 1344, h: 290, alt: 'Watercolor painting of a bright processing room with workers at steel tables' },
  help: { w: 1344, h: 538, alt: 'Watercolor painting of two rocking chairs, a lantern and a book on a sunny porch' },
  methodology: { w: 1344, h: 538, alt: 'Watercolor painting of an open book, a magnifying glass and daisies on a desk by a window' },
};
export function sectionHero(name, titleHtml) {
  const s = SECTIONS[name];
  const src = (w) => `/img/sections/${name}-${w}.webp`;
  const img = `<img src="${src(1344)}" srcset="${src(800)} 800w, ${src(1344)} ${s.w}w" sizes="${HERO_SIZES}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" fetchpriority="high" decoding="async">`;
  return heroBox(`ph-sec ph-${name}`, img, `<h1>${titleHtml}</h1>`);
}
// The same section painting as the full-width v3 hero image (img.lh-img, listHero in page-list.mjs).
export function sectionLhImg(name) {
  const s = SECTIONS[name];
  const src = (w) => `/img/sections/${name}-${w}.webp`;
  return `<img class="lh-img" src="${src(1344)}" srcset="${src(800)} 800w, ${src(1344)} ${s.w}w" sizes="100vw" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" fetchpriority="high" decoding="async">`;
}
export function sectionThumb(name) {
  return SECTIONS[name] || name === 'states' ? `<img class="row-ico ath ath48" src="/img/sections/${name}-thumb.webp" width="48" height="48" alt="" loading="lazy" decoding="async">` : null;
}
// Home hero: the owner's field watercolour (800/1200/1600, 1600x686), full width behind the headline and search. The page's first
// image: eager, high priority. Text sits on the sky, so the crop keeps the top (object-position in home-hero.css).
export function heroImg() {
  const src = (w) => `/img/hero-field-${w}.webp`;
  return `<img class="hero-img" src="${src(1200)}" srcset="${src(800)} 800w, ${src(1200)} 1200w, ${src(1600)} 1600w" sizes="(min-width: 900px) calc(100vw - 248px), 100vw" width="1600" height="686" alt="Watercolor painting of a red barn and green fields with grazing cows" fetchpriority="high" decoding="async">`;
}

// Home animal cards: 320x240 crops (<file>-card.webp). Lazy, with width/height so nothing shifts.
const CARD_ALT = {
  cattle: 'Watercolor painting of three cows in a grassy field', pigs: 'Watercolor painting of three piglets in the grass',
  chickens: 'Watercolor painting of three chickens in a meadow', turkeys: 'Watercolor painting of three turkeys in a field',
  'hen-eggs': 'Watercolor painting of a hen beside a basket of eggs', sheep: 'Watercolor painting of sheep grazing in a field',
  goats: 'Watercolor painting of three white goats in a field', geese: 'Watercolor painting of white geese in a pond',
  bison: 'Watercolor painting of bison grazing on a prairie', catfish: 'Watercolor painting of catfish swimming underwater',
  rabbits: 'Watercolor painting of three rabbits in clover under a blue sky',
};
// No painting (rabbit if its files are missing): a plain blank box of the same 4:3 size, so the card row stays even.
export function cardImg(key) {
  const f = thumbFile(key);
  return f ? `<img src="${DIR}/${f}-card.webp" width="320" height="240" alt="${esc(CARD_ALT[f])}" loading="lazy" decoding="async">` : '<span class="card-blank" aria-hidden="true"></span>';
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
};
// List pages v3 hero (.lh-img, lay-state.css) from a scene painting: full width, the page's first image (/imports/,
// company pages: a generic illustration, never captioned as that company's plant).
export function sceneHero(name) {
  const s = SCENES[name];
  if (!s) return '';
  const src = (w) => `/img/scenes/${name}-${w}.webp`;
  return `<img class="lh-img" src="${src(1344)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="${esc(s.alt)}" style="object-position:${s.pos}" fetchpriority="high" decoding="async">`;
}
// eager = the page's first image (help pages); home sections are further down, so lazy.
export function sceneBanner(name, eager = false) {
  const s = SCENES[name];
  if (!s) return '';
  const src = (w) => `/img/scenes/${name}-${w}.webp`;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<figure class="art-banner art-scene"><img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="${SIZES}" width="1344" height="538" alt="${esc(s.alt)}" style="object-position:${s.pos}" ${load} decoding="async"></figure>`;
}

// About, saved, search and 404 heroes (scripts/lib/page-about.mjs): a section or scene painting as a plain full-width
// <img> (the page's first image: eager, high priority, width/height set). kind = 'section' | 'scene' | 'field'.
export function paintingImg(kind, name, cls = '') {
  const c = cls ? ` class="${cls}"` : '';
  if (kind === 'field') return fieldImg(cls, '100vw');
  if (kind === 'section') {
    const s = SECTIONS[name];
    const src = (w) => `/img/sections/${name}-${w}.webp`;
    return `<img${c} src="${src(1344)}" srcset="${src(800)} 800w, ${src(1344)} ${s.w}w" sizes="100vw" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" fetchpriority="high" decoding="async">`;
  }
  const s = SCENES[name];
  const src = (w) => `/img/scenes/${name}-${w}.webp`;
  return `<img${c} src="${src(1344)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="${esc(s.alt)}" style="object-position:${s.pos}" fetchpriority="high" decoding="async">`;
}
// Plant paintings (owner, 2026-12-23; static/img/plants/<file>-800/-1280.webp, 3:1, made by scripts/plant-images.py):
// the v3 list hero (.lh-img) of every state + animal list (plantHero(animal slug)) and of /company/* (mixed).
// Illustrations, never captioned as a real plant. pos = object-position: x picks the phone crop (the 3:1 strip is
// cut on the sides there), y the desktop band above the white card. Some carry garbled painted sign text (mixed,
// beef truck); mixed is positioned so its sign sits under the card on desktop and mostly off the phone crop.
export const PLANT_ART = {
  beef: { file: 'beef', alt: 'Watercolor painting of a white plant building with a refrigerated truck, a cow by a wooden fence and a driveway', pos: '55% 75%' },
  pork: { file: 'pork', alt: 'Watercolor painting of a white barn with a blue roof and a silo beyond rows of green crops', pos: '55% 100%' },
  chicken: { file: 'chicken', alt: 'Watercolor painting of white farm buildings under tall pines at sunset, with chickens on a dirt road', pos: '45% 80%' },
  turkey: { file: 'turkey', alt: 'Watercolor painting of a long white building with grain silos, autumn trees and turkeys in a field at sunset', pos: '70% 80%' },
  lamb: { file: 'lamb', alt: 'Watercolor painting of a stone cottage by a stream with a stone bridge and sheep on a far hill', pos: '70% 20%' },
  goat: { file: 'goat', alt: 'Watercolor painting of a wooden house among desert plants, with goats on a red rock and a saguaro cactus', pos: '50% 60%' },
  bison: { file: 'bison', alt: 'Watercolor painting of a log lodge below snowy mountains, with bison grazing in a wildflower meadow', pos: '50% 75%' },
  duck: { file: 'duck', alt: 'Watercolor painting of a white house by a pond with willow trees and two white ducks on the water', pos: '35% 55%' },
  rabbit: { file: 'rabbit', alt: 'Watercolor painting of a green cottage with a vegetable garden, flowers and rabbits by the path', pos: '50% 75%' },
  mixed: { file: 'mixed', alt: 'Watercolor painting of a white farm building and a red barn in green hills, with a cow, a pig, a sheep and chickens', pos: '0% 0%' },
  'processing-only': { file: 'processing-only', alt: 'Watercolor painting of a brick main street at sunset with shops, parked cars and a white truck', pos: '40% 50%' },
};
// '' when there is no plant painting for that key (callers fall back to stateHero).
export function plantHero(key) {
  const a = PLANT_ART[key];
  if (!a) return '';
  const src = (w) => `/img/plants/${a.file}-${w}.webp`;
  return `<img class="lh-img" src="${src(1280)}" srcset="${src(800)} 800w, ${src(1280)} 1280w" sizes="100vw" width="1280" height="427" alt="${esc(a.alt)}" style="object-position:${a.pos}" fetchpriority="high" decoding="async">`;
}
