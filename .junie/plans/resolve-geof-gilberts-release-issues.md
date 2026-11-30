---
sessionId: session-261127-162651-80wa
---

# Requirements

### Goal
Bring the Geof Gilberts marketplace, owner workflows, and Windows Analytical Board to a verifiably working production release, resolving the known blockers and clearly documented gaps rather than treating a successful build as a live deployment.

### Scope
- Deploy the existing FastAPI API and Next.js storefront through the Render Blueprint in `render.yaml`, with PostgreSQL and persistent installer storage.
- Confirm only the owner can publish software, and verify public downloads, reviews, and suggestions work against the deployed services.
- Resolve the desktop installer command/API URL inconsistency and verify the packaged board connects to the live API.
- Address the documented production gaps: secure scalable file storage, executable scanning where available, and distinctions between requested and confirmed downloads.
- Deployment requires a connected Git repository, Render account access, owner credentials, and approval of the Blueprint’s paid resources; these are not available in the current environment.

### Completion Criteria
- Both public site and API return healthy responses at their actual Render addresses, and persisted app files survive service restarts.
- Owner-only app management and public marketplace feedback/download workflows pass production checks.
- The desktop installer builds with the deployed HTTPS API and its setup/sign-in/dashboard flow works.
- Analytics labels reflect what is actually measured; unimplemented telemetry is not presented as real data.

# Technical Design

### Current Implementation
- `render.yaml` defines the FastAPI service, Next.js service, PostgreSQL database, and persistent disk. `/health` in `src/agrimind/main.py` checks the database, and the storefront routes API calls using `frontend/next.config.js`.
- Owner publishing, public downloads, reviews, suggestions, and visit/download analytics are implemented in `src/agrimind/api/routes/software.py` and surfaced in `frontend/app/owner/page.js`, application pages, and the Electron UI.
- Windows packaging is configured in `frontend/desktop/package.json` to emit into `frontend/release-analytics-ready`. The current `frontend/package.json` script does not enforce the HTTPS API requirement described for release in `README.md`.
- `README.md` explicitly notes that deployment is not done and identifies object-storage integration, malware scanning, and confirmed installer completion as outstanding.

### Proposed Changes
1. Reconcile release configuration and documentation: verify `render.yaml` service references, required environment variables, API routing, the Electron packaging command/output, and `README.md`; ensure secrets are configured only through Render and local secure setup.
2. Provision and deploy the existing Render Blueprint, then resolve any build, startup, database migration/initialization, health-check, or routing failures until both public services are reachable.
3. Close the documented production gaps using the existing FastAPI/storage and download-event boundaries: choose persistent object storage appropriate for installer delivery, add an available malware-scan gate before publication, and report download requests separately from confirmations unless completion can be measured reliably.
4. Add a release guard to the desktop packaging workflow so installer builds require the actual public HTTPS API origin; verify the installed board’s owner authentication and analytics refresh against the deployed API.

### Risks
- Render provisioning requires user-controlled account authorization and billing approval; do not claim deployment until the actual URLs have passed checks.
- Existing installer/media storage is on a persistent Render disk. Changing storage requires preserving existing file paths or migrating uploads without breaking published downloads.
- A browser cannot reliably prove that an installer completed downloading or was installed; metrics must state that limitation if reliable confirmation is unavailable.

# Testing

### Validation Approach
- Run the existing backend tests in `tests/test_software_routes.py` and frontend production build; add regression tests for any corrected configuration or workflow behavior.
- Verify the live storefront and `/health` endpoints, API routing, database readiness, and persistent installer access after a service restart.
- Exercise owner login and create/edit/publish/unpublish flows, then verify public listing, download request counting, moderated reviews, and private suggestion handling.
- Build the Windows installer using the deployed HTTPS API origin, install it, and verify connection, authentication, and dashboard data; confirm invalid or localhost production API configuration is rejected.
- Check that analytics disclose their measurement limits and do not invent visitor identity, download completion, or other unsupported metrics.

# Delivery Steps

### ! Step 1: Reconcile release and deployment configuration
The project’s deployment and desktop release instructions agree with the files and commands used to ship it.
- Review and correct service references, environment variables, routing, and health-check expectations in `render.yaml` and `frontend/next.config.js`.
- Align the desktop distribution script in `frontend/package.json` with `frontend/desktop/package.json` and the documented output path in `README.md`.
- Add a release check that requires a public HTTPS API origin for Windows packaging, while keeping credentials out of source control.
- Connect the project to a Git provider; Render cannot deploy this local, unconnected project.

### ! Step 2: Deploy the Render Blueprint
The Render website, API, database, and persistent installer storage are provisioned and both services start successfully.
- Create or use the owner’s Render account, connect the project repository, and deploy the root `render.yaml` Blueprint.
- Enter the owner username and locally generated password hash through Render’s secure configuration; approve the paid resources explicitly.
- Resolve build/startup/database/health-check issues using `requirements-render.txt` and `src/agrimind/main.py` until the assigned site and API addresses respond correctly.
- Keep the actual deployed hostnames for verification and desktop packaging; do not assume the former `onrender.com` address is correct.

### ! Step 3: Verify marketplace and owner workflows in production
The live site supports owner-controlled publishing and working public software and feedback flows backed by production data.
- Verify owner login and create, update, publish, unpublish, and delete operations through `frontend/app/owner/page.js` and the API routes in `src/agrimind/api/routes/software.py`.
- Verify published application discovery, installer delivery, and request-count deduplication through the public pages and download endpoint.
- Verify reviews remain moderated and suggestions remain private to the owner.
- Confirm database health and uploaded installer availability persist after service restart.

### * Step 4: Resolve remaining production analytics and file-delivery gaps
Production data and upload/download handling meet the documented requirements, or clearly disclose any capability that cannot be measured or provided reliably.
- Replace or augment the current persistent-disk file path with a secure production object-storage approach while preserving existing installer links and access controls.
- Add a malware-scanning gate for uploaded executables where a usable scanner is available; prevent publication when scanning reports a threat or cannot satisfy the configured policy.
- Separate download requests from confirmed transfer completion; only report confirmed completion if the implementation can measure it reliably.
- Update backend tests and user-facing descriptions so analytics and security claims match implemented behavior.

###   Step 5: Build and verify the connected Windows Analytical Board
A Windows installer is built from the live release configuration and its installed dashboard authenticates to the deployed service.
- Build via the corrected desktop distribution command with the actual public HTTPS API origin.
- Confirm the installer output path, Desktop/Start menu shortcuts, initial site setup, owner sign-in, and live dashboard refresh.
- Reject missing, localhost, or non-HTTPS production API configuration before packaging.
- Update `README.md` with the verified deployment addresses’ setup pattern, build command, and any remaining limitations.