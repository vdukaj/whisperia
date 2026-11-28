/* ---------- word search ---------- */
var WTHEMES = {
  'Flowers': ['ROSE', 'TULIP', 'DAISY', 'LILY', 'ORCHID', 'PEONY', 'IRIS', 'POPPY', 'LILAC', 'ASTER', 'JASMINE', 'VIOLET', 'DAHLIA', 'LOTUS', 'CLOVER', 'PANSY', 'MARIGOLD', 'SAKURA'],
  'Kitchen': ['SPOON', 'FORK', 'KNIFE', 'PLATE', 'BOWL', 'KETTLE', 'OVEN', 'WHISK', 'LADLE', 'TOASTER', 'APRON', 'MIXER', 'TRAY', 'GRATER', 'SIEVE', 'TEAPOT', 'MUG', 'SKILLET'],
  'Birds': ['ROBIN', 'CRANE', 'SWAN', 'FINCH', 'WREN', 'EAGLE', 'OWL', 'DOVE', 'HERON', 'SPARROW', 'PARROT', 'DUCK', 'GOOSE', 'LARK', 'STORK', 'FALCON', 'PIGEON', 'SWALLOW'],
  'Fruit': ['APPLE', 'PEAR', 'PLUM', 'PEACH', 'MANGO', 'GRAPE', 'LEMON', 'MELON', 'CHERRY', 'BERRY', 'LIME', 'KIWI', 'PAPAYA', 'ORANGE', 'BANANA', 'APRICOT', 'GUAVA', 'COCONUT'],
  'Cozy home': ['QUILT', 'LAMP', 'SOFA', 'RUG', 'CLOCK', 'BASKET', 'CANDLE', 'PILLOW', 'WINDOW', 'DOOR', 'SHELF', 'CURTAIN', 'BLANKET', 'CHAIR', 'TABLE', 'MIRROR', 'VASE', 'FIREPLACE'],
  'Nature': ['MOSS', 'STONE', 'RIVER', 'BREEZE', 'CLOUD', 'MEADOW', 'BROOK', 'PETAL', 'SUNSET', 'FOREST', 'VALLEY', 'MOUNTAIN', 'BLOSSOM', 'RAIN', 'LEAF', 'GARDEN', 'OCEAN', 'SUNRISE']
};
var WD = {
  easy: { name: 'Easy', n: 8, words: 5, maxLen: 6, dirs: [[0, 1], [1, 0]], back: false },
  medium: { name: 'Medium', n: 10, words: 7, maxLen: 8, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]], back: false },
  hard: { name: 'Hard', n: 12, words: 9, maxLen: 9, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]], back: true }
};
var WDIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
var WLET = 'EEEEAAAARRRIIIOOOTTTNNSSLLCCUUDDPPMMHHGGBBFFYYWKVXZJQ';
function genWord(dk, rnd) {
  var d = WD[dk], names = Object.keys(WTHEMES), N = d.n;
  for (var att = 0; att < 60; att++) {
    var tn = pickOf(names, rnd);
    var words = shuffled(WTHEMES[tn], rnd).filter(function (w) { return w.length <= d.maxLen; }).slice(0, d.words);
    if (words.length < d.words) continue;
    words.sort(function (a, b) { return b.length - a.length; });
    var g = [], i, placed = [], ok = true;
    for (i = 0; i < N * N; i++) g.push('');
    for (var wi = 0; wi < words.length && ok; wi++) {
      var w = words[wi], done = false;
      for (var t = 0; t < 400 && !done; t++) {
        var dir = pickOf(d.dirs, rnd);
        if (d.back && rnd() < 0.5) dir = [-dir[0], -dir[1]];
        var r = ri(0, N - 1, rnd), c = ri(0, N - 1, rnd), er = r + dir[0] * (w.length - 1), ec = c + dir[1] * (w.length - 1);
        if (er < 0 || ec < 0 || er >= N || ec >= N) continue;
        var fit = true, same = 0;
        for (var k = 0; k < w.length; k++) {
          var cur = g[(r + dir[0] * k) * N + c + dir[1] * k];
          if (cur && cur !== w[k]) { fit = false; break; }
          if (cur) same++;
        }
        if (!fit || same === w.length) continue;
        for (var k2 = 0; k2 < w.length; k2++) g[(r + dir[0] * k2) * N + c + dir[1] * k2] = w[k2];
        placed.push({ w: w, r: r, c: c, dir: dir, found: false, col: 0 }); done = true;
      }
      if (!done) ok = false;
    }
    if (!ok) continue;
    for (var fill = 0; fill < 25; fill++) {
      var g2 = g.slice();
      for (i = 0; i < N * N; i++) if (!g2[i]) g2[i] = WLET[Math.floor(rnd() * WLET.length)];
      var clean = placed.every(function (p) {
        var cnt = 0;
        for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 < N; c2++) WDIRS.forEach(function (dd) {
          var e2 = r2 + dd[0] * (p.w.length - 1), f2 = c2 + dd[1] * (p.w.length - 1);
          if (e2 < 0 || f2 < 0 || e2 >= N || f2 >= N) return;
          for (var q = 0; q < p.w.length; q++) if (g2[(r2 + dd[0] * q) * N + c2 + dd[1] * q] !== p.w[q]) return;
          cnt++;
        });
        return cnt === 1;
      });
      if (clean) { g = g2; break; }
      if (fill === 24) ok = false;
    }
    if (!ok) continue;
    placed.sort(function (a, b) { return a.w < b.w ? -1 : 1; });
    return { dk: dk, theme: tn, n: N, g: g, words: placed };
  }
  return null;
}

