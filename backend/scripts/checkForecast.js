// One-day lead regional temperature check. Run with node scripts/checkForecast.js.
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(r.status!==200)throw Error('Source unavailable: HTTP '+r.status);return r.json();
}
(async()=>{
 const observations=await json('https://aviationweather.gov/api/data/metar?ids=VABB&format=json&hours=48');
 const station=observations.find(o=>Number.isFinite(o.lat)&&Number.isFinite(o.lon));
 if(!station)throw Error('No observed station position');
 const u=new URL('https://previous-runs-api.open-meteo.com/v1/forecast');
 u.search=new URLSearchParams({latitude:station.lat,longitude:station.lon,past_days:3,hourly:'temperature_2m_previous_day1',timezone:'GMT'});
 const {hourly}=await json(u);
 const forecast=new Map(hourly.time.map((t,i)=>[Date.parse(t+'Z')/1000,hourly.temperature_2m_previous_day1[i]]));
 const errors=new Map();
 for(const o of observations){
   const predicted=forecast.get(o.obsTime);
   if(o.icaoId==='VABB'&&o.obsTime%3600===0&&Number.isFinite(o.temp)&&Number.isFinite(predicted))errors.set(o.obsTime,predicted-o.temp);
 }
 if(!errors.size)throw Error('No exact hourly pairs');
 const times=[...errors.keys()].sort((a,b)=>a-b), values=[...errors.values()];
 const average=xs=>Number((xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(2));
 console.log(JSON.stringify({station:'VABB',from:new Date(times[0]*1000),through:new Date(times.at(-1)*1000),matchedHours:values.length,temperatureMAE_C:average(values.map(Math.abs)),meanForecastMinusObserved_C:average(values)},null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1;});

