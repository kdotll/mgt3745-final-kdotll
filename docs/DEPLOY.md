# Deployment Notes

## Front end
GitHub Pages from `main` branch and `/` (root) folder.  
URL: https://kdotll.github.io/mgt3745-final-kdotll/

## Worker (if used)
`npx wrangler deploy --config worker/wrangler.toml` from repository root (or `npx wrangler deploy` from `worker/`).  
Worker URL: https://mgt3745-final.kdotll.workers.dev  
D1 Database: `mgt3745-entries` (binding `DB` in `worker/wrangler.toml`)  
Secrets by name only: `GEMINI_API_KEY`, `CLOUDFLARE_API_TOKEN`.  
AI Gateway id: `none` (optional `CF_ACCOUNT_ID` / `AI_GATEWAY_ID` bindings in `worker/wrangler.toml` are unused by the deterministic `/entries` endpoint).

## From a clean checkout
1. Clone the repository and enter the project directory:
   ```bash
   git clone https://github.com/kdotll/mgt3745-final-kdotll.git
   cd mgt3745-final-kdotll
   ```
2. Run the offline unit and EARS evaluation suite (`node:test`, zero external dependencies required):
   ```bash
   npm test
   ```
3. Run the live secret-leakage test against the deployed Worker endpoint:
   ```bash
   PROXY_URL=https://mgt3745-final.kdotll.workers.dev node --test worker/test/key.test.js
   ```
4. To deploy Worker updates to Cloudflare, authenticate Wrangler (`npx wrangler login` or set `CLOUDFLARE_API_TOKEN` in your environment), verify `database_id` in `worker/wrangler.toml` matches your D1 instance (`mgt3745-entries`), and apply the schema if initializing a new D1 database:
   ```bash
   npx wrangler d1 execute mgt3745-entries --remote --config worker/wrangler.toml --file=worker/schema.sql
   npx wrangler deploy --config worker/wrangler.toml
   ```
5. To deploy front-end updates, ensure `WORKER_API_URL` in `app.js` points to https://mgt3745-final.kdotll.workers.dev/entries and push changes to `main`; GitHub Pages builds and publishes automatically from `main` (`/`).