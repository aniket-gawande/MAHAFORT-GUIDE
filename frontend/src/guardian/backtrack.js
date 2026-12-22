import {distance,limits} from './geo';

export function outbound(points) {
  let first=points.length-1;
  while(first>0 && !points[first].start)first--;
  const path=points.slice(Math.max(0,first));
  const metres=[0];
  for(let i=1;i<path.length;i++)metres.push(metres[i-1]+distance(path[i-1],path[i]));
  return {path,metres,total:metres.at(-1),gap:first>0};
}
export function bearing(a,b) {
  const rad=Math.PI/180,dl=(b.lng-a.lng)*rad;
  const y=Math.sin(dl)*Math.cos(b.lat*rad);
  const x=Math.cos(a.lat*rad)*Math.sin(b.lat*rad)-Math.sin(a.lat*rad)*Math.cos(b.lat*rad)*Math.cos(dl);
  return (Math.atan2(y,x)/rad+360)%360;
}
function project(a,b,p){
  const cos=Math.cos(p.lat*Math.PI/180);
  const x=(b.lng-a.lng)*cos,y=b.lat-a.lat;
  const t=Math.min(1,Math.max(0,(((p.lng-a.lng)*cos)*x+(p.lat-a.lat)*y)/(x*x+y*y || 1)));
  const point={lat:a.lat+t*y,lng:a.lng+t*(b.lng-a.lng)};
  return {t,offset:distance(point,p),point};
}
export function guidance(route,state,p,now){
  if(!route || route.path.length<2 || !p || state.phase!=='Guiding' || p.time<=state.checked)return state;
  if(now-p.time>limits.staleMs || p.accuracy>limits.accuracy)return state;
  const travel=Math.min(250,Math.max(35,(p.time-state.checked)/1000*limits.maxSpeed+p.accuracy));
  const near=Math.max(12,p.accuracy*1.5);
  let best=null;
  for(let i=Math.min(state.index,route.path.length-2);i>=0;i--){
    if(route.metres[i+1]<state.remaining-travel)break;
    const hit=project(route.path[i],route.path[i+1],p);
    const at=route.metres[i]+hit.t*(route.metres[i+1]-route.metres[i]);
    if(Math.abs(at-state.remaining)>travel)continue;
    if(!best || hit.offset+2<best.offset)best={...hit,at,index:i};
  }
  const offset=best?.offset ?? distance(p,route.path[state.index+1]);
  const misses=offset>near?state.misses+1:0;
  const off=misses>=3 && offset>near+10;
  const matched=best && !misses && best.at<=state.remaining;
  const remaining=matched?best.at:state.remaining,index=matched?best.index:state.index;
  const arrival=remaining<=near && distance(p,route.path[0])<=near && !misses;
  return {...state,checked:p.time,offset,misses,remaining,index,projection:matched?best.point:state.projection,
    events:state.events+(off && state.status!=='Off recorded trail'?1:0),
    status:arrival?(route.gap?'Recorded trail gap':'Approaching starting point'):off?'Off recorded trail':misses?'Possible deviation':'On recorded trail'};
}

export function recentPace(points,cutoff){
  let metres=0,seconds=0;
  for(let i=points.length-1;i>0 && seconds<120;i--){
    const a=points[i-1],b=points[i];
    if(a.time<cutoff || b.start)break;
    metres+=distance(a,b);seconds+=(b.time-a.time)/1000;
  }
  return seconds>=30 && metres>=25 ? metres/seconds : null;
}
