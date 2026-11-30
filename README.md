# Geof Gilberts PC Apps

**Geof Gilberts PC Apps** is the Geof Gilberts Innovations software storefront, developed by Owen Kanyemba. Visitors can browse published applications, search and filter the catalog, read release details, and download the latest installer. Only the single owner account configured on the server can upload or publish applications.

The active site is the software marketplace. The historical AgriMind template below is not served by this application, so its legacy `OPENAI_API_KEY` setting does not enable AI features in the current storefront.

## Current website setup

### Requirements

- Python 3.10 or later
- Node.js 18 or later
- `uv` for Python dependencies
- PostgreSQL for production (SQLite is suitable for local development)

### Install and configure

1. Install Python dependencies from the repository root with `uv sync`.
2. Install frontend dependencies with `cd frontend` and `npm install`.
3. Configure the repository-root `.env` with a database URL, an owner username, an owner password hash, and a unique JWT signing secret of at least 32 characters. Keep `.env` private and never commit credentials.

Generate a signing secret and a bcrypt owner password hash in PowerShell:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
$env:PYTHONPATH = "src"
.\.venv\Scripts\python.exe -c "from agrimind.core.security import get_password_hash; print(get_password_hash(input('Owner password: ')))"
```

Set those values as `JWT_SECRET_KEY`, `OWNER_USERNAME`, and `OWNER_PASSWORD_HASH` in `.env`. Owner publishing intentionally returns an error until these settings are present and the default JWT secret has been replaced. Set `DATABASE_URL=sqlite:///./geofgilberts.db` for a simple local database, or use a PostgreSQL connection string for deployment.

### Run locally on Windows

Double-click `start_geof_gilberts.bat` or the **Geof Gilberts PC Apps (Local Website)** desktop shortcut. It starts the FastAPI API and optimized Next.js website, then opens `http://localhost:3000`. Unless `DATABASE_URL` is set in the Windows environment, the launcher uses a local SQLite database at `geofgilberts.db`; add owner credentials and a private JWT secret to `.env` before using owner-only features. Close the API and website command windows to stop the services.

To start the services manually instead, use one PowerShell window from the repository root:

```powershell
$env:PYTHONPATH = "src"
.\.venv\Scripts\python.exe -m uvicorn agrimind.main:app --host 127.0.0.1 --port 8000
```

