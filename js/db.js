// אחסון מקומי ב-IndexedDB (עם גיבוי ל-localStorage)
const DB_NAME = 'rechivon';
const STORE = 'kv';
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('no idb'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function loadState() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const r = tx.objectStore(STORE).get('state');
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
  } catch {
    try { return JSON.parse(localStorage.getItem('rechivon-state') || 'null'); } catch { return null; }
  }
}

let saveTimer = null;
export function saveState(state) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => writeState(state), 150);
}

async function writeState(state) {
  const plain = JSON.parse(JSON.stringify(state));
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(plain, 'state');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try { localStorage.setItem('rechivon-state', JSON.stringify(plain)); } catch (e) { console.warn('save failed', e); }
  }
}

export const settings = {
  get apiKey() { return localStorage.getItem('rechivon-key') || ''; },
  set apiKey(v) { v ? localStorage.setItem('rechivon-key', v.trim()) : localStorage.removeItem('rechivon-key'); },
  get model() { return localStorage.getItem('rechivon-model') || 'claude-sonnet-5-5'; },
  set model(v) { localStorage.setItem('rechivon-model', (v || '').trim() || 'claude-sonnet-5-5'); },
};
