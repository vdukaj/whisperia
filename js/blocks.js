/* ---------- shapes ---------- */
var COLORS = ['var(--k1)', 'var(--k2)', 'var(--k3)', 'var(--k4)', 'var(--k5)', 'var(--k6)', 'var(--k7)'];
var DEFS = ['X', 'XX', 'XXX', 'XXXX', 'XXXXX', 'XX/XX', 'XXX/XXX', 'XXX/XXX/XXX', 'X./XX', 'XXX/X..', 'XXX/.X.', 'XX./.XX', '.XX/XX.', 'X../X../XXX'];
function parse(def) {
  var cells = [];
  def.split('/').forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === 'X') cells.push([r, c]); });
  return cells;
}
function normalize(cells) {
  var mr = Math.min.apply(null, cells.map(function (p) { return p[0]; }));
  var mc = Math.min.apply(null, cells.map(function (p) { return p[1]; }));
  return cells.map(function (p) { return [p[0] - mr, p[1] - mc]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
}
function rotate(cells) { return normalize(cells.map(function (p) { return [p[1], -p[0]]; })); }
var SHAPES = [], seen = {};
DEFS.forEach(function (d) {
  var s = normalize(parse(d));
  for (var i = 0; i < 4; i++) {
    var key = JSON.stringify(s);
    if (!seen[key]) { seen[key] = 1; SHAPES.push(s); }
    s = rotate(s);
  }
});
function dims(s) {
  return { h: Math.max.apply(null, s.map(function (p) { return p[0]; })) + 1, w: Math.max.apply(null, s.map(function (p) { return p[1]; })) + 1 };
}

/* ---------- game state ---------- */
var N = 8, grid = [], pids = [], pidNext = 1, gems = [], tray = [], score = 0, lines = 0, got = 0, goal = null;
var levelKind = 'puzzle', mode = 'endless', lvl = 0, dFixed = null, over = false, locked = false, won = false, prev = null, cellEls = [], drag = null;
var boardEl = $('board'), trayEl = $('tray'), floatEl = $('float'), overEl = $('over');

/* ---------- levels ---------- */
function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function genLevel(L) {
  var r = rng(L * 7919 + 13), tier = Math.floor((L - 1) / 10), within = (L - 1) % 10;
  var n = 8 + tier, dens = [0.10, 0.18, 0.25][tier] + within * 0.012, half = Math.ceil(n / 2);
  var g = new Array(n * n).fill(0), gm = new Array(n * n).fill(false), i, rr, cc;
  for (rr = 0; rr < n; rr++) for (cc = 0; cc < half; cc++) if (r() < dens) {
    var col = 1 + Math.floor(r() * 6);
    g[rr * n + cc] = col; g[rr * n + (n - 1 - cc)] = col;
  }
  var type = ['score', 'lines', 'gems'][(L - 1) % 3], target;
  if (type === 'score') target = 80 + 18 * L;
  else if (type === 'lines') target = 3 + Math.floor(L / 2);
  else target = Math.min(2 + Math.floor(L / 4), 9);
  var filled = [];
  for (i = 0; i < n * n; i++) if (g[i]) filled.push(i);
  if (type === 'gems') {
    while (filled.length < target) {
      var pick = Math.floor(r() * n * n);
      if (!g[pick]) { g[pick] = 1 + Math.floor(r() * 6); filled.push(pick); }
    }
    for (i = filled.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = filled[i]; filled[i] = filled[j]; filled[j] = t; }
    for (i = 0; i < target; i++) gm[filled[i]] = true;
  }
  for (rr = 0; rr < n; rr++) {
    var full = true;
    for (cc = 0; cc < n; cc++) if (!g[rr * n + cc]) { full = false; break; }
    if (full) { g[rr * n + Math.floor(r() * n)] = 0; }
  }
  for (cc = 0; cc < n; cc++) {
    var fullc = true;
    for (rr = 0; rr < n; rr++) if (!g[rr * n + cc]) { fullc = false; break; }
    if (fullc) { g[Math.floor(r() * n) * n + cc] = 0; }
  }
  for (i = 0; i < n * n; i++) if (!g[i]) gm[i] = false;
  if (type === 'gems') {
    var have = gm.filter(Boolean).length;
    target = have;
  }
  return { N: n, grid: g, gems: gm, goal: { type: type, target: target }, d: [0, 0.3, 0.55][tier] + within * 0.03, tier: tier };
}
function unlockedIn(map, L) { return save.openAll || L === 1 || !!map[L - 1]; }
function doneCount(map) { var c = 0; for (var L = 1; L <= TOTAL; L++) if (map[L]) c++; return c; }

/* ---------- placement helpers ---------- */
function fitsOn(g, s, r, c) {
  for (var i = 0; i < s.length; i++) {
    var rr = r + s[i][0], cc = c + s[i][1];
    if (rr < 0 || cc < 0 || rr >= N || cc >= N || g[rr * N + cc]) return false;
  }
  return true;
}
function fits(s, r, c) { return fitsOn(grid, s, r, c); }
function canPlaceAnywhere(s) {
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (fits(s, r, c)) return true;
  return false;
}
function linesCleared(newCells) {
  var tmp = grid.slice(), rows = [], cols = [], all = {}, r, c;
  newCells.forEach(function (i) { tmp[i] = 1; });
  for (r = 0; r < N; r++) {
    var full = true;
    for (c = 0; c < N; c++) if (!tmp[r * N + c]) { full = false; break; }
    if (full) { rows.push(r); for (c = 0; c < N; c++) all[r * N + c] = 1; }
  }
  for (c = 0; c < N; c++) {
    var f2 = true;
    for (r = 0; r < N; r++) if (!tmp[r * N + c]) { f2 = false; break; }
    if (f2) { cols.push(c); for (r = 0; r < N; r++) all[r * N + c] = 1; }
  }
  return { count: rows.length + cols.length, all: Object.keys(all).map(Number) };
}

/* ---------- piece dealing ---------- */
var lastIdx = [];
function dealD() {
  var d = dFixed !== null ? dFixed : Math.min(1, score / 1800);
  if (save.diff === 'calm') return Math.min(d, 0.2);
  if (save.diff === 'tough') return Math.min(1, 0.45 + d * 0.8);
  return d;
}
function analyze(s, rowFill, colFill) {
  var dm = dims(s), rowAdd = [], colAdd = [], fit = 0, clear = 0, i;
  for (i = 0; i < dm.h; i++) rowAdd[i] = 0;
  for (i = 0; i < dm.w; i++) colAdd[i] = 0;
  s.forEach(function (q) { rowAdd[q[0]]++; colAdd[q[1]]++; });
  for (var r = 0; r <= N - dm.h; r++) for (var c = 0; c <= N - dm.w; c++) {
    if (!fits(s, r, c)) continue;
    fit++;
    var ln = 0;
    for (i = 0; i < dm.h; i++) if (rowFill[r + i] + rowAdd[i] === N) ln++;
    for (i = 0; i < dm.w; i++) if (colFill[c + i] + colAdd[i] === N) ln++;
    if (ln > clear) clear = ln;
  }
  return { fit: fit, clear: clear };
}
function solvable(shapes) {
  var budget = 20000;
  function go(g, rest) {
    if (!rest.length) return true;
    for (var k = 0; k < rest.length; k++) {
      var s = rest[k], others = rest.filter(function (_, j) { return j !== k; });
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        if (--budget < 0) return true;
        if (!fitsOn(g, s, r, c)) continue;
        var g2 = g.slice();
        s.forEach(function (q) { g2[(r + q[0]) * N + c + q[1]] = 1; });
        if (go(g2, others)) return true;
      }
    }
    return false;
  }
  return go(grid, shapes);
}
function pickWeighted(weights, banned) {
  var total = 0, i;
  for (i = 0; i < weights.length; i++) if (banned.indexOf(i) < 0) total += weights[i];
  var x = Math.random() * total;
  for (i = 0; i < weights.length; i++) {
    if (banned.indexOf(i) >= 0) continue;
    x -= weights[i];
    if (x <= 0) return i;
  }
  return 0;
}
function newTray() {
  var d = dealD(), r, c, filled = grid.filter(Boolean).length / (N * N);
  var rescue = save.diff === 'tough' ? 0 : Math.max(0, (filled - 0.5) / 0.5), rowFill = [], colFill = [], fitOf = [];
  for (r = 0; r < N; r++) { rowFill[r] = 0; colFill[r] = 0; }
  for (r = 0; r < N; r++) for (c = 0; c < N; c++) if (grid[r * N + c]) { rowFill[r]++; colFill[c]++; }
  var weights = SHAPES.map(function (s, i) {
    var a = analyze(s, rowFill, colFill), size = s.length;
    fitOf[i] = a.fit;
    if (a.fit === 0) return 0.01;
    var w = 1;
    if (a.clear > 0) w += (1 - d) * 3 - d * 0.6;
    if (size >= 5) w += d * 1.5;
    w += (1 - d) * (Math.min(a.fit, 12) / 12);
    if (size === 1) w *= 1 - d * 0.8;
    w *= 1 + rescue * (size <= 3 ? 1.5 : 0) + rescue * (a.clear > 0 ? 2 : 0);
    if (lastIdx.indexOf(i) >= 0) w *= 0.5;
    return Math.max(w, 0.02);
  });
  var cols = [1, 2, 3, 4, 5, 6].sort(function () { return Math.random() - 0.5; });
  var tough = save.diff === 'tough', bestFit = 1e9, fallback = null;
  var needAll = Math.random() < (tough ? 0.5 : 1 - d * 0.7), best = null;
  for (var tries = 0; tries < 15; tries++) {
    var idx = [], banned = [];
    for (var k = 0; k < 3; k++) { var pick = pickWeighted(weights, d < 0.5 ? banned : []); idx.push(pick); banned.push(pick); }
    var shapes = idx.map(function (i) { return SHAPES[i]; });
    if (!shapes.some(canPlaceAnywhere)) continue;
    if (tough) {
      fallback = idx;
      if (needAll && !solvable(shapes)) continue;
      var sum = idx.reduce(function (a, i) { return a + fitOf[i]; }, 0);
      if (sum < bestFit) { bestFit = sum; best = idx; }
      continue;
    }
    best = idx;
    if (!needAll || solvable(shapes)) break;
  }
  if (!best) best = fallback || [0, 0, 0];
  lastIdx = best;
  return best.map(function (i, k) { return { s: SHAPES[i], col: cols[k], off: Math.floor(Math.random() * 40) }; });
}

/* ---------- rendering ---------- */
function buildBoard() {
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = 'repeat(' + N + ',1fr)';
  boardEl.style.gridTemplateRows = 'repeat(' + N + ',1fr)';
  cellEls = [];
  for (var i = 0; i < N * N; i++) {
    var d = document.createElement('div');
    d.className = 'cell';
    d.style.setProperty('--r', Math.floor(i / N));
    d.style.setProperty('--c', i % N);
    boardEl.appendChild(d);
    cellEls.push(d);
  }
}
function edgeShadow() { return 'inset 2px 2px 0 rgba(255,255,255,.34), inset -2px -3px 0 rgba(0,0,0,.28), 0 1px 2px rgba(0,0,0,.28)'; }
function renderBoard(preview) {
  var pc = cellEls[0].getBoundingClientRect().width;
  if (pc) boardEl.style.setProperty('--pitch', pc + 'px');
  for (var i = 0; i < N * N; i++) {
    var el = cellEls[i], v = grid[i];
    el.className = 'cell' + (v ? ' on' : '') + (v && gems[i] ? ' gem' : '');
    el.style.setProperty('--col', v ? COLORS[v - 1] : '');
    if (v) {
      var rr = Math.floor(i / N), cc = i % N;
      el.style.boxShadow = edgeShadow(pids[i], rr > 0 ? pids[i - N] : 0, cc > 0 ? pids[i - 1] : 0, rr < N - 1 ? pids[i + N] : 0, cc < N - 1 ? pids[i + 1] : 0);
    } else el.style.boxShadow = '';
  }
  if (preview) {
    var gs = {};
    preview.cells.forEach(function (i) { gs[i] = 1; });
    preview.cells.forEach(function (i) {
      var el = cellEls[i], rr = Math.floor(i / N), cc = i % N;
      el.className = 'cell on ghost' + (preview.ok ? '' : ' bad');
      el.style.setProperty('--col', COLORS[preview.col - 1]);
      el.style.boxShadow = preview.ok ? edgeShadow(1, rr > 0 && gs[i - N] ? 1 : 0, cc > 0 && gs[i - 1] ? 1 : 0, rr < N - 1 && gs[i + N] ? 1 : 0, cc < N - 1 && gs[i + 1] ? 1 : 0) : 'none';
    });
    preview.will.forEach(function (i) { cellEls[i].classList.add('will'); });
  }
}
function buildPiece(p, size) {
  var dm = dims(p.s), el = document.createElement('div');
  el.className = 'piece';
  el.style.gridTemplateColumns = 'repeat(' + dm.w + ',' + size + 'px)';
  el.style.gridTemplateRows = 'repeat(' + dm.h + ',' + size + 'px)';
  el.style.setProperty('--col', COLORS[p.col - 1]);
  el.style.setProperty('--pitch', size + 'px');
  var marks = {};
  p.s.forEach(function (q) { marks[q[0] + ',' + q[1]] = 1; });
  for (var r = 0; r < dm.h; r++) for (var c = 0; c < dm.w; c++) {
    var b = document.createElement('i');
    if (!marks[r + ',' + c]) b.style.visibility = 'hidden';
    if (marks[r + ',' + c]) b.style.boxShadow = edgeShadow(1, marks[(r - 1) + ',' + c] ? 1 : 0, marks[r + ',' + (c - 1)] ? 1 : 0, marks[(r + 1) + ',' + c] ? 1 : 0, marks[r + ',' + (c + 1)] ? 1 : 0);
    b.style.setProperty('--r', r + p.off);
    b.style.setProperty('--c', c + p.off * 2);
    el.appendChild(b);
  }
  return el;
}
function cellSize() { return cellEls[0].getBoundingClientRect().width; }
function renderTray() {
  trayEl.innerHTML = '';
  var cs = cellSize(), slotW = trayEl.clientWidth / 3 - 8, slotH = trayEl.clientHeight - 8;
  tray.forEach(function (p, idx) {
    var slot = document.createElement('div');
    slot.className = 'slot' + (p ? '' : ' used');
    if (p) {
      if (!canPlaceAnywhere(p.s)) slot.classList.add('dead');
      var dm = dims(p.s);
      var small = Math.max(10, Math.min(cs * 0.78, (slotW - (dm.w - 1) * GAP) / dm.w, (slotH - (dm.h - 1) * GAP) / dm.h));
      slot.appendChild(buildPiece(p, small));
      slot.addEventListener('pointerdown', function (e) { startDrag(e, idx, slot); });
    }
    trayEl.appendChild(slot);
  });
}
function updateHud() {
  $('score').textContent = score;
  var gt = $('goalText'), fill = $('meterFill');
  if (goal) {
    var cur = goal.type === 'score' ? score : goal.type === 'lines' ? lines : got;
    var label = goal.type === 'score' ? 'Reach ' + goal.target + ' points' : goal.type === 'lines' ? 'Clear lines  ' + Math.min(cur, goal.target) + ' of ' + goal.target : 'Collect gems  ' + Math.min(cur, goal.target) + ' of ' + goal.target;
    gt.textContent = label;
    fill.style.width = Math.min(100, cur / goal.target * 100) + '%';
    $('meter').style.visibility = 'visible';
  } else {
    gt.textContent = 'Best ' + save.best;
    $('meter').style.visibility = 'hidden';
  }
  $('undoBtn').disabled = !prev || locked || won;
}
function renderAll() { renderBoard(); renderTray(); updateHud(); }

/* ---------- dragging ---------- */
function startDrag(e, idx, slot) {
  if (locked || over || won || drag) return;
  e.preventDefault();
  var p = tray[idx], cs = cellSize();
  floatEl.innerHTML = '';
  floatEl.appendChild(buildPiece(p, cs));
  floatEl.style.display = 'block';
  var dm = dims(p.s);
  drag = { touch: e.pointerType !== 'mouse', idx: idx, slot: slot, p: p, fw: dm.w * (cs + GAP) - GAP, fh: dm.h * (cs + GAP) - GAP, pitch: cs + GAP, id: e.pointerId };
  slot.classList.add('dragging');
  try { slot.setPointerCapture(e.pointerId); } catch (err) {}
  slot.onpointermove = moveDrag; slot.onpointerup = endDrag; slot.onpointercancel = cancelDrag;
  moveDrag(e);
}
function target(e) {
  var d = drag, first = cellEls[0].getBoundingClientRect();
  var left = e.clientX - d.fw / 2, top = d.touch ? e.clientY - d.fh - 44 : e.clientY - d.fh / 2;
  return { left: left, top: top, c: Math.round((left - first.left) / d.pitch), r: Math.round((top - first.top) / d.pitch) };
}
function previewFor(t) {
  var s = drag.p.s, ok = fits(s, t.r, t.c), cells = [], will = [];
  s.forEach(function (q) {
    var rr = t.r + q[0], cc = t.c + q[1];
    if (rr >= 0 && cc >= 0 && rr < N && cc < N) cells.push(rr * N + cc);
  });
  if (ok) will = linesCleared(cells).all;
  return { cells: cells, ok: ok, col: drag.p.col, will: will };
}
function moveDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  var t = target(e);
  floatEl.style.transform = 'translate(' + t.left + 'px,' + t.top + 'px)';
  renderBoard(previewFor(t));
}
function finishDrag() {
  drag.slot.classList.remove('dragging');
  drag.slot.onpointermove = drag.slot.onpointerup = drag.slot.onpointercancel = null;
  floatEl.style.display = 'none';
}
function cancelDrag() { if (!drag) return; finishDrag(); drag = null; renderBoard(); }
function endDrag(e) {
  if (!drag) return;
  var t = target(e), d = drag, s = d.p.s;
  finishDrag(); drag = null;
  if (!fits(s, t.r, t.c)) { renderBoard(); return; }
  place(d.idx, s, d.p.col, t.r, t.c);
}

