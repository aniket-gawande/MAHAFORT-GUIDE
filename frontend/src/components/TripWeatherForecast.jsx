import React from 'react';
import { FaCloudSun, FaUmbrella, FaWind } from 'react-icons/fa';
import { useSource } from '../sentinel/useSource';
import { forecastHours, weatherLocation, weatherRequest } from '../services/fortWeather';

export default function TripWeatherForecast({ fort, date }) {
  const location = weatherLocation(fort);
  const url = date ? weatherRequest(location, 'hourly', date) : null;
  const forecast = useSource(url, 900000, true);
  const hours = forecastHours(forecast?.data?.hourly).filter(hour => hour.time.startsWith(date));
  const daytime = hours.filter(hour => Number(hour.time.slice(11, 13)) >= 6 && Number(hour.time.slice(11, 13)) <= 18);
  const display = daytime.length ? daytime.filter((_, index) => index % 3 === 0) : hours.slice(0, 6);
  const unavailable = !location ? 'Weather location unavailable for this fort.'
    : !url ? 'Choose a date within the next 16 days to see a forecast.'
      : !navigator.onLine ? 'Connect to see the forecast.'
        : !forecast ? 'Loading forecast…' : 'Forecast unavailable for this date.';

  return <section className="rounded-2xl border border-white/10 bg-[#181b18] p-4 text-white">
    <h4 className="flex items-center gap-2 text-sm font-semibold"><FaCloudSun className="text-saffron" aria-hidden="true" /> Weather forecast</h4>
    {!display.length ? <p className="mt-2 text-sm text-gray-300" role="status">{unavailable}</p> : <>
      <p className="mt-1 text-xs text-gray-300">{location.label} · {date} · IST</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {display.map(hour => <div key={hour.time} className="rounded-lg border border-white/10 bg-black/20 p-2 text-xs">
          <p className="text-gray-300">{hour.time.slice(11, 16)}</p>
          <p className="my-1 text-base font-bold">{Math.round(hour.temp)}°C</p>
          <p>{hour.description}</p>
          {Number.isFinite(hour.rain) && <p className="mt-1 text-gray-300"><FaUmbrella className="mr-1 inline" aria-hidden="true" /> {hour.rain}% rain</p>}
          {Number.isFinite(hour.wind) && <p className="text-gray-300"><FaWind className="mr-1 inline" aria-hidden="true" /> {Math.round(hour.wind)} km/h</p>}
        </div>)}
      </div>
      <p className="mt-3 text-xs text-gray-400">Forecast from <a href="https://open-meteo.com/" className="underline">Open-Meteo</a>.</p>
    </>}
  </section>;
}
