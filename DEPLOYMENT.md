# Production deployment

GitHub Actions checks pull requests and pushes to main with Node 24. It builds the frontend with the Railway API URL and stores the tested Pages bundle for two days. A successful main build triggers the Cloudflare upload. A failed build or failed Railway smoke check prevents the frontend release.

## Cloudflare Pages

Create a Direct Upload Pages project in your account with production branch `main`. The workflow defaults to project `mahafort-guide`. For a different project, set GitHub Actions variable `CLOUDFLARE_PAGES_PROJECT`. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as GitHub Actions secrets available to the `production` environment. Scope the token to Cloudflare Pages Edit on the intended account. Cloudflare serves the contents of `frontend/build` with SPA fallback and immutable cache headers for fingerprinted assets.

## Railway

Keep the existing service and domain. Connect the same GitHub main branch and enable Wait for CI. Keep the repository root in the build context because the backend imports the shared ranking engine under frontend/src. Preserve existing secrets and set `CORS_ORIGIN` to the exact production Pages origin. Set up a persistent volume outside the source tree for the writable JSON stores. Back up and migrate existing reports, orders and histories before switching storage. The app uses Railway's volume mount path when present. Keep MongoDB and Gemini credentials exclusively in Railway service variables.

After the first release, open the production Pages URL directly at /forts, reload /sentinel and check a fort lookup in the browser. Confirm the browser receives the allowed origin and can reach the Railway API. To release again, merge a tested change into main. To roll back frontend or backend independently, redeploy the last working release in the affected provider dashboard.
