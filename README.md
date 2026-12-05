# CareBridge AI

CareBridge AI is a local web application for post-discharge patient check-ins and follow-up. Patients submit daily health updates; hospital staff review their own patients' check-ins and symptom-based alerts.

> **Educational prototype:** This application is not a medical device and is not intended for diagnosis or treatment. Do not enter real patient information or use it for clinical decisions.

## Contents

- [Quick start](#quick-start-windows-11)
- [Manual startup](#manual-startup-alternative)
- [Register accounts](#register-accounts)
- [Features and limitations](#features-and-limitations)
- [Local data and backups](#local-data-and-backups)
- [Deploy on Render](#deploy-on-render)
- [Tests and build](#tests-and-build)

## Quick start (Windows 11)

### Requirements

- Windows 11
- Python 3.10 or newer
- Node.js 18 or newer, including npm

### Start the application

1. Open the project folder.
2. Double-click `start_carebridge.bat`.
3. Wait for the backend and frontend terminal windows to report that they are ready.
4. Open <http://127.0.0.1:5173>.

On its first run, the script creates a Python virtual environment, installs backend and frontend dependencies, and copies the example local environment files only if they do not already exist. The backend creates its SQLite database and tables automatically.

| Service | Local address |
|---|---|
| Frontend | <http://127.0.0.1:5173> |
| Backend API | <http://127.0.0.1:8000> |
| API documentation | <http://127.0.0.1:8000/docs> |
| Health check | <http://127.0.0.1:8000/health> |

### Verify the local application

With both terminal windows still running, open a third PowerShell window and check that the frontend responds with HTTP 200 and the API reports a healthy status:

```powershell
Invoke-WebRequest http://127.0.0.1:5173 | Select-Object StatusCode
Invoke-RestMethod http://127.0.0.1:8000/health
```

The health response should include `"status": "healthy"` and `"database": "sqlite"`. To verify the main application flow, register a hospital, sign in to get its patient invite code, register a patient with that code, and submit a check-in. Confirm the check-in appears in the hospital dashboard.

To stop the application, close both terminal windows.

## Manual startup (alternative)

If you prefer separate terminals instead of `start_carebridge.bat`, run these commands from the project root.

### Backend

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend

Open a second terminal from the project root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev -- --host 127.0.0.1
```

The frontend API address is configured by `VITE_API_BASE_URL` in `frontend\.env.local`; the example points to `http://127.0.0.1:8000`. The backend SQLite file path can be overridden for isolated local testing with `CAREBRIDGE_DATABASE_PATH`; it always remains a SQLite file.

## Register accounts

1. Open <http://127.0.0.1:5173/register/hospital> and register the hospital name, staff email, and password.
2. Sign in at <http://127.0.0.1:5173/login/hospital>. The hospital dashboard displays its patient invite code.
3. Give that code to patients. They register at <http://127.0.0.1:5173/register/patient> and enter the code to associate their records with that hospital.

Passwords are stored as salted PBKDF2 hashes. Email addresses must be unique. Hospital patient lists, dashboards, flags, and patient/check-in detail endpoints are scoped to the signed-in hospital. No accounts or demo credentials are created automatically.

## Features and limitations

- Patient registration, login, dashboards, check-in history, symptom flags, medication adherence, and hospital review workflows use SQLite in local and Render deployments.
- Voice input uses browser speech-recognition support where available.
- Translation uses the offline phrasebook bundled with the backend. It supports a limited set of phrases and is not a general-purpose or clinically validated translator.
- Email reminders are optional and require SMTP configuration plus a separately started scheduler. They are not enabled by the Render Blueprint.
- The readmission-prediction interface is present, but a trained model artifact is not included.

## Local data and backups

### Database and migration behavior

The active database is `backend\carebridge.db`; its location does not depend on the terminal's current directory. The old root-level `carebridge.db`, if present, is not used.

When an existing database needs a schema migration, the backend first creates a timestamped backup beside it, such as `backend\carebridge.backup-20261025-120000.db`. Existing unassigned records are linked to a `Legacy Records` workspace; existing users and medical history are not deleted. If no `SECRET_KEY` is configured, the JWT key is stored locally in `backend\.secret_key`.

### Create a manual backup

Stop both app windows, then copy the database to a separate location:

```powershell
Copy-Item .\backend\carebridge.db "$env:USERPROFILE\Documents\carebridge-$(Get-Date -Format yyyyMMdd-HHmmss).db"
```

Keep a separate backup of `backend\.secret_key` if you want existing login sessions to remain valid after restoring the database. Do not share either file; the database may contain sensitive patient information.

## Deploy on Render

The root `render.yaml` defines the backend API and frontend static site.

### Create the Render services

1. Commit and push the project, including `render.yaml`, to GitHub.
2. In Render, choose **New + → Blueprint**, connect this repository, and select the branch containing the file.
3. Review the Blueprint before applying it. The API uses Render's paid `0.5c-512mb` web-service plan and a 5 GB persistent disk; confirm the current charges in Render before creating the services.
4. When Render prompts for `FRONTEND_URL`, enter the public frontend URL (normally `https://carebridge-frontend.onrender.com`, with no trailing slash). This value configures backend CORS too. The Blueprint wires the API URL into the frontend build automatically. If Render assigns a different frontend URL, use that exact URL.
5. Open the frontend service URL. Register a hospital through `/register/hospital`, sign in, then use its invite code to register a patient and test a check-in. No demo accounts are created.

### Persistent storage and optional services

The API writes its SQLite database to `/var/data/carebridge.db` on the persistent disk. Render's default filesystem is temporary, so do not remove the disk or change this path if you need to keep registrations and check-ins across restarts. SQLite on a Render disk is limited to one service instance; deploys briefly stop the service while the disk is attached. The Render database starts empty: the local `backend\carebridge.db` is not uploaded automatically. Keep local and Render data separate unless you deliberately transfer a backup.

The offline translation phrasebook is bundled with the backend, so it does not need a third-party translation service or API key. Voice input still depends on browser speech-recognition support. Optional email reminders require SMTP settings and a separately started scheduler; they are not enabled by this Blueprint.

## Tests and build

Run backend tests from the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest .\backend\tests
```

Build the frontend:

```powershell
cd frontend
npm ci
npm run build
```
