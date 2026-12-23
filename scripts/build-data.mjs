// Clean + join the FSIS files, group EST numbers per facility, match recalls (blueprint §4, §5).
//
//   node scripts/build-data.mjs              all states
//   node scripts/build-data.mjs --state GA   trial run for one state (doesn't touch data/state/)
//
// Reads data/raw/{mpi.csv,supplement.csv,recalls.json,manifest.json}
// Writes data/out/{facilities.json,recalls.json,est-index.json,meta.json,changes.json}
//
// FSIS renames columns now and then, so columns are found by name patterns, not fixed positions.
// check.mjs stops the build if a required one can't be found.
import fs from 'node:fs';
import path from 'node:path';
import { p, readJSON, writeJSON, parseArgs, stripHtml, truthy, isoDate, slugify, todayISO, fail } from './lib/util.mjs';
import { readCSV, readText, parseCSV, normHeader } from './lib/csv.mjs';
import { normalizeEst, estKey, parseEstList, sortEstKeys, extractEstsFromText, EST_PREFIX_ORDER } from './lib/est.mjs';
import { stateCode, stateName, stateSlug } from './lib/states.mjs';

const args = parseArgs();
const TRIAL_STATE = args.state ? stateCode(args.state) : null;
if (args.state && !TRIAL_STATE) fail(`Unknown state: ${args.state}`);

// --raw <dir>: where the input files are (default data/raw). Fixture builds use data/fixtures directly,
// so test files never sit in data/raw next to real downloads.
const RAW_DIR = args.raw ? path.resolve(String(args.raw)) : p('data', 'raw');
const RAW = (f) => path.join(RAW_DIR, f);
const OUT = (f) => p('data', 'out', f);
const aliases = readJSON(p('data', 'aliases.json'));
const suppress = readJSON(p('data', 'suppress.json'), { hideAddress: [], remove: [] });
const manifest = readJSON(RAW('manifest.json'), {});
const lastWeek = readJSON(p('data', 'state', 'last-week.json'), null);
const ZERO_ZIP_STATES = new Set(['CT', 'MA', 'ME', 'NH', 'NJ', 'RI', 'VT', 'PR', 'VI']); // ZIP codes 00xxx-09xxx (see fixZip)

// Find the two CSVs. fetch.mjs saves them as mpi.csv + supplement.csv; files downloaded by hand from the
// FSIS page keep FSIS's names, so any other *.csv in the folder is sorted out by its header row:
// the supplement has species slaughter/processing columns, the directory doesn't.
function findInputs() {
  if (!fs.existsSync(RAW_DIR)) fail(`${RAW_DIR} not found.`);
  if (fs.existsSync(RAW('mpi.csv')) && fs.existsSync(RAW('supplement.csv'))) return { dirFile: RAW('mpi.csv'), supFile: RAW('supplement.csv'), inactiveFile: fs.existsSync(RAW('inactive.csv')) ? RAW('inactive.csv') : null };
  const csvs = fs.readdirSync(RAW_DIR).filter((n) => n.toLowerCase().endsWith('.csv')).map((n) => {
    const file = RAW(n);
    const headers = (parseCSV(readText(file).slice(0, 20000))[0] ?? []).map(normHeader);
    const isSup = headers.some((h) => /(^|_)slaughter(_|$)/.test(h) && !/volume|only|exempt/.test(h)) || headers.some((h) => /volume_category/.test(h));
    // The inactive directory has the same columns as the directory plus inactive_effective_date: never take it for the directory.
    const isInactive = !isSup && headers.includes('inactive_effective_date');
    const isDir = !isSup && !isInactive && headers.some((h) => FIELDS.est.includes(h)) && headers.includes('city');
    return { n, file, isSup, isDir, isInactive, mtime: fs.statSync(file).mtimeMs };
  });
  const newest = (arr) => arr.sort((a, b) => b.mtime - a.mtime)[0];
  const d = newest(csvs.filter((c) => c.isDir)), s2 = newest(csvs.filter((c) => c.isSup));
  if (!d || !s2) fail(`Need both FSIS CSVs in ${RAW_DIR}: the MPI Directory (by establishment number) and the Establishment Demographic Data.\n  Found: ${csvs.map((c) => `${c.n} (${c.isSup ? 'supplement' : c.isDir ? 'directory' : c.isInactive ? 'inactive directory' : 'unrecognized'})`).join(', ') || 'no CSV files'}`);
  for (const [kind, list] of [['directory', csvs.filter((c) => c.isDir)], ['supplement', csvs.filter((c) => c.isSup)]]) if (list.length > 1) console.warn(`⚠ several ${kind} CSVs in ${RAW_DIR}; using the newest: ${newest(list).n}`);
  console.log(`  using ${d.n} (directory) + ${s2.n} (supplement)`);
  const ina = newest(csvs.filter((c) => c.isInactive));
  if (ina) console.log(`  using ${ina.n} (inactive directory)`);
  return { dirFile: d.file, supFile: s2.file, inactiveFile: ina?.file ?? null };
}

