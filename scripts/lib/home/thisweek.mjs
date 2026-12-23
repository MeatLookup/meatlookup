// Home section 5: "This week" (plan section 3): latest recalls, new plants by grant date and plants gone inactive,
// both in the 90 days before the data date. Uses the page-home data object (d): facilities, inactive, recalls, cfg,
// rowHtml, fmtShort, RECENT_SINCE.
// Recall rule (same as the rest of the site): a plant is linked only when the notice lists an EST number. A number
// match reads "Recall notice lists this EST number"; a company name match reads "Possibly related (company name
// match)". A notice with no EST number is never linked to any plant, not even by name.
import { esc } from '../util.mjs';

const RECALLS = 5, NEW = 5, GONE = 5;
const num = (n) => n.toLocaleString('en-US');

export function thisweekSection(d) {
  const { facilities, inactive, recalls, cfg, rowHtml, fmtShort, RECENT_SINCE } = d;
  const byKey = new Map([...facilities, ...inactive].map((f) => [f.key, f]));
  const place = (f) => [f.city, f.state].filter(Boolean).join(', ');
  const dot = (r) => /class i\b(?!i)/i.test(r.classification ?? '') ? 'red' : /class ii\b(?!i)/i.test(r.classification ?? '') ? 'orange' : 'grey';
  const plantLinks = (keys) => keys.map((k) => byKey.get(k)).filter(Boolean)
    .map((f) => `<a href="${f.url}">${esc(f.primary)} ${esc(f.company)}</a>${f.inactive ? ' (no longer active)' : ''}`).join(', ');

  const recallItem = (r) => {
    const sub = [r.classification || r.type, r.reason && r.reason.replace(/\s*,\s*/g, ', '), r.estNumbersInText?.[0] && `EST. ${r.estNumbersInText[0]}`, !r.numberMatches?.length && r.nameMatches?.length && 'Possibly related (company name match)', r.date && fmtShort(r.date)].filter(Boolean).join(' · ');
    const hasEst = (r.estNumbersInText ?? []).length > 0;
    const lines = [];
    if (hasEst) {
      const byNum = plantLinks(r.numberMatches ?? []);
      const byName = plantLinks(r.nameMatches ?? []);
      if (byNum) lines.push(`Recall notice lists this EST number: ${byNum}`);
      if (byName) lines.push(`Possibly related (company name match): ${byName}`);
      if (!byNum && !byName) lines.push(`The notice lists EST ${esc(r.estNumbersInText.join(', '))}, not found in the current directory.`);
    } else {
      lines.push('No EST number in this notice, so it is not linked to a plant.');
    }
    return `<li>${rowHtml({ url: r.url || cfg.fsis.recallsPage, title: r.title, sub, dot: dot(r), external: true, cls: 'row-recall' })}${lines.map((l) => `<p class="tw-plants">${l}</p>`).join('')}</li>`;
  };

  const grants = facilities.filter((f) => f.grantDate && f.grantDate >= RECENT_SINCE)
    .sort((a, b) => b.grantDate.localeCompare(a.grantDate) || a.company.localeCompare(b.company));
  const gone = inactive.filter((f) => f.inactiveDate && f.inactiveDate >= RECENT_SINCE)
    .sort((a, b) => b.inactiveDate.localeCompare(a.inactiveDate) || a.company.localeCompare(b.company));

  const col = (title, inner) => `<div class="tw-col"><h3 class="tw-h">${title}</h3>${inner}</div>`;
  const recallCol = col('Latest recalls and alerts', `<ul class="group">${recalls.slice(0, RECALLS).map(recallItem).join('')}<li>${rowHtml({ url: '/recalls/', title: 'All recalls and alerts', val: recalls.length || null })}</li></ul>`);
  const grantCol = col('New plants, past 90 days', `<div class="group">${grants.slice(0, NEW).map((f) => rowHtml({ url: f.url, title: f.company, sub: `Granted ${fmtShort(f.grantDate)} · ${place(f)}`, dot: 'green' })).join('')}${rowHtml({ url: '/changes/#new-grants', title: grants.length ? 'All new plants' : 'No new grants in the past 90 days', val: grants.length || null })}</div>`);
  const goneCol = col('Gone inactive, past 90 days', `<div class="group">${gone.slice(0, GONE).map((f) => rowHtml({ url: f.url, title: f.company, sub: `Inactive ${fmtShort(f.inactiveDate)} · ${place(f)}`, dot: 'grey' })).join('')}${rowHtml({ url: '/changes/#inactive', title: gone.length ? 'All plants gone inactive' : 'None gone inactive in the past 90 days', val: gone.length || null })}</div>`);

  return `<section class="hs hs-thisweek" id="thisweek"><h2 class="sec-h">Recalls and plant changes</h2>
<div class="tw-grid">${recallCol}<div class="tw-side">${grantCol}${goneCol}</div></div>
<p class="group-foot">Recalls are the newest in FSIS's recall data; each opens the official notice. A recall notice that lists an EST number doesn't always mean that plant was at fault. New plants come from FSIS grant dates (${num(grants.length)} since ${fmtShort(RECENT_SINCE)}), inactive plants from FSIS's inactive establishment list (${num(gone.length)}).</p></section>`;
}
