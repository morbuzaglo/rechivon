import { loadState, saveState, settings } from './db.js';
import { CATEGORIES, illo, logo, scenes } from './illustrations.js';
import { I } from './icons.js';
import { identifyFromPhoto, readAliExpress, planProject, testKey, AIError } from './ai.js';
import { syncCfg, pull, schedulePush, flush, testToken, disconnect, onSyncStatus, initStatus } from './sync.js';

// ================= state =================
let state = { components: [], projects: [], version: 1 };
const ui = { q: '', cat: 'all', sort: 'updated', view: localStorage.getItem('rechivon-view') || 'grid' };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().replace(/[\s\-_./]/g, '');
const cat = k => CATEGORIES[k] || CATEGORIES.other;
const comp = id => state.components.find(c => c.id === id);
const proj = id => state.projects.find(p => p.id === id);
const persist = () => { state.updatedAt = Date.now(); saveState(state); schedulePush(state); };
const num = (v, d = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };

function art(c, cls = '') {
  if (!c.image) return illo(c.category);
  if (!/^https?:/.test(c.image)) return `<img src="${c.image}" alt="" class="${cls}">`;
  return `<img src="${esc(c.image)}" alt="" class="${cls}" loading="lazy" referrerpolicy="no-referrer" data-cat="${esc(c.category)}" onerror="window.rechivonImgFail&&window.rechivonImgFail(this)">`;
}
function stockBadge(c) {
  if (c.quantity <= 0) return `<span class="badge badge-out">אזל</span>`;
  if (c.minQty && c.quantity <= c.minQty) return `<span class="badge badge-low">מלאי נמוך</span>`;
  return '';
}

// ================= shell =================
let unsubSide = null;
const SYNC_TXT = { off: 'נשמר בדפדפן בלבד', ok: 'מסונכרן לענן', syncing: 'מסנכרן…', pending: 'ממתין לשמירה בענן…', error: 'שגיאת סנכרון' };
const SYNC_COL = { off: 'var(--ink-3)', ok: 'var(--ok)', syncing: 'var(--amber)', pending: 'var(--amber)', error: 'var(--red)' };
function syncBadge(st) {
  return `<span style="display:inline-flex;align-items:center;gap:6px;color:${SYNC_COL[st.state]};font-weight:700"><i style="width:8px;height:8px;border-radius:50%;background:currentColor;display:inline-block"></i>${SYNC_TXT[st.state]}</span>`;
}
const NAV = [
  { href: '#/', key: 'inventory', label: 'המלאי', icon: I.box },
  { href: '#/projects', key: 'projects', label: 'פרויקטים', icon: I.projects },
  { href: '#/settings', key: 'settings', label: 'הגדרות', icon: I.settings },
];

function renderShell(active) {
  $('#sidebar').innerHTML = `
    <div class="brand">${logo(40)}<div><b>רכיבון</b><small>המלאי האלקטרוני שלי</small></div></div>
    ${NAV.map(n => `<a class="side-link ${active === n.key ? 'active' : ''}" href="${n.href}">${n.icon}${n.label}</a>`).join('')}
    <button class="btn btn-primary side-add" data-act="add">${I.plus} הוספת רכיב</button>
    <button class="btn btn-ghost" data-act="new-project">${I.sparkles} פרויקט חדש</button>
    <div class="side-foot">${state.components.length} סוגי רכיבים · ${state.projects.length} פרויקטים<br><span id="side-sync"></span></div>`;
  const ss = $('#side-sync');
  unsubSide?.();
  unsubSide = onSyncStatus(st => { ss.innerHTML = syncBadge(st); });
  $('#tabbar').innerHTML = `
    <a class="tab ${active === 'inventory' ? 'active' : ''}" href="#/">${I.box}המלאי</a>
    <a class="tab ${active === 'projects' ? 'active' : ''}" href="#/projects">${I.projects}פרויקטים</a>
    <button class="tab-fab" data-act="add" aria-label="הוספת רכיב">${I.plus}</button>
    <button class="tab" data-act="new-project">${I.sparkles}תכנון AI</button>
    <a class="tab ${active === 'settings' ? 'active' : ''}" href="#/settings">${I.settings}הגדרות</a>`;
}

const mobileTop = (title, sub = '', right = '') => `
  <div class="topbar">
    <div><h1 class="page-title">${title}</h1>${sub ? `<div class="page-sub">${sub}</div>` : ''}</div>
    ${right}
  </div>`;

// ================= router =================
function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [, a, b] = h.split('/');
  closeSheet(true);
  if (!a) { renderShell('inventory'); viewInventory(); }
  else if (a === 'c' && b) { renderShell('inventory'); viewComponent(b); }
  else if (a === 'projects') { renderShell('projects'); viewProjects(); }
  else if (a === 'p' && b) { renderShell('projects'); viewProject(b); }
  else if (a === 'settings') { renderShell('settings'); viewSettings(); }
  else { location.hash = '#/'; return; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'add') openAddMenu();
  if (act === 'new-project') openNewProject();
});

// ================= inventory =================
function heroTraces() {
  return `<svg class="hero-traces" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round">
      <path d="M-10 30 H80 L100 50 H190"/><path d="M-10 120 H60 L90 90 H150 L170 110 H260"/>
      <path d="M410 20 H330 L310 40 H250 L230 20 H200"/><path d="M410 140 H340 L320 120 H300"/>
      <path d="M280 160 V130 L300 110 V70"/></g>
    <g fill="#fff"><circle cx="190" cy="50" r="4"/><circle cx="260" cy="110" r="4"/><circle cx="200" cy="20" r="4"/><circle cx="300" cy="120" r="4"/><circle cx="300" cy="70" r="4"/></g>
  </svg>`;
}

function viewInventory() {
  const comps = state.components;
  const units = comps.reduce((s, c) => s + (c.quantity || 0), 0);
  const low = comps.filter(c => c.quantity <= 0 || (c.minQty && c.quantity <= c.minQty)).length;
  const main = $('#main');

  if (!comps.length) {
    main.innerHTML = `
      ${mobileTop(`<span class="brand">${logo(34)}<span><b>רכיבון</b></span></span>`)}
      <div class="empty">
        ${scenes.emptyInventory}
        <h3>המגירה עדיין ריקה</h3>
        <p>הוסף את הרכיבים, החיישנים והבקרים שלך — ידנית, בצילום, או מקישור לעליאקספרס. אחר כך אפשר לתכנן פרויקטים מתוך מה שיש.</p>
        <div class="actions-row" style="justify-content:center">
          <button class="btn btn-primary" data-act="add">${I.plus} הוספת רכיב ראשון</button>
          <button class="btn btn-ghost" id="load-sample">${I.box} טען נתוני דוגמה</button>
        </div>
      </div>`;
    $('#load-sample').onclick = loadSample;
    return;
  }

  main.innerHTML = `
    ${mobileTop(`<span class="brand">${logo(34)}<span><b>רכיבון</b></span></span>`, '', `<button class="icon-btn" id="view-toggle" aria-label="שינוי תצוגה">${ui.view === 'grid' ? I.list : I.grid}</button>`)}
    <section class="hero">
      ${heroTraces()}
      <h1>המלאי שלי</h1>
      <p>כל מה שיש במגירות, במקום אחד.</p>
      <div class="stats">
        <div class="stat"><b>${comps.length}</b><span>סוגי רכיבים</span></div>
        <div class="stat"><b>${units.toLocaleString('he-IL')}</b><span>יחידות</span></div>
        <div class="stat ${low ? 'warn' : ''}"><b>${low}</b><span>מלאי נמוך</span></div>
        <div class="stat"><b>${state.projects.length}</b><span>פרויקטים</span></div>
      </div>
    </section>
    <div class="toolbar">
      <label class="search">${I.search}<span class="sr">חיפוש</span>
        <input id="q" type="search" placeholder="חיפוש רכיב, מק״ט…" value="${esc(ui.q)}" autocomplete="off"></label>
      <select class="select" id="sort" aria-label="מיון">
        <option value="updated">עודכן לאחרונה</option><option value="name">לפי שם</option>
        <option value="qty">כמות (מהנמוכה)</option><option value="cat">לפי קטגוריה</option>
      </select>
    </div>
    <div class="chips" id="chips"></div>
    <div id="items"></div>`;

  $('#sort').value = ui.sort;
  $('#q').oninput = e => { ui.q = e.target.value; drawItems(); };
  $('#sort').onchange = e => { ui.sort = e.target.value; drawItems(); };
  $('#view-toggle').onclick = () => { ui.view = ui.view === 'grid' ? 'list' : 'grid'; localStorage.setItem('rechivon-view', ui.view); viewInventory(); };
  drawChips();
  drawItems();
}

function drawChips() {
  const counts = {};
  state.components.forEach(c => counts[c.category] = (counts[c.category] || 0) + 1);
  const keys = Object.keys(CATEGORIES).filter(k => counts[k]);
  if (ui.cat !== 'all' && !counts[ui.cat]) ui.cat = 'all';
  $('#chips').innerHTML = `<button class="chip ${ui.cat === 'all' ? 'active' : ''}" data-cat="all" style="padding-inline-start:13px">הכל <span class="count">${state.components.length}</span></button>` +
    keys.map(k => `<button class="chip ${ui.cat === k ? 'active' : ''}" data-cat="${k}"><span class="dot" style="background:${cat(k).tint}">${illo(k, 26)}</span>${cat(k).short} <span class="count">${counts[k]}</span></button>`).join('');
  $$('#chips .chip').forEach(b => b.onclick = () => { ui.cat = b.dataset.cat; drawChips(); drawItems(); });
}

function filtered() {
  const q = ui.q.trim().toLowerCase();
  let list = state.components.filter(c => ui.cat === 'all' || c.category === ui.cat);
  if (q) list = list.filter(c => [c.name, c.partNumber, c.manufacturer, c.description, c.location, cat(c.category).label, ...(c.specs || []).map(s => s.k + ' ' + s.v)]
    .join(' ').toLowerCase().includes(q));
  const by = {
    updated: (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0),
    name: (a, b) => a.name.localeCompare(b.name, 'he'),
    qty: (a, b) => a.quantity - b.quantity,
    cat: (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'he'),
  };
  return list.sort(by[ui.sort]);
}

function drawItems() {
  const list = filtered();
  const box = $('#items');
  if (!list.length) {
    box.innerHTML = `<div class="empty"><p>לא נמצאו רכיבים${ui.q ? ` עבור „${esc(ui.q)}”` : ''}.</p><button class="btn btn-soft" data-act="add">${I.plus} הוספת רכיב</button></div>`;
    return;
  }
  const srcIcon = c => c.source === 'photo' ? I.camera : c.source === 'aliexpress' ? I.cart : '';
  if (ui.view === 'list') {
    box.innerHTML = `<div class="list">${list.map(c => `
      <div class="lrow" data-id="${c.id}">
        <div class="thumb" style="background:${cat(c.category).tint}">${art(c)}</div>
        <div class="meta"><b>${esc(c.name)}</b><span>${esc(c.partNumber || cat(c.category).short)}${c.location ? ' · ' + esc(c.location) : ''}</span></div>
        ${stockBadge(c)}
        ${stepper(c)}
      </div>`).join('')}</div>`;
  } else {
    box.innerHTML = `<div class="grid">${list.map(c => `
      <article class="ccard" data-id="${c.id}">
        <div class="art" style="background:${cat(c.category).tint}">${art(c)}${stockBadge(c)}${srcIcon(c) ? `<span class="src">${srcIcon(c)}</span>` : ''}</div>
        <div class="body">
          <h3>${esc(c.name)}</h3>
          ${c.partNumber ? `<div class="pn">${esc(c.partNumber)}</div>` : ''}
          <div class="foot">${c.location ? `<span class="badge badge-loc">${esc(c.location)}</span>` : `<span class="muted" style="font-size:13px">${cat(c.category).short}</span>`}${stepper(c)}</div>
        </div>
      </article>`).join('')}</div>`;
  }
  $$('[data-id]', box).forEach(el => el.onclick = e => {
    if (e.target.closest('.stepper')) return;
    location.hash = `#/c/${el.dataset.id}`;
  });
  bindSteppers(box);
}

