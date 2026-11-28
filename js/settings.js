/* ---------- settings ---------- */
function buildSwatches() {
  var box = $('swatches');
  box.innerHTML = '';
  Object.keys(THEMES).forEach(function (key) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sw'; b.setAttribute('aria-pressed', save.theme === key ? 'true' : 'false');
    b.innerHTML = '<span></span>' + THEMES[key][0];
    b.firstChild.style.background = 'linear-gradient(90deg,' + THEMES[key][1] + ' 50%,' + THEMES[key][2] + ' 50%)';
    b.addEventListener('click', function () { save.theme = key; save.themeChosen = true; persist(); applyTheme(); buildSwatches(); });
    box.appendChild(b);
  });
}
function syncOpts() {
  if ($('optWarn')) syncWarn();
  var dn = { calm: 'Easier pieces. Falling blocks drop more slowly.', classic: 'The standard mix.', tough: 'Awkward pieces and no safety net. Falling blocks drop faster.' };
  Array.prototype.forEach.call(document.querySelectorAll('#diffrow button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-diff') === save.diff ? 'true' : 'false'); });
  $('diffnote').textContent = dn[save.diff] || dn.classic;
  $('optOpen').setAttribute('aria-pressed', save.openAll ? 'true' : 'false');
}
var resetArmed = null;
$('goSet').addEventListener('click', function () { buildSwatches(); syncOpts(); $('sheet').classList.add('show'); });
$('goSet2').addEventListener('click', function () { buildSwatches(); syncOpts(); $('sheet').classList.add('show'); });
$('sheetClose').addEventListener('click', function () { $('sheet').classList.remove('show'); if (!$('levels').classList.contains('hidden')) openLevels(levelKind); if (!$('home').classList.contains('hidden')) openHome(); if (!$('cat').classList.contains('hidden')) openCat(); if (!$('blocks').classList.contains('hidden')) openBlocks(); });
Array.prototype.forEach.call(document.querySelectorAll('#diffrow button'), function (b) { b.addEventListener('click', function () { save.diff = b.getAttribute('data-diff'); save.gentle = save.diff === 'calm'; persist(); syncOpts(); }); });
$('optOpen').addEventListener('click', function () { save.openAll = !save.openAll; persist(); syncOpts(); });
$('optReset').addEventListener('click', function () {
  if (!resetArmed) {
    $('resetSmall').textContent = 'Tap again to confirm. This cannot be undone.';
    resetArmed = setTimeout(function () { resetArmed = null; $('resetSmall').textContent = 'Clears finished levels and your best score.'; }, 4000);
    return;
  }
  clearTimeout(resetArmed); resetArmed = null;
  save.run = null; save.pz = {}; save.fz = null; save.last = ''; save.daily = null; save.dz = null; dailyRun = null; save.done = {}; save.best = 0; save.fdone = {}; save.fbest = 0; save.sdone = {}; save.msolved = { easy: 0, medium: 0, hard: 0 }; save.wsolved = { easy: 0, medium: 0, hard: 0 }; save.ssolved = { easy: 0, medium: 0, hard: 0 }; persist();
  $('resetSmall').textContent = 'Progress cleared.';
});

function lcg(seed) { var x = seed >>> 0; return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }

