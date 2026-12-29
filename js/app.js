import { Table, address, offBy } from './table.js';
import { Judge, hint, mentioned, key } from './answers.js';
import { Store, level } from './store.js';
import { Session, plan, SKILLS } from './session.js';
import { FACTS } from '../data/facts.js';
import { FAMILIES, IDEAS, LENSES } from '../data/ideas.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const mmss = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const he = (e, cls = '') => `<span lang="he" dir="rtl" class="${cls}">${e.he}</span>`;

const MODES = {
  mix: { title: 'Daily mix', note: 'The recommended path. Every element opens up skill by skill, with reviews when they are due.' },
  locate: { title: 'Name from its place' },
  place: { title: 'Place from its name' },
  symbol: { title: 'Symbols, both ways' },
  he: { title: 'Hebrew names' },
  clue: { title: 'Name from its story' },
  uses: { title: 'What it is for' },
  ideas: { title: 'Why the table works' },
};
const LEVELS = ['New', 'Learning', 'Familiar', 'Mastered'];
const RANGES = [[1, 'First 20 elements'], [2, 'Everyday elements (50)'], [3, 'Plus the rest of the main table (75)'], [4, 'Everything up to 103'], [5, 'All 118']];
const SESSION_HELP = {
  learn: 'Reviews what you are about to forget, then adds something new. Misses come back until they stick.',
  test: 'Every selected card once, in random order, scored and timed.',
  weak: 'Only what you have missed before and not mastered yet.',
};
const OPTIONS = [
  ['tint', 'Colour the families while asking', 'Easier: the colours hint at the answer.'],
  ['retype', 'Repeat the answer after a miss', 'Typing it, or clicking the right place, helps it stick.'],
  ['strict', 'Require exact spelling', 'Capital letters and accents never matter.'],
  ['autoNext', 'Move on automatically when right', 'Only for things you already know. New ones wait, so you can read.'],
];

const store = new Store();
const S = store.settings;
let E, by, judge, table, session, q, view = 'loading', timer, clock, fill, picked = null, pickedFam = null;

// ---------- data ----------
const inRange = (e) => e.tier <= S.upTo;
const inPool = (e) => inRange(e) && (!S.families || S.families.includes(e.fam));
const askable = (e, mode) => mode !== 'uses' || !FACTS[e.id].noUse;
const pools = () => ({ ...Object.fromEntries(SKILLS.map((m) => [m, E.filter((e) => inPool(e) && askable(e, m))])), ideas: IDEAS });
const mastery = (e) => SKILLS.filter((m) => askable(e, m)).map((m) => level(store.rec(m, e.id)));
const average = (e) => { const l = mastery(e); return l.reduce((a, b) => a + b, 0) / l.length; };
const masteryStep = (e) => { const a = average(e); return a === 0 ? 0 : a < 1.5 ? 1 : a < 2.75 ? 2 : 3; };

// ---------- colour ----------
const famColour = (e) => ({ bg: `color-mix(in oklab, var(--${e.fam}) var(--tint), var(--panel))`, edge: `var(--${e.fam})` });
const inkOn = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#101418' : '#ffffff'; };
const isLight = () => getComputedStyle(document.documentElement).colorScheme === 'light';
// One hue, from "near the background" to "far from it", in either theme.
const ramp = () => (isLight() ? ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'] : ['#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#9dc8f7', '#cce3fd']);
const masteryColour = (e) => { const s = masteryStep(e), bg = css('--m' + s); return { bg, ink: inkOn(bg) }; };
const BLOCKS = { s: 'alkali', p: 'metalloid', d: 'transition', f: 'lanthanide' };
const STATES = { solid: ['Solid', 'lanthanide'], liquid: ['Liquid', 'noble'], gas: ['Gas', 'halogen'], unknown: ['Not known: too short-lived', null] };
const mixOf = (name) => (name ? { bg: `color-mix(in oklab, var(--${name}) var(--tint), var(--panel))`, edge: `var(--${name})` } : null);

function lensColour(lens) {
  if (lens === 'family') return famColour;
  if (lens === 'mastery') return masteryColour;
  if (lens === 'block') return (e) => mixOf(BLOCKS[e.block]);
  if (lens === 'state') return (e) => mixOf(STATES[e.state][1]);
  const value = (e) => (lens === 'year' ? (e.year === 'Ancient' ? 1600 : Math.max(1600, e.year)) : e[lens]);
  const vals = E.map(value).filter((v) => v != null).sort((a, b) => a - b), steps = ramp();
  // melting point and density bunch up at the low end, so colour by rank rather than raw value
  const at = (v) => steps[Math.min(steps.length - 1, Math.floor(vals.filter((x) => x < v).length / vals.length * steps.length))];
  return (e) => { const v = value(e); if (v == null) return null; const bg = at(v); return { bg, ink: inkOn(bg) }; };
}
const lensValue = (e, lens) => {
  if (lens === 'family') return FAMILIES[e.fam].one;
  if (lens === 'mastery') return LEVELS[masteryStep(e)];
  if (lens === 'block') return `${e.block} block`;
  if (lens === 'state') return STATES[e.state][0];
  if (lens === 'year') return e.year === 'Ancient' ? 'Known since antiquity' : `Discovered ${e.year}`;
  return e[lens] == null ? `${LENSES[lens].name}: not measured` : `${LENSES[lens].name}: ${e[lens].toLocaleString('en', { maximumSignificantDigits: 4 })}${LENSES[lens].unit}`;
};

// ---------- shared pieces ----------
const tile = (e) => `<div class="tile" style="--f:var(--${e.fam})"><span>${e.z}</span><b>${e.id}</b></div>`;
function insetFor(e, extra = '') { table.inset.innerHTML = e ? `${tile(e)}<div><h2>${e.name}</h2>${he(e, 'he')}<p>${extra || FAMILIES[e.fam].one}</p></div>` : ''; }

/** The full story of an element. hits marks the uses the player named. */
function story(e, { hits = [], numbers = false } = {}) {
  const f = FACTS[e.id];
  const box = el('div', { className: 'facts' });
  const part = (title, node) => box.append(el('div', {}, el('h3', { textContent: title }), node));
  part('What it is for', el('ul', {}, ...f.uses.map((u, i) => el('li', { textContent: u[0], className: hits.includes(i) ? 'hit' : '' }))));
  part('What it is like', el('p', { textContent: f.trait }));
  part('Worth remembering', el('p', { textContent: f.fact }));
  part('Where the name comes from', el('p', { textContent: f.origin }));
  if (numbers) {
    const n = (v, u) => (v == null ? 'not measured' : `${v.toLocaleString('en', { maximumSignificantDigits: 5 })}${u}`);
    const rows = [['Atomic mass', e.mass], ['At room temperature', STATES[e.state][0]], ['Melts at', n(e.mp, ' °C')], ['Boils at', n(e.bp, ' °C')], ['Density', n(e.den, ' g/cm³')], ['Electronegativity', n(e.en, '')], ['Discovered', e.year === 'Ancient' ? 'In antiquity' : String(e.year)]];
    part('In numbers', el('dl', { className: 'nums' }, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])));
  }
  const input = el('input', { type: 'text', maxLength: 140, value: store.hook(e.id), placeholder: 'A picture, rhyme or story of your own' });
  input.setAttribute('aria-label', `Your memory hook for ${e.name}`);
  input.oninput = () => store.setHook(e.id, input.value);
  input.onkeydown = (ev) => { if (ev.key === 'Enter' && view === 'play') { ev.preventDefault(); focusNext(); } };
  part('Your memory hook', input);
  return box;
}
const heading = (e) => el('div', { className: 'el-head', innerHTML: `${tile(e)}<div><h2>${e.name}</h2>${he(e, 'he')}<p>${FAMILIES[e.fam].one}. ${address(e)}.</p></div>` });

