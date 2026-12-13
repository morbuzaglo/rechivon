// סנכרון לענן דרך GitHub Gist פרטי (last-writer-wins לפי חותמת זמן)
const FILE = 'rechivon-data.json';
const API = 'https://api.github.com';

export const syncCfg = {
  get token() { return localStorage.getItem('rechivon-gh-token') || ''; },
  set token(v) { v ? localStorage.setItem('rechivon-gh-token', v.trim()) : localStorage.removeItem('rechivon-gh-token'); },
  get gistId() { return localStorage.getItem('rechivon-gist') || ''; },
  set gistId(v) { v ? localStorage.setItem('rechivon-gist', v.trim()) : localStorage.removeItem('rechivon-gist'); },
  get lastSync() { return +(localStorage.getItem('rechivon-last-sync') || 0); },
  set lastSync(v) { localStorage.setItem('rechivon-last-sync', String(v)); },
  get enabled() { return !!this.token; },
};

let status = { state: 'off', msg: '' };
const listeners = new Set();
export const onSyncStatus = fn => { listeners.add(fn); fn(status); return () => listeners.delete(fn); };
function setStatus(state, msg = '') { status = { state, msg }; listeners.forEach(f => f(status)); }
export const syncStatus = () => status;

async function gh(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${syncCfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (res.status === 401) throw new Error('טוקן GitHub לא תקין או שפג תוקפו.');
  if (res.status === 403 || res.status === 404) {
    const t = await res.json().catch(() => ({}));
    if (res.status === 404 && path.startsWith('/gists/')) { const e = new Error('ה-Gist לא נמצא.'); e.notFound = true; throw e; }
    throw new Error('אין הרשאה. ודא שלטוקן יש הרשאת gist. ' + (t.message || ''));
  }
  if (!res.ok) throw new Error(`שגיאת GitHub (${res.status})`);
  return res.json();
}

// מוצא Gist קיים של רכיבון (למכשיר שני) או יוצר חדש
async function ensureGist(initialPayload) {
  if (syncCfg.gistId) return syncCfg.gistId;
  for (let page = 1; page <= 5; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`);
    const found = list.find(g => g.files && g.files[FILE]);
    if (found) { syncCfg.gistId = found.id; return found.id; }
    if (list.length < 100) break;
  }
  const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'רכיבון – גיבוי מלאי רכיבים (נוצר אוטומטית)', public: false, files: { [FILE]: { content: JSON.stringify(initialPayload) } } }) });
  syncCfg.gistId = g.id;
  return g.id;
}

async function readRemote() {
  const g = await gh(`/gists/${syncCfg.gistId}`);
  const f = g.files?.[FILE];
  if (!f) return null;
  let text = f.content;
  if (f.truncated || !text) text = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
  try { return JSON.parse(text); } catch { return null; }
}

/** מושך מהענן. מחזיר state חדש אם הענן עדכני יותר, אחרת null (ודוחף אם המקומי חדש יותר) */
export async function pull(localState) {
  if (!syncCfg.enabled) return null;
  setStatus('syncing', 'מסנכרן…');
  try {
    const fresh = !syncCfg.gistId;
    await ensureGist({ updatedAt: localState.updatedAt || 0, data: localState });
    let remote;
    try { remote = await readRemote(); }
    catch (e) { if (e.notFound) { syncCfg.gistId = ''; await ensureGist({ updatedAt: localState.updatedAt || 0, data: localState }); remote = await readRemote(); } else throw e; }
    const rT = remote?.updatedAt || 0, lT = localState.updatedAt || 0;
    if (remote?.data && rT > lT) {
      syncCfg.lastSync = Date.now(); setStatus('ok', 'מסונכרן');
      return { ...remote.data, updatedAt: rT };
    }
    if (lT > rT || fresh) await pushNow(localState);
    syncCfg.lastSync = Date.now(); setStatus('ok', 'מסונכרן');
    return null;
  } catch (e) { setStatus('error', e.message); return null; }
}

async function pushNow(st) {
  if (!syncCfg.enabled) return;
  setStatus('syncing', 'שומר בענן…');
  await ensureGist({ updatedAt: st.updatedAt || 0, data: st });
  await gh(`/gists/${syncCfg.gistId}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify({ updatedAt: st.updatedAt || Date.now(), data: st }) } } }) });
  syncCfg.lastSync = Date.now();
  setStatus('ok', 'מסונכרן');
}

let timer = null;
export function schedulePush(st) {
  if (!syncCfg.enabled) return;
  clearTimeout(timer);
  setStatus('pending', 'ממתין לשמירה…');
  timer = setTimeout(() => pushNow(st).catch(e => setStatus('error', e.message)), 2500);
}
export async function flush(st) { clearTimeout(timer); try { await pushNow(st); } catch (e) { setStatus('error', e.message); } }

export async function testToken() {
  const u = await gh('/user');
  return u.login;
}
export function disconnect() { syncCfg.token = ''; syncCfg.gistId = ''; setStatus('off'); }
export function initStatus() { setStatus(syncCfg.enabled ? 'ok' : 'off', syncCfg.enabled ? 'מחובר' : ''); }
