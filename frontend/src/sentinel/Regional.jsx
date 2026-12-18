import React, { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useSource } from "./useSource";
export default function Regional({ forts, select }) {
  const source = useSource(
    (process.env.REACT_APP_API_URL || "http://localhost:5000/api") +
      "/safety/advisories",
    30000,
  );
  const [search, filter] = useState(""),
    [only, setOnly] = useState(false);
  const [status, setStatus] = useState("All");
  const api=process.env.REACT_APP_API_URL||'http://localhost:5000/api';
  const orders=useSource(api+'/sentinel/orders',60000);
  const [checks,setChecks]=useState({});
  const activeAlert=a=>Date.parse(a.effectiveAt)<=Date.now() && Date.parse(a.expiresAt)>Date.now();
  const checked=f=>{
    const entry=checks[f.apiId||f._id];
    return entry && Date.now()-Date.parse(entry.checkedAt)<360000 ? entry : null;
  };
  async function check(f){
    const id=f.apiId||f._id;
    try{const r=await fetch(api+'/sentinel/conditions/'+encodeURIComponent(id),{cache:'no-store'});if(!r.ok)throw Error();
      const data=await r.json();setChecks(old=>({...old,[id]:data}));
    }catch{setChecks(old=>({...old,[id]:{error:true,checkedAt:new Date().toISOString()}}));}
  }
  const concern = (f) =>
    (orders?.data||[]).some(o=>o.fortId===(f.apiId||f._id)&&activeAlert(o)) || f.officialClosure === true || f.officialClosure?.status === "closed"
      ? "Restricted"
      : checked(f)?.alerts?.some(a=>activeAlert(a)&&a.severity==="severe") ? "Official severe alert" : checked(f)?.alerts?.some(activeAlert) ? "Official alert" : source?.data[f.apiId || f._id]?.some((a) => a.level === "Avoid route")
        ? "Avoid route"
        : source?.data[f.apiId || f._id]?.length
          ? "Caution"
          : "Insufficient information";
  const markers = forts.filter(
    (f) =>
      (f.name + " " + f.location?.district + " " + f.difficulty)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "All" || concern(f) === status) &&
      (!only || source?.data[f.apiId || f._id]?.length) &&
      Number.isFinite(f.location?.coordinates?.lat) &&
      Number.isFinite(f.location?.coordinates?.lng),
  );
  return (
    <div>
      <h2>Regional advisory map</h2>
      <p>
        Amber marks reviewed hazards. Grey marks insufficient environmental
        information.
      </p>
      <label>
        Fort, district or difficulty
        <input value={search} onChange={(e) => filter(e.target.value)} />
      </label>
      <label className="kit">
        <input
          type="checkbox"
          checked={only}
          onChange={(e) => setOnly(e.target.checked)}
        />
        Published advisories only
      </label>
      <label>
        Regional status
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {[
            "All",
            "Restricted","Official alert","Official severe alert",
            "Avoid route",
            "Caution",
            "Insufficient information",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <small>
        Advisory check{" "}
        {source ? new Date(source.at).toLocaleString() : "unavailable"}
      </small>
      <MapContainer
        center={[18.7, 74]}
        zoom={6}
        style={{ height: 330, zIndex: 0 }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap contributors"
        />
        {markers.map((f) => (
          <CircleMarker
            key={f._id}
            center={[f.location.coordinates.lat, f.location.coordinates.lng]}
            eventHandlers={{click:()=>check(f)}} radius={7}
            pathOptions={{
              color:
                concern(f) === "Official severe alert" || concern(f) === "Restricted" || concern(f) === "Avoid route"
                  ? "#c74232"
                  : concern(f)==="Official alert" || source?.data[f.apiId || f._id]?.length
                    ? "#ed980e"
                    : "#516879",
            }}
          >
            <Popup>
              {f.name} / {concern(f)}
              <p>
                {source?.data[f.apiId || f._id]
                  ?.map((a) => a.level + " · " + a.description)
                  .join("; ") || "Environmental status unknown"}
              </p>
              <p>{checked(f)?.error?"Official alerts unavailable":checked(f)?(checked(f).alerts.filter(activeAlert).map(a=>a.source+" / "+a.description).join(" ? ") || "No active nearby alert returned")+" / "+new Date(checked(f).checkedAt).toLocaleTimeString():"Checking nearby official alerts?"}</p><button onClick={() => select(f._id)}>Assess my trek</button>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
