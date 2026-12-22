# Production deployment

GitHub Actions checks pull requests and pushes to main with Node 24. It builds the frontend with the same-origin /api URL and stores the tested Pages bundle for two days. The Pages worker forwards API requests to the existing Railway domain and leaves static assets on Pages. A successful main build triggers the Cloudflare upload. A failed build or failed Railway smoke check prevents the frontend release.

## Cloudflare Pages

Create a Direct Upload Pages project in your account with production branch `main`. The workflow defaults to project `mahafort-guide`. For a different project, set GitHub Actions variable `CLOUDFLARE_PAGES_PROJECT`. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as GitHub Actions secrets available to the `production` environment. Scope the token to Cloudflare Pages Edit on the intended account. Cloudflare serves the contents of `frontend/build` with SPA fallback and immutable cache headers for fingerprinted assets.

## Railway

Set the GitHub Actions variable GOOGLE_CLIENT_ID to the public Google Web application client ID used by Railway. Add the production Pages origin to that client's Authorized JavaScript origins in Google Cloud. Railway also serves its configured ID through the public auth config endpoint.

Keep the existing service and domain. Connect the same GitHub main branch and enable Wait for CI. Keep the repository root in the build context because the backend imports the shared ranking engine under frontend/src. Preserve existing secrets and set `CORS_ORIGIN` to the exact production Pages origin. Set up a persistent volume outside the source tree for the writable JSON stores. Back up and migrate existing reports, orders and histories before switching storage. The app uses Railway's volume mount path when present. Keep MongoDB and Gemini credentials exclusively in Railway service variables.

Railway can use the repository-root npm run build and npm start scripts. Use /api/health as its health check. For profile uploads, set CLOUDINARY_URL or the three separate CLOUDINARY credentials in Railway.

After the first release, open the production Pages URL directly at /forts, reload /sentinel and check a fort lookup in the browser. Confirm the browser receives the allowed origin and can reach the Railway API. To release again, merge a tested change into main. To roll back frontend or backend independently, redeploy the last working release in the affected provider dashboard.

## Guardian release verification

Guardian recording and offline packs work on-device. Account synchronization requires Railway's existing MongoDB connection and authentication configuration. Sync uploads a completed summary after the user chooses it. Precise GPS samples stay in IndexedDB. The account API is mounted at `/api/treks`.

CI runs the trek API integration test against a disposable MongoDB service. Before publishing Pages, the workflow waits for the Railway trek endpoint to return HTTP 401 to an unauthenticated request. If Railway is still rolling out when that check times out, rerun the publish job after Railway is healthy.

For the browser smoke test, open `/guardian/sudhagad` over HTTPS or localhost. Download the trek pack, start recording, disable the network, then pause, reload, resume, and finish. Check history and GeoJSON export. Use Simulation mode for an indoor demonstration. After deployment, also check a signed-in test account can sync and delete its own summary. Actual GPS accuracy and recording continuity while the screen is locked depend on the device and browser.
