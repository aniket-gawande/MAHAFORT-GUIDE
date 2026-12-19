# MahaFort Guide — final competition review

Updated 16 December 2026. Independent prototype estimate from local source, automated tests, production build and HTTP checks. This is not an official La Trobe score. Physical mobile device use, field safety, historical accuracy and commercial demand were not independently verified.

## Estimated evaluation score

| Criterion | Estimate | Evidence and limit |
| --- | ---: | --- |
| Validity of problem | **13/20** | Poor connectivity and changing trek conditions are credible needs. No sourced incident baseline or user interviews were supplied; illustrative headlines and numbers in the pitch are not evidence. |
| Originality and impact | **19/25** | Explainable fort recommendations, offline snapshots and moderated advisories form a connected workflow. Adoption and safety impact are unmeasured. |
| Engineering and IT excellence | **17/25** | PWA shell, IndexedDB packs, ranking, moderation API, passing tests and production build. Chrome offline reload passed at a mobile viewport. Physical devices and external integrations still need validation. |
| Commercialisation potential | **8/20** | Consumer, guide and authority channels are hypotheses. No bookings, paying users, signed partners or pricing tests. |
| Presentation quality | **6/10** | Coherent heritage styling and demo path. Final live interaction, mobile rendering and presentation delivery were not assessed. |
| **Total** | **63/100** | Prototype estimate with substantial uncertainty. |

## Working feature inventory

- Fort explorer and detail pages reuse existing records: 63 parseable backend JSON files and 88 static frontend entries. These counts do not imply that routes or history were independently verified.
- Recommendations are integrated into the homepage, explorer and planner. Inputs cover starting city or browser location, experience, group budget and size, available time, travel date, difficulty, interests, adventure and travel preference. The explained weighting is risk 35%, experience 25%, budget 15%, distance 15%, interest 10%. Recorded official closures, reviewed Avoid route advisories and entries missing route/difficulty/location essentials are excluded. There is no live official closure feed.
- Trip planner selects forts, days and group size; estimates ordering and budget; exports text; and saves itineraries locally for trek packs.
- Safety desk gives a rule-based **planning** risk. Users can submit a hazard. An administrator can approve, reject or resolve it. Only approved advisories are public and affect planning risk.
- The production build has a web manifest and service worker that cache the app shell and JavaScript/CSS chunks. It never caches public map tiles, API responses or weather through the worker. IndexedDB packs contain fort information, route descriptions, checklist, history, base village where recorded, saved itinerary, emergency contacts, optional configured forecast and reviewed advisory snapshot. Verified GeoJSON is included only when source, verification metadata and valid geometry exist; none is currently supplied. Packs can be opened, deleted and synchronized after reconnect. Timestamps and stale warnings are visible. Offline pack reading does not depend on tiles.
- Emergency links initiate a phone call when phone service exists; they do not dispatch rescue. Weather and Gemini depend on configured credentials; offline weather is labelled as cached.

## Actual test results

| Check | Result |
| --- | --- |
| `backend: npm test` | **Pass: 7 tests including account isolation, official alert normalization and moderator-only closure publication/withdrawal.** Fort lookup, invalid ID, report submission, private pending state, rejected unauthorized moderation, approved public advisory, bulk advisory lookup and resolution. MongoDB failed locally; user storage fell back to JSON. |
| `frontend: CI=true npm test -- --watch=false --runInBand` | **Pass: 5 suites, 11 tests.** Risk rules, recommendation exclusions and weighting, verified geometry inclusion and stale timestamp behavior. Sentinel tests cover classification boundaries, weighted contributions, restrictions, uncertainty and scenario changes. Browser storage was checked separately. |
| `frontend: npm run build` | **Pass with warnings.** Output: `frontend/build`. Existing hook/unused-variable lint warnings, old Browserslist data and tooling deprecations remain. |
| Local HTTP | `/offline`, `/sw.js` and `/api/safety/advisories` each returned 200. This verifies serving only. |
| Browser/mobile offline journey | **Pass in isolated desktop Chrome at 390 ? 844.** Saved a rehearsal assessment, disconnected, reloaded and read it. Separately downloaded the Sinhagad trek pack, disconnected, reloaded and opened its emergency contacts. Physical mobile browsers remain untested. |
| External services | The NDMA SACHET location lookup returned a successful response for Sinhagad. Gemini routed a daylight question to the correct assessment factor. OpenWeather, Google sign-in and public deployment remain unverified. |

