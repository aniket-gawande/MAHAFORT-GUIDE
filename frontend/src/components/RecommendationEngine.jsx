import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { staticForts } from '../data/staticForts';
import { fortDetailedData } from '../data/fortDetailedData';
import { useSource } from "../sentinel/useSource";
import { overlaps } from "../sentinel/official";
import { rankForts, START_CITIES } from '../recommendations/recommendationEngine';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const today = () => new Date().toLocaleDateString('en-CA');
const initial = { city: 'Pune', experience: 'beginner', budget: 3000, groupSize: 2, hours: 10, date: today(),
  difficulty: 'Easy', interest: 'any', adventure: 'balanced', travelPreference: 'any' };
const normalize = name => (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export default function RecommendationEngine({ onPlan, compact = false }) {
  const [open, setOpen] = useState(!compact);
  const [profile, setProfile] = useState(initial);
  const [backend, setBackend] = useState([]);
  const [advisories, setAdvisories] = useState(null);
  const [status, setStatus] = useState('Checking fort and advisory data…');
  const [locationStatus, setLocationStatus] = useState('');
  const update = (key, value) => setProfile(p => ({ ...p, [key]: value }));
  const useLocation = () => {
    if (!navigator.geolocation) { setLocationStatus('Location is unavailable in this browser. Choose a city.'); return; }
    setLocationStatus('Requesting location…');
    navigator.geolocation.getCurrentPosition(
      position => { setProfile(p => ({ ...p, city: 'Current location', startCoordinates: [position.coords.latitude, position.coords.longitude] })); setLocationStatus('Using your current position for local ranking only.'); },
      () => setLocationStatus('Location was unavailable or declined. Choose a city.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${API}/forts`, { cache: 'no-store' }).then(r => { if (!r.ok) throw Error(); return r.json(); }),
      fetch(`${API}/safety/advisories`, { cache: 'no-store' }).then(r => { if (!r.ok) throw Error(); return r.json(); })
    ]).then(([forts, reports]) => {
      if (active) { setBackend(forts); setAdvisories(reports); setStatus('Planning shortlist based on current app records and reviewed community advisories.'); }
    }).catch(() => { if (active) setStatus('Recommendations unavailable until fort and advisory services can be checked. Use the directory for reference only.'); });
    return () => { active = false; };
  }, []);

  const candidates = useMemo(() => {
    const byId = new Map(backend.map(f => [f._id, f]));
    const byName = new Map(backend.map(f => [normalize(f.name), f]));
    return staticForts.map(staticFort => {
      const source = byId.get(staticFort._id) || byName.get(normalize(staticFort.name));
      return source ? { ...staticFort, ...source, _id: staticFort._id, advisoryId: source._id } : staticFort;
    });
  }, [backend]);
  const orders=useSource(API+'/sentinel/orders',60000);
  const results=useMemo(()=>{
    if(!advisories||!orders)return [];
    const day=Date.parse(profile.date+'T00:00:00+05:30');
    const eligible=candidates.filter(f=>!orders.data.some(o=>o.fortId===(f.advisoryId||f._id)&&overlaps(o,day,day+86400000)));
    return rankForts(eligible,fortDetailedData,advisories,profile).slice(0,5);
  },[candidates,advisories,profile,orders]);

  const input = 'w-full rounded-lg border border-white/20 bg-[#221e1a] px-3 py-3 text-white focus:border-saffron focus:outline-none';
  return <section aria-labelledby="recommendation-title" className="max-w-6xl mx-auto px-4 sm:px-6 my-10">
    <div className="rounded-2xl border border-saffron/30 bg-[#15120f] p-5 sm:p-7 text-white shadow-xl">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-start justify-between gap-4 text-left">
        <span><span className="block text-xs text-saffron uppercase tracking-widest font-bold">Personalized planning</span><span id="recommendation-title" className="block text-2xl sm:text-3xl font-bold mt-1">Find a suitable fort</span><span className="block text-sm text-gray-300 mt-2">Explainable ranking from experience, budget, travel time, interests and reviewed advisories.</span></span>
        <span className="text-saffron text-2xl" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="mt-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
          <label className="col-span-2 md:col-span-1">Starting city<select className={input} value={profile.city} onChange={e => setProfile(p => ({ ...p, city: e.target.value, startCoordinates: null }))}>{profile.city === 'Current location' && <option>Current location</option>}{Object.keys(START_CITIES).map(city => <option key={city}>{city}</option>)}</select></label>
          <label>Trek experience<select className={input} value={profile.experience} onChange={e => update('experience', e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="experienced">Experienced</option></select></label>
          <label>Group budget (₹)<input className={input} type="number" min="100" max="1000000" value={profile.budget} onChange={e => update('budget', e.target.value)} /></label>
          <label>Group size<input className={input} type="number" min="1" max="50" value={profile.groupSize} onChange={e => update('groupSize', e.target.value)} /></label>
          <label>Available hours<input className={input} type="number" min="2" max="168" value={profile.hours} onChange={e => update('hours', e.target.value)} /></label>
          <label>Travel date<input className={input} type="date" value={profile.date} onChange={e => update('date', e.target.value)} /></label>
          <label>Preferred difficulty<select className={input} value={profile.difficulty} onChange={e => update('difficulty', e.target.value)}><option>Easy</option><option>Moderate</option><option>Hard</option></select></label>
          <label>Historical interest<select className={input} value={profile.interest} onChange={e => update('interest', e.target.value)}><option value="any">Any</option><option value="maratha">Maratha history</option><option value="architecture">Architecture</option><option value="nature">Nature</option><option value="naval">Naval heritage</option></select></label>
          <label>Adventure preference<select className={input} value={profile.adventure} onChange={e => update('adventure', e.target.value)}><option value="relaxed">Relaxed</option><option value="balanced">Balanced</option><option value="challenging">Challenging</option></select></label>
          <label>Travel preference<select className={input} value={profile.travelPreference} onChange={e => update('travelPreference', e.target.value)}><option value="any">Any</option><option value="short">Shorter travel</option><option value="hill">Hill forts</option><option value="sea">Sea forts</option></select></label>
        </div>
        <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={useLocation} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white">Use my location</button><span className="text-xs text-gray-400" role="status">{locationStatus || 'Location is used only on this device for ranking.'}</span></div>
        <p role="status" className="text-sm text-amber-200">{status}</p>
        <p className="text-xs text-gray-400">Weights: risk suitability 35%, experience 25%, budget 15%, distance/time 15%, interest 10%. Scores measure planning fit, not safety clearance. Official closure data is incomplete; check local authorities.</p>
        {advisories && (results.length ? <div className="grid md:grid-cols-2 gap-4">{results.map(result => <article key={result.fort._id} className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-3">
          <div className="flex justify-between gap-3"><div><h3 className="text-xl font-bold">{result.fort.name}</h3><p className="text-sm text-gray-300">{result.fort.location?.district} · {result.difficulty}</p></div><span className="text-saffron text-2xl font-bold" aria-label={`Suitability score ${result.score} out of 100`}>{result.score}<small className="text-sm">/100</small></span></div>
          <p className="text-sm">Estimated group cost: <strong>₹{result.totalCost.toLocaleString()}</strong> · travel proxy: <strong>~{result.distanceKm} km round trip</strong></p>
          <p className="text-xs text-amber-200">Risk information: {result.reports.length ? `${result.reports.length} reviewed caution(s)` : 'No reviewed advisory returned; current conditions unknown'}</p>
          <details className="text-sm"><summary className="cursor-pointer text-saffron font-bold">Why this result and its limits</summary><ul className="list-disc pl-5 mt-2 space-y-1">{result.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul><p className="text-xs text-gray-300 mt-3">Score parts: risk {result.components.risk}/35, experience {result.components.experience}/25, budget {result.components.budget}/15, distance {result.components.distance}/15, interest {result.components.interest}/10.</p><ul className="list-disc pl-5 mt-2 text-xs text-amber-200">{result.limitations.map((limit, i) => <li key={i}>{limit}</li>)}</ul></details>
          {onPlan ? <button onClick={() => onPlan(result.fort._id)} className="inline-block rounded-lg bg-saffron px-5 py-2.5 text-black font-bold">Plan trek</button> : <Link to={`/trip-planner?fort=${encodeURIComponent(result.fort._id)}`} className="inline-block rounded-lg bg-saffron px-5 py-2.5 text-black font-bold">Plan trek</Link>}
        </article>)}</div> : <p className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-200">No fort has enough route, difficulty and location information for this shortlist. Try the directory and confirm a route locally.</p>)}
      </div>}
    </div>
  </section>;
}
