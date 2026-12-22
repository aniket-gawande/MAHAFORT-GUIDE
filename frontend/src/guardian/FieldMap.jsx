import React,{useEffect,useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const palette={natural:'#779770',landuse:'#86994f',water:'#539dad',waterway:'#539dad',building:'#aba592',highway:'#d7a76b',barrier:'#827966'};
const coords=point=>[point.lat,point.lng];
export default function FieldMap({pack,points,fix,returnState,routeData,target,showRoute,recenter,follow,fit,checkpoints,simulated}) {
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
      if(!segment || p.start)segment=L.polyline([],{color:returnState && p.time>returnState.cutoff?'#59ce8d':'#60aeef',weight:4}).addTo(layer);
      segment.addLatLng(coords(p));
    });
    if(points.length)L.circleMarker(coords(points[0]),{radius:6,color:'#fff'}).bindTooltip('Recording start').addTo(layer);
    if(returnState && routeData && target){
      const remaining=routeData.path.slice(0,returnState.index+1).map(coords);
      remaining.push(coords(returnState.projection || routeData.path.at(-1)));
      L.polyline(remaining,{color:'#ffae42',weight:4,dashArray:'8 6',interactive:false}).addTo(layer);
    }
    for(const cp of checkpoints || []){
      const label=document.createElement('span');label.textContent=cp.category;
      L.circleMarker(coords(cp),{radius:5,color:'#e1ace9'}).bindTooltip(label).addTo(layer);
    }
    if(returnState && target)L.circleMarker(coords(target),{radius:8,color:'#ffc663'}).bindTooltip('Previous recorded point',{permanent:true}).addTo(layer);
  },[pack,points,returnState,routeData,target,showRoute,checkpoints]);
  useEffect(()=>{
    live.current.clearLayers();if(!fix)return;
    L.circle(coords(fix),{radius:fix.accuracy,color:'#70b8ff',weight:1,fillOpacity:.12}).addTo(live.current);
    const icon=L.divIcon({className:'guardian-position',html:'<span></span>',iconSize:[22,22],iconAnchor:[11,11]});
    L.marker(coords(fix),{icon,zIndexOffset:2000,title:simulated?'Simulation position':'Last device position'})
      .bindTooltip(simulated?'Simulation': 'Device position',{permanent:true,direction:'right',offset:[10,0],className:'guardian-label'}).addTo(live.current);
    if(follow && !instance.current.getBounds().pad(-0.3).contains(coords(fix)))instance.current.panTo(coords(fix),{animate:false});
  },[fix,pack,follow,simulated]);
  useEffect(()=>{if(latest.current){const p=latest.current;instance.current.fitBounds(L.latLng(p.lat,p.lng).toBounds(2*Math.max(15,p.accuracy)),{maxZoom:17,padding:[16,16],animate:false});}},[recenter,pack]);
  const trailRef=useRef(points);trailRef.current=points;
  useEffect(()=>{if(fit && trailRef.current.length)instance.current.fitBounds(L.latLngBounds(trailRef.current.map(coords)),{maxZoom:17,padding:[24,24],animate:false});},[fit]);
  return <div ref={host} className="guardian-map" aria-label="Trek map with recorded GPS trail"/>;
}
