/* ---------- falling blocks ---------- */
var FW = 10, FH = 20, F = null, fcells = [], gesture = null;
var fboard = $('fboard');
var PIECES = {
  I: { n: 4, c: [[1, 0], [1, 1], [1, 2], [1, 3]], col: 4 },
  J: { n: 3, c: [[0, 0], [1, 0], [1, 1], [1, 2]], col: 5 },
  L: { n: 3, c: [[0, 2], [1, 0], [1, 1], [1, 2]], col: 2 },
  O: { n: 2, c: [[0, 0], [0, 1], [1, 0], [1, 1]], col: 6 },
  S: { n: 3, c: [[0, 1], [0, 2], [1, 0], [1, 1]], col: 3 },
  T: { n: 3, c: [[0, 1], [1, 0], [1, 1], [1, 2]], col: 7 },
  Z: { n: 3, c: [[0, 0], [0, 1], [1, 1], [1, 2]], col: 1 }
};
var PKEYS = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
var FTIERS = [['Seedling', 'Gentle speed, clean board'], ['Grove', 'Quicker, with rubble to clear'], ['Ridge', 'Fast, with deep rubble']];
function fcol(i) { return i === 8 ? 'var(--wg)' : 'var(--k' + i + ')'; }
function rotCells(cells, n) { return cells.map(function (p) { return [p[1], n - 1 - p[0]]; }); }

