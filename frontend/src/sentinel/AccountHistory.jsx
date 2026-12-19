import React,{useContext,useEffect,useState} from 'react';
import toast from 'react-hot-toast';
import {AuthContext} from '../context/AuthContext';
import {Link} from 'react-router-dom';
const api=(process.env.REACT_APP_API_URL||'http://localhost:5000/api')+'/sentinel/history';
export default function AccountHistory({snapshot,compare}){
 const {user,token}=useContext(AuthContext);
 const [state,setState]=useState({}),[revision,reload]=useState(0),[busy,setBusy]=useState(false);
 useEffect(()=>{
   if(!user||!token)return;
   const controller=new AbortController();
   fetch(api,{headers:{Authorization:'Bearer '+token},signal:controller.signal,cache:'no-store'})
     .then(r=>{if(!r.ok)throw Error();return r.json();}).then(rows=>setState({token,rows}))
     .catch(()=>{if(!controller.signal.aborted)setState({token,error:'Account history unavailable.'});});
   return ()=>controller.abort();
 },[user,token,revision]);
 async function change(id){
   setBusy(true);
   try{const r=await fetch(id?api+'/'+encodeURIComponent(id):api,{method:id?'DELETE':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:id?undefined:JSON.stringify(snapshot)});
     if(!r.ok)throw Error();reload(n=>n+1);
     toast.success(id?'Account copy deleted.':'Assessment saved to your account.');
   }catch{setState(s=>({...s,token,error:'Unable to update account history.'}));toast.error('Unable to update account history.');}finally{setBusy(false);}
 }
 return <details><summary>Account history</summary>{user&&token?<><p>Save a copy to this account for comparison on another device.</p><button disabled={busy} onClick={()=>change()}>Save to my account</button>{state.token===token&&<><p role="status">{state.error}</p>{state.rows?.map(s=><article key={s.id}><b>{s.name} · {s.simulated?'Rehearsal · ':''}{s.result.status}</b><p>{new Date(s.result.at).toLocaleString()}</p><button onClick={()=>compare(s)}>Compare saved trip</button><button disabled={busy} onClick={()=>change(s.id)}>Delete account copy</button></article>)}</>}</>:<Link to="/login">Sign in to save across devices</Link>}</details>;
}