// ---------- column detection ----------
const FIELDS = {
  est: ['estnumber', 'establishment_number', 'est_number', 'est_no', 'establishment_no', 'est_nbr', 'establishment_num'],
  id: ['establishment_id', 'estid', 'est_id', 'establishmentid'],
  company: ['company', 'establishment_name', 'company_name', 'name', 'establishment'],
  street: ['street', 'address', 'street_address', 'address1', 'address_line_1'],
  city: ['city'],
  state: ['state', 'st', 'state_code'],
  zip: ['zip', 'zipcode', 'zip_code', 'postal_code'],
  phone: ['phone', 'telephone', 'phone_number'],
  grant: ['grantdate', 'grant_date'],
  activities: ['activities', 'activity'],
  dbas: ['dbas', 'dba', 'doing_business_as'],
  size: ['size', 'establishment_size', 'haccp_size'],
  county: ['county', 'county_name'],
  district: ['district'],
  circuit: ['circuit'],
  fips: ['fips_code', 'fips', 'county_fips', 'fipscode'],
  latest: ['latestmpiactivedate', 'latest_mpi_active_date'],
  lat: ['latitude', 'lat'],
  lon: ['longitude', 'lon', 'lng', 'long'],
  geo: ['geolocation', 'location', 'geo_location', 'coordinates'],
  slaughterVol: ['slaughter_volume_category', 'slaughter_volume'],
  processingVol: ['processing_volume_category', 'processing_volume'],
};
function detect(headers) {
  const cols = {};
  for (const [field, names] of Object.entries(FIELDS)) cols[field] = names.find((n) => headers.includes(n)) ?? null;
  return cols;
}

const { dirFile, supFile, inactiveFile } = findInputs();
const dir = readCSV(dirFile);
const sup = readCSV(supFile);
const D = detect(dir.headers);
const S = detect(sup.headers);
// Columns the supplement must share with the directory to be joined.
if (!S.est && !S.id) fail(`Supplement CSV has no establishment number or ID column. Headers: ${sup.rawHeaders.join(', ')}`);

// Classify the rest of the supplement's columns: species, exemptions, cell-cultured, product types.
const reserved = new Set(Object.values(S).filter(Boolean));
const speciesCols = { slaughter: [], processing: [] };
const speciesTextCols = [];
const customCols = [], religiousCols = [], cellCols = [], productCols = [], onlyCols = [];
const PRODUCT_RE = /(^|_)(rte|nrte|raw|ready_to_eat|not_ready_to_eat|heat_treated|not_heat_treated|fully_cooked|not_fully_cooked|shelf_stable|thermally_processed|commercially_sterile|dried|fermented|cured|smoked|ground|intact|non_intact|secondary_inhibitors)(_|$)/;
// Category columns, not species: "slaughter", "meat_slaughter", "unspecified_poultry_processing", …
const GENERIC_STEMS = new Set(['', 'meat', 'poultry', 'unspecified', 'unspecified_meat', 'unspecified_poultry']);
// Generic product-type columns. The per-species versions (rte_beef_processing, …) are skipped.
const PRODUCT_LABELS = {
  rte_processing: 'Ready-to-eat (RTE)', nrte_processing: 'Not ready-to-eat (NRTE)',
  raw_intact_processing: 'Raw intact (whole cuts)', raw_non_intact_processing: 'Raw non-intact (ground, injected, tenderized)',
};
for (const h of sup.headers) {
  if (reserved.has(h) || !h) continue;
  if (/volume|date|_grant$|^inspection_system|listeria|_category$/.test(h)) continue; // dates, grants, pathogen categories
  if (PRODUCT_LABELS[h]) { productCols.push(h); continue; }
  if (/^(rte|nrte|raw_intact|raw_non_intact)_/.test(h)) continue;
  if (/retail/.test(h)) continue;
  if (/custom/.test(h)) { customCols.push(h); continue; }
  if (/religious|halal|kosher/.test(h)) { religiousCols.push(h); continue; }
  if (/cell_cultur|cultivated|cell_based|cultured_meat/.test(h)) { cellCols.push(h); continue; }
  if (/only/.test(h)) { if (h === 'slaughter_or_processing_only') onlyCols.push(h); if (/species/.test(h)) speciesTextCols.push(h); continue; }
  if (/species/.test(h) && /slaughter|processing/.test(h)) { speciesTextCols.push(h); continue; }
  const words = h.split('_');
  for (const kind of ['slaughter', 'processing']) {
    if (!words.includes(kind) || /exempt|class|category/.test(h)) continue;
    const stem = words.filter((w) => w !== kind).join('_');
    if (!GENERIC_STEMS.has(stem)) speciesCols[kind].push({ col: h, stem });
    break;
  }
  if (!words.includes('slaughter') && !words.includes('processing') && PRODUCT_RE.test(h)) productCols.push(h);
}
// The "*_only_species" text columns are only a fallback for files without yes/no species columns.
if (speciesCols.slaughter.length || speciesCols.processing.length) speciesTextCols.length = 0;

