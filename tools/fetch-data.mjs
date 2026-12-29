// node tools/fetch-data.mjs <cache-dir>
// Saves the two raw sources (PubChem's periodic table, Wikidata's labels) for build-data.mjs.
import fs from 'fs';
import path from 'path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/fetch-data.mjs <cache-dir>');
fs.mkdirSync(dir, { recursive: true });

async function get(url, file) {
  const r = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'element-study-game/1.0' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const text = await r.text();
  JSON.parse(text);
  fs.writeFileSync(path.join(dir, file), text);
  console.log(file, text.length);
}

await get('https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON', 'pubchem.json');

const sparql = `SELECT ?n ?sym ?en ?he (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts) (SAMPLE(?t) AS ?title) WHERE {
  ?e wdt:P31 wd:Q11344; wdt:P1086 ?n; wdt:P246 ?sym.
  ?e rdfs:label ?en. FILTER(LANG(?en)="en")
  OPTIONAL { ?e rdfs:label ?he. FILTER(LANG(?he)="he") }
  OPTIONAL { ?e skos:altLabel ?alt. FILTER(LANG(?alt)="he") }
  OPTIONAL { ?a schema:about ?e; schema:isPartOf <https://he.wikipedia.org/>; schema:name ?t. }
  FILTER(?n <= 118)
} GROUP BY ?n ?sym ?en ?he ORDER BY ?n`;
await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(sparql), 'wikidata.json');
