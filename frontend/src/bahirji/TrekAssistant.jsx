import React,{useContext,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {AuthContext} from '../context/AuthContext';
import {getPlan,getPack,listPackIds} from '../offline/offlineStore';
import {questions,intent,localAnswer} from './localTools';
export default function TrekAssistant(props){
 const {user}=useContext(AuthContext);
 const owner=String(user?.id || user?._id || '');
 return <Tools key={owner+'/'+(props.session?.id || props.fort?._id || '')} owner={owner} {...props}/>;
}
function Tools({owner,session,fort,pack,risk}){
 const {i18n}=useTranslation(),lang=(i18n.resolvedLanguage || 'en').split('-')[0];
 const ix=lang==='mr'?1:lang==='hi'?2:0;
 const [allowed,allow]=useState(false),[ids,setIds]=useState([]),[selected,select]=useState(''),[query,setQuery]=useState(''),[result,setResult]=useState(null);
 const revision=useRef(0);
 useEffect(()=>{let live=true;if(allowed && !fort && !session)listPackIds().then(list=>{if(live){setIds(list);select(list[0] || '');}}).catch(()=>{});
 return ()=>{live=false;revision.current++;};},[allowed,fort,session]);
 async function ask(tool){
   if(!allowed)return;
   const request=++revision.current;
   const id=session?.fort || fort?._id || selected;
   try{
     const localPack=pack || (id && ['weather','itinerary','advisories','fort'].includes(tool)?await getPack(id):null);
     const plan=id && tool==='itinerary'?await getPlan(id):null;
     const answer=localAnswer(tool,{allowed,owner,session,fort,pack:localPack,plan,risk:risk || session?.sentinelLive?.current},lang);
     if(request===revision.current)setResult(answer);
   }catch{if(request===revision.current)setResult({source:'Device',text:'Saved information could not be read.'});}
 }
 return <details className="bahirji-local rounded-xl border border-white/20 p-4"><summary>Bahirji · offline trek assistant</summary>
 <label><input type="checkbox" checked={allowed} onChange={e=>{revision.current++;allow(e.target.checked);setResult(null);setQuery('');}}/> Use this device’s selected trek and saved pack for this view</label>
 {allowed && <>{!fort && !session && <label>Offline pack <select value={selected} onChange={e=>{revision.current++;select(e.target.value);setResult(null);}}>{ids.map(id=><option key={id}>{id}</option>)}</select></label>}
 <div className="actions">{Object.keys(questions).filter(k=>(session || !['stats','risk','back'].includes(k)) && (k!=='back' || session?.returnTrail) && k!=='circle').map(k=><button key={k} type="button" onClick={()=>ask(k)}>{questions[k][ix]}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();ask(intent(query));}}><input aria-label="Local trek question" maxLength={500} value={query} onChange={e=>setQuery(e.target.value)}/><button disabled={!query.trim()}>Ask on device</button></form>
 {result && <div role="status"><small>On-device reference · {result.source}</small><p style={{whiteSpace:'pre-line'}}>{result.text}</p></div>}</>}</details>;
}
