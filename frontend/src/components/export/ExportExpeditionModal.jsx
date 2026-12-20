import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiDownload, FiX } from 'react-icons/fi';
import { saveDossier } from '../../offline/offlineStore';
import { dossierFilename, downloadFile, expeditionText } from '../../utils/expedition/exportFiles';

const fields = [
  ['sentinel', 'Sentinel risk report'], ['budget', 'Visual budget & cost chart'],
  ['checklist', 'Smart packing checklist'], ['bahirji', 'Bahirji AI route brief'],
];

export default function ExportExpeditionModal({ data, onClose }) {
  const dialog = useRef(null);
  const sentinel = data.forts.some(fort => fort.assessment);
  const bahirji = data.forts.some(fort => fort.brief);
  const [options, setOptions] = useState({ theme: 'obsidian', sentinel, budget: true, checklist: true, bahirji, save: false });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState('');
  const parchment = options.theme === 'parchment';
  const set = (key, value) => setOptions(current => ({ ...current, [key]: value }));
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function exportPdf() {
    setBusy(true);
    setSaved(false);
    setStatus('Generating PDF…');
    try {
      const { createExpeditionPdf } = await import('../../utils/expedition/downloadExpeditionPdf');
      const blob = await createExpeditionPdf(data, options);
      if (!blob.size) throw new Error('Empty export');
      const filename = dossierFilename(data, options.theme);
      downloadFile(blob, filename);
      if (options.save) {
        try {
          await saveDossier({ id: data.code + '-' + options.theme, name: data.title, filename, savedAt: new Date().toISOString(), blob });
          setSaved(true);
          setStatus('PDF downloaded and saved to Offline Packs.');
        } catch {
          setStatus('PDF downloaded. Device storage could not save a copy.');
        }
      } else setStatus('PDF download started.');
    } catch (error) {
      console.warn('Expedition dossier export failed:', error?.cause?.message || error?.message);
      if (error?.code === 'DOSSIER_FONTS') setStatus(error.message);
      else if (error?.name === 'ChunkLoadError' || /loading chunk|dynamically imported module/i.test(error?.message || '')) {
        setStatus('The PDF tools could not load. Reconnect if offline, refresh this page, and try again.');
      } else setStatus('The PDF could not be generated. Try again or download the text version.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="expedition-export-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-3xl border border-saffron/35 bg-[#151713] p-5 text-white shadow-2xl backdrop:bg-black/80 sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-3">
      <div><h2 id="expedition-export-title" className="font-cinematic text-xl font-bold sm:text-2xl">Export expedition dossier</h2><p className="mt-1 text-sm text-gray-300">Choose a format and the sections to include.</p></div>
      <button type="button" disabled={busy} onClick={onClose} aria-label="Close export" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20"><FiX aria-hidden="true" /></button>
    </div>
    <div className="grid gap-4 sm:grid-cols-[1.1fr_1fr]">
      <fieldset disabled={busy} className="space-y-2"><legend className="mb-2 text-sm font-bold">PDF theme</legend>
        {[['obsidian', 'Digital Obsidian'], ['parchment', 'Print-safe Parchment']].map(([id, label]) => <label key={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/20 p-2 text-sm">
          <input type="radio" name="dossier-theme" checked={options.theme === id} onChange={() => set('theme', id)} className="accent-orange-500" />{label}
        </label>)}
      </fieldset>
      <div aria-label="PDF theme preview" className={`overflow-hidden rounded-xl border p-3 ${parchment ? 'border-[#ddd5c5] bg-[#f7f4ec] text-[#1d1c18]' : 'border-[#80613c] bg-[#0b0d0a] text-[#f3efe6]'}`}>
        <div className={`h-1 rounded-full ${parchment ? 'bg-[#895008]' : 'bg-[#f2ad55]'}`} />
        <p className="my-3 font-cinematic text-sm font-bold">{data.title}</p>
        <div className="grid grid-cols-3 gap-2" aria-hidden="true">{['Route', 'Team', 'Plan'].map(label => <span key={label} className={`rounded border px-1.5 py-2 text-center text-[10px] ${parchment ? 'border-[#ddd5c5] bg-white' : 'border-[#383a30] bg-[#231c12]'}`}>{label}</span>)}</div>
      </div>
    </div>
    <fieldset className="my-4 space-y-0.5" disabled={busy}><legend className="mb-2 text-sm font-bold">Include in export</legend>
      {fields.map(([key, label]) => {
        const available = key === 'sentinel' ? sentinel : key === 'bahirji' ? bahirji : true;
        return <label key={key} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" checked={options[key]} disabled={!available}
          onChange={event => set(key, event.target.checked)} className="accent-orange-500" />{label}{!available && <small className="text-gray-400">{key === 'bahirji' && sentinel ? 'Use Explain with Bahirji first' : 'Unavailable'}</small>}</label>;
      })}
    </fieldset>
    {'indexedDB' in window && <label className="mb-4 flex min-h-11 items-center gap-3 rounded-lg bg-white/5 px-3 text-sm">
      <input type="checkbox" checked={options.save} disabled={busy} onChange={event => set('save', event.target.checked)} className="accent-orange-500" />Save copy to Offline Packs
    </label>}
    <div className="flex flex-wrap items-center gap-3">
      <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-saffron px-4 font-bold text-black disabled:opacity-50" type="button" disabled={busy || !data.forts.length} onClick={exportPdf}>
        <FiDownload aria-hidden="true"/> {busy ? 'Generating PDF…' : 'Download PDF dossier'}
      </button>
      <button type="button" disabled={busy || !data.forts.length} onClick={() => downloadFile(expeditionText(data, options), dossierFilename(data, options.theme, 'txt'))} className="min-h-11 text-sm text-gray-300 underline">Download plain .txt</button>
    </div>
    <p role="status" className="mt-3 text-sm text-saffron">{status}</p>
    {saved && <Link className="mt-1 inline-block text-sm text-saffron underline" to="/offline" onClick={onClose}>View saved dossiers</Link>}
  </dialog>;
}
