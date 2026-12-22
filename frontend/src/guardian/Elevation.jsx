import React,{memo} from 'react';
export default memo(function Elevation({points}){
  let lo=Infinity,hi=-Infinity,count=0;
  const data=points.map(p=>{
    if(!Number.isFinite(p.altitude) || !Number.isFinite(p.altitudeAccuracy) || p.altitudeAccuracy>15)return null;
    lo=Math.min(lo,p.altitude);hi=Math.max(hi,p.altitude);count++;return p;
  });
  if(count<2)return null;
  let path='',connected=false;
  data.forEach((p,i)=>{
    if(!p){connected=false;return;}
    const x=5+490*i/(data.length-1),y=70-58*(p.altitude-lo)/Math.max(1,hi-lo);
    path+=(connected && !p.start?' L':' M')+x.toFixed(1)+' '+y.toFixed(1);connected=true;
  });
  return <section><h2>Recorded elevation</h2><svg viewBox="0 0 500 80" role="img" aria-label={'Recorded altitude from '+Math.round(lo)+' to '+Math.round(hi)+' metres'}><path d={path} stroke="#edba72" strokeWidth="3" fill="none"/></svg><small>{Math.round(lo)}–{Math.round(hi)} m · accepted GPS samples</small></section>;
});
