import {advanceTimeline,dynamicAssessment,notificationKey,returnWindow} from './dynamic';
const now=Date.parse('2026-12-22T17:50:00+05:30');
const points=Array.from({length:9},(_,i)=>({lat:18+i*.00005,lng:73,time:now-(8-i)*5000,accuracy:3,start:i===0}));
const session={status:'Active',started:now-7200000,metres:1500,route:'Ascent'};
const baseline={plan:{hours:1,gear:['Water'],group:2,experience:'Beginner',date:'2026-12-22'},routeName:'Ascent'};
const weather={at:now,data:{daily:{time:['2026-12-22'],sunset:['2026-12-22T18:00'],sunrise:['2026-12-22T06:30']}}};
const args={now,points,session,fort:{_id:'sinhagad',trek:{routes:[{name:'Ascent',difficulty:'Moderate'}]}},baseline,sources:{weather}};
test('measured pace produces a turnaround comparison and plan overrun without filling unknown risk inputs',()=>{
 const r=dynamicAssessment(args);
 expect(r.daylight).toBe(10);expect(r.over).toBe('Past planned duration');expect(r.window.low).toBeGreaterThan(10);
 expect(r.turn).toMatch(/faster/);expect(r.score).toBeNull();expect(r.gaps).toContain('Reviewed advisory feed');
 expect(r.factorStates.find(f=>f.name==='Experience').value).toBeGreaterThan(0);
});
test('offline missing data cannot imply low risk or a made-up return time',()=>{
 const r=dynamicAssessment({...args,sources:{},points:[],baseline:null});
 expect(r.score).toBeNull();expect(r.daylight).toBeNull();expect(r.window).toBeNull();expect(r.planned).toBeNull();
});
test('expired reports disappear and old snapshots lose forecast confidence',()=>{
 const r=dynamicAssessment({...args,sources:{weather:{...weather,at:now-7200000},reports:{at:now-300000,data:[
  {description:'expired',expiresAt:new Date(now-1).toISOString()},{level:'Caution',description:'Loose surface'}]}}});
 expect(r.sources.weather.fresh).toBe(false);expect(r.advisories).toEqual(['Caution / Loose surface']);expect(r.sources.reports.fresh).toBe(false);
});
test('Backtrack gaps, paused guidance and stale position suppress return estimates',()=>{
 expect(returnWindow(session,[...points.slice(0,-1),{...points.at(-1),start:true}],now)).toBeNull();
 expect(returnWindow({...session,returnTrail:{phase:'Paused'}},points,now)).toBeNull();
 expect(returnWindow(session,points,now+120000)).toBeNull();
});
test('timeline retains initial state and explains changed factors; alert cooldown and confidence are configurable',()=>{
 const r=dynamicAssessment(args),first=advanceTimeline([],r);
 expect(advanceTimeline(first,r)).toBe(first);
 const changed=dynamicAssessment({...args,now:now+1200000});
 expect(advanceTimeline(first,changed)[1].changes).toContain('Turnaround');
 const opts={enabled:true,fullOnly:false,minutes:5};
 const key=notificationKey(r,opts,null,now);
 expect(key).toBeTruthy();expect(notificationKey(r,opts,{key,at:now},now+30000)).toBeNull();
 expect(notificationKey(r,opts,{key,at:now},now+300000)).toBe(key);
 expect(notificationKey(r,{...opts,fullOnly:true},null,now)).toBeNull();
});