function stepper(c) {
  return `<div class="stepper" data-sid="${c.id}"><button data-d="1" aria-label="הוסף">+</button><b>${c.quantity}</b><button data-d="-1" aria-label="הפחת">−</button></div>`;
}
function bindSteppers(root, after) {
  $$('.stepper[data-sid]', root).forEach(s => {
    $$('button', s).forEach(b => b.onclick = e => {
      e.stopPropagation();
      const c = comp(s.dataset.sid);
      c.quantity = Math.max(0, c.quantity + num(b.dataset.d));
      c.updatedAt = Date.now();
      $('b', s).textContent = c.quantity;
      persist();
      after?.(c);
    });
  });
}

// ================= component detail =================
function viewComponent(id) {
  const c = comp(id);
  if (!c) { location.hash = '#/'; return; }
  const used = state.projects.filter(p => p.items.some(i => i.componentId === id));
  const k = cat(c.category);
  const dsUrl = `https://www.google.com/search?q=${encodeURIComponent((c.partNumber || c.name) + ' datasheet')}`;
  $('#main').innerHTML = `
    <a class="back" href="#/">${I.back} חזרה למלאי</a>
    <div class="detail">
      <div>
        <div class="detail-art" style="background:${k.tint}">${art(c)}</div>
        <div class="actions-row" style="margin-top:12px">
          <button class="btn btn-ghost btn-sm" id="photo">${I.camera} ${c.image ? 'החלף תמונה' : 'הוסף תמונה'}</button>
          ${c.image ? `<button class="btn btn-ghost btn-sm" id="rmphoto">${I.image} חזרה לאילוסטרציה</button>` : ''}
        </div>
      </div>
      <div>
        <div class="title-row"><span class="cat-pill" style="background:${k.tint};color:${k.ink}">${k.label}</span>${stockBadge(c)}</div>
        <h1 class="page-title" style="font-size:28px;line-height:1.25">${esc(c.name)}</h1>
        ${c.partNumber ? `<div class="pn muted ltr" style="text-align:right;font-weight:700;margin-top:4px">${esc(c.partNumber)}${c.manufacturer ? ' · ' + esc(c.manufacturer) : ''}</div>` : ''}
        ${c.description ? `<p class="desc">${esc(c.description)}</p>` : ''}

        <div class="panel" style="margin-top:16px">
          <div class="qty-big">
            <div><div class="muted" style="font-weight:700;font-size:14px">במלאי</div><div class="num" id="qnum">${c.quantity} <small>${esc(c.unit || 'יח׳')}</small></div></div>
            <div class="stepper lg" data-sid="${c.id}"><button data-d="1">+</button><b>${c.quantity}</b><button data-d="-1">−</button></div>
          </div>
        </div>

        <div class="panel">
          <h3>${I.doc} פרטים</h3>
          <dl class="kv">
            <dt>מיקום</dt><dd>${esc(c.location) || '<span class="muted">לא הוגדר</span>'}</dd>
            ${c.minQty ? `<dt>התראת מלאי</dt><dd>מתחת ל-${c.minQty}</dd>` : ''}
            ${c.price ? `<dt>מחיר</dt><dd>${esc(c.price)}</dd>` : ''}
            ${(c.specs || []).map(s => `<dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd>`).join('')}
            <dt>נוסף</dt><dd>${new Date(c.createdAt || Date.now()).toLocaleDateString('he-IL')}${c.source === 'aliexpress' ? ' · מעליאקספרס' : c.source === 'photo' ? ' · זוהה מתמונה' : ''}</dd>
          </dl>
          ${c.notes ? `<p class="desc" style="margin-top:12px">${esc(c.notes)}</p>` : ''}
          <div class="actions-row" style="margin-top:14px">
            ${c.link && !(c.orders || []).some(o => o.url === c.link) ? `<a class="btn btn-soft btn-sm" href="${esc(c.link)}" target="_blank" rel="noopener">${I.cart} לעמוד המוצר</a>` : ''}
            ${(c.orders || []).map(o => `<a class="btn btn-soft btn-sm" href="${esc(o.url)}" target="_blank" rel="noopener">${I.cart} הזמנה מ-${o.date ? new Date(o.date).toLocaleDateString('he-IL') : esc(String(o.id).slice(-6))}${o.qty ? ` (${o.qty})` : ''}</a>`).join('')}
            ${c.datasheet ? `<a class="btn btn-ghost btn-sm" href="${esc(c.datasheet)}" target="_blank" rel="noopener">${I.doc} דאטה-שיט</a>` : `<a class="btn btn-ghost btn-sm" href="${dsUrl}" target="_blank" rel="noopener">${I.doc} חיפוש דאטה-שיט</a>`}
          </div>
        </div>

        <div class="panel">
          <h3>${I.projects} בפרויקטים</h3>
          ${used.length ? used.map(p => { const it = p.items.find(i => i.componentId === id); return `<a class="pitem" href="#/p/${p.id}" style="text-decoration:none;color:inherit"><div class="meta"><b>${esc(p.name)}</b><span>צריך ${it.qty} · ${statusLabel(p.status)}</span></div></a>`; }).join('') : `<p class="muted" style="margin:0">הרכיב עוד לא משויך לאף פרויקט.</p>`}
        </div>

        <div class="actions-row" style="margin-top:16px">
          <button class="btn btn-primary" id="edit">${I.edit} עריכה</button>
          <button class="btn btn-danger" id="del">${I.trash} מחיקה</button>
        </div>
      </div>
    </div>`;
  bindSteppers($('#main'), c2 => { $('#qnum').innerHTML = `${c2.quantity} <small>${esc(c2.unit || 'יח׳')}</small>`; });
  $('#edit').onclick = () => openComponentForm(c, { onSaved: () => viewComponent(id) });
  $('#del').onclick = () => confirmDialog({ title: `למחוק את „${c.name}”?`, body: used.length ? `הרכיב יוסר גם מ-${used.length} פרויקטים.` : 'אפשר לבטל מיד אחרי המחיקה.', ok: 'מחק', danger: true })
    .then(yes => { if (yes) deleteComponent(id); });
  $('#photo').onclick = () => pickImage(async file => {
    c.image = await resizeImage(file, 420, .82); c.updatedAt = Date.now(); persist(); viewComponent(id);
  });
  if ($('#rmphoto')) $('#rmphoto').onclick = () => { delete c.image; persist(); viewComponent(id); };
}

function deleteComponent(id) {
  const c = comp(id);
  const idx = state.components.indexOf(c);
  const snapshot = state.projects.map(p => ({ id: p.id, items: [...p.items] }));
  state.components.splice(idx, 1);
  state.projects.forEach(p => p.items = p.items.filter(i => i.componentId !== id));
  persist();
  location.hash = '#/';
  toast(`„${c.name}” נמחק`, 'בטל', () => {
    state.components.splice(idx, 0, c);
    snapshot.forEach(s => { const p = proj(s.id); if (p) p.items = s.items; });
    persist(); route();
  });
}

