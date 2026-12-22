import grids from './terrain.json';

export function groundElevation(id,fix){
  const grid=grids[id];
  if(!grid || !fix || !Number.isFinite(fix.accuracy) || fix.accuracy>100)return null;
  const [west,south,east,north]=grid.bounds;
  if(!(fix.lat>=south && fix.lat<=north && fix.lng>=west && fix.lng<=east))return null;
  const x=(fix.lng-west)/(east-west)*(grid.size-1);
  const y=(north-fix.lat)/(north-south)*(grid.size-1);
  const col=Math.min(grid.size-2,Math.floor(x)),row=Math.min(grid.size-2,Math.floor(y));
  const index=row*grid.size+col;
  const blend=(a,b,f)=>a+(b-a)*f;
  return Math.round(blend(blend(grid.values[index],grid.values[index+1],x-col),
    blend(grid.values[index+grid.size],grid.values[index+grid.size+1],x-col),y-row));
}
export function usableFix(p){
  return Number.isFinite(p.lat) && Math.abs(p.lat)<=90 && Number.isFinite(p.lng) && Math.abs(p.lng)<=180 &&
    Number.isFinite(p.time) && Number.isFinite(p.accuracy) && p.accuracy>=0;
}
export function locationProblem(error){
  if(!window.isSecureContext)return 'Open Guardian over HTTPS or localhost to use device location.';
  if(error?.code===1)return 'Location access is blocked. Allow Location for this site in browser settings and enable device location services, then retry.';
  if(error?.code===3)return 'Location timed out. Move where the device has a clearer signal and tap Find my location again.';
  return 'Device location unavailable. Check location services and retry.';
}
