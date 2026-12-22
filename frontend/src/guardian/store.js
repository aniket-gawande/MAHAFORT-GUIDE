import { db } from '../offline/offlineStore';
import { measure } from './geo';

export async function history() {
  const database=await db();
  return new Promise((resolve,reject)=>{
    const req=database.transaction('treks').objectStore('treks').getAll();
    req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.started-a.started));
    req.onerror=()=>reject(req.error);
  });
}
const range=id=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);
export async function trail(id) {
  const database=await db();
  return new Promise((resolve,reject)=>{
    const req=database.transaction('fixes').objectStore('fixes').getAll(range(id));
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function write(action) {
  const database=await db();
  return new Promise((resolve,reject)=>{
    const tx=database.transaction(['treks','fixes'],'readwrite');
    let result,problem;
    const finish=value=>{result=value;};
    const fail=message=>{problem=new Error(message);tx.abort();};
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(problem || (tx.error?.name==='ConstraintError'?new Error('Another trek is already open on this device.'):tx.error) || new Error('Storage unavailable.'));
    action(tx.objectStore('treks'),tx.objectStore('fixes'),finish,fail);
  });
}
export function start(fort,name,route,simulation,expected) {
  const now=Date.now();
  const row={id:crypto.randomUUID(),fort,name,route,simulation,expected,slot:'active',status:'Active',started:now,segment:1,metres:0,moving:0,gain:null,events:[{status:'Active',time:now}]};
  return write((rows,fixes,finish)=>{rows.add(row);finish(row);});
}
export function update(session,status,point) {
  return write((rows,fixes,finish,fail)=>{
    const req=rows.get(session.id);
    req.onsuccess=()=>{
      const row=req.result;
      if(!row || row.status!==session.status || row.segment!==session.segment || row.status==='Completed') return fail('Session changed. Reopen Guardian to recover it.');
      if(point){
        const m=measure(row.last,point,Date.now(),row.segment);
        if(!m)return finish(null);
        const fix={...point,id:row.id,segment:row.segment,start:m.start};
        fixes.add(fix);row.last=fix;row.metres+=m.metres;row.moving+=m.moving;
        if(m.gain!==null)row.gain=(row.gain || 0)+m.gain;
      }else{
        if(!['Active','Paused','Completed'].includes(status) || status===row.status)return fail('Invalid trek transition.');
        row.status=status;row.events.push({status,time:Date.now()});
        if(status==='Active')row.segment++;
        if(status==='Completed'){delete row.slot;row.finished=Date.now();}
      }
      rows.put(row);finish(row);
    };
  });
}
export function erase(id) {
  return write((rows,fixes)=>{rows.delete(id);fixes.delete(range(id));});
}
export function cloudState(id,owner,state) {
  return write((rows,fixes,finish,fail)=>{
    const req=rows.get(id);
    req.onsuccess=()=>{
      const row=req.result;
      if(!row || row.status!=='Completed' || (row.owner && row.owner!==owner))return fail('Summary unavailable for this account.');
      row.owner=owner;row.cloud=state;rows.put(row);finish(row);
    };
  });
}
