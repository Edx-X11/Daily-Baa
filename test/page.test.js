// Plays the website's own page script (site/static/app.js) against a small stand-in for the browser, so a slip in
// it is caught before it reaches the site: node --test test/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makePage(search) {
  const all = [];
  function El(tag) {
    const el = {
      tagName: tag.toUpperCase(), nodeType: 1, children: [], parentNode: null, attrs: {}, listeners: {}, style: {},
      hidden: false, disabled: false, value: '', className: '', _text: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      removeAttribute(k) { delete this.attrs[k]; },
      appendChild(c) { c.parentNode = this; this.children.push(c); all.push(c); return c; },
      addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
      fire(type, event) { (this.listeners[type] || []).forEach((fn) => fn(Object.assign({ target: this, preventDefault() {} }, event || {}))); },
      focus() {},
      get firstChild() { return this.children[0] || null; },
      get textContent() { return this._text; },
      set textContent(v) { this._text = String(v); this.children.forEach((c) => { const i = all.indexOf(c); if (i >= 0) all.splice(i, 1); }); this.children = []; },
      set innerHTML(v) { this._text = String(v).replace(/<[^>]+>/g, ''); },
      get innerHTML() { return this._text; },
    };
    el.classList = {
      list() { return el.className.split(/\s+/).filter(Boolean); },
      contains(n) { return this.list().includes(n); },
      add(n) { if (!this.contains(n)) el.className = this.list().concat([n]).join(' '); },
      remove(n) { el.className = this.list().filter((x) => x !== n).join(' '); },
    };
    return el;
  }
  const byId = {};
  for (const id of ['toast', 'title', 'subtitle', 'guess-in', 'guess-btn', 'guess-form', 'field', 'hint', 'trail', 'end', 'end-title', 'share-box', 'again-btn', 'share-btn', 'next-line', 'nums', 'dist']) {
    byId[id] = El('div'); all.push(byId[id]);
  }
  const tabs = ['daily', 'practice', 'classic'].map((m) => { const t = El('button'); t.setAttribute('data-mode', m); all.push(t); return t; });
  function matches(el, q) {
    if (q[0] === '.') return el.classList.contains(q.slice(1));
    if (q === '[data-mode]') return el.getAttribute('data-mode') !== null;
    return false;
  }
  const document = {
    querySelector(q) { return q[0] === '#' ? byId[q.slice(1)] : all.find((e) => matches(e, q)) || null; },
    querySelectorAll(q) { return all.filter((e) => matches(e, q)); },
    createElement: El,
  };
  const store = {};
  const window = {
    document, location: { search: search || '' }, navigator: {},
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    setTimeout() { return 0; }, clearTimeout() {},
  };
  window.window = window;
  const context = vm.createContext(window);
  for (const f of ['baa.js', 'app.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'site', 'static', f), 'utf8'), context, { filename: f });
  return { byId, tabs, store, Baa: window.Baa, cells: () => document.querySelectorAll('.cell') };
}

test('the page plays a daily round to the end and keeps it', () => {
  const page = makePage('');
  const today = page.Baa.localISO(), answer = page.Baa.dailyNumberNow(today);
  assert.equal(page.cells().length, 100);
  assert.equal(page.byId.title.textContent, 'Daily Baa #' + page.Baa.puzzleNumber(today));
  // one wrong guess by tapping a cell, then the right one typed in
  const wrong = answer === 1 ? 2 : 1;
  const cell = page.cells().find((c) => c.getAttribute('data-n') === String(wrong));
  page.byId.field.fire('click', { target: cell });
  assert.match(page.byId.hint.textContent, answer > wrong ? /Higher/ : /Lower/);
  assert.equal(page.byId.trail.children.length, 1);
  assert.ok(cell.disabled && cell.classList.contains('tried'));
  page.byId['guess-in'].value = ' ' + answer + ' ';
  page.byId['guess-form'].fire('submit');
  assert.equal(page.byId.end.hidden, false);
  assert.equal(page.byId['end-title'].textContent, 'Baa! Found it in 2.');
  assert.match(page.byId['share-box'].textContent, /^Daily Baa #\d+ 2\/6\n/);
  assert.deepEqual(JSON.parse(page.store['daily-baa-day']), { day: today, guesses: [wrong, answer] });
  const stats = JSON.parse(page.store['daily-baa-stats']);
  assert.equal(stats.played, 1); assert.equal(stats.won, 1); assert.equal(stats.dist[1], 1);
  assert.equal(page.byId.nums.children.length, 4);
  assert.equal(page.byId.dist.children.length, 7);
});

test('the page switches mode, and the app\'s shortcuts open a mode directly', () => {
  const page = makePage('');
  page.tabs[2].fire('click');
  assert.equal(page.cells().length, 6);
  assert.equal(page.byId.title.textContent, 'Classic');
  assert.equal(page.tabs[2].getAttribute('aria-selected'), 'true');
  assert.equal(page.tabs[0].getAttribute('aria-selected'), 'false');
  assert.equal(makePage('?mode=practice').byId.title.textContent, 'Practice');
  assert.equal(makePage('?mode=nonsense').byId.title.textContent.slice(0, 11), 'Daily Baa #');
});