// ---------- helpers ----------
const groupPatterns = aliases.groupPatterns.map(([re, g]) => [new RegExp(re), g]);
const prettify = (stem) => stem.replace(/_/g, ' ').replace(/\b\w/, (c) => c.toUpperCase());
function speciesInfo(stem) {
  const known = aliases.species[stem];
  if (known) return { stem, label: known.label, group: known.group };
  const g = groupPatterns.find(([re]) => re.test(stem));
  return { stem, label: prettify(stem), group: g ? g[1] : null };
}
const speciesStemFromText = (t) => slugify(t).replace(/-/g, '_').replace(/s$/, '');

function plainActivity(a) {
  const key = a.trim().toLowerCase();
  return aliases.activities[key] ?? a.trim();
}
function sizeInfo(v) {
  const s = String(v ?? '').trim().toLowerCase();
  const k = s.includes('very') ? 'very small' : s.includes('small') ? 'small' : s.includes('large') ? 'large' : null;
  return k ? { size: aliases.sizes[k].label, sizeRank: aliases.sizes[k].rank } : { size: null, sizeRank: 9 };
}
const band = (v) => { const m = String(v ?? '').match(/[1-5]/); return m ? Number(m[0]) : null; };
function coords(rec, C) {
  let lat = C.lat ? parseFloat(rec[C.lat]) : NaN;
  let lon = C.lon ? parseFloat(rec[C.lon]) : NaN;
  if ((!Number.isFinite(lat) || !Number.isFinite(lon)) && C.geo && rec[C.geo]) {
    const nums = rec[C.geo].match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    if (nums.length >= 2) {
      // "POINT (lon lat)" or "(lat, lon)": US longitudes are negative.
      [lat, lon] = nums[0] < 0 ? [nums[1], nums[0]] : [nums[0], nums[1]];
    }
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat === 0 || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat: +lat.toFixed(5), lon: +lon.toFixed(5) };
}
// FSIS separates list items with semicolons; commas belong to names ("Agile Cold Storage, LLC").
const splitList = (v) => String(v ?? '').split(/[;|]/).map((s) => s.trim()).filter((s) => s && !/^(n\/?a|none|null|-+)$/i.test(s));
const titleIfShouting = (s) => (s && s === s.toUpperCase() && /[A-Z]{4}/.test(s) ? s.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\b(Llc|Inc|Co|Lp|Usa|Dba)\b/g, (w) => ({ Llc: 'LLC', Inc: 'Inc', Co: 'Co', Lp: 'LP', Usa: 'USA', Dba: 'DBA' }[w])) : s);

// Very small plants are often on family farms. Hide the street if it looks like a home:
// very small + a name with no business words. suppress.json overrides either way.
const BUSINESS_RE = /\b(inc|llc|l\.l\.c|corp|corporation|company|co|ltd|lp|meats?|packing|packers?|processing|processors?|foods?|provisions?|market|butcher|abattoir|slaughter|smokehouse|sausage|plant|industries|enterprises|farms? (?:market|store)|cooperative|co-op|university|college|school|grocery|store|butchery|shop|department|dept|center|centre|kitchen|deli|bbq|barbecue|jerky|restaurant|cafe|grill|bakery|state|county|city of|agri-business|cookout|empanadas|pasta|skins|logistics|storage|cold|distribution|wholesale)\b/i;
function looksLikeHome(f) {
  if (f.sizeRank !== 0) return false;
  if (!f.street) return false;
  if (/\b(p\.?\s?o\.?\s+box|suite|ste\.?|unit|bldg|building|industrial|park|plaza)\b/i.test(f.street)) return false;
  return !BUSINESS_RE.test([f.company, ...f.dbas].join(' '));
}