/* ---------- moves ---------- */
function place(idx, s, col, r, c) {
  prev = { grid: grid.slice(), pids: pids.slice(), gems: gems.slice(), tray: tray.slice(), score: score, lines: lines, got: got };
  var pid = pidNext++;
  s.forEach(function (q) { var k = (r + q[0]) * N + c + q[1]; grid[k] = col; pids[k] = pid; });
  tray[idx] = null;
  var res = linesCleared([]), gain = s.length;
  renderBoard();
  if (res.count > 0) {
    locked = true;
    gain += res.count * res.count * 10;
    res.all.forEach(function (i) { cellEls[i].classList.add('clearing'); });
    showPop('+' + gain);
    updateHud();
    setTimeout(function () {
      res.all.forEach(function (i) { if (gems[i]) { got++; gems[i] = false; } grid[i] = 0; pids[i] = 0; });
      lines += res.count;
      locked = false;
      afterMove(gain);
    }, 270);
  } else {
    afterMove(gain);
  }
}
function afterMove(gain) {
  score += gain;
  if (mode === 'endless' && score > save.best) { save.best = score; persist(); }
  if (goal && reachedGoal()) { won = true; renderBoard(); updateHud(); finishLevel(); return; }
  if (tray.every(function (p) { return !p; })) tray = newTray();
  renderAll();
  if (!tray.filter(Boolean).some(function (p) { return canPlaceAnywhere(p.s); })) endGame(); else saveGame();
}
function reachedGoal() {
  return goal.type === 'score' ? score >= goal.target : goal.type === 'lines' ? lines >= goal.target : got >= goal.target;
}
function showPop(txt) {
  var p = $('pop');
  p.textContent = txt; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
}
function setOverlay(title, text, buttons) {
  $('overTitle').textContent = title;
  $('overText').textContent = text;
  var row = $('overBtns');
  row.innerHTML = '';
  buttons.forEach(function (b) {
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'chip' + (b.primary ? ' primary' : ''); el.textContent = b.label;
    el.addEventListener('click', b.fn);
    row.appendChild(el);
  });
  overEl.classList.add('show');
}
function finishLevel() {
  save.done[lvl] = 1; save.run = null; persist();
  var btns = [];
  if (lvl < TOTAL) btns.push({ label: 'Next level', primary: true, fn: function () { startGame('level', lvl + 1); } });
  btns.push({ label: 'Replay', fn: function () { startGame('level', lvl); } });
  btns.push({ label: 'Levels', fn: function () { openLevels('puzzle'); } });
  var msg = lvl === TOTAL ? 'You finished every level.' : (lvl % 10 === 0 ? 'A new tier is open.' : 'Nicely done.');
  setOverlay('Level ' + lvl + ' complete', msg, btns);
}
function endGame() {
  save.run = null; persist();
  over = true;
  var btns = [];
  if (prev) btns.push({ label: 'Undo last move', primary: true, fn: undo });
  btns.push({ label: mode === 'level' ? 'Try again' : 'Play again', primary: !prev, fn: function () { mode === 'level' ? startGame('level', lvl) : startGame('endless'); } });
  var txt = mode === 'level' ? 'No piece fits. Undo or begin the level again.' : 'Final score ' + score + (score >= save.best && score > 0 ? ' (new best)' : '');
  setOverlay('No moves left', txt, btns);
}
function undo() {
  if (!prev || locked || won) return;
  grid = prev.grid; pids = prev.pids; gems = prev.gems; tray = prev.tray; score = prev.score; lines = prev.lines; got = prev.got;
  prev = null; over = false; setTimeout(saveGame, 0);
  overEl.classList.remove('show');
  renderAll();
}