// ---------- views ----------
function setView(v) {
  view = v;
  document.body.dataset.view = v;
  clearTimeout(timer); clearInterval(clock);
  table.onPick = v === 'explore' ? (e) => explorePick(e) : v === 'play' ? placePick : v === 'home' ? (e) => { openExplore(); explorePick(e); } : null;
  table.onHover = v === 'home' || v === 'explore' || v === 'results' ? hover : null;
  $('panel').scrollTop = 0;
  table.resize();
}
function hover(e) {
  if (e) insetFor(e, view === 'explore' ? lensValue(e, S.lens) : view === 'home' ? `${FAMILIES[e.fam].one}. ${LEVELS[masteryStep(e)]}.` : '');
  else if (view === 'explore' && picked) insetFor(picked, lensValue(picked, S.lens));
  else table.inset.innerHTML = '';
}

// ---------- home ----------
function radio(box, value, on) {
  for (const b of box.querySelectorAll('[role=radio]')) { const sel = b.dataset.v === value; b.setAttribute('aria-checked', sel); b.tabIndex = sel ? 0 : -1; }
  if (box.dataset.wired) return;
  box.dataset.wired = 1;
  box.addEventListener('click', (ev) => { const b = ev.target.closest('[role=radio]'); if (b) on(b.dataset.v); });
  box.addEventListener('keydown', (ev) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
    ev.preventDefault();
    const l = [...box.querySelectorAll('[role=radio]')], n = l[(l.indexOf(document.activeElement) + d + l.length) % l.length];
    on(n.dataset.v); box.querySelector(`[data-v="${n.dataset.v}"]`).focus();
  });
}

