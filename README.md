# CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent

CareBridge AI provides automated post-discharge patient health monitoring, clinical triage, and readmission prevention through an AI voice agent and mobile application.

---

## 🏗️ Project Architecture

```
carebridge AI/
├── backend/                  # FastAPI + SQLite + SQLAlchemy Backend & PWA
│   ├── main.py               # REST API endpoints & CORS middleware
│   ├── models.py             # User & CheckIn database models
│   ├── schemas.py            # Pydantic request/response schemas
│   ├── database.py           # SQLite connection & session management
│   ├── static/               # PWA Frontend (manifest.json, sw.js, app.js, index.html)
│   └── requirements.txt      # Python dependencies
│
└── android/                  # Native Lightweight Kotlin Android App (~3.5 MB)
    ├── build.gradle          # Root Gradle build script
    ├── settings.gradle       # Android project settings
    ├── gradlew / gradlew.bat # Gradle wrapper scripts
    └── app/
        ├── build.gradle      # App dependencies (OkHttp, Gson, Material 3)
        └── src/main/
            ├── AndroidManifest.xml
            ├── res/          # Material 3 themes, layouts, vectors
            └── java/com/carebridge/ai/
                ├── CareBridgeApp.kt
                ├── data/     # API Client & Models
                ├── util/     # Real-time risk evaluator, preferences
                └── ui/       # MainActivity, CheckInActivity, UsersActivity
```

---

## ⚡ Quick Start

### 1. Start the Backend API Server

```powershell
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\backend"
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
- Interactive Swagger API documentation: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Browser & PWA Client: [http://127.0.0.1:8000/frontend](http://127.0.0.1:8000/frontend)

---

### 2. Run the Android App

#### In Android Studio (Native App):
1. Open Android Studio -> **Open an Existing Project** -> Select `android/`.
2. Gradle syncs automatically.
3. Select an emulator or connected phone, then click **Run (▶)**.
4. Set backend URL in settings (default `http://10.0.2.2:8000` for Emulator, or your Wi-Fi IP for physical phone).

#### Direct Mobile Browser (PWA - No Android Studio Required):
1. Ensure your phone is connected to the same Wi-Fi.
2. Open Chrome on Android and visit: `http://<YOUR_LAN_IP>:8000/frontend`
3. Tap **"Add to Home Screen"** to install CareBridge AI instantly as a native-feeling app!

---

## 📱 Android App Highlights

- **🎙️ AI Voice Agent:** Built-in Android `SpeechRecognizer` and `TextToSpeech` for conversational post-discharge symptom capture.
- **🟢🟡🔴 Readmission Risk Triage:** Dynamic clinical risk assessment (Low, Moderate, High) with immediate care recommendations.
- **👥 Patients & Staff Directory:** Browse registered users, role-based filtering, and new account registration.
- **🚨 Emergency Hotline:** 1-tap SOS assistance.
- **🪶 Ultra-Lightweight Footprint:** Clean Kotlin architecture under 3.5 MB compiled binary.
