const DB_NAME = 'mahafort-offline-v1';
let opened;

export function db() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('This browser does not support offline storage.'));
  if (!opened) opened = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 4);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Close older MahaFort Guide tabs and try again to update offline storage.'));
    };
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('treks')) database.createObjectStore('treks', {keyPath:'id'}).createIndex('unfinished','slot',{unique:true});
      if (!database.objectStoreNames.contains('fixes')) database.createObjectStore('fixes', {keyPath:['id','time']});
      if (!database.objectStoreNames.contains('reportQueue')) database.createObjectStore('reportQueue', { keyPath: 'clientReportId' });
      if (!database.objectStoreNames.contains('packs')) database.createObjectStore('packs', { keyPath: 'id' });
      if (!database.objectStoreNames.contains('plans')) database.createObjectStore('plans', { keyPath: 'fortId' });
      if (!database.objectStoreNames.contains('dossiers')) database.createObjectStore('dossiers', { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) { database.close(); return; }
      database.onversionchange = () => { database.close(); opened = null; };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => { opened = null; throw error; });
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

export const saveDossier = row => transact('dossiers', 'readwrite', store => store.put(row));
export const listDossiers = () => transact('dossiers', 'readonly', store => store.getAll());
export const deleteDossier = id => transact('dossiers', 'readwrite', store => store.delete(id));

export const getPack = id => transact('packs', 'readonly', store => store.get(id));
export const listPackIds = () => transact('packs','readonly',store=>store.getAllKeys());
export const listPacks = () => transact('packs', 'readonly', store => store.getAll());
export const deletePack = id => transact('packs', 'readwrite', store => store.delete(id));
export const getPlan = fortId => transact('plans', 'readonly', store => store.get(fortId));
export const listPlans = () => transact('plans', 'readonly', store => store.getAll());

async function updateTrekData(fortId, update) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(['packs', 'plans'], 'readwrite');
    const packs = tx.objectStore('packs');
    const plans = tx.objectStore('plans');
    const pack = packs.get(fortId);
    const plan = plans.get(fortId);
    let result;
    plan.onsuccess = () => { result = update(packs, plans, pack.result, plan.result); };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Offline update aborted'));
  });
}

export function savePack(pack, previous) {
  return updateTrekData(pack.id, (packs, plans, existing, plan) => {
    if (previous && (!existing || existing.downloadedAt !== previous.downloadedAt)) return null;
    const next = plan ? { ...pack, itinerary: plan.itinerary, itinerarySavedAt: plan.savedAt } : pack;
    packs.put(next);
    return next;
  });
}

export function savePlan(fortId, itinerary) {
  return updateTrekData(fortId, (packs, plans, pack) => {
    const savedAt = new Date().toISOString();
    plans.put({ fortId, itinerary, savedAt });
    if (pack) packs.put({ ...pack, itinerary, itinerarySavedAt: savedAt });
  });
}

export const saveQueuedReport = row => transact('reportQueue', 'readwrite', store => store.put(row));
export const listQueuedReports = () => transact('reportQueue', 'readonly', store => store.getAll());
export const deleteQueuedReport = id => transact('reportQueue', 'readwrite', store => store.delete(id));
