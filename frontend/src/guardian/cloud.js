import {cloudState,history} from './store';
const base=(process.env.REACT_APP_API_URL || 'http://localhost:5000/api')+'/treks';
export async function cloudRequest(token,path='',options={}){
  const r=await fetch(base+path,{...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(10000)});
  if(!r.ok){const error=new Error('Cloud history request failed ('+r.status+').');error.status=r.status;throw error;}
  return r.status===204?null:r.json();
}
export async function flush(owner,token){
  if(!owner || !token || !navigator.onLine)return;
  for(const row of await history()){
    if(row.owner!==owner || row.cloud!=='Pending')continue;
    const {fort,name,route,started,finished,metres,moving,gain,simulation}=row;
    try { await cloudRequest(token,'/sync',{method:'POST',body:JSON.stringify({sessionId:row.id,fort,name,route,started,finished,metres,moving,gain,simulation})}); } catch(error) {
      if(error.status!==410)throw error;
      await cloudState(row.id,owner,'Cloud copy deleted');continue;
    }
    await cloudState(row.id,owner,'Synced');
  }
}
