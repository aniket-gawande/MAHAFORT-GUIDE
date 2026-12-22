import {assessWithSources} from './official';
import {istDate} from './model';
import {distance,limits} from '../guardian/geo';
import {recentPace} from '../guardian/backtrack';

const minute=60000;
export const freshness={weather:60*minute,reports:minute,conditions:6*minute,orders:minute};
const fresh=(t,now,limit)=>Number.isFinite(t) && now>=t && now-t<limit;
const stamp=(date,clock)=>Date.parse(date+'T'+clock+':00+05:30');

// Moving-time scenarios only. Bounds are observed speeds, not statistical confidence limits.
export function returnWindow(session,points,now){
  const last=points.at(-1),back=session.returnTrail;
  if(session.status!=='Active' || !last || !fresh(last.time,now,limits.staleMs) ||
     (back && (back.phase!=='Guiding' || (back.status!=='On recorded trail' && back.status!=='Approaching starting point'))))return null;
  const cutoff=back?.cutoff ?? session.started;
  // An interrupted outbound recording cannot establish the distance home.
  if(points.some((p,i)=>i>0 && p.start && (!back || p.time<=cutoff)))return null;
  const speed=recentPace(points,cutoff);
  if(!speed)return null;
  let slow=Infinity,fast=0,seconds=0;
  for(let i=points.length-1;i>0 && seconds<120;i--){
    const a=points[i-1],b=points[i],dt=(b.time-a.time)/1000;
    if(a.time<cutoff || b.start || dt<=0)break;
    const rate=distance(a,b)/dt;
    if(rate>0){slow=Math.min(slow,rate);fast=Math.max(fast,rate);}
    seconds+=dt;
  }
  if(!fast || !Number.isFinite(slow))return null;
  const metres=back?back.remaining:session.metres;
  return {metres,pace:speed,low:Math.ceil(metres/fast/60),high:Math.ceil(metres/slow/60),central:Math.ceil(metres/speed/60)};
}

