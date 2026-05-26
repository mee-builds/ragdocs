# Secure RAG Document Platform

Full-stack role-based document management + RAG chatbot.

**Stack:** FastAPI · PostgreSQL · SQLAlchemy · JWT · FAISS · LangChain · Gemini · React · Vite · Tailwind · Zustand

## Roles
- **ADMIN** — manage users/teams/projects, upload anywhere, global chat
- **TEAM LEAD** — manage own teams, upload to team projects
- **USER** — read-only on assigned projects, chat scoped to those projects

---

## 1. Backend setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                # then edit values
# create DB (Postgres must be running)
createdb ragdb
uvicorn app.main:app --reload --port 8000
```

On first start, tables are auto-created and a default admin is seeded:
- **email:** `admin@example.com`
- **password:** `admin123`

### Backend `.env`
```
DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/ragdb
SECRET_KEY=change-me-to-a-long-random-string
GEMINI_API_KEY=your-google-ai-studio-key
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

Get a Gemini key: https://aistudio.google.com/app/apikey

---

## 2. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env       # VITE_API_URL=http://localhost:8000
npm run dev
```

Open http://localhost:5173 and log in with the seeded admin.

---

## 3. Security model (read this)

- JWT auth, bcrypt password hashing.
- RBAC enforced at FastAPI dependency layer.
- **RAG isolation:** before any FAISS similarity search, the server computes the set of `project_id`s the current user is allowed to see, then filters FAISS results by metadata. Unauthorized chunks never enter the LLM context.
- System prompt instructs Gemini to refuse out-of-scope answers.

---

## 4. Project layout

```
backend/
  app/
    main.py
    config.py
    database.py
    deps.py
    models/         SQLAlchemy ORM
    schemas/        Pydantic
    routes/         auth, admin, documents, chat
    rag/            faiss_store, ingest, chain
    services/       (room for more)
    utils/          security (jwt + hashing)
  requirements.txt
  .env.example
frontend/
  src/
    pages/          Login, Dashboard, Teams, Projects, Documents, Upload, Chat, Admin
    components/     Sidebar, ProtectedRoute, ...
    context/        authStore (Zustand)
    services/       api.ts
    layouts/        AppLayout
  package.json
  vite.config.ts
  tailwind.config.js
  .env.example
```
