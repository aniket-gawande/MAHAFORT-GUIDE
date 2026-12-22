import TrekAssistant from '../bahirji/TrekAssistant';
import LiveSentinel from '../sentinel/LiveSentinel';
import {groundElevation,usableFix,locationProblem} from './location';
import {fortDetailedData} from '../data/fortDetailedData';
import pilotMaps from '../data/pilotMaps.json';
import { FiActivity, FiClock, FiCompass, FiFlag, FiMapPin, FiNavigation } from 'react-icons/fi';
import {AuthContext} from '../context/AuthContext';
import {cloudState} from './store';
import {flush} from './cloud';
import React,{useEffect,useState,useRef} from 'react';
import {Link,useParams,useLocation} from 'react-router-dom';
import {findLocalFort} from '../data/fortCatalogue';
import {getPack} from '../offline/offlineStore';
import {buildTrekPack} from '../offline/trekPack';
import {downloadFile} from '../utils/expedition/exportFiles';
import {history,trail,start,update,erase,returnAction} from './store';
import {sample,distance,limits} from './geo';
import {outbound,bearing,recentPace} from './backtrack';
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
  const handoff=useLocation().state?.sentinel;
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
  const [simulation,setSimulation]=useState(false),[route,setRoute]=useState(''),[zoom,setZoom]=useState(0),[verified,setVerified]=useState(true);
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
  const [locationStatus,setLocationStatus]=useState('');
  const locationRequest=useRef(0),firstFix=useRef(true);
  useEffect(()=>()=>{locationRequest.current++;},[]);
  function locate(){
    if(!navigator.geolocation || !window.isSecureContext){setLocationStatus(locationProblem());return;}
    const request=++locationRequest.current;
    const current=sessionRef.current?.id;
    setLocationStatus('Finding your device location...');
    const valid=()=>request===locationRequest.current && current===sessionRef.current?.id;
    navigator.geolocation.getCurrentPosition(position=>{
      if(!valid())return;
      const point=sample(position);
      if(!usableFix(point)){setLocationStatus('Invalid device fix. Please retry.');return;}
      setFix(point);setNow(Date.now());setZoom(v=>v+1);setLocationStatus('');
    },error=>{if(valid())setLocationStatus(locationProblem(error));},{maximumAge:0,timeout:20000,enableHighAccuracy:true});
  }
  const active=owned && session?.status==='Active';
  const [follow,setFollow]=useState(true),[fit,setFit]=useState(0),[category,setCategory]=useState('Personal landmark');
  const state=session?.returnTrail;
  const returning=!!state && !state.ended;
  const original=useRef(null);
  const cutoff=state?.cutoff;
  const routeData=React.useMemo(()=>{
    if(!cutoff)return null;
    if(original.current?.cutoff!==cutoff)original.current={cutoff,data:outbound(points.filter(p=>p.time<=cutoff))};
    if(original.current.data.path.length<2)original.current.data=outbound(points.filter(p=>p.time<=cutoff));
    return original.current.data;
  },[cutoff,points]);
  const routeRef=useRef(null);routeRef.current=routeData;
  useEffect(()=>{
    if(!active)return;
    let alive=true,watch,interval,queue=Promise.resolve();
    const receive=p=>{
      if(!alive)return;
      const current=sessionRef.current;
      if(!current || current.status!=='Active')return;
      if(!usableFix(p))return;
      setFix(p);setLocationStatus('');
      if(firstFix.current){firstFix.current=false;setZoom(v=>v+1);}
      if(p.accuracy>limits.accuracy || Date.now()-p.time>limits.staleMs){setLocationStatus('Approximate or stale position. Waiting for a better fix before adding to the trail.');return;}
      queue=queue.then(async ()=>{
        if(!alive)return;
        const row=await update(current,null,p,routeRef.current);
        if(alive && row){assign(row);setPoints(prev=>prev.at(-1)?.time===row.last?.time?prev:[...prev,row.last]);setMessage('');}
      }).catch(e=>{if(alive){setOwned(false);setMessage('Recording interrupted. '+e.message);release.current?.();}});
    };
    if(session.simulation){
      let index=0;
      const base=sessionRef.current.last || {lat:mapPack.map?.center[1] ?? 18.36,lng:mapPack.map?.center[0] ?? 73.75};
      let returnStep=0;
      interval=setInterval(()=>{
        const state=sessionRef.current?.returnTrail, path=routeRef.current?.path;
        if(state?.phase==='Guiding' && path?.length){
          const p=path[Math.max(0,path.length-2-returnStep++)];
          receive({...p,time:Date.now()});
        }else if(!state || state.ended)receive({lat:base.lat+0.00007*index++,lng:base.lng,time:Date.now(),accuracy:3,altitude:650+index*4,altitudeAccuracy:2,speed:null,heading:null});
      },1800);
    }else if(navigator.geolocation){
      watch=navigator.geolocation.watchPosition(p=>receive(sample(p)),e=>{if(alive)setLocationStatus(locationProblem(e));},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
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
      firstFix.current=true;locationRequest.current++;setLocationStatus('Waiting for a location fix...');assign(row);setPoints(await trail(row.id));setFix(row.last || null);setNow(Date.now());setOwned(true);
    }catch(e){release.current?.();throw e;}
  }
  async function transition(status){
    if(!owned)await lock();
    try{const row=await update(session,status);assign(row);setOwned(false);setNow(Date.now());setRows(await history());}
    finally{release.current?.();}
  }
  const elapsed=session?Math.max(0,((session.finished || now)-session.started)/1000):0;
  const pace=React.useMemo(()=>returning?recentPace(points,cutoff):null,[points,returning,cutoff]);
  const alerted=useRef(0);
  useEffect(()=>{
    if(!active || !returning || state.phase!=='Guiding')return;
    if(state.events>alerted.current && state.status==='Off recorded trail'){
      if(state.vibrate)navigator.vibrate?.([160,100,160]);
      if(state.speak && window.speechSynthesis){
        const voice=window.speechSynthesis.getVoices().find(v=>v.localService && v.lang.startsWith('en'));
        if(voice){const utterance=new SpeechSynthesisUtterance('Off recorded trail');utterance.voice=voice;window.speechSynthesis.speak(utterance);}
      }
    }
    alerted.current=state.events;
  },[active,returning,state]);
  const target=returning && routeData?.path[state.index];
  const returnStatus=!active?'Recording paused':state?.phase==='Paused'?'Guidance paused':!fix || Date.now()-fix.time>limits.staleMs?'GPS signal unavailable':fix.accuracy>limits.accuracy?'GPS accuracy insufficient':state?.status;
  async function command(action,checkpoint){
    const data=action==='start'?outbound(await trail(session.id)):routeData;
    assign(await returnAction(session,action,data,checkpoint));
  }
  const other=rows.find(r=>r.slot && r.fort!==id);
  const recorded=points.length>0;
  const estimate=groundElevation(id,fix);
  const gpsAltitude=Number.isFinite(fix?.altitude) && !(Number.isFinite(fix?.altitudeAccuracy) && fix.altitudeAccuracy>limits.altitudeAccuracy);
  const elevation=gpsAltitude?Math.round(fix.altitude)+' m GPS':estimate!==null?'~'+estimate+' m terrain':fix?'No height reading':'Waiting for location';
  const bounds=mapPack.map?.bounds;
  const outside=fix && bounds && (fix.lng<bounds[0] || fix.lat<bounds[1] || fix.lng>bounds[2] || fix.lat>bounds[3]);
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
    <section className="field"><FieldMap pack={mapPack} points={points} fix={fix} returnState={returning?state:null} routeData={routeData} follow={follow} fit={fit} checkpoints={session?.checkpoints} simulated={session?.simulation} target={target} showRoute={verified} recenter={zoom}/>
    <div className="map-status"><FiCompass/> North up</div><aside>{pack?.map?'Downloaded area · © OpenStreetMap contributors':mapPack.map?'Area map included / OpenStreetMap contributors':'GPS trail view · no downloaded area map'}{mapPack.map?.relief && <> / Terrain from <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / AWS Terrain Tiles</a></>}</aside>
    <div className="actions">{!session?.simulation && session?.status!=='Completed' && <button onClick={locate}><FiMapPin aria-hidden="true"/> Find my location</button>}<button disabled={!fix} onClick={()=>setZoom(v=>v+1)}>Recenter</button>{pack?.geometry && <button onClick={()=>setVerified(!verified)}>Toggle verified route</button>}
    <button aria-pressed={follow} onClick={()=>setFollow(!follow)}>Follow location {follow?'on':'off'}</button>
    <button disabled={!recorded} onClick={()=>{setFollow(false);setFit(v=>v+1);}}>Fit full trail</button>
    {!returning && <button disabled={!active || points.length<2 || busy} onClick={()=>run(()=>command('start'))}>Start Backtrack</button>}</div>
    <div className="position-readout" aria-live="polite">{locationStatus && <p>{locationStatus}</p>}{fix && <p>{session?.simulation?'Simulated position':'Last device fix'} · {fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} · ±{Math.round(fix.accuracy)} m · {time(fix.time)}{outside?' · Outside the fort map area':''}</p>}</div>
    {returning && target && <section><small>MAHAFORT BACKTRACK</small><h2>{returnStatus}</h2>
    <p>{Math.round(state.remaining)} m remaining on recorded trail / {Math.round(100*(1-state.remaining/(state.total || 1)))}% returned</p>
    {fix && <p>Next recorded waypoint: {Math.round(distance(fix,target))} m / {Math.round(bearing(fix,target))} degrees true bearing</p>}
    {Number.isFinite(state.offset) && <p>Last matched position: {Math.round(state.offset)} m from the reference segment.</p>}
    <p>{pace && returnStatus==='On recorded trail'?'Estimated return: '+Math.ceil(state.remaining/pace/60)+' min at recent moving pace.':'Return estimate needs a reliable recent return pace.'}</p>
    {fix && points[0] && <p>Original start: {points[0].lat.toFixed(5)}, {points[0].lng.toFixed(5)} / {Math.round(distance(fix,points[0]))} m straight-line distance.</p>}
    <details><summary>Deviation alerts</summary>
    {navigator.vibrate && <button disabled={!active || busy} aria-pressed={!!state.vibrate} onClick={()=>run(()=>command('vibration'))}>Vibration {state.vibrate?'on':'off'}</button>}
    {window.speechSynthesis && <button disabled={!active || busy} aria-pressed={!!state.speak} onClick={()=>run(()=>command('speech'))}>Local voice {state.speak?'on':'off'}</button>}
    <p>Voice requires an installed English voice. Alerts require Guardian to remain open.</p></details>
    {routeData.gap && <p>Recording gap. Guidance ends at the start of the continuous segment.</p>}
    <div className="actions"><button disabled={!active || busy} onClick={()=>run(()=>command(state.phase==='Paused'?'resume':'pause'))}>{state.phase==='Paused'?'Resume guidance':'Pause guidance'}</button>
    <button disabled={!active || busy} onClick={()=>run(()=>command('exit'))}>Exit Backtrack</button>
    {returnStatus==='Approaching starting point' && <button disabled={busy} onClick={()=>run(()=>command('arrived'))}>Confirm return</button>}</div></section>}
    {state?.ended && <p>{state.phase} / {Math.round(state.returnMetres ?? session.metres-state.baseline)} m recorded during return / {state.events} deviation alerts.</p>}
    {active && <details><summary>Personal checkpoint</summary><select aria-label="Checkpoint category" value={category} onChange={e=>setCategory(e.target.value)}>{['Personal landmark','Rest area','Trail junction','Parking','Observed water source'].map(c=><option key={c}>{c}</option>)}</select>
    <button disabled={busy || !fix || now-fix.time>limits.staleMs || fix.accuracy>limits.accuracy} onClick={()=>run(()=>command('checkpoint',{...fix,category}))}>Save checkpoint</button></details>}
    </section>
    <section className="metrics">{[['Distance',km(session?.metres || 0)],['Elapsed',duration(elapsed)],['Moving',duration(session?.moving || 0)],['Ascent',session?.gain==null?'Awaiting height samples':Math.round(session.gain)+' m'],['Elevation',elevation],['Accuracy',fix?'±'+Math.round(fix.accuracy)+' m':'Awaiting GPS']].map(([k,v],i)=>{const Icon=[FiNavigation,FiClock,FiActivity,FiFlag,FiMapPin,FiCompass][i];return <div key={k}><small><Icon/>{k}</small><strong>{v}</strong></div>;})}</section>
    {!gpsAltitude && estimate!==null && <p>Estimated ground elevation at the device coordinates · <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen terrain data</a>. Recorded ascent uses device height samples.</p>}
    {session && <LiveSentinel key={session.id} session={session} points={points} fix={fix} fort={local} pack={pack} baseline={handoff || sentinel} active={active} online={online} now={now}/>}
    <Elevation points={points}/>
    {session && <p>Started {time(session.started)}{session.finished?' / Finished '+time(session.finished):''} / {session.moving>0?(session.metres/session.moving*3.6).toFixed(1)+' km/h average moving speed':'Waiting for movement'}{session.expected?' / Expected return '+new Date(session.expected).toLocaleString():''}</p>}
    {!session && <section className="prep"><h2>Prepare your trek</h2>{routes.length>0 && <label>Route <select value={route} onChange={e=>setRoute(e.target.value)}><option value="">Unspecified</option>{routes.map((r,i)=><option key={i}>{r.name || r.title}</option>)}</select></label>}
    {sentinel && <p>Previously saved Sentinel assessment / {sentinel.result?.status} / {sentinel.routeName}</p>} <p>Location permission: {permission}</p>
    <label>Expected return (optional) <input type="datetime-local" value={expected} onChange={e=>setExpected(e.target.value)}/></label>
    <label><input type="checkbox"  checked={simulation} onChange={e=>setSimulation(e.target.checked)}/> Simulation mode · synthetic movement</label>
    {(!pack || (!pack.map && pilotMaps[id])) && local && <button disabled={busy || !online} onClick={()=>run(async()=>setPack(await buildTrekPack(local,(n,s)=>setMessage(n+'% '+s))))}>Download trek pack</button>}<button className="launch" disabled={!ready || busy || !!other || (!local && !pack)} onClick={()=>run(record)}>Start live trek</button></section>}
    <p className="notice">Recording stays on this device. Keep Guardian open during the trek. Locking the screen or leaving the page can interrupt GPS.</p>
    {fix && <p>Last fix {time(fix.time)} · {Date.now()-fix.time>limits.staleMs?'Stale':'Recent'}{fix.speed>=0 && Number.isFinite(fix.speed)?' · '+(fix.speed*3.6).toFixed(1)+' km/h':''}</p>}
    <TrekAssistant session={session} fort={local} pack={pack}/>
    <p role="status">{message}</p>
    <div className="actions controls">{other && <Link to={'/guardian/'+other.fort}>Recover {other.name} trek</Link>}
    {session && !active && session.status!=='Completed' && <button disabled={!ready || busy || !!other || (!local && !pack)} onClick={()=>run(record)}>{session?'Resume trek':'Start trek'}</button>}
    {active && <button disabled={busy} onClick={()=>run(()=>transition('Paused'))}>Pause trek</button>}
    {session && session.status!=='Completed' && <button disabled={busy} onClick={()=>window.confirm('Finish this trek and save its history?') && run(()=>transition('Completed'))}>Finish trek</button>}
    {session?.status==='Completed' && <><button onClick={()=>{assign(null);setPoints([]);setFix(null);}}>New trek</button><button disabled={!recorded} onClick={exportTrack}>Export GeoJSON</button></>}</div>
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
    <h2>Device trek history</h2>{ready && !rows.some(r=>r.fort===id && r.status==='Completed') && <section>No completed treks for this fort yet.</section>}{rows.filter(r=>r.fort===id && r.status==='Completed').map(r=><section key={r.id}>{r.simulation?'Simulation':'Recorded trek'} · {new Date(r.started).toLocaleDateString()} · {km(r.metres)} <button disabled={busy || !!session?.slot} onClick={()=>run(async()=>{const path=await trail(r.id);assign(r);setPoints(path);setFix(r.last);})}>Review</button> <button disabled={busy} onClick={()=>window.confirm('Delete this recording from the device?') && run(async()=>{await erase(r.id);if(session?.id===r.id){assign(null);setPoints([]);setFix(null);}setRows(await history());})}>Delete</button></section>)}
    </article></main>;
}
