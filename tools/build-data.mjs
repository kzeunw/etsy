// node tools/build-data.mjs <cache-dir>
// Turns the raw PubChem and Wikidata downloads into data/elements.json.
import fs from 'fs';
import path from 'path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/build-data.mjs <cache-dir>');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const pub = read('pubchem.json').Table;
const cols = pub.Columns.Column;
const rows = pub.Row.map((r) => Object.fromEntries(r.Cell.map((c, i) => [cols[i], c])));
const wiki = new Map(read('wikidata.json').results.bindings.map((b) => [Number(b.n.value), b]));

// Covalent radii in pm for elements 1 to 96: Cordero et al., Dalton Trans. 2008, 2832.
// (PubChem's radii mix several definitions, which hides the trend.)
const RADII = [31, 28, 128, 96, 84, 76, 71, 66, 57, 58, 166, 141, 121, 111, 107, 105, 102, 106, 203, 176, 170, 160, 153, 139, 139, 132, 126, 124, 132, 122, 122, 120, 119, 120, 120, 116, 220, 195, 190, 175, 164, 154, 147, 146, 142, 139, 145, 144, 142, 139, 139, 138, 139, 140, 244, 215, 207, 204, 203, 201, 199, 198, 198, 196, 194, 192, 192, 189, 190, 187, 187, 175, 170, 162, 151, 144, 141, 136, 136, 132, 145, 146, 148, 140, 150, 150, 260, 221, 215, 206, 200, 196, 190, 187, 180, 169];

// IUPAC spellings, with the common alternatives accepted as answers.
const NAME = { Al: 'Aluminium', Cs: 'Caesium' };
const ALT = { Al: ['Aluminum'], Cs: ['Cesium'], S: ['Sulphur'], W: ['Wolfram'], Hg: ['Quicksilver'], Nb: ['Columbium'] };
// Other Hebrew spellings in real use, accepted next to the Wikidata label.
const HE_ALT = { Ne: ['ניאון'], Al: ['חמרן'], Si: ['סיליקון'], Nb: ['ניוביום'], Cs: ['צזיום'], Bi: ['ביסמות'], W: ['וולפרם'], Rn: ['ראדון'], Ds: ['דרמשטאדטיום'], Y: ['יטריום'], Yb: ['יטרביום'], Tc: ['טכניציום'], V: ['ואנדיום'], As: ['ארסניק'], Pt: ['פלטינום'], At: ['אסטאטין'], Og: ['אוגנסון'], Sg: ['סיבורגים'] };
// PubChem gives a near miss, a disputed claim or "Ancient" for these; use the accepted discovery or first isolation.
const YEAR = { F: 1886, Al: 1825, Ca: 1808, Si: 1824, Ru: 1844, Pd: 1802, Bh: 1981 };

// PubChem rounds these further than the usual published value.
const MASS = { Li: '6.94', S: '32.06', Ar: '39.95', Ca: '40.078', Fe: '55.845', Cu: '63.546', Zn: '65.38', Kr: '83.798', Ru: '101.07', Cd: '112.414', Ba: '137.327', Nd: '144.242', Sm: '150.36', Er: '167.259', Os: '190.23', Pb: '207.2' };

const TIER1 = 20;
const TIER2 = new Set('Ti Cr Mn Fe Co Ni Cu Zn Ga As Br Kr Sr Ag Cd Sn I Xe Cs Ba W Pt Au Hg Pb Bi Rn Ra U Pu'.split(' '));

function place(z) {
  const starts = [1, 3, 11, 19, 37, 55, 87, 119];
  const p = starts.findIndex((s) => z < s);
  const i = z - starts[p - 1];
  if (p === 1) return { p, g: z === 1 ? 1 : 18 };
  if (p <= 3) return { p, g: i < 2 ? i + 1 : i + 11 };
  if (p <= 5) return { p, g: i + 1 };
  if (i < 2) return { p, g: i + 1 };
  if (i <= 16) return { p, g: null, f: i - 2 }; // the detached rows, 15 wide
  return { p, g: i - 13 };
}

function family(z, sym, group, block) {
  if ('Li Na K Rb Cs Fr'.split(' ').includes(sym)) return 'alkali';
  if (group === 2) return 'alkaline';
  if (block === 'La') return 'lanthanide';
  if (block === 'Ac') return 'actinide';
  if (group >= 3 && group <= 12) return 'transition';
  if (group === 17) return 'halogen';
  if (group === 18) return 'noble';
  if ('B Si Ge As Sb Te'.split(' ').includes(sym)) return 'metalloid';
  if ('H C N O P S Se'.split(' ').includes(sym)) return 'nonmetal';
  return 'post';
}

const num = (s) => (s === '' || s == null ? null : Number(s));
const celsius = (s) => (num(s) == null ? null : Math.round(num(s) - 273.15));
const out = rows.map((r) => {
  const z = Number(r.AtomicNumber), sym = r.Symbol, w = wiki.get(z), at = place(z);
  if (w.sym.value !== sym) throw new Error(`symbol mismatch at ${z}`);
  const he = w.he.value;
  const block = at.f != null ? 'f' : at.g <= 2 || z === 2 ? 's' : at.g <= 12 ? 'd' : 'p';
  const heavy = z >= 104;
  return {
    id: sym, z, name: NAME[sym] || r.Name, alt: ALT[sym] || [], he, heAlt: (HE_ALT[sym] || []).filter((x) => x !== he),
    mass: MASS[sym] ? MASS[sym] : Number(r.AtomicWeight) > 0 ? (z > 83 && ![90, 91, 92].includes(z) || z === 43 || z === 61 ? `(${Math.round(Number(r.AtomicWeight))})` : String(Number(Number(r.AtomicWeight).toFixed(3)))) : '',
    ...at, block, fam: family(z, sym, at.g, at.f != null ? (at.p === 6 ? 'La' : 'Ac') : ''),
    tier: z <= TIER1 ? 1 : TIER2.has(sym) ? 2 : heavy ? 5 : at.f != null ? 4 : 3,
    state: heavy ? 'unknown' : r.StandardState.toLowerCase(),
    mp: celsius(r.MeltingPoint), bp: celsius(r.BoilingPoint), den: num(r.Density), en: num(r.Electronegativity), r: RADII[z - 1] ?? null,
    year: YEAR[sym] ?? (r.YearDiscovered === 'Ancient' ? 'Ancient' : Number(r.YearDiscovered)),
  };
});
const file = new URL('../data/elements.json', import.meta.url);
fs.writeFileSync(file, '[\n' + out.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(`${out.length} elements written`);