function renderHome() {
  const P = pools();
  const cardsOf = (m) => (m === 'mix' ? [...SKILLS, 'ideas'] : [m]).flatMap((k) => P[k].map((i) => level(store.rec(k, i.id))));
  const keep = document.activeElement?.closest?.('#mode') && document.activeElement.dataset.v;
  $('mode').innerHTML = Object.entries(MODES).map(([k, m]) => {
    const l = cardsOf(k);
    return `<button role="radio" data-v="${k}"><b>${m.title}</b><small>${l.filter((x) => x === 3).length} of ${l.length} mastered</small>${m.note ? `<em>${m.note}</em>` : ''}</button>`;
  }).join('');
  radio($('mode'), S.mode, (v) => { store.set('mode', v); renderHome(); });
  if (keep) $('mode').querySelector(`[data-v="${keep}"]`).focus();
  radio($('session'), S.session, (v) => { store.set('session', v); renderHome(); });

  $('pool').hidden = S.mode === 'ideas';
  $('upto').value = S.upTo;
  const focus = document.activeElement?.closest?.('#families') && document.activeElement.dataset.v;
  $('families').replaceChildren(...Object.entries(FAMILIES).map(([k, f]) => {
    const b = el('button', { type: 'button', innerHTML: `<i style="background:var(--${k})"></i>${f.name}` });
    b.dataset.v = k; b.setAttribute('aria-pressed', !S.families || S.families.includes(k));
    b.onclick = () => {
      const all = Object.keys(FAMILIES), cur = S.families || all;
      // the first click picks that family alone; further clicks add and remove
      let next = !S.families ? [k] : cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
      if (!next.length || next.length === all.length) next = null;
      store.set('families', next); renderHome();
    };
    return b;
  }));
  if (focus) $('families').querySelector(`[data-v="${focus}"]`)?.focus();

  const p = plan({ mode: S.mode, type: S.session, pools: P, store, newPer: S.newPer });
  let help = SESSION_HELP[S.session], label = 'Start';
  if (S.session === 'learn') {
    const reviews = Math.min(p.due, 30), bits = [reviews ? plural(reviews, 'review') : '', p.fresh ? `${p.fresh} new` : ''].filter(Boolean);
    if (bits.length) label = `Start: ${bits.join(', ')}`;
    else {
      const next = Math.min(...(S.mode === 'mix' ? [...SKILLS, 'ideas'] : [S.mode]).flatMap((m) => P[m].map((i) => store.rec(m, i.id)?.d ?? Infinity)));
      help = Number.isFinite(next) ? `All caught up. The next review is due ${when(next)}. A full run is good practice meanwhile.` : 'Nothing matches this selection.';
    }
  } else if (S.session === 'test') { label = `Start: ${plural(p.cards.length, 'question')}`; if (S.mode === 'mix') help = '40 random questions across every skill, scored and timed.'; }
  else if (!p.cards.length) help = 'No weak spots here yet. They appear once you have missed something.';
  else label = `Start: ${plural(p.cards.length, 'weak spot')}`;
  if (!p.cards.length && S.session === 'test') help = 'Nothing matches this selection. Pick a wider range or another family.';
  $('session-help').textContent = help;
  $('start').textContent = label;
  $('start').disabled = !p.cards.length;

  const lv = [0, 0, 0, 0]; for (const l of cardsOf(S.mode)) lv[l]++;
  $('meter').innerHTML = `<div class="meter-bar" aria-hidden="true">${lv.map((n, i) => (n ? `<i style="flex:${n};background:var(--m${i})"></i>` : '')).join('')}</div><div class="legend">${lv.map((n, i) => `<span><i style="background:var(--m${i})"></i>${LEVELS[i]} ${n}</span>`).join('')}</div>`;

  const lit = new Set(E.filter(inPool).map((e) => e.id));
  // a brand-new player sees the families; progress takes over once there is some
  table.draw({ colour: Object.keys(store.records).length ? masteryColour : famColour, lit: lit.size === 118 ? null : lit, clickable: true });
}
function when(t) {
  const h = (t - Date.now()) / 36e5;
  return h < 1 ? `in ${plural(Math.max(1, Math.round(h * 60)), 'minute')}` : h < 24 ? `in ${plural(Math.round(h), 'hour')}` : `in ${plural(Math.round(h / 24), 'day')}`;
}
function goHome() { setView('home'); table.inset.innerHTML = ''; renderHome(); }

function renderOptions() {
  $('opts').replaceChildren(...OPTIONS.map(([k, label, note]) => {
    const i = el('input', { type: 'checkbox', checked: S[k] });
    i.onchange = () => store.set(k, i.checked);
    return el('label', {}, el('span', {}, label, el('small', { textContent: note })), i);
  }));
  const sel = (label, k, opts, conv = String) => {
    const s = el('select', {}, ...opts.map(([v, l]) => new Option(l, v, false, String(S[k]) === String(v))));
    s.onchange = () => { store.set(k, conv(s.value)); if (k === 'theme') applyTheme(); renderHome(); };
    return el('label', {}, el('span', { textContent: label }), s);
  };
  $('opts').append(sel('New cards per Learn session', 'newPer', [[5, '5'], [10, '10'], [15, '15'], [25, '25']], Number), sel('Theme', 'theme', [['auto', 'Match device'], ['dark', 'Dark'], ['light', 'Light']]));
}
function applyTheme() { if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; }

// ---------- play ----------
function start(cards = null, type = S.session) {
  const list = cards || plan({ mode: S.mode, type, pools: pools(), store, newPer: S.newPer }).cards;
  if (!list.length) return;
  session = new Session({ cards: list, type, store });
  session.custom = !!cards;
  setView('play');
  $('clock').hidden = type !== 'test';
  const tick = () => { $('clock').textContent = mmss(Date.now() - session.started); };
  tick(); if (type === 'test') clock = setInterval(tick, 1000);
  ask();
}

const typed = () => q.mode !== 'place';
const freeText = () => q.mode === 'uses' || q.mode === 'ideas';
/** What has to be typed in this question: 'name', 'he' or 'symbol'. */
const field = () => (q.mode === 'he' ? 'he' : q.mode === 'symbol' && q.dir ? 'symbol' : 'name');
const answerText = (c = q) => (c.mode === 'he' ? c.item.he : c.mode === 'symbol' && c.dir ? c.item.id : c.item.name);

