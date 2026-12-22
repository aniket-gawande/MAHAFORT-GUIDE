import React, { useEffect, useRef, useState } from 'react';
import { downloadFile } from '../utils/expedition/exportFiles';

const colors = { natural: '#71947a', landuse: '#87a186', water: '#70b3c2', waterway: '#70b3c2', building: '#a58b72', highway: '#c57832', barrier: '#6b5948' };
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const button = 'min-h-11 rounded-lg border border-white/25 px-3 text-sm';

export default function ExpeditionMap({ pack }) {
  const map = pack.map;
  const canvas = useRef(null);
  const drag = useRef(null);
  const [zoom,setZoom] = useState(1);
  const [center,setCenter] = useState(map.center);
  const [gps,setGps] = useState(null);
  const [message,setMessage] = useState('');
  const [west,south,east,north] = map.bounds;
  const aspect = Math.cos(map.center[1]*Math.PI/180);
  const scale = Math.max((east-west)*aspect/760,(north-south)/460)/zoom;
  const move = (lon,lat) => setCenter([clamp(lon,west,east),clamp(lat,south,north)]);
  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const x = lon => 400+(lon-center[0])*aspect/scale;
    const y = lat => 250-(lat-center[1])/scale;
    ctx.fillStyle='#e1ded1'; ctx.fillRect(0,0,800,568);
    ctx.save();
    ctx.beginPath();ctx.rect(x(west),y(north),x(east)-x(west),y(south)-y(north));ctx.clip();
    ctx.fillStyle='#f5efde';ctx.fillRect(0,0,800,500);
    function line(points,color,width,fill) {
      ctx.beginPath(); points.forEach(([lon,lat],i)=>i ? ctx.lineTo(x(lon),y(lat)) : ctx.moveTo(x(lon),y(lat)));
      ctx.strokeStyle=color;ctx.lineWidth=width;
      if(fill){ctx.fillStyle=color;ctx.globalAlpha=.55;ctx.fill();ctx.globalAlpha=1;}
      ctx.stroke();
    }
    for(const kind of ['landuse','natural','water','waterway','building','barrier','highway']) {
      for(const [type,points] of map.shapes) if(type===kind) {
        const first=points[0], last=points[points.length-1];
        line(points,colors[kind],kind==='highway'?2:1,kind!=='highway' && first[0]===last[0] && first[1]===last[1]);
      }
    }
    pack.geometry?.geometry?.features.forEach(f=>line(f.geometry.coordinates,'#984977',4,false));
    function pin(lon,lat,label,color) {
      const px=x(lon),py=y(lat);
      ctx.beginPath();ctx.arc(px,py,5,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
      ctx.font='bold 16px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#fff9ed';ctx.strokeText(label,px+8,py-4);ctx.fillText(label,px+8,py-4);
    }
    map.places.forEach(([label,lon,lat])=>pin(lon,lat,zoom>=2?label:'','#586755'));
    pin(...map.center,pack.name,'#813812');
    if(gps) pin(gps.longitude,gps.latitude,'GPS fix','#1553ad');
    ctx.restore();
    ctx.fillStyle='#22362e';ctx.fillRect(0,500,800,68);
    ctx.fillStyle='white';ctx.font='bold 18px sans-serif';ctx.fillText(pack.name+'  /  Reference map',15,526);
    ctx.font='14px sans-serif';ctx.fillText('© OpenStreetMap contributors · ODbL · openstreetmap.org/copyright',15,551);
    const metres=zoom>=4?50:200;
    ctx.fillRect(625,530,metres/(111320*scale),3);ctx.fillText(metres+' m · N ↑',625,520);
  },[map,pack,center,zoom,gps,scale,aspect,west,south,east,north]);
  function locate() {
    if(!navigator.geolocation){setMessage('Location unavailable on this device.');return;}
    setMessage('Getting a GPS fix…');
    navigator.geolocation.getCurrentPosition(({coords,timestamp})=>{
      setGps(coords);
      const inside=coords.longitude>=west && coords.longitude<=east && coords.latitude>=south && coords.latitude<=north;
      if(inside)move(coords.longitude,coords.latitude);
      setMessage((inside?'GPS fix':'Outside downloaded area')+' · ±'+Math.round(coords.accuracy)+' m · '+new Date(timestamp).toLocaleTimeString());
    },()=>setMessage('Location unavailable. Check device permissions and signal.'),{enableHighAccuracy:true,timeout:15000});
  }
  return <section className="space-y-3"><h3 className="text-xl font-bold text-saffron">Offline expedition map</h3>
    <canvas ref={canvas} width="800" height="568" className="w-full rounded-xl touch-none cursor-grab" aria-label={pack.name+' geographical reference map'} onPointerDown={e=>{
      e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,...center];
    }} onPointerMove={e=>{
      if(!drag.current)return;
      const [x,y,lon,lat]=drag.current, ratio=800/e.currentTarget.getBoundingClientRect().width;
      move(lon-(e.clientX-x)*ratio*scale/aspect,lat+(e.clientY-y)*ratio*scale);
    }} onLostPointerCapture={()=>{drag.current=null;}} />
    <div className="flex flex-wrap gap-2">
      <button className={button} disabled={zoom===1} onClick={()=>setZoom(zoom/2)}>Zoom out</button>
      <button className={button} disabled={zoom===8} onClick={()=>setZoom(zoom*2)}>Zoom in</button>
      <button className={button} onClick={()=>{setZoom(1);setCenter(map.center);}}>Reset view</button>
      <button className={button} onClick={locate}>Locate me</button>
      <button className={button} onClick={()=>canvas.current.toBlob(blob=>blob ? downloadFile(blob,pack.id+'-reference.png') : setMessage('Image export unavailable.'))}>Download PNG</button>
    </div><p role="status">{message}</p>
    <p className="text-sm text-gray-300">Drag to pan. Zoom in for waypoint labels. Orange lines show mapped roads and paths. Trail conditions and elevation are unavailable.</p>
    <p className="text-xs text-gray-400">Fort pin from MahaFort catalogue · <a className="underline" href={map.source}>OpenStreetMap extract</a> · {map.date?.slice(0,10)} · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors, ODbL</a></p>
  </section>;
}