// ================= sheets =================
let sheetCleanup = null;
function openSheet(html, { wide = false } = {}) {
  closeSheet(true);
  const root = $('#sheet-root');
  root.innerHTML = `<div class="overlay"></div><div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  $('.overlay', root).onclick = () => closeSheet();
  $$('[data-close]', root).forEach(b => b.onclick = () => closeSheet());
  const onKey = e => { if (e.key === 'Escape') closeSheet(); };
  document.addEventListener('keydown', onKey);
  sheetCleanup = () => document.removeEventListener('keydown', onKey);
  document.body.style.overflow = 'hidden';
  return $('.sheet', root);
}
function closeSheet(silent) {
  const root = $('#sheet-root');
  if (!root.innerHTML) return;
  root.innerHTML = '';
  sheetCleanup?.(); sheetCleanup = null;
  document.body.style.overflow = '';
}
const sheetHead = (title) => `<div class="sheet-head"><h2>${title}</h2><button class="icon-btn" data-close aria-label="סגירה">${I.x}</button></div>`;
const rebindClose = sheet => $$('[data-close]', sheet).forEach(b => b.onclick = () => closeSheet());

function confirmDialog({ title, body = '', ok = 'אישור', cancel = 'ביטול', danger = false, alt = null }) {
  return new Promise(resolve => {
    const s = openSheet(`<div class="confirm"><h3>${title}</h3>${body ? `<p>${body}</p>` : ''}</div>
      <div class="sheet-actions" style="position:static;flex-wrap:wrap">
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-r="ok">${ok}</button>
        ${alt ? `<button class="btn btn-soft" data-r="alt">${alt}</button>` : ''}
        <button class="btn btn-ghost" data-r="no">${cancel}</button>
      </div>`);
    $$('[data-r]', s).forEach(b => b.onclick = () => { closeSheet(); resolve(b.dataset.r === 'ok' ? true : b.dataset.r === 'alt' ? 'alt' : false); });
    $('.overlay').onclick = () => { closeSheet(); resolve(false); };
  });
}

function toast(msg, actionLabel, action) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button>${actionLabel}</button>` : ''}`;
  $('#toast-root').appendChild(t);
  if (actionLabel) $('button', t).onclick = () => { action(); t.remove(); };
  setTimeout(() => t.remove(), actionLabel ? 5500 : 2600);
}

// ================= images =================
function pickImage(cb, { capture = false } = {}) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  if (capture) inp.setAttribute('capture', 'environment');
  inp.onchange = () => inp.files[0] && cb(inp.files[0]);
  inp.click();
}
function resizeImage(fileOrUrl, max = 1400, q = .85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      resolve(cv.toDataURL('image/jpeg', q));
      if (typeof fileOrUrl !== 'string') URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error('תמונה לא נתמכת'));
    img.src = typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
  });
}

// ================= add component =================
function openAddMenu() {
  const s = openSheet(`${sheetHead('הוספת רכיב')}
    <div class="add-options">
      <button class="add-opt" data-m="photo"><span class="ic" style="background:#E3EFEA;color:#1F5F55">${I.camera}</span><span><b>צילום רכיב או מק״ט<span class="ai-tag">AI</span></b><span>מצלמים את הרכיב, השקית או התווית — Claude מזהה ומציע פרטים.</span></span></button>
      <button class="add-opt" data-m="ali"><span class="ic" style="background:#F6E7DC;color:#C8794A">${I.cart}</span><span><b>קישור מעליאקספרס<span class="ai-tag">AI</span></b><span>מדביקים קישור למוצר (או צילום מסך), בוחרים דגם וכמות.</span></span></button>
      <button class="add-opt" data-m="manual"><span class="ic" style="background:#ECE7F4;color:#5B4A8B">${I.edit}</span><span><b>הוספה ידנית</b><span>ממלאים שם, קטגוריה וכמות — כל השאר אופציונלי.</span></span></button>
    </div>`);
  $$('[data-m]', s).forEach(b => b.onclick = () => {
    const m = b.dataset.m;
    if (m === 'manual') openComponentForm(null);
    if (m === 'photo') openPhotoFlow();
    if (m === 'ali') openAliFlow();
  });
}

function emptyComponent() {
  return { name: '', category: 'mcu', partNumber: '', manufacturer: '', description: '', specs: [], quantity: 1, unit: 'יח׳', location: '', minQty: 0, link: '', datasheet: '', orders: [], price: '', notes: '', image: '' };
}

function openComponentForm(existing, { prefill = null, onSaved = null, title = null, source = 'manual' } = {}) {
  const c = { ...emptyComponent(), ...(existing || {}), ...(prefill || {}) };
  c.specs = (c.specs || []).map(s => ({ ...s }));
  const locations = [...new Set(state.components.map(x => x.location).filter(Boolean))];
  const s = openSheet(`${sheetHead(title || (existing ? 'עריכת רכיב' : 'רכיב חדש'))}
    <form class="form" id="cform" autocomplete="off">
      <div class="photo-pick">
        <div class="ph" id="ph" style="background:${cat(c.category).tint}">${art(c)}</div>
        <div class="actions-row"><button type="button" class="btn btn-ghost btn-sm" id="setimg">${I.camera} תמונה</button>${c.image ? `<button type="button" class="btn btn-ghost btn-sm" id="clrimg">${I.x} הסר</button>` : ''}</div>
      </div>
      <div class="field"><label for="f-name">שם הרכיב *</label><input class="input" id="f-name" required value="${esc(c.name)}" placeholder="למשל: חיישן טמפרטורה ולחות DHT22"></div>
      <div class="field"><label>קטגוריה</label><div class="cat-picker" id="catp">${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="cat-opt ${c.category === k ? 'active' : ''}" data-k="${k}">${illo(k, 44)}${v.short}</button>`).join('')}</div></div>
      <div class="row2">
        <div class="field"><label for="f-qty">כמות</label><div class="stepper lg" style="width:100%;justify-content:space-between"><button type="button" data-q="1">+</button><input id="f-qty" type="number" inputmode="numeric" min="0" value="${c.quantity}"><button type="button" data-q="-1">−</button></div></div>
        <div class="field"><label for="f-loc">מיקום אחסון</label><input class="input" id="f-loc" list="locs" value="${esc(c.location)}" placeholder="קופסה 2, מגירה A…"><datalist id="locs">${locations.map(l => `<option value="${esc(l)}">`).join('')}</datalist></div>
      </div>
      <div class="row2">
        <div class="field"><label for="f-pn">מק״ט / דגם</label><input class="input ltr" id="f-pn" value="${esc(c.partNumber)}" placeholder="ESP32-WROOM-32"></div>
        <div class="field"><label for="f-man">יצרן</label><input class="input ltr" id="f-man" value="${esc(c.manufacturer)}" placeholder="Espressif"></div>
      </div>
      <div class="field"><label for="f-desc">תיאור קצר</label><textarea class="textarea" id="f-desc" rows="2" placeholder="למה הרכיב משמש">${esc(c.description)}</textarea></div>
      <div class="field"><label>מפרט טכני</label><div class="specs-edit" id="specs"></div>
        <button type="button" class="btn btn-ghost btn-sm" id="addspec" style="margin-top:8px">${I.plus} שורת מפרט</button></div>
      <div class="row2">
        <div class="field"><label for="f-min">התראה כשנשאר</label><input class="input" id="f-min" type="number" inputmode="numeric" min="0" value="${c.minQty || ''}" placeholder="0"><div class="hint">יסומן כ„מלאי נמוך”</div></div>
        <div class="field"><label for="f-price">מחיר</label><input class="input" id="f-price" value="${esc(c.price)}" placeholder="₪ / $"></div>
      </div>
      <div class="field"><label for="f-link">קישור לרכישה</label><input class="input ltr" id="f-link" type="url" value="${esc(c.link)}" placeholder="https://"></div>
      <div class="field"><label for="f-ds">קישור לדאטה-שיט</label><input class="input ltr" id="f-ds" type="url" value="${esc(c.datasheet || '')}" placeholder="https://"></div>
      <div class="field"><label for="f-notes">הערות</label><textarea class="textarea" id="f-notes" rows="2" placeholder="פינים מולחמים? עובד ב-3.3V בלבד?">${esc(c.notes)}</textarea></div>
      <div class="sheet-actions"><button type="submit" class="btn btn-primary">${I.check} ${existing ? 'שמירה' : 'הוספה למלאי'}</button><button type="button" class="btn btn-ghost" data-close>ביטול</button></div>
    </form>`);
  rebindClose(s);

  const drawSpecs = () => {
    $('#specs', s).innerHTML = c.specs.map((sp, i) => `<div class="spec-row"><input class="input" data-i="${i}" data-f="k" value="${esc(sp.k)}" placeholder="תכונה"><input class="input" data-i="${i}" data-f="v" value="${esc(sp.v)}" placeholder="ערך"><button type="button" data-rm="${i}" aria-label="הסר">${I.x}</button></div>`).join('');
    $$('#specs input', s).forEach(inp => inp.oninput = () => c.specs[inp.dataset.i][inp.dataset.f] = inp.value);
    $$('#specs [data-rm]', s).forEach(b => b.onclick = () => { c.specs.splice(+b.dataset.rm, 1); drawSpecs(); });
  };
  drawSpecs();
  $('#addspec', s).onclick = () => { c.specs.push({ k: '', v: '' }); drawSpecs(); $$('#specs input', s).at(-2)?.focus(); };
  $$('#catp .cat-opt', s).forEach(b => b.onclick = () => {
    c.category = b.dataset.k;
    $$('#catp .cat-opt', s).forEach(x => x.classList.toggle('active', x === b));
    if (!c.image) { $('#ph', s).style.background = cat(c.category).tint; $('#ph', s).innerHTML = illo(c.category); }
  });
  $$('[data-q]', s).forEach(b => b.onclick = () => { const f = $('#f-qty', s); f.value = Math.max(0, num(f.value) + num(b.dataset.q)); });
  $('#setimg', s).onclick = () => pickImage(async f => { c.image = await resizeImage(f, 420, .82); $('#ph', s).innerHTML = art(c); });
  if ($('#clrimg', s)) $('#clrimg', s).onclick = () => { c.image = ''; $('#ph', s).innerHTML = illo(c.category); };

  $('#cform', s).onsubmit = async e => {
    e.preventDefault();
    const data = {
      ...c,
      name: $('#f-name', s).value.trim(),
      quantity: Math.max(0, num($('#f-qty', s).value)),
      location: $('#f-loc', s).value.trim(),
      partNumber: $('#f-pn', s).value.trim(),
      manufacturer: $('#f-man', s).value.trim(),
      description: $('#f-desc', s).value.trim(),
      minQty: Math.max(0, num($('#f-min', s).value)),
      price: $('#f-price', s).value.trim(),
      link: $('#f-link', s).value.trim(),
      datasheet: $('#f-ds', s).value.trim(),
      notes: $('#f-notes', s).value.trim(),
      specs: c.specs.filter(sp => sp.k.trim() || sp.v.trim()),
    };
    if (!data.name) return $('#f-name', s).focus();
    if (existing) {
      Object.assign(existing, data, { updatedAt: Date.now() });
      persist(); closeSheet(); toast('נשמר');
      onSaved ? onSaved(existing) : route();
    } else {
      const saved = await addComponent(data, source);
      if (saved) { closeSheet(); onSaved ? onSaved(saved) : afterAdd(saved); }
    }
  };
}

async function addComponent(data, source = 'manual') {
  const dup = state.components.find(x => (data.partNumber && norm(x.partNumber) === norm(data.partNumber)) || norm(x.name) === norm(data.name));
  if (dup) {
    const r = await confirmDialog({
      title: 'הרכיב כבר קיים במלאי',
      body: `יש לך כבר „${esc(dup.name)}” (${dup.quantity} ${esc(dup.unit || 'יח׳')}). להוסיף ${data.quantity} לכמות הקיימת?`,
      ok: `הוסף לכמות (${dup.quantity + data.quantity})`, alt: 'צור רכיב נפרד', cancel: 'ביטול',
    });
    if (r === true) {
      dup.quantity += data.quantity;
      if (!dup.link && data.link) dup.link = data.link;
      if (!dup.image && data.image) dup.image = data.image;
      dup.updatedAt = Date.now(); persist();
      toast(`עודכן: ${dup.name} · ${dup.quantity}`);
      return dup;
    }
    if (r !== 'alt') return null;
  }
  const c = { ...emptyComponent(), ...data, id: uid(), source, createdAt: Date.now(), updatedAt: Date.now() };
  delete c.confidence;
  if (!CATEGORIES[c.category]) c.category = 'other';
  state.components.unshift(c);
  persist();
  toast(`נוסף למלאי: ${c.name}`);
  return c;
}
function afterAdd() { if (location.hash === '' || location.hash === '#/') route(); else location.hash = '#/'; }

// ---------- AI helpers ----------
function needKey(then) {
  if (settings.apiKey) return then();
  const s = openSheet(`${sheetHead('חיבור ל-Claude')}
    <div class="thinking" style="padding:6px 0 14px">${scenes.ai}<b>צריך מפתח API כדי להשתמש ב-AI</b>
    <span>המפתח נשמר רק בדפדפן הזה ונשלח ישירות ל-Anthropic. אפשר ליצור מפתח ב-console.anthropic.com</span></div>
    <div class="form">
      <div class="field"><label for="k">מפתח API</label><input class="input ltr" id="k" type="password" placeholder="sk-ant-..." autocomplete="off"></div>
      <div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="savek">${I.key} שמור והמשך</button><button class="btn btn-ghost" data-close>ביטול</button></div>
    </div>`);
  rebindClose(s);
  $('#savek', s).onclick = () => { const v = $('#k', s).value.trim(); if (!v) return; settings.apiKey = v; then(); };
}
const thinkingHTML = (title, sub) => `<div class="thinking">${scenes.ai}<b>${title}</b><span>${sub}</span><div class="dots"><i></i><i></i><i></i></div></div>`;
const errNote = e => `<div class="note err">${I.alert}<span>${esc(e instanceof AIError ? e.message : 'משהו השתבש: ' + (e.message || e))}</span></div>`;

// ---------- photo flow ----------
function openPhotoFlow() {
  needKey(() => photoStep());
}
function photoStep(img = null, hint = '') {
  const s = openSheet(`${sheetHead('זיהוי רכיב מתמונה')}
    <div class="form">
      <div class="drop ${img ? 'has-img' : ''}" id="drop">${img ? `<img src="${img}" alt="">` : `${I.camera.replace('<svg', '<svg class="big"')}<b>צלם את הרכיב או את התווית</b><span>אפשר גם כמה רכיבים יחד — Claude יפריד ביניהם</span>`}</div>
      <div class="actions-row"><button class="btn btn-ghost btn-sm" id="cam" style="flex:1">${I.camera} מצלמה</button><button class="btn btn-ghost btn-sm" id="gal" style="flex:1">${I.image} מהגלריה</button></div>
      <div class="field"><label for="hint">הערה ל-Claude (לא חובה)</label><input class="input" id="hint" value="${esc(hint)}" placeholder="למשל: יש בשקית 10 יחידות"></div>
      <div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="go" ${img ? '' : 'disabled'}>${I.sparkles} זהה עם Claude</button></div>
    </div>`);
  rebindClose(s);
  const take = capture => pickImage(async f => photoStep(await resizeImage(f, 1400, .85), $('#hint', s).value), { capture });
  $('#cam', s).onclick = () => take(true);
  $('#gal', s).onclick = () => take(false);
  $('#drop', s).onclick = () => take(false);
  $('#go', s).onclick = async () => {
    const h = $('#hint', s).value;
    const s2 = openSheet(sheetHead('מזהה…') + thinkingHTML('Claude מסתכל על התמונה', 'מזהה רכיבים, מק״טים ומפרט'));
    rebindClose(s2);
    try {
      const res = await identifyFromPhoto(img, h);
      const thumb = await resizeImage(img, 420, .82);
      showCandidates(res.components || [], res.note, thumb, 'photo', () => photoStep(img, h));
    } catch (e) {
      const s3 = openSheet(sheetHead('לא הצלחתי לזהות') + errNote(e) + `<div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="retry">נסה שוב</button><button class="btn btn-ghost" data-close>סגירה</button></div>`);
      rebindClose(s3); $('#retry', s3).onclick = () => photoStep(img, h);
    }
  };
}

