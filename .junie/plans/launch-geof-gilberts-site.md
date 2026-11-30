---
sessionId: session-261127-143616-vs4r
---

# Requirements

### Goal
Deploy a no-cost test version of Geof Gilberts PC Apps from the existing GitHub repository to Cloudflare, verify the catalog and free installer downloads, and defer production launch until hosting limits are addressed.

### Scope
- Cloudflare Workers hosts the Next.js storefront for testing; Render Free hosts the FastAPI backend only as a temporary test service. No paid resources are to be enabled.
- Verify the public test storefront, owner-only publishing, and free installer downloads; connect the Windows Analytical Board when a stable URL is available.
- Free-tier limits apply, and this test setup is not production-ready. Submit the sitemap only after the owner confirms the production launch is ready.

# Technical Design

### Existing Deployment Configuration
`frontend` is the Next.js storefront; `src/agrimind/main.py` is the separate FastAPI backend. Deploy the storefront to Cloudflare Workers using the OpenNext adapter; keep the API on a Render Free service for test use. `frontend/next.config.js` proxies `/api` to `API_SERVER_URL`; the API's configured installer cap is 2 GB, but Cloudflare Free limits proxied request bodies to 100 MB. Larger owner uploads need direct-to-R2 support. Public downloads use short-lived R2 URLs.

### Required Configuration
- Neon PostgreSQL: use the pooled connection string for API `DATABASE_URL`.
- Private Cloudflare R2 bucket with a bucket-scoped token: configure `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` for the API.
- Owner access: configure `OWNER_USERNAME` and bcrypt `OWNER_PASSWORD_HASH`; create the hash locally using the PowerShell instructions in `README.md`. Set a strong `JWT_SECRET_KEY` privately. Never commit or share credentials in chat.
- This is a test deployment only: Cloudflare Workers Free allows 100,000 requests per day and 10 ms CPU per invocation; Cloudflare Free limits request bodies to 100 MB. Render Free is not suitable for production according to Render's documentation. R2's free allowance is 10 GB-month storage, 1 million Class A requests, and 10 million Class B requests; check billing controls and stay within quotas.

### Publish and Search Flow
Deploy the Next.js storefront from `https://github.com/owenkanyemba591-debug/Geof-gilberts-pc-apps` to Cloudflare Workers using OpenNext, and deploy the existing FastAPI service on Render Free for testing. Set the storefront's `API_SERVER_URL` to the API service URL and enter all database, R2, and owner secrets only in provider dashboards. Verify owner publishing and a test installer download, then set the Analytical Board to the public HTTPS storefront URL. Submit the sitemap only after the owner approves a production launch.

# Delivery Steps

### ✓ Step 1: Prepare the database, private storage, and owner credentials
Neon, Cloudflare R2, and the owner settings are ready to be entered securely in the selected hosting dashboards.
- Create a Neon Free PostgreSQL project and copy its pooled connection string for `DATABASE_URL`.
- Create a private Cloudflare R2 bucket and bucket-scoped API token; keep the account ID and token values private.
- Choose the owner username and generate `OWNER_PASSWORD_HASH` locally using the PowerShell command in `README.md`.
- Review current provider quotas and billing controls before using the free tiers.

### * Step 2: Deploy the free Cloudflare test site
The Next.js storefront is on Cloudflare Workers and the FastAPI backend is available temporarily on Render Free for testing.
- Run `npm install` in `frontend` to synchronize the Next.js 15/OpenNext dependencies and lockfile, then push the deployment configuration to GitHub.
- Deploy only the FastAPI API service to Render Free for testing; privately enter `DATABASE_URL`, the four `R2_*` values, owner credentials, and a strong `JWT_SECRET_KEY`.
- Configure the existing Next.js app in `frontend` for Cloudflare Workers using the OpenNext adapter; set `API_SERVER_URL` to the API's public URL and `NEXT_PUBLIC_SITE_URL` to the eventual Cloudflare address in deployment build settings.
- Confirm the Cloudflare Worker and API service build and verify both services respond.
- Keep owner installer uploads below Cloudflare Free's 100 MB request-body limit; use direct-to-R2 uploads for larger files in a later production-ready implementation.
- Save the public Cloudflare HTTPS URL; do not enable any paid resources or present this temporary test setup as production-ready.

###   Step 3: Test the live site and owner publishing
The public catalog, private owner dashboard, and configured installer delivery work at the deployed URL.
- Open the Cloudflare test URL and verify the homepage, `/apps`, and an application detail page.
- Sign in at `/owner/login` and confirm owner-only dashboard access; publish a real application only after its listing and installer are ready.
- Test an actual free installer download and verify Cloudflare, the temporary API, Neon, and R2 remain healthy; do not describe the test deployment as production-ready.

###   Step 4: Connect the Board and defer indexing until launch approval
The desktop Board targets the public test URL; sitemap submission waits for production-launch approval.
- Enter the public storefront HTTPS URL in the Analytical Board and sign in with the configured owner credentials.
- Check that `/robots.txt` and `/sitemap.xml` load and that the sitemap includes published application pages.
- After the owner confirms the site is ready for production, add it in Google Search Console, complete Google's ownership verification, and submit `https://<site-host>/sitemap.xml`; indexing timing and inclusion are controlled by Google.