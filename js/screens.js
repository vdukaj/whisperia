/* ---------- screens ---------- */
function show(id) {
  ['home', 'cat', 'blocks', 'levels', 'game', 'fall', 'math', 'word', 'sudoku'].forEach(function (v) { $(v).classList.toggle('hidden', v !== id); });
  document.body.setAttribute('data-view', id);
}
var curCat = 'numbers';
var CATS = {
  numbers: { title: 'Numbers', tag: 'Crosswords and sudoku, at your own pace.', secs: [
    { h: 'Number Crossword', key: 'msolved', go: function (d) { startMath(d); }, sub: function (d, n) { return n + ' solved'; } },
    { h: 'Sudoku', key: 'ssolved', go: function (d) { startSudoku(d); }, sub: function (d, n) { return SD[d].n + ' by ' + SD[d].n + ' \u00b7 ' + n; } }
  ] },
  words: { title: 'Words', tag: 'Find them all, no hurry.', secs: [
    { h: 'Word Search', key: 'wsolved', go: function (d) { startWord(d); }, sub: function (d, n) { return n + ' solved'; } }
  ] }
};
function refreshHome() {
  refreshDaily();
  var c = $('hCont'), info = continueInfo();
  c.classList.toggle('hidden', !info);
  if (info) {
    c.querySelector('b').textContent = info.t;
    $('hContSub').textContent = info.sub;
    var bar = $('hContBar');
    bar.classList.toggle('hidden', info.pct < 0);
    if (info.pct >= 0) bar.firstChild.style.width = info.pct + '%';
  }
}
function openHome() { refreshHome(); show('home'); }
function openCat(key) {
  if (key) curCat = key;
  var c = CATS[curCat], st = $('catStack');
  $('catTitle').textContent = c.title; $('catTag').textContent = c.tag;
  st.innerHTML = '';
  c.secs.forEach(function (sec) {
    var box = document.createElement('div'); box.className = 'sect';
    box.innerHTML = '<h3></h3><div class="pair3"></div>';
    box.querySelector('h3').textContent = sec.h;
    var row = box.querySelector('.pair3');
    ['easy', 'medium', 'hard'].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'plaque';
      b.innerHTML = '<b></b><small></small>';
      b.querySelector('b').textContent = d.charAt(0).toUpperCase() + d.slice(1);
      b.querySelector('small').textContent = sec.sub(d, (save[sec.key] || {})[d] || 0);
      b.addEventListener('click', function () { sec.go(d); });
      row.appendChild(b);
    });
    st.appendChild(box);
  });
  var back = document.createElement('button'); back.type = 'button'; back.className = 'chip wide'; back.textContent = 'Back to Whisperia';
  back.addEventListener('click', openHome); st.appendChild(back);
  show('cat');
}
function backCat() { if (dailyRun) { dailyRun = null; syncDailyUI(); openHome(); return; } openCat(curCat); }
function openBlocks() {
  $('advSub').textContent = doneCount(save.done) + ' of ' + TOTAL + ' done';
  $('endSub').textContent = save.best ? 'Best ' + save.best : 'No end';
  $('fadvSub').textContent = doneCount(save.fdone) + ' of ' + TOTAL + ' done';
  $('fendSub').textContent = save.fbest ? 'Best ' + save.fbest : 'No end';
  var run = save.run && runOk(save.run) ? save.run : null;
  $('contBox').classList.toggle('hidden', !run);
  if (run) $('contSub').textContent = run.mode === 'level' ? run.title : 'Endless  ·  ' + run.score + ' points';
  show('blocks');
}
function openLevels(kind) {
  if (kind) levelKind = kind;
  var fall = levelKind === 'fall';
  var map = fall ? save.fdone : save.done, tinfo = fall ? FTIERS : TIERS;
  $('levelsTitle').textContent = fall ? 'Falling Blocks' : 'Block Puzzle';
  var wrap = $('tiers');
  wrap.innerHTML = '';
  $('lockNote').textContent = save.openAll ? 'Every level is open.' : 'Finish a level to open the next one. You can open them all in Settings.';
  var heads = [0, 1, 2].map(function (t) { return [TIERS[t][0], tinfo[t][1]]; });
  for (var t = 0; t < heads.length; t++) {
    var sec = document.createElement('section');
    sec.className = 'tier';
    sec.innerHTML = '<h3></h3><p></p><div class="tiles"></div>';
    sec.querySelector('h3').textContent = heads[t][0];
    sec.querySelector('p').textContent = heads[t][1];
    var tiles = sec.querySelector('.tiles');
    for (var i = 1; i <= 10; i++) {
      (function (L) {
        var b = document.createElement('button');
        var ok = unlockedIn(map, L);
        b.type = 'button'; b.className = 'tile' + (ok ? '' : ' locked') + (map[L] ? ' done' : '');
        b.textContent = L;
        b.setAttribute('aria-label', 'Level ' + L + (ok ? '' : ', locked') + (map[L] ? ', finished' : ''));
        if (!ok) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>');
        else b.addEventListener('click', function () { fall ? startFall('level', L) : startGame('level', L); });
        tiles.appendChild(b);
      })(t * 10 + i);
    }
    wrap.appendChild(sec);
  }
  show('levels');
}
function startGame(m, L) {
  mode = m; lvl = L || 0; over = false; locked = false; won = false; prev = null; score = 0; lines = 0; got = 0; lastIdx = [];
  overEl.classList.remove('show');
  if (m === 'level') {
    var lv = genLevel(L);
    N = lv.N; grid = lv.grid; gems = lv.gems; goal = lv.goal; dFixed = lv.d;
    pids = new Array(N * N).fill(0); pidNext = 1;
    for (var q = 0; q < N * N; q++) if (grid[q]) pids[q] = pidNext++;
    $('gameTitle').textContent = 'Level ' + L + '  ' + TIERS[lv.tier][0];
  } else {
    N = 8; grid = new Array(64).fill(0); gems = new Array(64).fill(false); goal = null; dFixed = null;
    pids = new Array(64).fill(0); pidNext = 1;
    $('gameTitle').textContent = 'Endless';
  }
  show('game');
  buildBoard(); setTimeout(saveGame, 0);
  tray = newTray();
  renderAll();
}

