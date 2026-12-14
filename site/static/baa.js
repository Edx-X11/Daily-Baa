// Daily Baa rules for the browser (and Node, for tests), the same as the Python package (daily_baa/game.py):
// the daily number is the first 4 bytes of SHA-256("daily-baa:" + date), mod 100, plus 1. Checked against
// spec/daily-numbers.tsv.
(function (root) {
  'use strict';
  var LAUNCH = '2026-12-14';
  var MODES = {
    daily: { low: 1, high: 100, guesses: 6, name: 'Daily Baa' },
    practice: { low: 1, high: 100, guesses: 6, name: 'Practice' },
    classic: { low: 1, high: 6, guesses: 3, name: 'Classic' }
  };
  var ARROWS = { low: '⬆️', high: '⬇️', win: '🐑' };

  function localISO(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  async function dailyNumber(iso) {
    var h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('daily-baa:' + iso)));
    var v = ((h[0] << 24) >>> 0) + (h[1] << 16) + (h[2] << 8) + h[3];
    return (v % 100) + 1;
  }
  function puzzleNumber(iso) {
    return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(LAUNCH + 'T00:00:00Z')) / 86400000) + 1;
  }
  function randomIn(lo, hi) {
    var span = hi - lo + 1, limit = Math.floor(0x100000000 / span) * span, a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= limit);
    return lo + (a[0] % span);
  }

  /** One round. guess() returns 'low', 'high', 'win', 'repeat' or 'outside'; the last two don't use a guess. */
  function Game(mode, answer, day) {
    var r = MODES[mode];
    this.mode = mode; this.day = day || localISO();
    this.low = r.low; this.high = r.high; this.maxGuesses = r.guesses;
    this.answer = answer; this.guesses = []; this.lo = r.low; this.hi = r.high;
  }
  Game.prototype.won = function () { return this.guesses.some(function (g) { return g[1] === 'win'; }); };
  Game.prototype.over = function () { return this.won() || this.guesses.length >= this.maxGuesses; };
  Game.prototype.left = function () { return this.maxGuesses - this.guesses.length; };
  Game.prototype.guess = function (n) {
    if (this.over()) throw new Error('The round is over');
    if (!(n >= this.low && n <= this.high) || n !== Math.floor(n)) return 'outside';
    if (this.guesses.some(function (g) { return g[0] === n; })) return 'repeat';
    var result;
    if (n === this.answer) result = 'win';
    else if (n < this.answer) { result = 'low'; this.lo = Math.max(this.lo, n + 1); }
    else { result = 'high'; this.hi = Math.min(this.hi, n - 1); }
    this.guesses.push([n, result]);
    return result;
  };
  /** Replays saved guesses (to restore a round after a reload). */
  Game.prototype.replay = function (numbers) { var self = this; numbers.forEach(function (n) { if (!self.over()) self.guess(n); }); return this; };

  function shareText(game) {
    var title = game.mode === 'daily' ? 'Daily Baa #' + puzzleNumber(game.day) : MODES[game.mode].name;
    var score = (game.won() ? game.guesses.length : 'X') + '/' + game.maxGuesses;
    return title + ' ' + score + '\n' + game.guesses.map(function (g) { return ARROWS[g[1]]; }).join('') + (game.won() ? '' : '❌') + '\nguess.etworks.xyz';
  }

  var api = { MODES: MODES, LAUNCH: LAUNCH, Game: Game, dailyNumber: dailyNumber, puzzleNumber: puzzleNumber, randomIn: randomIn, shareText: shareText, localISO: localISO };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Baa = api;
})(this);
