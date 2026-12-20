import React from 'react';
import { FaCloudSun, FaThermometerHalf, FaWind } from 'react-icons/fa';
import { useSource } from '../sentinel/useSource';
import { describeWeather, weatherLocation, weatherRequest } from '../services/fortWeather';

export default function LiveWeather({ fort, fortName, district }) {
  const location = weatherLocation(fort || { name: fortName, location: { district } });
  const url = weatherRequest(location, 'current');
  const forecast = useSource(url, 600000, true);
  const current = forecast?.data?.current;

  return <section className="rounded-2xl border border-white/10 bg-royal-gray/60 p-5 text-white">
    <h3 className="mb-2 flex items-center gap-2 font-cinematic text-xl font-bold"><FaCloudSun className="text-cyan-400" aria-hidden="true" /> Current weather</h3>
    {!location ? <p className="text-sm text-gray-300">Weather location unavailable for this fort.</p>
      : !forecast && navigator.onLine ? <p role="status" className="text-sm text-gray-300">Loading current weather…</p>
      : !Number.isFinite(current?.temperature_2m) ? <p role="status" className="text-sm text-gray-300">Current weather is unavailable.</p>
      : <>
        <p className="text-xs text-gray-300">{location.label} · {current.time?.replace('T', ' ')} IST</p>
        <p className="mt-3 text-3xl font-bold">{Math.round(current.temperature_2m)}°C</p>
        <p className="mt-1 text-sm text-cyan-300">{describeWeather(current.weather_code)}</p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {Number.isFinite(current.wind_speed_10m) && <span><FaWind className="mr-1 inline" aria-hidden="true" /> Wind {Math.round(current.wind_speed_10m)} km/h</span>}
          {Number.isFinite(current.relative_humidity_2m) && <span><FaThermometerHalf className="mr-1 inline" aria-hidden="true" /> Humidity {current.relative_humidity_2m}%</span>}
        </div>
        <p className="mt-4 text-xs text-gray-400">Modelled conditions from <a href="https://open-meteo.com/" className="underline">Open-Meteo</a>.</p>
      </>}
  </section>;
}