function ask() {
  clearTimeout(timer);
  const c = session.current;
  if (!c) return finish();
  const r = store.rec(c.mode, c.id), seen = r?.n || 0;
  c.dir ??= seen % 2; // symbols: alternate the direction from one review to the next
  c.turn ??= seen; // clues: rotate, so the element is learned and not the sentence
  q = { ...c, e: c.item, state: 'ask', hints: 0, nudged: false, t0: performance.now(), strong: (r?.s || 0) >= 3, isNew: !seen };
  const e = q.e;

  $('kicker').innerHTML = `${MODES[q.mode].title}${q.isNew ? ' · <b>new, so take a guess</b>' : ''}`;
  $('question').innerHTML = {
    locate: () => 'Which element sits here?',
    place: () => `Where does ${e.name} belong?<small>${he(e)} · Click its place in the table.</small>`,
    symbol: () => (q.dir ? `What is the symbol of ${e.name}?` : `<span class="big">${e.id}</span>Which element has this symbol?`),
    he: () => `What is ${e.name} called in Hebrew?`,
    clue: () => { const l = clueLines(e, q.turn); return `<p class="clue">${l[0]}</p><p class="clue">${l[1]}</p>Which element is this?`; },
    uses: () => `What is ${e.name} used for?<small>${he(e)} · Name at least one main use, in your own words.</small>`,
    ideas: () => `${e.q}<small>Answer in a sentence or a few key words.</small>`,
  }[q.mode]();

  $('verdict').replaceChildren(); $('reveal').replaceChildren(); $('nudge').textContent = '';
  $('hint').hidden = true; $('hint').replaceChildren();
  $('tools').hidden = false;
  $('form').hidden = !typed();
  $('form').classList.remove('solo');
  const a = $('answer');
  a.hidden = false; a.value = '';
  a.dir = field() === 'he' ? 'rtl' : 'auto';
  a.placeholder = { locate: 'Type the element', symbol: q.dir ? 'Type the symbol' : 'Type the element', he: 'הקלידו את השם', clue: 'Type the element', uses: 'It is used for…', ideas: 'Because…', place: '' }[q.mode];
  a.setAttribute('aria-label', a.placeholder);
  $('submit').textContent = 'Check';
  drawAsk();
  table.inset.innerHTML = q.mode === 'place' ? `<div><h2>${e.name}</h2>${he(e, 'he')}</div>` : '';

  const sc = session.score();
  $('prog').style.width = `${session.done / session.total * 100}%`;
  $('count').textContent = `${session.done} / ${session.total}`;
  $('score').textContent = session.streak > 2 ? `${session.streak} in a row` : sc.asked ? `${sc.pct}%` : '';
  $('panel').scrollTop = 0;
  if (typed()) a.focus({ preventScroll: true }); else document.activeElement?.blur?.();
}

const drawAsk = (row = null) => table.draw({ show: 'none', colour: S.tint ? famColour : null, target: q.mode === 'locate' ? q.id : null, targetLabel: false, clickable: q.mode === 'place', row });

/** Two of the three lines about an element, a different pair each time. */
function clueLines(e, turn) {
  const f = FACTS[e.id], uses = f.noUse ? null : `Used for: ${f.uses.map((u) => u[0][0].toLowerCase() + u[0].slice(1)).join('; ')}.`;
  const all = uses ? [f.trait, uses, f.fact] : [f.trait, f.fact];
  const skip = uses ? 2 - (turn % 3) : -1;
  return [...all.filter((_, i) => i !== skip), ...(skip >= 0 ? [all[skip]] : [])];
}

function hintSteps() {
  const e = q.e, own = q.mode !== 'ideas' && store.hook(e.id), letters = (t) => [1, 2, 3, 4].map((n) => ({ letters: hint(t, n), he: /[א-ת]/.test(t) }));
  const kind = { text: `${FAMILIES[e.fam]?.one}, number ${e.z}` };
  const steps = {
    locate: () => [kind, { text: FACTS[e.id].trait }, ...letters(e.name)],
    place: () => [{ text: `It is in row ${e.p}.`, row: e.p }, { text: `${FAMILIES[e.fam].one}. ${FAMILIES[e.fam].where}.`, row: e.p }],
    symbol: () => (q.dir ? [{ text: `Name origin: ${FACTS[e.id].origin}` }, { text: `It starts with ${e.id[0]} and has ${plural(e.id.length, 'letter')}.` }] : [kind, ...letters(e.name)]),
    he: () => letters(e.he),
    clue: () => [{ text: clueLines(e, q.turn)[2] ?? `${FAMILIES[e.fam].one}` }, kind, ...letters(e.name)],
    uses: () => [{ text: FACTS[e.id].trait }, ...[1, 2, 3].map((n) => ({ letters: hint(FACTS[e.id].uses[0][0], n) }))],
    ideas: () => [1, 2, 3].map((n) => ({ letters: hint(e.points[0][0], n) })),
  }[q.mode]();
  return own ? [{ text: `Your hook: “${own}”` }, ...steps] : steps;
}
function giveHint() {
  if (q?.state !== 'ask') return;
  const steps = hintSteps();
  if (q.hints >= steps.length) return nudge('No more hints for this one.');
  const s = steps[q.hints++];
  $('hint').hidden = false;
  // a longer letter pattern replaces the shorter one
  if (s.letters) $('hint').querySelector('.letters')?.remove();
  $('hint').append(el('span', { textContent: s.text || s.letters, className: s.letters ? 'letters' : '', dir: s.he ? 'rtl' : 'auto' }));
  if (s.row) drawAsk(s.row);
  if (typed()) $('answer').focus({ preventScroll: true });
}

