export function overlaps(record,start,end){
 return Number.isFinite(start) && Number.isFinite(end) && Date.parse(record.effectiveAt)<end && Date.parse(record.expiresAt)>start;
}
export function forTrip(plan,conditions,orders,id){
 const start=Date.parse(plan.date+'T'+plan.time+':00+05:30'),end=start+Number(plan.hours)*3600000;
 const alerts=(conditions?.alerts||[]).filter(a=>overlaps(a,start,end)).map(a=>({...a,reviewedAt:conditions.checkedAt}));
 const closed=(orders||[]).find(o=>o.fortId===id && overlaps(o,start,end));
 return {alerts,closed};
}

