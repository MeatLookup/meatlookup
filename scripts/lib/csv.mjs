// Small RFC 4180 CSV reader (quoted fields, embedded commas/newlines, "" escapes, BOM).
import fs from 'node:fs';

export function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// "Establishment ID" -> "establishment_id", "EstNumber" -> "estnumber"
export function normHeader(h) {
  return String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

// FSIS files are usually UTF-8 but older ones were Windows-1252.
export function readText(file) {
  const buf = fs.readFileSync(file);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { return new TextDecoder('windows-1252').decode(buf); }
}

export function readCSV(file) {
  const rows = parseCSV(readText(file));
  if (!rows.length) return { rawHeaders: [], headers: [], records: [] };
  const rawHeaders = rows[0].map((h) => h.trim());
  const headers = rawHeaders.map(normHeader);
  const records = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.every((v) => !String(v).trim())) continue;
    const rec = {};
    headers.forEach((h, i) => { rec[h] = (row[i] ?? '').trim(); });
    records.push(rec);
  }
  return { rawHeaders, headers, records };
}

export function looksLikeCSV(text) {
  const head = text.slice(0, 2000).trimStart();
  if (!head || head[0] === '<') return false; // HTML error page
  const first = head.split(/\r?\n/)[0];
  return first.includes(',') && head.split(/\r?\n/).length > 1;
}
