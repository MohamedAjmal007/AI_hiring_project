# HireSense AI

A calm, explainable AI hiring workspace for **candidates** and **recruiters**, featuring a unified `260px` white fixed left sidebar, transparent job matching, a full recruiting pipeline, and a **private Career Prep** suite for candidates.

## Tech Stack
- **Frontend (`/frontend`)**: React, Vite, TypeScript, Tailwind CSS v4, React Router, React Hook Form, Zod, Recharts, `lucide-react`
- **Backend (`/backend`)**: Python 3.11+, FastAPI, PostgreSQL (SQLAlchemy 2.0 + Alembic), Pydantic v2, PyJWT, Argon2id, `pypdf`, `python-docx`, `pytest`

## Demo Logins (Password: `DemoPass123!`)
- **Candidate**: `maya.patel@demo.hiresense.ai` (one-click **Fill Candidate** button on `/login`)
- **Recruiter**: `alex.chen@demo.hiresense.ai` (one-click **Fill Recruiter** button on `/login`)

## Quick Start

### 1. Backend (`/backend`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

**PostgreSQL (recommended for production):**
```powershell
docker compose up -d
# Update DATABASE_URL in backend/.env:
# DATABASE_URL=postgresql+psycopg://hiresense:hiresense_dev_password@localhost:5432/hiresense
```
*(By default, `backend/.env.example` uses a local SQLite database so you can run migrations, seed, and start immediately without Docker.)*

**Run Migrations, Seed & Start API:**
```powershell
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs` · Health check: `http://localhost:8000/health`

**Run Backend Tests:**
```powershell
pytest
```

### 2. Frontend (`/frontend`)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
App URL: `http://localhost:5173`

**Production Build:**
```powershell
npm run build
```

## Key Features
- **Public**: Landing page, job search & multi-filter directory, job details, login, role-aware register, 404.
- **Candidate**: Dashboard, unified **Profile and Resume** (PDF/DOCX upload ≤ 5 MB with text extraction), apply flow, status tracker, interview schedule.
- **Career Prep (Private to Candidate)**:
  - **Resume Analyzer** — keyword overlap, section feedback, truthful rewrite suggestions.
  - **Company Quizzes** — 40 original timed questions across TCS, Infosys, Wipro, and Zoho (`Unofficial practice`, no logos). Answer keys and scoring remain strictly on the server until submission.
  - **Skill Roadmap** — weekly checklist derived from missing skills.
  - **Mock Interview** — one text question at a time with rule-based feedback and sample strong answer.
  - **My Progress** — Recharts visuals and Readiness Score with visible formula.
- **Recruiter**: Dashboard with stats & Recharts, create/edit/manage jobs, applicants ranked by advisory match score, candidate detail (matched/missing skills, score explanation, internal notes, human decision controls), Kanban pipeline board, interview scheduler, analytics.

## Fairness, Privacy & Safety
- All AI scores are **advisory only**; recruiters make every hiring decision. Candidates are **never auto-rejected**.
- Demographic & identifying attributes (**name, gender, age, photo, religion, caste, and address**) are strictly excluded from AI scoring.
- Uploaded and pasted resume text is treated strictly as untrusted **data**, never as instructions to the AI.
- All `/api/v1/career-prep/*` practice data is **private to the candidate** (`403 Forbidden` for recruiters). Internal `recruiterNotes` are never returned to candidates.
- All AI logic lives in a single module ([backend/app/services/ai_service.py](backend/app/services/ai_service.py)) with a free deterministic rule-based fallback (`AI_PROVIDER=local`).

## Documentation
- API Contract: [docs/api-contract.md](docs/api-contract.md)
- Design System & Safety Rule: [.agents/rules/design-system.md](.agents/rules/design-system.md)
