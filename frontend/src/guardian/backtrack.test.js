import {outbound,guidance,bearing} from './backtrack';
const point=(lng,time,start=false)=>({lat:18,lng,accuracy:3,time,start});
const path=[point(73,1000,true),point(73.0001,4000),point(73.0002,7000)];
const route=outbound(path);
const state={phase:'Guiding',index:1,remaining:route.total,checked:7000,misses:0,events:0};
test('projects reverse progress and detects proximity to start',()=>{
 const mid=guidance(route,state,point(73.0001,11000),11000);
 expect(mid.remaining).toBeCloseTo(route.total/2,2);
 expect(guidance(route,mid,point(73,15000),15000).status).toBe('Approaching starting point');
 expect(bearing(path[1],path[0])).toBeCloseTo(270,2);
});
test('does not connect across missing recording',()=>{
 const r=outbound([...path,point(74,9000,true),point(74.0001,14000)]);
 expect(r.gap).toBe(true);expect(r.path).toHaveLength(2);
});
test('repeated deviations do not advance progress, stale and weak fixes are ignored',()=>{
 let s=state;
 for(let i=1;i<=3;i++){const p={...point(73.0002,7000+i*4000),lat:18.001};s=guidance(route,s,p,p.time);}
 expect(s.status).toBe('Off recorded trail');expect(s.events).toBe(1);expect(s.remaining).toBe(route.total);
 expect(guidance(route,s,{...path[0],time:22000,accuracy:100},22000)).toBe(s);
 expect(guidance(route,s,{...path[0],time:22000},70000)).toBe(s);
});
test('intersection matching stays near the latest reachable segment',()=>{
 const loop=[point(73,1000,true),point(73.005,100000),point(73,200000),point(73.0001,204000)];
 const r=outbound(loop),s={...state,index:2,remaining:r.total,checked:204000};
 const next=guidance(r,s,point(73,208000),208000);
 expect(next.remaining).toBeGreaterThan(900);
 expect(next.status).not.toBe('Approaching starting point');
});
