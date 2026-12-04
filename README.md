# CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3.svg)](https://getbootstrap.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57.svg)](https://www.sqlite.org/)

**CareBridge AI** is an end-to-end full-stack healthcare application developed as a **B.Tech CSE (AIML) College Capstone Project**. It bridges the critical 30-day post-discharge transition between inpatient hospital discharge and outpatient home recovery.

---

---

## Cloud Deployment

The repository includes a Render Blueprint for the FastAPI API and Vercel configuration for the Vite frontend.

### 1. Create the database

Create a PostgreSQL database with a managed provider such as Neon and copy its connection string. The backend accepts a `postgresql://` URL and configures the psycopg driver automatically.

### 2. Deploy the API

1. In Render, create a **Blueprint** from this GitHub repository. Render will read the root `render.yaml` file.
2. Set the prompted environment variables:
   - `DATABASE_URL`: the PostgreSQL connection string from your database provider.
   - `CORS_ORIGINS`: the frontend origin, such as `https://your-app.vercel.app`.
   - `FRONTEND_URL`: the same frontend origin.
3. Render generates `SECRET_KEY` and uses the start command from the Blueprint.
4. After deployment, check `https://<your-render-service>.onrender.com/health`.

### 3. Deploy the frontend

1. Import the same repository into Vercel and set the project root directory to `frontend`.
2. The included `frontend/vercel.json` configures the Vite build and single-page routes.
3. Set `VITE_API_BASE_URL` to your public Render API URL, for example `https://your-api.onrender.com`.
4. Deploy, then update `CORS_ORIGINS` and `FRONTEND_URL` in Render to match the actual Vercel domain.

### 4. Start email reminders (optional)

In Render, create a separate **Background Worker** using the `backend` root directory. Use `pip install -r requirements.txt` as the build command and `python -m app.reminder_scheduler` as the start command. Set the worker's `DATABASE_URL` and `FRONTEND_URL` to match the API, and add the required `SMTP_*` mail-provider settings.

Finally, open the Vercel site, register or sign in, and submit a check-in to verify the API connection.

---

## 🏗️ System Architecture

```
carebridge-ai/
├── frontend/                     # React 19 + Vite + TypeScript + Bootstrap 5
│   ├── src/
│   │   ├── components/           # Navbar, Footer, MetricCard, ProtectedRoute, LoadingSpinner
│   │   ├── layouts/              # MainLayout with header and footer
│   │   ├── pages/                # Landing, Patient Login/Register, Patient Dashboard, Check-in, Hospital Dashboard, Chart View
│   │   ├── services/             # Axios API client, auth, patient, checkin, hospital, prediction services
│   │   ├── hooks/                # useAuth context and persistent session manager
│   │   └── types/                # TypeScript interfaces matching backend models
│   ├── package.json
│   ├── .env.example
│   └── vite.config.ts
│
├── backend/                      # FastAPI + SQLite + SQLAlchemy
│   ├── app/
│   │   ├── main.py               # FastAPI application setup, CORS, and router registration
│   │   ├── config.py             # Environment configuration (Pydantic / python-dotenv)
│   │   ├── database.py           # SQLite engine, SessionLocal, Base, init_db
│   │   ├── models.py             # SQLAlchemy models (User, Patient, CheckIn, ReviewFlag)
│   │   ├── schemas.py            # Pydantic v2 validation models
│   │   ├── security.py           # PBKDF2 password hashing & JWT token encoding/decoding
│   │   ├── dependencies.py       # get_db, get_current_user, role-based access control (RBAC)
│   │   ├── routes/               # Modular REST endpoints (auth, patients, checkins, hospital, predictions)
│   │   └── services/             # symptom_rules, patient_service, checkin_service, readmission_model
│   ├── ml/
│   │   └── artifacts/            # Directory reserved for Phase 2 Random Forest trained pipeline
│   │       └── README.md         # Instructions for exporting and integrating the trained model
│   ├── tests/                    # Automated pytest test suite
│   ├── seed_data.py              # Synthetic clinical dataset seeding script
│   └── requirements.txt          # Python dependencies
│
└── README.md                     # Comprehensive project documentation
```

---

## 🚀 Quick Start Guide (Windows)

### Prerequisites
1. **Python 3.10+** (ensure "Add Python to PATH" was selected during install)
2. **Node.js v18+ and npm**

---

### Step 1: Start the Backend Server

Open a **PowerShell** terminal in the backend directory:

```powershell
# 1. Navigate to backend
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\backend"

# 2. Activate Python virtual environment
.\venv\Scripts\Activate.ps1

# 3. (Optional) Re-seed the synthetic demonstration database
python seed_data.py --reset

# 4. Start FastAPI server with Uvicorn
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

> **PowerShell Script Policy:** If `Activate.ps1` produces an execution policy error, run:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```

