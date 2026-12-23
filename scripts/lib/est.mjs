// EST number rules (blueprint §4). This file is also copied into the browser
// bundle by build-site.mjs (everything between the BROWSER markers), so keep the
// marked part dependency-free and ES5-friendly enough for phones.

// BROWSER-START
var EST_PREFIX_ORDER = ['M', 'P', 'G', 'I', 'V'];

// "EST. 1234" -> {prefix:null, number:'1234', suffix:''}
// "P-1234"    -> {prefix:'P', number:'1234', suffix:''}
// "01632 G"   -> {prefix:'G', number:'1632', suffix:''}
// "m17798"    -> {prefix:'M', number:'17798', suffix:''}
// "1234A"     -> {prefix:null, number:'1234', suffix:'A'}  (suffix = different plant, keep it)
function normalizeEst(input) {
  if (input == null) return null;
  var s = String(input).toUpperCase()
    .replace(/ESTABLISHMENT|EST\.?|NUMBER|NO\.?|#/g, '')
    .replace(/[\s.\-\u2013\u2014_:]/g, '');
  var m = s.match(/^(\d+)([A-Z]{0,2})([MPGIV])$/); // "01632G" style: prefix written after the number
  if (m) s = m[3] + m[1] + m[2];
  var q = s.match(/^([MPGIV]?)0*(\d+)([A-Z]{0,2})$/);
  if (!q) return null;
  return { prefix: q[1] || null, number: q[2], suffix: q[3] || '' };
}

function estKey(n, prefix) {
  return (prefix || n.prefix || '') + n.number + n.suffix;
}
// BROWSER-END

// Directory values can hold several numbers: "M17798+P17798+V17798", "M1234 / P1234".
// Numbers with no prefix in the directory are treated as meat (M).
function parseEstList(value) {
  const out = [];
  for (const part of String(value ?? '').split(/[+,;/&|]|\s{2,}|\band\b/i)) {
    if (!part.trim()) continue;
    const n = normalizeEst(part);
    if (!n) continue;
    const key = estKey(n, n.prefix || 'M');
    if (!out.includes(key)) out.push(key);
  }
  return out;
}

function sortEstKeys(keys) {
  return [...keys].sort((a, b) => {
    const pa = EST_PREFIX_ORDER.indexOf(a[0]), pb = EST_PREFIX_ORDER.indexOf(b[0]);
    if (pa !== pb) return pa - pb;
    return a.localeCompare(b, 'en', { numeric: true });
  });
}

// Pull EST numbers out of recall notice text (blueprint §5).
// Only two kinds of hits count:
//   1. numbers right after "EST.", "EST. No.", "establishment number(s)"  -> "EST. 1234", "establishment number P-1234"
//   2. prefixed numbers written with a hyphen, the way they appear in the mark: "P-1234", "M-1234A"
// Each hit is normalized; the caller keeps only those that exist in the directory.
const CTX_RE = /\b(?:EST(?:ABLISHMENT)?S?\.?\s*(?:NOS?\.?|NUMBERS?|#)?\s*)[\u201c\u201d"'(]?\s*((?:[MPGIV]\s?-?\s?)?\d{1,6}[A-Z]?)(?![\w-])/gi;
const HYPHEN_RE = /(?<![\w-])([MPGIV])-(\d{1,6})([A-Z]?)(?![\w-])/g;

function extractEstsFromText(text) {
  const found = new Map();
  const s = String(text ?? '');
  for (const m of s.matchAll(CTX_RE)) {
    const n = normalizeEst(m[1]);
    if (n) found.set(estKey(n, n.prefix || '?'), n);
  }
  for (const m of s.matchAll(HYPHEN_RE)) {
    const n = normalizeEst(`${m[1]}${m[2]}${m[3]}`);
    if (n) found.set(estKey(n), n);
  }
  return [...found.values()];
}

export { EST_PREFIX_ORDER, normalizeEst, estKey, parseEstList, sortEstKeys, extractEstsFromText };
