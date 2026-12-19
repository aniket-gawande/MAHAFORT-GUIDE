import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assessPlanningRisk } from '../utils/safetyRisk';
import { buildTrekPack } from '../offline/trekPack';
import { getPack } from '../offline/offlineStore';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function SafetyPanel({ fort }) {
  const [advisories, setAdvisories] = useState([]);
  const [status, setStatus] = useState('Checking reviewed advisories…');
  const [kind, setKind] = useState('Trail obstruction');
  const [description, setDescription] = useState('');
  const [groupSize, setGroupSize] = useState(2);
  const [experience, setExperience] = useState('beginner');
  const [rain, setRain] = useState(false);
  const [message, setMessage] = useState('');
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

  const submit = async e => {
    e.preventDefault();
    setMessage('Submitting…');
    try {
      const response = await fetch(`${API}/safety/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fortId: fort._id, kind, description }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.message || 'Submission failed');
      setDescription('');
      setMessage(data.message);
      toast.success(data.message || 'Hazard report submitted for review.');
    } catch (error) {
      const msg = error.message || 'Could not submit the report';
      setMessage(msg);
      toast.error(msg);
    }
  };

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

  return <section aria-labelledby="safety-title" className="rounded-2xl border border-saffron/30 bg-[#17130f] p-5 sm:p-7 text-white space-y-5">
    <Link className="inline-block text-saffron underline" to={`/sentinel?fort=${encodeURIComponent(fort._id)}&group=${groupSize}`}>Assess My Trek Risk</Link>
    <div><p className="text-saffron text-xs font-bold uppercase tracking-widest">Plan · Check · Share</p>
      <h2 id="safety-title" className="text-2xl sm:text-3xl font-bold">Trek safety desk</h2>
      <p className="text-gray-300 text-sm mt-2">A planning aid using fort difficulty, your inputs and reviewed reports. Conditions can change after this check.</p></div>
    <div className="flex flex-wrap gap-3"><Link to={`/trip-planner?fort=${encodeURIComponent(fort._id)}`} className="rounded-lg bg-saffron px-5 py-3 text-black font-bold">Create itinerary</Link><button type="button" disabled={saving} onClick={downloadPack} className="rounded-lg border border-saffron px-5 py-3 text-saffron font-bold disabled:opacity-50">{saving ? 'Saving…' : packReady ? 'Refresh offline trek pack' : 'Download offline trek pack'}</button><Link to={packReady ? `/offline?fort=${encodeURIComponent(fort._id)}` : "/offline"} className="rounded-lg border border-white/20 px-5 py-3 text-white font-bold">{packReady ? 'Open this pack' : 'Offline packs'}</Link></div>
    {saving && <progress aria-label="Trek pack download progress" value={progress} max="100" className="w-full accent-orange-500" />}
    <p role="status" aria-live="polite" className="text-xs text-saffron">{packMessage}</p>
    <p className="text-xs text-gray-400">Saved packs are available on this device. Weather and advisories are dated snapshots.</p>
    <div className="grid sm:grid-cols-3 gap-3">
      <label className="text-sm">Group size<input aria-label="Group size" type="number" min="1" max="50" value={groupSize} onChange={e => setGroupSize(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-lg bg-white/10 border border-white/20 p-3 text-white" /></label>
      <label className="text-sm">Trek experience<select value={experience} onChange={e => setExperience(e.target.value)} className="mt-1 w-full rounded-lg bg-[#28231e] border border-white/20 p-3 text-white"><option value="beginner">Beginner</option><option value="experienced">Experienced</option></select></label>
      <label className="text-sm flex items-center gap-3 pt-6"><input type="checkbox" checked={rain} onChange={e => setRain(e.target.checked)} className="w-5 h-5" /> Rain or wet trail expected</label>
    </div>
    <div role="status" className={`rounded-xl p-4 border ${!canAssess ? 'bg-amber-950 border-amber-500' : risk === 'High' ? 'bg-red-950 border-red-500' : risk === 'Elevated' ? 'bg-amber-950 border-amber-500' : 'bg-emerald-950 border-emerald-600'}`}>
      <strong>{canAssess ? risk + ' planning risk' : 'Insufficient information to assess risk'}</strong><p className="text-sm mt-1">{!canAssess ? 'Confirm route difficulty and current advisories before planning your trek.' : risk === 'High' ? 'Reconsider this trek or seek local expert guidance.' : risk === 'Elevated' ? 'Review route, weather and group capability before travel.' : 'No high risk input detected. Confirm current route and weather locally.'}</p>
    </div>
    <div><h3 className="font-bold text-lg">{status}</h3>{advisories.length ? <ul className="mt-2 space-y-2">{advisories.map(a => <li key={a.id} className="rounded-lg bg-white/5 border border-white/10 p-3 text-sm"><strong className="text-saffron">{a.level} · {a.kind}</strong><p>{a.description}</p><small className="text-gray-400">Reviewed {new Date(a.reviewedAt).toLocaleString()}</small></li>)}</ul> : <p className="text-sm text-gray-400 mt-1">No reviewed reports displayed. Absence of reports is not proof of safety.</p>}</div>
    <button type="button" onClick={download} className="text-xs text-gray-400 underline">Export text snapshot instead</button>
    <form onSubmit={submit} className="border-t border-white/10 pt-5 space-y-3"><h3 className="font-bold text-lg">Report a trail hazard</h3><p className="text-sm text-gray-300">Reports enter a moderation queue and are not public until reviewed.</p>
      <label className="block text-sm">Hazard type<select value={kind} onChange={e => setKind(e.target.value)} className="mt-1 w-full rounded-lg bg-[#28231e] border border-white/20 p-3 text-white">{['Trail obstruction','Slippery terrain','Weather','Wildlife','Other'].map(k => <option key={k}>{k}</option>)}</select></label>
      <label className="block text-sm">What did you observe?<textarea required minLength="15" maxLength="1000" value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full rounded-lg bg-white/10 border border-white/20 p-3 text-white" rows="3" placeholder="Describe the location and condition; avoid personal details." /></label>
      <button type="submit" className="rounded-lg bg-white/10 border border-white/20 px-5 py-3 font-bold hover:bg-white/20">Submit for review</button><p aria-live="polite" className="text-sm text-saffron">{message}</p></form>
  </section>;
}
