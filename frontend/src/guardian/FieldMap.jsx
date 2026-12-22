import React,{useEffect,useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const palette={natural:'#779770',landuse:'#86994f',water:'#539dad',waterway:'#539dad',building:'#aba592',highway:'#d7a76b',barrier:'#827966'};
const coords=point=>[point.lat,point.lng];
export default function FieldMap({pack,points,fix,back,target,showRoute,recenter}) {
  const host=useRef(), instance=useRef(), ink=useRef(), live=useRef(), latest=useRef();
  latest.current=fix || points[points.length-1];
  useEffect(()=>{
    const map=L.map(host.current,{attributionControl:false,zoomAnimation:false,fadeAnimation:false,maxZoom:19,minZoom:5});
    instance.current=map;
    L.control.scale({imperial:false}).addTo(map);
    const area=pack?.map;
    if(area){
      const [w,s,e,n]=area.bounds;
      const bounds=L.latLngBounds([s,w],[n,e]);
      if(area.relief)L.imageOverlay(area.relief,bounds,{interactive:false}).addTo(map);
      L.rectangle(bounds,{color:'#758872',weight:1,fillOpacity:area.relief?0:.22}).addTo(map);
      for(const [type,path] of area.shapes){
        const vertices=path.map(([lng,lat])=>[lat,lng]);
        const polygon=type!=='highway' && vertices.length>2 && vertices[0].join()===vertices.at(-1).join();
        L[polygon?'polygon':'polyline'](vertices,{color:palette[type],weight:type==='highway'?2:1,fillOpacity:.3,interactive:false}).addTo(map);
      }
      const label=(position,name,color,permanent=false)=>{const text=document.createElement('span');text.textContent=name;L.circleMarker(position,{radius:5,color}).bindTooltip(text,{permanent,direction:'top',className:'guardian-label'}).addTo(map);};
      area.places.forEach(([name,lng,lat])=>label([lat,lng],name,'#b6ceac'));
      label([...area.center].reverse(),pack.name,'#ffbd61',true);
      map.fitBounds(bounds,{padding:[4,4]});
      if(area.relief)map.setView([...area.center].reverse(),Math.max(map.getZoom(),15));
    }else map.setView(latest.current?coords(latest.current):[18.5,74],latest.current?16:7);
    ink.current=L.layerGroup().addTo(map);live.current=L.layerGroup().addTo(map);
    return ()=>map.remove();
  },[pack]);
  useEffect(()=>{
    const layer=ink.current;layer.clearLayers();
    if(showRoute && pack?.geometry)L.geoJSON(pack.geometry.geometry,{style:{color:'#d7a4ed',dashArray:'6 6'}}).addTo(layer);
    let segment;
    points.forEach(p=>{
      if(!segment || p.start)segment=L.polyline([],{color:back?'#ffc663':'#70d7cb',weight:4}).addTo(layer);
      segment.addLatLng(coords(p));
    });
    if(points.length)L.circleMarker(coords(points[0]),{radius:6,color:'#fff'}).bindTooltip('Recording start').addTo(layer);
    if(back && target)L.circleMarker(coords(target),{radius:8,color:'#ffc663'}).bindTooltip('Previous recorded point',{permanent:true}).addTo(layer);
  },[pack,points,back,target,showRoute]);
  useEffect(()=>{
    live.current.clearLayers();if(!fix)return;
    L.circle(coords(fix),{radius:fix.accuracy,color:'#70b8ff',weight:1,fillOpacity:.12}).addTo(live.current);
    L.circleMarker(coords(fix),{radius:6,color:'white',fillColor:'#418be1',fillOpacity:1}).addTo(live.current);
  },[fix,pack]);
  useEffect(()=>{if(latest.current)instance.current.setView(coords(latest.current),17);},[recenter]);
  return <div ref={host} className="guardian-map" aria-label="Trek map with recorded GPS trail"/>;
}