export function dynamicAssessment({session,points,fort,pack,baseline,sources,now,window:estimate}){
  const date=istDate(now),plan=baseline?.plan || {};
  const elapsed=Math.max(0,(now-session.started)/minute);
  const expected=Date.parse(session.expected);
  const planned=Number.isFinite(expected) && expected>session.started?(expected-session.started)/minute:
    Number(plan.hours)>0?Number(plan.hours)*60:null;
  const window=estimate===undefined?returnWindow(session,points,now):estimate;
  const wx=sources.weather,day=wx?.data?.daily,idx=day?.time?.indexOf(date) ?? -1;
  const forecastSun=idx>=0?Date.parse(day.sunset?.[idx]+'+05:30'):NaN;
  const savedSun=baseline?.plan?.date===date && baseline?.sunset?stamp(date,baseline.sunset):NaN;
  const sunset=Number.isFinite(forecastSun)?forecastSun:savedSun;
  const daylight=Number.isFinite(sunset)?Math.floor((sunset-now)/minute):null;
  const turn=daylight===null?'Sunset unavailable':daylight<=0?'Sunset has passed':!window?'Return time unavailable':
    window.low>=daylight?'Even the faster moving-time estimate reaches sunset':
    window.high>=daylight?'Return estimates overlap sunset':'Estimated movement fits before sunset; stops and delays are excluded';
  const start=Math.ceil(now/minute)*minute;
  const hours=window?Math.max(1,window.high)/60:planned!==null && planned>elapsed?(planned-elapsed)/60:0;
  const route=(pack?.fort?.routes || fort?.trek?.routes || []).find(r=>(r.name || r.title)===(session.route || baseline?.routeName));
  const input={...plan,date:istDate(start),time:new Date(start+19800000).toISOString().slice(11,16),route:0,
    hours,group:plan.group,gear:Array.isArray(plan.gear)?plan.gear:[]};
  const reports=sources.reports,conditions=sources.conditions,orders=sources.orders;
  const result=assessWithSources(input,fort || {},[route],{
    now,weather:wx?.data && {...wx.data,at:wx.at},
    reports:fresh(reports?.at,now,freshness.reports) && Array.isArray(reports.data)?reports.data:null,
    conditions:Array.isArray(conditions?.data?.alerts) && fresh(Date.parse(conditions.data.checkedAt),now,freshness.conditions)?conditions.data:null,
    orders:fresh(orders?.at,now,freshness.orders) && Array.isArray(orders.data)?orders.data:null
  });
  const gaps=[...new Set(result.gaps.map(g=>g==='Valid future trek inputs'?'Valid remaining duration and group size':g))];
  if(!Array.isArray(plan.gear))gaps.push('Equipment checklist unknown');
  if(!window)gaps.push('Reliable return pace or continuous trail');
  const cachedReports=Array.isArray(reports?.data)?reports.data:pack?.advisories || [];
  const advisories=[...new Set([...result.advisories,...cachedReports.filter(r=>!r.expiresAt || Date.parse(r.expiresAt)>now)].map(a=>[a.level,a.description].filter(Boolean).join(' / ')))];
  const hour=new Date(now+19800000).toISOString().slice(0,13)+':00';
  const hourly=wx?.data?.hourly;
  const hourIndex=hourly?.time?.indexOf(hour) ?? -1;
  const currentWeather=hourIndex>=0?{hour,temperature:hourly.temperature_2m?.[hourIndex],rain:hourly.precipitation_probability?.[hourIndex],wind:hourly.wind_speed_10m?.[hourIndex]}:null;
  const confidence=gaps.length?'Limited inputs':result.confidence;
  const factorStates=result.factors.map(f=>({name:f.name,value:f.name==='Preparation' && !Array.isArray(plan.gear)?null:f.value,source:f.source,reason:f.name==='Preparation' && !Array.isArray(plan.gear)?'Equipment checklist unavailable':f.reason}));
  const score=gaps.length?null:result.score;
  const over=planned===null?'Plan unavailable':elapsed>planned?'Past planned duration':'Within planned duration';
  const status=result.restriction || (score===null?'Risk undetermined':result.status);
  const states={...Object.fromEntries(factorStates.map(f=>[f.name,f.value])),Duration:over,Turnaround:turn,Advisories:advisories.join(' / '),Coverage:gaps.join(', '),Assessment:status};
  return {at:now,status,score,confidence,gaps,currentWeather,turn,planned,elapsed,over,daylight,window,advisories,factorStates,states,
    attention:!!result.restriction || (daylight!==null && (daylight<=0 || window?.high>=daylight)) || (score!==null && score>60),
    sources:Object.fromEntries(Object.keys(freshness).map(key=>[key,{at:(key==='conditions'?Date.parse(conditions?.data?.checkedAt):sources[key]?.at) || null,fresh:fresh(key==='conditions'?Date.parse(conditions?.data?.checkedAt):sources[key]?.at,now,freshness[key])}])),
    solarSource:Number.isFinite(forecastSun)?'Open-Meteo daily sunset':Number.isFinite(savedSun)?'Saved Sentinel plan sunset':'Unavailable'};
}

export function advanceTimeline(entries,assessment){
  const prev=entries.at(-1);
  const changes=Object.keys(assessment.states).filter(k=>!prev || prev.states[k]!==assessment.states[k]);
  if(!changes.length)return entries;
  const entry={at:assessment.at,status:assessment.status,score:assessment.score,confidence:assessment.confidence,
    states:assessment.states,changes,sources:assessment.sources};
  const next=[...entries,entry];return next.length>64?[next[0],...next.slice(-63)]:next;
}
export function notificationKey(result,settings,previous,now){
  if(!settings.enabled || !result.attention || (settings.fullOnly && result.gaps.length))return null;
  const key=JSON.stringify([result.status,result.turn,result.advisories]);
  return previous?.key===key && now-previous.at<settings.minutes*minute?null:key;
}
