const DB_NAME = 'mahafort-offline-v1';
let opened;

function db() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('This browser does not support offline storage.'));
  if (!opened) opened = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('packs')) database.createObjectStore('packs', { keyPath: 'id' });
      if (!database.objectStoreNames.contains('plans')) database.createObjectStore('plans', { keyPath: 'fortId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opened;
}

async function transact(name, mode, action) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(name, mode);
    const request = action(tx.objectStore(name));
    let result;
    request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || request.error);
    tx.onabort = () => reject(tx.error || new Error('Offline storage transaction aborted'));
  });
}

export const getPack = id => transact('packs', 'readonly', store => store.get(id));
export const listPacks = () => transact('packs', 'readonly', store => store.getAll());
export const savePack = pack => transact('packs', 'readwrite', store => store.put(pack));
export const deletePack = id => transact('packs', 'readwrite', store => store.delete(id));
export const getPlan = fortId => transact('plans', 'readonly', store => store.get(fortId));

export async function savePlan(fortId, itinerary) {
  await transact('plans', 'readwrite', store => store.put({ fortId, itinerary, savedAt: new Date().toISOString() }));
  const pack = await getPack(fortId);
  if (pack) await savePack({ ...pack, itinerary, itinerarySavedAt: new Date().toISOString() });
}