function genFLevel(L) {
  var r = rng(L * 104729 + 7), tier = Math.floor((L - 1) / 10), within = (L - 1) % 10;
  var type = ['lines', 'gems', 'multi'][(L - 1) % 3], rows, target, same = false, hole0 = Math.floor(r() * FW);
  var base = [900, 660, 430][tier] - within * [20, 22, 20][tier];
  if (type === 'lines') { rows = Math.min(6, Math.floor((L - 1) / 4)); target = Math.min(35, 5 + L); }
  else if (type === 'gems') { rows = 3 + Math.floor((L - 1) / 8); target = Math.min(2 + Math.floor(L / 5), 7); }
  else { rows = 2 + Math.floor(L / 6); same = true; target = Math.min(1 + Math.floor(L / 6), 5); }
  var board = new Array(FW * FH).fill(0), gem = new Array(FW * FH).fill(false), pid = new Array(FW * FH).fill(0), pn = 1, cells = [], k, c;
  for (k = 0; k < rows; k++) {
    var rr = FH - 1 - k, hole = same ? hole0 : Math.floor(r() * FW);
    for (c = 0; c < FW; c++) { if (c === hole) continue; var idx = rr * FW + c; board[idx] = 8; pid[idx] = pn; cells.push(idx); }
    pn++;
  }
  if (type === 'gems') {
    for (k = cells.length - 1; k > 0; k--) { var j = Math.floor(r() * (k + 1)), t = cells[k]; cells[k] = cells[j]; cells[j] = t; }
    for (k = 0; k < target; k++) gem[cells[k]] = true;
  }
  return { board: board, gem: gem, pid: pid, pn: pn, goal: { type: type, target: target }, tier: tier, base: base };
}
function calcInterval() {
  var base;
  if (F.mode === 'level') base = F.baseMs;
  else base = Math.max(70, 900 * Math.pow(0.8, Math.min(F.level, save.diff === 'calm' ? 4 : 99) - 1));
  return save.diff === 'calm' ? base * 1.4 : save.diff === 'tough' ? base * 0.8 : base;
}
function buildFBoard() {
  fboard.innerHTML = '';
  fcells = [];
  for (var i = 0; i < FW * FH; i++) {
    var d = document.createElement('div');
    d.className = 'cell';
    d.style.setProperty('--r', Math.floor(i / FW));
    d.style.setProperty('--c', i % FW);
    fboard.appendChild(d);
    fcells.push(d);
  }
}
function fillQueue() {
  while (F.queue.length < 5) {
    if (!F.bag.length) {
      F.bag = PKEYS.slice();
      for (var i = F.bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = F.bag[i]; F.bag[i] = F.bag[j]; F.bag[j] = t; }
    }
    F.queue.push(F.bag.pop());
  }
}
function fCollides(cells, x, y) {
  for (var i = 0; i < cells.length; i++) {
    var rr = cells[i][0] + y, cc = cells[i][1] + x;
    if (cc < 0 || cc >= FW || rr >= FH) return true;
    if (rr >= 0 && F.board[rr * FW + cc]) return true;
  }
  return false;
}
function spawn(key) {
  if (!key) { key = F.queue.shift(); fillQueue(); }
  var def = PIECES[key];
  F.cur = { k: key, n: def.n, cells: def.c.map(function (p) { return [p[0], p[1]]; }), x: def.n === 2 ? 4 : 3, y: 0 };
  F.gAcc = 0; F.lockAcc = 0; F.resets = 0; F.lowest = 0;
  if (fCollides(F.cur.cells, F.cur.x, F.cur.y)) { renderF(); endF(); return; }
  updateBoxes();
  fzSave();
}
function onMoved() {
  if (fCollides(F.cur.cells, F.cur.x, F.cur.y + 1) && F.resets < 15) { F.lockAcc = 0; F.resets++; }
}
function fMove(dx) {
  if (!F || !F.cur || F.over || F.paused || F.clearing || F.won) return false;
  if (fCollides(F.cur.cells, F.cur.x + dx, F.cur.y)) return false;
  F.cur.x += dx; onMoved(); renderF(); return true;
}
function fRotate() {
  if (!F || !F.cur || F.over || F.paused || F.clearing || F.won || F.cur.k === 'O') return;
  var nc = rotCells(F.cur.cells, F.cur.n), kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];
  for (var i = 0; i < kicks.length; i++) {
    if (!fCollides(nc, F.cur.x + kicks[i][0], F.cur.y + kicks[i][1])) {
      F.cur.cells = nc; F.cur.x += kicks[i][0]; F.cur.y += kicks[i][1]; onMoved(); renderF(); return;
    }
  }
}
function fHold() {
  if (!F || !F.cur || F.over || F.paused || F.clearing || F.won || F.holdUsed) return;
  var k = F.cur.k, prevHold = F.hold;
  F.hold = k; F.holdUsed = true;
  spawn(prevHold || null);
  if (F && !F.over) { updateBoxes(); renderF(); }
}
function fHardDrop() {
  if (!F || !F.cur || F.over || F.paused || F.clearing || F.won) return;
  var d = 0;
  while (!fCollides(F.cur.cells, F.cur.x, F.cur.y + 1)) { F.cur.y++; d++; }
  F.score += d * 2;
  lockPiece();
}
function lockPiece() {
  var me = F, cur = F.cur, pid = F.pidNext++, topOut = false, r, c;
  cur.cells.forEach(function (p) {
    var rr = p[0] + cur.y, cc = p[1] + cur.x;
    if (rr < 0) { topOut = true; return; }
    var k = rr * FW + cc;
    F.board[k] = PIECES[cur.k].col; F.pid[k] = pid;
  });
  F.cur = null; F.holdUsed = false;
  if (topOut) { renderF(); endF(); return; }
  var rows = [];
  for (r = 0; r < FH; r++) {
    var full = true;
    for (c = 0; c < FW; c++) if (!F.board[r * FW + c]) { full = false; break; }
    if (full) rows.push(r);
  }
  if (!rows.length) { updateF(); renderF(); spawn(); renderF(); return; }
  F.clearing = true; F.clearRows = {};
  rows.forEach(function (rw) { F.clearRows[rw] = 1; });
  renderF();
  setTimeout(function () { if (F === me) finishClear(rows); }, 260);
}
function finishClear(rows) {
  var n = rows.length, gemGot = 0, r, c, nb = [], np = [], ng = [];
  rows.forEach(function (rw) { for (c = 0; c < FW; c++) if (F.gem[rw * FW + c]) gemGot++; });
  for (r = 0; r < FH; r++) {
    if (rows.indexOf(r) >= 0) continue;
    for (c = 0; c < FW; c++) { nb.push(F.board[r * FW + c]); np.push(F.pid[r * FW + c]); ng.push(F.gem[r * FW + c]); }
  }
  var pad = n * FW;
  F.board = new Array(pad).fill(0).concat(nb);
  F.pid = new Array(pad).fill(0).concat(np);
  F.gem = new Array(pad).fill(false).concat(ng);
  F.clearing = false; F.clearRows = {};
  F.lines += n; F.got += gemGot; if (n >= 2) F.multi++;
  var mult = F.mode === 'level' ? 1 + F.tier : F.level, pts = [0, 100, 300, 500, 800][n] * mult;
  F.score += pts;
  showFPop('+' + pts);
  if (F.mode === 'endless') {
    F.level = 1 + Math.floor(F.lines / 10);
    if (F.score > save.fbest) { save.fbest = F.score; persist(); }
  }
  F.interval = calcInterval();
  updateF();
  if (F.goal && fReached()) { winF(); return; }
  spawn(); renderF();
}
function fReached() {
  var g = F.goal;
  return g.type === 'lines' ? F.lines >= g.target : g.type === 'gems' ? F.got >= g.target : F.multi >= g.target;
}
function fLoop(ts) {
  if (!F) return;
  var me = F;
  me.raf = requestAnimationFrame(fLoop);
  var dt = Math.min(100, ts - (me.last || ts));
  me.last = ts;
  if (me.paused || me.over || me.won || me.clearing || !me.cur) return;
  var grounded = fCollides(me.cur.cells, me.cur.x, me.cur.y + 1), moved = false;
  if (grounded) {
    me.lockAcc += dt;
    if (me.lockAcc >= 500) { lockPiece(); }
    return;
  }
  me.gAcc += dt * (me.soft ? 18 : 1);
  while (me.gAcc >= me.interval && !fCollides(me.cur.cells, me.cur.x, me.cur.y + 1)) {
    me.gAcc -= me.interval; me.cur.y++; moved = true;
    if (me.soft) me.score++;
    if (me.cur.y > me.lowest) { me.lowest = me.cur.y; me.resets = 0; }
  }
  if (moved) { if (me.soft) updateF(); renderF(); }
}
function edgeF(me, up, left, down, right) { return edgeShadow(me, up, left, down, right); }
function outlineF(me, up, left, down, right) {
  var sh = [];
  if (up !== me) sh.push('inset 0 2px 0 var(--col)');
  if (left !== me) sh.push('inset 2px 0 0 var(--col)');
  if (down !== me) sh.push('inset 0 -2px 0 var(--col)');
  if (right !== me) sh.push('inset -2px 0 0 var(--col)');
  return sh.join(',');
}
function renderF() {
  if (!F) return;
  var pc = fcells[0].getBoundingClientRect().width;
  if (pc) fboard.style.setProperty('--pitch', pc + 'px');
  var n = FW * FH, dcol = F.board.slice(), dpid = F.pid.slice(), kind = new Array(n).fill(0), i;
  for (i = 0; i < n; i++) if (F.board[i]) kind[i] = 1;
  if (F.cur && !F.clearing) {
    var gy = F.cur.y, col = PIECES[F.cur.k].col;
    while (!fCollides(F.cur.cells, F.cur.x, gy + 1)) gy++;
    if (gy !== F.cur.y) F.cur.cells.forEach(function (p) {
      var rr = p[0] + gy, cc = p[1] + F.cur.x;
      if (rr >= 0) { var k = rr * FW + cc; dcol[k] = col; dpid[k] = -2; kind[k] = 2; }
    });
    F.cur.cells.forEach(function (p) {
      var rr = p[0] + F.cur.y, cc = p[1] + F.cur.x;
      if (rr >= 0) { var k = rr * FW + cc; dcol[k] = col; dpid[k] = -1; kind[k] = 1; }
    });
  }
  for (i = 0; i < n; i++) {
    var el = fcells[i], r = Math.floor(i / FW), c = i % FW;
    if (!kind[i]) { el.className = 'cell'; el.style.boxShadow = ''; continue; }
    el.className = 'cell on' + (kind[i] === 2 ? ' ghostf' : '') + (kind[i] === 1 && F.board[i] && F.gem[i] ? ' gem' : '') + (F.clearRows[r] ? ' clearing' : '');
    el.style.setProperty('--col', fcol(dcol[i]));
    el.style.boxShadow = (kind[i] === 2 ? outlineF : edgeF)(dpid[i], r > 0 ? dpid[i - FW] : 0, c > 0 ? dpid[i - 1] : 0, r < FH - 1 ? dpid[i + FW] : 0, c < FW - 1 ? dpid[i + 1] : 0);
  }
}
function miniFor(k, size) {
  return buildPiece({ s: normalize(PIECES[k].c), col: PIECES[k].col, off: 0 }, size);
}
function updateBoxes() {
  var hb = $('holdBox'), nb = $('nextBox');
  hb.innerHTML = ''; nb.innerHTML = '';
  if (F.hold) hb.appendChild(miniFor(F.hold, 10));
  F.queue.slice(0, 3).forEach(function (k) { nb.appendChild(miniFor(k, 9)); });
}
function updateF() {
  if (!F) return;
  $('fScore').textContent = F.score;
  var g = F.goal, txt, pct = 0;
  if (g) {
    var cur = g.type === 'lines' ? F.lines : g.type === 'gems' ? F.got : F.multi;
    txt = g.type === 'lines' ? 'Lines ' + Math.min(cur, g.target) + ' of ' + g.target : g.type === 'gems' ? 'Gems ' + Math.min(cur, g.target) + ' of ' + g.target : 'Multi-row clears ' + Math.min(cur, g.target) + ' of ' + g.target;
    pct = Math.min(100, cur / g.target * 100);
    $('fMeterWrap').style.visibility = 'visible';
  } else {
    txt = 'Level ' + F.level + '  Lines ' + F.lines;
    $('fMeterWrap').style.visibility = 'hidden';
  }
  $('fGoal').textContent = txt;
  $('fMeter').style.width = pct + '%';
}
function showFPop(t) {
  var p = $('fpop');
  p.textContent = t; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
}
function fOverlay(title, text, buttons) {
  $('fOverTitle').textContent = title;
  $('fOverText').textContent = text;
  var row = $('fOverBtns');
  row.innerHTML = '';
  buttons.forEach(function (b) {
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'chip' + (b.primary ? ' primary' : ''); el.textContent = b.label;
    el.addEventListener('click', b.fn);
    row.appendChild(el);
  });
  $('fover').classList.add('show');
}
function endF() {
  F.over = true; F.soft = false; fzClear();
  var again = function () { startFall(F.mode, F.lv); };
  var best = F.mode === 'endless' && F.score >= save.fbest && F.score > 0 ? ' (new best)' : '';
  fOverlay('Stack is full', F.mode === 'level' ? 'The stack reached the top. Try the level again.' : 'Final score ' + F.score + best, [
    { label: F.mode === 'level' ? 'Try again' : 'Play again', primary: true, fn: again },
    { label: 'Menu', fn: leaveFall }
  ]);
}
function winF() {
  F.won = true; fzClear();
  save.fdone[F.lv] = 1; persist();
  var L = F.lv, btns = [];
  if (L < TOTAL) btns.push({ label: 'Next level', primary: true, fn: function () { startFall('level', L + 1); } });
  btns.push({ label: 'Replay', fn: function () { startFall('level', L); } });
  btns.push({ label: 'Levels', fn: function () { stopFall(); openLevels('fall'); } });
  fOverlay('Level ' + L + ' complete', L === TOTAL ? 'You finished every level.' : (L % 10 === 0 ? 'A new tier is open.' : 'Nicely done.'), btns);
}
function pauseF(on) {
  if (!F || F.over || F.won) return;
  F.paused = on;
  if (on) fzSave();
  if (on) fOverlay('Paused', 'Take your time.', [{ label: 'Resume', primary: true, fn: function () { pauseF(false); } }, { label: 'Menu', fn: leaveFall }]);
  else $('fover').classList.remove('show');
}
function stopFall() { if (F) { cancelAnimationFrame(F.raf); F = null; } }
function leaveFall() {
  var m = F ? F.mode : 'endless';
  fzSave();
  stopFall();
  m === 'level' ? openLevels('fall') : openBlocks();
}
function startFall(m, L) {
  stopFall();
  var lv = m === 'level' ? genFLevel(L) : null, n = FW * FH;
  F = {
    mode: m, lv: L || 0, board: lv ? lv.board : new Array(n).fill(0), pid: lv ? lv.pid : new Array(n).fill(0), gem: lv ? lv.gem : new Array(n).fill(false),
    pidNext: lv ? lv.pn : 1, cur: null, hold: null, holdUsed: false, bag: [], queue: [], score: 0, lines: 0, level: 1, got: 0, multi: 0,
    goal: lv ? lv.goal : null, tier: lv ? lv.tier : 0, baseMs: lv ? lv.base : 900, over: false, won: false, paused: false, clearing: false, clearRows: {},
    gAcc: 0, lockAcc: 0, resets: 0, lowest: 0, soft: false, interval: 900, last: 0, raf: 0
  };
  F.interval = calcInterval();
  $('fTitle').textContent = m === 'level' ? 'Level ' + L + '  ' + TIERS[F.tier][0] : 'Endless';
  $('fover').classList.remove('show');
  show('fall');
  buildFBoard();
  fillQueue();
  spawn();
  updateF(); renderF();
  F.raf = requestAnimationFrame(fLoop);
}

