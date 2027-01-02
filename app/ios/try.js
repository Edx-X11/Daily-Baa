// Run inside the app on the simulator (app/ios/try.sh): uses the page as a person would and tells the app what
// it found. Every line must start with "ok"; one "NOT" fails the test.
setTimeout(function () {
  var notes = [];
  function need(ok, what) { notes.push((ok ? 'ok ' : 'NOT ') + what); }
  function shown(el) { return !!el && getComputedStyle(el).display !== 'none'; }
  try {
    need(window.__EDX_APP__ === 'ios', 'the page knows it is in the app');
    need(!shown(document.getElementById('app')), 'Get the app is hidden');
    need(getComputedStyle(document.querySelector('header.top')).display === 'flex', 'styles applied');
    try { localStorage.setItem('try', '1'); need(localStorage.getItem('try') === '1', 'it can save'); } catch (e) { need(false, 'it can save: ' + e); }
    need(document.querySelectorAll('.cell').length === 100, 'the field has 100 squares');
    var cell = document.querySelector('.cell[data-n="50"]');
    if (!cell.disabled) cell.click();
    need(document.querySelectorAll('#trail li').length >= 1, 'a tap on 50 guesses');
    need(/Daily Baa #\d+/.test(document.getElementById('title').textContent), 'today has a puzzle number');
  } catch (e) { notes.push('NOT error: ' + e); }
  window.webkit.messageHandlers.app.postMessage({ result: notes.join('; ') });
}, 3000);
