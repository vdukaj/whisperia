var GAP = 0, LIFT = 70, TOTAL = 30;
var $ = function (id) { return document.getElementById(id); };
var THEMES = { sakura: ['Sakura', '#f8ebd3', '#e8c488'], walnut: ['Walnut', '#2a2019', '#5a4331'], birch: ['Birch', '#efe5d3', '#c4a97f'], moss: ['Moss', '#1f2b25', '#4a5d49'], dusk: ['Dusk', '#1d2030', '#46506c'], maple: ['Maple', '#2a1618', '#c42a2d'], wisteria: ['Wisteria', '#f0eaf5', '#d3b68c'] };
var TIERS = [['Seedling', '8 by 8 board, open layouts'], ['Grove', '9 by 9 board, busier starts'], ['Ridge', '10 by 10 board, tight starts']];

/* ---------- saved progress ---------- */
var SAVE_KEY = 'quietblocks-v2';
var save = { theme: 'sakura', themeChosen: false, gentle: false, openAll: false, done: {}, best: 0, fdone: {}, fbest: 0, sdone: {}, mwarn: false, msolved: { easy: 0, medium: 0, hard: 0 }, wsolved: { easy: 0, medium: 0, hard: 0 }, ssolved: { easy: 0, medium: 0, hard: 0 }, spic: true, size: 'normal', run: null, diff: '', mode: 'auto' };
try {
  var raw = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (raw) for (var k in raw) save[k] = raw[k];
  var old = parseInt(localStorage.getItem('quietblocks-best'), 10);
  if (old > save.best) save.best = old;
} catch (e) {}
if (!save.pz || typeof save.pz !== 'object') save.pz = {};
if (!save.fz || typeof save.fz !== 'object') save.fz = null;
if (typeof save.last !== 'string') save.last = '';
if (!save.daily || typeof save.daily !== 'object') save.daily = null;
if (!save.dz || typeof save.dz !== 'object') save.dz = null;
if (!save.themeChosen) save.theme = 'sakura';
if (save.diff !== 'calm' && save.diff !== 'classic' && save.diff !== 'tough') save.diff = save.gentle ? 'calm' : 'classic';
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function applyTheme() { document.documentElement.setAttribute('data-th', THEMES[save.theme] ? save.theme : 'sakura'); syncThemeColor(); }
applyTheme();
/* day / night / auto: auto follows the phone's own setting */
var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function resolveMode() { if (save.mode === 'day' || save.mode === 'night') return save.mode; return mq && mq.matches ? 'night' : 'day'; }
function syncThemeColor() { var m = document.querySelector('meta[name=theme-color]'), c = getComputedStyle(document.documentElement).getPropertyValue('--scene-bg').trim(); if (m && c) m.setAttribute('content', c); }
function applyMode() {
  document.documentElement.setAttribute('data-mode', resolveMode());
  syncThemeColor();
  var bs = document.querySelectorAll('#modrow button');
  for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-mode') === (save.mode || 'auto') ? 'true' : 'false');
}
applyMode();
if (mq) { if (mq.addEventListener) mq.addEventListener('change', applyMode); else if (mq.addListener) mq.addListener(applyMode); }
Array.prototype.forEach.call(document.querySelectorAll('#modrow button'), function (b) { b.addEventListener('click', function () { save.mode = b.getAttribute('data-mode'); persist(); applyMode(); }); });
function applySize() { document.documentElement.setAttribute('data-sz', save.size === 'large' || save.size === 'xl' ? save.size : 'normal'); var bs = document.querySelectorAll('#szrow button'); for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-sz') === (save.size || 'normal') ? 'true' : 'false'); }
applySize();
Array.prototype.forEach.call(document.querySelectorAll('#szrow button'), function (b) { b.addEventListener('click', function () { save.size = b.getAttribute('data-sz'); persist(); applySize(); }); });

