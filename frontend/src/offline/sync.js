import { listPacks } from './offlineStore';
import { buildTrekPack } from './trekPack';

let activeSync;
export function synchronizeSavedPacks() {
  if (!navigator.onLine) return Promise.resolve({ updated: 0, total: 0 });
  if (activeSync) return activeSync;
  activeSync = (async () => {
    const packs = await listPacks();
    let updated = 0;
    for (const pack of packs) {
      try {
        const next = await buildTrekPack({ ...pack.fort, _id: pack.id }, () => {}, pack, true);
        if (next.lastSynced !== pack.lastSynced) updated++;
      } catch { /* keep the last readable snapshot */ }
    }
    return { updated, total: packs.length };
  })().finally(() => { activeSync = null; });
  return activeSync;
}