// ---------- directory -> facilities ----------
const facilities = [];
const byNumber = new Map();
const byId = new Map();
let directoryRowsWithoutNumber = 0;
for (const rec of dir.records) {
  const numbers = D.est ? parseEstList(rec[D.est]) : [];
  if (!numbers.length) { directoryRowsWithoutNumber++; continue; }
  const id = D.id && rec[D.id] ? rec[D.id] : null;
  let f = (id && byId.get(id)) || numbers.map((n) => byNumber.get(n)).find(Boolean);
  if (!f) {
    f = { id, numbers: [], rows: [] };
    facilities.push(f);
    if (id) byId.set(id, f);
  }
  for (const n of numbers) if (!f.numbers.includes(n)) { f.numbers.push(n); byNumber.set(n, f); }
  f.rows.push(rec);
}

// supplement indexes
const supById = new Map(), supByNum = new Map();
for (const rec of sup.records) {
  if (S.id && rec[S.id]) (supById.get(rec[S.id]) ?? supById.set(rec[S.id], []).get(rec[S.id])).push(rec);
  if (S.est) for (const n of parseEstList(rec[S.est])) (supByNum.get(n) ?? supByNum.set(n, []).get(n)).push(rec);
}

const removeSet = new Set((suppress.remove ?? []).map((n) => estKey(normalizeEst(n) ?? { number: n, suffix: '' }, normalizeEst(n)?.prefix || 'M')));
const hideSet = new Set((suppress.hideAddress ?? []).map((n) => estKey(normalizeEst(n) ?? { number: n, suffix: '' }, normalizeEst(n)?.prefix || 'M')));

