import * as THREE from 'three';
import { Viewer } from './scene.js';
import { AIRCRAFT, PARTS, PART_BY_ID, HOTSPOTS } from './parts.js';
import { mountControls } from './controls.js';
import { CHAPTERS } from './tour.js';
import { t } from './i18n.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const state = {
  lang: localStorage.getItem('aero.lang') || 'ar',
  theme: localStorage.getItem('aero.theme') || 'dark',
  mode: 'explore',
  selected: null,
  exploded: 0,
  chapter: 0,
  board: false,
  inside: false,
  labelsOn: true,
};

const viewer = new Viewer($('#gl'));
const ctl = mountControls(viewer, $('#ctlPanel'), () => state.lang);
let booted = false;

/* ---------------- i18n ---------------- */
function applyLang() {
  const ar = state.lang === 'ar';
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  $('#btnLang span').textContent = ar ? 'EN' : 'ع';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n, state.lang); });
  renderSheet();
  renderTour();
  renderBoard();
  updateHud();
  if (state.mode === 'controls') ctl.render();
}

/* ---------------- theme ---------------- */
const THEME_ORDER = ['dark', 'light', 'paper'];
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  viewer.setTheme(state.theme);
  localStorage.setItem('aero.theme', state.theme);
  document.querySelector('meta[name=theme-color]').setAttribute('content',
    state.theme === 'dark' ? '#050a10' : '#eef2f4');
  if (state.board) viewer.setBoard(true);
}

/* ---------------- sheet ---------------- */
function partCard(id) {
  const p = PART_BY_ID[id];
  if (!p) return null;
  return {
    kicker: p.cat[state.lang],
    title: p.name[state.lang],
    desc: p.desc[state.lang],
    chips: p.chips.map(c => `<span class="chip"><b>${c.k[state.lang]}</b> · ${c.v[state.lang]}</span>`),
  };
}

function renderSheet() {
  const sheet = $('#sheet');
  document.getElementById('app').dataset.sel = state.selected ? '1' : '';
  sheet.hidden = false;
  $('#tourbar').hidden = true;
  if (state.mode === 'controls' && !state.selected) { sheet.hidden = true; return; }
  const p = state.selected ? partCard(state.selected) : null;
  if (p) {
    $('#sheetKicker').textContent = p.kicker;
    $('#sheetTitle').textContent = p.title;
    $('#sheetDesc').textContent = p.desc;
    $('#sheetChips').innerHTML = p.chips.join('');
    const detached = viewer.detached === state.selected;
    $('#sheetActions').innerHTML = `
      <button class="btn primary" id="btnDetach">${detached ? t('btn.attach', state.lang) : t('btn.detach', state.lang)}</button>
      <button class="btn ghost" id="btnFocus">${t('btn.focus', state.lang)}</button>
      <button class="btn ghost small" id="btnReset">${t('btn.reset', state.lang)}</button>`;
    $('#btnDetach').onclick = () => {
      if (viewer.detached === state.selected) { viewer.attach(); toast(t('toast.attached', state.lang)); }
      else { viewer.detach(state.selected); toast(t('toast.detached', state.lang)); }
      renderSheet();
    };
    $('#btnFocus').onclick = () => viewer.focusPart(state.selected);
    $('#btnReset').onclick = () => { viewer.attach(); viewer.setExplode(0); viewer.select(null); renderSheet(); toast(t('toast.reset', state.lang)); };
  } else {
    $('#sheetKicker').textContent = AIRCRAFT.kicker[state.lang];
    $('#sheetTitle').textContent = AIRCRAFT.name[state.lang];
    $('#sheetDesc').textContent = AIRCRAFT.desc[state.lang];
    $('#sheetChips').innerHTML = AIRCRAFT.specs.map(s => `<span class="chip"><b>${s.k[state.lang]}</b> ${s.v[state.lang]}</span>`).join('');
    let actions = '';
    if (state.mode === 'cabin') {
      actions = `<button class="btn primary" id="btnInside">${state.inside ? t('btn.outside', state.lang) : t('btn.inside', state.lang)}</button>
                 <button class="btn ghost" id="btnCut">${t('btn.cut', state.lang)}</button>`;
    } else if (state.mode === 'tour') {
      actions = `<button class="btn primary" id="btnBoard">${t('btn.board', state.lang)}</button>`;
    } else {
      actions = `<button class="btn primary" id="btnExplodeAll">${state.lang === 'ar' ? 'فكّها كلها' : 'Explode all'}</button>
                 <button class="btn ghost" id="btnTour">${t('btn.start', state.lang)}</button>`;
    }
    $('#sheetActions').innerHTML = actions;
    const be = $('#btnExplodeAll'); if (be) be.onclick = () => { setMode('explode'); animateExplode(70); };
    const bt = $('#btnTour'); if (bt) bt.onclick = () => setMode('tour');
    const bi = $('#btnInside'); if (bi) bi.onclick = () => { state.inside = !state.inside; viewer.setCabin(true, state.inside); renderSheet(); };
    const bc = $('#btnCut'); if (bc) bc.onclick = () => { state.inside = false; viewer.setCabin(true, false); renderSheet(); };
    const bb = $('#btnBoard'); if (bb) bb.onclick = () => openBoard(true);
  }
}

