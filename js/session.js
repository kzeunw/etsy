// Session engine: decides what to ask next. No DOM in here.
// A card is {mode, id, item}: one skill of one element, or one idea.
import { level } from './store.js';

/** The order in which the daily mix opens up skills for each element. */
export const SKILLS = ['locate', 'symbol', 'he', 'place', 'clue', 'uses'];
const EXAM = 40;

export function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Everyday elements first, and within a tier by atomic number, so neighbours are learned together. */
export const introOrder = (items) => items.slice().sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0) || (a.z ?? 0) - (b.z ?? 0));

const card = (mode, item) => ({ mode, id: item.id, item });

/**
 * What a session would contain right now.
 * pools: {skill: [items that can be asked]}, plus pools.ideas. mode: a skill, 'ideas' or 'mix'.
 */
export function plan({ mode, type, pools, store, newPer }, now = Date.now(), rnd = Math.random) {
  const modes = mode === 'mix' ? [...SKILLS, 'ideas'] : [mode];
  const all = modes.flatMap((m) => (pools[m] || []).map((item) => card(m, item)));
  const rec = (c) => store.rec(c.mode, c.id);

  if (type === 'test') return { cards: mode === 'mix' ? shuffle(all, rnd).slice(0, EXAM) : all, due: 0, fresh: 0 };
  if (type === 'weak') {
    const weak = all.filter((c) => rec(c)?.m > 0 && level(rec(c)) < 3).sort((a, b) => rec(a).s - rec(b).s || rec(b).m / rec(b).n - rec(a).m / rec(a).n);
    return { cards: weak.slice(0, 20), due: weak.length, fresh: 0 };
  }

  const due = all.filter((c) => rec(c)?.n && rec(c).d <= now).sort((a, b) => rec(a).d - rec(b).d);
  const reviews = due.slice(0, 30);
  const room = reviews.length >= 25 ? Math.min(5, newPer) : newPer;
  const fresh = mode === 'mix' ? nextSteps(pools, store, room) : introOrder(pools[mode] || []).map((i) => card(mode, i)).filter((c) => !rec(c)?.n).slice(0, room);
  return { cards: [...reviews, ...fresh], due: due.length, fresh: fresh.length };
}

/** Daily mix: move started elements on to their next skill, open some new elements, and add one idea. */
function nextSteps(pools, store, room) {
  const has = Object.fromEntries(SKILLS.map((m) => [m, new Set((pools[m] || []).map((i) => i.id))]));
  const started = [], untouched = [];
  for (const item of introOrder(pools.locate || [])) {
    let any = false;
    for (const m of SKILLS) {
      if (!has[m].has(item.id)) continue;
      const r = store.rec(m, item.id);
      if (!r?.n) { (any ? started : untouched).push(card(m, item)); break; }
      any = true;
      if (r.s < 2) break; // still shaky: settle this skill before opening the next
    }
  }
  const idea = (pools.ideas || []).find((i) => !store.rec('ideas', i.id)?.n);
  const n = room - (idea ? 1 : 0);
  const opening = Math.min(untouched.length, Math.max(Math.ceil(n / 3), n - started.length));
  return [...started.slice(0, n - opening), ...untouched.slice(0, opening), ...(idea ? [card('ideas', idea)] : [])];
}

/** Shuffles, then pulls apart cards about the same element, whose answers would give each other away. */
export function spread(cards, rnd) {
  const out = shuffle(cards, rnd);
  for (let i = 1; i < out.length; i++) {
    if (out[i].id !== out[i - 1].id) continue;
    const j = out.findIndex((c, k) => k > i && c.id !== out[i].id);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export class Session {
  constructor({ cards, type, store }, rnd = Math.random) {
    Object.assign(this, { type, store });
    this.queue = spread(cards, rnd).map((c) => ({ ...c, key: `${c.mode}.${c.id}`, need: 0, asked: 0 }));
    this.total = this.queue.length;
    this.results = new Map(); // key -> {card, result: 'clean' | 'hint' | 'miss', guess} (first attempt)
    this.streak = 0;
    this.started = Date.now();
  }

  get repeats() { return this.type !== 'test'; }
  get current() { return this.queue[0]; }
  get done() { return this.total - new Set(this.queue.map((q) => q.key)).size; }

  answer({ ok, hinted = false, ms = 0, guess = null, quick }) {
    const q = this.queue.shift();
    q.asked++;
    if (!this.results.has(q.key)) {
      this.results.set(q.key, { card: q, result: ok ? (hinted ? 'hint' : 'clean') : 'miss', guess });
      this.store.grade(q.mode, q.id, { ok, hinted, ms, guess, quick });
    }
    this.streak = ok && !hinted ? this.streak + 1 : 0;
    if (!this.repeats) return;
    if (!ok) { q.need = 2; this.#requeue(q, 3); }
    else if (hinted) { q.need = 1; this.#requeue(q, 4); }
    else if (q.need > 1) { q.need--; this.#requeue(q, 7); }
    else if (q.need === 1) { q.need = 0; this.store.relearned(q.mode, q.id); }
  }

  #requeue(q, gap) { this.queue.splice(Math.min(gap, this.queue.length), 0, q); }

  score() {
    const v = [...this.results.values()].map((r) => r.result);
    const clean = v.filter((x) => x === 'clean').length, hinted = v.filter((x) => x === 'hint').length;
    return { asked: v.length, clean, hinted, missed: v.length - clean - hinted, pct: v.length ? Math.round((clean + hinted * 0.5) / v.length * 100) : 0, ms: Date.now() - this.started };
  }
}
