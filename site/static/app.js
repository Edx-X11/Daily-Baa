// Daily Baa website: the field, guesses, saving today's round, stats and sharing. Rules are in baa.js.
(function () {
  'use strict';
  var B = window.Baa, $ = function (q) { return document.querySelector(q); };
  // Old browsers: no forEach on a list of elements, no closest(), no two-argument classList.toggle, no append().
  function each(q, fn) { Array.prototype.forEach.call(document.querySelectorAll(q), fn); }
  function setClass(el, name, on) { if (on) el.classList.add(name); else el.classList.remove(name); }
  function up(el, name) { while (el && el.nodeType === 1) { if (el.classList.contains(name)) return el; el = el.parentNode; } return null; }
  var KEY_DAY = 'daily-baa-day', KEY_STATS = 'daily-baa-stats';
  var game, mode = 'daily', today = B.localISO();

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private browsing: plays, doesn't save */ } }
  function toast(t) { var x = $('#toast'); x.textContent = t; x.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { x.hidden = true; }, 1800); }

  // ---------------------------------------------------------------- starting a round
  function start(m) {
    mode = m; today = B.localISO();
    each('[data-mode]', function (t) { t.setAttribute('aria-selected', t.getAttribute('data-mode') === m); });
    var rules = B.MODES[m];
    if (m === 'daily') {
      game = new B.Game('daily', B.dailyNumberNow(today), today);
      var saved = get(KEY_DAY);
      if (saved && saved.day === today) game.replay(saved.guesses);
      $('#title').textContent = 'Daily Baa #' + B.puzzleNumber(today);
    } else {
      game = new B.Game(m, B.randomIn(rules.low, rules.high), today);
      $('#title').textContent = rules.name;
    }
    $('#guess-in').min = rules.low; $('#guess-in').max = rules.high;
    $('#guess-in').placeholder = rules.high > 10 ? 'Type a number or tap the field' : 'Type 1 to 6 or tap';
    buildField();
    hint(game.guesses.length ? null : 'A sheep is hiding somewhere from <b>' + rules.low + '</b> to <b>' + rules.high + '</b>. You have <b>' + rules.guesses + '</b> guesses.');
    paint();
  }

  function buildField() {
    var f = $('#field');
    f.textContent = '';
    setClass(f, 'small', game.high <= 10);
    for (var n = game.low; n <= game.high; n++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cell'; b.textContent = n; b.setAttribute('data-n', n);
      b.setAttribute('aria-label', 'Guess ' + n);
      f.appendChild(b);
    }
  }

  function hint(html, win) {
    var h = $('#hint');
    if (html) h.innerHTML = html;
    setClass(h, 'win', !!win);
  }

  // ---------------------------------------------------------------- drawing
  function paint() {
    var tried = {};
    game.guesses.forEach(function (g) { tried[g[0]] = g[1]; });
    var over = game.over();
    each('.cell', function (c) {
      var n = +c.getAttribute('data-n'), r = tried[n];
      c.className = 'cell';
      c.disabled = over || !!r || n < game.lo || n > game.hi;
      if (r === 'win') {
        c.classList.add('sheep'); c.textContent = '';
        var img = document.createElement('img'); img.src = 'static/img/sheep.svg'; img.alt = 'The sheep, at ' + n; c.appendChild(img);
      } else {
        if (c.firstChild && c.firstChild.tagName === 'IMG') c.textContent = n;
        if (r) { c.classList.add('tried'); c.classList.add(r); }
        else if (over || n < game.lo || n > game.hi) c.classList.add('out');
        if (over && !game.won() && n === game.answer) c.classList.add('reveal');
      }
    });
    var trail = $('#trail');
    trail.textContent = '';
    game.guesses.forEach(function (g) {
      var li = document.createElement('li');
      li.textContent = g[0] + (g[1] === 'low' ? ' ↑' : g[1] === 'high' ? ' ↓' : ' 🐑');
      if (g[1] === 'win') li.className = 'win';
      trail.appendChild(li);
    });
    $('#subtitle').textContent = over ? (game.won() ? 'Found!' : 'Out of guesses') : game.left() + ' guess' + (game.left() === 1 ? '' : 'es') + ' left · the sheep is between ' + game.lo + ' and ' + game.hi;
    $('#guess-in').disabled = $('#guess-btn').disabled = over;
    if (over) showEnd();
    else $('#end').hidden = true;
    drawStats();
  }

  function showEnd() {
    var end = $('#end');
    end.hidden = false;
    $('#end-title').textContent = game.won() ? 'Baa! Found it in ' + game.guesses.length + '.' : 'The sheep was at ' + game.answer + '.';
    $('#share-box').textContent = B.shareText(game);
    $('#again-btn').hidden = mode === 'daily';
    if (mode === 'daily') {
      var mid = new Date(); mid.setHours(24, 0, 0, 0);
      var mins = Math.max(1, Math.round((mid - new Date()) / 60000));
      $('#next-line').textContent = 'A new sheep in ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min') + '. Try Practice meanwhile.';
    } else $('#next-line').textContent = '';
    if (game.won()) hint('<b>Baa!</b> You found the sheep at <b>' + game.answer + '</b>.', true);
    else hint('Out of guesses. The sheep was at <b>' + game.answer + '</b>.');
  }

  // ---------------------------------------------------------------- guessing
  function play(n) {
    if (!game || game.over()) return;
    var r = game.guess(n);
    if (r === 'outside') { hint('The field only goes from <b>' + game.low + '</b> to <b>' + game.high + '</b>.'); return; }
    if (r === 'repeat') { hint('You’ve tried <b>' + n + '</b> already.'); return; }
    if (r === 'low') hint('<b>Higher!</b> The sheep is above ' + n + '.');
    if (r === 'high') hint('<b>Lower!</b> The sheep is below ' + n + '.');
    if (mode === 'daily') {
      put(KEY_DAY, { day: today, guesses: game.guesses.map(function (g) { return g[0]; }) });
      if (game.over()) record();
    }
    paint();
  }
  $('#field').addEventListener('click', function (e) {
    var c = up(e.target, 'cell');
    if (c && !c.disabled) play(+c.getAttribute('data-n'));
  });
  $('#guess-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#guess-in').value.replace(/^\s+|\s+$/g, '');
    if (!/^\d+$/.test(v)) { hint('Type a whole number from <b>' + game.low + '</b> to <b>' + game.high + '</b>.'); return; }
    play(parseInt(v, 10));
    $('#guess-in').value = '';
    $('#guess-in').focus();
  });
  each('[data-mode]', function (t) { t.addEventListener('click', function () { start(t.getAttribute('data-mode')); }); });
  $('#again-btn').addEventListener('click', function () { start(mode); });
  $('#share-btn').addEventListener('click', function () {
    var text = B.shareText(game);
    function copied() { toast('Copied. Paste it anywhere.'); }
    function byHand() {      // older browsers: select the box and ask the browser to copy it
      var ok = false;
      try {
        var range = document.createRange(); range.selectNodeContents($('#share-box'));
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        ok = document.execCommand('copy');
      } catch (x) { ok = false; }
      if (ok) copied(); else toast('Select the box and copy it.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(copied, byHand); else byHand();
  });

  // ---------------------------------------------------------------- stats (Daily only, once per day)
  function stats() { return get(KEY_STATS) || { played: 0, won: 0, streak: 0, best: 0, last: null, lastWon: null, dist: [0, 0, 0, 0, 0, 0], lost: 0 }; }
  function dayBefore(iso) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return B.localISO(d); }
  function record() {
    var s = stats();
    if (s.last === today) return;
    s.played++; s.last = today;
    if (game.won()) {
      s.won++; s.dist[game.guesses.length - 1]++;
      s.streak = s.lastWon === dayBefore(today) ? s.streak + 1 : 1;
      s.best = Math.max(s.best, s.streak); s.lastWon = today;
    } else { s.lost++; s.streak = 0; }
    put(KEY_STATS, s);
  }
  function drawStats() {
    var s = stats(), streak = s.lastWon === today || s.lastWon === dayBefore(today) ? s.streak : 0;
    var nums = $('#nums');
    nums.textContent = '';
    [['Played', s.played], ['Won', s.played ? Math.round(100 * s.won / s.played) + '%' : '–'], ['Streak', streak], ['Best streak', s.best]]
      .forEach(function (x) { var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = x[0]; dd.textContent = x[1]; d.appendChild(dt); d.appendChild(dd); nums.appendChild(d); });
    var dist = $('#dist'), max = Math.max.apply(null, s.dist.concat([s.lost, 1]));
    dist.textContent = '';
    s.dist.concat([s.lost]).forEach(function (v, i) {
      var row = document.createElement('div'); row.className = 'bar';
      if (mode === 'daily' && game && game.over() && s.last === today && ((game.won() && i === game.guesses.length - 1) || (!game.won() && i === 6))) row.classList.add('today');
      var label = document.createElement('span'); label.textContent = i < 6 ? i + 1 : 'X';
      var bar = document.createElement('i'); bar.textContent = v; bar.style.width = Math.max(8, 100 * v / max) + '%';
      row.appendChild(label); row.appendChild(bar); dist.appendChild(row);
    });
  }

  // The installed app's shortcuts open ./?mode=practice or ./?mode=classic.
  var asked = /[?&]mode=(practice|classic)\b/.exec(location.search || '');
  start(asked ? asked[1] : 'daily');
})();
