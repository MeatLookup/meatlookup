// Inline SVG icons (stroke, currentColor). Decorative: aria-hidden. Never emojis.
const P = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4v-17Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flask: '<path d="M9.5 3.5h5M10 3.5v6L5 19a1 1 0 0 0 .9 1.5h12.2A1 1 0 0 0 19 19l-5-9.5v-6"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 4.5-7.5 7.5 7.5 7.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8v.5M12 17v.3"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9-8-8Z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
  letter: '<path d="M6 5h12M12 5v14"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  book: '<path d="M4 5.5c3-1.2 5.5-1 8 .8 2.5-1.8 5-2 8-.8v13c-3-1.2-5.5-1-8 .8-2.5-1.8-5-2-8-.8v-13Z"/><path d="M12 6.3v13"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16.2 9.5"/>',
  // Facility and list pages (redesign-pages):
  share: '<path d="M12 3.5v11M7.5 8 12 3.5 16.5 8"/><path d="M5.5 11.5v7a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-7"/>',
  phone: '<path d="M5 4h3.6l1.8 4.6-2.4 1.7a11 11 0 0 0 5.7 5.7l1.7-2.4L20 15.4V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  directions: '<path d="M12 2.8 21.2 12 12 21.2 2.8 12 12 2.8Z"/><path d="M9 14v-2.5h5.5M12.5 9l2.5 2.5-2.5 2.5"/>',
  flag: '<path d="M5.5 21V4M5.5 4h11l-2.2 4.2 2.2 4.3h-11"/>',
  download: '<path d="M12 3.5v11M7.5 10 12 14.5 16.5 10M5 20.5h14"/>',
};
export function icon(name, cls = '') {
  return `<svg class="ico${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name]}</svg>`;
}
export const chev = () => `<svg class="row-chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m1 1 6 6-6 6"/></svg>`;
