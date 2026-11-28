/* ---------- sudoku ---------- */
var SD = {
  easy: { name: 'Easy', n: 4, br: 2, bc: 2, clues: 9 },
  medium: { name: 'Medium', n: 6, br: 2, bc: 3, clues: 20 },
  hard: { name: 'Hard', n: 9, br: 3, bc: 3, clues: 38 }
};
var SDPIC = [
  '<g fill="#e9719b"><circle cx="12" cy="6" r="4.2"/><circle cx="18" cy="10.5" r="4.2"/><circle cx="15.8" cy="17.6" r="4.2"/><circle cx="8.2" cy="17.6" r="4.2"/><circle cx="6" cy="10.5" r="4.2"/></g><circle cx="12" cy="12" r="2.8" fill="#f7d36a"/>',
  '<path d="M4 20C4 9 11 4 20 4c0 9-5 16-16 16z" fill="#4f9a5f"/><path d="M5 19L15 9" stroke="#e6f3dd" stroke-width="1.6" fill="none"/>',
  '<path d="M16 3a9 9 0 1 0 5 13A8 8 0 0 1 16 3z" fill="#e9b93f"/>',
  '<path d="M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12z" fill="#4f9bd0"/>',
  '<path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z" fill="#f08a4b"/>',
  '<path d="M12 2l8 10-8 10-8-10z" fill="#8e7be0"/>'
];
function sdSolve(d, g, rnd, limit) {
  var n = d.n, full = (1 << n) - 1, rows = [], cols = [], boxes = [], i, count = 0, sol = null, nb = n / d.bc;
  for (i = 0; i < n; i++) { rows.push(0); cols.push(0); boxes.push(0); }
  var bx = function (r, c) { return Math.floor(r / d.br) * nb + Math.floor(c / d.bc); };
  for (i = 0; i < n * n; i++) if (g[i]) { var b0 = 1 << (g[i] - 1), r0 = Math.floor(i / n), c0 = i % n; rows[r0] |= b0; cols[c0] |= b0; boxes[bx(r0, c0)] |= b0; }
  function rec() {
    var best = -1, bm = 0, bn = 99;
    for (var k = 0; k < n * n; k++) {
      if (g[k]) continue;
      var r = Math.floor(k / n), c = k % n, m = full & ~(rows[r] | cols[c] | boxes[bx(r, c)]), cnt = 0, mm = m;
      while (mm) { cnt += mm & 1; mm >>= 1; }
      if (cnt < bn) { bn = cnt; best = k; bm = m; if (cnt === 0) return; }
    }
    if (best < 0) { count++; if (!sol) sol = g.slice(); return; }
    var vals = [];
    for (var v = 1; v <= n; v++) if (bm & (1 << (v - 1))) vals.push(v);
    if (rnd) vals = shuffled(vals, rnd);
    var rr = Math.floor(best / n), cc = best % n, bb = bx(rr, cc);
    for (var q = 0; q < vals.length; q++) {
      var bit = 1 << (vals[q] - 1);
      g[best] = vals[q]; rows[rr] |= bit; cols[cc] |= bit; boxes[bb] |= bit;
      rec();
      g[best] = 0; rows[rr] &= ~bit; cols[cc] &= ~bit; boxes[bb] &= ~bit;
      if (count >= limit) return;
    }
  }
  rec();
  return { count: count, sol: sol };
}
function genSudoku(dk, rnd) {
  var d = SD[dk], n = d.n, empty = [], i;
  for (i = 0; i < n * n; i++) empty.push(0);
  var sol = sdSolve(d, empty, rnd, 1).sol, puz = sol.slice(), left = n * n;
  var order = shuffled(empty.map(function (x, k) { return k; }), rnd);
  for (var oi = 0; oi < order.length && left > d.clues; oi++) {
    var k = order[oi], keep = puz[k];
    puz[k] = 0;
    if (sdSolve(d, puz.slice(), null, 2).count !== 1) puz[k] = keep; else left--;
  }
  return { dk: dk, d: d, n: n, sol: sol, given: puz.map(function (v) { return v !== 0; }), cur: puz.slice() };
}

