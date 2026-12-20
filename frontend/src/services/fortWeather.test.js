import { forecastHours, weatherLocation, weatherRequest } from './fortWeather';

test('uses inland or island coordinates and labels district forecasts as approximate', () => {
  const sea = weatherLocation({ name: 'Murud Janjira', _id: 'murud_janjira' });
  expect(sea).toMatchObject({ latitude: 18.29, longitude: 72.9627 });
  expect(weatherLocation({ name: 'Unmapped fort', location: { district: 'Pune (region)' } }).label).toMatch(/Pune district centre \(approximate\)/);
  expect(weatherLocation({ name: 'Unmapped fort' })).toBeNull();
});

test('requests IST forecasts inside the supported window and reads only valid forecast hours', () => {
  const now = Date.parse('2026-12-20T21:30:00Z');
  const location = weatherLocation({ name: 'Rajgad Fort' });
  const url = new URL(weatherRequest(location, 'hourly', '2026-12-21', now));
  expect(url.searchParams.get('timezone')).toBe('Asia/Kolkata');
  expect(url.searchParams.get('start_date')).toBe('2026-12-21');
  expect(weatherRequest(location, 'hourly', '2026-12-20', now)).toBeNull();
  expect(weatherRequest(location, 'hourly', '2027-02-01', now)).toBeNull();
  const [hour] = forecastHours({ time: ['2026-12-21T08:00','2026-12-21T09:00'], temperature_2m: [23,null], weather_code: [2,3] });
  expect(hour).toMatchObject({ timestamp: Date.parse('2026-12-21T02:30:00Z'), temp: 23, description: 'Partly cloudy' });
});