function showCandidates(list, note, thumb, source, back) {
  if (!list.length) {
    const s = openSheet(sheetHead('לא זוהו רכיבים') + `<div class="note">${I.info}<span>${esc(note || 'נסה תמונה חדה יותר, קרובה יותר, או צלם את התווית עם המק״ט.')}</span></div><div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="b">צילום חדש</button><button class="btn btn-ghost" data-close>סגירה</button></div>`);
    rebindClose(s); $('#b', s).onclick = back; return;
  }
  const items = list.map(x => ({ ...emptyComponent(), ...x, specs: Array.isArray(x.specs) ? x.specs : [], quantity: Math.max(1, num(x.quantity, 1)), on: true, category: CATEGORIES[x.category] ? x.category : 'other' }));
  if (items.length === 1 && thumb) items[0].image = thumb;
  const draw = () => {
    const s = openSheet(`${sheetHead(items.length > 1 ? `זוהו ${items.length} רכיבים` : 'זה מה שזיהיתי')}
      ${note ? `<div class="note info" style="margin-bottom:12px">${I.info}<span>${esc(note)}</span></div>` : ''}
      <div class="form">${items.map((c, i) => `
        <div class="cand ${c.on ? 'on' : ''}" data-i="${i}">
          ${items.length > 1 ? `<button class="check" data-tog="${i}" aria-label="בחירה">${c.on ? I.check : ''}</button>` : ''}
          <div class="thumb" style="background:${cat(c.category).tint}">${c.image ? `<img src="${c.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:13px">` : illo(c.category, 50)}</div>
          <div class="info">
            <b>${esc(c.name)}</b>
            <p>${c.partNumber ? `<span class="ltr" style="font-weight:700">${esc(c.partNumber)}</span> · ` : ''}${esc(cat(c.category).short)}${c.confidence === 'low' ? ' · <span style="color:var(--amber);font-weight:700">זיהוי לא ודאי</span>' : ''}<br>${esc(c.description || '')}</p>
            <div class="ctrl">
              <div class="stepper"><button data-q="${i}" data-d="1">+</button><b>${c.quantity}</b><button data-q="${i}" data-d="-1">−</button></div>
              <button class="btn btn-ghost btn-sm" data-edit="${i}">${I.edit} עריכה</button>
            </div>
          </div>
        </div>`).join('')}
        <div class="field"><label for="loc">מיקום אחסון (לכולם)</label><input class="input" id="loc" placeholder="לא חובה"></div>
      </div>
      <div class="sheet-actions"><button class="btn btn-primary" id="addall">${I.check} הוסף ${items.filter(c => c.on).length > 1 ? items.filter(c => c.on).length + ' רכיבים' : 'למלאי'}</button><button class="btn btn-ghost" id="again">${I.camera} תמונה אחרת</button></div>`);
    rebindClose(s);
    $$('[data-tog]', s).forEach(b => b.onclick = () => { items[b.dataset.tog].on = !items[b.dataset.tog].on; draw(); });
    $$('[data-q]', s).forEach(b => b.onclick = () => { const c = items[b.dataset.q]; c.quantity = Math.max(1, c.quantity + num(b.dataset.d)); b.parentElement.querySelector('b').textContent = c.quantity; });
    $$('[data-edit]', s).forEach(b => b.onclick = () => {
      const i = +b.dataset.edit;
      openComponentForm(null, { prefill: { ...items[i], location: $('#loc', s).value }, title: 'עריכה לפני הוספה', source,
        onSaved: () => { items.splice(i, 1); items.length ? draw() : afterAdd(); } });
    });
    $('#again', s).onclick = back;
    $('#addall', s).onclick = async () => {
      const loc = $('#loc', s).value.trim();
      const chosen = items.filter(c => c.on);
      for (const c of chosen) { const { on, ...data } = c; if (loc) data.location = loc; await addComponent(data, source); }
      closeSheet(); afterAdd();
    };
  };
  draw();
}

// ---------- AliExpress flow ----------
function openAliFlow() { needKey(() => aliStep()); }
function aliStep(url = '', shot = null) {
  const s = openSheet(`${sheetHead('הוספה מעליאקספרס')}
    <div class="form">
      <div class="field"><label for="url">קישור למוצר</label>
        <div style="display:flex;gap:8px"><input class="input ltr" id="url" type="url" inputmode="url" value="${esc(url)}" placeholder="https://aliexpress.com/item/…"><button class="icon-btn" id="paste" style="height:48px;width:48px" aria-label="הדבקה">${I.paste}</button></div>
        <div class="hint">אפשר גם קישור מקוצר מהאפליקציה (a.aliexpress.com/…)</div></div>
      <div class="or">או / וגם</div>
      <div class="drop ${shot ? 'has-img' : ''}" id="drop">${shot ? `<img src="${shot}" alt="">` : `${I.image.replace('<svg', '<svg class="big"')}<b>צילום מסך של המוצר או ההזמנה</b><span>מומלץ כשהעמוד לא נטען — אם רואים בו את הדגם שנבחר, Claude יזהה גם אותו</span>`}</div>
      <div class="sheet-actions" style="position:static"><button class="btn btn-copper" id="go">${I.sparkles} קרא את המוצר</button></div>
    </div>`);
  rebindClose(s);
  $('#paste', s).onclick = async () => { try { $('#url', s).value = (await navigator.clipboard.readText()).trim(); } catch { $('#url', s).focus(); } };
  $('#drop', s).onclick = () => pickImage(async f => aliStep($('#url', s).value, await resizeImage(f, 1600, .85)));
  const onPaste = async e => {
    const file = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
    if (file) { e.preventDefault(); document.removeEventListener('paste', onPaste); aliStep($('#url', s)?.value || url, await resizeImage(file, 1600, .85)); }
  };
  document.addEventListener('paste', onPaste);
  $('#go', s).onclick = async () => {
    document.removeEventListener('paste', onPaste);
    const u = ($('#url', s).value.match(/https?:\/\/\S+/) || [''])[0];
    if (!u && !shot) { $('#url', s).focus(); return toast('הדבק קישור או צרף צילום מסך'); }
    const s2 = openSheet(sheetHead('קורא את המוצר…') + thinkingHTML(u ? 'Claude נכנס לעמוד המוצר' : 'Claude קורא את צילום המסך', 'מאתר את שם המוצר והדגמים שאפשר לבחור (עד דקה)'));
    rebindClose(s2);
    try {
      const res = await readAliExpress({ url: u, screenshot: shot });
      if (!res.found && !(res.variants || []).length && !res.title) throw new AIError(res.note || 'לא הצלחתי לקרוא את העמוד.');
      aliResult(res, u, shot);
    } catch (e) {
      const s3 = openSheet(sheetHead('לא הצלחתי לקרוא את המוצר') + errNote(e) +
        `<div class="note info" style="margin-top:10px">${I.info}<span>עליאקספרס חוסמת לפעמים גישה אוטומטית. צילום מסך של עמוד המוצר (עם הדגם שבחרת) עובד כמעט תמיד.</span></div>
        <div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="b">${I.image} נסה עם צילום מסך</button><button class="btn btn-ghost" id="m">הוספה ידנית</button></div>`);
      rebindClose(s3);
      $('#b', s3).onclick = () => aliStep(u, shot);
      $('#m', s3).onclick = () => openComponentForm(null, { prefill: { link: u }, source: 'aliexpress' });
    }
  };
}

function aliResult(res, url, shot) {
  const variants = (res.variants || []).filter(v => v && v.label);
  let sel = Number.isInteger(res.selectedVariantIndex) && variants[res.selectedVariantIndex] ? res.selectedVariantIndex : (variants.length === 1 ? 0 : -1);
  let packs = Math.max(1, num(res.orderedQuantity, 1));
  const category = CATEGORIES[res.category] ? res.category : 'other';
  const s = openSheet(`${sheetHead('בחר מה קנית')}
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px">
      <div class="thumb" style="width:64px;height:64px;border-radius:16px;display:grid;place-items:center;background:${cat(category).tint};flex-shrink:0">${illo(category, 58)}</div>
      <div><b style="font-family:var(--display);font-size:17px;font-weight:600;line-height:1.3;display:block">${esc(res.title || 'מוצר מעליאקספרס')}</b><span class="muted" style="font-size:14px">${esc(cat(category).label)}</span></div>
    </div>
    ${res.description ? `<p class="desc" style="margin:0 0 14px;font-size:15px">${esc(res.description)}</p>` : ''}
    ${res.note ? `<div class="note info" style="margin-bottom:12px">${I.info}<span>${esc(res.note)}</span></div>` : ''}
    <div class="form">
      ${variants.length ? `<div class="field"><label>הדגם שקנית</label><div style="display:grid;gap:8px" id="vars">${variants.map((v, i) => `
        <button type="button" class="variant ${i === sel ? 'on' : ''}" data-v="${i}"><span class="radio"></span><span class="vt"><b>${esc(v.label)}</b>${v.partNumber || (v.unitsPerPack > 1) ? `<small>${v.partNumber ? esc(v.partNumber) : ''}${v.partNumber && v.unitsPerPack > 1 ? ' · ' : ''}${v.unitsPerPack > 1 ? `חבילה של ${v.unitsPerPack}` : ''}</small>` : ''}</span>${v.price ? `<span class="price">${esc(v.price)}</span>` : ''}</button>`).join('')}</div></div>` : ''}
      <div class="row2">
        <div class="field"><label>כמה ${variants.some(v => v.unitsPerPack > 1) ? 'חבילות' : 'יחידות'} הזמנת</label><div class="stepper lg" style="width:100%;justify-content:space-between"><button type="button" data-p="1">+</button><input id="packs" type="number" min="1" value="${packs}"><button type="button" data-p="-1">−</button></div></div>
        <div class="field"><label for="loc">מיקום אחסון</label><input class="input" id="loc" placeholder="לא חובה"></div>
      </div>
      <div class="note info" id="total"></div>
      <div class="sheet-actions"><button class="btn btn-primary" id="add">${I.check} הוסף למלאי</button><button class="btn btn-ghost" id="edit">${I.edit} עריכה לפני</button></div>
    </div>`);
  rebindClose(s);
  const upp = () => Math.max(1, num(variants[sel]?.unitsPerPack, 1));
  const drawTotal = () => { $('#total', s).innerHTML = `${I.box}<span>יתווספו <b>${packs * upp()}</b> יחידות למלאי${sel < 0 && variants.length ? ' · בחר דגם' : ''}</span>`; };
  drawTotal();
  $$('[data-v]', s).forEach(b => b.onclick = () => { sel = +b.dataset.v; $$('[data-v]', s).forEach(x => x.classList.toggle('on', x === b)); drawTotal(); });
  $$('[data-p]', s).forEach(b => b.onclick = () => { packs = Math.max(1, packs + num(b.dataset.p)); $('#packs', s).value = packs; drawTotal(); });
  $('#packs', s).oninput = e => { packs = Math.max(1, num(e.target.value, 1)); drawTotal(); };
  const build = async () => {
    const v = variants[sel] || {};
    const specs = [...(res.specs || []), ...(v.specs || [])].filter(x => x && x.k);
    const seen = new Set();
    return {
      name: res.title || v.label || 'מוצר מעליאקספרס',
      category, manufacturer: res.manufacturer || '', description: res.description || '',
      partNumber: v.partNumber || '',
      specs: [...(v.label ? [{ k: 'דגם', v: v.label }] : []), ...specs].filter(x => !seen.has(x.k) && seen.add(x.k)),
      quantity: packs * upp(), price: v.price || '', link: url || '', location: $('#loc', s).value.trim(),
      image: shot ? await resizeImage(shot, 420, .8) : '',
    };
  };
  $('#add', s).onclick = async () => {
    if (variants.length > 1 && sel < 0) return toast('בחר את הדגם שקנית');
    const saved = await addComponent(await build(), 'aliexpress');
    if (saved) { closeSheet(); afterAdd(); }
  };
  $('#edit', s).onclick = async () => openComponentForm(null, { prefill: await build(), source: 'aliexpress', title: 'עריכה לפני הוספה' });
}

// ================= projects =================
const STATUSES = { idea: 'רעיון', plan: 'בתכנון', work: 'בעבודה', done: 'הושלם' };
const statusLabel = s => STATUSES[s] || STATUSES.idea;
const ACCENTS = ['#1F5F55', '#C8794A', '#5B4A8B', '#2F5D8A', '#A24B32', '#5D7A26'];

function projectCoverage(p) {
  let need = 0, have = 0;
  p.items.forEach(it => { const c = comp(it.componentId); need += it.qty; have += Math.min(it.qty, c ? c.quantity : 0); });
  (p.missing || []).forEach(m => need += Math.max(1, m.qty || 1));
  return need ? Math.round(have / need * 100) : 0;
}

