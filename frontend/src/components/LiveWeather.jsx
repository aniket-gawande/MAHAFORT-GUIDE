import React from 'react';
import {FaCloudSun} from 'react-icons/fa';
import {weatherUrl,condition} from '../utils/fortWeather';
import {useSource} from '../sentinel/useSource';

export default function LiveWeather({fortName,district,coordinates}){
  const url=weatherUrl({name:fortName,location:{district,coordinates}},{current:'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',timeformat:'unixtime'});
  const result=useSource(url,600000,true);
  const current=result?.data?.current;
  const valid=Number.isFinite(current?.temperature_2m) && Number.isFinite(current.time);
  const age=valid?Date.now()-current.time*1000:null;
  const fresh=valid && age>=0 && age<3600000;
  return <section className="rounded-2xl border border-white/10 bg-royal-gray/60 p-6">
    <h3 className="flex items-center gap-2 text-xl font-bold"><FaCloudSun/> Fort weather</h3>
    <p className="text-sm text-gray-300">{fortName} / {district}</p>
    {valid?<><p className="mt-3 text-3xl font-bold">{Math.round(current.temperature_2m)}°C</p><p>{condition(current.weather_code)}</p>
    <p>Wind {Number.isFinite(current.wind_speed_10m)?current.wind_speed_10m+' km/h':'unavailable'} · Humidity {Number.isFinite(current.relative_humidity_2m)?current.relative_humidity_2m+'%':'unavailable'}</p>
    <small>{fresh?'Current model estimate':'Older model estimate'} · Open-Meteo · {new Date(current.time*1000).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</small></>:
    <p role="status">{!url?'Fort coordinates unavailable.':!navigator.onLine?'Offline. Check the forecast saved in your trek pack.':result?'Current weather unavailable from Open-Meteo.':'Fetching fort weather…'}</p>}
  </section>;
}
