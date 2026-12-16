import { istDate } from "./model";
// Synthetic teaching fixture. Its dates stay fixed when users edit the trip.
export function rehearsal(now) {
  const date = istDate(now + 86400000);
  const hourly = {
    time: Array.from(
      { length: 24 },
      (_, h) => date + "T" + String(h).padStart(2, "0") + ":00",
    ),
  };
  for (const [key, value] of Object.entries({
    temperature_2m: 26,
    precipitation_probability: 30,
    wind_speed_10m: 12,
    precipitation: 1,
    visibility: 8000,
  }))
    hourly[key] = Array(24).fill(value);
  return {
    date,
    at: now,
    hourly,
    daily: {
      time: [date],
      sunrise: [date + "T06:30"],
      sunset: [date + "T18:00"],
    },
  };
}