let joined = 0, removed = 0;
const out = [];
for (const f of facilities) {
  const r = f.rows[0];
  const get = (field) => (D[field] ? r[D[field]] : '') || '';
  let srows = (f.id && supById.get(f.id)) || null;
  if (!srows) {
    const set = new Set();
    for (const n of f.numbers) for (const s of supByNum.get(n) ?? []) set.add(s);
    srows = set.size ? [...set] : null;
  }
  if (srows) joined++;
  const sget = (field) => (srows && S[field] ? srows.map((x) => x[S[field]]).find(Boolean) : '') || '';
  const either = (field) => get(field) || sget(field);

  const numbers = sortEstKeys(f.numbers);
  if (numbers.some((n) => removeSet.has(n))) { removed++; continue; }
  const primary = numbers[0];
  const st = stateCode(either('state'));

  const fac = {
    key: primary.toLowerCase(),
    url: `/est/${primary.toLowerCase()}/`,
    primary,
    numbers,
    estId: f.id || sget('id') || null,
    company: titleIfShouting(either('company').replace(/^\([^)]{1,60}\)\s*-\s*/, '')),
    dbas: [...new Set(f.rows.flatMap((x) => splitList(D.dbas ? x[D.dbas] : '')).concat(splitList(sget('dbas'))))].map(titleIfShouting).filter((d) => d && d !== either('company')),
    // FSIS sometimes types an email into the address (M2539B): drop it, no email is ever printed on a page.
    street: either('street').replace(/\s*\S+@\S+\.\S+/g, '').trim() || null,
    city: titleIfShouting(either('city')),
    state: st,
    stateName: st ? stateName(st) : null,
    stateSlug: st ? stateSlug(st) : null,
    zip: fixZip(either('zip').slice(0, 10), st),
    county: either('county') ? either('county').replace(/\s+county$/i, '') : null,
    fips: either('fips') || null,
    district: either('district') || null,
    circuit: either('circuit') || null,
    phone: either('phone') || null,
    grantDate: isoDate(either('grant')),
    latestActive: isoDate(either('latest')),
    activities: [...new Set(f.rows.flatMap((x) => splitList(D.activities ? x[D.activities] : '')).concat(splitList(sget('activities'))).map(plainActivity))],
    ...sizeInfo(either('size')),
    geo: coords(r, D) ?? (srows ? srows.map((x) => coords(x, S)).find(Boolean) : null) ?? null,
    slaughter: [], processing: [],
    animals: { slaughter: [], processing: [] },
    volume: { slaughter: band(sget('slaughterVol')), processing: band(sget('processingVol')) },
    productTypes: [],
    onlyNote: null,
    exemptions: { custom: false, religious: [] },
    cellCultured: false,
    cellGrants: [],
    supplementJoined: !!srows,
    recalls: [],
  };

  if (srows) {
    const anyRow = (col) => srows.some((x) => truthy(x[col]));
    for (const kind of ['slaughter', 'processing']) {
      const seen = new Set();
      for (const { col, stem } of speciesCols[kind]) {
        if (!anyRow(col) || seen.has(stem)) continue;
        seen.add(stem);
        fac[kind].push(speciesInfo(stem));
      }
    }
    // Fallback: species written as text lists ("Beef Cow; Steer").
    for (const col of speciesTextCols) {
      const kind = /processing/.test(col) ? 'processing' : 'slaughter';
      for (const x of srows) for (const t of splitList(x[col])) {
        const info = speciesInfo(speciesStemFromText(t));
        if (!fac[kind].some((s) => s.stem === info.stem)) fac[kind].push({ ...info, label: aliases.species[info.stem]?.label ?? t });
      }
    }
    for (const col of customCols) if (anyRow(col)) fac.exemptions.custom = true;
    for (const col of religiousCols) {
      for (const x of srows) {
        const v = String(x[col] ?? '');
        if (!truthy(v)) continue;
        const kinds = [];
        if (/halal|islamic/i.test(col) || /halal|islamic/i.test(v)) kinds.push('halal'); // poultry calls it "Islamic"
        if (/kosher/i.test(col) || /kosher/i.test(v)) kinds.push('kosher');
        if (!kinds.length) kinds.push('religious');
        for (const k of kinds) if (!fac.exemptions.religious.includes(k)) fac.exemptions.religious.push(k);
      }
    }
    if (fac.exemptions.religious.length > 1) fac.exemptions.religious = fac.exemptions.religious.filter((k) => k !== 'religious');
    // Each cell-cultured grant column has its own "<col>_last_edit_date" (supplement documentation: the most recent
    // date that grant was edited or changed). Kept per grant so pages never show the plant's grant date for it.
    for (const col of cellCols) {
      if (!anyRow(col)) continue;
      fac.cellCultured = true;
      const m = col.match(/^(meat|poultry)_(harvest|further_process)/);
      fac.cellGrants.push({ type: m ? `${m[1] === 'meat' ? 'Meat' : 'Poultry'} ${m[2] === 'harvest' ? 'harvest' : 'further processing'}` : prettify(col), edited: isoDate(srows.map((x) => x[`${col}_last_edit_date`]).find((v) => truthy(v))) ?? null });
    }
    for (const col of productCols) if (anyRow(col)) fac.productTypes.push(PRODUCT_LABELS[col] ?? prettify(col));
    for (const col of onlyCols) { const v = srows.map((x) => x[col]).find((v) => truthy(v)); if (/^processing$/i.test(v)) fac.onlyNote = 'Processing only: this plant does not slaughter.'; else if (/^slaughter$/i.test(v)) fac.onlyNote = 'Slaughter only: this plant does not process.'; }
  }
  for (const kind of ['slaughter', 'processing']) fac.animals[kind] = [...new Set(fac[kind].map((s) => s.group).filter(Boolean))];

  fac.addressHidden = hideSet.has(primary) || numbers.some((n) => hideSet.has(n)) || looksLikeHome(fac);
  if (fac.addressHidden) {
    fac.street = null;
    if (fac.geo) fac.geo = { lat: +fac.geo.lat.toFixed(2), lon: +fac.geo.lon.toFixed(2), approx: true }; // ~1 km, enough for "near me"
  }
  out.push(fac);
}