function viewProjects() {
  const main = $('#main');
  if (!state.projects.length) {
    main.innerHTML = `${mobileTop('פרויקטים')}
      <div class="empty">${scenes.emptyProjects}
        <h3>עוד אין פרויקטים</h3>
        <p>תאר ל-Claude מה אתה רוצה לבנות — הוא יחפש במלאי שלך, יבחר רכיבים ויגיד מה חסר ואילו התאמות צריך. או בחר רכיבים בעצמך.</p>
        <button class="btn btn-primary" data-act="new-project">${I.sparkles} פרויקט חדש</button></div>`;
    return;
  }
  main.innerHTML = `${mobileTop('פרויקטים', `${state.projects.length} פרויקטים`, `<button class="btn btn-primary btn-sm" data-act="new-project">${I.plus} חדש</button>`)}
    <div class="pgrid">${state.projects.map(p => {
      const cov = projectCoverage(p);
      const thumbs = p.items.slice(0, 5).map(it => comp(it.componentId)).filter(Boolean);
      return `<article class="pcard" data-p="${p.id}" style="--accent:${p.color || ACCENTS[0]}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${esc(p.name)}</h3><span class="status st-${p.status || 'idea'}">${statusLabel(p.status)}</span></div>
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div class="thumbs">${thumbs.map(c => `<div style="background:${cat(c.category).tint}">${art(c)}</div>`).join('')}${p.items.length > 5 ? `<div class="more">+${p.items.length - 5}</div>` : ''}</div>
          <span class="muted" style="font-size:13px;font-weight:700">${p.items.length} רכיבים${(p.missing || []).length ? ` · <span style="color:var(--red)">${p.missing.length} חסרים</span>` : ''}</span>
        </div>
        <div><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:var(--ink-3);margin-bottom:5px"><span>זמינות רכיבים</span><span>${cov}%</span></div><div class="progress"><i style="width:${cov}%"></i></div></div>
      </article>`;
    }).join('')}</div>`;
  $$('[data-p]', main).forEach(el => el.onclick = () => location.hash = `#/p/${el.dataset.p}`);
}

const IDEAS = ['תחנת מזג אוויר עם תצוגה ושליחת נתונים ל-WiFi', 'השקיה אוטומטית לעציץ לפי לחות אדמה', 'רובוט קטן שנמנע ממכשולים', 'שעון חכם עם נורות LED שמשנות צבע', 'חיישן תנועה שמדליק תאורה בארון'];

function openNewProject(initial = {}) {
  let mode = initial.mode || 'ai';
  const picked = new Map(initial.picked || []);
  const draw = () => {
    const s = openSheet(`${sheetHead('פרויקט חדש')}
      <div class="mode-switch"><button class="${mode === 'ai' ? 'on' : ''}" data-mode="ai">${I.sparkles} תכנון עם AI</button><button class="${mode === 'manual' ? 'on' : ''}" data-mode="manual">${I.edit} בחירה ידנית</button></div>
      ${mode === 'ai' ? `
        <div class="form">
          <div class="field"><label for="prompt">מה אתה רוצה לבנות?</label>
            <textarea class="textarea" id="prompt" rows="5" placeholder="תאר את הפרויקט: מה הוא עושה, איך הוא מקבל מתח, איפה הוא יהיה, דרישות מיוחדות…">${esc(initial.prompt || '')}</textarea>
            <div class="prompt-ideas">${IDEAS.map(t => `<button type="button" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
          <div class="field"><label for="pname">שם הפרויקט (לא חובה)</label><input class="input" id="pname" value="${esc(initial.name || '')}" placeholder="Claude יציע שם אם תשאיר ריק"></div>
          <div class="note info">${I.info}<span>Claude יעבור על ${state.components.length} סוגי הרכיבים במלאי שלך, יבחר מה מתאים, ויכתוב מה חסר ואילו התאמות נדרשות.</span></div>
          <div class="sheet-actions"><button class="btn btn-primary" id="plan">${I.sparkles} תכנן את הפרויקט</button></div>
        </div>` : `
        <div class="form">
          <div class="field"><label for="pname">שם הפרויקט *</label><input class="input" id="pname" value="${esc(initial.name || '')}" placeholder="למשל: מנורת לילה חכמה"></div>
          <div class="field"><label for="pdesc">תיאור</label><textarea class="textarea" id="pdesc" rows="2" placeholder="על מה הפרויקט">${esc(initial.prompt || '')}</textarea></div>
          <div class="field"><label>רכיבים מהמלאי <span class="muted" id="pcount">(${picked.size} נבחרו)</span></label>
            <label class="search">${I.search}<input id="pq" type="search" placeholder="סינון רכיבים…" autocomplete="off"></label>
            <div class="pick-list" id="plist"></div></div>
          <div class="sheet-actions"><button class="btn btn-primary" id="create">${I.check} יצירת פרויקט</button></div>
        </div>`}`);
    rebindClose(s);
    const keep = () => { initial.prompt = $('#prompt', s)?.value ?? $('#pdesc', s)?.value ?? initial.prompt; initial.name = $('#pname', s)?.value ?? initial.name; };
    $$('[data-mode]', s).forEach(b => b.onclick = () => { keep(); mode = b.dataset.mode; draw(); });
    if (mode === 'ai') {
      $$('[data-idea]', s).forEach(b => b.onclick = () => { $('#prompt', s).value = b.dataset.idea; $('#prompt', s).focus(); });
      $('#plan', s).onclick = () => {
        keep();
        if (!initial.prompt?.trim()) return $('#prompt', s).focus();
        if (!state.components.length) return toast('המלאי ריק — הוסף רכיבים קודם');
        needKey(() => runPlan({ prompt: initial.prompt.trim(), name: (initial.name || '').trim() }));
      };
    } else {
      drawPickList(s, picked, '');
      $('#pq', s).oninput = e => drawPickList(s, picked, e.target.value);
      $('#create', s).onclick = () => {
        keep();
        const name = (initial.name || '').trim();
        if (!name) return $('#pname', s).focus();
        const p = newProject({ name, description: (initial.prompt || '').trim(), items: [...picked].map(([componentId, qty]) => ({ componentId, qty })) });
        closeSheet(); location.hash = `#/p/${p.id}`;
      };
    }
  };
  draw();
}

function drawPickList(s, picked, q) {
  const qq = q.trim().toLowerCase();
  const list = state.components.filter(c => !qq || (c.name + ' ' + (c.partNumber || '') + ' ' + cat(c.category).label).toLowerCase().includes(qq));
  $('#plist', s).innerHTML = list.length ? list.map(c => {
    const on = picked.has(c.id);
    return `<div class="pick ${on ? 'on' : ''}" data-c="${c.id}">
      <button type="button" class="check" data-t aria-label="בחירה" style="${on ? 'background:var(--pcb);border-color:var(--pcb);color:#fff' : ''}">${on ? I.check : ''}</button>
      <div class="thumb" style="background:${cat(c.category).tint}">${art(c)}</div>
      <div class="meta" data-t><b>${esc(c.name)}</b><span>במלאי: ${c.quantity}${c.partNumber ? ' · ' + esc(c.partNumber) : ''}</span></div>
      ${on ? `<div class="stepper"><button type="button" data-d="1">+</button><b>${picked.get(c.id)}</b><button type="button" data-d="-1">−</button></div>` : ''}
    </div>`;
  }).join('') : `<p class="muted" style="text-align:center">אין רכיבים תואמים</p>`;
  $$('#plist .pick', s).forEach(row => {
    const id = row.dataset.c;
    $$('[data-t]', row).forEach(t => t.onclick = () => { picked.has(id) ? picked.delete(id) : picked.set(id, 1); drawPickList(s, picked, q); const pc = $('#pcount', s); if (pc) pc.textContent = `(${picked.size} נבחרו)`; });
    $$('[data-d]', row).forEach(b => b.onclick = () => { const v = Math.max(1, picked.get(id) + num(b.dataset.d)); picked.set(id, v); $('.stepper b', row).textContent = v; });
  });
}

function newProject(data) {
  const p = { id: uid(), name: '', description: '', status: 'idea', items: [], missing: [], adaptations: [], steps: [], summary: '', prompt: '', color: ACCENTS[state.projects.length % ACCENTS.length], createdAt: Date.now(), ...data };
  state.projects.unshift(p);
  persist();
  return p;
}

async function runPlan({ prompt, name, project = null }) {
  const s = openSheet(sheetHead(project ? 'בודק פערים…' : 'מתכנן…') + thinkingHTML('Claude עובר על המלאי שלך', 'בוחר רכיבים, בודק התאמות מתח ותקשורת ומאתר פערים (עד דקה)'));
  rebindClose(s);
  try {
    const currentItems = project ? project.items.map(it => ({ id: it.componentId, qty: it.qty, name: comp(it.componentId)?.name })) : [];
    const plan = await planProject({ prompt, inventory: state.components, currentItems, projectName: name || project?.name || '' });
    plan.items = (plan.items || []).filter(it => comp(it.id)).map(it => ({ componentId: it.id, qty: Math.max(1, num(it.qty, 1)), role: it.role || '' }));
    plan.missing = (plan.missing || []).map(m => ({ ...m, id: uid(), qty: Math.max(1, num(m.qty, 1)) }));
    plan.adaptations = plan.adaptations || [];
    plan.steps = plan.steps || [];
    showPlan(plan, { prompt, name, project });
  } catch (e) {
    const s2 = openSheet(sheetHead('התכנון נכשל') + errNote(e) + `<div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="r">נסה שוב</button><button class="btn btn-ghost" data-close>סגירה</button></div>`);
    rebindClose(s2); $('#r', s2).onclick = () => runPlan({ prompt, name, project });
  }
}

const FEAS = {
  ready: { t: 'אפשר להתחיל לבנות', d: 'כל מה שצריך כבר נמצא במלאי שלך.', ic: I.check },
  almost: { t: 'כמעט הכל במלאי', d: 'חסרים כמה פריטים קטנים או התאמות.', ic: I.tool },
  missing: { t: 'חסרים רכיבים מרכזיים', d: 'צריך לרכוש כמה רכיבים לפני שמתחילים.', ic: I.cart },
};

