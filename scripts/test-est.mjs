// Run: node scripts/test-est.mjs   (launch checklist item 3)
import assert from 'node:assert/strict';
import { normalizeEst, estKey, parseEstList, extractEstsFromText } from './lib/est.mjs';

const cases = [
  ['EST. 1234', { prefix: null, number: '1234', suffix: '' }],
  ['est 1234', { prefix: null, number: '1234', suffix: '' }],
  ['P-1234', { prefix: 'P', number: '1234', suffix: '' }],
  ['01632 G', { prefix: 'G', number: '1632', suffix: '' }],
  ['m17798', { prefix: 'M', number: '17798', suffix: '' }],
  ['M-00245', { prefix: 'M', number: '245', suffix: '' }],
  ['1234A', { prefix: null, number: '1234', suffix: 'A' }],
  ['EST. 1234A', { prefix: null, number: '1234', suffix: 'A' }],
  ['P1234B', { prefix: 'P', number: '1234', suffix: 'B' }],
  ['Est. No. 38', { prefix: null, number: '38', suffix: '' }],
  ['#5678', { prefix: null, number: '5678', suffix: '' }],
  ['V 21 ', { prefix: 'V', number: '21', suffix: '' }],
  ['I-4501', { prefix: 'I', number: '4501', suffix: '' }],
  ['hello', null],
  ['', null],
  ['M1234-P1234', null],
];
for (const [input, want] of cases) assert.deepEqual(normalizeEst(input), want, `normalizeEst(${JSON.stringify(input)})`);

assert.deepEqual(parseEstList('M17798+P17798+V17798'), ['M17798', 'P17798', 'V17798']);
assert.deepEqual(parseEstList('M1234 + P1234'), ['M1234', 'P1234']);
assert.deepEqual(parseEstList('G01632'), ['G1632']);
assert.deepEqual(parseEstList('5678'), ['M5678']);
assert.equal(estKey(normalizeEst('01632 G')), 'G1632');

const text = 'The products bear establishment number "EST. 1234" or "P-5678A" inside the USDA mark of inspection. ' +
  'Also EST. M-910 and establishment numbers EST. 4321. Not these: 2024, a 12-ounce pack, P-38 Lightning? (yes, that one is caught; the directory check drops it)';
const keys = extractEstsFromText(text).map((n) => estKey(n, n.prefix || '?')).sort();
assert.deepEqual(keys, ['?1234', '?4321', 'M910', 'P38', 'P5678A']);
console.log(`✔ EST rules: ${cases.length} normalize cases + list parsing + recall text extraction pass`);
