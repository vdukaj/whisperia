/* ---------- number crossword ---------- */
var OPSYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
var MD = {
  easy: { name: 'Easy', ops: ['+', '-'], max: 20, neq: [3, 4], bw: 7, bh: 7, blank: 0.62, minBlank: 4 },
  medium: { name: 'Medium', ops: ['+', '-', '*'], max: 40, neq: [5, 6], bw: 9, bh: 9, blank: 0.68, minBlank: 7 },
  hard: { name: 'Hard', ops: ['+', '-', '*', '/'], max: 90, neq: [7, 9], bw: 11, bh: 11, blank: 0.72, minBlank: 10 }
};
function ri(a, b, rnd) { return a + Math.floor(rnd() * (b - a + 1)); }
function pickOf(a, rnd) { return a[Math.floor(rnd() * a.length)]; }
function shuffled(a, rnd) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
function mEv(op, x, y) {
  if (op === '+') return x + y;
  if (op === '-') return x - y;
  if (op === '*') return x * y;
  return y !== 0 && x % y === 0 ? x / y : null;
}
function mMissing(op, which, x, y, z) {
  var r = null;
  if (which === 2) r = mEv(op, x, y);
  else if (which === 0) r = op === '+' ? z - y : op === '-' ? z + y : op === '*' ? (y && z % y === 0 ? z / y : null) : z * y;
  else r = op === '+' ? z - x : op === '-' ? x - z : op === '*' ? (x && z % x === 0 ? z / x : null) : (z && x % z === 0 ? x / z : null);
  return r !== null && r >= 1 ? r : null;
}
function makeEq(p, v, d, rnd) {
  var M = d.max, ops = shuffled(d.ops, rnd);
  for (var oi = 0; oi < ops.length; oi++) {
    var op = ops[oi], x = null, y = null, z = null, t;
    if (op === '+') {
      if (p === 0) { if (M - v < 1) continue; x = v; y = ri(1, M - v, rnd); }
      else if (p === 2) { if (M - v < 1) continue; y = v; x = ri(1, M - v, rnd); }
      else { if (v < 2) continue; z = v; x = ri(1, v - 1, rnd); y = v - x; }
      if (z === null) z = x + y;
    } else if (op === '-') {
      if (p === 0) { if (v < 2) continue; x = v; y = ri(1, v - 1, rnd); z = x - y; }
      else if (p === 2) { if (M - v < 1) continue; y = v; z = ri(1, M - v, rnd); x = y + z; }
      else { if (M - v < 1) continue; z = v; y = ri(1, M - v, rnd); x = z + y; }
    } else if (op === '*') {
      if (p === 0) { t = Math.min(12, Math.floor(M / v)); if (t < 2) continue; x = v; y = ri(2, t, rnd); z = x * y; }
      else if (p === 2) { t = Math.min(12, Math.floor(M / v)); if (t < 2) continue; y = v; x = ri(2, t, rnd); z = x * y; }
      else {
        var fs = [];
        for (var f = 2; f <= 12; f++) if (v % f === 0 && v / f >= 2 && v / f <= 12) fs.push(f);
        if (!fs.length) continue;
        x = pickOf(fs, rnd); y = v / x; z = v;
      }
    } else {
      if (p === 0) {
        var ds = [];
        for (var g = 2; g <= v / 2; g++) if (v % g === 0) ds.push(g);
        if (!ds.length) continue;
        x = v; y = pickOf(ds, rnd); z = x / y;
      } else if (p === 2) { t = Math.floor(M / v); if (v < 2 || t < 2) continue; y = v; z = ri(2, Math.min(t, 12), rnd); x = y * z; }
      else { t = Math.floor(M / v); if (t < 2) continue; z = v; y = ri(2, Math.min(t, 12), rnd); x = z * y; }
    }
    if (x < 1 || y < 1 || z < 1 || x > M || y > M || z > M) continue;
    if (mEv(op, x, y) !== z) continue;
    return { x: x, y: y, z: z, op: op };
  }
  return null;
}
function genLayout(d, rnd) {
  var cells = {}, eqs = [], K = function (r, c) { return r + ',' + c; };
  var target = ri(d.neq[0], d.neq[1], rnd), first = null;
  for (var a = 0; a < 40 && !first; a++) first = makeEq(0, ri(2, Math.max(2, Math.floor(d.max / 2)), rnd), d, rnd);
  if (!first) return null;
  function addEq(o, r0, c0, q) {
    var seq = [q.x, q.op, q.y, '=', q.z], keys = [], idx = eqs.length;
    for (var i = 0; i < 5; i++) {
      var r = o === 'V' ? r0 + i : r0, c = o === 'H' ? c0 + i : c0, k = K(r, c), cell = cells[k];
      if (!cell) { cell = cells[k] = { r: r, c: c, t: i % 2 === 0 ? 'n' : i === 3 ? 'e' : 'o', val: seq[i] }; }
      if (cell.t === 'n') { cell[o] = idx; if (i === 4) cell.z = true; }
      keys.push(k);
    }
    eqs.push({ o: o, keys: keys, op: q.op });
  }
  addEq('H', 0, 0, first);
  for (var tries = 0; tries < 700 && eqs.length < target; tries++) {
    var E = pickOf(eqs, rnd), ix = pickOf([0, 2, 4], rnd), cell = cells[E.keys[ix]];
    var o2 = E.o === 'H' ? 'V' : 'H';
    if (cell[o2] !== undefined) continue;
    var p = pickOf([0, 2, 4], rnd), q = makeEq(p, cell.val, d, rnd);
    if (!q) continue;
    var r0 = o2 === 'V' ? cell.r - p : cell.r, c0 = o2 === 'H' ? cell.c - p : cell.c;
    var seq = [q.x, q.op, q.y, '=', q.z], ok = true;
    var dr = o2 === 'V' ? 1 : 0, dc = o2 === 'H' ? 1 : 0;
    if (cells[K(r0 - dr, c0 - dc)] || cells[K(r0 + 5 * dr, c0 + 5 * dc)]) continue;
    for (var i = 0; i < 5 && ok; i++) {
      var r = r0 + dr * i, c = c0 + dc * i, ex = cells[K(r, c)];
      if (ex) {
        if (i % 2 !== 0 || ex.t !== 'n' || ex.val !== seq[i] || ex[o2] !== undefined) ok = false;
      } else if (cells[K(r - dc, c - dr)] || cells[K(r + dc, c + dr)]) ok = false;
    }
    if (!ok) continue;
    var minR = r0, maxR = r0 + dr * 4, minC = c0, maxC = c0 + dc * 4;
    for (var k in cells) { var cc = cells[k]; if (cc.r < minR) minR = cc.r; if (cc.r > maxR) maxR = cc.r; if (cc.c < minC) minC = cc.c; if (cc.c > maxC) maxC = cc.c; }
    if (maxR - minR + 1 > d.bh || maxC - minC + 1 > d.bw) continue;
    addEq(o2, r0, c0, q);
  }
  if (eqs.length < d.neq[0]) return null;
  var mr = 1e9, mc = 1e9, xr = -1e9, xc = -1e9, all = {};
  for (var k2 in cells) { var c2 = cells[k2]; mr = Math.min(mr, c2.r); mc = Math.min(mc, c2.c); xr = Math.max(xr, c2.r); xc = Math.max(xc, c2.c); }
  var out = {}, rk = {};
  for (var k3 in cells) { var c3 = cells[k3]; c3.r -= mr; c3.c -= mc; var nk = K(c3.r, c3.c); out[nk] = c3; rk[k3] = nk; }
  eqs.forEach(function (e) { e.keys = e.keys.map(function (k) { return rk[k]; }); });
  return { W: xc - mc + 1, H: xr - mr + 1, cells: out, eqs: eqs };
}
function countSols(lay, blanks, sol, limit) {
  var val = {}, counts = {}, nodes = 0, found = 0, bset = {}, M = 1e9;
  blanks.forEach(function (k) { counts[sol[k]] = (counts[sol[k]] || 0) + 1; bset[k] = 1; });
  var memb = {};
  lay.eqs.forEach(function (e, i) { [0, 2, 4].forEach(function (j) { (memb[e.keys[j]] = memb[e.keys[j]] || []).push(i); }); });
  var order = [], seen = {};
  lay.eqs.forEach(function (e) { [0, 2, 4].forEach(function (j) { var k = e.keys[j]; if (bset[k] && !seen[k]) { seen[k] = 1; order.push(k); } }); });
  function get(k) { return bset[k] ? val[k] : lay.cells[k].val; }
  function eqOk(e) {
    var ks = [e.keys[0], e.keys[2], e.keys[4]], v = ks.map(get), miss = -1, n = 0;
    v.forEach(function (x, i) { if (x === undefined) { miss = i; n++; } });
    if (n === 0) return mEv(e.op, v[0], v[1]) === v[2];
    if (n === 1) { var r = mMissing(e.op, miss, v[0], v[1], v[2]); return r !== null && counts[r] > 0; }
    return true;
  }
  function rec(i) {
    if (found >= limit || nodes > 300000) return;
    if (i === order.length) { found++; return; }
    nodes++;
    var k = order[i];
    for (var vs in counts) {
      var v = +vs;
      if (!(counts[v] > 0)) continue;
      val[k] = v; counts[v]--;
      if (memb[k].every(function (ei) { return eqOk(lay.eqs[ei]); })) rec(i + 1);
      counts[v]++; delete val[k];
      if (found >= limit || nodes > 300000) return;
    }
  }
  rec(0);
  return nodes > 300000 ? 2 : found;
}
function genMath(dk, rnd) {
  var d = MD[dk];
  for (var attempt = 0; attempt < 60; attempt++) {
    var lay = genLayout(d, rnd);
    if (!lay) continue;
    var keys = Object.keys(lay.cells).filter(function (k) { return lay.cells[k].t === 'n'; });
    var sol = {};
    keys.forEach(function (k) { sol[k] = lay.cells[k].val; });
    var blanks = [], goal = Math.round(keys.length * d.blank);
    shuffled(keys, rnd).sort(function (a, b) { return (lay.cells[a].z ? 1 : 0) - (lay.cells[b].z ? 1 : 0); }).forEach(function (k) {
      if (blanks.length >= goal) return;
      blanks.push(k);
      if (countSols(lay, blanks, sol, 2) !== 1) blanks.pop();
    });
    if (blanks.length < d.minBlank) continue;
    return { dk: dk, W: lay.W, H: lay.H, cells: lay.cells, eqs: lay.eqs, blanks: blanks, sol: sol };
  }
  return null;
}

