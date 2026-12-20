import { resolveFortDestination } from '../data/fortCoordinates';
import { istDate } from '../sentinel/model';

export function weatherLocation(fort) {
  const district = fort.location?.district?.split('(')[0].trim();
  const point = resolveFortDestination({ ...fort, location: { ...fort.location, district } });
  if (!point) return null;
  const [latitude, longitude] = point.fortCoords;
  return {
    latitude, longitude,
    label: point.isApproximate ? district + ' district centre (approximate)' : fort.name,
  };
}

export function weatherRequest(location, kind, date, now = Date.now()) {
  if (!location) return null;
  const { latitude, longitude } = location;
  const options = { latitude, longitude, timezone: 'Asia/Kolkata', wind_speed_unit: 'kmh' };
  if (kind === 'current') {
    options.current = 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code';
    options.forecast_days = 1;
  } else {
    options.hourly = 'temperature_2m,precipitation_probability,wind_speed_10m,weather_code';
    if (date) {
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || date < istDate(now) || date > istDate(now + 15 * 86400000)) return null;
      options.start_date = date;
      options.end_date = date;
    } else options.forecast_days = 2;
  }
  return 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams(options);
}

export function describeWeather(code) {
  if (code === 0) return 'Clear';
  if ([1, 2].includes(code)) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if (code >= 95 && code <= 99) return 'Thunderstorms';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([56, 57, 66, 67].includes(code)) return 'Freezing precipitation';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if ([61, 63, 65, 80, 81, 82].includes(code)) return 'Rain';
  return 'Conditions unavailable';
}

export function forecastHours(hourly) {
  return (hourly?.time || []).flatMap((time, i) => {
    const temp = hourly.temperature_2m?.[i];
    const timestamp = Date.parse(time + '+05:30');
    if (!Number.isFinite(temp) || !Number.isFinite(timestamp)) return [];
    return [{
      time, timestamp, temp, description: describeWeather(hourly.weather_code?.[i]),
      rain: hourly.precipitation_probability?.[i], wind: hourly.wind_speed_10m?.[i],
    }];
  });
}
