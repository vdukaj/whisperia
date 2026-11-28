/* ---------- daily puzzle: one a day, the same for everyone, rotating through three games ---------- */
var dailyRun = null;
var DKIND = { sudoku: 'Sudoku', math: 'Crossword', word: 'Word search' };
function dailyInfo() {
  var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var date = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  var day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000), seed = 7;
  for (var i = 0; i < date.length; i++) seed = (Math.imul(seed, 31) + date.charCodeAt(i)) >>> 0;
  return { date: date, kind: ['sudoku', 'math', 'word'][day % 3], seed: seed, done: !!(save.daily && save.daily.date === date && save.daily.done) };
}
function dailySaved(d) {
  var z = save.dz;
  return z && z.date === d.date && z.kind === d.kind && z.snap && pzOk(d.kind, z.snap) ? z.snap : null;
}
function refreshDaily() {
  var d = dailyInfo(), c = $('hDaily');
  $('hDailySub').textContent = d.done ? 'Done' : DKIND[d.kind];
  c.classList.toggle('done', d.done);
  c.setAttribute('aria-disabled', d.done ? 'true' : 'false');
}
function startDaily() {
  var d = dailyInfo();
  if (d.done) return;
  var snap = dailySaved(d);
  dailyRun = { date: d.date, kind: d.kind };
  if (snap) {
    if (d.kind === 'math') resumeMath(snap); else if (d.kind === 'word') resumeWord(snap); else resumeSudoku(snap);
  } else {
    var rnd = lcg(d.seed);
    if (d.kind === 'math') startMath('medium', rnd); else if (d.kind === 'word') startWord('medium', rnd); else startSudoku('medium', rnd);
  }
  syncDailyUI();
}
/* while a daily is open: say so in the title, and hide New so it can't be swapped for another puzzle */
function syncDailyUI() {
  var on = !!dailyRun;
  ['mNew', 'wNew', 'sNew'].forEach(function (id) { $(id).style.display = on ? 'none' : ''; });
  if (on) {
    var t = { math: 'mTitle', word: 'wTitle', sudoku: 'sTitle' }[dailyRun.kind];
    $(t).textContent = 'Daily  \u00b7  ' + DKIND[dailyRun.kind];
  }
}
