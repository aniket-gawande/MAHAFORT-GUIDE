import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";


import {
  assess,
  explain,
  istDate,
  experiences,
  weights,
} from "../sentinel/model";
import { useSource } from "../sentinel/useSource";
import {sensitivity} from "../sentinel/sensitivity";
import AccountHistory from "../sentinel/AccountHistory";
import {forTrip} from "../sentinel/official";
import Chart from "../sentinel/Chart";
import { rehearsal } from "../sentinel/rehearsal";
import "./Sentinel.css";
const Regional = lazy(() => import("../sentinel/Regional"));
const API = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const historyKey = "mahafort.sentinel.history.v1";
const fields =
  "precipitation_probability,temperature_2m,wind_speed_10m,precipitation,visibility";
const when = (t) =>
  t
    ? new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"
    : "Unavailable";
function readHistory() {
  try {
    const rows = JSON.parse(localStorage.getItem(historyKey));
    return Array.isArray(rows)
      ? rows.filter(
          (s) =>
            s?.plan &&
            Array.isArray(s.result?.factors) &&
            Array.isArray(s.plan.gear),
        )
      : [];
  } catch {
    return [];
  }
}
function Factor({ factor }) {
  return (
    <details>
      <summary>
        {factor.name} <b>{factor.value ?? "—"}/100</b>
      </summary>
      <progress max="100" value={factor.value ?? 0} />
      <p>{factor.reason}</p>
      <small>
        {factor.source} · weight {weights[factor.name] * 100}% ·{" "}
        {factor.points?.toFixed(1) ?? "Unknown"} points
      </small>
    </details>
  );
}
export default function Sentinel() {
  const [query] = useSearchParams();
  const [plan, setPlan] = useState(() => ({
    fort: query.get("fort") || "sinhagad",
    route: 0,
    date: query.get("date") || istDate(Date.now() + 86400000),
    time: query.get("time") || "08:00",
    hours: 4,
    group: query.get("group") || 2,
    experience: "Beginner",
    gear: [],
  }));
  const [baseline, setBaseline] = useState(null),
    [history, setHistory] = useState(readHistory),
    [notice, setNotice] = useState(""),
    [regional, setRegional] = useState(false);
  const [demo, setDemo] = useState(null);
  const [staticForts,setStaticForts]=useState([]);
  const [fortDetailedData,setDetailedData]=useState({});
  useEffect(()=>{
    let active=true;
    import('../data/staticForts').then(m=>{if(active)setStaticForts(m.staticForts);}).catch(()=>{});
    import('../data/fortDetailedData').then(m=>{if(active)setDetailedData(m.fortDetailedData);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const directory = useSource(API + "/forts", 300000);
  const key = (id) =>
    String(id)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const records = new Map(staticForts.map((f) => [key(f._id), f]));
  for (const source of directory?.data || []) {
    const id = key(source._id);
    records.set(id, {
      ...records.get(id),
      ...source,
      apiId: source._id,
      _id: records.get(id)?._id || source._id,
    });
  }
  const forts = [...records.values()];
  const fort = forts.find((f) => key(f._id) === key(plan.fort)) || {
    _id: plan.fort,
    name: plan.fort,
  };
  const detail = fortDetailedData[fort._id];
  const routes = fort.trek?.routes?.some((r) => r.name)
    ? fort.trek.routes
    : detail?.trekRoutes || [];
  const coords = fort.location?.coordinates;
  const url =
    Number.isFinite(coords?.lat) && Number.isFinite(coords?.lng)
      ? "https://api.open-meteo.com/v1/forecast?latitude=" +
        coords.lat +
        "&longitude=" +
        coords.lng +
        "&timezone=Asia%2FKolkata&daily=sunrise,sunset&hourly=" +
        fields
      : null;
  const forecast = useSource(url, 1800000),
    advisory = useSource(
      API + "/safety/advisories/" + encodeURIComponent(fort.apiId || fort._id),
      30000,
    );
  const weather = demo || (forecast && { ...forecast.data, at: forecast.at });
  const reports =
    Array.isArray(advisory?.data) && Date.now() - advisory.at < 60000
      ? advisory.data
      : null;
  const now = Date.now();
  const id=fort.apiId || fort._id;
  const official=useSource(API+'/sentinel/conditions/'+encodeURIComponent(id),180000);
  const orders=useSource(API+'/sentinel/orders',60000);
  const conditions=official?.data && now-Date.parse(official.data.checkedAt)<360000 ? official.data : null;
  const run=p=>{
    const {alerts,closed}=forTrip(p,conditions,orders?.data,id);
    const r=assess(p,closed?{...fort,officialClosure:true}:fort,routes,weather,[...(reports||[]),...alerts],now);
    if(closed)r.advisories.push({level:'Official closure',description:closed.title,source:closed.source,reviewedAt:closed.effectiveAt});
    if(!demo){
      if(!conditions) r.gaps.push('Official alert lookup');
      if(!orders) r.gaps.push('Access order register');
      if(!reports) r.gaps.push('Reviewed advisory feed');
      if(r.gaps.length){r.score=null;r.confidence='Insufficient data';if(!r.restriction)r.status='Unknown risk';}
    }
    return r;
  };
  const result = run(plan);
  if (demo) {
    result.version += " / SIMULATED FORECAST";
    result.confidence = "Rehearsal only";
    result.factors
      .filter((f) => ["Weather", "Daylight"].includes(f.name))
      .forEach((f) => {
        f.source = "Simulated rehearsal fixture";
      });
  }
  const range=sensitivity(result);
  const snapshot = {
    officialCheckedAt:conditions?.checkedAt,
    simulated: !!demo,
    plan,
    result,
    name: fort.name,
    routeName: routes[plan.route]?.name || routes[plan.route]?.title,
    advisoryAt: advisory?.at,
  };
  const edit = (key, value) =>
    setPlan({ ...plan, [key]: value, ...(key === "fort" ? { route: 0 } : {}) });
  const persist = (rows) => {
    try {
      localStorage.setItem(historyKey, JSON.stringify(rows));
      setHistory(rows);
      setNotice("Device history updated.");
    } catch {
      setNotice("Device storage unavailable. Use Download instead.");
    }
  };
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { type: "Historical trek assessment", ...snapshot },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "sentinel-" + fort._id + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const suggestions = [
    ["Pack remaining essentials", { gear: result.required }],
    ["Try an 08:00 start", { time: "08:00" }],
    ...routes.map((r, i) => [
      "Compare " + (r.name || r.title || "route"),
      { route: i },
    ]),
  ]
    .map(([label, change]) => ({
      label,
      change,
      r: run({ ...plan, ...change }),
    }))
    .filter(
      (s) =>
        result.score !== null &&
        s.r.score !== null &&
        s.r.score < result.score &&
        s.r.factors.find((f) => f.name === "Daylight").value < 95,
    )
    .sort((a, b) => a.r.score - b.r.score);
  return (
    <div className="sentinel">
      <Navbar />
      <main>
        <header>
          <small>MAHAFORT GUIDE / TREK INTELLIGENCE</small>
          <h1>MahaFort Sentinel</h1>
          <p>
            Compare a route, departure time and kit before you plan your trek.
          </p>
          <button
            onClick={() => {
              if (demo) {
                setDemo(null);
              } else {
                const fixture = rehearsal(Date.now());
                setDemo(fixture);
                setPlan({ ...plan, date: fixture.date });
              }
              setBaseline(null);
            }}
          >
            {demo ? "Exit rehearsal" : "Use rehearsal forecast"}
          </button>
          {demo && <b> SIMULATED weather and solar times / rehearsal only</b>}
        </header>
        <div className="sent-grid">
          <section>
            <h2>Your trek</h2>
            <div className="sent-form">
              <label>
                Fort
                <select
                  value={fort._id}
                  onChange={(e) => edit("fort", e.target.value)}
                >
                  {forts.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Route
                <select
                  aria-label="Route"
                  value={plan.route}
                  onChange={(e) => edit("route", Number(e.target.value))}
                >
                  {!routes.length && <option>Route unavailable</option>}
                  {routes.map((r, i) => (
                    <option key={i} value={i}>
                      {r.name || r.title || "Recorded route"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Trek date
                <input
                  type="date"
                  value={plan.date}
                  min={istDate(now)}
                  onChange={(e) => edit("date", e.target.value)}
                />
              </label>
              <label>
                Start time (IST)
                <input
                  type="time"
                  value={plan.time}
                  onChange={(e) => edit("time", e.target.value)}
                />
              </label>
              <label>
                Total hours including return
                <input
                  type="number"
                  min=".25"
                  max="24"
                  step=".25"
                  value={plan.hours}
                  onChange={(e) => edit("hours", e.target.value)}
                />
              </label>
              <label>
                Group size
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={plan.group}
                  onChange={(e) => edit("group", e.target.value)}
                />
              </label>
              <label>
                Experience
                <select
                  value={plan.experience}
                  onChange={(e) => edit("experience", e.target.value)}
                >
                  {experiences.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <details>
              <summary>
                Equipment packed ·{" "}
                {result.required.length - result.missing.length}/
                {result.required.length}
              </summary>
              {result.required.map((x) => (
                <label className="kit" key={x}>
                  <input
                    type="checkbox"
                    checked={plan.gear.includes(x)}
                    onChange={(e) =>
                      edit(
                        "gear",
                        e.target.checked
                          ? [...plan.gear, x]
                          : plan.gear.filter((g) => g !== x),
                      )
                    }
                  />
                  {x}
                </label>
              ))}
            </details>
          </section>
          <section aria-live="polite">
            <small>
              {fort.name} · {snapshot.routeName}
            </small>
            <h2>{result.status}</h2>
            <div
              className="dial"
              style={{ "--score": (result.score || 0) + "%" }}
            >
              <strong>
                {result.score ?? "—"}
                <small>/100</small>
              </strong>
            </div>
            <b>{result.confidence}</b>
            <p>
              {result.gaps.length
                ? "Missing: " + result.gaps.join(", ")
                : "Route and local conditions need independent confirmation."}
            </p>
            <small>
              {result.version} · prototype weights. The score estimates planning
              risk. Group size is carried into the itinerary.
            </small>
          </section>
        </div>
        <section>
          <h2>Why did Sentinel generate this assessment?</h2>
          {result.factors
            .slice()
            .sort((a, b) => (b.points ?? -1) - (a.points ?? -1))
            .map((f) => (
              <Factor key={f.name} factor={f} />
            ))}
          <Chart factors={result.factors} />
          {range && <details><summary>How sensitive is the score?</summary><p>{range.low} to {range.high} points when each prototype weight varies by up to 20% and the total is normalized. {range.stable?"Classification stays the same.":"Classification changes within this range."}</p></details>}
          <p>
            {result.advisories
              .map(
                (a) =>
                  a.level +
                  " · " +
                  a.description +
                  " (" +
                  when(a.reviewedAt) +
                  ")",
              )
              .join(" / ") ||
              (reports
                ? "No published community advisories returned."
                : "Community advisory feed unavailable.")}
          </p>
          <small>
            {demo ? "Simulated fixture created" : "Forecast retrieved"}{" "}
            {when(weather?.at)} · Advisory check {when(advisory?.at)} · SACHET nearby alert check {when(conditions?.checkedAt)} (20 km radius). <a href="https://sachet.ndma.gov.in/">Official alert portal</a>. Recorded access orders cover only notices entered by project staff. {forTrip(plan,conditions,orders?.data,id).closed && <a href={forTrip(plan,conditions,orders?.data,id).closed.source}>Read closure order</a>} Model issue time unavailable.{" "}
            <a href="https://open-meteo.com/">Weather data by Open-Meteo</a>
          </small>
        </section>
        <section>
          <h2>What if I change my plan?</h2>
          <button onClick={() => setBaseline(snapshot)}>
            Keep current plan for comparison
          </button>
          {baseline && (
            <div>
              <p>
                Original · {baseline.name} · {baseline.result.status} (
                {baseline.result.score ?? "—"}) · {baseline.result.confidence}
              </p>
              <p>
                Modified · {fort.name} · {result.status} ({result.score ?? "—"})
                · {result.confidence}
              </p>
              <p>
                {result.score !== null && baseline.result.score !== null
                  ? "Change: " +
                    (result.score - baseline.result.score) +
                    " points"
                  : "Overall difference unavailable."}
              </p>
              {result.factors.map((f, i) => (
                <small key={f.name}>
                  {f.name} {baseline.result.factors[i].value ?? "—"} →{" "}
                  {f.value ?? "—"}　
                </small>
              ))}
            </div>
          )}
          <details>
            <summary>Improve my trek plan</summary>
            {suggestions.length ? (
              suggestions.slice(0, 3).map((s) => (
                <button
                  key={s.label}
                  onClick={() => {
                    setBaseline(snapshot);
                    setPlan({ ...plan, ...s.change });
                  }}
                >
                  {s.label} · {s.r.score}/100
                </button>
              ))
            ) : (
              <p>
                {result.restriction
                  ? "Reconsider this route while the advisory applies."
                  : result.gaps.length
                    ? "Confirm missing conditions before comparing overall risk."
                    : "No lower scoring variation found."}
              </p>
            )}
          </details>
          <Link
            className="action"
            to={"/trip-planner?fort=" + encodeURIComponent(fort._id)}
            state={{ sentinel: { ...snapshot, plannerFort: fort } }}
          >
            {baseline ? "Apply improved plan" : "Open trip planner"}
          </Link>{" "}
          <Link to="/forts">Explore alternative forts</Link>
        </section>
        <section>
          <h2>Take your assessment with you</h2>
          <button onClick={() => persist([snapshot, ...history].slice(0, 30))}>
            Save assessment
          </button>
          <AccountHistory snapshot={snapshot} compare={setBaseline}/>
          <button onClick={download}>Download trek information</button>
          <button
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("sentinel-explain", {
                  detail: {
                    text:
                      result.version +
                      " / " +
                      fort.name +
                      "\n" +
                      explain(result),
                    result,
                  },
                }),
              )
            }
          >
            Explain with Bahirji
          </button>
          <p role="status">{notice}</p>
          <details>
            <summary>Device history ({history.length})</summary>
            <p>
              Historical snapshots on this browser. Conditions may have changed.
            </p>
            {history.map((s, i) => (
              <article key={i}>
                <b>
                  {s.simulated ? "Rehearsal / " : ""}
                  {s.name} · {s.result.status}
                </b>
                <p>{when(s.result.at)}</p>
                <details>
                  <summary>Read saved assessment</summary>
                  <pre>{explain(s.result)}</pre>
                </details>
                <button onClick={() => setBaseline(s)}>
                  Compare to current
                </button>
                <button
                  onClick={() => {
                    setBaseline(s);
                    setPlan(s.plan);
                  }}
                >
                  Duplicate plan
                </button>
                <button
                  onClick={() => persist(history.filter((_, j) => j !== i))}
                >
                  Delete
                </button>
              </article>
            ))}
          </details>
        </section>
        <section>
          <button onClick={() => setRegional(!regional)}>
            Regional advisory map
          </button>
          {regional && (
            <Suspense fallback={<p>Loading map…</p>}>
              <Regional
                forts={forts}
                select={(id) => {
                  edit("fort", id);
                  window.scrollTo(0, 0);
                }}
              />
            </Suspense>
          )}
        </section>
      </main>
    </div>
  );
}