function nudge(text) {
  $('nudge').textContent = text;
  const f = $('form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  if (typed()) $('answer').select();
}

function judgeTyped(text, strict) {
  return field() === 'symbol' ? judge.checkSymbol(text, q.e) : judge.check(text, q.e, field(), { strict });
}

function submit() {
  const text = $('answer').value;
  if (q.state === 'right') return next();
  if (q.state === 'wrong') {
    if (!needsRepeat()) return next();
    if (!typed()) return nudge('Click the highlighted place to go on.');
    const v = judgeTyped(text).verdict;
    return v === 'right' || v === 'typo' ? next() : nudge(text.trim() ? 'Not quite. Copy it from above.' : 'Type it once to lock it in.');
  }
  if (!typed()) return;
  if (freeText()) {
    if (!text.trim()) return;
    const points = q.mode === 'uses' ? FACTS[q.id].uses : q.e.points;
    const hits = mentioned(text, points), need = q.mode === 'uses' ? 1 : q.e.need;
    if (hits.length && hits.length < need && !q.nudged) { q.nudged = true; return nudge('Right so far. The question has a second part.'); }
    return resolve(hits.length >= need, { hits, text });
  }
  const r = judgeTyped(text, S.strict);
  if (r.verdict === 'empty') return;
  if (r.verdict === 'latin') return nudge('Type this one in Hebrew.');
  if (r.verdict === 'symbol') return nudge('That is a symbol. Type the whole name.');
  if (r.verdict === 'fullname') return nudge('That is its name. Type the one or two letters.');
  if (r.verdict === 'close' && !q.nudged) { q.nudged = true; return nudge('Very close. Check the spelling.'); }
  resolve(r.verdict === 'right' || r.verdict === 'typo', r);
}
const needsRepeat = () => S.retype && !freeText();

function placePick(e) {
  if (q?.mode !== 'place') return;
  if (q.state === 'ask') return resolve(e.id === q.id, { guess: e.id === q.id ? null : e.id });
  if (e.id === q.id) return next();
  if (q.state === 'wrong') nudge('Click the highlighted place to go on.');
}

function resolve(ok, r = {}) {
  const e = q.e, idea = q.mode === 'ideas', guess = r.guess && r.guess !== e.id ? by.get(r.guess) : null;
  Object.assign(q, { state: ok ? 'right' : 'wrong', ok, ms: performance.now() - q.t0, guess: guess?.id ?? null, graded: false });
  $('nudge').textContent = ''; $('tools').hidden = true; $('hint').hidden = true;
  showVerdict(r, guess);

  // the table answers too: the element among its column and row, and the wrong guess
  if (idea) { const lit = new Set(e.show.split(' ')); table.draw({ colour: famColour, lit }); table.inset.innerHTML = ''; }
  else {
    const near = new Set(E.filter((x) => (e.f != null ? x.f != null && x.p === e.p : (x.g === e.g && x.f == null) || (x.p === e.p && x.f == null && Math.abs(x.g - e.g) <= 2))).map((x) => x.id));
    if (guess) near.add(guess.id);
    table.draw({ show: near, colour: (x) => (near.has(x.id) ? famColour(x) : null), target: e.id, guess: guess?.id, clickable: q.mode === 'place' });
    table.inset.innerHTML = '';
  }

  if (idea) $('reveal').replaceChildren(el('div', { className: 'facts' }, el('div', {}, el('h3', { textContent: 'In short' }), el('ul', {}, ...e.points.map((p, i) => el('li', { textContent: p[0], className: r.hits?.includes(i) ? 'hit' : '' })))), el('div', {}, el('h3', { textContent: 'Why' }), el('p', { textContent: e.a }))));
  else $('reveal').replaceChildren(heading(e), story(e, { hits: r.hits }));

  const a = $('answer'), repeat = !ok && needsRepeat();
  $('form').hidden = !ok && q.mode === 'place' && repeat;
  $('form').classList.toggle('solo', !(repeat && typed()));
  a.hidden = !(repeat && typed());
  a.value = ''; a.placeholder = repeat ? `Type “${answerText()}” to go on` : '';
  $('submit').textContent = 'Next';
  if (!ok && q.mode === 'place' && repeat) $('nudge').textContent = 'Click the highlighted place to go on.';
  focusNext();
  if (!freeText()) commit();
  if (ok && S.autoNext && q.strong && !q.hints && !freeText()) timer = setTimeout(next, r.verdict === 'typo' ? 2600 : 1600);
}
const focusNext = () => { const t = $('answer').hidden ? $('submit') : $('answer'); if (!$('form').hidden) t.focus({ preventScroll: true }); };

function showVerdict(r, guess) {
  const tag = q.ok ? (q.hints ? ['hinted', '✓ Right, with a hint'] : ['right', r.verdict === 'typo' ? `✓ Right, but it is spelled ${answerText()}` : r.hits && q.mode === 'uses' ? `✓ Right, you named ${r.hits.length} of ${q.e && FACTS[q.id].uses.length}` : '✓ Right']) : ['wrong', freeText() ? (r.text ? '✗ I did not find the key point in that' : '✗ Here it is') : `✗ ${q.mode === 'place' ? (guess ? 'Not there' : 'Here it is') : `It is ${answerText()}`}`];
  const out = [el('p', { className: `v-tag ${tag[0]}`, textContent: tag[1] })];
  if (guess) {
    const where = offBy(guess, q.e), sentence = where[0].toUpperCase() + where.slice(1);
    out.push(el('p', { className: 'muted', textContent: q.mode === 'place' ? `You clicked the place of ${guess.name}. ${sentence}` : q.mode === 'symbol' && q.dir ? `${guess.id} is ${guess.name}.` : `You wrote ${q.mode === 'he' ? `${guess.he}, which is ${guess.name}` : `${guess.name}, a ${FAMILIES[guess.fam].one.toLowerCase()} (${guess.id}, number ${guess.z})`}.`.replace('a a', 'an a') }));
  }
  if (freeText() && r.text) {
    // keyword matching cannot catch every phrasing, so the player has the last word
    out.push(el('p', { className: 'muted', textContent: `You wrote: “${r.text.trim()}”` }));
    const b = el('button', { type: 'button', className: 'btn quiet', textContent: q.ok ? 'Count it as missed' : 'My answer was right' });
    b.onclick = () => { q.ok = !q.ok; q.state = q.ok ? 'right' : 'wrong'; showVerdict({ ...r, hits: q.ok && !r.hits?.length ? null : r.hits }, null); focusNext(); };
    out.push(b);
  }
  $('verdict').replaceChildren(...out);
}

/** Grades the current card once. Free-text answers wait until the player moves on, so they can be corrected. */
function commit() {
  if (!q || q.state === 'ask' || q.graded) return;
  q.graded = true;
  session.current.dir = q.dir;
  session.answer({ ok: q.ok, hinted: q.hints > 0, ms: q.ms, guess: q.ok ? null : q.guess, quick: { clue: 15000, uses: 15000, ideas: 25000 }[q.mode] });
}
function next() { commit(); ask(); }

// ---------- results ----------
function finish() {
  commit();
  const r = session.score(), test = session.type === 'test', complete = !session.current;
  if (!r.asked) return goHome();
  const all = [...session.results.values()], misses = all.filter((x) => x.result !== 'clean');
  let best = '';
  if (test && complete && !session.custom && S.mode !== 'mix') {
    const k = `${S.mode}.${S.upTo}.${(S.families || ['all']).slice().sort().join('+')}`, old = store.best[k];
    if (!old || r.pct > old.pct || (r.pct === old.pct && r.ms < old.ms)) { store.best[k] = { pct: r.pct, ms: r.ms }; best = old ? `New best for this set. Before: ${old.pct}% in ${mmss(old.ms)}.` : ''; } else best = `Best for this set: ${old.pct}% in ${mmss(old.ms)}.`;
    store.save();
  }
  setView('results');
  $('r-title').textContent = !complete ? 'Stopped early' : test ? `${r.pct}%` : misses.length ? 'Session done' : 'Clean sweep';
  $('r-sub').textContent = [`${plural(r.asked, 'card')} in ${mmss(r.ms)}.`, best, !test && complete && misses.length ? 'What you missed is due again tomorrow.' : ''].filter(Boolean).join(' ');
  $('r-tally').innerHTML = [['right', '✓ First try', r.clean], ['hinted', '✓ With a hint', r.hinted], ['wrong', '✗ Missed', r.missed]].map(([c, l, n]) => `<div><b>${n}</b><span class="${c}">${l}</span></div>`).join('');
  $('r-misses').replaceChildren(...(misses.length ? [el('h3', { textContent: 'Look at these again' })] : []), ...misses.map(({ card, guess }) => {
    const e = card.item, idea = card.mode === 'ideas', g = guess && by.get(guess);
    const b = el('button', { className: 'miss', type: 'button' }, el('b', { textContent: idea ? '?' : e.id }), el('span', {}, el('strong', { textContent: idea ? e.q : `${e.name} · ${e.he}` }), el('small', { textContent: `${MODES[card.mode].title}${g ? `, you said ${g.name}` : ''}` })));
    b.onclick = () => { if (idea) { table.inset.innerHTML = `<div><p>${e.a}</p></div>`; table.draw({ colour: famColour, lit: new Set(e.show.split(' ')) }); } else { table.draw({ colour: famColour, target: e.id, guess: g?.id }); insetFor(e, FACTS[e.id].uses[0][0]); } };
    return b;
  }));
  $('r-drill').hidden = !misses.length;
  $('r-again').className = misses.length ? 'btn quiet' : 'btn primary';
  $('r-drill').onclick = () => start(misses.map((m) => ({ mode: m.card.mode, id: m.card.id, item: m.card.item })), 'weak');
  $('r-again').onclick = () => { start(); if (view !== 'play') goHome(); };
  const worst = new Map();
  for (const { card, result } of all) if (card.mode !== 'ideas') worst.set(card.id, Math.max(worst.get(card.id) ?? 0, ['clean', 'hint', 'miss'].indexOf(result)));
  const c = ['--right', '--hinted', '--wrong'].map(css);
  table.inset.innerHTML = '';
  table.draw({ colour: (e) => (worst.has(e.id) ? { bg: c[worst.get(e.id)], ink: inkOn(c[worst.get(e.id)]) } : null), lit: worst.size ? new Set(worst.keys()) : null });
}

// ---------- fill the table ----------
function startFill() {
  const pool = E.filter(inPool);
  fill = { pool, left: new Set(pool.map((e) => e.id)), t0: Date.now(), over: false };
  setView('fill');
  $('f-answer').value = ''; $('f-answer').disabled = false; $('f-give').hidden = false; $('f-note').textContent = '';
  table.inset.innerHTML = '';
  const tick = () => { $('f-clock').textContent = mmss(Date.now() - fill.t0); };
  tick(); clock = setInterval(tick, 1000);
  drawFill();
  $('f-answer').focus({ preventScroll: true });
}
function drawFill(last = null) {
  const got = new Set(fill.pool.filter((e) => !fill.left.has(e.id)).map((e) => e.id));
  table.draw({ show: fill.over ? 'all' : got, colour: (e) => (got.has(e.id) ? famColour(e) : null), missed: fill.over ? fill.left : null, lit: fill.pool.length === 118 ? null : new Set(fill.pool.map((e) => e.id)), target: fill.over ? null : last });
  $('f-count').textContent = `${got.size} / ${fill.pool.length}`;
  $('f-prog').style.width = `${got.size / fill.pool.length * 100}%`;
  $('f-left').innerHTML = Object.entries(FAMILIES).map(([k, f]) => { const p = fill.pool.filter((e) => e.fam === k), n = p.filter((e) => got.has(e.id)).length; return p.length ? `<div><i style="background:var(--${k})"></i>${f.name}<span>${n === p.length ? '✓ ' : ''}${n} / ${p.length}</span></div>` : ''; }).join('');
}
function fillType(enter) {
  if (fill.over) return;
  const input = $('f-answer'), text = input.value, exact = judge.keys.name.get(key(text)), id = exact || (enter ? judge.identify(text) : null);
  if (!id) { if (enter && text.trim()) $('f-note').textContent = 'No element by that name.'; return; }
  if (!fill.left.has(id)) { if (enter) { $('f-note').textContent = fill.pool.some((e) => e.id === id) ? `${by.get(id).name} is already there.` : `${by.get(id).name} is not in this selection.`; input.select(); } return; }
  if (!enter && judge.couldGrow(text, id, fill.left)) return; // כסף could still become כספית
  fill.left.delete(id);
  input.value = '';
  $('f-note').textContent = `${by.get(id).name} · ${by.get(id).he}`;
  drawFill(id);
  insetFor(by.get(id));
  if (!fill.left.size) endFill();
}
function endFill() {
  const ms = Date.now() - fill.t0, n = fill.pool.length - fill.left.size;
  fill.over = true; clearInterval(clock);
  $('f-answer').disabled = true; $('f-give').hidden = true;
  const k = `fill.${S.upTo}.${(S.families || ['all']).slice().sort().join('+')}`, old = store.best[k];
  const better = !old || n > old.n || (n === old.n && ms < old.ms);
  if (better) { store.best[k] = { n, ms }; store.save(); }
  $('f-note').textContent = `${fill.left.size ? `${n} of ${fill.pool.length} placed` : 'Complete!'} in ${mmss(ms)}.${old ? ` ${better ? 'New best. Before' : 'Your best'}: ${old.n} in ${mmss(old.ms)}.` : ''}`;
  table.inset.innerHTML = fill.left.size ? '<div><p>Outlined in red: the ones you left out.</p></div>' : '';
  drawFill();
}

// ---------- explore ----------
function openExplore() {
  picked = null; pickedFam = null;
  setView('explore');
  $('x-search').value = '';
  $('lens').value = S.lens;
  table.inset.innerHTML = '';
  renderExplore();
}
function renderExplore() {
  const L = LENSES[S.lens];
  $('lens-text').textContent = L.text;
  const box = $('legend');
  const chips = (items) => el('div', { className: 'legend', innerHTML: items.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') });
  if (S.lens === 'family') {
    box.replaceChildren(el('div', { className: 'chips' }, ...Object.entries(FAMILIES).map(([k, f]) => {
      const b = el('button', { type: 'button', innerHTML: `<i style="background:var(--${k})"></i>${f.name}` });
      b.setAttribute('aria-pressed', pickedFam === k);
      b.onclick = () => { pickedFam = pickedFam === k ? null : k; picked = null; table.inset.innerHTML = ''; renderExplore(); };
      return b;
    })));
  } else if (S.lens === 'mastery') box.replaceChildren(chips(LEVELS.map((l, i) => [`var(--m${i})`, l])));
  else if (S.lens === 'block') box.replaceChildren(chips(Object.entries(BLOCKS).map(([k, c]) => [`var(--${c})`, `${k} block`])));
  else if (S.lens === 'state') box.replaceChildren(chips(Object.values(STATES).map(([l, c]) => [c ? `var(--${c})` : 'var(--cell)', l])));
  else {
    const vals = E.filter((e) => typeof e[S.lens] === 'number').sort((a, b) => a[S.lens] - b[S.lens]), end = (e) => `${e.name} ${S.lens === 'year' ? e.year : e[S.lens].toLocaleString('en', { maximumSignificantDigits: 4 }) + L.unit}`;
    box.replaceChildren(el('div', { className: 'ramp', style: `background:linear-gradient(90deg, ${ramp().join()})` }), el('div', { className: 'ends' }, el('span', { textContent: S.lens === 'year' ? 'Antiquity' : end(vals[0]) }), el('span', { textContent: 'by rank' }), el('span', { textContent: end(vals.at(-1)) })));
  }

  const lit = pickedFam && S.lens === 'family' ? new Set(E.filter((e) => e.fam === pickedFam).map((e) => e.id)) : null;
  table.draw({ colour: lensColour(S.lens), lit, target: picked?.id, clickable: true });

  const card = $('card');
  if (picked) {
    const skills = SKILLS.filter((m) => askable(picked, m)).flatMap((m) => [el('dt', { textContent: MODES[m].title }), el('dd', { textContent: LEVELS[level(store.rec(m, picked.id))] })]);
    const mixed = {}; for (const m of SKILLS) for (const [k, n] of Object.entries(store.rec(m, picked.id)?.w || {})) mixed[k] = (mixed[k] || 0) + n;
    const s = story(picked, { numbers: true });
    s.append(el('div', {}, el('h3', { textContent: 'Your progress' }), el('dl', { className: 'nums' }, ...skills)));
    const conf = Object.entries(mixed).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => by.get(k));
    if (conf.length) s.append(el('div', {}, el('h3', { textContent: 'You have mixed it up with' }), el('div', { className: 'chips' }, ...conf.map((e) => el('button', { type: 'button', textContent: e.name, onclick: () => explorePick(e) })))));
    card.replaceChildren(heading(picked), s);
  } else if (lit) {
    const f = FAMILIES[pickedFam], part = (t, x) => el('div', {}, el('h3', { textContent: t }), el('p', { textContent: x }));
    card.replaceChildren(el('div', { className: 'facts' }, el('h2', { textContent: f.name }), part('Where', f.where), part('What they share', f.share), part('Why', f.why)));
  } else card.replaceChildren(el('p', { className: 'muted', textContent: 'Click any element for its full story.' }));
}
function explorePick(e) { picked = e; insetFor(e, lensValue(e, S.lens)); renderExplore(); $('panel').scrollTop = 0; }

function find(text) {
  const t = text.trim(); if (!t) return null;
  return by.get(t[0].toUpperCase() + t.slice(1).toLowerCase()) || E.find((e) => String(e.z) === t) || by.get(judge.keys.name.get(key(t))) || null;
}

// ---------- wiring ----------
function wire() {
  $('upto').replaceChildren(...RANGES.map(([v, l]) => new Option(l, v)));
  $('upto').onchange = () => { store.set('upTo', Number($('upto').value)); renderHome(); };
  $('start').onclick = () => start();
  $('explore').onclick = openExplore;
  $('fill-start').onclick = startFill;
  $('quit').onclick = finish;
  $('r-home').onclick = goHome; $('x-home').onclick = goHome; $('f-quit').onclick = goHome;
  $('form').onsubmit = (ev) => { ev.preventDefault(); submit(); };
  $('btn-hint').onclick = giveHint;
  $('btn-give').onclick = () => { if (q.state === 'ask') resolve(false); };
  $('answer').oninput = () => { $('nudge').textContent = ''; };
  $('reveal').addEventListener('pointerdown', () => clearTimeout(timer)); // reading the story stops the auto-advance
  document.addEventListener('keydown', (ev) => {
    if (view !== 'play' || q?.state !== 'ask') return;
    if (ev.key === '/' && !(freeText() && $('answer').value)) { ev.preventDefault(); giveHint(); }
    else if (ev.key === 'Enter' && ev.ctrlKey) { ev.preventDefault(); resolve(false); }
  });
  $('f-form').onsubmit = (ev) => { ev.preventDefault(); fillType(true); };
  $('f-answer').oninput = () => fillType(false);
  $('f-give').onclick = endFill;

  $('lens').replaceChildren(...Object.entries(LENSES).map(([k, l]) => new Option(l.name, k)));
  $('lens').onchange = () => { store.set('lens', $('lens').value); pickedFam = null; if (picked) insetFor(picked, lensValue(picked, S.lens)); renderExplore(); };
  $('x-list').replaceChildren(...E.flatMap((e) => [new Option(e.name), new Option(e.he)]));
  $('x-search').oninput = () => { const t = $('x-search').value, e = t.trim().length > 3 && find(t); if (e) explorePick(e); };
  $('x-search').onkeydown = (ev) => { if (ev.key !== 'Enter') return; const t = $('x-search').value, e = find(t) || by.get(judge.identify(t)); if (e) explorePick(e); };

  $('export').onclick = () => el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(store.dump())], { type: 'application/json' })), download: `know-the-elements-${new Date().toISOString().slice(0, 10)}.json` }).click();
  $('import').onclick = () => $('import-file').click();
  $('import-file').onchange = async (ev) => {
    try {
      const d = JSON.parse(await ev.target.files[0].text());
      if (d.game !== 'know-the-elements') throw 0;
      if (!confirm('Replace the progress on this device with the backup?')) return;
      store.load(d); store.save(); location.reload();
    } catch { alert('That file is not a Know the Elements backup.'); }
    ev.target.value = '';
  };
  $('reset').onclick = () => { if (confirm('Erase all recall progress and best scores on this device? Memory hooks and settings stay. This cannot be undone.')) { store.resetProgress(); renderHome(); } };

  new ResizeObserver(() => table.resize()).observe($('table'));
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (view === 'home') renderHome(); else if (view === 'explore') renderExplore(); });
}

async function boot() {
  const r = await fetch('data/elements.json');
  if (!r.ok) throw new Error(`elements.json: ${r.status}`);
  E = await r.json();
  by = new Map(E.map((e) => [e.id, e]));
  judge = new Judge(E);
  table = new Table($('table'), E);
  wire();
  renderOptions();
  goHome();
}
boot().catch((err) => {
  console.error(err);
  $('loading').firstElementChild.textContent = `The table could not load (${err.message}). Reload to try again.`;
});
