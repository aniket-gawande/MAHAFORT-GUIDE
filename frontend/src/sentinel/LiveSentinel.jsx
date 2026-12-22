import React,{useEffect,useMemo,useRef,useState} from 'react';
import {useSource} from './useSource';
import {forecastUrl} from './official';
import {istDate} from './model';
import {rehearsal} from './rehearsal';
import {advanceTimeline,dynamicAssessment,notificationKey,returnWindow} from './dynamic';
import {saveSentinel} from '../guardian/store';
import {resolveFortDestination} from '../data/fortCoordinates';
import {limits} from '../guardian/geo';

const api=process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const defaults={enabled:false,minutes:15,fullOnly:false};
const format=t=>new Date(t).toLocaleString();
function scenario(start,fort){
  const fixture=rehearsal(start-86400000);
  return {baseline:{plan:{fort,date:istDate(start),hours:2,group:2,experience:'Beginner',gear:['Water','Trek footwear']}},
    sources:{weather:{at:start,data:{...fixture,at:start}},reports:{at:start,data:[{level:'Caution',description:'Simulation: wet steps on the return route.'}]},
    orders:{at:start,data:[]},conditions:{at:start,data:{checkedAt:new Date(start).toISOString(),alerts:[]}}}};
}
function sourceSummary(row,at){
  if(!row?.at)return 'unavailable';
  return (row.fresh?'within freshness window':'stale')+' / '+Math.max(0,Math.floor((at-row.at)/60000))+' min old';
}
export default function LiveSentinel({session,points,fix,fort,pack,baseline,active,online,now}){
  const saved=session.sentinelLive;
  const [initial]=useState(()=>saved || {});
  const [settings,setSettings]=useState(initial.settings || defaults);
  const [entries,setEntries]=useState(initial.entries || []);
  const [notice,setNotice]=useState(''),[storageError,setStorageError]=useState('');
  const lastNotice=useRef(initial.lastNotice),timeline=useRef(initial.entries || []);
  const demo=useMemo(()=>session.simulation?scenario(session.started,session.fort):null,[session.simulation,session.started,session.fort]);
  const connected=active && online && !demo;
  const destination=resolveFortDestination(fort);
  const coords=pack?.map?.center || (destination && !destination.isApproximate?destination.fortCoords?.slice().reverse():null);
  const url=coords?forecastUrl({lat:coords[1],lng:coords[0]}):null;
  const id=encodeURIComponent(fort?.apiId || session.fort);
  const weather=useSource(connected?url?.replace('forecast_days=16','forecast_days=3'):null,1800000);
  const reports=useSource(connected?api+'/safety/advisories/'+id:null,60000);
  const conditions=useSource(connected?api+'/sentinel/conditions/'+id:null,180000);
  const orders=useSource(connected?api+'/sentinel/orders':null,60000);
  const [sourceCache,setSourceCache]=useState(()=>({
    ...(pack?.sentinelWeather?{weather:pack.sentinelWeather}:{}),
    ...(pack?.advisoriesAt?{reports:{data:pack.advisories,at:Date.parse(pack.advisoriesAt)}}:{}),
    ...initial.sources
  }));
  useEffect(()=>{
    const updates=Object.entries({weather,reports,conditions,orders}).filter(([,r])=>r?.data);
    if(updates.length)setSourceCache(old=>({...old,...Object.fromEntries(updates.map(([k,r])=>[k,{at:r.at,data:r.data}]))}));
  },[weather,reports,conditions,orders]);
  const sources=demo?.sources || sourceCache;
  const [plan]=useState(()=>demo?.baseline || initial.baseline || (
    baseline && !baseline.simulated && baseline.plan?.fort===session.fort && baseline.plan.date===istDate(session.started) &&
    (!session.route || session.route===baseline.routeName)?baseline:null));
  const tick=Math.floor(now/30000);
  const at=Math.max(session.started,tick*30000,session.last?.time || 0, ...Object.values(sources).map(r=>r.at || 0));
  const window=useMemo(()=>fix && fix.accuracy<=limits.accuracy && at-fix.time<=limits.staleMs?returnWindow(session,points,at):null,[session,points,at,fix]);
  const assessment=useMemo(()=>dynamicAssessment({session,points,fort,pack,baseline:plan,sources,now:at,window}),[session,points,fort,pack,plan,sources,at,window]);
  const shown=active?assessment:saved?.current || initial.current || assessment;
  const lastWrite=useRef('');
  useEffect(()=>{
    if(!active)return;
    const next=advanceTimeline(timeline.current,assessment);
    if(next!==timeline.current){timeline.current=next;setEntries(next);}
    const key=notificationKey(assessment,settings,lastNotice.current,assessment.at);
    if(key){
      lastNotice.current={key,at:assessment.at};
      setNotice([assessment.status,assessment.turn].join(' / '));
    }else if(!settings.enabled || !assessment.attention)setNotice('');
    const signature=JSON.stringify([assessment.at,next.at(-1)?.at,settings,lastNotice.current,session.segment,assessment.states]);
    if(signature===lastWrite.current)return;
    lastWrite.current=signature;
    saveSentinel(session.id,session.segment,{baseline:plan,sources,current:assessment,entries:next,settings,lastNotice:lastNotice.current})
      .then(()=>setStorageError('')).catch(()=>{lastWrite.current='';setStorageError('Assessment could not be saved to this device.');});
  },[assessment,settings,active,plan,sources,session.id,session.segment]);
  const forecast=pack?.forecast;
  const point=forecast?.points?.find(p=>Date.parse(p.time)>=shown.at && Date.parse(p.time)-shown.at<3*3600000);
  return <section className="live-sentinel"><small>SENTINEL 2.0 {session.simulation?' / SIMULATION':''}</small><h2>{shown.status}</h2>
    <p>{active?'Reassessed':'Last assessment'} {format(shown.at)} / {shown.confidence}{shown.score!==null?' / Sentinel score '+shown.score+'/100':''}</p>
    <h3>Turnaround advisory</h3><p>{shown.turn}</p>
    <p>{shown.daylight===null?'Daylight unavailable':Math.max(0,shown.daylight)+' min until sunset'} / {shown.solarSource}. {shown.window?'Return movement estimate '+shown.window.low+'–'+shown.window.high+' min at observed speeds. Excludes rests and changing terrain.':'Return estimate needs recent, continuous, reliable movement.'}</p>
    <p>{Math.floor(shown.elapsed)} min elapsed / {shown.planned===null?'Planned duration unavailable':Math.round(shown.planned)+' min planned · '+shown.over}. {shown.window?'Observed moving pace '+(shown.window.pace*3.6).toFixed(1)+' km/h.':''}</p>
    {shown.currentWeather && <p>Cached hourly forecast / {shown.currentWeather.hour} IST / {[
      Number.isFinite(shown.currentWeather.temperature) && shown.currentWeather.temperature+' ?C',
      Number.isFinite(shown.currentWeather.rain) && shown.currentWeather.rain+'% rain probability',
      Number.isFinite(shown.currentWeather.wind) && shown.currentWeather.wind+' km/h wind'
    ].filter(Boolean).join(' / ')} / {sourceSummary(shown.sources.weather,shown.at)}</p>}
    <h3>Hazard advisories</h3>{shown.advisories.length?shown.advisories.map(s=><p key={s}>{s}</p>):<p>No applicable advisory available. Current hazards may be unreported.</p>}
    <p>Reviewed feed: {sourceSummary(shown.sources.reports,shown.at)}. {pack && 'Pack advisory status: '+pack.advisoryStatus+'.'}</p>
    {forecast && !session.simulation && <p>Cached {forecast.source} / downloaded {format(forecast.downloadedAt)}. {point?point.description+' at '+format(Date.parse(point.time)): 'No matching forecast interval.'}</p>}
    <details><summary>Factors, confidence and source freshness</summary>
    {shown.factorStates.map(f=><p key={f.name}>{f.name}: {f.value===null?'unavailable':f.value+'/100'} / {f.source}. {f.reason}</p>)}
    <p>{shown.gaps.join(' / ') || 'Required scoring inputs available.'}</p>
    {Object.entries(shown.sources).map(([k,v])=><p key={k}>{k}: cached snapshot / {sourceSummary(v,shown.at)}{v.at?' / '+format(v.at):''}</p>)}</details>
    <details><summary>Risk timeline ({entries.length})</summary>{plan?.result && <p>Pre-trek plan: {plan.result.status} / {plan.result.confidence}</p>}
    {entries.map((r,i)=><div key={i}><strong>{i===0?'Initial':'Change'} / {format(r.at)}</strong><p>{r.status} / {r.confidence}</p><p>{r.changes.map(k=>k+': '+(r.states[k]??'unavailable')).join(' · ')}</p><small>{Object.entries(r.sources).map(([k,v])=>k+' '+sourceSummary(v,r.at)).join(' / ')}</small></div>)}</details>
    {active && <details><summary>In-app notifications</summary><label><input type="checkbox" checked={settings.enabled} onChange={e=>setSettings({...settings,enabled:e.target.checked})}/> Announce advisory changes</label>
    <label>Repeat interval <select value={settings.minutes} onChange={e=>setSettings({...settings,minutes:Number(e.target.value)})}>{[5,15,30,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label><label><input type="checkbox" checked={settings.fullOnly} onChange={e=>setSettings({...settings,fullOnly:e.target.checked})}/> Require complete inputs for announcements</label></details>}
    <p role="status">{notice}</p>{storageError && <p>{storageError}</p>}
    {session.simulation && <p>Simulated weather and caution advisory for demonstration only.</p>}
  </section>;
}
