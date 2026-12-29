// Answer checking, in English and Hebrew. Forgiving about accents, spelling variants and small typos,
// but never lets one element's name pass for another's (magnesium is not a typo of manganese).

const FINALS = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

export function normalize(s) {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '') // accents, Hebrew vowel points
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/['’‘`´"“”׳״]/g, '')
    .replace(/[^a-z0-9א-ת]+/g, ' ')
    .trim();
}

/** Comparison key: no spaces, and Hebrew double yod/vav count as single, since both spellings are used. */
export const key = (s) => normalize(s).replace(/ /g, '').replace(/יי/g, 'י').replace(/וו/g, 'ו');

export function distance(a, b, max = 4) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(p[j] + 1, row[j - 1] + 1, p[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
    }
    p2 = p; p = row;
  }
  return p[b.length];
}

const allowance = (len) => (len <= 4 ? 0 : len <= 7 ? 1 : len <= 12 ? 2 : 3);

export class Judge {
  constructor(elements) {
    this.keys = { name: new Map(), he: new Map() }; // text -> element id
    this.own = { name: new Map(), he: new Map() }; // element id -> Set of texts
    this.symbols = new Map(elements.map((e) => [e.id.toLowerCase(), e.id]));
    for (const e of elements) {
      const he = [e.he, ...e.heAlt];
      for (const [field, list] of [['name', [e.name, ...e.alt, ...he]], ['he', he]]) {
        const own = new Set(list.map(key));
        this.own[field].set(e.id, own);
        for (const k of own) this.keys[field].set(k, e.id);
      }
    }
  }

  /**
   * field 'name' takes English or Hebrew, 'he' only Hebrew.
   * @returns {{verdict:'right'|'typo'|'wrong'|'close'|'symbol'|'latin'|'empty', guess?:string}}
   *   guess = the element the player actually named, when it was a different one.
   */
  check(input, e, field = 'name', { strict = false } = {}) {
    const g = key(input);
    if (!g) return { verdict: 'empty' };
    if (field === 'he' && /[a-z]/.test(g)) return { verdict: 'latin' };
    const own = this.own[field].get(e.id);
    if (own.has(g)) return { verdict: 'right' };
    const exact = this.keys[field].get(g);
    if (exact) return { verdict: 'wrong', guess: exact };
    if (this.symbols.has(g)) return { verdict: 'symbol' };

    let mine = 99, best = 99, bestId = null;
    for (const [k, id] of this.keys[field]) {
      let d = distance(g, k);
      if (own.has(k)) { if (d <= allowance(k.length)) mine = Math.min(mine, d); continue; }
      if (d && k.startsWith(g)) d -= 0.5; // half-typed beats misspelt
      if (d <= allowance(k.length) && d < best) { best = d; bestId = id; }
    }
    if (mine < 99) {
      if (mine < best && !strict) return { verdict: 'typo' };
      if (mine <= best) return { verdict: 'close' };
    }
    return bestId ? { verdict: 'wrong', guess: bestId } : { verdict: 'wrong' };
  }

  checkSymbol(input, e) {
    const g = normalize(input).replace(/ /g, '');
    if (!g) return { verdict: 'empty' };
    if (g === e.id.toLowerCase()) return { verdict: 'right' };
    if (this.own.name.get(e.id).has(key(input))) return { verdict: 'fullname' };
    const guess = this.symbols.get(g);
    return guess ? { verdict: 'wrong', guess } : { verdict: 'wrong' };
  }

  /** Which element is this, if any? Used when any element may be named. */
  identify(input) {
    const g = key(input);
    if (!g) return null;
    const exact = this.keys.name.get(g);
    if (exact) return exact;
    let best = 99, id = null, tie = false;
    for (const [k, i] of this.keys.name) {
      const d = distance(g, k);
      if (d > allowance(k.length)) continue;
      if (d < best) { best = d; id = i; tie = false; } else if (d === best && i !== id) tie = true;
    }
    return tie ? null : id;
  }

  /** True when the text could still grow into the name of another element in the set. */
  couldGrow(input, id, among) {
    const g = key(input);
    for (const [k, i] of this.keys.name) if (i !== id && among.has(i) && k.startsWith(g)) return true;
    return false;
  }
}

/**
 * Free-text answers: which of the points did the player mention?
 * points: [sentence, 'keyword|keyword']. Keywords match the start of a word; a trailing dot means the whole word.
 * @returns indexes of the points found
 */
export function mentioned(input, points) {
  const text = ' ' + normalize(input) + ' ';
  const words = text.trim().split(' ');
  return points.flatMap(([, kws], i) => kws.split('|').some((raw) => {
    const whole = raw.endsWith('.'), k = normalize(whole ? raw.slice(0, -1) : raw);
    if (text.includes(' ' + k + (whole ? ' ' : ''))) return true;
    return !whole && k.length >= 6 && !k.includes(' ') && words.some((w) => w.length >= k.length - 1 && [0, 1, -1].some((n) => distance(w.slice(0, k.length + n), k, 1) <= 1));
  }) ? [i] : []);
}

/** Letter-pattern hint. Level 1 shows first letters, each further level one more per word. */
export function hint(text, level) {
  return text.split(' ').map((w) => {
    let shown = 0;
    const cap = Math.max(1, Math.ceil(w.replace(/[^\p{L}]/gu, '').length * 0.6));
    return [...w].map((ch) => (!/\p{L}/u.test(ch) ? ch : shown++ < Math.min(level, cap) ? ch : '_')).join('');
  }).join('  ');
}
