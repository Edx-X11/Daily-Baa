// The website's rules against the Python package's: node --test test/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../site/static/baa.js');

test('daily numbers match Python for every day in spec/daily-numbers.tsv', async () => {
  const rows = fs.readFileSync(path.join(__dirname, '..', 'spec', 'daily-numbers.tsv'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  assert.equal(rows.length, 400);
  for (const r of rows) {
    const [day, n] = r.split('\t');
    assert.equal(await B.dailyNumber(day), Number(n), day);
  }
});

test('puzzle numbers', () => {
  assert.equal(B.puzzleNumber('2026-12-14'), 1);
  assert.equal(B.puzzleNumber('2027-01-01'), 19);
  assert.equal(B.puzzleNumber('2027-03-28'), 105, 'across a clock change');
});

test('the same rules as Python', () => {
  const g = new B.Game('practice', 42);
  assert.equal(g.guess(50), 'high');
  assert.deepEqual([g.lo, g.hi], [1, 49]);
  assert.equal(g.guess(30), 'low');
  assert.deepEqual([g.lo, g.hi], [31, 49]);
  assert.equal(g.guess(50), 'repeat');
  assert.equal(g.guess(0), 'outside');
  assert.equal(g.guess(2.5), 'outside');
  assert.equal(g.left(), 4);
  assert.equal(g.guess(42), 'win');
  assert.ok(g.won() && g.over());
  assert.throws(() => g.guess(1));
});

test('share text matches Python and never shows numbers', () => {
  const a = new B.Game('daily', 63, '2026-12-14').replay([50, 75, 62, 63]);
  assert.equal(B.shareText(a), 'Daily Baa #1 4/6\n⬆️⬇️⬆️🐑\nguess.etworks.xyz');
  const b = new B.Game('daily', 7, '2026-12-15').replay([100, 90, 80, 70, 60, 50, 40]);
  assert.equal(b.guesses.length, 6, 'replay stops when the round is over');
  assert.equal(B.shareText(b), 'Daily Baa #2 X/6\n⬇️⬇️⬇️⬇️⬇️⬇️❌\nguess.etworks.xyz');
});

test('random sheep stay in the field', () => {
  for (let i = 0; i < 2000; i++) { const n = B.randomIn(1, 6); assert.ok(n >= 1 && n <= 6 && Number.isInteger(n)); }
});

test('the built-in SHA-256 agrees with Node\'s', () => {
  const crypto = require('node:crypto');
  for (const text of ['', 'abc', 'daily-baa:2026-12-14', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(200)]) {
    assert.equal(Buffer.from(B.sha256(text)).toString('hex'), crypto.createHash('sha256').update(text).digest('hex'), JSON.stringify(text.slice(0, 20)));
  }
  assert.equal(B.dailyNumberNow('2026-12-14'), Number(fs.readFileSync(path.join(__dirname, '..', 'spec', 'daily-numbers.tsv'), 'utf8').split('\n').find((l) => l.startsWith('2026-12-14')).split('\t')[1]));
});

test('the website\'s scripts keep to JavaScript old browsers understand', () => {
  // No arrow functions, let/const, template text, async/await, classes or spread: nothing newer than 2011's
  // JavaScript, so the page runs on old phones and computers. (The service worker only runs on newer ones.)
  const dir = path.join(__dirname, '..', 'site', 'static');
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(dir, name), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1')          // comments
      .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, '""');                        // text
    for (const [what, re] of [['an arrow function', /=>/], ['let or const', /\b(let|const)\s/], ['template text', /`/], ['async or await', /\b(async|await)\b/],
      ['a class', /\bclass\s+\w/], ['spread', /\.\.\./], ['?. or ??', /\?\.[a-zA-Z(]|\?\?/], ['dataset', /\.dataset\b/], ['closest()', /\.closest\(/], ['padStart', /padStart/]]) {
      assert.ok(!re.test(code), name + ' uses ' + what);
    }
  }
});