var SU = null, sBoardEl = $('sboard'), sPalEl = $('spal'), sOv = $('sover'), sMsg = $('smsg');
function sSay(t) { sMsg.textContent = t || ' '; }
function sPic() { return save.spic !== false && SU.n <= 6; }
function sSym(v) { return sPic() ? '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:68%;height:68%">' + SDPIC[v - 1] + '</svg>' : String(v); }
function startSudoku(dk, rnd) {
  if (!rnd) dailyRun = null;
  curCat = 'numbers';
  SU = genSudoku(dk, rnd || Math.random);
  SU.sel = null; SU.hist = []; SU.flash = {}; SU.solved = false;
  sOv.classList.remove('show'); sOv.innerHTML = '';
  $('sTitle').textContent = 'Sudoku  ·  ' + SD[dk].name;
  $('sModeRow').style.display = SU.n <= 6 ? 'flex' : 'none';
  sSay(SU.n === 4 ? 'Each row, column and box needs every picture once.' : 'Tap a square, then tap what belongs there.');
  levelKind = 'sudoku';
  show('sudoku');
  buildSudoku();
  syncDailyUI();
}
function buildSudoku() {
  var n = SU.n, d = SU.d, nbx = n / d.bc, nby = n / d.br;
  var avail = Math.min(window.innerWidth - 32, 440) - 20, extra = (n - 1) * 2 + (nbx - 1 + nby - 1) * 4;
  var cs = Math.max(24, Math.min(n <= 4 ? 78 : n <= 6 ? 64 : 58, Math.floor((avail - extra) / n)));
  sBoardEl.style.setProperty('--mcs', cs + 'px');
  var cols = [], rows = [], i;
  for (i = 0; i < n; i++) { if (i > 0 && i % d.bc === 0) cols.push('6px'); cols.push(cs + 'px'); }
  for (i = 0; i < n; i++) { if (i > 0 && i % d.br === 0) rows.push('6px'); rows.push(cs + 'px'); }
  sBoardEl.style.gridTemplateColumns = cols.join(' '); sBoardEl.style.gridTemplateRows = rows.join(' ');
  sBoardEl.innerHTML = ''; SU.els = [];
  for (i = 0; i < n * n; i++) {
    var r = Math.floor(i / n), c = i % n, el = document.createElement('div');
    el.style.gridColumn = (c + Math.floor(c / d.bc) + 1); el.style.gridRow = (r + Math.floor(r / d.br) + 1);
    el.addEventListener('click', (function (k) { return function () { sTapCell(k); }; })(i));
    sBoardEl.appendChild(el); SU.els.push(el);
  }
  SU.pcs = Math.max(40, Math.min(n <= 4 ? 62 : 54, Math.floor((Math.min(window.innerWidth - 32, 440) - 20 - (n) * 6) / (n + 1))));
  renderSudoku();
}
function sWrong(k) { return !SU.given[k] && SU.cur[k] !== 0 && SU.cur[k] !== SU.sol[k]; }
function renderSudoku() {
  pzSave('sudoku');
  var n = SU.n, selV = SU.sel !== null ? SU.cur[SU.sel] : 0;
  for (var k = 0; k < n * n; k++) {
    var el = SU.els[k], v = SU.cur[k], cls = 'sc';
    if (SU.given[k]) cls += ' g'; else if (v) { cls += ' f'; if (sWrong(k) && (save.mwarn || SU.flash[k])) cls += ' bad'; } else cls += ' b';
    if (SU.sel === k) cls += ' sel'; else if (selV && v === selV) cls += ' same';
    if (SU.solved) { cls += ' glow'; el.style.setProperty('--d', (Math.floor(k / n) + (k % n)) * 70 + 'ms'); }
    el.className = cls;
    el.innerHTML = v ? sSym(v) : '';
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', SU.given[k] ? 'Fixed square' : v ? 'Square holds ' + v : 'Empty square');
  }
  sPalEl.innerHTML = '';
  for (var v2 = 1; v2 <= n; v2++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sc f sp'; b.style.setProperty('--mcs', SU.pcs + 'px');
    b.style.width = b.style.height = SU.pcs + 'px'; b.innerHTML = sSym(v2);
    b.setAttribute('aria-label', 'Place ' + v2);
    b.addEventListener('click', (function (vv) { return function () { sPlace(vv); }; })(v2));
    sPalEl.appendChild(b);
  }
  var er = document.createElement('button');
  er.type = 'button'; er.className = 'sc sp er'; er.style.setProperty('--mcs', SU.pcs + 'px');
  er.style.width = er.style.height = SU.pcs + 'px'; er.textContent = '✕'; er.setAttribute('aria-label', 'Erase');
  er.addEventListener('click', function () { sPlace(0); });
  sPalEl.appendChild(er);
  $('sUndo').disabled = !SU.hist.length;
  $('sPicBtn').setAttribute('aria-pressed', sPic() ? 'true' : 'false');
  $('sNumBtn').setAttribute('aria-pressed', sPic() ? 'false' : 'true');
}
function sTapCell(k) {
  if (SU.solved) return;
  SU.sel = SU.sel === k ? null : k;
  sSay(SU.sel === null ? '' : SU.given[k] ? 'That one is already given.' : 'Now tap what belongs there.');
  renderSudoku();
}
function sPlace(v) {
  if (SU.solved) return;
  if (SU.sel === null) { sSay('Tap a square first.'); return; }
  if (SU.given[SU.sel]) { sSay('That one is already given.'); return; }
  if (SU.cur[SU.sel] === v) return;
  SU.hist.push(SU.cur.slice()); if (SU.hist.length > 80) SU.hist.shift();
  SU.cur[SU.sel] = v; SU.flash = {};
  sSay(save.mwarn && v && sWrong(SU.sel) ? 'That one looks off.' : '');
  renderSudoku(); sCheckWin();
}
function sCheckWin() {
  if (SU.solved || !SU.cur.every(function (v, k) { return v === SU.sol[k]; })) return;
  SU.solved = true; SU.sel = null; pzSave('sudoku');
  save.ssolved[SU.dk] = (save.ssolved[SU.dk] || 0) + 1; persist();
  renderSudoku(); sSay('');
  var wrap = $('swrap');
  for (var i = 0; i < 22; i++) {
    var p = document.createElement('i'); p.className = 'burst';
    p.style.left = (Math.random() * 100) + '%'; p.style.animationDelay = (Math.random() * 0.9) + 's';
    p.style.animationDuration = (2.2 + Math.random() * 1.6) + 's';
    p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
    wrap.appendChild(p);
    setTimeout((function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; })(p), 4200);
  }
  var dk = SU.dk, cur = SU;
  setTimeout(function () {
    if (SU !== cur) return;
    sOv.innerHTML = '<h2>Beautifully done</h2><p></p><div class="row"></div>';
    sOv.querySelector('p').textContent = SD[dk].name + ' sudoku solved: ' + save.ssolved[dk];
    var row = sOv.querySelector('.row');
    var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'chip primary'; nx.textContent = 'Another puzzle';
    nx.addEventListener('click', function () { startSudoku(dk); });
    var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'chip'; bk.textContent = 'Back';
    bk.addEventListener('click', backCat);
    row.appendChild(nx); row.appendChild(bk);
    sOv.classList.add('show');
  }, 1700);
}
function sCheck() {
  if (SU.solved) return;
  var bad = [];
  for (var k = 0; k < SU.n * SU.n; k++) if (sWrong(k)) bad.push(k);
  var any = SU.cur.some(function (v, k) { return v && !SU.given[k]; });
  if (!any) { sSay('Place something first, then check.'); return; }
  SU.flash = {}; bad.forEach(function (k) { SU.flash[k] = 1; });
  sSay(bad.length ? (bad.length === 1 ? 'One square looks off. It is marked in red.' : bad.length + ' squares look off. They are marked in red.') : 'Everything you have placed is right so far.');
  renderSudoku();
  var cur = SU;
  setTimeout(function () { if (SU === cur) { SU.flash = {}; renderSudoku(); } }, 4000);
}
function sHint() {
  if (SU.solved) return;
  var k = SU.sel;
  if (k === null || SU.given[k] || SU.cur[k] === SU.sol[k]) {
    k = null;
    for (var i = 0; i < SU.n * SU.n && k === null; i++) if (sWrong(i)) k = i;
    for (var j = 0; j < SU.n * SU.n && k === null; j++) if (!SU.given[j] && SU.cur[j] === 0) k = j;
  }
  if (k === null) return;
  if (SU.cur[k] === SU.sol[k]) { sSay('That square is already right.'); return; }
  SU.hist.push(SU.cur.slice());
  SU.cur[k] = SU.sol[k]; SU.sel = k; SU.flash = {};
  sSay('A hint: that square is filled in for you.');
  renderSudoku(); sCheckWin();
}
function sUndo() {
  if (!SU || SU.solved || !SU.hist.length) return;
  SU.cur = SU.hist.pop(); SU.flash = {}; sSay(''); renderSudoku();
}
function setPic(on) { save.spic = on; persist(); if (SU && !$('sudoku').classList.contains('hidden')) renderSudoku(); }
$('sPicBtn').addEventListener('click', function () { setPic(true); });
$('sNumBtn').addEventListener('click', function () { setPic(false); });
$('sWarnBtn').addEventListener('click', toggleWarn);
$('sUndo').addEventListener('click', sUndo);
$('sCheck').addEventListener('click', sCheck);
$('sHint').addEventListener('click', sHint);
$('sNew').addEventListener('click', function () { if (SU) startSudoku(SU.dk); });
$('sBack').addEventListener('click', backCat);
window.addEventListener('resize', function () { if (SU && !$('sudoku').classList.contains('hidden')) buildSudoku(); });

