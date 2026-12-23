// Home section 1: big numbers strip (plan section 3). Uses the data object page-home passes in (d = home ctx:
// facilities, inactive, recalls, meta, RECENT_SINCE). Every number is counted here from data/out; none is typed.
const num = (n) => n.toLocaleString('en-US');
const isAlert = (r) => /public health alert/i.test(`${r.type ?? ''} ${r.classification ?? ''}`);

export function numbersSection(d) {
  const { facilities, inactive, recalls, meta, RECENT_SINCE } = d;
  const year = Number(meta.dataDate.slice(0, 4));
  const thisYear = recalls.filter((r) => r.year === year);
  const recallsYear = thisYear.filter((r) => !isAlert(r)).length;
  const alertsYear = thisYear.length - recallsYear;
  const hasYearPage = thisYear.length > 0;
  const tiles = [
    { n: facilities.length, l: 'USDA-inspected plants', url: '/state/' },
    { n: facilities.filter((f) => f.animals.slaughter.includes('beef')).length, l: 'slaughter beef cattle', url: '/?animal=beef#finder' },
    { n: facilities.filter((f) => f.animals.slaughter.includes('chicken') || f.animals.processing.includes('chicken')).length, l: 'slaughter or process chicken', url: '/?animal=chicken#finder' },
    { n: inactive.filter((f) => f.inactiveDate && f.inactiveDate >= RECENT_SINCE).length, l: 'gone inactive in the past 90 days', url: '/changes/#inactive' },
    { n: recallsYear, l: `FSIS recalls in ${year}${alertsYear ? `, plus ${num(alertsYear)} public health alert${alertsYear === 1 ? '' : 's'}` : ''}`, url: hasYearPage ? `/recalls/${year}/` : '/recalls/' },
  ];
  return `<section class="hs hs-numbers" id="numbers"><h2 class="sec-h">USDA plants by the numbers</h2>
<ul class="hn-tiles">${tiles.map((t) => `<li><a class="hn-tile" href="${t.url}"><b>${num(t.n)}</b><span>${t.l}</span></a></li>`).join('')}</ul>
<p class="group-foot">From the latest FSIS directory, demographic and recall data. Counts are plants, not pounds of meat.${meta.recallsStale ? ' Recalls were not refreshed at the last update, so recent ones may be missing.' : ''}</p></section>`;
}