In another window:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:3000`. The Next.js API rewrite forwards `/api/*` requests to the FastAPI service on port `8000`; interactive API documentation is available at `http://localhost:8000/docs`.

### Owner publishing

Open **Owner sign in** at `/owner/login` and use the credentials configured on the server. The private dashboard supports drafts, publishing/unpublishing, editing, deleting, installer replacement, and icon/screenshot uploads. Installer files are restricted to `.exe`, `.msi`, `.zip`, and `.msix`, checked against a configurable size limit, assigned generated storage names, and kept outside the public static upload directory. Public download requests are recorded once per request ID; the dashboard reports actual recorded requests, not estimates.

### Marketplace API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/applications` | List published apps; supports `q`, `category`, and `sort` |
| `GET` | `/api/v1/applications/categories` | List categories used by published apps |
| `GET` | `/api/v1/applications/{slug}` | Read a published application |
| `GET/POST` | `/api/v1/applications/{slug}/reviews` | Read approved reviews or submit a review for owner moderation |
| `GET` | `/api/v1/applications/{slug}/download?request_id={uuid}` | Record and serve the published installer |
| `POST` | `/api/v1/suggestions` | Submit a PC application idea to the owner |
| `POST` | `/api/v1/admin/login` | Sign in as the configured owner |
| `GET/POST` | `/api/v1/admin/applications` | List all owner apps or create a draft/published listing |
| `PATCH/DELETE` | `/api/v1/admin/applications/{id}` | Update, publish/unpublish, or delete an app |
| `POST` | `/api/v1/analytics/visit` | Record a public page view using a random browser-session ID; the server stores only its hash and the path |
| `GET` | `/api/v1/admin/analytics` | Read owner-only download, page-view, and approximate browser-session totals |
| `GET` | `/api/v1/admin/feedback` | Read submitted reviews and suggestions (owner only) |
| `PATCH` | `/api/v1/admin/reviews/{id}` | Approve or hide a review (owner only) |
| `PATCH` | `/api/v1/admin/suggestions/{id}` | Update an idea's triage status (owner only) |

### Reviews and app suggestions

Visitors can leave a 1–5 star review and comment on a published app. New reviews remain private until the owner approves them from **Owner sign in → Reviews & suggestions**. Visitors can also submit a software idea at `/suggestions`; only the owner can read these submissions and change their status. No visitor email or account is required or stored by these forms.

### Windows Analytical Board

The standalone Windows Electron app includes its own owner sign-in and analytics interface; it does not display the website inside a browser window. On first launch, enter the public HTTPS address and sign in with the configured owner credentials. The app stores only the website address in the current Windows profile, keeps the authentication token in memory for that session, and refreshes actual download-request and published-app totals every 30 seconds. The owner board also shows page views and approximate browser sessions; it does not collect IP addresses, geographic analytics, names, email addresses, or confirmed installer completion.

Website page analytics start after the updated site is running. A random identifier kept in the current browser tab's session storage distinguishes approximate sessions; the server stores a one-way hash and the page path, not the original identifier, IP address, query string, or personal details. Owner routes and the analytics board itself are excluded.

Build the Windows installer on Windows:

```powershell
cd frontend
npm run desktop:dist
```

A successful installer build writes to `frontend\release-analytics-ready` and creates a Desktop shortcut and Start menu entry. On first launch, enter the storefront's public HTTPS homepage address (the storefront proxies `/api` requests to the API). Owner credentials are sent directly to the configured site over HTTPS and are not saved by the desktop app.

### Deployment and search indexing

The test deployment uses Cloudflare Workers for the Next.js storefront and a temporary Render Free web service for the FastAPI API. This is for testing only, not a production or always-on setup. Neon Free stores PostgreSQL data, and a private Cloudflare R2 bucket stores installers and media. Before deploying:

1. The source is in [the Geof Gilberts PC Apps GitHub repository](https://github.com/owenkanyemba591-debug/Geof-gilberts-pc-apps). `.gitignore` excludes local databases, uploads, vector data, secrets, and build artifacts.
2. Create a Neon Free PostgreSQL project; use its pooled connection string for the API service's `DATABASE_URL` environment variable.
3. Create a dedicated private Cloudflare R2 bucket and an API token limited to that bucket. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` on the API service. Never commit or share these credentials.
4. Run `npm install` in `frontend` to install the Cloudflare adapter and synchronize `package-lock.json`. Commit and push all deployment changes, including both package files and the API-only `render.yaml`, before connecting the provider dashboards.
5. In Render, create a Blueprint from the updated repository using root `render.yaml`. Provide `DATABASE_URL`, the R2 values, `OWNER_USERNAME`, and `OWNER_PASSWORD_HASH` in Render's protected service settings. Generate the owner password hash using **Install and configure**.
6. In Cloudflare, configure the Worker runtime variables `API_SERVER_URL` and `NEXT_PUBLIC_SITE_URL`; these are public URLs, not secrets. For Git-connected builds, set the same values as build environment variables. Deploy the storefront from `frontend`, and sign in with `npx wrangler login` before a local deployment:

```powershell
cd frontend
$env:API_SERVER_URL = 'https://<api-service>.onrender.com'
$env:NEXT_PUBLIC_SITE_URL = 'https://<worker-name>.<account-subdomain>.workers.dev'
npx wrangler login
npm run deploy:cloudflare
```

For Git-connected deployments, set the Workers Build root directory to `frontend`, use `npm install` as the install command, and use `npm run deploy:cloudflare` as the build/deploy command. Keep all database, owner, and R2 credentials in Render's protected settings, not Cloudflare build variables or Git.

Installer and media requests use short-lived signed URLs; downloads go directly from R2. The API accepts uploads up to 2 GB and the app limits the dedicated bucket to 8 GiB, but Cloudflare Free limits incoming request bodies to 100 MB, so keep test uploads below that limit. Larger uploads need a direct-to-R2 upload flow. R2's free allowance is 10 GB-month storage, 1 million Class A requests, and 10 million Class B requests, with free egress; usage beyond free allowances can incur charges if billing is enabled. Neon Free also has storage, compute, and transfer quotas—check its current limits before importing data.

Cloudflare Workers Free allows 100,000 requests per day and 10 ms CPU per request; exceeding free limits can cause requests to fail. Render Free services sleep after 15 minutes without traffic and can take about a minute to wake. They have no persistent local filesystem, which is why the database and application files are stored externally. Render Free is for testing, not production. Do not enable paid resources; R2 over-quota usage can cost money if billing is active.

After deployment, the storefront serves a generated `sitemap.xml` containing the homepage, marketplace, and published application pages. `robots.txt` excludes owner, board, and API routes. Submit `https://<site-host>/sitemap.xml` to a search engine's webmaster console only after the owner confirms the production launch is ready; indexing is not guaranteed.

**The website is not deployed yet**: provider accounts, deployment configuration, and protected secrets still need to be connected, so there is no public site URL. Cloudflare R2 free-tier usage must stay within its quotas to avoid charges; malware scanning and confirmed installer completion are not implemented. Do not send passwords, owner credentials, or provider API keys in chat.

---

## Legacy AgriMind template notes (not part of Geof Gilberts PC Apps)

The following sections describe the unrelated starter project and are retained only as historical reference.

## ✨ Features

### 1. AI Search Engine
- Natural language questions about crops, diseases, pests, fertilizers
- AI-powered summaries with sources and references
- Semantic search using ChromaDB vector database

### 2. Image Upload & AI Vision
- Upload photos of crops, leaves, fruits, weeds, insects
- AI identifies diseases, pests, and nutrient deficiencies
- Confidence scores and treatment recommendations
- Complete farming report generation

### 3. Agriculture Knowledge Base
- Categorized articles: Crops, Livestock, Diseases, Fertilizers, Irrigation, Soil Management, Pest Control, Market Prices
- Full-text and semantic search across all content

### 4. Smart Search Results
- AI Summary, related images, recommended actions, sources, similar questions

### 5. Agriculture Image Library
- Organized gallery: Maize Diseases, Tomato Diseases, Pest Identification, Fertilizer Deficiencies, Livestock Diseases

### 6. Farmer Assistant Chat
- ChatGPT-like interface for farming questions
- Conversation memory and context
- Multi-language support (English + African languages)

### 7. Weather Integration
- Current weather, forecasts, and farming recommendations
- OpenWeatherMap API integration

### 8. Market Price Dashboard
- Crop price tracking across markets
- Price trends and selling recommendations

### 9. AI Recommendations
- Personalized based on location, crop type, season, and soil

### 10. User Accounts
- Login/Register, saved searches, crop records, uploaded images

## 🏗️ Technology Stack

| Component | Technology |
|-----------|------------|
| Backend | FastAPI (Python) |
| Frontend | Next.js 14 + React 18 |
| Styling | Tailwind CSS |
| Database | PostgreSQL |
| Vector DB | ChromaDB |
| AI | OpenAI GPT-4o / Llama |
| Image Recognition | OpenAI Vision API |
| Auth | JWT (python-jose) |
| Task Queue | Celery + Redis |

## 📁 Project Structure

```
agrimind-ai/
├── src/agrimind/                 # Backend (FastAPI)
│   ├── main.py                   # FastAPI app entry point
│   ├── core/
│   │   ├── config.py             # Settings from .env
│   │   └── security.py           # JWT & password hashing
│   ├── database/
│   │   └── connection.py         # SQLAlchemy engine & session
│   ├── models/
│   │   └── models.py             # All SQLAlchemy models
│   ├── schemas/
│   │   └── schemas.py            # Pydantic request/response schemas
│   ├── api/routes/
│   │   ├── auth.py               # /auth/register, /auth/login
│   │   ├── search.py             # /search (AI-powered)
│   │   ├── images.py             # /images/upload, /images/gallery
│   │   ├── chat.py               # /chat/sessions, /chat/messages
│   │   ├── knowledge.py          # /knowledge (CRUD articles)
│   │   ├── weather.py            # /weather (OpenWeatherMap)
│   │   ├── market.py             # /market (crop prices)
│   │   └── recommendations.py    # /recommendations (AI)
│   └── services/
│       ├── ai/openai_service.py      # OpenAI chat & search
│       ├── vision/image_service.py   # Image analysis (Vision API)
│       ├── vector/chroma_service.py  # ChromaDB vector store
│       ├── weather_service.py        # Weather data & recommendations
│       └── market_service.py         # Market prices & trends
├── frontend/                     # Frontend (Next.js)
│   ├── app/
│   │   ├── page.js               # Home (Google-like search)
│   │   ├── layout.js             # Root layout with navbar
│   │   ├── search/page.js        # Search results page
│   │   ├── upload/page.js        # Image upload & analysis
│   │   ├── chat/page.js          # Farmer assistant chat
│   │   ├── market/page.js        # Market prices dashboard
│   │   ├── weather/page.js       # Weather & farming advice
│   │   ├── dashboard/page.js     # User dashboard
│   │   ├── login/page.js         # Login page
│   │   └── register/page.js      # Registration page
│   ├── components/layout/
│   │   └── Navbar.js             # Navigation bar
│   ├── lib/
│   │   └── api.js                # Axios API client
│   ├── styles/
│   │   └── globals.css           # Tailwind + custom styles
│   ├── public/images/            # Static images
│   ├── package.json
│   ├── tailwind.config.js
│   ├── next.config.js
│   └── postcss.config.js
├── pyproject.toml                # Python dependencies
├── .env.example                  # Environment variables template
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- uv (Python package manager)

The included Windows development configuration uses SQLite by default, so PostgreSQL is not required for local use. Use PostgreSQL and production secrets for a public deployment.

### Parkwise Windows Desktop App

Build the standalone Windows installer from the frontend directory:

```powershell
cd frontend
npm install
npm run desktop:dist
```

Run `frontend\dist-desktop\Parkwise Setup 1.0.0.exe` to install Parkwise. The installer creates a desktop shortcut and Start menu entry; the app starts its bundled frontend locally and opens in its own window. Map imagery, place search, and routing still need an internet connection.

### AgriMind Web Launcher

Double-click `start_agrimind.bat` (or the `AgriMind AI` shortcut on the Windows desktop). It starts the FastAPI backend and the optimized Next.js production server, then opens `http://localhost:3000`. If the production frontend build is missing, the launcher builds it first. Close the two AgriMind command windows to stop the local servers.

The desktop launcher is for local use only; it binds the API to `127.0.0.1` and does not publish the site to the internet. To enable live OpenAI responses, add your own key to `OPENAI_API_KEY` in the local `.env` file and restart the backend. Do not share or commit that key.

### 1. Clone & Setup

```bash
# Clone the repository
git clone <repository-url>
cd agrimind-ai

# Copy environment file
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` and set your values:

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/agrimind_db

# OpenAI (required for AI features)
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o

# Weather API (optional)
WEATHER_API_KEY=your-openweathermap-key

# JWT
JWT_SECRET_KEY=your-secret-key-change-in-production
```

### 3. Start PostgreSQL

```bash
# Using Docker
docker run --name agrimind-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=agrimind_db \
  -p 5432:5432 \
  -d postgres:15

# Or use your local PostgreSQL installation
```

### 4. Start Backend

```bash
# Install Python dependencies
uv sync

# Run the FastAPI server
uv run uvicorn agrimind.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`
API docs at `http://localhost:8000/docs`

### 5. Start Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login and get JWT token |
| GET | `/api/v1/auth/me` | Get current user profile |

### Search
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/search/` | AI-powered search |
| GET | `/api/v1/search/suggestions` | Search suggestions |

### Images
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/images/upload` | Upload and analyze crop image |
| GET | `/api/v1/images/gallery` | Browse image library |
| GET | `/api/v1/images/categories` | Get image categories |

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/chat/sessions` | Create chat session |
| GET | `/api/v1/chat/sessions` | List chat sessions |
| GET | `/api/v1/chat/sessions/{id}` | Get session with messages |
| POST | `/api/v1/chat/messages` | Send message, get AI response |
| DELETE | `/api/v1/chat/sessions/{id}` | Delete session |

### Knowledge Base
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/knowledge/` | List articles |
| GET | `/api/v1/knowledge/{id}` | Get article |
| POST | `/api/v1/knowledge/` | Create article |
| PUT | `/api/v1/knowledge/{id}` | Update article |
| DELETE | `/api/v1/knowledge/{id}` | Delete article |

### Weather
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/weather/?location=Nairobi` | Get weather data |
| POST | `/api/v1/weather/` | Get weather (JSON body) |

### Market Prices
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/market/` | List market prices |
| GET | `/api/v1/market/trends?crop=Maize` | Get price trends |
| GET | `/api/v1/market/dashboard` | Dashboard summary |
| POST | `/api/v1/market/seed` | Seed sample data |

### Recommendations
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/recommendations/` | Get AI recommendations |

## 🗄️ Database Schema

### Core Tables
- **users** — User accounts with roles (farmer, student, researcher, admin)
- **knowledge_articles** — Agricultural articles with categories and tags
- **image_library** — Organized image gallery with categories
- **user_images** — User-uploaded images with analysis results
- **crop_records** — User crop planting records
- **chat_sessions** / **chat_messages** — Farmer assistant conversations
- **market_prices** — Crop price data with trends
- **weather_data** — Cached weather data with farming recommendations
- **search_history** — Search query history
- **saved_searches** — User-saved search queries

## 🎨 Design

- **Theme**: Modern green agriculture theme
- **Colors**: Primary green palette with earth tones
- **Dark Mode**: Full dark mode support
- **Responsive**: Mobile-first design
- **Animations**: Framer Motion for smooth transitions
- **Charts**: Recharts for market price visualization

## 🌍 Deployment

### Backend (Production)

```bash
# Build and run with gunicorn
pip install gunicorn
gunicorn agrimind.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000
```

### Frontend (Production)

```bash
cd frontend
npm run build
npm start
```

### Docker Deployment

```dockerfile
# Backend Dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install uv && uv sync
COPY src/ ./src/
CMD ["uvicorn", "agrimind.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```dockerfile
# Frontend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build
CMD ["npm", "start"]
```

### Docker Compose

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: agrimind_db
    volumes:
      - pgdata:/var/lib/postgresql/data

  backend:
    build: .
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/agrimind_db
    depends_on:
      - postgres

  frontend:
    build:
      context: .
      dockerfile: frontend/Dockerfile
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  pgdata:
```

## 🔧 Configuration

### API Keys Required
| Service | Purpose | Required |
|---------|---------|----------|
| OpenAI | AI search, chat, image analysis | Yes (for AI features) |
| OpenWeatherMap | Weather data | No (mock data fallback) |
| AWS S3 | Image storage | No (local storage fallback) |

### Mock Mode
All services include mock responses when API keys are not configured. The application works without any external API keys for development and testing.

## 📝 License

MIT License

## 👥 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📞 Support

For issues and questions, please open a GitHub issue.
