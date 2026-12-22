import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import ExpeditionMap from '../offline/ExpeditionMap';
import Navbar from '../components/Navbar';
import { listPacks, deletePack, listDossiers, deleteDossier } from '../offline/offlineStore';
import { downloadFile } from '../utils/expedition/exportFiles';
import { fortId } from '../data/fortCatalogue';
import { isStale } from '../offline/trekPack';
import { synchronizeSavedPacks } from '../offline/sync';

function RouteSketch({ geometry }) {
  if (!geometry) return <p className="text-amber-300">No verified route geometry is available. Use this pack for reference only; carry a separate verified map or local guide.</p>;
  const lines = geometry.geometry.features.map(f => f.geometry.coordinates);
  const all = lines.flat();
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const x = v => 12 + ((v - minX) / (maxX - minX || 1)) * 276;
  const y = v => 168 - ((v - minY) / (maxY - minY || 1)) * 156;
  return <div><svg role="img" aria-label="Schematic of verified route geometry" viewBox="0 0 300 180" className="w-full max-w-sm rounded-lg bg-[#24201c] border border-white/20">
    {lines.map((line, i) => <polyline key={i} points={line.map(p => `${x(p[0])},${y(p[1])}`).join(' ')} fill="none" stroke="#f3a552" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}
  </svg><p className="text-xs text-gray-400 mt-2">Schematic only. Source: {geometry.source}. No map tiles or turn-by-turn navigation.</p></div>;
}

const formatTime = value => value ? new Date(value).toLocaleString() : 'Never';

export default function OfflinePacks() {
  const { t } = useTranslation();
  const [packs, setPacks] = useState([]);
  const [dossiers, setDossiers] = useState([]);
  const [params, setParams] = useSearchParams();
  const requested = params.get('fort');
  const selected = requested && (packs.find(pack => pack.id === requested) ||
    packs.find(pack => fortId(pack.id) === fortId(requested)));
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(navigator.onLine);
  const [message, setMessage] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [availableBytes, setAvailableBytes] = useState(null);
  const refresh = useCallback(async () => {
    navigator.storage?.estimate?.().then(({ quota, usage }) => {
      if (Number.isFinite(quota) && Number.isFinite(usage)) setAvailableBytes(Math.max(0, quota - usage));
    }).catch(() => {});
    try { const rows = (await listPacks()).sort((a, b) => a.name.localeCompare(b.name)); setPacks(rows); }
    catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }, []);

  const syncAll = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true); setMessage('Synchronizing saved packs…');
    try {
      const { updated, total } = await synchronizeSavedPacks();
      await refresh();
      const msg = `${updated} of ${total} packs refreshed. Check each pack's synchronization time before travel.`;
      setMessage(msg);
      toast.success(`${updated} of ${total} offline packs refreshed.`);
    } catch (error) { setMessage(error.message); toast.error(error.message || 'Sync failed.'); }
    finally { setSyncing(false); }
  }, [refresh]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    listDossiers().then(rows => setDossiers(rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt)))).catch(error => setMessage(error.message));
  }, []);

  async function removeDossier(dossier) {
    if (!window.confirm('Delete this saved PDF from this device?')) return;
    try {
      await deleteDossier(dossier.id);
      setDossiers(rows => rows.filter(row => row.id !== dossier.id));
      setMessage('Saved dossier deleted.');
    } catch (error) { setMessage(error.message); }
  }
  useEffect(() => {
    const onOnline = () => { setOnline(true); syncAll(); };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, [syncAll]);
  useEffect(() => {
    const handler = event => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const remove = async pack => {
    if (!window.confirm(`Delete the offline pack for ${pack.name} from this device?`)) return;
    try { await deletePack(pack.id); if (selected?.id === pack.id) setParams({}); await refresh(); setMessage('Pack deleted from this device.'); toast.success(`${pack.name} pack deleted.`); }
    catch (error) { setMessage(error.message); toast.error(error.message || 'Could not delete pack.'); }
  };
  const open = pack => { setParams({ fort: pack.id }); window.scrollTo(0, 0); };

  return <div className="min-h-screen bg-royal-black text-white"><Navbar /><main className="max-w-5xl mx-auto px-4 pt-28 pb-28 space-y-6">
    <header className="border-l-4 border-saffron pl-5"><p className="text-saffron uppercase tracking-widest text-xs font-bold">{t('offline.eyebrow')}</p><h1 className="text-3xl sm:text-4xl font-bold">{t('offline.title')}</h1><p className="text-gray-300 mt-2">{t('offline.subtitle')}</p></header>
    <div role="status" className="flex flex-wrap gap-3 items-center rounded-xl bg-white/5 border border-white/10 p-4"><span className={`font-bold ${online ? 'text-emerald-300' : 'text-amber-300'}`}>{online ? t('offline.online') : t('offline.offline')}</span><span className="text-gray-400 text-sm">{t('offline.savedCount', { count: packs.length })}</span>
      {availableBytes !== null && <span className="text-sm text-gray-400">{Math.floor(availableBytes / 1048576)} MB available for site storage</span>}
      {online && <button disabled={syncing || packs.length === 0} onClick={syncAll} className="rounded-lg border border-saffron px-4 py-2 text-saffron disabled:opacity-50">{syncing ? t('offline.syncing') : t('offline.syncNow')}</button>}
      {installPrompt && <button onClick={async () => { await installPrompt.prompt(); setInstallPrompt(null); }} className="rounded-lg bg-saffron px-4 py-2 text-black font-bold">{t('offline.installApp')}</button>}
    </div>
    <p className="text-sm text-gray-400">{t('offline.installHelp')}</p>
    <p role="status" className="text-saffron text-sm">{message}</p>
    {!requested && dossiers.length > 0 && <section className="rounded-2xl border border-saffron/25 bg-[#17130f] p-5">
      <h2 className="text-xl font-bold text-saffron">Saved expedition dossiers</h2>
      <p className="mb-3 text-sm text-gray-300">PDF snapshots available on this device.</p>
      {dossiers.map(dossier => <article key={dossier.id} className="flex flex-wrap items-center gap-3 border-t border-white/10 py-3">
        <div className="min-w-0 grow"><h3 className="break-words font-bold">{dossier.name}</h3><p className="text-xs text-gray-300">{formatTime(dossier.savedAt)}</p></div>
        <button onClick={() => downloadFile(dossier.blob, dossier.filename)} className="min-h-11 rounded-lg border border-saffron px-3 text-saffron">Download saved PDF</button>
        <button onClick={() => removeDossier(dossier)} className="min-h-11 rounded-lg border border-white/20 px-3">Delete PDF</button>
      </article>)}
    </section>}
    {loading ? <p role="status">{t('offline.loadingPacks')}</p> : selected ? <div className="space-y-6"><button onClick={() => setParams({})} className="text-saffron underline">{t('offline.allPacks')}</button>
      <section className="rounded-2xl border border-saffron/30 bg-[#17130f] p-5 sm:p-7 space-y-5">
        <h2 className="text-2xl font-bold">{selected.name}</h2><p className="text-gray-300">{Math.ceil(new Blob([JSON.stringify(selected)]).size / 1024)} KB pack data · {selected.district} · {selected.fort.difficulty} · {selected.fort.altitude || 'Altitude unknown'}</p>
        <div className="rounded-xl border border-amber-600 bg-amber-950/50 p-4 text-amber-100 text-sm space-y-1"><p>Downloaded: {formatTime(selected.downloadedAt)}. Last synchronized with fort/advisory API: {formatTime(selected.lastSynced)}.</p>
          {(isStale(selected.lastSynced, 24) || selected.advisoryStatus !== 'downloaded') && <p><strong>Hazards may be stale or unavailable.</strong> Confirm current conditions and official restrictions before leaving.</p>}
          {selected.forecast && <p><strong>Cached forecast only.</strong> Downloaded {formatTime(selected.forecast.downloadedAt)}{isStale(selected.forecast.downloadedAt, 6) ? ' — stale' : ''}. Never treat this as live weather.</p>}
        </div>
        <Link className="inline-block rounded-lg bg-saffron px-4 py-3 font-bold text-black" to={"/guardian/"+selected.id}>Start Trek</Link>
        {selected.map ? <ExpeditionMap key={selected.id} pack={selected} /> : <p className="text-sm text-amber-200">No area map saved. Sync online to check pilot coverage.</p>}
        <section><h3 className="text-xl font-bold text-saffron">Emergency contacts</h3><p className="mt-2"><a href="tel:112" className="mt-1 inline-flex min-h-11 items-center rounded-lg bg-red-800 px-4 font-bold text-white">112 — India emergency response</a> <span className="ml-2 text-sm text-gray-300">Phone network required</span></p><ul>{selected.emergencyContacts?.map((c, i) => <li key={i}>{c.type}: {c.name} · {c.phone} (confirm locally)</li>)}</ul></section>
        <section><h3 className="text-xl font-bold text-saffron">Fort and base village</h3><p className="mt-2">{selected.fort.description}</p><p className="mt-2">Base village: {selected.baseVillage || 'Not recorded'}. Timings: {selected.fort.timings || 'Not recorded'}.</p></section>
        <section><h3 className="text-xl font-bold text-saffron">Route reference</h3><RouteSketch geometry={selected.geometry} />{selected.fort.routes?.length ? <ul className="mt-3 space-y-2">{selected.fort.routes.map((r, i) => <li key={i} className="rounded-lg bg-white/5 p-3"><strong>{r.name || r.title || `Route ${i + 1}`}</strong><p className="text-sm text-gray-300">{r.startPoint || ''} · {r.distance || 'Distance unknown'} · {r.duration || r.time || 'Time unknown'}</p><p className="text-sm">{r.description || r.desc || ''}</p></li>)}</ul> : <p className="text-sm text-amber-200 mt-2">No route description is recorded.</p>}</section>
        <section><h3 className="text-xl font-bold text-saffron">Advisories at last sync</h3>{selected.advisories?.length ? <ul>{selected.advisories.map(a => <li key={a.id} className="my-2 rounded-lg border border-red-500/30 p-3"><strong>{a.level} · {a.kind}</strong><p>{a.description}</p></li>)}</ul> : <p>No advisory was saved. This does not mean the route is safe.</p>}</section>
        <section><h3 className="text-xl font-bold text-saffron">Safety information</h3><ul className="list-disc pl-5 mt-2 space-y-1">{(selected.safetyNotes || []).map((a, i) => <li key={i}>{typeof a === 'string' ? a : a.msg || a.message}</li>)}</ul></section>
        <section><h3 className="text-xl font-bold text-saffron">Checklist</h3><ul className="list-disc pl-5 mt-2 space-y-1">{(selected.checklist || []).map((item, i) => <li key={i}>{item}</li>)}</ul></section>
        <section><h3 className="text-xl font-bold text-saffron">Saved itinerary</h3>{selected.itinerary ? <div className="mt-2 text-sm"><p>Start: {selected.itinerary.startDate || 'Not set'} · Group: {selected.itinerary.groupSize}</p><ol className="list-decimal pl-5">{selected.itinerary.days?.map((d, i) => <li key={i}>{(d.forts || []).map(f => f.name).join(', ')} · {d.startTime || 'Time not set'}{d.notes && <p className="text-gray-300">{d.notes}</p>}</li>)}</ol></div> : <p>No itinerary saved for this fort.</p>}</section>
        <section><h3 className="text-xl font-bold text-saffron">History</h3>{selected.historicalTimeline?.length ? <ul className="mt-2 space-y-2">{selected.historicalTimeline.map((item, i) => <li key={i}><strong>{item.year}: {item.title}</strong> — {item.desc}</li>)}</ul> : <p>{selected.fort.historicalSignificance || selected.fort.history?.brief || 'No detailed history saved.'}</p>}</section>

        <section><h3 className="text-xl font-bold text-saffron">Downloaded forecast</h3>{selected.forecast?.points?.length ? <><p className="text-xs text-amber-200">{selected.forecast.source}, area: {selected.forecast.area}. Cached {formatTime(selected.forecast.downloadedAt)}. Not live.</p><ul className="mt-2 space-y-1">{selected.forecast.points.map((p, i) => <li key={i}>{formatTime(p.time)}: {p.tempC}°C, {p.description}, rain chance {p.rainProbability}%</li>)}</ul></> : <p>No forecast downloaded. Check current weather before travel.</p>}</section>
      </section></div> : packs.length ? <div className="grid sm:grid-cols-2 gap-4">{packs.map(pack => <article key={pack.id} className="rounded-xl bg-[#17130f] border border-white/10 p-5"><h2 className="text-xl font-bold">{pack.name}</h2><p className="text-gray-300 text-sm">{pack.district} · downloaded {formatTime(pack.downloadedAt)}</p><p className="text-amber-200 text-xs mt-2">Last sync: {formatTime(pack.lastSynced)}{isStale(pack.lastSynced, 24) ? ' · Check for updates' : ''}</p><div className="flex flex-wrap gap-3 mt-4"><button onClick={() => open(pack)} className="bg-saffron text-black rounded-lg px-4 min-h-11 font-bold">{t('offline.openPack')}</button><button onClick={() => remove(pack)} className="border border-red-500/50 text-red-300 rounded-lg px-4 min-h-11">{t('offline.delete')}</button></div></article>)}</div> : <div className="rounded-xl border border-white/10 p-8 text-center"><p>{t('offline.noPacks')}</p><Link to="/forts" className="inline-block mt-4 bg-saffron text-black px-5 py-3 rounded-lg font-bold">{t('offline.chooseFort')}</Link></div>}
  </main></div>;
}