/* ---------------- hud / rail ---------------- */
function updateHud() {
  const v = Math.round(viewer.explodeTarget);
  $('#hudExplode').textContent = v;
  $('#railVal').textContent = v + '%';
  $('#railFill').style.height = v + '%';
  $('#railKnob').style.bottom = v + '%';
  $('#rail').setAttribute('aria-valuenow', v);
  const p = state.selected ? PART_BY_ID[state.selected] : null;
  $('#hudPart').textContent = p ? p.name[state.lang] : '—';
}

function setRailFromEvent(ev) {
  const track = $('.rail-track');
  const r = track.getBoundingClientRect();
  const frac = 1 - (ev.clientY - r.top) / r.height;
  const v = Math.round(Math.max(0, Math.min(1, frac)) * 100);
  viewer.setExplode(v);
  state.exploded = v;
  updateHud();
}
function animateExplode(v) { viewer.setExplode(v); state.exploded = v; updateHud(); }

/* ---------------- modes ---------------- */
// frame the whole aircraft beside the controls panel: below the top bar on phones, away from the panel side on wide screens
function frameControls() {
  const narrow = innerWidth < 720 || innerHeight > innerWidth * 1.15 && innerWidth < 900;
  const f = viewer._stageFit(145, 22);
  const t = f.target.clone();
  if (narrow) t.y -= f.dist * 0.17;
  else {
    const s = f.dist * 0.14 * (document.documentElement.dir === 'rtl' ? -1 : 1);
    t.x += 0.82 * s; t.z += 0.57 * s;
  }
  viewer.setCamera({ az: 145, el: 22, dist: f.dist * (narrow ? 1.3 : 1.32), target: t });
}

function setMode(mode) {
  state.mode = mode;
  document.getElementById('app').dataset.mode = mode;
  $$('.tab').forEach(b => b.classList.toggle('is-on', b.dataset.tab === mode));
  if (mode !== 'cabin') { state.inside = false; viewer.setCabin(false, false); }
  if (mode === 'explore') { viewer.attach(); viewer.setExplode(0); viewer.select(null); viewer.fitStage(); }
  if (mode === 'explode') { viewer.select(null); if (viewer.explodeTarget < 40) animateExplode(70); viewer.setCamera({ az: 44, el: 14, dist: viewer._stageFit(44, 14).dist * 2.2 }); }
  if (mode === 'cabin') { viewer.select(null); viewer.setCabin(true, false); }
  if (mode === 'tour') { state.chapter = 0; applyChapter(0); }
  if (mode === 'controls') { viewer.attach(); viewer.setExplode(0); state.exploded = 0; viewer.select(null); frameControls(); updateHud(); }
  ctl.show(mode === 'controls');
  renderSheet();
}

/* ---------------- tour ---------------- */
function renderTour() {
  const bar = $('#tourbar');
  const on = state.mode === 'tour' && !state.board;
  bar.hidden = !on;
  if (!on) return;
  $('#sheet').hidden = true;
  const ch = CHAPTERS[state.chapter];
  $('#tourStep').textContent = `${state.chapter + 1} / ${CHAPTERS.length}`;
  $('#tourTitle').textContent = ch.title[state.lang];
  $('#tourPoints').innerHTML = ch.points.map(p => `<li>${p[state.lang]}</li>`).join('');
  $('#tourDots').innerHTML = CHAPTERS.map((c, i) => `<i class="${i === state.chapter ? 'on' : ''}"></i>`).join('');
  $('#tourNext').disabled = state.chapter >= CHAPTERS.length - 1;
  $('#tourPrev').disabled = state.chapter === 0;
}