var M = null, mBoardEl = $('mboard'), mTrayEl = $('mtray'), mOv = $('mover'), mMsg = $('mmsg');
function mSay(t) { mMsg.textContent = t || ' '; }
function mVal(k) { var c = M.cells[k]; if (M.blankSet[k]) return M.placed[k] === undefined ? undefined : M.tiles[M.placed[k]].v; return c.val; }
function mSnap() { M.hist.push(JSON.stringify(M.placed)); if (M.hist.length > 60) M.hist.shift(); }
function startMath(dk, rnd) {
  if (!rnd) dailyRun = null;
  rnd = rnd || Math.random;
  curCat = 'numbers';
  var g = null;
  for (var i = 0; i < 6 && !g; i++) g = genMath(dk, rnd);
  if (!g) { g = genMath('easy', rnd); dk = 'easy'; }
  g.blankSet = {}; g.blanks.forEach(function (k) { g.blankSet[k] = 1; });
  var vals = g.blanks.map(function (k) { return g.sol[k]; }).sort(function (a, b) { return a - b; });
  g.tiles = vals.map(function (v, i) { return { id: i, v: v }; });
  g.placed = {}; g.hist = []; g.selCell = null; g.selTile = null; g.flash = {}; g.solved = false;
  M = g;
  mOv.classList.remove('show'); mOv.innerHTML = '';
  $('mTitle').textContent = 'Crossword  ·  ' + MD[dk].name;
  mSay('Tap a number, then tap an empty square.');
  levelKind = 'math';
  show('math');
  buildMath();
  syncDailyUI();
}
function buildMath() {
  var availW = Math.min(window.innerWidth - 32, 440) - 20;
  var cs = Math.floor((availW - 3 * (M.W - 1)) / M.W), availH = document.documentElement.getAttribute('data-sz') === 'normal' ? window.innerHeight - 400 : 4000;
  cs = Math.min(cs, Math.floor((availH - 3 * (M.H - 1) - 20) / M.H), 58);
  cs = Math.max(cs, 24);
  mBoardEl.style.setProperty('--mcs', cs + 'px');
  mBoardEl.style.gridTemplateColumns = 'repeat(' + M.W + ',' + cs + 'px)';
  mBoardEl.style.gridTemplateRows = 'repeat(' + M.H + ',' + cs + 'px)';
  mBoardEl.style.width = (cs * M.W + 3 * (M.W - 1) + 20) + 'px';
  mBoardEl.innerHTML = '';
  M.els = {};
  for (var r = 0; r < M.H; r++) for (var c = 0; c < M.W; c++) {
    var k = r + ',' + c, cell = M.cells[k], el = document.createElement('div');
    el.className = 'mt';
    if (cell) {
      M.els[k] = el;
      if (M.blankSet[k]) { el.addEventListener('click', (function (kk) { return function () { mTapCell(kk); }; })(k)); }
    } else el.style.visibility = 'hidden';
    mBoardEl.appendChild(el);
  }
  M.tcs = Math.max(44, Math.min(56, cs + 6));
  renderMath();
}
function mWrong(k) { return M.placed[k] !== undefined && M.tiles[M.placed[k]].v !== M.sol[k]; }
function renderMath() {
  pzSave('math');
  for (var k in M.els) {
    var el = M.els[k], cell = M.cells[k], cls = 'mt ';
    el.removeAttribute('role'); el.removeAttribute('aria-label');
    if (cell.t === 'o') { cls += 'o op' + ({ '+': 'a', '-': 's', '*': 'm', '/': 'd' })[cell.val]; el.textContent = OPSYM[cell.val]; }
    else if (cell.t === 'e') { cls += 'o eq'; el.textContent = '='; }
    else if (!M.blankSet[k]) { cls += 'n'; el.textContent = cell.val; }
    else {
      el.setAttribute('role', 'button');
      if (M.placed[k] !== undefined) {
        var v = M.tiles[M.placed[k]].v;
        cls += 'f'; el.textContent = v;
        if (mWrong(k) && (save.mwarn || M.flash[k])) cls += ' bad';
        el.setAttribute('aria-label', 'Square holds ' + v + '. Tap to remove.');
      } else {
        cls += 'b'; el.textContent = '';
        el.setAttribute('aria-label', 'Empty square. Tap to select.');
      }
      if (M.selCell === k) cls += ' sel';
    }
    if (String(el.textContent).length > 1 && (cell.t === 'n' || M.blankSet[k])) cls += ' two';
    if (M.solved) { cls += ' glow'; el.style.setProperty('--d', (cell.r + cell.c) * 70 + 'ms'); }
    el.className = cls;
  }
  mTrayEl.innerHTML = '';
  var usedIds = {};
  for (var kk in M.placed) usedIds[M.placed[kk]] = 1;
  M.tiles.forEach(function (t) {
    var s = document.createElement('div'); s.className = 'ts';
    s.style.width = s.style.height = M.tcs + 'px';
    if (!usedIds[t.id]) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tt mt f' + (M.selTile === t.id ? ' sel' : '') + (String(t.v).length > 1 ? ' two' : '');
      b.style.setProperty('--mcs', M.tcs + 'px'); b.textContent = t.v;
      b.setAttribute('aria-label', 'Number ' + t.v);
      b.addEventListener('click', function () { mTapTile(t.id); });
      s.appendChild(b);
    }
    mTrayEl.appendChild(s);
  });
  $('mUndo').disabled = !M.hist.length;
}
function mPlace(k, id) {
  mSnap();
  M.placed[k] = id; M.selCell = null; M.selTile = null; M.flash = {};
  var bad = mWrong(k);
  mSay(save.mwarn && bad ? 'That one looks off. Tap it to take it back.' : '');
  renderMath(); mCheckWin();
}
function mTapTile(id) {
  if (M.solved) return;
  if (M.selCell !== null) { mPlace(M.selCell, id); return; }
  M.selTile = M.selTile === id ? null : id;
  mSay(M.selTile === null ? '' : 'Now tap an empty square.');
  renderMath();
}
function mTapCell(k) {
  if (M.solved) return;
  if (M.selTile !== null) { mPlace(k, M.selTile); return; }
  if (M.placed[k] !== undefined) { mSnap(); delete M.placed[k]; M.flash = {}; M.selCell = null; mSay('Number returned to the tray.'); renderMath(); return; }
  M.selCell = M.selCell === k ? null : k;
  mSay(M.selCell === null ? '' : 'Now tap a number below.');
  renderMath();
}
function mCheckWin() {
  if (M.solved) return;
  if (!M.blanks.every(function (k) { return M.placed[k] !== undefined; })) return;
  var ok = M.eqs.every(function (e) {
    var x = mVal(e.keys[0]), y = mVal(e.keys[2]), z = mVal(e.keys[4]);
    return mEv(e.op, x, y) === z;
  });
  if (!ok) { mSay(save.mwarn ? 'Every square is filled, but something is off.' : 'Every square is filled. Try Check my work.'); return; }
  M.solved = true; pzSave('math');
  save.msolved[M.dk] = (save.msolved[M.dk] || 0) + 1; persist();
  renderMath(); mSay('');
  var wrap = $('mwrap');
  for (var i = 0; i < 22; i++) {
    var p = document.createElement('i'); p.className = 'burst';
    p.style.left = (Math.random() * 100) + '%'; p.style.animationDelay = (Math.random() * 0.9) + 's';
    p.style.animationDuration = (2.2 + Math.random() * 1.6) + 's';
    p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
    wrap.appendChild(p);
    setTimeout((function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; })(p), 4200);
  }
  var dk = M.dk;
  setTimeout(function () {
    if (!M || !M.solved || M.dk !== dk) return;
    mOv.innerHTML = '<h2>Beautifully done</h2><p></p><div class="row"></div>';
    mOv.querySelector('p').textContent = MD[dk].name + ' puzzles solved: ' + save.msolved[dk];
    var row = mOv.querySelector('.row');
    var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'chip primary'; nx.textContent = 'Another puzzle';
    nx.addEventListener('click', function () { startMath(dk); });
    var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'chip'; bk.textContent = 'Back';
    bk.addEventListener('click', backCat);
    row.appendChild(nx); row.appendChild(bk);
    mOv.classList.add('show');
  }, 1700);
}
function mCheck() {
  if (M.solved) return;
  var ks = Object.keys(M.placed);
  if (!ks.length) { mSay('Place a number first, then check.'); return; }
  var bad = ks.filter(mWrong);
  M.flash = {}; bad.forEach(function (k) { M.flash[k] = 1; });
  mSay(bad.length ? (bad.length === 1 ? 'One number looks off. It is marked in red.' : bad.length + ' numbers look off. They are marked in red.') : 'Everything you have placed is right so far.');
  renderMath();
  var cur = M;
  setTimeout(function () { if (M === cur) { M.flash = {}; renderMath(); } }, 4000);
}
function mHint() {
  if (M.solved) return;
  var k = null;
  if (M.selCell !== null) k = M.selCell;
  if (k === null) k = M.blanks.filter(mWrong)[0] || null;
  if (k === null) k = M.blanks.filter(function (x) { return M.placed[x] === undefined; })[0] || null;
  if (k === null) return;
  mSnap();
  if (M.placed[k] !== undefined && !mWrong(k)) { mSay('That square is already right.'); M.hist.pop(); return; }
  delete M.placed[k];
  var need = M.sol[k], used = {};
  for (var x in M.placed) used[M.placed[x]] = x;
  var t = M.tiles.filter(function (t) { return t.v === need && used[t.id] === undefined; })[0];
  if (!t) { t = M.tiles.filter(function (t) { return t.v === need; })[0]; if (t) delete M.placed[used[t.id]]; }
  if (!t) { M.hist.pop(); return; }
  M.placed[k] = t.id; M.selCell = null; M.selTile = null; M.flash = {};
  mSay('A hint: that square is filled in for you.');
  renderMath(); mCheckWin();
}
function mUndo() {
  if (!M || M.solved || !M.hist.length) return;
  M.placed = JSON.parse(M.hist.pop()); M.selCell = null; M.selTile = null; M.flash = {};
  mSay(''); renderMath();
}
function syncWarn() {
  var on = !!save.mwarn;
  $('optWarn').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('mWarnBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('sWarnBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('sWarnSub').textContent = on ? 'On. Wrong squares turn red right away.' : 'Off. Use Check my work when you want to know.';
  $('mWarnSub').textContent = on ? 'On. Wrong numbers turn red right away.' : 'Off. Use Check my work when you want to know.';
}
function toggleWarn() { save.mwarn = !save.mwarn; persist(); syncWarn(); if (M && !$('math').classList.contains('hidden')) renderMath(); if (SU && !$('sudoku').classList.contains('hidden')) renderSudoku(); }
$('mWarnBtn').addEventListener('click', toggleWarn);
$('optWarn').addEventListener('click', toggleWarn);
$('mUndo').addEventListener('click', mUndo);
$('mCheck').addEventListener('click', mCheck);
$('mHint').addEventListener('click', mHint);
$('mNew').addEventListener('click', function () { if (M) startMath(M.dk); });
$('mBack').addEventListener('click', backCat);
window.addEventListener('resize', function () { if (M && !$('math').classList.contains('hidden')) buildMath(); });

