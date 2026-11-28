/* ---------- wiring ---------- */
$('goAdv').addEventListener('click', function () { openLevels('puzzle'); });
$('goFAdv').addEventListener('click', function () { openLevels('fall'); });
$('goBlocks').addEventListener('click', openBlocks);
$('hCont').addEventListener('click', function () { if (!resumeLast()) { openHome(); } });
$('hDaily').addEventListener('click', startDaily);
document.addEventListener('visibilitychange', function () { if (!document.hidden && document.body.dataset.view === 'home') refreshHome(); });
$('catHome').addEventListener('click', openHome);
$('blocksHome').addEventListener('click', openHome);
$('goNumbers').addEventListener('click', function () { openCat('numbers'); });
$('goWords').addEventListener('click', function () { openCat('words'); });
$('blocksBack').addEventListener('click', openHome);
$('goFEnd').addEventListener('click', function () { startFall('endless'); });
$('goEnd').addEventListener('click', function () { startGame('endless'); });
$('goCont').addEventListener('click', function () { if (!resumeGame()) { save.run = null; persist(); openBlocks(); } });
document.addEventListener('visibilitychange', function () { if (document.hidden) saveGame(); });
window.addEventListener('pagehide', saveGame);
$('levelsBack').addEventListener('click', function () { levelKind === 'math' ? openHome() : openBlocks(); });
$('gameBack').addEventListener('click', function () { if (drag) cancelDrag(); mode === 'level' ? openLevels('puzzle') : openBlocks(); });
$('undoBtn').addEventListener('click', undo);
window.addEventListener('resize', function () { if (!drag && !$('game').classList.contains('hidden')) renderTray(); if (F) renderF(); });
(function wisteria() {
  var svg = $('branch'), rnd = lcg(41), out = '';
  out += '<g fill="none" stroke="#7a5640" stroke-linecap="round"><path d="M306 6 C262 2 232 14 196 12 S128 4 92 14 S40 18 8 30" stroke-width="5"/><path d="M262 5 C254 14 250 18 246 24" stroke-width="2.4"/><path d="M150 8 C142 16 138 18 130 22" stroke-width="2.2"/></g>';
  var racemes = [[282, 11, 112, 1], [246, 14, 84, 0.85], [214, 13, 124, 1.05], [176, 10, 90, 0.9], [140, 10, 104, 0.95], [104, 13, 76, 0.8], [70, 17, 92, 0.85], [36, 24, 64, 0.7]];
  var tones = ['--bl3', '--bl2', '--bl2', '--bl1', '--bl1', '--bl0'];
  racemes.forEach(function (R) {
    var x0 = R[0], y0 = R[1], len = R[2], sc = R[3], n = Math.round(len / 3.6), i, sway = (rnd() - 0.5) * 8;
    out += '<path d="M' + x0 + ' ' + y0 + ' Q' + (x0 + sway).toFixed(1) + ' ' + (y0 + len * 0.5).toFixed(1) + ' ' + (x0 + sway * 1.4).toFixed(1) + ' ' + (y0 + len * 0.94).toFixed(1) + '" fill="none" stroke="#8a6a4f" stroke-width="1.3" stroke-linecap="round"/>';
    for (i = 0; i < n; i++) {
      var t = i / n, w = (1 - t * 0.86) * 14 * sc * (0.55 + 0.45 * Math.min(1, t * 7));
      var x = x0 + sway * 1.4 * t * t + (rnd() * 2 - 1) * w, y = y0 + 6 + t * len, s = (0.95 - t * 0.45) * sc * (0.85 + rnd() * 0.3);
      out += '<use href="#floret" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + s.toFixed(2) + ') rotate(' + ((rnd() * 50 - 25) | 0) + ')" style="fill:var(' + tones[Math.min(tones.length - 1, Math.floor(t * tones.length + rnd() * 0.9))] + ');stroke:var(--bl3);stroke-width:.3"/>';
    }
  });
  svg.innerHTML = out;
})();
(function pile() {
  var svg = $('pile'), rnd = lcg(77), out = '', types = ['#petal', '#petal2', '#petal3', '#petal'];
  [{ n: 70, ymax: 100, op: 0.5, a: 0.5, b: 0.9 }, { n: 80, ymax: 72, op: 0.78, a: 0.6, b: 1.1 }, { n: 70, ymax: 44, op: 1, a: 0.75, b: 1.25 }].forEach(function (L) {
    for (var i = 0; i < L.n; i++) {
      var x = rnd() * 410 - 10, y = 176 - Math.pow(rnd(), 1.7) * L.ymax, sc = L.a + rnd() * (L.b - L.a), rot = Math.floor(rnd() * 360);
      out += '<use href="' + types[Math.floor(rnd() * types.length)] + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + sc.toFixed(2) + ') rotate(' + rot + ')" opacity="' + L.op + '"/>';
    }
  });
  [[36, 160, 0.95, 10], [118, 168, 1.15, -25], [214, 163, 1.05, 40], [302, 169, 1.2, 5], [366, 160, 0.9, -15], [78, 146, 0.6, 30], [262, 148, 0.65, -35], [170, 150, 0.5, 15]].forEach(function (b) {
    out += '<use href="#floret" transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + (b[2] * 2.4).toFixed(2) + ') rotate(' + b[3] + ')" style="fill:var(--bl2);stroke:var(--bl3);stroke-width:.3"/>';
  });
  svg.innerHTML = out;
})();
(function petals() {
  var box = $('petals');
  for (var i = 0; i < 12; i++) {
    var p = document.createElement('i');
    p.className = 'petal';
    var sz = 9 + Math.random() * 9;
    p.style.left = (Math.random() * 100) + '%';
    p.style.width = sz + 'px'; p.style.height = (sz * 1.15) + 'px';
    p.style.animationDuration = (14 + Math.random() * 12) + 's';
    p.style.animationDelay = (-Math.random() * 26) + 's';
    box.appendChild(p);
  }
})();
syncWarn();
openHome();