* **Backend API Root:** [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
* **Interactive Swagger Documentation:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
* **ReDoc Documentation:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

---

### Step 2: Start the Frontend Application

Open a **second PowerShell** terminal in the frontend directory:

```powershell
# 1. Navigate to frontend
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\frontend"

# 2. Start Vite development server
npm.cmd run dev
```

* **Frontend Web Application:** [http://localhost:5173/](http://localhost:5173/)

---

## 🔑 Demo Accounts for Faculty Presentation

The system includes pre-seeded demonstration accounts with realistic clinical post-discharge scenarios:

| Portal | Email | Password | Role / Clinical Scenario |
|---|---|---|---|
| **Hospital Staff** | `staff@carebridge.ai` | `Hospital123!` | Clinical Care Team (Triage dashboard, 7-day chart, flag review) |
| **Patient 1** | `aarav@example.com` | `Patient123!` | Aarav Sharma (Congestive Heart Failure — Active fluid retention alert) |
| **Patient 2** | `priya@example.com` | `Patient123!` | Priya Patel (Total Knee Replacement — Incision redness & fever alert) |
| **Patient 3** | `rajesh@example.com` | `Patient123!` | Rajesh Kumar (CABG — Resolved medication adherence flag) |
| **Patient 4** | `sunita@example.com` | `Patient123!` | Sunita Devi (Laparoscopic Cholecystectomy — Stable recovery) |

---

## 🧪 End-to-End Demonstration User Flow

1. **Hospital Staff Overview:**
   - Log in as `staff@carebridge.ai`.
   - View the **7-day check-in activity and symptom trends chart**.
   - Review pending triage alerts raised by clinical heuristics.
   - Search and filter patients by condition or pending flag status.
2. **Patient Daily Check-in:**
   - Open an incognito browser window or log out.
   - Log in as `aarav@example.com` or register a new patient via **New Patient Registration**.
   - Navigate to **Start Daily Check-in**.
   - Answer the 7 symptom questions (energy/mood, fever, pain, wound condition, swelling/weight gain, medication adherence).
   - Click **Submit Health Check-in**. The backend persists the check-in to SQLite and evaluates symptoms.
3. **Clinical Triage & Flag Resolution:**
   - Switch back to the hospital staff portal.
   - Observe the updated check-in count and review flag generated for the patient.
   - Click **Review Flag**, enter a clinical note (e.g., *"Contacted patient; instructed on diuretic dosage"*), and save.
   - The flag status updates to **Reviewed** in the database and updates the patient's recovery timeline.
4. **Machine Learning Model Interface:**
   - On any patient chart, click **Test ML Readmission Interface**.
   - The API returns a transparent structured response indicating that the model artifact is prepared and will be integrated in Phase 2.

---

## 🔬 Testing & Quality Verification

Run the automated backend test suite using `pytest`:

```powershell
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\backend"
.\venv\Scripts\pytest -v tests\test_backend.py
```

### Verified Test Cases:
1. `test_health_endpoint`: Checks `GET /health` status 200.
2. `test_patient_registration_and_password_hashing`: Validates user creation, role restriction, and salted PBKDF2 hashing.
3. `test_patient_login`: Validates JWT token generation upon valid credentials.
4. `test_login_invalid_password_rejected`: Ensures 401 Unauthorized for incorrect passwords.
5. `test_protected_endpoint_rejects_unauthorized`: Verifies protected endpoints reject requests without a valid bearer token.
6. `test_checkin_submission_and_symptom_flag_generation`: Confirms check-in persistence and heuristic flag generation.
7. `test_privacy_patient_cannot_view_another_patient`: Confirms 403 Forbidden when a patient attempts to access another patient's chart.
8. `test_hospital_staff_dashboard_and_flag_review`: Tests real aggregation of metrics and flag review note persistence.
9. `test_ml_readmission_prediction_not_configured`: Validates transparent status reporting when ML artifact is unconfigured.

---

## 🌐 Multilingual Check-in Translation

Check-in translation uses a small offline phrasebook of synthetic Hindi, Marathi, Bengali, and Tamil medical sentences—no translation API or model download is required. Only the listed phrases translate; other notes remain saved in their original language and are marked untranslated. This is a demo, not a general or clinically validated translator. See [backend/README.md](./backend/README.md).

---

## 🤖 Phase 2: Integrating the Random Forest Model

The backend is pre-wired to load a trained scikit-learn pipeline artifact without code refactoring:
1. Train your model in scikit-learn using tabular clinical features: `age`, `fever`, `increased_pain`, `wound_redness_or_discharge`, `unusual_weight_gain_or_swelling`, `medication_adherence`, `days_post_discharge`.
2. Save the artifact using `joblib.dump(pipeline, "backend/ml/artifacts/random_forest_readmission_v1.pkl")`.
3. The service `app/services/readmission_model.py` automatically detects and loads the model on the next request.