function planBody(plan) {
  const f = FEAS[plan.feasibility] || (plan.missing.length ? FEAS.almost : FEAS.ready);
  const fk = FEAS[plan.feasibility] ? plan.feasibility : (plan.missing.length ? 'almost' : 'ready');
  return `
    <div class="feas ${fk}">${f.ic}<div><b>${f.t}</b><span>${f.d}</span></div></div>
    ${plan.summary ? `<p class="desc" style="margin:0 0 14px">${esc(plan.summary)}</p>` : ''}
    <div class="panel"><h3>${I.box} מהמלאי שלך <span class="muted" style="font-family:var(--font);font-size:14px">(${plan.items.length})</span></h3>
      ${plan.items.map(it => { const c = comp(it.componentId); const ok = c.quantity >= it.qty; return `
        <div class="pitem"><div class="thumb" style="background:${cat(c.category).tint}">${art(c)}</div>
        <div class="meta"><b>${esc(c.name)}</b><span>${esc(it.role || '')}</span></div>
        <span class="badge ${ok ? 'badge-ok' : 'badge-low'}">צריך ${it.qty} · יש ${c.quantity}</span></div>`; }).join('') || '<p class="muted" style="margin:0">לא נמצאו רכיבים מתאימים במלאי.</p>'}
    </div>
    ${plan.missing.length ? `<div class="panel"><h3>${I.cart} חסר לרכישה</h3>${plan.missing.map(m => `
      <div class="pitem"><div class="thumb missing-ic">${illo(m.category || 'other', 42)}</div>
      <div class="meta"><b>${esc(m.name)} × ${m.qty}</b><span>${esc(m.why || '')}</span></div></div>`).join('')}</div>` : ''}
    ${plan.adaptations.length ? `<div class="panel"><h3>${I.tool} התאמות חשובות</h3>${plan.adaptations.map(a => `
      <div class="adapt ${esc(a.severity || 'medium')}"><div><b>${esc(a.title)}</b><p>${esc(a.detail)}</p></div></div>`).join('')}</div>` : ''}
    ${plan.steps.length ? `<div class="panel"><h3>${I.steps} שלבי מימוש</h3><ol class="steps">${plan.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}`;
}

function showPlan(plan, { prompt, name, project }) {
  const s = openSheet(`${sheetHead(esc(project ? 'ניתוח מעודכן' : (name || plan.name || 'התוכנית')))}${planBody(plan)}
    <div class="sheet-actions"><button class="btn btn-primary" id="save">${I.check} ${project ? 'עדכן את הפרויקט' : 'שמור כפרויקט'}</button><button class="btn btn-ghost" id="redo">${I.edit} שנה תיאור</button></div>`, { wide: true });
  rebindClose(s);
  $('#redo', s).onclick = () => project ? editProject(project) : openNewProject({ mode: 'ai', prompt, name });
  $('#save', s).onclick = () => {
    if (project) {
      const merged = new Map(project.items.map(i => [i.componentId, i]));
      plan.items.forEach(i => merged.set(i.componentId, { ...(merged.get(i.componentId) || {}), ...i }));
      Object.assign(project, { items: [...merged.values()], missing: plan.missing, adaptations: plan.adaptations, steps: plan.steps, summary: plan.summary, feasibility: plan.feasibility });
      persist(); closeSheet(); viewProject(project.id); toast('הפרויקט עודכן');
    } else {
      const p = newProject({ name: name || plan.name || 'פרויקט חדש', description: prompt, prompt, status: 'plan', items: plan.items, missing: plan.missing, adaptations: plan.adaptations, steps: plan.steps, summary: plan.summary, feasibility: plan.feasibility });
      closeSheet(); location.hash = `#/p/${p.id}`; toast('הפרויקט נשמר');
    }
  };
}

