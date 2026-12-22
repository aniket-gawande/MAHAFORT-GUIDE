import {resolveFortDestination} from '../data/fortCoordinates';

export function weatherPoint(fort){
  const location=resolveFortDestination(fort);
  if(!location || location.isApproximate)return null;
  const [lat,lng]=location.fortCoords;
  return {lat,lng};
}
export function weatherUrl(fort,fields){
  const point=weatherPoint(fort);
  return point?'https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:point.lat,longitude:point.lng,timezone:'Asia/Kolkata',...fields}):null;
}
export function condition(code){
  if(!Number.isInteger(code))return 'Conditions unavailable';
  if(code===0)return 'Clear';
  if(code<=3)return ['','Mainly clear','Partly cloudy','Overcast'][code];
  if(code<=48)return 'Fog';
  if(code<=57)return 'Drizzle';
  if(code<=67)return 'Rain';
  if(code<=77)return 'Snow';
  if(code<=82)return 'Rain showers';
  if(code<=86)return 'Snow showers';
  return 'Thunderstorms';
}
