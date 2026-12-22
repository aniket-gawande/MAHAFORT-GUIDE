import {intent,localAnswer} from './localTools';
const session={owner:'one',name:'Rajgad',metres:1200,moving:600,started:0,finished:1200000,status:'Completed'};
test('private measurements require local consent and matching owner',()=>{
 for(const [allowed,owner] of [[false,'one'],[true,'two']]){
  expect(localAnswer('stats',{session,allowed,owner}).text).not.toContain('Rajgad');
 }
 expect(localAnswer('stats',{session,allowed:true,owner:'one'}).text).toContain('7.2 km/h');
});
test('cached weather intent does not get intercepted by remaining-distance handler',()=>{
 expect(intent('rain remaining today')).toBe('weather');
 const hour=new Date(Date.now()+19800000).toISOString().slice(0,13)+':00';
 const pack={sentinelWeather:{at:Date.now(),data:{hourly:{time:[hour],temperature_2m:[24]}}}};
 expect(localAnswer('weather',{allowed:true,pack}).source).toBe('Cached Open-Meteo forecast');
});
