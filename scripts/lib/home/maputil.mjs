// Small helpers shared by the map sections (meatmap, labgrown, imports) and the /imports/ page.
// Data: each section takes `d` = { facilities?, groups? }; anything missing is read from data/out and data/aliases.json.
import { p, readJSON, esc } from '../util.mjs';
import { chev } from '../icons.mjs';

export function mapData(d = {}) {
  return {
    facilities: d.facilities ?? readJSON(p('data', 'out', 'facilities.json')),
    groups: d.groups ?? d.GROUPS ?? readJSON(p('data', 'aliases.json')).groups,
    meta: d.meta ?? readJSON(p('data', 'out', 'meta.json')),
  };
}
export const num = (n) => Number(n).toLocaleString('en-US');
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
// Same look as rowHtml() in build-site.mjs (design system .row).
export function row({ url, title, sub = '', val = '', ico = '', external = false }) {
  return `<a class="row" href="${esc(url)}"${external ? ' rel="nofollow noopener" target="_blank"' : ''}>${ico}<span class="row-main"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>${val !== '' ? `<span class="row-val">${esc(val)}</span>` : ''}${chev()}</a>`;
}
export const fmtLong = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const hasI = (f) => f.numbers.some((n) => /^I/.test(n));