var W = null, wBoardEl = $('wboard'), wListEl = $('wlist'), wOv = $('wover'), wMsg = $('wmsg'), wcs = 36;
function wSay(t) { wMsg.textContent = t || ' '; }
function startWord(dk, rnd) {
  if (!rnd) dailyRun = null;
  rnd = rnd || Math.random;
  curCat = 'words';
  var g = null;
  for (var i = 0; i < 4 && !g; i++) g = genWord(dk, rnd);
  if (!g) { g = genWord('easy', rnd); dk = 'easy'; }
  g.cellCol = {}; g.sel = []; g.anchor = null; g.hint = null; g.solved = false; g.drag = null;
  W = g;
  wOv.classList.remove('show'); wOv.innerHTML = '';
  $('wTitle').textContent = 'Words  ·  ' + WD[dk].name;
  $('wTheme').textContent = 'Theme: ' + g.theme;
  wSay('Drag across a word, or tap its first and last letters.');
  levelKind = 'word';
  show('word');
  buildWord();
  syncDailyUI();
}
function buildWord() {
  var N = W.n, avail = Math.min(window.innerWidth - 32, 440) - 20;
  wcs = Math.max(22, Math.min(46, Math.floor((avail - 2 * (N - 1)) / N)));
  wBoardEl.style.setProperty('--mcs', wcs + 'px');
  wBoardEl.style.gridTemplateColumns = 'repeat(' + N + ',' + wcs + 'px)';
  wBoardEl.style.gridTemplateRows = 'repeat(' + N + ',' + wcs + 'px)';
  wBoardEl.innerHTML = ''; W.els = [];
  for (var i = 0; i < N * N; i++) {
    var el = document.createElement('div'); el.className = 'wc0'; el.textContent = W.g[i];
    wBoardEl.appendChild(el); W.els.push(el);
  }
  renderWord();
}
function renderWord() {
  pzSave('word');
  var N = W.n, inSel = {};
  W.sel.forEach(function (i) { inSel[i] = 1; });
  for (var i = 0; i < N * N; i++) {
    var cls = 'wc0';
    if (W.cellCol[i]) cls += ' fd c' + W.cellCol[i];
    if (inSel[i]) cls += ' sl';
    if (W.anchor === i) cls += ' an';
    if (W.hint === i) cls += ' hn';
    if (W.solved) { cls += ' glow'; W.els[i].style.setProperty('--d', (Math.floor(i / N) + (i % N)) * 55 + 'ms'); }
    W.els[i].className = cls;
  }
  wListEl.innerHTML = '';
  W.words.forEach(function (p) {
    var s = document.createElement('span');
    s.className = 'wchip' + (p.found ? ' done c' + p.col : '');
    s.textContent = p.w;
    wListEl.appendChild(s);
  });
}
function wCellFrom(e) {
  var rect = wBoardEl.getBoundingClientRect(), step = wcs + 2, N = W.n;
  var fr = (e.clientY - rect.top - 10) / step, fc = (e.clientX - rect.left - 10) / step;
  return { fr: fr, fc: fc, r: Math.max(0, Math.min(N - 1, Math.floor(fr))), c: Math.max(0, Math.min(N - 1, Math.floor(fc))) };
}
function wLine(sr, sc, fr, fc) {
  var N = W.n, dy = fr - (sr + 0.5), dx = fc - (sc + 0.5), cells = [sr * N + sc];
  if (Math.hypot(dx, dy) < 0.6) return cells;
  var di = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8, d = WDIRS[di], nn = d[0] * d[0] + d[1] * d[1];
  var steps = Math.max(0, Math.round((dy * d[0] + dx * d[1]) / nn));
  for (var k = 1; k <= steps; k++) {
    var r = sr + d[0] * k, c = sc + d[1] * k;
    if (r < 0 || c < 0 || r >= N || c >= N) break;
    cells.push(r * N + c);
  }
  return cells;
}
function wCommit(cells) {
  if (W.solved || cells.length < 2) return false;
  var str = cells.map(function (i) { return W.g[i]; }).join(''), rev = str.split('').reverse().join('');
  var hit = W.words.filter(function (p) { return !p.found && (p.w === str || p.w === rev); })[0];
  if (!hit) return false;
  hit.found = true; hit.col = (W.words.indexOf(hit) % 7) + 1;
  cells.forEach(function (i) { W.cellCol[i] = hit.col; });
  W.hint = null;
  wSay('Found ' + hit.w + '.');
  if (W.words.every(function (p) { return p.found; })) wWin();
  return true;
}
function wWin() {
  W.solved = true; pzSave('word');
  save.wsolved[W.dk] = (save.wsolved[W.dk] || 0) + 1; persist();
  var wrap = $('wwrap');
  for (var i = 0; i < 22; i++) {
    var p = document.createElement('i'); p.className = 'burst';
    p.style.left = (Math.random() * 100) + '%'; p.style.animationDelay = (Math.random() * 0.9) + 's';
    p.style.animationDuration = (2.2 + Math.random() * 1.6) + 's';
    p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
    wrap.appendChild(p);
    setTimeout((function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; })(p), 4200);
  }
  var dk = W.dk, theme = W.theme, cur = W;
  setTimeout(function () {
    if (W !== cur) return;
    wOv.innerHTML = '<h2>Every word found</h2><p></p><div class="row"></div>';
    wOv.querySelector('p').textContent = theme + '. ' + WD[dk].name + ' puzzles solved: ' + save.wsolved[dk];
    var row = wOv.querySelector('.row');
    var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'chip primary'; nx.textContent = 'Another puzzle';
    nx.addEventListener('click', function () { startWord(dk); });
    var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'chip'; bk.textContent = 'Back';
    bk.addEventListener('click', backCat);
    row.appendChild(nx); row.appendChild(bk);
    wOv.classList.add('show');
  }, 1700);
}
wBoardEl.addEventListener('pointerdown', function (e) {
  if (!W || W.solved) return;
  e.preventDefault();
  var p = wCellFrom(e);
  W.drag = { r: p.r, c: p.c, moved: false, id: e.pointerId };
  try { wBoardEl.setPointerCapture(e.pointerId); } catch (x) {}
  W.sel = [p.r * W.n + p.c]; W.hint = null;
  renderWord();
});
wBoardEl.addEventListener('pointermove', function (e) {
  if (!W || !W.drag) return;
  var p = wCellFrom(e);
  W.sel = wLine(W.drag.r, W.drag.c, p.fr, p.fc);
  if (W.sel.length > 1) W.drag.moved = true;
  renderWord();
});
function wUp(e) {
  if (!W || !W.drag) return;
  var d = W.drag, N = W.n, cells = W.sel;
  W.drag = null;
  if (d.moved && cells.length > 1) {
    wCommit(cells); W.anchor = null;
  } else {
    var here = d.r * N + d.c;
    if (W.anchor !== null && W.anchor !== here) {
      var ar = Math.floor(W.anchor / N), ac = W.anchor % N, dr = d.r - ar, dc = d.c - ac;
      if (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) {
        var len = Math.max(Math.abs(dr), Math.abs(dc)), line = [];
        for (var k = 0; k <= len; k++) line.push((ar + Math.sign(dr) * k) * N + ac + Math.sign(dc) * k);
        wCommit(line); W.anchor = null;
      } else W.anchor = here;
    } else W.anchor = W.anchor === here ? null : here;
  }
  W.sel = [];
  renderWord();
}
wBoardEl.addEventListener('pointerup', wUp);
wBoardEl.addEventListener('pointercancel', wUp);
function wHint() {
  if (!W || W.solved) return;
  var p = W.words.filter(function (q) { return !q.found; })[0];
  if (!p) return;
  W.hint = p.r * W.n + p.c; W.anchor = null;
  wSay('Look for ' + p.w + '. It starts at the glowing letter.');
  renderWord();
  var cur = W, h = W.hint;
  setTimeout(function () { if (W === cur && W.hint === h) { W.hint = null; renderWord(); } }, 4500);
}
$('wHint').addEventListener('click', wHint);
$('wNew').addEventListener('click', function () { if (W) startWord(W.dk); });
$('wBack').addEventListener('click', backCat);
window.addEventListener('resize', function () { if (W && !$('word').classList.contains('hidden')) buildWord(); });