function applyChapter(i) {
  state.chapter = Math.max(0, Math.min(CHAPTERS.length - 1, i));
  const ch = CHAPTERS[state.chapter];
  if (ch.board) { openBoard(true); renderTour(); return; }
  openBoard(false);
  if (ch.cabin) {
    state.inside = false;
    viewer.setCabin(true, false);
    document.getElementById('app').dataset.mode = 'cabin';
  } else {
    viewer.setCabin(false, false);
    document.getElementById('app').dataset.mode = 'tour';
  }
  viewer.setExplode(ch.explode);
  viewer.select(ch.part || null);
  viewer.setCamera(ch.cam || { az: 40, el: 12 }, true);
  state.exploded = ch.explode;
  updateHud();
  renderSheet();
  renderTour();
}

/* ---------------- board ---------------- */
const BOARD_PARTS = [
  { n: 1, id: 'Cockpit glass', name: { ar: 'قمرة القيادة', en: 'FLIGHT DECK' } },
  { n: 2, id: 'Fuselage', name: { ar: 'جسم الطائرة', en: 'FUSELAGE' } },
  { n: 3, id: 'Wings', name: { ar: 'الجناح', en: 'WING · SWEPT' } },
  { n: 4, id: 'Engines', name: { ar: 'المحرك', en: 'TURBOFAN' } },
  { n: 5, id: 'Tail', name: { ar: 'الدفة الرأسية', en: 'VERTICAL FIN' } },
  { n: 6, id: 'Landing gear', name: { ar: 'العتاد الرئيسي', en: 'MAIN GEAR' } },
  { n: 7, id: 'Cabin windows', name: { ar: 'شبابيك المقصورة', en: 'CABIN WINDOWS' } },
  { n: 8, id: 'Nose landing gear', name: { ar: 'عتاد المقدمة', en: 'NOSE GEAR' } },
];

function renderBoard() {
  if (!state.board) return;
  $('#boardTitle').textContent = t('board.title', state.lang);
  $('#boardSub').textContent = t('board.sub', state.lang);
  $('#boardLegend').innerHTML = BOARD_PARTS.map(p =>
    `<div><i>${p.n}</i><span><b>${p.name[state.lang]}</b><small>${p.id.toUpperCase()}</small></span></div>`).join('');
  $('#boardNote').innerHTML = `<b>${t('board.noteTitle', state.lang)}</b>${t('board.note', state.lang)}`;
}

function openBoard(on) {
  state.board = on;
  const el = $('#board');
  document.getElementById('app').classList.toggle('board-on', on);
  el.hidden = !on;
  el.classList.toggle('is-on', on);
  viewer.setBoard(on);
  if (on) {
    renderBoard();
    if (!el.dataset.exit) {
      const btn = document.createElement('button');
      btn.className = 'btn ghost small';
      btn.style.cssText = 'position:absolute;bottom:calc(var(--safe-b) + 16px);left:50%;transform:translateX(-50%);z-index:13;background:#fff;color:#12293c;border-color:rgba(18,41,60,.3)';
      btn.textContent = t('board.exit', state.lang);
      btn.onclick = () => openBoard(false);
      el.appendChild(btn);
      el.dataset.exit = '1';
      el._exitBtn = btn;
    }
    if (el._exitBtn) el._exitBtn.textContent = t('board.exit', state.lang);
    buildBoardLayer();
  }
}

let boardRaf = 0, boardTimer = 0, boardEls = null;

function buildBoardLayer() {
  const el = $('#board');
  const svg = $('#boardDims');
  const calls = BOARD_PARTS.map((bp) => {
    const d = document.createElement('div');
    d.className = 'callout';
    d.textContent = bp.n;
    el.appendChild(d);
    return d;
  });
  svg.innerHTML = `
    <line id="dimLen" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <line id="dimLenA" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <line id="dimLenB" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <rect id="dimLenBg" x="0" y="0" width="68" height="18" fill="#eef0ee"/>
    <text id="dimLenT" x="0" y="0" text-anchor="middle" font-size="10" fill="#12293c" font-family="monospace" direction="ltr" style="direction:ltr;unicode-bidi:bidi-override"></text>
    <line id="dimH" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <line id="dimHA" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <line id="dimHB" x1="0" y1="0" x2="0" y2="0" stroke="#12293c" stroke-width="1"/>
    <rect id="dimHBg" x="0" y="0" width="54" height="18" fill="#eef0ee"/>
    <text id="dimHT" x="0" y="0" text-anchor="middle" font-size="10" fill="#12293c" font-family="monospace" direction="ltr" style="direction:ltr;unicode-bidi:bidi-override"></text>`;
  boardEls = { calls, svg };
  updateBoardAnchors();
}

