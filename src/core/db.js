/**
 * Device storage. IndexedDB first, so a site can keep years of records
 * without the 5 MB localStorage ceiling. If IndexedDB is unavailable the app
 * keeps working in memory and the UI warns that nothing will be saved.
 */

const NAME = 'doorway';
const VERSION = 1;
const STORES = ['logs', 'people', 'meta'];

const memory = { logs: new Map(), people: new Map(), meta: new Map() };
export const status = { volatile: false };

let opening = null;

function open() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('logs')) {
        const logs = db.createObjectStore('logs', { keyPath: 'uid' });
        logs.createIndex('t', 't');
      }
      if (!db.objectStoreNames.contains('people')) db.createObjectStore('people', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB failed'));
    req.onblocked = () => reject(new Error('Close other tabs of this app and reload'));
  });
  return opening;
}

async function db() {
  try {
    return await open();
  } catch {
    status.volatile = true;
    return null;
  }
}

function read(handle, store, key) {
  if (!handle) return Promise.resolve(memory[store].get(key));
  return new Promise((resolve, reject) => {
    const tx = handle.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readAll(handle, store) {
  if (!handle) return Promise.resolve([...memory[store].values()]);
  return new Promise((resolve, reject) => {
    const tx = handle.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function write(handle, store, value, key) {
  if (!handle) {
    if (key === null) memory[store].delete(value);
    else memory[store].set(value[key || 'uid'] ?? value.id, value);
    return Promise.resolve(true);
  }
  return new Promise((resolve, reject) => {
    const tx = handle.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    if (key !== undefined) os.delete(value); else os.put(value);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Write aborted'));
  });
}

export async function load() {
  const handle = await db();
  const [settingsRow, people, logs] = await Promise.all([
    read(handle, 'meta', 'app'),
    readAll(handle, 'people'),
    readAll(handle, 'logs')
  ]);
  return {
    settings: settingsRow ? settingsRow.v : null,
    people: Object.fromEntries(people.map(p => [p.id, p])),
    logs: logs.sort((a, b) => a.t - b.t)
  };
}

export async function saveSettings(settings) {
  const handle = await db();
  return write(handle, 'meta', { k: 'app', v: settings });
}

export async function putPerson(person) {
  const handle = await db();
  return write(handle, 'people', person);
}

export async function deletePerson(id) {
  const handle = await db();
  return write(handle, 'people', id, null);
}

export async function putLog(entry) {
  const handle = await db();
  return write(handle, 'logs', entry);
}

export async function deleteLog(uid) {
  const handle = await db();
  return write(handle, 'logs', uid, null);
}

export async function replaceAll({ settings, people, logs }) {
  const handle = await db();
  if (!handle) {
    memory.meta.clear();
    memory.people.clear();
    memory.logs.clear();
    memory.meta.set('app', { k: 'app', v: settings });
    Object.values(people).forEach(p => memory.people.set(p.id, p));
    logs.forEach(l => memory.logs.set(l.uid, l));
    return true;
  }
  return new Promise((resolve, reject) => {
    const tx = handle.transaction(STORES, 'readwrite');
    tx.objectStore('meta').clear();
    tx.objectStore('people').clear();
    tx.objectStore('logs').clear();
    tx.objectStore('meta').put({ k: 'app', v: settings });
    Object.values(people).forEach(p => tx.objectStore('people').put(p));
    logs.forEach(l => tx.objectStore('logs').put(l));
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Restore aborted'));
  });
}
