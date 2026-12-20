import React, { lazy, Suspense, useEffect, useState, useContext } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import ExportExpeditionModal from "../components/export/ExportExpeditionModal";
import { buildExpeditionPayload } from "../utils/expedition/buildExpeditionPayload";
import { addSentinelBriefReply, makeSentinelBrief, matchSentinelBrief } from "../utils/expedition/sentinelBrief";
import Navbar from "../components/Navbar";
import {
  FiActivity, FiArrowUpRight, FiCheckCircle, FiChevronDown, FiCloud, FiCompass,
  FiDownload, FiMap, FiMessageSquare, FiSave, FiSun, FiUsers,
} from "react-icons/fi";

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
const factorIcons = {
  Weather: FiCloud, Terrain: FiCompass, Experience: FiUsers,
  Daylight: FiSun, Preparation: FiCheckCircle,
};

function Factor({ factor }) {
  const Icon = factorIcons[factor.name] || FiActivity;
  const known = Number.isFinite(factor.value);
  return (
    <details className="sent-factor">
      <summary>
        <span className="sent-factor-heading">
          <span><Icon aria-hidden="true" /> {factor.name}</span>
          <strong>{known ? `${factor.value}/100` : "Unavailable"}</strong>
          <FiChevronDown aria-hidden="true" className="sent-factor-chevron" />
        </span>
        {known && <progress aria-label={factor.name + " risk contribution"} max="100" value={factor.value} />}
        <span className="sent-factor-reason">{factor.reason}</span>
      </summary>
      <small>
        {factor.source} · {weights[factor.name] * 100}% weight ·{" "}
        {factor.points == null ? "Contribution unavailable" : `${factor.points.toFixed(1)} weighted points`}
      </small>
    </details>
  );
}
export default function Sentinel() {
  const { t } = useTranslation();
  const [query] = useSearchParams();
  const { user } = useContext(AuthContext);
  const [exportData, setExportData] = useState(null);
  const [bahirjiBrief, setBahirjiBrief] = useState(null);
  useEffect(() => {
    const receive = event => setBahirjiBrief(current => addSentinelBriefReply(current, event.detail));
    window.addEventListener("sentinel-brief-reply", receive);
    return () => window.removeEventListener("sentinel-brief-reply", receive);
  }, []);
  const [plan, setPlan] = useState(() => ({
    fort: query.get("fort") || "sinhagad",
    route: 0,
    date: query.get("date") || istDate(Date.now() + 86400000),
    time: query.get("time") || "08:00",
    hours: 4,
    group: query.get("group") || 2,
    experience: experiences.includes(query.get("experience")) ? query.get("experience") : "Beginner",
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
  const directory = useSource(API + "/forts", 300000, true);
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
  const catalogueFort = staticForts.find(record => record._id === fort._id);
  const exportFort = catalogueFort?.images?.length
    ? { ...fort, images: catalogueFort.images, imageIllustrative: catalogueFort.imageIllustrative }
    : fort;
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
        "&timezone=Asia%2FKolkata&forecast_days=16&daily=sunrise,sunset&hourly=" +
        fields
      : null;
  const forecast = useSource(url, 1800000, true),
    advisory = useSource(
      API + "/safety/advisories/" + encodeURIComponent(fort.apiId || fort._id),
      30000,
      true,
    );
  const weather = demo || (forecast?.data && { ...forecast.data, at: forecast.at });
  const weatherIssue = !navigator.onLine
    ? "Reconnect to fetch forecast and advisories."
    : directory?.error && !url
      ? "The fort directory is unavailable. Check the API connection to load the fort's coordinates."
      : !url
        ? directory?.data ? "This fort has no recorded coordinates for a forecast." : "Loading fort coordinates."
        : forecast?.error
          ? "Open-Meteo did not respond. Sentinel retries automatically."
          : !forecast?.data
            ? "Fetching the forecast."
            : null;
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
      const weatherFactor = r.factors.find(factor => factor.name === 'Weather');
      if (weatherFactor.value === null) {
        weatherFactor.reason = weatherIssue || "The forecast does not cover every hour of this trek. Choose a future date and time within the next 16 days, or check again closer to departure.";
      }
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
    routeDistance: routes[plan.route]?.distance,
    sunset: result.sunset,
  };
  snapshot.brief = matchSentinelBrief(bahirjiBrief, snapshot);
  function openBahirji() {
    const brief = makeSentinelBrief(snapshot, fort._id);
    setBahirjiBrief(current => current?.key === brief.key ? current : brief);
    window.dispatchEvent(new CustomEvent("sentinel-explain", {
      detail: {
        key: brief.key,
        result,
        text: result.version + " / " + fort.name + "\n" + explain(result),
      },
    }));
  }
  function openExport() {
    setExportData(buildExpeditionPayload({
      forts: [exportFort], days: [{ forts: [exportFort], startTime: plan.time }],
      groupSize: plan.group, startDate: plan.date, assessment: snapshot,
      brief: snapshot.brief, details: fortDetailedData, user,
    }));
  }
  const edit = (key, value) =>
    setPlan({ ...plan, [key]: value, ...(key === "fort" ? { route: 0 } : {}) });
  const persist = (rows, successMsg = "Device history updated.") => {
    try {
      localStorage.setItem(historyKey, JSON.stringify(rows));
      setHistory(rows);
      setNotice("Device history updated.");
      toast.success(successMsg);
    } catch {
      setNotice("Device storage unavailable. Use Download instead.");
      toast.error("Device storage unavailable. Use Download instead.");
    }
  };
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
        <header className="sent-hero">
          <small className="sent-eyebrow"><FiCompass aria-hidden="true" /> {t('sentinel.eyebrow')}</small>
          <h1>MahaFort Sentinel</h1>
          <p>
            {t('sentinel.subtitle')}
          </p>
          <div className="sent-actions">
          <button type="button" aria-pressed={!!demo}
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
            {demo ? t('sentinel.exitRehearsal') : t('sentinel.useRehearsal')}
          </button>
          {demo && <span className="sent-chip">{t('sentinel.simulatedChip')}</span>}
          </div>
        </header>
        <div className="sent-grid">
          <section>
            <h2>{t('sentinel.yourTrek')}</h2>
            <div className="sent-form">
              <label>
                {t('sentinel.fortLabel')}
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
                {t('sentinel.routeLabel')}
                <select
                  aria-label={t('sentinel.routeLabel')}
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
                {t('sentinel.dateLabel')}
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
                Hours including return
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
            <details className="sent-kit">
              <summary>
                <FiCheckCircle aria-hidden="true" /> Equipment packed ·{" "}
                {result.required.length - result.missing.length}/
                {result.required.length}
              </summary>
              <div className="sent-kit-options">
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
              </div>
            </details>
          </section>
          <section className={`sent-assessment ${result.restriction || result.score > 60 ? "sent-assessment-warning" : ""}`} aria-labelledby="sent-assessment-title">
            <p className="sent-eyebrow">{fort.name}{snapshot.routeName && ` · ${snapshot.routeName}`}</p>
            <h2 id="sent-assessment-title">Trek risk assessment</h2>
            <div className="sent-result" aria-live="polite" aria-atomic="true">
              <div className="dial" aria-hidden="true" style={{ "--score": (result.score ?? 0) + "%" }}>
                <strong>{result.score ?? "—"}<small>{result.score === null ? "Pending data" : "/ 100"}</small></strong>
              </div>
              <div className="sent-verdict">
                <strong>{result.status}</strong>
                <span className={result.score === null ? undefined : "sr-only"}>{result.score === null ? "Risk score unavailable" : `${result.score}/100 risk score`}</span>
                <span className="sent-chip">{result.confidence}</span>
              </div>
            </div>
            <p>{result.gaps.length ? "Missing: " + result.gaps.join(", ") : "Confirm route access and local conditions before departing."}</p>
            <small>Higher scores indicate greater estimated risk. Weights are provisional.</small>
          </section>
        </div>
        <section>
          <h2>What drives this assessment?</h2>
          <p>Longer bars indicate more estimated risk for that factor.</p>
          {result.factors
            .slice()
            .sort((a, b) => (b.points ?? -1) - (a.points ?? -1))
            .map((f) => (
              <Factor key={f.name} factor={f} />
            ))}
          <Chart factors={result.factors} />
          {range && <details><summary>How sensitive is the score?</summary><p>{range.low} to {range.high} points when each prototype weight varies by up to 20% and the total is normalized. {range.stable?"Classification stays the same.":"Classification changes within this range."}</p></details>}
          <div className="sent-advisories">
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
                : (advisory?.error ? "Community advisory request failed. Check the API connection or try another fort." : navigator.onLine ? "Checking published community advisories." : "Reconnect to check published community advisories."))}
          </p>
          <small>
            {demo ? "Simulated fixture created" : "Forecast retrieved"}{" "}
            {when(weather?.at)} · Advisory check {when(advisory?.at)} · SACHET nearby alert check {when(conditions?.checkedAt)} (20 km radius). <a href="https://sachet.ndma.gov.in/">Official alert portal</a>. Recorded access orders cover only notices entered by project staff. {forTrip(plan,conditions,orders?.data,id).closed && <a href={forTrip(plan,conditions,orders?.data,id).closed.source}>Read closure order</a>} Model issue time unavailable.{" "}
            <a href="https://open-meteo.com/">Weather data by Open-Meteo</a>
          </small>
          </div>
        </section>
        <section>
          <h2>What if I change my plan?</h2>
          <div className="sent-actions">
            <button type="button" className="sent-primary" onClick={() => setBaseline(snapshot)}>Keep plan for comparison</button>
            <Link className="action" to={"/trip-planner?fort=" + encodeURIComponent(fort._id)}
              state={{ sentinel: { ...snapshot, plannerFort: fort } }}>
              {baseline ? "Apply improved plan" : "Open trip planner"} <FiArrowUpRight aria-hidden="true" />
            </Link>
            <Link className="action" to="/forts">Explore alternative forts <FiArrowUpRight aria-hidden="true" /></Link>
          </div>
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
        </section>
        <section>
          <h2>Take your assessment with you</h2>
          <div className="sent-actions">
          <button className="sent-primary" onClick={() => persist([snapshot, ...history].slice(0, 30), "Assessment saved on this device.")}>
            <FiSave aria-hidden="true" /> Save assessment
          </button>
          <button onClick={openExport} disabled={!forts.some(record => record._id === fort._id)}><FiDownload aria-hidden="true" /> Export expedition dossier</button>
          <button onClick={openBahirji}>
            <FiMessageSquare aria-hidden="true" /> Explain with Bahirji
          </button>
          </div>
          <p role="status">{notice}</p>
          <AccountHistory snapshot={snapshot} compare={setBaseline}/>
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
                  onClick={() => persist(history.filter((_, j) => j !== i), "Saved assessment deleted.")}
                >
                  Delete
                </button>
              </article>
            ))}
          </details>
        </section>
        <section>
          <div className="sent-section-heading">
            <div>
              <h2>Regional advisory map</h2>
              <p>Explore published advisories by fort.</p>
            </div>
            <button type="button" aria-expanded={regional} onClick={() => setRegional(!regional)}>
              <FiMap aria-hidden="true" /> {regional ? "Hide map" : "Open map"}
            </button>
          </div>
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
      {exportData && <ExportExpeditionModal data={exportData} onClose={() => setExportData(null)} />}
    </div>
  );
}
