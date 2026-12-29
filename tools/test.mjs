// node tools/test.mjs   Checks the dataset, the answer checker and the session engine.
import fs from 'fs';
import assert from 'assert/strict';
import { Judge, normalize, key, hint, mentioned } from '../js/answers.js';
import { Store, level } from '../js/store.js';
import { Session, plan, SKILLS } from '../js/session.js';
import { FACTS } from '../data/facts.js';
import { FAMILIES, IDEAS, LENSES } from '../data/ideas.js';

const E = JSON.parse(fs.readFileSync(new URL('../data/elements.json', import.meta.url)));
const by = new Map(E.map((e) => [e.id, e]));
const J = new Judge(E);
let n = 0, failed = 0;
const t = (name, fn) => { try { fn(); n++; console.log('ok    ' + name); } catch (err) { failed++; console.log(`FAIL  ${name}\n      ${err.message.split('\n').slice(0, 12).join('\n      ')}`); } };
const v = (text, id, field, o) => J.check(text, by.get(id), field, o).verdict;

// ---------- data ----------
t('118 elements in order, all fields present', () => {
  assert.deepEqual(E.map((e) => e.z), Array.from({ length: 118 }, (_, i) => i + 1));
  assert.equal(by.size, 118);
  for (const e of E) { assert.ok(FAMILIES[e.fam], e.id); assert.match(e.he, /^[א-ת]+$/, e.id); assert.ok(e.mass && e.year && e.tier, e.id); }
});
t('no two elements share a cell, and known cells are right', () => {
  const cells = new Set(E.map((e) => (e.f != null ? `f${e.f}/${e.p}` : `${e.g}/${e.p}`)));
  assert.equal(cells.size, 118);
  for (const [id, g, p] of [['H', 1, 1], ['He', 18, 1], ['C', 14, 2], ['Al', 13, 3], ['Fe', 8, 4], ['Ag', 11, 5], ['Hf', 4, 6], ['Au', 11, 6], ['Pb', 14, 6], ['Rf', 4, 7], ['Og', 18, 7]]) assert.deepEqual([by.get(id).g, by.get(id).p], [g, p], id);
  assert.equal(E.filter((e) => e.f != null).length, 30);
});
t('family sizes', () => {
  const c = {}; for (const e of E) c[e.fam] = (c[e.fam] || 0) + 1;
  assert.deepEqual(c, { nonmetal: 7, noble: 7, alkali: 6, alkaline: 6, metalloid: 6, halogen: 6, post: 12, transition: 38, lanthanide: 15, actinide: 15 });
});
t('every element has uses, a trait, a fact and a name origin', () => {
  assert.deepEqual(Object.keys(FACTS).sort(), [...by.keys()].sort());
  for (const [id, f] of Object.entries(FACTS)) { assert.ok(f.uses.length && f.trait && f.fact && f.origin, id); for (const u of f.uses) assert.ok(u[0] && u[1], id); }
});
t('no clue gives away its own element', () => {
  const bad = [];
  for (const e of E) {
    const f = FACTS[e.id];
    const names = [e.name, ...e.alt].map((s) => s.toLowerCase());
    for (const s of [f.trait, f.fact, ...f.uses.map((u) => u[0])]) {
      const words = normalize(s).split(' ');
      for (const nm of names) {
        const stem = nm.length > 7 ? nm.slice(0, 6) : nm.replace(/(ium|um|ine|on)$/, '');
        if (words.some((w) => (stem.length >= 4 ? w.startsWith(stem) : w === nm))) bad.push(`${e.id}: ${s}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});
t('clue pairs are unique', () => { const s = E.map((e) => FACTS[e.id].trait); assert.equal(new Set(s).size, 118); assert.equal(new Set(E.map((e) => FACTS[e.id].fact)).size, 118); });
t('ideas point at real elements and accept their own answers', () => {
  assert.equal(new Set(IDEAS.map((i) => i.id)).size, IDEAS.length);
  for (const i of IDEAS) {
    for (const s of i.show.split(' ')) assert.ok(by.has(s), `${i.id}: ${s}`);
    assert.deepEqual(mentioned(i.points.map((p) => p[0]).join('. '), i.points), i.points.map((_, k) => k), i.id);
    assert.ok(i.need <= i.points.length, i.id);
  }
});
t('every use is recognised when typed as shown', () => { const bad = []; for (const [id, f] of Object.entries(FACTS)) f.uses.forEach((u, k) => { if (!mentioned(u[0], f.uses).includes(k)) bad.push(`${id}: ${u[0]}`); }); assert.deepEqual(bad, []); });
t('every numeric lens has data', () => { for (const k of ['en', 'r', 'mp', 'den']) { assert.ok(LENSES[k]); assert.ok(E.filter((e) => e[k] != null).length > 85, k); } });

// ---------- answers ----------
t('every name, alternative and Hebrew name is accepted', () => {
  for (const e of E) { for (const s of [e.name, ...e.alt, e.he, ...e.heAlt]) assert.equal(v(s, e.id), 'right', s); for (const s of [e.he, ...e.heAlt]) assert.equal(v(s, e.id, 'he'), 'right', s); assert.equal(J.checkSymbol(e.id.toUpperCase(), e).verdict, 'right'); }
});
t('no name is ever accepted for a different element', () => {
  for (const a of E) for (const b of E) if (a !== b) for (const [s, f] of [[b.name, 'name'], [b.he, 'name'], [b.he, 'he']]) assert.ok(!['right', 'typo'].includes(v(s, a.id, f)), `${s} accepted for ${a.name}`);
});
t('forgiving input', () => {
  for (const [s, id] of [['alumium', 'Al'], ['flourine', 'F'], ['phosphorous', 'P'], ['berylium', 'Be'], ['praseodimium', 'Pr'], ['molybdnum', 'Mo'], ['צזיומ', 'Cs'], ['אלומניום', 'Al']]) assert.ok(['right', 'typo'].includes(v(s, id)), s);
  assert.equal(v('מֵימָן', 'H', 'he'), 'right'); assert.equal(v('sulphur', 'S'), 'right'); assert.equal(v('cesium', 'Cs'), 'right');
  assert.equal(v('flourine', 'F', 'name', { strict: true }), 'close');
});
t('lookalikes stay apart, and nudges replace unfair misses', () => {
  for (const [s, id, g] of [['magnesium', 'Mn', 'Mg'], ['manganese', 'Mg', 'Mn'], ['thallium', 'Tm', 'Tl'], ['radium', 'Rn', 'Ra'], ['כסף', 'Hg', 'Ag'], ['כספית', 'Ag', 'Hg'], ['terbium', 'Er', 'Tb'], ['rhodium', 'Ru', 'Rh']]) { const r = J.check(s, by.get(id)); assert.equal(r.verdict, 'wrong', s); assert.equal(r.guess, g, s); }
  assert.equal(v('fe', 'Fe'), 'symbol'); assert.equal(v('iron', 'Fe', 'he'), 'latin'); assert.equal(J.checkSymbol('iron', by.get('Fe')).verdict, 'fullname'); assert.equal(J.checkSymbol('ir', by.get('Fe')).guess, 'Ir');
});
t('free-text answers', () => {
  const u = (id, s) => mentioned(s, FACTS[id].uses).length;
  assert.ok(u('W', 'light bulb filaments')); assert.ok(u('W', 'drill bits')); assert.ok(u('He', 'baloons')); assert.ok(u('Li', 'phone batteries')); assert.ok(u('Pb', 'car battery'));
  assert.equal(u('W', 'no idea'), 0); assert.equal(u('Mg', 'carbon'), 0); assert.equal(u('Li', ''), 0); assert.equal(u('Au', 'fertiliser'), 0);
});
t('fill the table: silver waits while mercury could still follow', () => {
  const left = new Set(by.keys());
  assert.equal(J.identify('כסף'), 'Ag'); assert.ok(J.couldGrow('כסף', 'Ag', left)); left.delete('Hg'); assert.ok(!J.couldGrow('כסף', 'Ag', left));
  assert.equal(J.identify('tungstn'), 'W'); assert.equal(J.identify('xx'), null);
});
t('hints never print the full answer', () => { for (const e of E) for (const s of [e.name, e.he]) if (s.length > 4) assert.ok(hint(s, 99).includes('_'), s); });

// ---------- sessions ----------
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, x) => { m[k] = x; } }; };
const pools = { ...Object.fromEntries(SKILLS.map((m) => [m, m === 'uses' ? E.filter((e) => !FACTS[e.id].noUse) : E])), ideas: IDEAS };
const DAY = 864e5;
t('one skill: new batch, misses return, session ends', () => {
  const st = new Store(mem()), o = { mode: 'locate', type: 'learn', pools, store: st, newPer: 10 };
  const p = plan(o); assert.deepEqual(p.cards.map((c) => c.id), 'H He Li Be B C N O F Ne'.split(' '));
  const s = new Session({ cards: p.cards, type: 'learn', store: st }); const bad = s.current.id; let asks = 0, badAsks = 0;
  while (s.current && asks < 100) { const id = s.current.id; if (id === bad) badAsks++; asks++; s.answer({ ok: !(id === bad && badAsks === 1), ms: 3000 }); }
  assert.equal(badAsks, 3); assert.equal(asks, 12); assert.equal(s.done, 10); assert.equal(s.score().missed, 1);
  assert.equal(plan(o, Date.now() + 2 * DAY).due, 1); assert.equal(plan(o, Date.now() + 4 * DAY).due, 10);
});
t('daily mix: opens skills in order and reaches everything', () => {
  const st = new Store(mem()); let now = 1e12, days = 0; const opened = new Map(); let maxLoad = 0;
  const realNow = Date.now; Date.now = () => now;
  try {
    const total = SKILLS.reduce((a, m) => a + pools[m].length, 0) + IDEAS.length;
    while (Object.keys(st.records).length < total && days < 200) {
      const p = plan({ mode: 'mix', type: 'learn', pools, store: st, newPer: 10 }, now);
      maxLoad = Math.max(maxLoad, p.cards.length);
      for (const c of p.cards) if (SKILLS.includes(c.mode) && !st.rec(c.mode, c.id)) { const k = opened.get(c.id) ?? -1, i = SKILLS.indexOf(c.mode); assert.ok(i > k, c.id); opened.set(c.id, i); }
      const s = new Session({ cards: p.cards, type: 'learn', store: st });
      while (s.current) s.answer({ ok: true, ms: 9000 });
      now += DAY; days++;
    }
    assert.equal(Object.keys(st.records).length, total);
    console.log(`      all ${total} cards opened after ${days} daily sessions, longest session ${maxLoad} cards`);
  } finally { Date.now = realNow; }
});
t('daily mix: a shaky skill holds back the next one', () => {
  const st = new Store(mem()); st.grade('locate', 'H', { ok: false, ms: 1 });
  const p = plan({ mode: 'mix', type: 'learn', pools, store: st, newPer: 10 });
  assert.ok(!p.cards.some((c) => c.id === 'H')); assert.equal(p.cards.length, 10); assert.equal(p.cards.filter((c) => c.mode === 'ideas').length, 1);
});
t('cards about one element are kept apart', () => {
  const cards = SKILLS.flatMap((m) => ['Fe', 'Cu', 'Au'].map((id) => ({ mode: m, id, item: by.get(id) })));
  let touching = 0; for (let k = 0; k < 200; k++) { const s = new Session({ cards, type: 'test', store: new Store(mem()) }); touching += s.queue.slice(1, 12).filter((q, i) => q.id === s.queue[i].id).length; }
  assert.ok(touching < 60, `${touching} touching pairs in 200 shuffles`);
});
t('strength grows only when a review was due, and falls on a miss', () => {
  const st = new Store(mem()); let now = 1e12; const g = (x) => st.grade('clue', 'Fe', { ms: 3000, ...x }, now);
  assert.equal(g({ ok: true }).s, 3); assert.equal(g({ ok: true }).s, 3);
  for (let i = 0; i < 2; i++) { now += 100 * DAY; g({ ok: true }); }
  assert.equal(level(st.rec('clue', 'Fe')), 3); assert.equal(g({ ok: false, guess: 'Cu' }).s, 2); assert.equal(st.rec('clue', 'Fe').w.Cu, 1);
});
t('full run asks everything once, the mixed exam asks 40', () => {
  const st = new Store(mem());
  const s = new Session({ cards: plan({ mode: 'place', type: 'test', pools, store: st }).cards, type: 'test', store: st }); const seen = new Set();
  while (s.current) { assert.ok(!seen.has(s.current.id)); seen.add(s.current.id); s.answer({ ok: seen.size % 2 === 0 }); } assert.equal(seen.size, 118);
  assert.equal(plan({ mode: 'mix', type: 'test', pools, store: st }).cards.length, 40);
});
t('saved progress survives a reload', () => { const m = mem(); const a = new Store(m); a.grade('he', 'Fe', { ok: true, ms: 1 }); a.setHook('Fe', 'rusty'); const b = new Store(m); assert.equal(b.rec('he', 'Fe').n, 1); assert.equal(b.hook('Fe'), 'rusty'); });

console.log(`\n${n} checks passed${failed ? `, ${failed} FAILED` : ''}`);
process.exitCode = failed ? 1 : 0;