/* ---------- keep a falling-blocks game in progress ---------- */
function fzSave() {
  if (!F || F.over || F.won || F.clearing || !F.cur) return;
  save.fz = { mode: F.mode, lv: F.lv, board: F.board, pid: F.pid, gem: F.gem, pidNext: F.pidNext, cur: F.cur, hold: F.hold, holdUsed: F.holdUsed, bag: F.bag, queue: F.queue, score: F.score, lines: F.lines, level: F.level, got: F.got, multi: F.multi, goal: F.goal, tier: F.tier, baseMs: F.baseMs };
  save.last = 'fall';
  persist();
}
function fzClear() { save.fz = null; if (save.last === 'fall') save.last = ''; persist(); }
function fzOk() {
  var s = save.fz, n = FW * FH;
  return !!s && typeof s === 'object' && (s.mode === 'endless' || s.mode === 'level') && Array.isArray(s.board) && s.board.length === n && Array.isArray(s.pid) && s.pid.length === n && Array.isArray(s.gem) && s.gem.length === n &&
    !!s.cur && Array.isArray(s.cur.cells) && !!PIECES[s.cur.k] && Array.isArray(s.queue) && Array.isArray(s.bag) && (s.mode === 'endless' || (s.tier >= 0 && s.tier < TIERS.length));
}
function resumeFall() {
  if (!fzOk()) return false;
  stopFall();
  var s = save.fz;
  F = { mode: s.mode, lv: s.lv || 0, board: s.board, pid: s.pid, gem: s.gem, pidNext: s.pidNext || 1, cur: s.cur, hold: s.hold || null, holdUsed: !!s.holdUsed, bag: s.bag, queue: s.queue, score: s.score || 0, lines: s.lines || 0, level: s.level || 1, got: s.got || 0, multi: s.multi || 0,
    goal: s.goal || null, tier: s.tier || 0, baseMs: s.baseMs || 900, over: false, won: false, paused: true, clearing: false, clearRows: {}, gAcc: 0, lockAcc: 0, resets: 0, lowest: 0, soft: false, interval: 900, last: 0, raf: 0 };
  F.interval = calcInterval();
  $('fTitle').textContent = F.mode === 'level' ? 'Level ' + F.lv + '  ' + TIERS[F.tier][0] : 'Endless';
  $('fover').classList.remove('show');
  show('fall');
  buildFBoard();
  updateBoxes();
  updateF(); renderF();
  F.raf = requestAnimationFrame(fLoop);
  fOverlay('Welcome back', 'Your game is paused.', [{ label: 'Resume', primary: true, fn: function () { pauseF(false); } }, { label: 'Menu', fn: leaveFall }]);
  return true;
}

