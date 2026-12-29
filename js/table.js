// The periodic table itself: the "map" of the game. It never moves, so places can be learned.

const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/** Grid column of an element: 1–18 in the main table, 4–18 in the detached rows. */
export const col = (e) => (e.f != null ? e.f + 4 : e.g);
/** Visual row: 1–7, then 8 and 9 for the detached rows. */
export const rowOf = (e) => (e.f != null ? e.p + 2 : e.p);

export const address = (e) => `Row ${e.p}, ${e.f != null ? 'detached below the table' : `column ${e.g}`}`;

/** "one row too low", for a wrong click. */
export function offBy(guess, e) {
  if ((guess.f != null) !== (e.f != null)) return guess.f != null ? 'It belongs in the main table.' : 'It belongs in the detached rows.';
  const dx = col(guess) - col(e), dy = rowOf(guess) - rowOf(e);
  const n = (d, one) => `${Math.abs(d)} ${one}${Math.abs(d) === 1 ? '' : 's'}`;
  const v = dy ? `${n(dy, 'row')} too ${dy > 0 ? 'low' : 'high'}` : '', h = dx ? `${n(dx, 'column')} too far ${dx > 0 ? 'right' : 'left'}` : '';
  if (!dx) return `Right column, ${v}.`;
  if (!dy) return `Right row, ${h}.`;
  return `${v}, ${h}.`;
}

export class Table {
  constructor(root, elements) {
    this.root = root;
    this.elements = elements;
    this.cells = new Map();
    this.onPick = null;
    this.onHover = null;
    this.grid = make('div', 'grid');
    this.grid.setAttribute('role', 'group');
    this.grid.setAttribute('aria-label', 'Periodic table');
    const at = (n, r, c) => { n.style.gridRow = r; n.style.gridColumn = c; this.grid.append(n); return n; };
    for (let g = 1; g <= 18; g++) at(make('span', 'axis', g), 1, g + 1).dataset.g = g;
    for (let p = 1; p <= 7; p++) at(make('span', 'axis', p), p + 1, 1).dataset.p = p;
    for (const [p, r] of [[6, 10], [7, 11]]) { const a = at(make('span', 'axis', p), r, 4); a.dataset.p = p; a.dataset.detached = ''; }
    at(make('span', 'gapnote', '57–71'), 7, 4);
    at(make('span', 'gapnote', '89–103'), 8, 4);
    this.inset = at(make('div', 'inset'), '2 / 5', '5 / 13');
    for (const e of elements) {
      const b = make('button', 'cell');
      b.type = 'button'; b.tabIndex = -1; b.dataset.id = e.id;
      b.append(make('span', 'num', e.z), make('span', 'sym', e.id), make('span', 'nm', e.name));
      at(b, rowOf(e) + (e.f != null ? 2 : 1), col(e) + 1);
      this.cells.set(e.id, b);
    }
    this.cells.get('H').tabIndex = 0;
    root.append(this.grid);
    this.grid.addEventListener('click', (ev) => { const id = ev.target.closest('.cell')?.dataset.id; if (id && this.onPick) { this.#rove(id); this.onPick(this.byId(id)); } });
    this.grid.addEventListener('pointerover', (ev) => this.onHover?.(this.byId(ev.target.closest('.cell')?.dataset.id)));
    this.grid.addEventListener('pointerleave', () => this.onHover?.(null));
    this.grid.addEventListener('focusin', (ev) => { if (ev.target.matches(':focus-visible')) this.onHover?.(this.byId(ev.target.dataset.id)); });
    this.grid.addEventListener('keydown', (ev) => this.#arrows(ev));
  }

  byId(id) { return this.elements.find((e) => e.id === id) || null; }
  #rove(id) { for (const [k, b] of this.cells) b.tabIndex = k === id ? 0 : -1; }

  #arrows(ev) {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[ev.key];
    const from = this.byId(ev.target.dataset?.id);
    if (!d || !from) return;
    ev.preventDefault();
    let c = col(from), r = rowOf(from);
    for (let k = 0; k < 18; k++) {
      c += d[0]; r += d[1];
      const to = this.elements.find((e) => col(e) === c && rowOf(e) === r);
      if (to) { this.#rove(to.id); this.cells.get(to.id).focus(); return; }
    }
  }

  /** Cell size follows the room there is; on phones the table keeps a tappable size and scrolls sideways. */
  resize() {
    const { clientWidth: w, clientHeight: h } = this.root;
    if (!w) return;
    const cw = Math.max(34, Math.min(88, Math.floor((w - 44) / 18.45)));
    const ch = Math.max(30, Math.min(cw * 1.12, Math.floor((h - 58) / 9)));
    this.grid.style.setProperty('--cw', cw + 'px');
    this.grid.style.setProperty('--ch', ch + 'px');
    this.grid.classList.toggle('names', cw >= 64);
    this.grid.classList.toggle('small', cw < 40);
  }

  /**
   * show:   'all', 'none' or a Set of ids whose symbols are visible
   * colour: (element) => {bg, ink} or null
   * target, guess: element ids; targetLabel: draw the symbol in the target cell instead of "?"
   * lit:    Set of ids to keep bright while the rest fades
   * row, column: axis to light up as a hint
   */
  draw({ show = 'all', colour = null, target = null, guess = null, targetLabel = true, lit = null, row = null, missed = null, clickable = false } = {}) {
    for (const e of this.elements) {
      const b = this.cells.get(e.id);
      const seen = show === 'all' || (show !== 'none' && show.has(e.id)) || (e.id === target && targetLabel) || e.id === guess;
      const c = colour?.(e);
      b.className = ['cell', seen ? '' : 'blank', e.id === target ? 'target' : '', e.id === target && !targetLabel ? 'ask' : '', e.id === guess ? 'guess' : '', lit && !lit.has(e.id) && e.id !== target && e.id !== guess ? 'faded' : '', missed?.has(e.id) ? 'missed' : '', row === e.p ? 'inrow' : ''].filter(Boolean).join(' ');
      b.style.setProperty('--bg', c?.bg || 'var(--cell)');
      b.style.setProperty('--fg', c?.ink || 'var(--ink)');
      b.style.setProperty('--edge', c?.edge || 'transparent');
      b.setAttribute('aria-label', seen ? `${e.name}, ${e.id}, ${e.z}` : `${address(e)}${e.f != null ? `, position ${e.f + 1}` : ''}, blank`);
      b.setAttribute('aria-disabled', !clickable);
    }
    this.grid.classList.toggle('clickable', clickable);
    const t = target && this.byId(target);
    for (const a of this.grid.querySelectorAll('.axis')) a.classList.toggle('on', !!t && (a.dataset.g ? t.f == null && +a.dataset.g === t.g : +a.dataset.p === t.p && ('detached' in a.dataset) === (t.f != null)) || (row != null && +a.dataset.p === row));
    if (t) this.reveal(target);
  }

  /** On a phone, scroll sideways so the cell is in view. */
  reveal(id) {
    const b = this.cells.get(id), r = this.root;
    if (r.scrollWidth > r.clientWidth + 4) r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