/* ---------- keep the game in progress ---------- */
function runOk(s) {
  return !!s && s.v === 1 && (s.mode === 'endless' || s.mode === 'level') && s.N >= 8 && s.N <= 10 &&
    Array.isArray(s.grid) && s.grid.length === s.N * s.N && Array.isArray(s.pids) && s.pids.length === s.N * s.N &&
    Array.isArray(s.gems) && s.gems.length === s.N * s.N && Array.isArray(s.tray) && s.tray.length === 3 &&
    s.tray.some(function (p) { return p && Array.isArray(p.s); });
}
function saveGame() {
  if (over || won || !grid.length || $('game').classList.contains('hidden')) return;
  save.run = { v: 1, mode: mode, lvl: lvl, N: N, grid: grid, pids: pids, gems: gems, tray: tray, score: score, lines: lines, got: got, goal: goal, dFixed: dFixed, pidNext: pidNext, lastIdx: lastIdx, prev: prev, title: $('gameTitle').textContent };
  save.last = 'blocks'; persist();
}
function resumeGame() {
  var s = save.run;
  if (!runOk(s)) return false;
  mode = s.mode; lvl = s.lvl; N = s.N; grid = s.grid; pids = s.pids; gems = s.gems; tray = s.tray; score = s.score || 0; lines = s.lines || 0; got = s.got || 0;
  goal = s.goal || null; dFixed = s.dFixed === undefined ? null : s.dFixed; pidNext = s.pidNext || 1; lastIdx = s.lastIdx || []; prev = s.prev || null;
  over = false; locked = false; won = false; levelKind = 'puzzle';
  overEl.classList.remove('show');
  $('gameTitle').textContent = s.title || (mode === 'level' ? 'Level ' + lvl : 'Endless');
  show('game');
  buildBoard();
  renderAll();
  return true;
}

