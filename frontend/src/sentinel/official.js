import { assess } from './model';

export function overlaps(record,start,end){
 return Number.isFinite(start) && Number.isFinite(end) && Date.parse(record.effectiveAt)<end && Date.parse(record.expiresAt)>start;
}
export function forTrip(plan,conditions,orders,id){
 const start=Date.parse(plan.date+'T'+plan.time+':00+05:30'),end=start+Number(plan.hours)*3600000;
 const alerts=(conditions?.alerts||[]).filter(a=>overlaps(a,start,end)).map(a=>({...a,reviewedAt:conditions.checkedAt}));
 const closed=(orders||[]).find(o=>o.fortId===id && overlaps(o,start,end));
 return {alerts,closed};
}

export function assessWithSources(plan, fort, routes, { weather, reports, conditions, orders, now, simulated, weatherIssue, accessPlan = plan }) {
 const {alerts,closed}=forTrip(accessPlan,conditions,orders,fort.apiId || fort._id);
 const result=assess(plan,closed?{...fort,officialClosure:true}:fort,routes,weather,[...(reports||[]),...alerts],now);
 if(closed) result.advisories.push({level:'Official closure',description:closed.title,source:closed.source,reviewedAt:closed.effectiveAt});
 if(simulated) return result;
 const factor=result.factors.find(row=>row.name==='Weather');
 if(factor.value===null && weatherIssue) factor.reason=weatherIssue;
 if(!conditions) result.gaps.push('Official alert lookup');
 if(!Array.isArray(orders)) result.gaps.push('Access order register');
 if(!Array.isArray(reports)) result.gaps.push('Reviewed advisory feed');
 if(result.gaps.length) {
  result.score=null;
  result.confidence='Insufficient data';
  if(!result.restriction) result.status='Unknown risk';
 }
 return result;
}

export function forecastUrl(coords) {
 const {lat,lng}=coords || {};
 if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return null;
 return 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
  latitude:lat, longitude:lng, timezone:'Asia/Kolkata', forecast_days:16,
  daily:'sunrise,sunset', hourly:'precipitation_probability,temperature_2m,wind_speed_10m,precipitation,visibility',
 });
}