function updateBoardAnchors() {
  if (!state.board || !boardEls) return;
  try {
    const el = $('#board');
    const rect = el.getBoundingClientRect();
    const cam = viewer.ortho;
    if (!rect.width || !rect.height) return;
    const proj = (v3) => {
      const v = v3.clone().project(cam);
      return [(v.x * 0.5 + 0.5) * rect.width, (-v.y * 0.5 + 0.5) * rect.height];
    };
    boardEls.calls.forEach((d, i) => {
      const p = viewer.parts.get(BOARD_PARTS[i].id);
      if (!p) return;
      const world = p.mesh.getWorldPosition(new THREE.Vector3()).add(p.offset);
      const [x, y] = proj(world);
      d.style.left = x + 'px';
      d.style.top = y + 'px';
      d.style.display = (x < 4 || x > rect.width - 4 || y < 4 || y > rect.height - 4) ? 'none' : 'grid';
    });

    const setLine = (id, x1, y1, x2, y2) => {
      const l = boardEls.svg.querySelector('#' + id);
      if (!l) return;
      l.setAttribute('x1', x1); l.setAttribute('y1', y1);
      l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    };
    const setBox = (id, x, y, w, h) => {
      const r = boardEls.svg.querySelector('#' + id);
      if (!r) return;
      r.setAttribute('x', x); r.setAttribute('y', y);
      if (w != null) r.setAttribute('width', w);
      if (h != null) r.setAttribute('height', h);
    };
    const setText = (id, x, y, txt) => {
      const t = boardEls.svg.querySelector('#' + id);
      if (!t) return;
      t.setAttribute('x', x); t.setAttribute('y', y); t.textContent = txt;
    };

    const zHalf = viewer.size.z / 2;
    const [x1, y1] = proj(new THREE.Vector3(0, 0, zHalf));
    const [x2, y2] = proj(new THREE.Vector3(0, 0, -zHalf));
    const [xa, ya] = proj(new THREE.Vector3(0, viewer.size.y, 0));
    const [xb, yb] = proj(new THREE.Vector3(0, 0, 0));
    const dimY = Math.max(y1, y2) + 44;
    setLine('dimLen', x1, dimY, x2, dimY);
    setLine('dimLenA', x1, dimY - 5, x1, dimY + 5);
    setLine('dimLenB', x2, dimY - 5, x2, dimY + 5);
    setBox('dimLenBg', (x1 + x2) / 2 - 34, dimY - 9);
    setText('dimLenT', (x1 + x2) / 2, dimY + 4, viewer.size.z.toFixed(1) + ' m');
    const hx = xa + 26;
    setLine('dimH', hx, ya, hx, yb);
    setLine('dimHA', hx - 5, ya, hx + 5, ya);
    setLine('dimHB', hx - 5, yb, hx + 5, yb);
    setBox('dimHBg', hx + 8, (ya + yb) / 2 - 9);
    setText('dimHT', hx + 35, (ya + yb) / 2 + 4, viewer.size.y.toFixed(1) + ' m');
  } catch (e) {
    console.warn('board anchors', e);
  }
  clearTimeout(boardTimer);
  boardTimer = setTimeout(() => { if (state.board) updateBoardAnchors(); }, 180);
}

/* ---------------- labels ---------------- */
function buildLabels() {
  const host = $('#labels');
  host.innerHTML = '';
  viewer.labels = [];
  for (const name of HOTSPOTS) {
    const p = viewer.parts.get(name);
    if (!p) continue;
    const d = document.createElement('div');
    d.className = 'lbl';
    d.innerHTML = `<i></i><span>${(PART_BY_ID[name]?.name[state.lang]) || name}</span>`;
    host.appendChild(d);
    viewer.labels.push({ name, el: d, part: p });
  }
}

function updateLabels() {
  const host = $('#labels');
  if (!host) return;
  const on = state.labelsOn && state.mode === 'explore' && !state.board && !state.inside;
  host.style.opacity = on ? '1' : '0';
  if (!on) return;
  const rect = host.getBoundingClientRect();
  const cx = rect.width / 2;
  const placed = [];
  const items = viewer.labels.map((l) => {
    const world = l.part.mesh.getWorldPosition(new THREE.Vector3()).add(l.part.offset);
    const v = world.clone().project(viewer.camera);
    return { l, x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, z: v.z };
  }).sort((a, b) => a.y - b.y);

  for (const it of items) {
    const el = it.l.el;
    const w = 86, h = 20;
    const outward = it.x >= cx ? 34 : -34;
    const x = Math.max(w / 2 + 62, Math.min(rect.width - w / 2 - 6, it.x + outward));
    const y = it.y - 4;
    const inside = it.z < 1 && y > 96 && y < rect.height - 320;
    let clash = false;
    for (const r of placed) {
      if (Math.abs(r.x - x) < w && Math.abs(r.y - y) < h) { clash = true; break; }
    }
    if (!inside || clash) { el.style.opacity = '0'; continue; }
    placed.push({ x, y });
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.opacity = '1';
  }
}

