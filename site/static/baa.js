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

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function localISO(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  // SHA-256 written out in plain JavaScript, so the daily sheep is the same on a browser of any age (the built-in
  // crypto.subtle is missing on old ones and on pages not served over https). Takes plain ASCII text, returns 32 bytes.
  var K = [];
  (function () {
    var n = 2, found = 0;
    while (found < 64) {
      var prime = true;
      for (var d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (prime) { var root3 = Math.pow(n, 1 / 3); K[found++] = Math.floor((root3 - Math.floor(root3)) * 0x100000000) | 0; }
      n++;
    }
  })();
  function sha256(text) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bytes = [], i, t;
    for (i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 0xff);
    var bits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    bytes.push(0, 0, 0, 0, (bits >>> 24) & 0xff, (bits >>> 16) & 0xff, (bits >>> 8) & 0xff, bits & 0xff);
    var w = [];
    for (var off = 0; off < bytes.length; off += 64) {
      for (t = 0; t < 16; t++) w[t] = (bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3];
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = [];
    for (i = 0; i < 8; i++) out.push((H[i] >>> 24) & 0xff, (H[i] >>> 16) & 0xff, (H[i] >>> 8) & 0xff, H[i] & 0xff);
    return out;
  }
  /** Today's (or any day's) number, straight away. */
  function dailyNumberNow(iso) {
    var h = sha256('daily-baa:' + iso);
    return ((h[0] * 0x1000000 + h[1] * 0x10000 + h[2] * 0x100 + h[3]) % 100) + 1;
  }
  /** The same, as a promise (kept for anything written against the first version). */
  function dailyNumber(iso) { return Promise.resolve(dailyNumberNow(iso)); }
  function puzzleNumber(iso) {
    return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(LAUNCH + 'T00:00:00Z')) / 86400000) + 1;
  }
  function randomIn(lo, hi) {
    var span = hi - lo + 1, c = typeof crypto !== 'undefined' ? crypto : (root.msCrypto || null);
    if (!c || !c.getRandomValues || typeof Uint32Array === 'undefined') return lo + Math.floor(Math.random() * span);   // very old browsers
    var limit = Math.floor(0x100000000 / span) * span, a = new Uint32Array(1);
    do { c.getRandomValues(a); } while (a[0] >= limit);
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

  var api = { MODES: MODES, LAUNCH: LAUNCH, Game: Game, dailyNumber: dailyNumber, dailyNumberNow: dailyNumberNow, sha256: sha256, puzzleNumber: puzzleNumber, randomIn: randomIn, shareText: shareText, localISO: localISO };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Baa = api;
})(this);
