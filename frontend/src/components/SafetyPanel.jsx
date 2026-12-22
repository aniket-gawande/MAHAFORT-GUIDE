import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiFlag } from 'react-icons/fi';
import { assessPlanningRisk } from '../utils/safetyRisk';
import { buildTrekPack } from '../offline/trekPack';
import { getPack } from '../offline/offlineStore';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function SafetyPanel({ fort, onReport }) {
  const [advisories, setAdvisories] = useState([]);
  const [status, setStatus] = useState('Checking reviewed advisories…');
  const [groupSize, setGroupSize] = useState(2);
  const [experience, setExperience] = useState('beginner');
  const [rain, setRain] = useState(false);
  const [packReady, setPackReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [packMessage, setPackMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setAdvisories([]);
    setStatus('Checking reviewed advisories…');
    fetch(`${API}/safety/advisories/${encodeURIComponent(fort._id)}`)
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(rows => { if (active) { setAdvisories(rows); setStatus('Reviewed community advisories'); } })
      .catch(() => { if (active) setStatus('Advisories unavailable — check again before departure'); });
    return () => { active = false; };
  }, [fort._id]);
  useEffect(() => { getPack(fort._id).then(pack => setPackReady(!!pack)).catch(() => setPackReady(false)); }, [fort._id]);

  const canAssess = /easy|moderate|hard|difficult/i.test(fort.difficulty || '') && status === 'Reviewed community advisories';
  const risk = assessPlanningRisk(fort.difficulty, experience, rain, advisories);

  const download = () => {
    const lines = [
      `MAHAFORT GUIDE — OFFLINE SAFETY PACK`, `Downloaded: ${new Date().toLocaleString()}`,
      `Fort: ${fort.name}`, `District: ${fort.location?.district || 'Unknown'}`,
      `Difficulty: ${fort.difficulty || 'Unknown'}`, `Group size: ${groupSize}`,
      `Planning risk: ${risk} (self-reported conditions; not a safety clearance)`,
      `112: India emergency response. Carry a charged phone, water, light and first aid.`,
      `Tell a trusted person your route and return time. Check official local restrictions and current conditions.`,
      `Reviewed advisories at download time:`,
      ...(advisories.length ? advisories.map(a => `${a.level} — ${a.kind}: ${a.description} (reviewed ${new Date(a.reviewedAt).toLocaleString()})`) : ['None returned by the server. This does not mean the route is safe.']),
      `This file is a snapshot. It has no offline map or live updates. Do not use it as a navigation aid.`
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `MahaFort_${fort._id}_Safety_Pack.txt`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`${fort.name} safety snapshot downloaded.`);
  };

  const downloadPack = async () => {
    setSaving(true); setProgress(0); setPackMessage('Starting download…');
    try {
      const previous = await getPack(fort._id);
      await buildTrekPack(fort, (percent, stage) => { setProgress(percent); setPackMessage(stage); }, previous);
      setPackReady(true);
      setPackMessage('Pack saved on this device. Open it in Offline trek packs.');
      toast.success(`${fort.name} offline trek pack saved.`);
    } catch (error) {
      const msg = error.message || 'Could not save pack.';
      setPackMessage(msg);
      toast.error(msg);
    }
    finally { setSaving(false); }
  };

  const advisoryLabel = status === 'Reviewed community advisories'
    ? (advisories.length ? `${advisories.length} published ${advisories.length === 1 ? 'advisory' : 'advisories'}` : 'No reviewed advisories returned')
    : status;
  const plannerQuery = new URLSearchParams({ fort: fort._id, group: groupSize });
  const sentinelQuery = new URLSearchParams({
    fort: fort._id, group: groupSize, experience: experience === 'experienced' ? 'Experienced' : 'Beginner',
  });

  return <section aria-labelledby="safety-title" className="rounded-2xl border border-saffron/25 bg-[#17130f] px-4 py-3 text-white sm:px-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 id="safety-title" className="font-cinematic text-lg font-bold">Trek safety desk</h2>
        <p role="status" className="text-sm text-gray-300">{advisoryLabel}</p>
      </div>
      <button type="button" onClick={onReport} aria-haspopup="dialog" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-saffron/40 px-3 text-sm font-semibold text-saffron hover:bg-saffron/10">
        <FiFlag aria-hidden="true" /> Report via Bahirji
      </button>
    </div>
    <details className="mt-2 border-t border-white/10">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-saffron">Safety tools and offline pack</summary>
      <div className="space-y-4 pb-2">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Group size<input type="number" min="1" max="50" value={groupSize} onChange={e => setGroupSize(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-lg border border-white/20 bg-white/10 p-2" /></label>
          <label className="text-sm">Trek experience<select value={experience} onChange={e => setExperience(e.target.value)} className="mt-1 w-full rounded-lg border border-white/20 bg-[#28231e] p-2"><option value="beginner">Beginner</option><option value="experienced">Experienced</option></select></label>
          <label className="flex min-h-11 items-center gap-2 self-end text-sm"><input type="checkbox" checked={rain} onChange={e => setRain(e.target.checked)} /> Wet trail expected</label>
        </div>
        <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-200">
          {canAssess ? `${risk} planning risk from these inputs and reviewed reports.` : 'Current route risk cannot be estimated from the available data.'} Confirm trail conditions before travel.
        </p>
        {advisories.length > 0 && <ul className="space-y-2">{advisories.map(advisory => <li className="rounded-lg border border-white/10 p-3 text-sm" key={advisory.id}>
          <strong className="text-saffron">{advisory.level} · {advisory.kind}</strong>
          {advisory.affectedSection && <p>{advisory.affectedSection}</p>}<p>{advisory.description}</p>
          <small className="text-gray-400">Reviewed {new Date(advisory.reviewedAt).toLocaleString()}</small>
        </li>)}</ul>}
        <div className="flex flex-wrap items-center gap-2">
          <Link className="min-h-11 rounded-lg bg-saffron px-4 py-3 text-black font-bold" to={"/guardian/"+fort._id}>Start Trek</Link>
          <Link className="inline-flex min-h-11 items-center rounded-lg bg-saffron px-3 text-sm font-bold text-black" to={`/sentinel?${sentinelQuery}`}>Open Sentinel risk check</Link>
          <Link className="inline-flex min-h-11 items-center rounded-lg border border-saffron/40 px-3 text-sm font-bold text-saffron" to={`/trip-planner?${plannerQuery}`}>Create itinerary</Link>
          <button type="button" disabled={saving} onClick={downloadPack} className="min-h-11 rounded-lg border border-white/20 px-3 text-sm font-bold disabled:opacity-50">{saving ? 'Saving…' : packReady ? 'Refresh offline pack' : 'Download Complete Trek Pack'}</button>
          {packReady && <Link className="inline-flex min-h-11 items-center px-2 text-sm text-saffron underline" to={`/offline?fort=${encodeURIComponent(fort._id)}`}>Open pack</Link>}
        </div>
        {saving && <progress aria-label="Trek pack download progress" value={progress} max="100" className="w-full accent-orange-500" />}
        {packMessage && <p role="status" className="text-sm text-saffron">{packMessage}</p>}
        <button type="button" onClick={download} className="min-h-11 text-xs text-gray-300 underline">Export text snapshot</button>
        <div aria-label="Emergency numbers" className="flex flex-wrap items-center gap-3 rounded-lg border border-red-900/70 bg-red-950/40 px-3 text-sm text-red-100">
          <a className="inline-flex min-h-11 items-center underline" href="tel:112">Emergency 112</a>
          <a className="inline-flex min-h-11 items-center underline" href="tel:100">Police 100</a>
          <a className="inline-flex min-h-11 items-center underline" href="tel:108">Ambulance 108</a>
        </div>
      </div>
    </details>
  </section>;
}
