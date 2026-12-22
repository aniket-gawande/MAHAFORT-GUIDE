import {fortDetailedData} from '../data/fortDetailedData';
import pilotMaps from '../data/pilotMaps.json';
import { FiActivity, FiClock, FiCompass, FiFlag, FiMapPin, FiNavigation } from 'react-icons/fi';
import {AuthContext} from '../context/AuthContext';
import {cloudState} from './store';
import {flush} from './cloud';
import React,{useEffect,useState,useRef} from 'react';
import {Link,useParams} from 'react-router-dom';
import {findLocalFort} from '../data/fortCatalogue';
import {getPack} from '../offline/offlineStore';
import {buildTrekPack} from '../offline/trekPack';
import {downloadFile} from '../utils/expedition/exportFiles';
import {history,trail,start,update,erase} from './store';
import {sample,distance,limits} from './geo';
import Elevation from './Elevation';
import FieldMap from './FieldMap';
import './guardian.css';

const duration=s=>Math.floor(s/3600)+'h '+Math.floor(s/60)%60+'m '+Math.floor(s)%60+'s';
const km=m=>(m/1000).toFixed(2)+' km';
const time=t=>new Date(t).toLocaleTimeString();
export default function Guardian(){
  const {fortId}=useParams();
  return <Workspace key={fortId} id={fortId}/>;
}
function Workspace({id}){
  const {user,token}=React.useContext(AuthContext);
  const owner=String(user?.id || user?._id || '');
  const local=findLocalFort(id);
  const [pack,setPack]=useState(null),[rows,setRows]=useState([]),[session,setSession]=useState(null),[points,setPoints]=useState([]);
  const [ready,setReady]=useState(false),[owned,setOwned]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [fix,setFix]=useState(null),[now,setNow]=useState(Date.now()),[online,setOnline]=useState(navigator.onLine);
  const [permission,setPermission]=useState('Unknown'),[expected,setExpected]=useState('');
  useEffect(()=>{
    let live=true,permissionStatus;
    navigator.permissions?.query({name:'geolocation'}).then(s=>{
      if(!live)return;
      permissionStatus=s;setPermission(s.state);s.onchange=()=>setPermission(s.state);
    }).catch(()=>{});
    return ()=>{live=false;if(permissionStatus)permissionStatus.onchange=null;};
  },[]);
  const [simulation,setSimulation]=useState(false),[route,setRoute]=useState(''),[back,setBack]=useState(null),[zoom,setZoom]=useState(0),[verified,setVerified]=useState(true);
  const release=useRef(null),sessionRef=useRef(null),uploading=useRef(false);
  const assign=row=>{sessionRef.current=row;setSession(row);};
  const name=pack?.name || local?.name || id;
  const mapPack=React.useMemo(()=>pack?.map ? pack : {...pack,name,map:pilotMaps[id]},[pack,id,name]);
  useEffect(()=>{
    let live=true;
    Promise.all([getPack(id),history()]).then(async ([saved,list])=>{
      const current=list.find(r=>r.slot && r.fort===id);
      const fixes=current?await trail(current.id):[];
      if(live){setPack(saved);setRows(list);assign(current);setPoints(fixes);setFix(current?.last);setReady(true);}
    }).catch(e=>setMessage(e.message));
    const net=()=>setOnline(navigator.onLine);
    window.addEventListener('online',net);window.addEventListener('offline',net);
    return ()=>{live=false;release.current?.();window.removeEventListener('online',net);window.removeEventListener('offline',net);};
  },[id]);
  useEffect(()=>{
    if(!owner || !online)return;
    let live=true;
    flush(owner,token).then(()=>history()).then(list=>{if(live){setRows(list);const current=sessionRef.current;if(current?.status==='Completed')assign(list.find(r=>r.id===current.id));}}).catch(()=>{if(live)setMessage('Pending summaries will retry when Guardian reconnects.');});
    return ()=>{live=false;};
  },[owner,token,online]);
  const active=owned && session?.status==='Active';
  useEffect(()=>{
    if(!active)return;
    let alive=true,watch,interval,queue=Promise.resolve();
    const receive=p=>{
      if(!alive)return;
      const current=sessionRef.current;
      if(!current || current.status!=='Active')return;
      if(p.accuracy>limits.accuracy || Date.now()-p.time>limits.staleMs){setMessage('Weak or stale GPS fix. Waiting for a clearer signal.');return;}
      setFix(p);
      queue=queue.then(async ()=>{
        if(!alive)return;
        const row=await update(current,null,p);
        if(alive && row){assign(row);setPoints(prev=>[...prev,row.last]);setMessage('');}
      }).catch(e=>{if(alive){setOwned(false);setMessage('Recording interrupted. '+e.message);release.current?.();}});
    };
    if(session.simulation){
      let index=0;
      const base=sessionRef.current.last || {lat:mapPack.map?.center[1] ?? 18.36,lng:mapPack.map?.center[0] ?? 73.75};
      interval=setInterval(()=>receive({lat:base.lat+0.00007*index++,lng:base.lng,time:Date.now(),accuracy:3,altitude:650+index*4,altitudeAccuracy:2,speed:null,heading:null}),1800);
    }else if(navigator.geolocation){
      watch=navigator.geolocation.watchPosition(p=>receive(sample(p)),e=>setMessage(e.code===1?'Location permission denied. Allow location in browser settings.':'GPS unavailable. Waiting for another fix.'),{enableHighAccuracy:true,maximumAge:0,timeout:20000});
    }else setMessage('Geolocation unavailable in this browser.');
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>{alive=false;clearInterval(timer);clearInterval(interval);if(watch!==undefined)navigator.geolocation.clearWatch(watch);};
  },[active,session?.simulation,mapPack]);
  async function run(task){
    if(uploading.current)return;
    uploading.current=true;setBusy(true);setMessage('');
    try{await task();}catch(e){setMessage(e.message || 'Device storage unavailable.');}
    finally{uploading.current=false;setBusy(false);}
  }
  async function lock(){
    if(!navigator.locks)throw Error('This browser needs Web Locks support to record safely.');
    await new Promise((resolve,reject)=>navigator.locks.request('guardian-recorder',{ifAvailable:true},l=>{
      if(!l){reject(Error('Another tab is recording. Close that tab to recover here.'));return;}
      return new Promise(done=>{release.current=()=>{release.current=null;done();};resolve();});
    }).catch(reject));
  }
  async function record(){
    await lock();
    try{
      let row=session;
      if(row?.status==='Active')row=await update(row,'Paused');
      row=row && row.status!=='Completed'?await update(row,'Active'):await start(id,name,route,simulation,expected);
      assign(row);setPoints(await trail(row.id));setFix(row.last || null);setBack(null);setNow(Date.now());setOwned(true);
    }catch(e){release.current?.();throw e;}
  }
  async function transition(status){
    if(!owned)await lock();
    try{const row=await update(session,status);assign(row);setOwned(false);setNow(Date.now());setRows(await history());}
    finally{release.current?.();}
  }
  const elapsed=session?Math.max(0,((session.finished || now)-session.started)/1000):0;
  const target=back===null?null:points[back];
  const other=rows.find(r=>r.slot && r.fort!==id);
  const recorded=points.length>0;
  const sentinel=React.useMemo(()=>{try{return JSON.parse(localStorage.getItem('mahafort.sentinel.history.v1') || '[]').find(s=>s.plan?.fort===id && !s.simulated);}catch{return null;}},[id]);
  const namedRoutes=(pack?.fort?.routes || local?.trek?.routes || []).filter(r=>r.name || r.title);
  const routes=namedRoutes.length ? namedRoutes : fortDetailedData[id]?.trekRoutes || [];
  function exportTrack(){
    const segments=[];
    points.forEach(p=>{if(!segments.length || p.start)segments.push([]);segments.at(-1).push([p.lng,p.lat]);});
    const features=segments.map(path=>({type:'Feature',properties:{simulation:session.simulation},geometry:path.length===1?{type:'Point',coordinates:path[0]}:{type:'LineString',coordinates:path}}));
    downloadFile(new Blob([JSON.stringify({type:'FeatureCollection',features})],{type:'application/geo+json'}),session.id+'.geojson');
  }
  return <main className="guardian"><article>
    <header><Link to="/offline">← Offline packs</Link><b className="brand">MAHAFORT GUIDE</b><span>{online?'Online':'Offline'}</span></header>
    <small>MAHAFORT GUARDIAN</small><h1>{name}</h1><p>{session?.route || 'Live trek companion'} · {session?.status || 'Ready'} {session?.simulation && '· SIMULATION'}</p>
    <p className="fort-meta">{[local?.location?.district,local?.altitude,local?.difficulty,local?.bestTimeToVisit].filter(Boolean).join("  /  ")}</p>
    <section className="field"><FieldMap pack={mapPack} points={points} fix={fix} back={back!==null} target={target} showRoute={verified} recenter={zoom}/>
    <div className="map-status"><FiCompass/> North up</div><aside>{pack?.map?'Downloaded area · © OpenStreetMap contributors':mapPack.map?'Area map included / OpenStreetMap contributors':'GPS trail view · no downloaded area map'}{mapPack.map?.relief && <> / Terrain from <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / AWS Terrain Tiles</a></>}</aside>
    <div className="actions"><button disabled={!fix} onClick={()=>setZoom(v=>v+1)}>Recenter</button>{pack?.geometry && <button onClick={()=>setVerified(!verified)}>Toggle verified route</button>}
    <button disabled={!recorded} onClick={()=>setBack(back===null?Math.max(0,points.length-2):null)}>{back===null?'Backtrack':'Close backtrack'}</button></div>
    {target && <div>Recorded point {back+1} of {points.length} · {fix && Math.round(distance(fix,target))+' m straight-line distance'} <button disabled={back===0} onClick={()=>setBack(back-1)}>Earlier point</button></div>}
    </section>
    <section className="metrics">{[['Distance',km(session?.metres || 0)],['Elapsed',duration(elapsed)],['Moving',duration(session?.moving || 0)],['Ascent',session?.gain==null?'Unavailable':Math.round(session.gain)+' m'],['Elevation',fix?.altitude==null?'Unavailable':Math.round(fix.altitude)+' m'],['Accuracy',fix?'±'+Math.round(fix.accuracy)+' m':'Awaiting GPS']].map(([k,v],i)=>{const Icon=[FiNavigation,FiClock,FiActivity,FiFlag,FiMapPin,FiCompass][i];return <div key={k}><small><Icon/>{k}</small><strong>{v}</strong></div>;})}</section>
    <Elevation points={points}/>
    {session && <p>Started {time(session.started)}{session.finished?' / Finished '+time(session.finished):''} / {session.moving>0?(session.metres/session.moving*3.6).toFixed(1)+' km/h average moving speed':'Waiting for movement'}{session.expected?' / Expected return '+new Date(session.expected).toLocaleString():''}</p>}
    {!session && <section className="prep"><h2>Prepare your trek</h2>{routes.length>0 && <label>Route <select value={route} onChange={e=>setRoute(e.target.value)}><option value="">Unspecified</option>{routes.map((r,i)=><option key={i}>{r.name || r.title}</option>)}</select></label>}
    {sentinel && <p>Previously saved Sentinel assessment / {sentinel.result?.status} / {sentinel.routeName}</p>} <p>Location permission: {permission}</p>
    <label>Expected return (optional) <input type="datetime-local" value={expected} onChange={e=>setExpected(e.target.value)}/></label>
    <label><input type="checkbox"  checked={simulation} onChange={e=>setSimulation(e.target.checked)}/> Simulation mode · synthetic movement</label>
    {(!pack || (!pack.map && pilotMaps[id])) && local && <button disabled={busy || !online} onClick={()=>run(async()=>setPack(await buildTrekPack(local,(n,s)=>setMessage(n+'% '+s))))}>Download trek pack</button>}<button className="launch" disabled={!ready || busy || !!other || (!local && !pack)} onClick={()=>run(record)}>Start live trek</button></section>}
    <p className="notice">Recording stays on this device. Keep Guardian open during the trek. Locking the screen or leaving the page can interrupt GPS.</p>
    {fix && <p>Last fix {time(fix.time)} · {Date.now()-fix.time>limits.staleMs?'Stale':'Recent'}{fix.speed>=0 && Number.isFinite(fix.speed)?' · '+(fix.speed*3.6).toFixed(1)+' km/h':''}</p>}
    {session && <details><summary>Bahirji / trek briefing</summary><p>{session.simulation?'Simulated trek':'Device recording'} at {name}. You started at {time(session.started)}, covered {km(session.metres)}, and recorded {duration(session.moving)} of movement. {pack?.map?'Your offline area map is available.':'No area map is saved.'}</p></details>}
    <p role="status">{message}</p>
    <div className="actions controls">{other && <Link to={'/guardian/'+other.fort}>Recover {other.name} trek</Link>}
    {session && !active && session.status!=='Completed' && <button disabled={!ready || busy || !!other || (!local && !pack)} onClick={()=>run(record)}>{session?'Resume trek':'Start trek'}</button>}
    {active && <button disabled={busy} onClick={()=>run(()=>transition('Paused'))}>Pause trek</button>}
    {session && session.status!=='Completed' && <button disabled={busy} onClick={()=>window.confirm('Finish this trek and save its history?') && run(()=>transition('Completed'))}>Finish trek</button>}
    {session?.status==='Completed' && <><button onClick={()=>{assign(null);setPoints([]);setFix(null);setBack(null);}}>New trek</button><button disabled={!recorded} onClick={exportTrack}>Export GeoJSON</button></>}</div>
    {session?.status==='Completed' && owner && (!session.owner || session.owner===owner) && <button disabled={busy || ['Synced','Cloud copy deleted'].includes(session.cloud)} onClick={()=>run(async()=>{
      const row=await cloudState(session.id,owner,'Pending');assign(row);await flush(owner,token);
      const list=await history();assign(list.find(r=>r.id===session.id));setRows(list);
    })}>{session.cloud || 'Sync summary to my account'}</button>}
    <details><summary>Safety tools and emergency information</summary><p>{name} · {fix?fix.lat.toFixed(5)+', '+fix.lng.toFixed(5)+' · '+time(fix.time):'Location unavailable'}</p>
    {session?.simulation && <p>Simulation coordinates / demonstration only</p>}
    {fix && !session?.simulation && navigator.share && <button onClick={()=>run(()=>navigator.share({title:name,text:name+' / '+fix.lat+', '+fix.lng+' / GPS fix '+time(fix.time)+' +/-'+Math.round(fix.accuracy)+' m'}))}>Share last fix</button>}
    {fix && <button onClick={()=>run(async()=>{await navigator.clipboard.writeText(fix.lat+', '+fix.lng);setMessage('Coordinates copied.');})}>Copy coordinates</button>} <a href="tel:112">Call 112</a> · Phone network required
    {pack?.forecast && <p>Cached forecast downloaded {new Date(pack.forecast.downloadedAt).toLocaleString()} / {pack.forecast.points?.[0]?.description}</p>}
    {pack?.advisories?.map((a,i)=><p key={a.id || i}>Saved advisory / {a.description}</p>)}
    <p><Link to={'/offline?fort='+id}>Saved advisories and checklist</Link> · <Link to={'/sentinel?fort='+id}>Sentinel assessment</Link></p></details>
    <h2>Device trek history</h2>{ready && !rows.some(r=>r.fort===id && r.status==='Completed') && <section>No completed treks for this fort yet.</section>}{rows.filter(r=>r.fort===id && r.status==='Completed').map(r=><section key={r.id}>{r.simulation?'Simulation':'Recorded trek'} · {new Date(r.started).toLocaleDateString()} · {km(r.metres)} <button disabled={busy || !!session?.slot} onClick={()=>run(async()=>{const path=await trail(r.id);assign(r);setPoints(path);setFix(r.last);setBack(null);})}>Review</button> <button disabled={busy} onClick={()=>window.confirm('Delete this recording from the device?') && run(async()=>{await erase(r.id);if(session?.id===r.id){assign(null);setPoints([]);setFix(null);setBack(null);}setRows(await history());})}>Delete</button></section>)}
    </article></main>;
}
