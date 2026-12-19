import React,{useEffect,useState} from 'react';
import toast from 'react-hot-toast';
const api=process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
export default function OrdersAdmin({token}){
 const [rows,setRows]=useState([]),[forts,setForts]=useState([]),[notice,say]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{
   const controller=new AbortController();
   Promise.all(['/forts','/sentinel/orders'].map(async path=>{
    const r=await fetch(api+path,{signal:controller.signal});if(!r.ok)throw Error();return r.json();
   })).then(([f,o])=>{setForts(f);setRows(o);}).catch(()=>{if(!controller.signal.aborted)say('Order register unavailable.');});
   return ()=>controller.abort();
 },[]);
 async function submit(event){
   event.preventDefault();const form=event.currentTarget;const item=Object.fromEntries(new FormData(form));
   item.effectiveAt+=':00+05:30';item.expiresAt+=':00+05:30';setBusy(true);
   try{const r=await fetch(api+'/sentinel/orders',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(item)});
   if(!r.ok)throw Error();const row=await r.json();setRows(old=>[...old,row]);form.reset();say('Closure order published.');toast.success('Closure order published.');}
   catch{say('Order could not be published. Check the official URL and validity dates.');toast.error('Order could not be published.');}finally{setBusy(false);}
 }
 async function withdraw(id){
   setBusy(true);
   try{const r=await fetch(api+'/sentinel/orders/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error();setRows(old=>old.filter(o=>o.id!==id));say('Order withdrawn.');toast.success('Closure order withdrawn.');}
   catch{say('Unable to withdraw order.');toast.error('Unable to withdraw order.');}finally{setBusy(false);}
 }
 return <details className="my-6 rounded-xl border border-white/20 p-4"><summary>Official fort closure orders</summary><p className="my-3">Record a fort-wide closure after checking the issuing authority’s notice. Enter its validity in India Standard Time.</p><form onSubmit={submit} className="grid gap-3 sm:grid-cols-2"><label>Fort<select required name="fortId" className="block bg-black p-2 w-full">{forts.map(f=><option value={f._id} key={f._id}>{f.name}</option>)}</select></label>{[['authority','Issuing authority','text'],['title','Order title','text'],['source','Official notice URL','url'],['effectiveAt','Effective from (IST)','datetime-local'],['expiresAt','Expires (IST)','datetime-local']].map(([name,label,type])=><label key={name}>{label}<input className="block w-full bg-black p-2" required name={name} type={type}/></label>)}<button disabled={busy} className="rounded bg-saffron text-black p-2">Publish closure</button></form><p role="status">{notice}</p>{rows.map(o=><p key={o.id}><a href={o.source}>{o.fortId} / {o.title}</a> <button disabled={busy} onClick={()=>withdraw(o.id)}>Withdraw order</button></p>)}</details>;
}