/* falling controls: buttons, keyboard and touch gestures on the board */
function repeater(btn, fn) {
  var t1, t2;
  function stop() { clearTimeout(t1); clearInterval(t2); }
  btn.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(); t1 = setTimeout(function () { t2 = setInterval(fn, 55); }, 170); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { btn.addEventListener(ev, stop); });
}
repeater($('bL'), function () { fMove(-1); });
repeater($('bR'), function () { fMove(1); });
$('bRot').addEventListener('pointerdown', function (e) { e.preventDefault(); fRotate(); });
$('bHold').addEventListener('pointerdown', function (e) { e.preventDefault(); fHold(); });
$('bDrop').addEventListener('pointerdown', function (e) { e.preventDefault(); fHardDrop(); });
$('bSoft').addEventListener('pointerdown', function (e) { e.preventDefault(); if (F) F.soft = true; });
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { $('bSoft').addEventListener(ev, function () { if (F) F.soft = false; }); });
$('fPause').addEventListener('click', function () { if (F) pauseF(!F.paused); });
$('fBack').addEventListener('click', leaveFall);
document.addEventListener('visibilitychange', function () { if (document.hidden && F && !F.paused) pauseF(true); });
document.addEventListener('keydown', function (e) {
  if (!F || $('fall').classList.contains('hidden')) return;
  var k = e.key, used = true;
  if (k === 'ArrowLeft') fMove(-1);
  else if (k === 'ArrowRight') fMove(1);
  else if (k === 'ArrowUp' || k === 'x') fRotate();
  else if (k === 'ArrowDown') F.soft = true;
  else if (k === ' ') fHardDrop();
  else if (k === 'c') fHold();
  else if (k === 'p') pauseF(!F.paused);
  else used = false;
  if (used) e.preventDefault();
});
document.addEventListener('keyup', function (e) { if (F && e.key === 'ArrowDown') F.soft = false; });
fboard.addEventListener('pointerdown', function (e) {
  if (!F || F.over || F.paused || F.won) return;
  e.preventDefault();
  try { fboard.setPointerCapture(e.pointerId); } catch (err) {}
  gesture = { x: e.clientX, y: e.clientY, ax: e.clientX, t: performance.now(), cw: fcells[0].getBoundingClientRect().width, moved: false, held: false };
});
fboard.addEventListener('pointermove', function (e) {
  if (!gesture || !F) return;
  var g = gesture;
  while (e.clientX - g.ax >= g.cw) { fMove(1); g.ax += g.cw; g.moved = true; }
  while (g.ax - e.clientX >= g.cw) { fMove(-1); g.ax -= g.cw; g.moved = true; }
  var dy = e.clientY - g.y;
  if (dy > g.cw * 2.2 && dy > Math.abs(e.clientX - g.x)) { F.soft = true; g.moved = true; }
  if (dy < -g.cw * 2.5 && !g.held) { g.held = true; g.moved = true; fHold(); }
});
function endGesture(e) {
  if (!gesture) return;
  var g = gesture, dt = Math.max(1, performance.now() - g.t), dy = e.clientY - g.y, dx = e.clientX - g.x;
  gesture = null;
  if (F) F.soft = false;
  if (!g.moved && dt < 300 && Math.abs(dx) < 10 && Math.abs(dy) < 10) fRotate();
  else if (dy > g.cw * 3 && dy / dt > 0.7 && Math.abs(dx) < dy) fHardDrop();
}
fboard.addEventListener('pointerup', endGesture);
fboard.addEventListener('pointercancel', function () { gesture = null; if (F) F.soft = false; });