function viewProject(id) {
  const p = proj(id);
  if (!p) { location.hash = '#/projects'; return; }
  const cov = projectCoverage(p);
  const short = p.items.filter(it => (comp(it.componentId)?.quantity || 0) < it.qty);
  const aliSearch = q => `https://www.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}`;
  $('#main').innerHTML = `
    <a class="back" href="#/projects">${I.back} כל הפרויקטים</a>
    <div class="panel" style="border-top:5px solid ${p.color || ACCENTS[0]}">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
        <div style="min-width:0"><h1 class="page-title" style="line-height:1.25">${esc(p.name)}</h1>
        ${p.description ? `<p class="desc" style="margin-top:6px">${esc(p.description)}</p>` : ''}</div>
        <button class="icon-btn" id="edit" aria-label="עריכה">${I.edit}</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 12px" id="stat">${Object.entries(STATUSES).map(([k, v]) => `<button class="status ${p.status === k ? 'st-' + k : ''}" data-s="${k}" style="border:0;${p.status === k ? '' : 'background:var(--paper-2);color:var(--ink-3)'}">${v}</button>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;color:var(--ink-3);margin-bottom:6px"><span>זמינות רכיבים</span><span>${cov}%</span></div>
      <div class="progress"><i style="width:${cov}%"></i></div>
      ${p.summary ? `<p class="desc" style="margin-top:12px;font-size:15px">${esc(p.summary)}</p>` : ''}
      <div class="actions-row" style="margin-top:14px">
        <button class="btn btn-soft btn-sm" id="reai">${I.sparkles} ${p.summary ? 'בדוק פערים מחדש' : 'ניתוח פערים עם AI'}</button>
        ${p.items.length ? `<button class="btn btn-ghost btn-sm" id="consume">${I.download} הורד מהמלאי</button>` : ''}
      </div>
    </div>

    <div class="section-head"><h2>רכיבים מהמלאי <span class="muted" style="font-size:15px">(${p.items.length})</span></h2><button class="btn btn-ghost btn-sm" id="additems">${I.plus} הוספה</button></div>
    <div class="panel">${p.items.length ? p.items.map((it, i) => { const c = comp(it.componentId); if (!c) return ''; const ok = c.quantity >= it.qty; return `
      <div class="pitem">
        <a class="thumb" href="#/c/${c.id}" style="background:${cat(c.category).tint}">${art(c)}</a>
        <a class="meta" href="#/c/${c.id}" style="text-decoration:none;color:inherit"><b>${esc(c.name)}</b><span>${esc(it.role || '')}${it.role ? ' · ' : ''}<span style="color:${ok ? 'var(--ok)' : 'var(--amber)'};font-weight:700">${ok ? `במלאי ${c.quantity}` : `יש ${c.quantity}, חסרים ${it.qty - c.quantity}`}</span></span></a>
        <div class="stepper" data-ii="${i}"><button data-d="1">+</button><b>${it.qty}</b><button data-d="-1">−</button></div>
        <button class="x" data-rm="${i}" aria-label="הסר">${I.x}</button>
      </div>`; }).join('') : `<p class="muted" style="margin:0">עוד לא נבחרו רכיבים.</p>`}</div>

    <div class="section-head"><h2>חסר לרכישה ${short.length || (p.missing || []).length ? `<span class="muted" style="font-size:15px">(${(p.missing || []).length + short.length})</span>` : ''}</h2><button class="btn btn-ghost btn-sm" id="addmiss">${I.plus} פריט חסר</button></div>
    <div class="panel">${(p.missing || []).length || short.length ? `
      ${(p.missing || []).map((m, i) => `
        <div class="pitem">
          <div class="thumb missing-ic">${illo(m.category || 'other', 42)}</div>
          <div class="meta"><b>${esc(m.name)} × ${m.qty}</b><span>${esc(m.why || '')}</span></div>
          <a class="btn btn-ghost btn-sm" href="${aliSearch(m.searchQuery || m.name)}" target="_blank" rel="noopener" title="חיפוש בעליאקספרס">${I.search}</a>
          <button class="btn btn-soft btn-sm" data-bought="${i}">${I.check} קניתי</button>
          <button class="x" data-rmm="${i}" aria-label="הסר">${I.x}</button>
        </div>`).join('')}
      ${short.map(it => { const c = comp(it.componentId); return `<div class="pitem"><div class="thumb" style="background:${cat(c.category).tint}">${art(c)}</div><div class="meta"><b>${esc(c.name)} × ${it.qty - c.quantity}</b><span>השלמה למלאי הקיים</span></div>${c.link ? `<a class="btn btn-ghost btn-sm" href="${esc(c.link)}" target="_blank" rel="noopener">${I.cart}</a>` : `<a class="btn btn-ghost btn-sm" href="${aliSearch(c.partNumber || c.name)}" target="_blank" rel="noopener">${I.search}</a>`}</div>`; }).join('')}
    ` : `<p class="muted" style="margin:0">${p.items.length ? 'אין פערים — יש לך את כל מה שצריך 🎉' : 'אין פריטים חסרים.'}</p>`}</div>

    ${(p.adaptations || []).length ? `<div class="section-head"><h2>התאמות חשובות</h2></div><div class="panel">${p.adaptations.map((a, i) => `
      <div class="adapt ${esc(a.severity || 'medium')}"><div style="flex:1"><b>${esc(a.title)}</b><p>${esc(a.detail)}</p></div><button class="x" data-rma="${i}" aria-label="סמן כטופל" title="טופל" style="border:0;background:none;color:var(--ink-3)">${I.check}</button></div>`).join('')}</div>` : ''}

    ${(p.steps || []).length ? `<div class="section-head"><h2>שלבי מימוש</h2></div><div class="panel"><ol class="steps">${p.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}

    <div class="actions-row" style="margin-top:22px"><button class="btn btn-danger btn-sm" id="delp">${I.trash} מחיקת הפרויקט</button></div>`;

  const m = $('#main');
  $$('[data-s]', m).forEach(b => b.onclick = () => { p.status = b.dataset.s; persist(); viewProject(id); });
  $('#edit').onclick = () => editProject(p);
  $('#reai').onclick = () => needKey(() => runPlan({ prompt: p.prompt || p.description || p.name, name: p.name, project: p }));
  if ($('#consume')) $('#consume').onclick = async () => {
    const lines = p.items.map(it => { const c = comp(it.componentId); return c ? `${esc(c.name)}: −${Math.min(it.qty, c.quantity)}` : ''; }).filter(Boolean);
    const ok = await confirmDialog({ title: 'להוריד את הרכיבים מהמלאי?', body: `הכמויות יירדו לפי מה שהפרויקט צריך:<br><span style="font-size:14px">${lines.join('<br>')}</span>`, ok: 'הורד מהמלאי' });
    if (!ok) return;
    p.items.forEach(it => { const c = comp(it.componentId); if (c) { c.quantity = Math.max(0, c.quantity - it.qty); c.updatedAt = Date.now(); } });
    p.status = p.status === 'done' ? 'done' : 'work'; p.consumedAt = Date.now();
    persist(); viewProject(id); toast('המלאי עודכן');
  };
  $$('[data-ii]', m).forEach(st => $$('button', st).forEach(b => b.onclick = () => { const it = p.items[st.dataset.ii]; it.qty = Math.max(1, it.qty + num(b.dataset.d)); persist(); viewProject(id); }));
  $$('[data-rm]', m).forEach(b => b.onclick = () => { p.items.splice(+b.dataset.rm, 1); persist(); viewProject(id); });
  $$('[data-rmm]', m).forEach(b => b.onclick = () => { p.missing.splice(+b.dataset.rmm, 1); persist(); viewProject(id); });
  $$('[data-rma]', m).forEach(b => b.onclick = () => { p.adaptations.splice(+b.dataset.rma, 1); persist(); viewProject(id); toast('סומן כטופל'); });
  $$('[data-bought]', m).forEach(b => b.onclick = () => {
    const i = +b.dataset.bought, mi = p.missing[i];
    openComponentForm(null, { prefill: { name: mi.name, category: CATEGORIES[mi.category] ? mi.category : 'other', quantity: mi.qty, description: mi.why || '' }, title: 'הוספת הרכיב שקנית',
      onSaved: c => { p.missing.splice(p.missing.indexOf(mi), 1); if (!p.items.some(x => x.componentId === c.id)) p.items.push({ componentId: c.id, qty: mi.qty, role: mi.why || '' }); persist(); viewProject(id); } });
  });
  $('#additems').onclick = () => {
    const picked = new Map(p.items.map(i => [i.componentId, i.qty]));
    const s = openSheet(`${sheetHead('רכיבים לפרויקט')}<label class="search">${I.search}<input id="pq" type="search" placeholder="סינון רכיבים…"></label><div class="pick-list" id="plist"></div>
      <div class="sheet-actions"><button class="btn btn-primary" id="ok">${I.check} שמירה</button></div>`);
    rebindClose(s);
    drawPickList(s, picked, '');
    $('#pq', s).oninput = e => drawPickList(s, picked, e.target.value);
    $('#ok', s).onclick = () => {
      const old = new Map(p.items.map(i => [i.componentId, i]));
      p.items = [...picked].map(([componentId, qty]) => ({ ...(old.get(componentId) || {}), componentId, qty }));
      persist(); closeSheet(); viewProject(id);
    };
  };
  $('#addmiss').onclick = () => {
    const s = openSheet(`${sheetHead('פריט חסר')}<form class="form" id="mf">
      <div class="field"><label for="mn">מה חסר?</label><input class="input" id="mn" required placeholder="למשל: ממיר רמות לוגיות 4 ערוצים"></div>
      <div class="row2"><div class="field"><label for="mq">כמות</label><input class="input" id="mq" type="number" min="1" value="1"></div>
      <div class="field"><label for="mc">קטגוריה</label><select id="mc">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.short}</option>`).join('')}</select></div></div>
      <div class="field"><label for="mw">למה צריך (לא חובה)</label><input class="input" id="mw"></div>
      <div class="sheet-actions"><button class="btn btn-primary">${I.plus} הוספה</button></div></form>`);
    rebindClose(s);
    $('#mf', s).onsubmit = e => { e.preventDefault(); (p.missing ||= []).push({ id: uid(), name: $('#mn', s).value.trim(), qty: Math.max(1, num($('#mq', s).value, 1)), category: $('#mc', s).value, why: $('#mw', s).value.trim() }); persist(); closeSheet(); viewProject(id); };
  };
  $('#delp').onclick = async () => {
    if (!(await confirmDialog({ title: `למחוק את „${esc(p.name)}”?`, body: 'הרכיבים עצמם יישארו במלאי.', ok: 'מחק', danger: true }))) return;
    const idx = state.projects.indexOf(p);
    state.projects.splice(idx, 1); persist(); location.hash = '#/projects';
    toast('הפרויקט נמחק', 'בטל', () => { state.projects.splice(idx, 0, p); persist(); route(); });
  };
}

function editProject(p) {
  const s = openSheet(`${sheetHead('עריכת פרויקט')}<form class="form" id="pf">
    <div class="field"><label for="n">שם</label><input class="input" id="n" required value="${esc(p.name)}"></div>
    <div class="field"><label for="d">תיאור / פרומט</label><textarea class="textarea" id="d" rows="5">${esc(p.prompt || p.description)}</textarea><div class="hint">התיאור משמש גם לניתוח הפערים עם AI.</div></div>
    <div class="field"><label>צבע</label><div style="display:flex;gap:10px" id="cols">${ACCENTS.map(c => `<button type="button" data-c="${c}" style="width:34px;height:34px;border-radius:11px;border:3px solid ${p.color === c ? 'var(--ink)' : 'transparent'};background:${c}" aria-label="צבע"></button>`).join('')}</div></div>
    <div class="sheet-actions"><button class="btn btn-primary">${I.check} שמירה</button><button type="button" class="btn btn-ghost" data-close>ביטול</button></div></form>`);
  rebindClose(s);
  let color = p.color;
  $$('#cols [data-c]', s).forEach(b => b.onclick = () => { color = b.dataset.c; $$('#cols [data-c]', s).forEach(x => x.style.borderColor = x === b ? 'var(--ink)' : 'transparent'); });
  $('#pf', s).onsubmit = e => {
    e.preventDefault();
    const d = $('#d', s).value.trim();
    Object.assign(p, { name: $('#n', s).value.trim() || p.name, description: d, prompt: d, color });
    persist(); closeSheet(); viewProject(p.id);
  };
}

// ================= settings =================
function viewSettings() {
  const has = !!settings.apiKey;
  $('#main').innerHTML = `${mobileTop('הגדרות')}
    <div class="panel">
      <h3>${I.sparkles} חיבור ל-Claude</h3>
      <div class="set-group">
        <div><span class="key-state ${has ? 'badge-ok' : 'badge-low'}">${has ? `${I.check.replace('<svg', '<svg width="14" height="14"')} מחובר` : 'לא מחובר'}</span></div>
        <div class="field"><label for="key">מפתח API של Anthropic</label>
          <div style="display:flex;gap:8px"><input class="input ltr" id="key" type="password" value="${esc(settings.apiKey)}" placeholder="sk-ant-..." autocomplete="off"><button class="icon-btn" id="show" style="height:48px;width:48px" aria-label="הצג">${I.eye}</button></div>
          <div class="hint">המפתח נשמר רק בדפדפן הזה ונשלח ישירות ל-api.anthropic.com. יוצרים מפתח ב-<a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a>.</div></div>
        <div class="field"><label for="model">מודל</label><input class="input ltr" id="model" value="${esc(settings.model)}"><div class="hint">ברירת מחדל: claude-sonnet-5-5</div></div>
        <div class="actions-row"><button class="btn btn-primary" id="savekey">${I.check} שמירה</button><button class="btn btn-ghost" id="test">${I.bolt} בדיקת חיבור</button>${has ? `<button class="btn btn-danger" id="rmkey">הסרת מפתח</button>` : ''}</div>
        <div id="testres"></div>
      </div>
    </div>
    <div class="panel">
      <h3>${I.upload} סנכרון בין מכשירים</h3>
      <div class="set-group">
        <div id="sync-state"></div>
        ${syncCfg.enabled ? `
          <p class="muted" style="margin:0;line-height:1.55">המלאי והפרויקטים נשמרים ב-Gist פרטי בחשבון ה-GitHub שלך ומסתנכרנים אוטומטית בכל שינוי ובכל פתיחה של האפליקציה.${syncCfg.lastSync ? `<br>סנכרון אחרון: ${new Date(syncCfg.lastSync).toLocaleString('he-IL')}` : ''}</p>
          ${syncCfg.gistId ? `<a class="muted ltr" style="font-size:13px" href="https://gist.github.com/${esc(syncCfg.gistId)}" target="_blank" rel="noopener">gist: ${esc(syncCfg.gistId.slice(0, 10))}…</a>` : ''}
          <div class="actions-row"><button class="btn btn-primary" id="syncnow">${I.bolt} סנכרן עכשיו</button><button class="btn btn-danger" id="unsync">ניתוק</button></div>` : `
          <p class="muted" style="margin:0;line-height:1.55">כדי לראות את אותו מלאי בטלפון ובמחשב, חבר טוקן GitHub עם הרשאת <b>gist</b> בלבד. האפליקציה תיצור Gist פרטי ותשמור בו את הנתונים. במכשיר השני מזינים את אותו טוקן — והנתונים נטענים.</p>
          <a class="btn btn-ghost btn-sm" style="justify-self:start" href="https://github.com/settings/tokens/new?scopes=gist&description=%D7%A8%D7%9B%D7%99%D7%91%D7%95%D7%9F%20sync" target="_blank" rel="noopener">${I.external} יצירת טוקן ב-GitHub</a>
          <div class="field"><label for="ghtok">טוקן GitHub</label><input class="input ltr" id="ghtok" type="password" placeholder="ghp_..." autocomplete="off"><div class="hint">בדף שנפתח: בחר תוקף (למשל No expiration), השאר מסומן רק gist, ולחץ Generate token.</div></div>
          <div class="actions-row"><button class="btn btn-primary" id="syncon">${I.check} חיבור וסנכרון</button></div>`}
      </div>
    </div>
    <div class="panel">
      <h3>${I.box} הנתונים שלי</h3>
      <p class="muted" style="margin:0 0 12px;line-height:1.5">הנתונים נשמרים גם מקומית בדפדפן. אפשר לייצא קובץ גיבוי בכל רגע.</p>
      <div class="actions-row">
        <button class="btn btn-ghost" id="exp">${I.download} ייצוא גיבוי</button>
        <button class="btn btn-ghost" id="imp">${I.upload} ייבוא גיבוי</button>
        <button class="btn btn-ghost" id="sample">${I.box} הוספת נתוני דוגמה</button>
        <button class="btn btn-danger" id="wipe">${I.trash} מחיקת הכל</button>
      </div>
    </div>
    <p class="muted" style="text-align:center;font-size:13px;margin-top:20px">רכיבון · ${state.components.length} רכיבים · ${state.projects.length} פרויקטים</p>`;
  const unsub = onSyncStatus(st => { const el = $('#sync-state'); if (!el) return unsub?.(); el.innerHTML = syncBadge(st) + (st.state === 'error' ? `<div class="note err" style="margin-top:8px">${I.alert}<span>${esc(st.msg)}</span></div>` : ''); });
  if ($('#syncon')) $('#syncon').onclick = async () => {
    const t = $('#ghtok').value.trim(); if (!t) return $('#ghtok').focus();
    syncCfg.token = t;
    try { const login = await testToken(); toast(`מחובר כ-${login}`); await syncFromCloud({ force: true }); viewSettings(); }
    catch (e) { syncCfg.token = ''; $('#sync-state').innerHTML = errNote(e); }
  };
  if ($('#syncnow')) $('#syncnow').onclick = async () => { await syncFromCloud({ force: true }); await flush(state); viewSettings(); };
  if ($('#unsync')) $('#unsync').onclick = async () => { if (await confirmDialog({ title: 'לנתק סנכרון?', body: 'הנתונים יישארו בדפדפן הזה וב-Gist, אבל לא יסתנכרנו יותר.', ok: 'נתק', danger: true })) { disconnect(); viewSettings(); } };
  $('#show').onclick = () => { const k = $('#key'); k.type = k.type === 'password' ? 'text' : 'password'; };
  $('#savekey').onclick = () => { settings.apiKey = $('#key').value; settings.model = $('#model').value; toast('נשמר'); viewSettings(); };
  if ($('#rmkey')) $('#rmkey').onclick = () => { settings.apiKey = ''; viewSettings(); };
  $('#test').onclick = async () => {
    settings.apiKey = $('#key').value; settings.model = $('#model').value;
    $('#testres').innerHTML = `<div class="note info">${I.bolt}<span>בודק…</span></div>`;
    try { await testKey(); $('#testres').innerHTML = `<div class="note info">${I.check}<span>החיבור עובד. מודל: ${esc(settings.model)}</span></div>`; }
    catch (e) { $('#testres').innerHTML = errNote(e.message === 'NO_KEY' ? new AIError('לא הוזן מפתח.') : e); }
  };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `rechivon-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#imp').onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      try {
        const data = JSON.parse(await inp.files[0].text());
        if (!Array.isArray(data.components)) throw 0;
        const r = await confirmDialog({ title: 'ייבוא גיבוי', body: `${data.components.length} רכיבים ו-${(data.projects || []).length} פרויקטים. להחליף את הנתונים הקיימים או למזג?`, ok: 'החלפה', alt: 'מיזוג' });
        if (!r) return;
        if (r === true) state = { version: 1, components: data.components, projects: data.projects || [] };
        else {
          const ids = new Set(state.components.map(c => c.id)), pids = new Set(state.projects.map(p => p.id));
          state.components.push(...data.components.filter(c => !ids.has(c.id)));
          state.projects.push(...(data.projects || []).filter(p => !pids.has(p.id)));
        }
        persist(); toast('הגיבוי יובא'); route();
      } catch { toast('הקובץ לא תקין'); }
    };
    inp.click();
  };
  $('#sample').onclick = () => { loadSample(); };
  $('#wipe').onclick = async () => {
    if (!(await confirmDialog({ title: 'למחוק את כל הנתונים?', body: 'כל הרכיבים והפרויקטים יימחקו מהדפדפן הזה. מומלץ לייצא גיבוי קודם. אי אפשר לבטל.', ok: 'מחק הכל', danger: true }))) return;
    state = { version: 1, components: [], projects: [] }; persist(); toast('הנתונים נמחקו'); route();
  };
}