## Sentinel demonstration evidence

The labelled rehearsal uses synthetic weather and sunrise/sunset with existing fort routes. In Chrome, changing the four-hour Donje Village Route plan from 17:00 to 08:00 changed the model score from 36 to 24. Bahirji opened the structured explanation and the modified plan opened in the planner. The dashboard also supports saved comparisons, a radar chart and the regional advisory map. The regional map fetches nearby NDMA alerts when a marker is opened. Administrators can publish and withdraw source-linked closure orders, and users can save private account snapshots. The sensitivity panel shows how score and classification change under a 20% variation in factor weights.

A retrospective comparison against Mumbai airport METAR observations matched 48 hourly temperatures from 13 to 15 December 2026. The previous-day forecast had a mean absolute error of 1.68 ?C and a mean signed error of -1.61 ?C. This sample covers one station and one weather variable. Summit conditions and trekking outcomes still require field validation.

## Technical strengths

New features reuse fort IDs, React routes and Express endpoints. The pack stores readable safety text independently of map tiles and labels cached forecasts/advisories. Recommendations expose their weights and assumptions. Pending reports stay private until moderation; the backend integration test covers report-to-advisory propagation.

## Remaining weaknesses

- **Data provenance:** Some entries describe regional heritage rather than verified treks. History, routes, prices, base villages and contacts need human review before public safety use.
- **Maps and safety:** No verified route GeoJSON or licensed offline basemap is bundled. Route text is a reference, not navigation. No official closure feed, rescue integration, field validation or guarantee that a route is open. Community review is not official verification.
- **Estimates:** Distance uses coordinates or district centres and a straight-line multiplier. Cost and duration are heuristics, not quotes; suitability has no validated predictive accuracy.
- **Browser quality:** IndexedDB persistence across browser restarts, install prompts and mobile touch/keyboard/screen-reader behavior still need device testing. Precaching all build chunks may consume noticeable storage.
- **Operations:** Frontend API defaults to localhost; remote builds need `REACT_APP_API_URL`. JSON persistence is unsuitable for multiple or ephemeral instances; cooldown is process-local. MongoDB was unavailable locally. Rotate the previously exposed key and inspect Git history and published bundles.

## Competitor differentiation

The defensible distinction is one fort-specific flow: explainable selection, locally saved trek snapshot, community hazard review and propagated advisory. Market superiority has not been measured. Do not claim exclusive maps, official status, summit telemetry, rescue dispatch or proven incident reduction.

## Commercialisation readiness

**Concept stage.** Optional planning, vetted local guides or an authority dashboard are possible models, not validated revenue. No payments, bookings, operator verification, partnerships or willingness-to-pay results exist. A pilot needs data stewardship, moderation capacity, liability review, user interviews and operating cost evidence.

## Deployment readiness

**Rehearsed local demo: conditional go. Public safety launch: no-go.** Build with the real API URL and serve `frontend/build` over HTTPS or localhost for service worker registration. Configure a unique `ADMIN_PASSWORD`, persistent `JWT_SECRET`, `CORS_ORIGIN` and optional weather/Gemini credentials. Test pack download and offline reload in the exact demo browser before presenting. Public use also needs durable storage, backups, monitoring, abuse protection and verified safety records. The current Vercel SPA rewrite does not deploy Express; the root static build is older than `frontend/build`.

## Final demonstration checklist

1. Start the backend and current frontend build. Verify fort, advisory and service worker endpoints.
2. Allow the service worker to install. Select Sinhagad, create an itinerary and download its pack. Confirm it appears under Offline.
3. Disconnect through browser DevTools, reload `/offline`, open the pack and show history, checklist, route reference, emergency number and stale warning. Passed in isolated Chrome. Repeat on the presentation device.
4. Reconnect. Submit a labelled demo hazard, approve it in Admin, then show the changed fort advisory and refreshed pack. Resolve the record afterward.
5. Enter a recommendation profile; explain ranking weights, cost/distance assumptions and missing official status, then select Plan trek.
6. Check a narrow mobile viewport and keyboard use. Prepare screenshots or a recording as fallback.

