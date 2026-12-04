# CareBridge AI: Backend Foundation

> **Project:** CareBridge AI - Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent  
> **Component:** Backend Foundation (Stage 1)  
> **Technology Stack:** Python 3.10+, FastAPI, SQLite, SQLAlchemy, Pydantic, Uvicorn  

---

## 📌 Overview

This repository folder contains the initial backend foundation for CareBridge AI. It provides:
- A modular FastAPI application architecture.
- SQLite database connection managed via SQLAlchemy.
- Safe table initialization during startup.
- Core diagnostic and health endpoints (`/`, `/health`, `/db-health`).
- A simple browser frontend at `/frontend` for creating and viewing users.
- A `User` ORM model supporting role restrictions (`patient` and `hospital_staff`).
- Pydantic v2 schemas for request validation and response formatting.
- Interactive Swagger documentation at `/docs`.

> ⚠️ **Important Disclaimer:**  
> This project is an educational college prototype. It does not use real patient data and does not claim HIPAA or DISHA regulatory compliance.

---

## 💻 System Requirements

- **Operating System:** Windows 10 / 11 (64-bit)
- **RAM:** 8 GB RAM (or 4 GB minimum)
- **Python:** Python 3.10 to 3.13 installed (ensure "Add Python to PATH" was checked during installation)
- **Storage:** ~100 MB free disk space

---

## 🚀 Step-by-Step Setup Guide (Windows)

All commands below should be executed in your terminal (PowerShell or Command Prompt).

### 1. Open Terminal and Navigate to the Backend Folder

```powershell
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\backend"
```

### 2. Create a Python Virtual Environment

A virtual environment keeps project dependencies isolated and prevents system-level package conflicts.

```powershell
python -m venv venv
```

### 3. Activate the Virtual Environment

**In PowerShell:**
```powershell
.\venv\Scripts\Activate.ps1
```
*(If PowerShell displays an execution policy error, run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` and try again).*

**In Command Prompt (cmd.exe):**
```cmd
venv\Scripts\activate.bat
```

When active, your terminal prompt will be prefixed with `(venv)`.

### 4. Create the Local Environment File

Copy `.env.example` to `.env`:

**In PowerShell:**
```powershell
Copy-Item .env.example .env
```

**In Command Prompt:**
```cmd
copy .env.example .env
```

Check-in translation uses an offline phrasebook in `ml/data/synthetic_health_parallel.csv`; it makes no translation API calls and needs no model download. It supports the listed Hindi, Marathi, Bengali, and Tamil demo sentences only. The check-in page has a **Use offline demo sentence** button to fill a supported example. Unlisted text is saved in its original form and is explicitly marked untranslated.

The phrasebook contains only synthetic example sentences, not patient records. It is an educational demo, not a general-purpose translator or a clinically validated tool; staff must verify translations.

### 5. Install Dependencies

Install the lightweight packages specified in `requirements.txt`:

```powershell
pip install -r requirements.txt
```

### 6. Start the FastAPI Development Server

Run Uvicorn with auto-reload enabled:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

When running, you should see output similar to:
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

### Daily Check-in Email Reminders

Set the `SMTP_*` values and `FRONTEND_URL` in `backend/.env`, then start the reminder worker in a separate terminal from the `backend` directory:

```powershell
python -m app.reminder_scheduler
```

The worker checks for due reminders every minute. Patients can enable reminders and set their local time and timezone from the patient dashboard. To check for reminders due at the current time once, run:

```powershell
python -m app.reminder_scheduler --run-once
```

---

## 🧪 Testing the API Endpoints

### 1. Interactive Swagger Documentation (Recommended)
Open your web browser and navigate to:
👉 **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**

From here, you can click **"Try it out"** on any endpoint and inspect the response directly in the browser.

Alternative ReDoc interface:
👉 **[http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)**

---

### 2. Testing Endpoints via PowerShell or Browser

#### Root Welcome Endpoint
- **URL:** `http://127.0.0.1:8000/`
- **Method:** `GET`
- **PowerShell command:**
  ```powershell
  Invoke-RestMethod -Uri "http://127.0.0.1:8000/" -Method Get
  ```
- **Expected response:**
  ```json
  {
    "project": "CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent",
    "message": "Welcome to CareBridge AI Backend Foundation API. Access interactive documentation at /docs.",
    "version": "0.1.0",
    "docs_url": "/docs"
  }
  ```

#### API Health Check
- **URL:** `http://127.0.0.1:8000/health`
- **Method:** `GET`
- **PowerShell command:**
  ```powershell
  Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -Method Get
  ```
- **Expected response:**
  ```json
  {
    "status": "healthy",
    "app_name": "CareBridge AI",
    "version": "0.1.0"
  }
  ```

#### Database Health Check
- **URL:** `http://127.0.0.1:8000/db-health`
- **Method:** `GET`
- **PowerShell command:**
  ```powershell
  Invoke-RestMethod -Uri "http://127.0.0.1:8000/db-health" -Method Get
  ```
- **Expected response:**
  ```json
  {
    "status": "healthy",
    "database": "sqlite",
    "message": "Database connection established and verified successfully."
  }
  ```

#### Create a User (Patient or Hospital Staff)
- **URL:** `http://127.0.0.1:8000/users`
- **Method:** `POST`
- **PowerShell command:**
  ```powershell
  $body = @{
      name = "Aarav Sharma"
      email = "aarav.sharma@example.com"
      password = "SecurePassword123"
      role = "patient"
  } | ConvertTo-Json

  Invoke-RestMethod -Uri "http://127.0.0.1:8000/users" -Method Post -Body $body -ContentType "application/json"
  ```
- **Expected response:**
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav.sharma@example.com",
    "role": "patient",
    "id": 1,
    "created_at": "2026-10-12T19:15:00.000000Z"
  }
  ```

#### List Users
- **URL:** `http://127.0.0.1:8000/users`
- **Method:** `GET`
- **PowerShell command:**
  ```powershell
  Invoke-RestMethod -Uri "http://127.0.0.1:8000/users" -Method Get
  ```

---

## 📁 Project Structure

```
backend/
├── .env.example       # Template for environment configuration
├── .gitignore          # Git exclusion rules (virtualenv, sqlite db, cache)
├── database.py         # SQLAlchemy engine, session maker, get_db dependency
├── main.py             # FastAPI app, lifespan setup, and API routes
├── models.py           # SQLAlchemy User model and UserRole enum
├── requirements.txt    # Project dependencies
├── schemas.py          # Pydantic validation and serialization models
└── README.md           # This setup and testing documentation
```

---

## 🛑 How to Stop the Server

In the terminal running Uvicorn, press `CTRL + C`.
To deactivate the virtual environment, run:
```powershell
deactivate
```
