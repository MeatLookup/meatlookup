// Writes a small FAKE dataset to data/fixtures/ so the pipeline and pages can be tested
// without FSIS. Every company name says "(TEST)". Never deploy a fixture build:
// pages built from fixtures carry a TEST DATA banner and noindex.
import fs from 'node:fs';
import { p } from './lib/util.mjs';

const dirHeaders = ['EstNumber', 'Establishment ID', 'Company', 'Street', 'City', 'State', 'Zip', 'Phone', 'GrantDate', 'Activities', 'DBAs', 'District', 'Size', 'LatestMPIActiveDate', 'County', 'FIPS Code'];
const speciesS = ['beef_cow_slaughter', 'steer_slaughter', 'heifer_slaughter', 'market_swine_slaughter', 'sow_slaughter', 'sheep_slaughter', 'lamb_slaughter', 'goat_slaughter', 'bison_slaughter', 'chicken_slaughter', 'turkey_slaughter', 'duck_slaughter', 'rabbit_slaughter'];
const speciesP = ['beef_processing', 'pork_processing', 'sheep_processing', 'goat_processing', 'bison_processing', 'chicken_processing', 'turkey_processing', 'duck_processing', 'rabbit_processing'];
const supHeaders = ['establishment_id', 'establishment_number', 'establishment_name', 'state', 'size', 'county', 'fips_code', 'latitude', 'longitude', 'slaughter_volume_category', 'processing_volume_category', ...speciesS, ...speciesP, 'meat_exemption_custom_slaughter', 'poultry_exemption_custom_slaughter', 'religious_exemption_halal', 'religious_exemption_kosher', 'cell_cultured_grant', 'rte', 'nrte', 'raw_intact'];

// [nums, id, company, street, city, ST, zip, phone, grant, activities, dbas, size, county, fips, lat, lon, sVol, pVol, slaughter[], processing[], flags[]]
const F = [
  ['M1234+P1234', '9001', 'Sample Creek Meats LLC (TEST)', '100 Industrial Blvd', 'Athens', 'GA', '30601', '7065550101', '03/14/2011', 'Meat Processing; Meat Slaughter; Poultry Processing', 'Sample Creek Butcher Shop', 'Very Small', 'Clarke', '13059', 33.96, -83.38, 1, 2, ['beef_cow', 'steer', 'heifer', 'market_swine', 'goat', 'sheep'], ['beef', 'pork', 'goat', 'sheep', 'chicken'], ['custom_m', 'nrte', 'raw_intact']],
  ['M17798+P17798+V17798', '9002', 'Peach Valley Processing Inc (TEST)', '2200 Commerce Dr', 'Macon', 'GA', '31201', '4785550102', '1998-06-01', 'Meat Processing; Poultry Processing; Voluntary Processing', '', 'Small', 'Bibb', '13021', 32.84, -83.63, null, 3, [], ['beef', 'pork', 'chicken', 'turkey'], ['rte', 'nrte']],
  ['P2001', '9003', 'Red Clay Poultry Co (TEST)', '45 Plant Rd', 'Gainesville', 'GA', '30501', '7705550103', '2005-02-11', 'Poultry Slaughter; Poultry Processing', 'Red Clay Farms', 'Large', 'Hall', '13139', 34.30, -83.82, 5, 5, ['chicken'], ['chicken'], ['raw_intact', 'rte']],
  ['M3456A', '9004', 'Hilltop Sausage Company (TEST)', '9 Main St', 'Dahlonega', 'GA', '30533', '7065550104', '2015-09-30', 'Meat Processing', '', 'Very Small', 'Lumpkin', '13187', 34.53, -83.98, null, 1, [], ['pork', 'beef'], ['rte']],
  ['M3456', '9005', 'Hilltop Packing (TEST)', '11 Main St', 'Dahlonega', 'GA', '30533', '7065550105', '2001-01-12', 'Meat Slaughter; Meat Processing', '', 'Small', 'Lumpkin', '13187', 34.53, -83.99, 2, 2, ['steer', 'heifer', 'market_swine'], ['beef', 'pork'], ['custom_m']],
  ['M5150', '9006', 'John and Mary Doe (TEST)', '418 Pinewood Lane', 'Statesboro', 'GA', '30458', '9125550106', '2020-04-20', 'Meat Slaughter; Meat Processing', '', 'Very Small', 'Bulloch', '13031', 32.45, -81.78, 1, 1, ['goat', 'lamb', 'sheep'], ['goat', 'sheep'], ['custom_m', 'halal']],
  ['P6060', '9007', 'Coastal Bird Works (TEST)', '7 Dock St', 'Savannah', 'GA', '31401', '9125550107', '2019-08-08', 'Poultry Slaughter; Poultry Processing', '', 'Very Small', 'Chatham', '13051', 32.08, -81.09, 1, 1, ['chicken', 'duck', 'rabbit'], ['chicken', 'duck', 'rabbit'], ['custom_p', 'kosher']],
  ['M7777+P7777', '9008', 'Southern Bison Ranch Meats LLC (TEST)', '600 Ranch Rd', 'Valdosta', 'GA', '31601', '2295550108', '2017-11-03', 'Meat Slaughter; Meat Processing; Voluntary Slaughter', '', 'Very Small', 'Lowndes', '13185', 30.83, -83.28, 1, 1, ['bison', 'steer'], ['bison', 'beef'], []],
  ['V9100', '9009', 'Future Protein Labs (TEST)', '1 Science Pkwy', 'Atlanta', 'GA', '30318', '4045550109', '2024-02-01', 'Voluntary Processing', '', 'Small', 'Fulton', '13121', 33.78, -84.41, null, 1, [], ['chicken'], ['cell']],
  ['G1632', '9010', 'Golden Yolk Egg Products (TEST)', '88 Hen House Rd', 'Dalton', 'GA', '30720', '7065550110', '1995-05-05', 'Egg Products', '', 'Large', 'Whitfield', '13313', 34.77, -84.97, null, 4, [], [], []],
  ['M8800+P8800', '9011', 'Lowcountry Turkey & Pork Inc (TEST)', '5 Mill Rd', 'Charleston', 'SC', '29401', '8435550111', '2010-07-07', 'Meat Slaughter; Poultry Slaughter; Meat Processing; Poultry Processing', '', 'Small', 'Charleston', '45019', 32.78, -79.93, 3, 3, ['market_swine', 'sow', 'turkey'], ['pork', 'turkey'], []],
  ['M4321', '9012', 'Prairie Beef Packers Corp (TEST)', '1 Packer Way', 'Amarillo', 'TX', '79101', '8065550112', '1985-03-03', 'Meat Slaughter; Meat Processing', '', 'Large', 'Potter', '48375', 35.20, -101.83, 5, 5, ['steer', 'heifer', 'beef_cow'], ['beef'], ['raw_intact']],
];