## Recommended 90-second prototype demonstration

- **0–12 s:** State the connectivity and changing-condition problem without unsourced incident numbers.
- **12–30 s:** Enter city and experience; show ranking, explanation and Plan trek.
- **30–45 s:** Build the itinerary and open the fort safety desk.
- **45–63 s:** Download the pack, disconnect, reload Offline and show saved information and stale warnings. Rehearse before claiming this live.
- **63–78 s:** Reconnect, submit and approve a demo hazard, then show advisory propagation.
- **78–90 s:** Explain pilot validation and commercial hypotheses. Say that the app neither navigates nor dispatches rescue.

## Known limitations to disclose to judges

The supplied pitch contains AI-generated example headlines and unsourced demand figures. The 63 backend files and 88 frontend entries are record counts, not verified trails. No verified route GeoJSON or offline tiles are bundled. Offline weather/advisories are snapshots. Recommendations use heuristic scores/costs/distances without an official closure feed. Bahirji retrieves bounded project excerpts and streams cited answers. Citation presence alone does not verify factual accuracy. Reports are community submissions reviewed by a prototype administrator. Emergency links place calls only. Physical mobile accessibility, field safety, partnerships, revenue and production uptime are unproven.

## Final production performance check, 16 December 2026

Three fresh Chrome sessions used a 390 × 844 mobile viewport, 4× CPU slowdown, 100 ms simulated latency and 200,000 bytes/s download throughput. The local production preview served compressed assets. LCP was 2.920, 2.612 and 2.520 seconds. INP was 96, 88 and 96 ms. CLS rounded to 0.0026 in all three runs. The median LCP missed the 2.5-second target. These are synthetic measurements of the Sentinel rehearsal journey. Physical-device and real-user measurements remain outstanding.


## Bahirji AI 2.0 demonstration

Open /bahirji, ask about Sinhagad history and expand Project sources. Ask for a historical trek for four beginners from Pune with a budget of 1,500 rupees each on Sunday. In a 390 by 844 Chrome viewport the production workspace handed Avchitgad, four travellers and 20 December 2026 to the planner, which rendered successfully. No horizontal overflow was detected. Sign in and enable memory to retain, search, rename or erase private conversations.

The public index combines weighted word lookup and 20-dimensional latent semantic indexing over the project corpus. In one local Node process, building the index plus the first Sinhagad history lookup took 221 ms. A further 100 lookups averaged 0.114 ms each. One live knowledge request returned five source excerpts and four answer chunks in 3.84 seconds overall. These measurements exclude any claim about production latency or factual accuracy. Account memory uses a server filesystem and needs persistent storage for deployment. Physical phones, multilingual accuracy and model resistance to hostile content have not been independently validated.

## Mobile catalogue, account and offline-pack verification, 19 December 2026

- Checked the structure of all 88 bundled and 63 API records. The merged catalogue contains 113 route IDs. Older API records now use their recorded district and summary. The UI formats visitor-specific entry fees, labels 15 generated illustrations, and exposes gaps in timing, fees, difficulty and route data.
- Chrome loaded all 113 catalogue detail headings in a 390 × 844 mobile viewport using the local production build. At 320 pixels, the explorer navigation opened and exposed Offline packs without horizontal page overflow. The signed-in profile displayed the test account and cleared the session at sign-out.
- The trip planner saved a Sinhagad itinerary to this device. Chrome then downloaded a pack, reloaded its direct link with the browser offline, opened emergency help, refreshed the pack after reconnecting, and deleted it. Emergency help showed the `tel:112` link and restored focus when dismissed with Escape. The test did not place a call.
- Tests passed for all 13 frontend and 7 backend cases. The backend suite included hazard reporting, moderation and advisory propagation. The local production bundle built with warnings. The local backend used JSON storage after a MongoDB DNS failure.
- Twenty catalogue entries lack recorded difficulty, 48 have coordinates, and zero include verified route geometry. Record structure and rendering were checked. Historical claims, individual visitor details, possible duplicate physical sites, live weather, physical-device behavior and on-trail safety still require independent validation.
