// Nearest active facilities by FSIS coordinates, computed at build time for the facility sidebar.
// Straight-line miles. Hidden-address plants have coordinates rounded to about 1 km by build-data.
const R_MI = 3958.8;
export function miles(a, b) {
  const t = Math.PI / 180;
  const dLat = (b.lat - a.lat) * t, dLon = (b.lon - a.lon) * t;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLon / 2) ** 2;
  return 2 * R_MI * Math.asin(Math.sqrt(x));
}

// Returns Map key -> [{ url, company, city, state, mi }] (up to n, within maxMi).
export function nearbyMap(list, n = 3, maxMi = 150) {
  const cell = (v) => Math.floor(v);
  const grid = new Map();
  const withGeo = list.filter((f) => f.geo && Number.isFinite(f.geo.lat) && Number.isFinite(f.geo.lon));
  for (const f of withGeo) {
    const k = `${cell(f.geo.lat)},${cell(f.geo.lon)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(f);
  }
  const out = new Map();
  for (const f of withGeo) {
    const la = cell(f.geo.lat), lo = cell(f.geo.lon);
    const cands = [];
    for (let r = 1; r <= 3 && cands.length < n * 4; r++) {
      cands.length = 0;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const o of grid.get(`${la + i},${lo + j}`) ?? []) {
        if (o.key !== f.key) cands.push(o);
      }
    }
    const best = cands.map((o) => ({ o, mi: miles(f.geo, o.geo) })).filter((x) => x.mi <= maxMi)
      .sort((a, b) => a.mi - b.mi || a.o.company.localeCompare(b.o.company)).slice(0, n);
    out.set(f.key, best.map(({ o, mi }) => ({ url: o.url, company: o.company, city: o.city, state: o.state, mi })));
  }
  return out;
}

// Facility page "Other <animal> plants near <city>" (layout 2026-12-23): for each facility, the nearest active plants
// that handle its main animal group (mainGroup(f); null = any plant). groupsOf(o) = the groups a plant handles.
// Returns Map key -> [{ url, company, city, state, size, primary, mi }] (up to n, within maxMi).
export function nearbyByGroup(list, { mainGroup, groupsOf, n = 4, maxMi = 150 }) {
  const withGeo = list.filter((f) => f.geo && Number.isFinite(f.geo.lat) && Number.isFinite(f.geo.lon));
  const grids = new Map();
  const add = (g, f) => {
    if (!grids.has(g)) grids.set(g, new Map());
    const grid = grids.get(g), k = `${Math.floor(f.geo.lat)},${Math.floor(f.geo.lon)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(f);
  };
  for (const f of withGeo) { add('*', f); for (const g of groupsOf(f)) add(g, f); }
  const out = new Map();
  for (const f of withGeo) {
    const grid = grids.get(mainGroup(f) ?? '*');
    const la = Math.floor(f.geo.lat), lo = Math.floor(f.geo.lon);
    const cands = [];
    for (let r = 1; r <= 3 && cands.length < n * 4; r++) {
      cands.length = 0;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const o of grid.get(`${la + i},${lo + j}`) ?? []) {
        if (o.key !== f.key) cands.push(o);
      }
    }
    const best = cands.map((o) => ({ o, mi: miles(f.geo, o.geo) })).filter((x) => x.mi <= maxMi)
      .sort((a, b) => a.mi - b.mi || a.o.company.localeCompare(b.o.company)).slice(0, n);
    out.set(f.key, best.map(({ o, mi }) => ({ url: o.url, company: o.company, city: o.city, state: o.state, size: o.size, primary: o.primary, mi })));
  }
  return out;
}
