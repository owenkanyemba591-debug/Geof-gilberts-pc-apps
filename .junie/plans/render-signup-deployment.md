---
sessionId: session-261127-162651-80wa
---

# Registration & Prerequisites

### Goal
Create a Render account and use it to deploy the existing Geof Gilberts project with the provider-assigned `onrender.com` address already selected.

### Before starting
- Ensure the project is in a GitHub, GitLab, or Bitbucket repository accessible to your Render account; Render deploys this project from its Git repository.
- Keep `.env`, passwords, password hashes, and signing keys out of the repository and out of chat.
- Expect paid resources: the current `render.yaml` specifies two Starter web services, a Basic PostgreSQL database, and a 10 GB persistent disk. Review Render's current prices before approving deployment.

# Render Setup Steps

### 1. Register
- Visit [Render](https://render.com/) and select **Get Started** / **Sign Up**.
- Sign up with the Git provider that contains the project (recommended), or create an account with email and then connect the Git provider in Render.
- Verify the account if prompted and authorize Render to access the project repository.

### 2. Connect and deploy the project
- Push the project to the connected Git repository if it is not there already; confirm `render.yaml` is at the repository root.
- In the Render Dashboard choose **New → Blueprint**, select the repository, and keep the Blueprint path as `render.yaml`.
- Review the services and estimate charges before deploying. The Blueprint defines the API, website, PostgreSQL, and persistent installer storage.
- Fill in the requested `OWNER_USERNAME` and `OWNER_PASSWORD_HASH` values. Generate the bcrypt hash locally using the project README's PowerShell command; do not share or commit either value.
- Select **Deploy Blueprint**. After deployment, Render provides separate API and website `onrender.com` addresses; use the website address for visitors and the API address only where configuration requests it.

Official Render references: [Sign-up and first deploy](https://render.com/docs/your-first-deploy) and [Blueprint deployment](https://render.com/docs/infrastructure-as-code).

# Delivery Steps

###   Step 1: Create Render account and connect the repository
The Render account is registered and can access the Geof Gilberts project repository.
- Sign up at Render using the Git provider hosting the project, or connect that provider after account creation.
- Authorize access to the repository containing the root `render.yaml`.
- If the code is not yet in a Git repository, publish it there first without secrets or local environment files.

###   Step 2: Review and deploy the Render Blueprint
Render provisions the website, API, database, and persistent installer disk under the selected provider subdomains.
- Open **New → Blueprint**, select the repository, and use the root `render.yaml` path.
- Review current service and database charges before confirming; the configured services are paid resources.
- Provide `OWNER_USERNAME` and a locally generated `OWNER_PASSWORD_HASH` through Render's secure setup prompts, not source control or chat.
- Deploy, then save the assigned website and API `onrender.com` addresses for subsequent verification and desktop-board configuration.