// ---------- inactive establishments (optional file) ----------
// FSIS lists plants that went inactive in the past 3 years. Numbers can be reused, so a number an active
// plant holds always belongs to the active plant; an inactive record keeps only its unclaimed numbers.
const inactive = [];
let inactiveRows = 0;
if (inactiveFile) {
  const inc = readCSV(inactiveFile);
  inactiveRows = inc.records.length;
  const I = detect(inc.headers);
  const dateCol = inc.headers.find((h) => h === 'inactive_effective_date');
  const grantCol = inc.headers.find((h) => /grant_date/.test(h));
  const activeNums = new Set(out.flatMap((f) => f.numbers));
  const taken = new Set();
  const rows = inc.records.map((r) => ({ r, date: isoDate(r[dateCol]) })).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  for (const { r, date } of rows) {
    const all = sortEstKeys(parseEstList(I.est ? r[I.est] : ''));
    if (all.some((n) => removeSet.has(n))) continue;
    const numbers = all.filter((n) => !activeNums.has(n) && !taken.has(n));
    if (!numbers.length) continue;
    numbers.forEach((n) => taken.add(n));
    const st = stateCode(r[I.state]);
    inactive.push({
      key: numbers[0].toLowerCase(), url: `/est/${numbers[0].toLowerCase()}/`, primary: numbers[0], numbers, inactive: true,
      reusedNumbers: all.filter((n) => activeNums.has(n)),
      inactiveDate: date, grantDate: isoDate(grantCol ? r[grantCol] : ''),
      company: titleIfShouting(String(r[I.company] ?? '').replace(/^\([^)]{1,60}\)\s*-\s*/, '')),
      dbas: splitList(I.dbas ? r[I.dbas] : '').map(titleIfShouting),
      city: titleIfShouting(r[I.city] ?? ''), state: st, stateName: st ? stateName(st) : null, stateSlug: st ? stateSlug(st) : null,
      county: r[I.county] ? r[I.county].replace(/\s+county$/i, '') : null,
      activities: [...new Set(splitList(I.activities ? r[I.activities] : '').map(plainActivity))],
      ...sizeInfo(I.size ? r[I.size] : ''),
      recalls: [],
    });
  }
}

// FSIS's CSV drops leading zeros from ZIP codes ("7207" for Elizabeth, NJ 07207; "956" for Bayamon, PR 00956).
// Pad them back only in the states and territories whose ZIP codes start with 0; anywhere else a short ZIP is
// a different error and stays as FSIS wrote it.
function fixZip(zip, st) {
  if (!zip) return null;
  const m = zip.match(/^(\d{3,4})(-\d{4})?$/);
  return m && ZERO_ZIP_STATES.has(st) ? m[1].padStart(5, '0') + (m[2] ?? '') : zip;
}
// ---------- recalls ----------
const numIndex = new Map();
for (const f of inactive) for (const n of f.numbers) numIndex.set(n, f); // old recalls can name plants that have since closed
for (const f of out) for (const n of f.numbers) numIndex.set(n, f);

const STOP_WORDS = /\b(INC|INCORPORATED|LLC|L L C|CO|CORP|CORPORATION|COMPANY|LTD|LP|LLP|PLLC|THE|DBA|D B A|AND)\b/g;
const normName = (s) => String(s ?? '').toUpperCase().replace(/&/g, ' AND ').replace(/[^A-Z0-9 ]+/g, ' ').replace(STOP_WORDS, ' ').replace(/\s+/g, ' ').trim();
const nameIndex = new Map();
for (const f of [...out, ...inactive]) for (const n of [f.company, ...f.dbas]) {
  const k = normName(n);
  if (k.length < 4) continue;
  if (!nameIndex.has(k)) nameIndex.set(k, new Set());
  nameIndex.get(k).add(f);
}

function lookupNumber(n) {
  if (n.prefix) return numIndex.get(estKey(n)) ?? null;
  for (const pre of ['M', 'P', ...EST_PREFIX_ORDER.slice(2)]) { const f = numIndex.get(estKey(n, pre)); if (f) return f; }
  return null;
}

let recallsRaw = null, recallsStale = false;
try {
  const j = JSON.parse(fs.readFileSync(RAW('recalls.json'), 'utf8'));
  recallsRaw = Array.isArray(j) ? j : j?.data;
  if (!Array.isArray(recallsRaw) || !recallsRaw.length) throw new Error('empty');
} catch {
  recallsRaw = null;
}

