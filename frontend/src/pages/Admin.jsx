import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import OrdersAdmin from '../sentinel/OrdersAdmin';
import Navbar from '../components/Navbar';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const isPrivate = report => report.submissionType === 'feedback' || report.stillActive === false;

function ReportPhoto({ id, token }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let url;
    setSource('');
    setError('');
    fetch(API + '/safety/admin/reports/' + encodeURIComponent(id) + '/photo', {
      headers: { Authorization: 'Bearer ' + token }, signal: controller.signal, cache: 'no-store',
    })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setSource(url);
      })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load the attachment.'); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [open, id, token]);
  return <div className="mt-3">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 rounded-lg border border-white/30 px-4">
      {open ? 'Hide attachment' : 'View attachment'}
    </button>
    {open && (source ? <img src={source} alt="Attachment submitted with the report" className="mt-3 max-h-64 max-w-full rounded-lg object-contain" />
      : <p role="status" className="mt-2 text-sm">{error || 'Loading attachment...'}</p>)}
  </div>;
}

export default function Admin() {
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [aiStats,setAiStats]=useState(null);
  const [reports, setReports] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async auth => {
    const r = await fetch(`${API}/safety/admin/reports`, { headers: { Authorization: `Bearer ${auth}` } });
    if (!r.ok) throw Error('Could not load reports');
    setReports(await r.json());
  };
  const login = async e => {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const r = await fetch(`${API}/safety/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await r.json();
      if (!r.ok) throw Error(data.message || 'Sign-in failed');
      setPassword(''); setToken(data.token); await load(data.token);
      toast.success('Admin signed in.');
    } catch (error) { setMessage(error.message); toast.error(error.message || 'Sign-in failed'); } finally { setBusy(false); }
  };
  const decide = async (report, status, level) => {
    setBusy(true); setMessage('');
    try {
      const r = await fetch(`${API}/safety/admin/reports/${report.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status, level }) });
      const data = await r.json(); if (!r.ok) throw Error(data.message || 'Update failed');
      await load(token);
      const result = status === 'approved' && isPrivate(report) ? 'Marked reviewed. Submission remains private.' : `Report ${status}.`;
      setMessage(result);
      toast.success(result);
    } catch (error) { setMessage(error.message); toast.error(error.message || 'Update failed'); } finally { setBusy(false); }
  };
  return <div className="min-h-screen bg-[#0b0b0b] text-white"><Navbar /><main className="max-w-5xl mx-auto px-4 pt-24 pb-16">
    <div className="border-l-4 border-saffron pl-5 mb-8"><p className="text-saffron text-xs font-bold uppercase tracking-widest">MahaFort Guide</p><h1 className="text-3xl sm:text-4xl font-bold">Safety and feedback moderation</h1><p className="text-gray-300 mt-2">Active hazards and route updates can become community advisories. General feedback and inactive hazards stay in this queue.</p></div>
    {!token ? <form onSubmit={login} className="max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4"><label className="block">Administrator password<input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-lg bg-black border border-white/20 p-3" /></label><button disabled={busy} className="rounded-lg bg-saffron text-black font-bold px-5 py-3 disabled:opacity-50">Sign in</button></form> : <>
      <details className="py-4"><summary>Aggregate Bahirji usage</summary><button onClick={async()=>{try{const r=await fetch(API+'/bahirji/analytics',{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error();setAiStats(await r.json());toast.success('Analytics refreshed.');}catch{setMessage('Analytics unavailable.');toast.error('Analytics unavailable.');}}}>Refresh metrics</button>{aiStats&&<p>{aiStats.requests} requests ? {aiStats.failures} failures ? mean response {aiStats.meanLatencyMs??'?'} ms ? first text {aiStats.meanTimeToTextMs??'?'} ms. Current server process.</p>}</details><OrdersAdmin token={token}/><div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold">Reports ({reports.length})</h2><button onClick={() => { setToken(''); setReports([]); toast.success('Admin signed out.'); }} className="border border-white/30 rounded-lg px-4 py-2">Sign out</button></div>
      {reports.length === 0 && <p className="text-gray-300">No reports submitted yet.</p>}
      <div className="space-y-4">{reports.map(report => <article key={report.id} className="rounded-2xl border border-white/10 bg-[#191919] p-5">
        <div className="flex flex-wrap justify-between gap-2"><h3 className="text-lg font-bold text-saffron">{report.fortId} · {report.kind}</h3><span className="text-sm text-gray-300">{report.status}</span></div>
        <p className="my-3 whitespace-pre-wrap break-words">{report.description}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-300">
          {isPrivate(report) && <li>Private review</li>}
          {report.affectedSection && <li>Section {report.affectedSection}</li>}
          {report.severity && <li>Reported severity {report.severity}</li>}
          {report.observedAt && <li>Observed {new Date(report.observedAt).toLocaleString()}</li>}
          <li>Submitted {new Date(report.createdAt).toLocaleString()}</li>
        </ul>
        {report.hasPhoto && <ReportPhoto id={report.id} token={token} />}
        {report.status === 'pending' ? <div className="flex flex-wrap gap-2 mt-4">
          {isPrivate(report) ? <button disabled={busy} onClick={() => decide(report, 'approved')} className="rounded-lg bg-saffron px-4 py-2 font-bold text-black disabled:opacity-50">Mark reviewed</button> : <>
            <button disabled={busy} onClick={() => decide(report, 'approved', 'Caution')} className="rounded-lg bg-amber-600 px-4 py-2 font-bold disabled:opacity-50">Publish caution</button>
            <button disabled={busy} onClick={() => decide(report, 'approved', 'Avoid route')} className="rounded-lg bg-red-700 px-4 py-2 font-bold disabled:opacity-50">Publish avoid route</button>
          </>}
          <button disabled={busy} onClick={() => decide(report, 'rejected')} className="rounded-lg border border-white/30 px-4 py-2 disabled:opacity-50">Reject</button>
        </div> : report.status === 'approved' && !isPrivate(report) && <button disabled={busy} onClick={() => decide(report, 'resolved')} className="mt-4 rounded-lg border border-white/30 px-4 py-2 disabled:opacity-50">Resolve advisory</button>}
      </article>)}</div></>}
    <p role="status" className="mt-5 text-saffron">{message}</p>
  </main></div>;
}
