import React,{useEffect,useState} from 'react';
import {FaCloudSun} from 'react-icons/fa';
import {weatherUrl,weatherPoint,condition} from '../utils/fortWeather';
import {useSource} from '../sentinel/useSource';

export default function LiveWeather({fortName,district,coordinates}){
  const url=weatherUrl({name:fortName,location:{district,coordinates}},{current:'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',timeformat:'unixtime'});
  const result=useSource(url,600000,true);
  const point=weatherPoint({name:fortName,location:{district,coordinates}});
  const fallbackKey=process.env.REACT_APP_OPENWEATHER_API_KEY;
  const fallbackUrl=result?.error && point && fallbackKey?'https://api.openweathermap.org/data/2.5/weather?'+new URLSearchParams({lat:point.lat,lon:point.lng,units:'metric',appid:fallbackKey}):null;
  const alternative=useSource(fallbackUrl,600000,true);
  const fallback=React.useMemo(()=>{
    const d=alternative?.data;
    return Number.isFinite(d?.main?.temp) && Number.isFinite(d.dt)?{temperature_2m:d.main.temp,time:d.dt,relative_humidity_2m:d.main.humidity,wind_speed_10m:Number.isFinite(d.wind?.speed)?d.wind.speed*3.6:null,description:d.weather?.[0]?.description,source:'OpenWeather'}:null;
  },[alternative]);
  const key='mahafort.weather.current.'+url;
  const [cached,setCached]=useState(null);
  useEffect(()=>{
    if(!url)return;
    try{
      const current=result?.data?.current || fallback;
      if(Number.isFinite(current?.temperature_2m) && Number.isFinite(current.time)){
        const saved={key,source:current.source || 'Open-Meteo',description:current.description,time:current.time,temperature_2m:current.temperature_2m,relative_humidity_2m:current.relative_humidity_2m,wind_speed_10m:current.wind_speed_10m,weather_code:current.weather_code};
        localStorage.setItem(key,JSON.stringify(saved));setCached(saved);
      }else setCached(JSON.parse(localStorage.getItem(key)));
    }catch{setCached(null);}
  },[url,key,result,fallback]);
  const current=result?.data?.current || fallback || (cached?.key===key && cached);
  const valid=Number.isFinite(current?.temperature_2m) && Number.isFinite(current.time);
  const age=valid?Date.now()-current.time*1000:null;
  const fresh=valid && age>=0 && age<3600000;
  return <section className="rounded-2xl border border-white/10 bg-royal-gray/60 p-6">
    <h3 className="flex items-center gap-2 text-xl font-bold"><FaCloudSun/> Fort weather</h3>
    <p className="text-sm text-gray-300">{fortName} / {district}</p>
    {valid?<><p className="mt-3 text-3xl font-bold">{Math.round(current.temperature_2m)}°C</p><p>{current.description || condition(current.weather_code)}</p>
    <p>Wind {Number.isFinite(current.wind_speed_10m)?current.wind_speed_10m+' km/h':'unavailable'} · Humidity {Number.isFinite(current.relative_humidity_2m)?current.relative_humidity_2m+'%':'unavailable'}</p>
    <small>{!result?.data && !fallback?'Cached weather estimate':fresh?'Current weather estimate':'Older weather estimate'} · {current.source || 'Open-Meteo'} · {new Date(current.time*1000).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</small></>:
    <p role="status">{!url?'Fort coordinates unavailable.':!navigator.onLine?'Offline. Check the forecast saved in your trek pack.':result?'Current weather unavailable from Open-Meteo.':'Fetching fort weather…'}</p>}
  </section>;
}
