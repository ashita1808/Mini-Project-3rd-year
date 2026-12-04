# CareBridge AI

CareBridge AI is a college-project web application for post-discharge patient check-ins and follow-up. Patients can submit daily health updates; hospital staff can review patients, check-in history, and symptom-based alerts.

> **Educational prototype:** This application is not a medical device and is not intended for diagnosis or treatment. The included sample records are fictional. Do not enter real patient information or use the app for clinical decisions.

## What the project includes

- Patient registration, login, and role-based access for patients and hospital staff.
- Daily check-ins with rule-based symptom alerts and staff review workflows.
- Patient and hospital dashboards, including patient history and charts.
- Optional daily email reminders, when SMTP settings and the reminder worker are configured.
- A limited offline phrasebook for selected synthetic Hindi, Marathi, Bengali, and Tamil examples. It is not a general-purpose or clinically validated translator.
- A readmission-prediction integration point. A trained model artifact is not included, so this is not a production prediction service.

The current project is a web application; it does not implement an automated voice-calling agent.

## Live deployment

- **App:** [carebridge-app-bxff.onrender.com](https://carebridge-app-bxff.onrender.com/)
- **API health:** [carebridge-api-yfs2.onrender.com/health](https://carebridge-api-yfs2.onrender.com/health)
- **API documentation:** [carebridge-api-yfs2.onrender.com/docs](https://carebridge-api-yfs2.onrender.com/docs)

## Technology

- **Frontend:** React 19, TypeScript, Vite, Bootstrap, Axios, Chart.js
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, JWT authentication
- **Database:** SQLite for local development; PostgreSQL is provisioned by the Render Blueprint
- **Tests:** pytest for the backend

## Project layout

```text
backend/
  app/
    routes/       API routes for auth, patients, check-ins, hospital, predictions, reminders
    services/     patient/check-in logic, symptom rules, translation, reminders, prediction interface
    config.py     environment-based settings
    database.py   SQLAlchemy engine and database initialization
    main.py       FastAPI application
  ml/
    data/         synthetic translation phrasebook data
    artifacts/    location for an optional trained model
  tests/          backend tests
  seed_data.py    local synthetic demo data
  provision_hospital_staff.py  secure staff-account setup
frontend/
  src/
    components/
    hooks/
    layouts/
    pages/
    services/
    types/
render.yaml       Render Blueprint for the database, API, and static frontend
```

## Run locally (Windows PowerShell)

Requirements: Python 3.10 or newer, Node.js 18 or newer, and npm.

Clone the repository, then open a terminal in its root directory.

### 1. Set up and start the backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python seed_data.py
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If PowerShell blocks environment activation, either use `.\.venv\Scripts\python.exe` for the Python commands or enable local script activation with:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

The backend uses SQLite by default. The sample `.env` contains development-only settings; do not use its secret key in a public deployment. The seed script creates fictional demo records in the configured database. **Do not run it against a production database.**

### 2. Set up and start the frontend

In a second terminal, from the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

The local frontend is at <http://localhost:5173/>. Its default API URL is `http://127.0.0.1:8000`; change `VITE_API_BASE_URL` in `frontend/.env.local` if your backend runs elsewhere. Restart Vite after changing environment variables.

Backend API documentation is available at <http://127.0.0.1:8000/docs>, and the health endpoint is <http://127.0.0.1:8000/health>.

### Local demo accounts

These accounts are created by `python seed_data.py` in the local database:

| Role | Email | Password |
|---|---|---|
| Hospital staff | `staff@carebridge.ai` | `Hospital123!` |
| Patient | `aarav@example.com` | `Patient123!` |
| Patient | `priya@example.com` | `Patient123!` |
| Patient | `rajesh@example.com` | `Patient123!` |
| Patient | `sunita@example.com` | `Patient123!` |

These are public demo credentials, not secure accounts. Do not seed or use them in a public or production database.

## Deploy to Render

The root [`render.yaml`](./render.yaml) defines a Render Blueprint containing a PostgreSQL database, a FastAPI web service, and a static frontend service.

1. Push the repository to GitHub and create a Blueprint in Render using this repository.
2. Let Render create the services and complete their initial deployments.
3. In the Render dashboard, copy the actual public URL shown for each service. Do not assume the example hostnames below if Render assigned different URLs.
4. Configure the environment variables with the deployed service URLs:

   **Frontend service**
   - `VITE_API_BASE_URL`: `https://carebridge-api-yfs2.onrender.com`

   **API service**
   - `CORS_ORIGINS`: `https://carebridge-app-bxff.onrender.com`
   - `FRONTEND_URL`: `https://carebridge-app-bxff.onrender.com` (used when generating reminder links)

   The Blueprint supplies `DATABASE_URL` from the Render PostgreSQL database and generates `SECRET_KEY`. Keep secrets private.

5. Redeploy the frontend after setting `VITE_API_BASE_URL` so the value is included in the frontend build. Redeploy the API after changing its environment variables.
6. Confirm the API responds at <https://carebridge-api-yfs2.onrender.com/health>, then open and share the **frontend** at <https://carebridge-app-bxff.onrender.com/>. The API URL is not the app's website.

The optional reminder scheduler is not created by the Blueprint. To enable it in production, create a separate Render Background Worker using `backend` as its root directory, `pip install -r requirements.txt` as its build command, and `python -m app.reminder_scheduler` as its start command. Configure its database, frontend URL, and SMTP settings in Render.

The frontend also has a `frontend/vercel.json` file for a Vercel static deployment. If using Vercel, the API still needs to be deployed separately; set `VITE_API_BASE_URL` in Vercel and allow the deployed frontend origin in the API's `CORS_ORIGINS`.

### Provision a hospital staff account

The API creates database tables on startup but does not create user accounts. In the Render API service shell, run `python provision_hospital_staff.py` from the backend directory. It prompts for an email and password without echoing the password, creates only a hospital staff account, and refuses to overwrite an existing account. Do not use the local demo credentials or run `seed_data.py` against the deployed database.

## Tests and build

Run backend tests from the `backend` directory with the virtual environment activated:

```powershell
python -m pytest
```

Build the frontend from the `frontend` directory:

```powershell
npm ci
npm run build
```

## Optional email reminders (local)

Configure the `SMTP_*` settings and `FRONTEND_URL` in `backend/.env`, then, in a separate terminal from the `backend` directory with the virtual environment activated, run:

```powershell
python -m app.reminder_scheduler
```

To check reminders due now once instead of starting the scheduler:

```powershell
python -m app.reminder_scheduler --run-once
```

## Model integration

The backend has an interface for a scikit-learn readmission model, but the trained model file is not included. See [`backend/ml/artifacts/README.md`](./backend/ml/artifacts/README.md) for the expected artifact location and integration notes.
