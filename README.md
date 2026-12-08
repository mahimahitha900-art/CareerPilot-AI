# CareerPilot AI

An end-to-end AI-powered Career Guidance and Placement Preparation Platform built with React, Material UI, FastAPI, PostgreSQL, and Google Gemini AI (`gemini-3.8-flash`).

---

## Key Features

1. **Secure Authentication & Route Protection**
   - Student registration with duplicate-email checks, bcrypt password hashing, and JWT authentication.
   - Ownership-scoped student endpoints and automatic session expiry handling.

2. **Interactive Live Dashboard**
   - Real-time metrics: ATS Resume Score, Target Jobs, Practice Interviews, and Resume Versions.
   - Resume score progression chart and dynamic AI career insights.
   - Chronological recent activity feed.

3. **AI Resume Reviewer & ATS Optimizer**
   - PDF upload (up to 10 MB) with PyMuPDF text extraction and scanned-PDF detection.
   - ATS scoring, detected technical skills, missing skills, career recommendations, and resume improvements powered by Google Gemini (`gemini-3.8-flash`).
   - Full version history with persistent analysis viewing, active-version switching, and deletion.

4. **Job Description Matching & Gap Analysis**
   - Save and manage multiple target job descriptions.
   - AI-driven resume-to-job matching persisted in PostgreSQL (`job_matches` table).
   - Comprehensive alignment breakdown: match score, matching skills, missing skills, and tailored recommendations.

5. **AI Mock Interview Preparation**
   - Custom interview questions generated from your active resume and selected target job.
   - Multi-category sets: Technical (Easy/Medium/Hard), Behavioral (STAR), HR, and Coding.
   - Expandable model answers, local practice scratchpad persistence, confidence self-ratings, and session history.

6. **Placement Readiness & Career Analytics**
   - Weighted Placement Readiness Score combining ATS resume score, job match score, and interview practice.
   - Resume score trend visualization, competency progress meters, skill gap analysis, and personalized action plan.

7. **Student Profile & Settings**
   - Update name, email, and password securely.

---

## Tech Stack

- **Frontend**: React 19, Vite, Material UI (MUI v9), Recharts, Axios, React Router v7
- **Backend**: FastAPI, Python 3.10+, SQLAlchemy, Pydantic v2, PyMuPDF (`fitz`)
- **Database**: PostgreSQL
- **AI Integration**: Google Gemini Interactions API (`google-genai` SDK with `gemini-3.8-flash`)
- **Authentication**: JWT (`python-jose`) and Password Hashing (`passlib` + `bcrypt`)

---

## Getting Started (Local Development)

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ & npm
- PostgreSQL (local installation or cloud PostgreSQL such as Supabase / Neon / Render)

### 2. Backend Setup

1. Create `backend/.env` from `backend/.env.example`:
   ```env
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/careerpilot
   GEMINI_API_KEY=your_google_gemini_api_key
   JWT_SECRET_KEY=replace_with_a_long_random_secret
   ACCESS_TOKEN_EXPIRE_MINUTES=120
   FRONTEND_URL=http://localhost:5173
   ```

2. Create/activate virtual environment and install dependencies:
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r ..\requirements.txt
   ```

3. Start the FastAPI server:
   ```powershell
   uvicorn main:app --reload
   ```
   - API base URL: `http://127.0.0.1:8000`
   - Swagger UI: `http://127.0.0.1:8000/docs`
   - Health check (verifies DB): `http://127.0.0.1:8000/health`

4. Run backend API tests:
   ```powershell
   python -m unittest tests\test_api.py -v
   ```

### 3. Frontend Setup

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000
   ```

2. Install dependencies and start dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   - App URL: `http://localhost:5173`

3. Lint & build for production:
   ```powershell
   npm run lint
   npm run build
   ```

---

## Deployment Guide

### Option 1: Render (Backend + PostgreSQL) + Vercel (Frontend)

#### Step 1: Backend & Database on Render
A `render.yaml` Blueprint is included at the repository root.
1. Push this repository to GitHub.
2. In [Render](https://render.com), select **New +** -> **Blueprint** (or create a PostgreSQL database + Web Service manually).
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
3. Set environment variables on the Render Web Service:
   - `DATABASE_URL`: PostgreSQL connection string (from Render PostgreSQL, Supabase, or Neon)
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `JWT_SECRET_KEY`: Random secure string
   - `FRONTEND_URL`: Your Vercel URL (e.g. `https://careerpilot-ai.vercel.app`)

#### Step 2: Frontend on Vercel
1. In [Vercel](https://vercel.com), click **Add New Project** and import your GitHub repository.
2. Set **Root Directory** to `frontend` and **Framework Preset** to `Vite`.
3. Add environment variable:
   - `VITE_API_BASE_URL`: Your Render backend URL (e.g. `https://careerpilot-ai-backend.onrender.com`)
4. Deploy. `frontend/vercel.json` automatically handles SPA route rewrites.

### Option 2: Docker Compose (Full Stack)

1. Copy `.env.example` to `.env` at the repo root and set `GEMINI_API_KEY` and `JWT_SECRET_KEY`.
2. Start PostgreSQL + FastAPI + Nginx/React:
   ```bash
   docker compose up --build -d
   ```
3. Access:
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:8000`
   - Swagger Docs: `http://localhost:8000/docs`