let recalls;
if (recallsRaw) {
  const seen = new Map();
  for (const r of recallsRaw) {
    const lang = String(r.langcode ?? r.field_translation_language ?? 'English');
    if (lang && !/^(en|english)$/i.test(lang)) continue; // FSIS also posts Spanish (and other) translations
    const number = String(r.field_recall_number ?? '').trim();
    const title = stripHtml(r.field_title ?? r.title ?? '');
    if (!title) continue;
    const date = isoDate(r.field_recall_date ?? r.field_last_modifed_date);
    const id = slugify(number || `${date}-${title}`.slice(0, 80));
    if (seen.has(id)) continue;
    let url = String(r.field_recall_url ?? r.url ?? '').trim();
    if (url.startsWith('/')) url = `https://www.fsis.usda.gov${url}`;
    if (!/^https?:\/\//.test(url)) url = null;
    const text = `${title}\n${stripHtml(r.field_summary ?? '')}\n${stripHtml(r.field_product_items ?? '')}`;
    const hits = extractEstsFromText(text);
    const numberMatches = [];
    for (const n of hits) {
      const f = lookupNumber(n);
      if (f && !numberMatches.includes(f.key)) numberMatches.push(f.key);
    }
    const nameMatches = [];
    // Name matching is a fallback only for notices that do print an EST number we could not find in the
    // directory. A notice with no EST number at all (many public health alerts) never links to a plant.
    if (!numberMatches.length && hits.length) {
      for (const company of String(r.field_establishment ?? '').split(/;|\n/)) {
        const set = nameIndex.get(normName(company));
        // A big company name matches dozens of plants; that's noise, not a lead.
        if (set && set.size <= 3) for (const f of set) if (!nameMatches.includes(f.key)) nameMatches.push(f.key);
      }
    }
    seen.set(id, {
      id, number: number || null, title, date, year: date ? Number(date.slice(0, 4)) : null,
      type: stripHtml(r.field_recall_type ?? '') || null,
      classification: stripHtml(r.field_recall_classification ?? '') || null,
      reason: stripHtml(r.field_recall_reason ?? '') || null,
      risk: stripHtml(r.field_risk_level ?? '') || null,
      states: stripHtml(r.field_states ?? '') || null,
      active: /^(true|1|yes)$/i.test(String(r.field_active_notice ?? '')),
      closedDate: isoDate(r.field_closed_date),
      company: stripHtml(r.field_establishment ?? '') || null,
      url,
      estNumbersInText: hits.map((n) => estKey(n, n.prefix || '')),
      numberMatches, nameMatches,
    });
  }
  recalls = [...seen.values()].sort((a, b) => String(b.date).localeCompare(String(a.date)));
} else {
  recalls = readJSON(p('data', 'state', 'recalls.json'), []);
  recallsStale = true;
  console.warn(`⚠ No fresh recall feed. Reusing last week's ${recalls.length} recalls from data/state/recalls.json.`);
}

// Same rule for recalls reused from the cache (built before the rule existed): no EST number, no plant link.
for (const r of recalls) if (!r.estNumbersInText?.length) { r.numberMatches = []; r.nameMatches = []; }
const facByKey = new Map([...out, ...inactive].map((f) => [f.key, f]));
for (const r of recalls) {
  for (const k of r.numberMatches) facByKey.get(k)?.recalls.push({ id: r.id, match: 'number' });
  for (const k of r.nameMatches) facByKey.get(k)?.recalls.push({ id: r.id, match: 'name' });
}

// ---------- trial filter ----------
let final = out;
if (TRIAL_STATE) final = out.filter((f) => f.state === TRIAL_STATE);
const finalInactive = TRIAL_STATE ? inactive.filter((f) => f.state === TRIAL_STATE) : inactive;
const finalKeys = new Set([...final, ...finalInactive].map((f) => f.key));
const finalRecalls = TRIAL_STATE ? recalls.filter((r) => [...r.numberMatches, ...r.nameMatches].some((k) => finalKeys.has(k))) : recalls;

// ---------- search index ----------
const estIndex = { n: {}, f: {} };
for (const f of final) {
  for (const n of f.numbers) estIndex.n[n] = f.key;
  estIndex.f[f.key] = [f.company, f.city, f.state].join('|');
}
for (const f of finalInactive) {
  for (const n of f.numbers) estIndex.n[n] = f.key;
  estIndex.f[f.key] = [f.company, f.city, f.state, 'inactive'].join('|');
}

// ---------- weekly diff ----------
const changes = { date: todayISO(), added: [], removed: [], baseline: !!lastWeek };
if (lastWeek && !TRIAL_STATE) {
  const prev = lastWeek.facilities ?? {};
  for (const f of final) if (!prev[f.key]) changes.added.push({ key: f.key, primary: f.primary, company: f.company, city: f.city, state: f.state });
  for (const [key, v] of Object.entries(prev)) if (!finalKeys.has(key)) changes.removed.push({ key, ...v });
}

// ---------- meta ----------
const dataDateSrc = manifest.sources?.['mpi.csv']?.lastModified;
const meta = {
  builtAt: new Date().toISOString(),
  // DATA_DATE (YYYY-MM-DD) is set by the Action when it builds from CSVs committed to data/manual/.
  dataDate: isoDate(process.env.DATA_DATE) || (dataDateSrc && isoDate(dataDateSrc)) || isoDate(manifest.fetchedAt) || fs.statSync(dirFile).mtime.toISOString().slice(0, 10),
  fixture: !!manifest.fixture || fs.existsSync(RAW('FIXTURE')),
  trialState: TRIAL_STATE,
  recallsStale,
  counts: {
    directoryRows: dir.records.length,
    directoryRowsWithoutNumber,
    supplementRows: sup.records.length,
    facilities: final.length,
    facilitiesAllStates: out.length,
    removedBySuppress: removed,
    supplementJoined: TRIAL_STATE ? final.filter((f) => f.supplementJoined).length : joined,
    estNumbers: Object.keys(estIndex.n).length,
    inactiveRows,
    inactive: finalInactive.length,
    recalls: finalRecalls.length,
    recallsWithNumberMatch: finalRecalls.filter((r) => r.numberMatches.length).length,
    recallsWithNameMatchOnly: finalRecalls.filter((r) => !r.numberMatches.length && r.nameMatches.length).length,
    addressesHidden: final.filter((f) => f.addressHidden).length,
    withCoordinates: final.filter((f) => f.geo).length,
    testRecords: out.filter((f) => /\(TEST\)/.test([f.company, ...f.dbas].join(' '))).length,
  },
  columns: {
    directory: D, supplement: S,
    directoryHeaders: dir.rawHeaders, supplementHeaders: sup.rawHeaders,
    species: { slaughter: speciesCols.slaughter.map((s) => s.col), processing: speciesCols.processing.map((s) => s.col), text: speciesTextCols },
    custom: customCols, religious: religiousCols, cellCultured: cellCols, productTypes: productCols, only: onlyCols,
  },
};

writeJSON(OUT('facilities.json'), final, false);
writeJSON(OUT('recalls.json'), finalRecalls, false);
writeJSON(OUT('inactive.json'), finalInactive, false);
writeJSON(OUT('est-index.json'), estIndex, false);
writeJSON(OUT('changes.json'), changes);
writeJSON(OUT('meta.json'), meta);

// ---------- report ----------
const c = meta.counts;
console.log(`\nMeatLookup build-data${TRIAL_STATE ? ` (trial: ${stateName(TRIAL_STATE)} only)` : ''}${meta.fixture ? '  [TEST FIXTURES — NOT REAL DATA]' : ''}`);
console.log(`  directory rows      ${c.directoryRows}${c.directoryRowsWithoutNumber ? ` (${c.directoryRowsWithoutNumber} without a usable EST number)` : ''}`);
console.log(`  supplement rows     ${c.supplementRows}`);
console.log(`  facilities          ${c.facilities}${TRIAL_STATE ? ` of ${c.facilitiesAllStates} nationally` : ''}`);
console.log(`  joined to suppl.    ${c.supplementJoined}`);
console.log(`  EST numbers         ${c.estNumbers}`);
console.log(`  inactive (3 yrs)    ${c.inactive}${inactiveFile ? ` of ${c.inactiveRows} rows (numbers now used by active plants stay with them)` : ' (no inactive file)'}`);
console.log(`  street hidden       ${c.addressesHidden}`);
console.log(`  with coordinates    ${c.withCoordinates}`);
console.log(`  recalls             ${c.recalls}${recallsStale ? ' (STALE: reused)' : ''}; number-matched ${c.recallsWithNumberMatch}, name-only ${c.recallsWithNameMatchOnly}`);
console.log(`  species columns     ${speciesCols.slaughter.length} slaughter / ${speciesCols.processing.length} processing`);
const bySize = {};
for (const f of final) bySize[f.size ?? 'unknown'] = (bySize[f.size ?? 'unknown'] ?? 0) + 1;
console.log(`  by size             ${Object.entries(bySize).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
const byAnimal = {};
for (const f of final) for (const g of new Set([...f.animals.slaughter, ...f.animals.processing])) byAnimal[g] = (byAnimal[g] ?? 0) + 1;
console.log(`  by animal           ${Object.entries(byAnimal).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
console.log('✔ build-data done → data/out/');
