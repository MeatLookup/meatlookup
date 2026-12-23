// Safety checks (blueprint §9). Exit 1 = stop: nothing deploys, last week's site stays up.
import { p, readJSON, loadConfig } from './lib/util.mjs';
import { STATES } from './lib/states.mjs';

const cfg = loadConfig();
const meta = readJSON(p('data', 'out', 'meta.json'));
const facilities = readJSON(p('data', 'out', 'facilities.json'));
const lastWeek = readJSON(p('data', 'state', 'last-week.json'), null);
const groups = readJSON(p('data', 'aliases.json')).groups;

const errors = [], warnings = [];

// Test data must never reach a deploy. Only `npm run fixtures` passes --allow-test (local preview).
const allowTest = process.argv.includes('--allow-test');
const testRecords = meta.counts.testRecords ?? facilities.filter((f) => /\(TEST\)/.test([f.company, ...(f.dbas ?? [])].join(' '))).length;
if (!allowTest && (meta.fixture || testRecords)) {
  errors.push(`TEST data in this build (${meta.fixture ? 'built from fixtures' : ''}${meta.fixture && testRecords ? ', ' : ''}${testRecords ? `${testRecords} "(TEST)" records` : ''}). Refusing: build from real FSIS files.`);
}
const pct = (a, b) => (b ? Math.abs(a - b) / b : 0);

// Required columns
const D = meta.columns.directory;
for (const f of ['est', 'company', 'city', 'state']) if (!D[f]) errors.push(`MPI Directory: no "${f}" column found. FSIS may have renamed columns. Headers: ${meta.columns.directoryHeaders.join(', ')}`);
const sp = meta.columns.species;
if (!sp.slaughter.length && !sp.processing.length && !sp.text.length) errors.push(`Supplement: no species columns found. Headers: ${meta.columns.supplementHeaders.slice(0, 40).join(', ')}…`);

// Counts
const c = meta.counts;
if (!c.facilities) errors.push('No facilities built.');
if (!meta.trialState && !meta.fixture && c.facilities < 1000) errors.push(`Only ${c.facilities} facilities: the national directory has several thousand.`);
if (lastWeek && !meta.trialState && !meta.fixture) {
  if (pct(c.facilities, lastWeek.counts.facilities) > 0.05) errors.push(`Facility count ${c.facilities} is more than 5% away from last week's ${lastWeek.counts.facilities}.`);
  if (pct(c.supplementRows, lastWeek.counts.supplementRows) > 0.10) errors.push(`Supplement rows ${c.supplementRows} is more than 10% away from last week's ${lastWeek.counts.supplementRows}.`);
}
if (c.facilities && c.supplementJoined / c.facilities < 0.5) errors.push(`Only ${c.supplementJoined}/${c.facilities} facilities matched a supplement row. The join key may have changed.`);
else if (c.facilities && c.supplementJoined / c.facilities < 0.85) warnings.push(`${c.facilities - c.supplementJoined} facilities have no supplement row (no species data on their pages).`);

// Every facility page has a state; no duplicate URLs
const noState = facilities.filter((f) => !f.state || !STATES[f.state]);
if (noState.length) errors.push(`${noState.length} facilities without a recognized state, e.g. ${noState.slice(0, 5).map((f) => `${f.primary} (${f.company})`).join('; ')}`);
const seen = new Set(), dupes = [];
for (const f of facilities) { if (seen.has(f.url)) dupes.push(f.url); seen.add(f.url); }
const numSeen = new Map();
for (const f of facilities) for (const n of f.numbers) { if (numSeen.has(n) && numSeen.get(n) !== f.key) dupes.push(`${n} on ${f.key} and ${numSeen.get(n)}`); numSeen.set(n, f.key); }
for (const f of readJSON(p('data', 'out', 'inactive.json'), [])) {
  if (seen.has(f.url)) dupes.push(`inactive ${f.url}`); seen.add(f.url);
  for (const n of f.numbers) { if (numSeen.has(n)) dupes.push(`inactive ${n}`); numSeen.set(n, f.key); }
}
if (dupes.length) errors.push(`Duplicate URLs/numbers: ${dupes.slice(0, 10).join(', ')}`);
for (const f of facilities) if (!f.company) { errors.push(`Facility ${f.primary} has no company name.`); break; }

// Projected file count (build-site re-checks the real number)
const aliasPages = facilities.reduce((n, f) => n + f.numbers.length - 1, 0);
const states = new Set(facilities.map((f) => f.state));
const projected = facilities.length + aliasPages + states.size * (groups.length + 5) + 200;
if (projected > cfg.maxFiles) errors.push(`Projected ${projected} files is over the ${cfg.maxFiles} limit.`);

// Recalls
if (meta.recallsStale) warnings.push('Recall feed failed this week; last week\'s recalls are reused. Directory still publishes.');
if (!meta.recallsStale && !c.recalls) warnings.push('Recall feed parsed but no recalls kept.');

// A recall whose notice prints no EST number must never link to a plant (owner rule, 2026-12-23): not in the
// recall's own match lists, and not in any facility's recall list.
const recallList = readJSON(p('data', 'out', 'recalls.json'), []);
const noEst = new Set(recallList.filter((r) => !r.estNumbersInText?.length).map((r) => r.id));
const badRecalls = recallList.filter((r) => noEst.has(r.id) && (r.numberMatches?.length || r.nameMatches?.length));
const badFacs = [...facilities, ...readJSON(p('data', 'out', 'inactive.json'), [])].filter((f) => (f.recalls ?? []).some((x) => noEst.has(x.id)));
if (badRecalls.length || badFacs.length) errors.push(`Recalls with no EST number in the notice are linked to plants: ${[...badRecalls.map((r) => r.id), ...badFacs.map((f) => f.primary)].slice(0, 10).join(', ')}`);

for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length) {
  console.error(`\n✖ check failed (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  console.error('Nothing will deploy; last week\'s site stays up.\n');
  process.exit(1);
}
console.log(`✔ checks pass: ${c.facilities} facilities, ${c.estNumbers} EST numbers, ~${projected} files projected${meta.fixture ? '  [TEST FIXTURES]' : ''}${meta.trialState ? `  [trial: ${meta.trialState}]` : ''}`);
