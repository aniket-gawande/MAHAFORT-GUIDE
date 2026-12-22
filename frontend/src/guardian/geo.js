export const limits = { accuracy: 45, staleMs: 30000, gapMs: 90000, maxSpeed: 7, altitudeAccuracy: 15 };
const radians = value => value * Math.PI / 180;
export function distance(a,b) {
  const h = Math.sin(radians(b.lat-a.lat)/2)**2 + Math.cos(radians(a.lat))*Math.cos(radians(b.lat))*Math.sin(radians(b.lng-a.lng)/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function measure(previous, point, now, segment) {
  const { lat,lng,time,accuracy } = point;
  if (![lat,lng,time,accuracy].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lng)>180 || accuracy<=0 || accuracy>limits.accuracy || time>now+1000 || now-time>limits.staleMs) return null;
  if (previous && time<=previous.time) return null;
  const seconds = previous ? (time-previous.time)/1000 : 0;
  const start = !previous || previous.segment!==segment || seconds*1000>limits.gapMs;
  const metres = start ? 0 : distance(previous,point);
  if (!start && (metres<Math.max(5,(accuracy+previous.accuracy)/2) || metres/seconds>limits.maxSpeed)) return null;
  const reliableAltitude = p => Number.isFinite(p.altitude) && Number.isFinite(p.altitudeAccuracy) && p.altitudeAccuracy>=0 && p.altitudeAccuracy<=limits.altitudeAccuracy;
  const climb = !start && reliableAltitude(previous) && reliableAltitude(point) ? point.altitude-previous.altitude : null;
  return { metres, moving: start ? 0 : seconds, gain: climb===null ? null : climb>Math.max(3,point.altitudeAccuracy,previous.altitudeAccuracy) ? climb : 0, start };
}
export function sample({coords,timestamp}) {
  return {lat:coords.latitude,lng:coords.longitude,time:timestamp,accuracy:coords.accuracy,altitude:coords.altitude,altitudeAccuracy:coords.altitudeAccuracy,speed:coords.speed,heading:coords.heading};
}