/* ---------------- toast ---------------- */
let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

/* ---------------- boot ---------------- */
async function boot() {
  const params = new URLSearchParams(location.search);
  if (params.get('lang')) state.lang = params.get('lang');
  if (params.get('theme')) state.theme = params.get('theme');
  applyTheme();
  applyLang();

  viewer.onSelect = (name) => {
    state.selected = name;
    updateHud();
    renderSheet();
  };
  viewer.onExplode = (v) => {
    state.exploded = v;
    updateHud();
  };

  try {
    await viewer.load('./assets/aircraft.glb', (p) => {
      $('#loadBar').style.width = p + '%';
      $('#loadPct').textContent = p + '%';
    });
  } catch (err) {
    console.error('model load failed', err);
    $('#loadPct').textContent = 'ERR';
    toast('model load failed: ' + (err && err.message ? err.message : err));
    window.__AERO_ERROR = String(err && err.message || err);
    return;
  }

  $('#loadBar').style.width = '100%';
  $('#loadPct').textContent = '100%';
  buildLabels();
  applyLang();
  updateHud();
  booted = true;
  window.__AERO_READY = true;

  setTimeout(() => $('#loader').classList.add('done'), 260);

  // testing / deep-link hooks
  const q = params;
  if (q.get('part')) viewer.select(q.get('part'));
  if (q.get('explode')) { animateExplode(+q.get('explode')); }
  if (q.get('mode')) setMode(q.get('mode'));
  if (q.get('tour')) { setMode('tour'); applyChapter(+q.get('tour')); }
  if (q.get('board') === '1') openBoard(true);

  // expose a small API for automated checks
  window.AERO = { viewer, state, setMode, applyChapter, openBoard, animateExplode, renderSheet };
}

/* ---------------- events ---------------- */
$('#btnLang').onclick = () => {
  state.lang = state.lang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('aero.lang', state.lang);
  applyLang();
  buildLabels();
};
$('#btnTheme').onclick = () => {
  state.theme = THEME_ORDER[(THEME_ORDER.indexOf(state.theme) + 1) % THEME_ORDER.length];
  applyTheme();
  toast(t('theme.' + state.theme, state.lang));
};
$('#btnHelp').onclick = () => { $('#helpModal').hidden = false; };
$('#helpClose').onclick = () => { $('#helpModal').hidden = true; };
$('#helpModal').addEventListener('click', (e) => { if (e.target.id === 'helpModal') $('#helpModal').hidden = true; });

$$('.tab').forEach(btn => { btn.onclick = () => setMode(btn.dataset.tab); });
$('#tourNext').onclick = () => applyChapter(state.chapter + 1);
$('#tourPrev').onclick = () => applyChapter(state.chapter - 1);

const rail = $('#rail');
let railActive = false;
rail.addEventListener('pointerdown', (e) => {
  railActive = true;
  rail.dataset.active = '1';
  rail.setPointerCapture(e.pointerId);
  setRailFromEvent(e);
});
rail.addEventListener('pointermove', (e) => { if (railActive) setRailFromEvent(e); });
rail.addEventListener('pointerup', () => { railActive = false; rail.dataset.active = '0'; });
rail.addEventListener('pointercancel', () => { railActive = false; rail.dataset.active = '0'; });

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' && state.mode === 'tour') applyChapter(state.chapter + (document.documentElement.dir === 'rtl' ? -1 : 1));
  else if (e.key === 'ArrowLeft' && state.mode === 'tour') applyChapter(state.chapter + (document.documentElement.dir === 'rtl' ? 1 : -1));
  else if (e.key === ' ') { e.preventDefault(); if (state.mode === 'tour') applyChapter(state.chapter + 1); }
  else if (e.key.toLowerCase() === 'f') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  } else if (e.key === 'Escape') { if (state.board) openBoard(false); $('#helpModal').hidden = true; }
});

// keep label positions in sync
setInterval(() => { if (booted) updateLabels(); }, 80);

// service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

boot();
