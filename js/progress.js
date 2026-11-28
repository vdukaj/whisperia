/* ---------- keep puzzles in progress ---------- */
function pzSnap(kind) {
  if (kind === 'math' && M && !M.solved && M.placed) return { dk: M.dk, W: M.W, H: M.H, cells: M.cells, eqs: M.eqs, blanks: M.blanks, sol: M.sol, tiles: M.tiles, placed: M.placed, hist: M.hist };
  if (kind === 'word' && W && !W.solved && W.words) return { dk: W.dk, theme: W.theme, n: W.n, g: W.g, words: W.words, cellCol: W.cellCol };
  if (kind === 'sudoku' && SU && !SU.solved && SU.cur) return { dk: SU.dk, n: SU.n, sol: SU.sol, given: SU.given, cur: SU.cur, hist: SU.hist };
  return null;
}
function dailySolved(kind) { return kind === 'math' ? !!(M && M.solved) : kind === 'word' ? !!(W && W.solved) : !!(SU && SU.solved); }
function pzSave(kind) {
  var s = pzSnap(kind);
  if (dailyRun && dailyRun.kind === kind) {
    if (s) save.dz = { date: dailyRun.date, kind: kind, snap: s };
    else if (dailySolved(kind)) { save.dz = null; save.daily = { date: dailyRun.date, done: true }; }
    persist(); return;
  }
  if (s) { save.pz[kind] = s; save.last = kind; } else { delete save.pz[kind]; if (save.last === kind) save.last = ''; }
  persist();
}
function pzOk(kind, snap) {
  var s = snap || save.pz[kind];
  if (!s || typeof s !== 'object') return false;
  if (kind === 'math') return !!MD[s.dk] && s.cells && s.eqs && Array.isArray(s.blanks) && s.sol && Array.isArray(s.tiles) && s.placed && Array.isArray(s.hist) && s.W > 0 && s.H > 0;
  if (kind === 'word') return !!WD[s.dk] && (Array.isArray(s.g) || typeof s.g === 'string') && s.n > 0 && s.g.length === s.n * s.n && Array.isArray(s.words) && !!s.cellCol;
  if (kind === 'sudoku') return !!SD[s.dk] && s.n === SD[s.dk].n && Array.isArray(s.cur) && s.cur.length === s.n * s.n && Array.isArray(s.sol) && s.sol.length === s.cur.length && Array.isArray(s.given) && Array.isArray(s.hist);
  return false;
}
function resumeMath(snap) {
  if (!snap) dailyRun = null;
  var s = snap || save.pz.math, g = {};
  for (var k in s) g[k] = s[k];
  curCat = 'numbers';
  g.blankSet = {}; g.blanks.forEach(function (b) { g.blankSet[b] = 1; });
  g.selCell = null; g.selTile = null; g.flash = {}; g.solved = false;
  M = g;
  mOv.classList.remove('show'); mOv.innerHTML = '';
  $('mTitle').textContent = 'Crossword  \u00b7  ' + MD[g.dk].name;
  mSay('Welcome back. Tap a number, then tap an empty square.');
  levelKind = 'math'; show('math'); buildMath(); syncDailyUI();
}
function resumeWord(snap) {
  if (!snap) dailyRun = null;
  var s = snap || save.pz.word, g = {};
  for (var k in s) g[k] = s[k];
  curCat = 'words';
  g.sel = []; g.anchor = null; g.hint = null; g.solved = false; g.drag = null;
  W = g;
  wOv.classList.remove('show'); wOv.innerHTML = '';
  $('wTitle').textContent = 'Words  \u00b7  ' + WD[g.dk].name;
  $('wTheme').textContent = 'Theme: ' + g.theme;
  wSay('Welcome back. Drag across a word, or tap its first and last letters.');
  levelKind = 'word'; show('word'); buildWord(); syncDailyUI();
}
function resumeSudoku(snap) {
  if (!snap) dailyRun = null;
  var s = snap || save.pz.sudoku, g = {};
  for (var k in s) g[k] = s[k];
  curCat = 'numbers';
  g.d = SD[g.dk]; g.sel = null; g.flash = {}; g.solved = false;
  SU = g;
  sOv.classList.remove('show'); sOv.innerHTML = '';
  $('sTitle').textContent = 'Sudoku  \u00b7  ' + SD[g.dk].name;
  $('sModeRow').style.display = SU.n <= 6 ? 'flex' : 'none';
  sSay('Welcome back. Tap a square, then tap what belongs there.');
  levelKind = 'sudoku'; show('sudoku'); buildSudoku(); syncDailyUI();
}
function countTrue(a, f) { var n = 0; for (var i = 0; i < a.length; i++) if (f(a[i], i)) n++; return n; }
/* what the Continue card on the home screen should offer: the game played last, else any other game in progress */
function continueInfo() {
  var order = [save.last, 'blocks', 'fall', 'math', 'sudoku', 'word'], seen = {}, i, kind;
  for (i = 0; i < order.length; i++) {
    kind = order[i];
    if (!kind || seen[kind]) continue;
    seen[kind] = 1;
    if (kind === 'blocks') {
      var r = save.run && runOk(save.run) ? save.run : null;
      if (r) return { kind: kind, t: 'Blocks', sub: r.mode === 'level' ? r.title : 'Endless  \u00b7  ' + r.score + ' points', pct: r.mode === 'level' && r.goal > 0 ? Math.min(100, Math.round(100 * (r.got || 0) / r.goal)) : -1 };
    } else if (kind === 'fall') {
      if (fzOk()) {
        var f = save.fz, g = f.goal, cur = g ? (g.type === 'lines' ? f.lines : g.type === 'gems' ? f.got : f.multi) : 0;
        return { kind: kind, t: 'Falling Blocks', sub: f.mode === 'level' ? 'Level ' + f.lv : 'Endless  \u00b7  ' + f.score + ' points', pct: f.mode === 'level' && g && g.target > 0 ? Math.min(100, Math.round(100 * cur / g.target)) : -1 };
      }
    } else if (pzOk(kind)) {
      var s = save.pz[kind];
      if (kind === 'math') return { kind: kind, t: 'Crossword', sub: MD[s.dk].name, pct: Math.round(100 * Object.keys(s.placed).length / Math.max(1, s.blanks.length)) };
      if (kind === 'sudoku') { var tot = countTrue(s.given, function (g) { return !g; }); return { kind: kind, t: 'Sudoku', sub: SD[s.dk].name, pct: Math.round(100 * countTrue(s.cur, function (v, j) { return !s.given[j] && v !== 0; }) / Math.max(1, tot)) }; }
      if (kind === 'word') return { kind: kind, t: 'Word search', sub: WD[s.dk].name, pct: Math.round(100 * countTrue(s.words, function (w) { return w.found; }) / Math.max(1, s.words.length)) };
    }
  }
  return null;
}
function resumeLast() {
  var c = continueInfo();
  if (!c) return false;
  if (c.kind === 'blocks') return resumeGame();
  if (c.kind === 'fall') return resumeFall();
  if (c.kind === 'math') resumeMath(); else if (c.kind === 'word') resumeWord(); else resumeSudoku();
  return true;
}