const csv = (rows) => rows.map((r) => r.map((v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n') + '\n';
const dirRows = [dirHeaders], supRows = [supHeaders];
for (const f of F) {
  const [nums, id, co, street, city, st, zip, phone, grant, acts, dbas, size, county, fips, lat, lon, sv, pv, sl, pr, flags] = f;
  dirRows.push([nums, id, co, street, city, st, zip, phone, grant, acts, dbas, 'Test', size, '2026-12-18', county, fips]);
  supRows.push([id, nums, co, st, size, county, fips, lat, lon, sv ? `${sv}.0` : '', pv ? `${pv}.0` : '',
    ...speciesS.map((c) => (sl.includes(c.replace('_slaughter', '')) ? 'Yes' : '')),
    ...speciesP.map((c) => (pr.includes(c.replace('_processing', '')) ? 'Yes' : '')),
    flags.includes('custom_m') ? 'Yes' : '', flags.includes('custom_p') ? 'Yes' : '',
    flags.includes('halal') ? 'Yes' : '', flags.includes('kosher') ? 'Yes' : '', flags.includes('cell') ? 'Yes' : '',
    flags.includes('rte') ? 'Yes' : '', flags.includes('nrte') ? 'Yes' : '', flags.includes('raw_intact') ? 'Yes' : '']);
}
const recalls = [
  { field_title: 'Sample Creek Meats LLC (TEST) Recalls Ground Beef Products Due to Possible Foreign Matter Contamination', field_recall_number: '901-2026', field_recall_date: '2026-11-20', field_recall_type: 'Active Recall', field_recall_classification: 'Class II', field_recall_reason: 'Product Contamination', field_risk_level: 'Low - Class II', field_states: 'Georgia, South Carolina', field_active_notice: 'True', field_establishment: 'Sample Creek Meats LLC (TEST)', field_summary: '<p>TEST DATA. The products bear establishment number “EST. 1234” inside the USDA mark of inspection.</p>', langcode: 'English' },
  { field_title: 'Hilltop Sausage Company (TEST) Recalls Smoked Sausage Due to Misbranding', field_recall_number: '902-2026', field_recall_date: '2026-08-02', field_recall_type: 'Closed Recall', field_recall_classification: 'Class III', field_recall_reason: 'Misbranding', field_states: 'Georgia', field_active_notice: 'False', field_establishment: 'Hilltop Sausage Company (TEST)', field_summary: '<p>TEST DATA. The products bear establishment number “EST. 3456A” inside the USDA mark of inspection.</p>', langcode: 'English' },
  { field_title: 'FSIS Issues Public Health Alert for Chicken Products (TEST)', field_recall_number: 'PHA-09012025-01', field_recall_date: '2025-09-01', field_recall_type: 'Public Health Alert', field_recall_classification: 'Public Health Alert', field_recall_reason: 'Misbranding, Unreported Allergens', field_states: 'Nationwide', field_active_notice: 'False', field_establishment: 'Red Clay Poultry Co (TEST)', field_summary: '<p>TEST DATA. No establishment number listed in this notice.</p>', langcode: 'English' },
  { field_title: 'Prairie Beef Packers (TEST) Recalls Beef Products Due to Possible E. coli O157:H7', field_recall_number: '903-2025', field_recall_date: '2025-05-15', field_recall_type: 'Closed Recall', field_recall_classification: 'Class I', field_recall_reason: 'Product Contamination', field_states: 'Texas, Oklahoma', field_active_notice: 'False', field_establishment: 'Prairie Beef Packers Corp (TEST)', field_summary: '<p>TEST DATA. The products bear establishment number “EST. M-4321” inside the USDA mark of inspection.</p>', langcode: 'English' },
  { field_title: 'Spanish duplicate (TEST)', field_recall_number: '901-2026', field_recall_date: '2026-11-20', langcode: 'Spanish', field_summary: 'EST. 1234' },
];
const dir = p('data', 'fixtures');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/mpi.csv`, csv(dirRows));
fs.writeFileSync(`${dir}/supplement.csv`, csv(supRows));
fs.writeFileSync(`${dir}/recalls.json`, JSON.stringify(recalls, null, 2));
fs.writeFileSync(`${dir}/FIXTURE`, 'These files are fake test data. Never deploy a build made from them.\n');
console.log(`✔ wrote ${F.length} fake facilities + ${recalls.length} fake recalls to data/fixtures/`);