// ================= sample data =================
function loadSample() {
  const S = (name, category, partNumber, quantity, location, description, specs = [], extra = {}) =>
    ({ ...emptyComponent(), id: uid(), name, category, partNumber, quantity, location, description, specs: specs.map(([k, v]) => ({ k, v })), source: 'manual', createdAt: Date.now(), updatedAt: Date.now(), ...extra });
  const items = [
    S('לוח פיתוח ESP32 DevKit', 'mcu', 'ESP32-WROOM-32', 3, 'קופסה 1', 'בקר עם WiFi ובלוטות׳, לוגיקה 3.3V.', [['מתח לוגי', '3.3V'], ['תקשורת', 'WiFi, BLE'], ['פינים', '30']], { minQty: 1 }),
    S('Arduino Nano', 'mcu', 'ATmega328P', 2, 'קופסה 1', 'בקר 5V קומפקטי, מתאים לבורד.', [['מתח לוגי', '5V'], ['חיבור', 'USB-C']]),
    S('חיישן טמפרטורה ולחות', 'sensor', 'DHT22', 4, 'קופסה 2', 'מדידת טמפרטורה ולחות יחסית, פרוטוקול חד-חוטי.', [['טווח', '-40 עד 80°C'], ['מתח', '3.3–5V']]),
    S('חיישן מרחק אולטרסוני', 'sensor', 'HC-SR04', 2, 'קופסה 2', 'מדידת מרחק 2–400 ס״מ.', [['מתח', '5V'], ['Echo', 'פלט 5V']]),
    S('חיישן לחות קרקע קיבולי', 'sensor', 'Capacitive v1.2', 1, 'קופסה 2', 'מדידת לחות אדמה, פלט אנלוגי.', [['מתח', '3.3–5.5V']], { minQty: 2 }),
    S('מודול ממסר ערוץ אחד', 'module', 'SRD-05VDC', 4, 'קופסה 3', 'מיתוג עומסים עד 10A.', [['סליל', '5V'], ['טריגר', 'Low']]),
    S('מסך OLED 0.96 אינץ׳', 'display', 'SSD1306', 2, 'קופסה 3', 'תצוגה מונוכרום 128×64 בתקשורת I2C.', [['תקשורת', 'I2C'], ['מתח', '3.3–5V']]),
    S('טבעת לדים WS2812B', 'display', 'WS2812B-16', 1, 'קופסה 3', 'טבעת של 16 לדים מיעונים RGB.', [['מתח', '5V'], ['לדים', '16']]),
    S('מנוע סרבו מיקרו', 'motor', 'SG90', 5, 'מגירה B', 'סרבו 180° קטן לפרויקטים קלים.', [['מתח', '4.8–6V'], ['מומנט', '1.8kg·cm']]),
    S('נגדים 220Ω', 'passive', '220R 1/4W', 120, 'מגירה A', 'נגדי הגבלת זרם ללדים.', [['הספק', '0.25W']], { minQty: 20 }),
    S('נגדים 10kΩ', 'passive', '10K 1/4W', 80, 'מגירה A', 'Pull-up / Pull-down.', [['הספק', '0.25W']]),
    S('טרנזיסטור MOSFET', 'semi', 'IRLZ44N', 6, 'מגירה A', 'MOSFET בלוגיקה נמוכה למיתוג עומסים.', [['Vds', '55V'], ['Id', '47A']]),
    S('סוללת ליתיום 18650', 'power', '18650 3000mAh', 2, 'מגירה C', 'תא ליתיום-יון נטען.', [['מתח', '3.7V'], ['קיבול', '3000mAh']]),
    S('מטען ליתיום TP4056', 'power', 'TP4056', 3, 'מגירה C', 'טעינת תא ליתיום יחיד מ-USB עם הגנה.', [['זרם טעינה', '1A']]),
    S('כבלי ג׳אמפר זכר-זכר', 'connector', 'Dupont M-M 20cm', 40, 'מגירה B', 'חיבורים מהירים לבורד.'),
    S('מטריצה 830 נקודות', 'connector', 'MB-102', 2, 'מגירה B', 'לוח ניסויים בלי הלחמה.'),
  ];
  state.components.push(...items);
  persist();
  toast(`נוספו ${items.length} רכיבי דוגמה`);
  route();
}

// ================= cloud sync =================
async function syncFromCloud({ force = false } = {}) {
  if (!syncCfg.enabled) return;
  const remote = await pull(state);
  if (remote && Array.isArray(remote.components)) {
    state = { version: 1, projects: [], ...remote };
    saveState(state);
    if (!$('#sheet-root').innerHTML || force) route();
    toast('הנתונים עודכנו מהענן');
  }
}


// ================= inbox: רכיבים שממתינים לכניסה (data/inbox.json במאגר) =================
// כל פריט נכנס פעם אחת (לפי key, שנשמר ב-state.importedKeys ומסונכרן ל-Gist).
// mode 'backfill': הזמנה ישנה שאולי כבר הוזנה ידנית; אם יש התאמה, רק משלימים פרטים בלי לשנות כמות.
// mode 'arrival': הזמנה שהגיעה עכשיו; אם יש התאמה ודאית, מוסיפים לכמות.
const idHas = (c, orderId) => (c.orders || []).some(o => String(o.id) === String(orderId)) || String(c.link || '').includes(String(orderId));
function inboxMatch(it) {
  const pc = it.component || {};
  const byOrder = state.components.find(c => idHas(c, it.orderId));
  if (byOrder) return { kind: 'order', c: byOrder };
  const pn = norm(pc.partNumber);
  const exact = state.components.find(c => (pn && norm(c.partNumber) === pn) || norm(c.name) === norm(pc.name));
  if (exact) return { kind: 'exact', c: exact };
  const al = (it.aliases || []).map(norm).filter(a => a.length >= 3);
  const maybe = state.components.filter(c => { const h = norm(c.name) + '|' + norm(c.partNumber); return al.some(a => h.includes(a)); });
  if (maybe.length) return { kind: 'maybe', list: maybe };
  return { kind: 'new' };
}
const inboxOrder = it => ({ id: it.orderId, url: it.orderUrl, date: it.orderDate || '', qty: it.component?.quantity || 0 });
function fillMissing(c, pc, order) {
  for (const k of ['image', 'description', 'partNumber', 'manufacturer', 'datasheet', 'price']) if (!c[k] && pc[k]) c[k] = pc[k];
  const have = new Set((c.specs || []).map(s => norm(s.k)));
  c.specs = [...(c.specs || []), ...(pc.specs || []).filter(s => !have.has(norm(s.k)))];
  c.orders = c.orders || [];
  if (order && !idHas(c, order.id)) c.orders.push(order);
  if (!c.link && order?.url) c.link = order.url;
  c.updatedAt = Date.now();
}
function newFromInbox(it) {
  const { aliexpressTitle, aliexpressVariant, ...pc } = it.component || {};
  const c = { ...emptyComponent(), ...pc, specs: (pc.specs || []).map(s => ({ k: s.k, v: s.v })), id: uid(), source: 'aliexpress', createdAt: Date.now(), updatedAt: Date.now() };
  if (aliexpressTitle) c.notes = [c.notes, `בעליאקספרס: ${aliexpressTitle}${aliexpressVariant ? ` (${aliexpressVariant})` : ''}`].filter(Boolean).join('\n');
  c.orders = [inboxOrder(it)];
  c.link = c.link || it.orderUrl || '';
  if (!CATEGORIES[c.category]) c.category = 'other';
  return c;
}
function applyInboxItem(it, decision, target) {
  if (decision === 'new') { state.components.unshift(newFromInbox(it)); return 'new'; }
  if (decision === 'skip') return 'skip';
  const already = idHas(target, it.orderId);
  fillMissing(target, it.component || {}, inboxOrder(it));
  if (decision === 'merge-add' && !already) target.quantity = (target.quantity || 0) + (it.component?.quantity || 0);
  return 'merge';
}
// איחוד כפילות: משלים את הרכיב שנשאר מהכפול ומסיר את הכפול, רק אם הכפול לא נערך מאז שנוצר ולא משויך לפרויקט.
// הכמות של הרכיב שנשאר לא משתנה.
function applyMergeDup(op) {
  const keep = comp(op.keep), drop = comp(op.drop);
  if (!keep || !drop) return false;
  const untouched = drop.updatedAt === drop.createdAt && (op.dropQty == null || drop.quantity === op.dropQty);
  const inProject = state.projects.some(p => (p.items || []).some(i => i.componentId === drop.id));
  if (!untouched || inProject) return false;
  for (const o of drop.orders || []) fillMissing(keep, {}, o);
  for (const k of ['image', 'partNumber', 'manufacturer', 'datasheet', 'price', 'description']) if (!keep[k] && drop[k]) keep[k] = drop[k];
  if (op.keepPatch) for (const [k, v] of Object.entries(op.keepPatch)) if (!keep[k]) keep[k] = v;
  if (drop.notes && !(keep.notes || '').includes(drop.notes)) keep.notes = [keep.notes, drop.notes].filter(Boolean).join('\n');
  state.components.splice(state.components.indexOf(drop), 1);
  keep.updatedAt = Date.now();
  return true;
}
let inboxBusy = false;
async function checkInbox({ manual = false } = {}) {
  if (inboxBusy) return; inboxBusy = true;
  try {
    const res = await fetch('data/inbox.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) { if (manual) toast('אין רכיבים שממתינים'); return; }
    const data = await res.json();
    const done = new Set(state.importedKeys || []);
    const all = (data.items || []).filter(it => it && it.key && !done.has(it.key));
    const ops = all.filter(it => it.op === 'merge-dup');
    const pending = all.filter(it => it.component && !it.op);
    if (ops.length) {
      const n = ops.map(applyMergeDup).filter(Boolean).length;
      state.importedKeys = [...done, ...ops.map(o => o.key)];
      ops.forEach(o => done.add(o.key));
      persist(); route();
      if (n) toast(`אוחדו ${n} רכיבים כפולים`);
    }
    if (!pending.length) { if (manual) toast('אין רכיבים חדשים לייבוא'); return; }
    const plan = pending.map(it => ({ it, m: inboxMatch(it) }));
    const sure = plan.filter(p => p.m.kind !== 'maybe');
    const unsure = plan.filter(p => p.m.kind === 'maybe');
    const counts = { new: 0, merge: 0 };
    for (const { it, m } of sure) {
      const r = m.kind === 'new' ? applyInboxItem(it, 'new')
        : applyInboxItem(it, it.mode === 'arrival' && m.kind === 'exact' ? 'merge-add' : 'merge', m.c);
      counts[r] = (counts[r] || 0) + 1;
    }
    if (sure.length) {
      state.importedKeys = [...done, ...sure.map(p => p.it.key)];
      persist(); route();
      toast(`מעליאקספרס: נוספו ${counts.new} רכיבים${counts.merge ? `, הושלמו פרטים ל-${counts.merge} קיימים` : ''}`);
    }
    if (unsure.length) reviewInbox(unsure);
  } catch (e) { if (manual) toast('לא הצלחתי לקרוא את רשימת הייבוא'); console.warn('inbox', e); }
  finally { inboxBusy = false; }
}
function reviewInbox(unsure) {
  const arrival = unsure.some(p => p.it.mode === 'arrival');
  const s = openSheet(`${sheetHead('רכיבים מעליאקספרס שאולי כבר במלאי')}
    <p class="muted" style="margin:0 0 12px;line-height:1.55">לכל רכיב בחר אם הוא חדש או אותו רכיב שכבר רשום. בחירה ברכיב קיים משלימה לו תמונה, מפרט, דאטה-שיט וקישור להזמנה${arrival ? ', ובהזמנות שהגיעו עכשיו גם מוסיפה לכמות' : ', בלי לשנות את הכמות שרשמת'}.</p>
    <div class="form">${unsure.map((p, i) => { const pc = p.it.component; return `
      <div class="field"><label>${esc(pc.name)} <span class="muted">× ${pc.quantity}</span></label>
        <select class="input" data-i="${i}">
          <option value="new">רכיב חדש</option>
          ${p.m.list.map(c => `<option value="${esc(c.id)}">זהה ל: ${esc(c.name)} (${c.quantity})</option>`).join('')}
          <option value="skip">לא להוסיף</option>
        </select></div>`; }).join('')}
      <div class="sheet-actions" style="position:static"><button class="btn btn-primary" id="apply">${I.check} עדכון המלאי</button><button class="btn btn-ghost" data-close>אחר כך</button></div>
    </div>`);
  rebindClose(s);
  $('#apply', s).onclick = () => {
    $$('select[data-i]', s).forEach(sel => {
      const p = unsure[+sel.dataset.i], v = sel.value;
      if (v === 'new' || v === 'skip') applyInboxItem(p.it, v);
      else { const t = comp(v); if (t) applyInboxItem(p.it, p.it.mode === 'arrival' ? 'merge-add' : 'merge', t); }
    });
    state.importedKeys = [...(state.importedKeys || []), ...unsure.map(p => p.it.key)];
    persist(); closeSheet(); route(); toast('המלאי עודכן');
  };
}

window.rechivonImgFail = img => { img.outerHTML = illo(img.dataset.cat); };

// ================= boot =================
(async function boot() {
  const saved = await loadState();
  if (saved && Array.isArray(saved.components)) state = { version: 1, projects: [], ...saved };
  route();
  initStatus();
  syncFromCloud().catch(() => {}).finally(() => checkInbox());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncFromCloud().catch(() => {}).finally(() => checkInbox()); else if (syncCfg.enabled) flush(state); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
