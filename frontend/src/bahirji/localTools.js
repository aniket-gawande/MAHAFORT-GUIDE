export const questions={
  stats:['My trek statistics','माझ्या ट्रेकची आकडेवारी','मेरे ट्रेक के आँकड़े'],
  back:['Remaining return distance','परतीचे उरलेले अंतर','वापसी की शेष दूरी'],
  risk:['Latest Sentinel assessment','शेवटचे जोखीम मूल्यांकन','पिछला जोखिम आकलन'],
  advisories:['Saved advisories','जतन केलेल्या सूचना','सहेजी गई चेतावनियाँ'],
  itinerary:['Saved itinerary','जतन केलेला प्रवास आराखडा','सहेजी गई यात्रा योजना'],
  weather:['Saved weather','जतन केलेले हवामान','सहेजा गया मौसम'],
  fort:['About this fort','या किल्ल्याची माहिती','इस किले की जानकारी'],
  circle:['SafeCircle status','SafeCircle स्थिती','SafeCircle स्थिति']
};
export function intent(text){
 const q=String(text).slice(0,500).toLowerCase();
 if(/safecircle|safe circle|emergency contact/.test(q))return 'circle';
 if(/backtrack|return distance|way back|remaining (?:return|trail|distance)|परती|वापसी/.test(q))return 'back';
 if(/sentinel|risk|turnaround|जोखीम|जोखिम/.test(q))return 'risk';
 if(/advis|hazard|warning|सूचना|चेतावन/.test(q))return 'advisories';
 if(/itinerar|trip plan|आराखडा|यात्रा योजना/.test(q))return 'itinerary';
 if(/weather|forecast|temperature|rain|हवामान|मौसम/.test(q))return 'weather';
 if(/stat|covered|travelled|traveled|elapsed|how far|pace|आकडेवारी|आँकड़े/.test(q))return 'stats';
 if(/fort|किल्ल|किले/.test(q))return 'fort';
 return null;
}
export function localAnswer(tool,{allowed,owner,session,pack,plan,fort,risk},language='en'){
 const ix=language==='mr'?1:language==='hi'?2:0;
 const choose=(...s)=>s[ix];
 if(!allowed || (session?.owner && session.owner!==owner))return {source:'Device',text:choose('Local access is off.','स्थानिक प्रवेश बंद आहे.','स्थानीय पहुँच बंद है।')};
 const missing=choose('No matching saved information.','संबंधित माहिती जतन केलेली नाही.','संबंधित जानकारी उपलब्ध नहीं है।');
 let source='Device',text;
 if(tool==='stats' && session){
   const end=session.finished || Date.now();
   const elapsed=Math.max(0,Math.floor((end-session.started)/60000));
   const pace=session.moving>0?(session.metres/session.moving*3.6).toFixed(1)+' km/h':missing;
   source='Guardian / '+session.status;
   text=[session.name,elapsed+' min / '+session.status,pace,(session.metres/1000).toFixed(2)+' km',choose('Moving','चालण्याचा वेळ','चलने का समय')+' '+Math.floor(session.moving/60)+' min',choose('Started','सुरुवात','शुरुआत')+' '+new Date(session.started).toLocaleString(language)].join(' · ');
 }else if(tool==='back'){
   source='Backtrack';
   const r=session?.returnTrail;
   if(r && Number.isFinite(r.remaining))text=questions.back[ix]+' · '+Math.round(r.remaining)+' m · '+r.phase+' · '+new Date(r.checked).toLocaleTimeString(language);
 }else if(tool==='risk'){
   source='Sentinel / '+(risk?.at?new Date(risk.at).toLocaleString(language):'');
   if(risk)text=[risk.status,risk.confidence,risk.turn].filter(Boolean).join(' · ');
 }else if(tool==='advisories'){
   source='Saved advisory snapshot';
   text=(risk?.advisories || pack?.advisories?.map(a=>a.description) || []).slice(0,4).join('\n') || choose('No advisory saved. Current hazards are unknown.','सूचना जतन केलेली नाही. सध्याचे धोके अज्ञात आहेत.','चेतावनी सहेजी नहीं गई है। वर्तमान खतरे अज्ञात हैं।');
 }else if(tool==='weather'){
   source='Offline forecast';
   const f=pack?.forecast,p=f?.points?.find(x=>Date.parse(x.time)>=Date.now());
   const snapshot=pack?.sentinelWeather;
   const hour=new Date(Date.now()+19800000).toISOString().slice(0,13)+':00';
   const hourly=snapshot?.data?.hourly,i=hourly?.time?.indexOf(hour) ?? -1;
   if(i>=0 && Number.isFinite(hourly.temperature_2m?.[i])){
     source='Cached Open-Meteo forecast';
     text=hourly.temperature_2m[i]+' '+String.fromCharCode(176)+'C / '+hour+' IST / '+new Date(snapshot.at).toLocaleString(language);
   }else if(p)text=[f.source,new Date(f.downloadedAt).toLocaleString(language),p.description,p.tempC+' °C',new Date(p.time).toLocaleString(language)].join(' · ');
 }else if(tool==='itinerary'){
   source='Device trip planner';
   const itinerary=plan?.itinerary || pack?.itinerary;
   if(itinerary)text=[itinerary.startDate,...(itinerary.days || []).slice(0,7).map(d=>(d.forts || []).map(f=>f.name).join(', '))].filter(Boolean).join('\n');
 }else if(tool==='fort'){
   source=pack?'Downloaded trek pack':'Fort catalogue';
   text=pack?.fort?.description || fort?.description;
 }else if(tool==='circle'){
   source='Feature availability';
   text=choose('SafeCircle is unavailable in this version. No contact or rescue status is available.','या आवृत्तीत SafeCircle उपलब्ध नाही.','इस संस्करण में SafeCircle उपलब्ध नहीं है।');
 }
 return {source:(session?.simulation?'Simulation / ':'')+source,text:String(text || missing).slice(0,1100)};
}
