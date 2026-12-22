import React,{useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import {cloudRequest,flush} from './cloud';
import {cloudState,history} from './store';
export default function MyTreks(){
  const {user,token}=useContext(AuthContext);
  const owner=String(user?.id || user?._id || '');
  const [rows,setRows]=useState([]),[local,setLocal]=useState([]),[page,setPage]=useState(1),[message,setMessage]=useState('');
  useEffect(()=>{
    let live=true;setRows([]);setLocal([]);
    const read=async()=>{
      try{const list=await history();if(live)setLocal(list.filter(r=>r.owner===owner && !r.simulation));
        await flush(owner,token);const cloud=await cloudRequest(token,'?page='+page);
        if(live){setRows(cloud);setMessage('');}
      }catch(e){if(live)setMessage(e.message);}
    };
    read();window.addEventListener('online',read);return ()=>{live=false;window.removeEventListener('online',read);};
  },[owner,token,page]);
  return <section className="rounded-xl bg-gray-900 p-5 text-white"><h2 className="text-2xl font-bold">My treks</h2>
    <p>{local.length} saved to this account on this device · {(local.reduce((n,r)=>n+r.metres,0)/1000).toFixed(2)} km recorded</p>
    <Link to="/offline" className="text-saffron">Choose a pack to start a trek</Link>
    {rows.map(r=><div key={r.sessionId} className="my-2 flex items-center gap-3"><span>{r.simulation?'Simulation · ':''}{r.name} · {new Date(r.started).toLocaleDateString()} · {(r.metres/1000).toFixed(2)} km</span>
    <button onClick={async()=>{if(window.confirm('Delete this summary from your cloud history?'))try{await cloudRequest(token,'/'+r.sessionId,{method:'DELETE'});setRows(current=>current.filter(x=>x.sessionId!==r.sessionId));if((await history()).some(x=>x.id===r.sessionId && x.owner===owner))await cloudState(r.sessionId,owner,'Cloud copy deleted');}catch(e){setMessage(e.message);}}}>Delete cloud copy</button></div>)}
    {page>1 && <button onClick={()=>setPage(page-1)}>Previous</button>} {rows.length===25 && <button onClick={()=>setPage(page+1)}>Next</button>}<p role="status">{message}</p></section>;
}
