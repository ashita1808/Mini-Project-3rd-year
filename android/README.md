# CareBridge AI — Lightweight Android App

> **CareBridge AI**: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent  
> **Platform:** Android 7.0+ (API 24 to 34)  
> **Language & Framework:** Kotlin, AndroidX, Material Design 3, OkHttp, Gson, Android SpeechRecognizer & TextToSpeech  
> **Compiled APK Footprint:** ~3.5 MB (Ultra-lightweight, zero bloatware)

---

## 📱 Features

1. **AI Voice Agent & Post-Discharge Monitoring (`CheckInActivity`):**
   - **Voice-to-Text (`SpeechRecognizer`):** Speak symptoms via microphone button; keywords like "fever", "chest pain", "swelling" are automatically recognized.
   - **Text-to-Speech (`TextToSpeech`):** Speaks aloud personalized clinical recommendations and check-in prompts.
   - **Interactive Pain & Adherence Sliders:** 0-10 numeric pain score, medication adherence toggle, and red-flag symptom checkboxes.
   - **Real-Time Readmission Risk Stratification:** Dynamic triage engine (🟢 Low, 🟡 Moderate, 🔴 High) with actionable recommendations.
   - **Backend Storage:** Submits check-ins directly to the CareBridge API (`POST /check-ins`).

2. **Care Directory & Registration (`UsersActivity`):**
   - Live search by patient name or email.
   - Filter tabs: `All`, `Patients`, `Hospital Staff`.
   - In-app modal to register new patients or clinical staff members (`POST /users`).

3. **Dashboard & Connectivity (`MainActivity`):**
   - Live backend health indicator (`/health` & `/db-health`).
   - Server IP switch dialog with 1-tap presets for Android Emulator (`10.0.2.2:8000`) and Wi-Fi LAN (`172.16.224.135:8000`).
   - Recent monitoring logs feed.
   - Emergency Hospital Hotline quick-dial action.

---

## 🚀 How to Run the Android App

### Option A: Using Android Studio (Recommended)

1. **Launch Android Studio**.
2. Click **File > Open...** and select the `android` folder:
   ```
   c:\Users\hp\OneDrive\Desktop\carebridge AI\android
   ```
3. Android Studio will automatically synchronize Gradle and download the required Android SDK components (if not already installed).
4. Start your FastAPI backend first:
   ```powershell
   cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\backend"
   .\venv\Scripts\Activate.ps1
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
   *(Binding to `0.0.0.0` allows phones and emulators on your network to reach the API).*
5. Select an **Android Emulator** or plug in a **Physical Android phone** with USB Debugging enabled.
6. Click the green **Run (▶)** button in Android Studio.

---

### Option B: Building APK from Command Line

Once Android Studio or the Android SDK command-line tools are installed:

```powershell
cd "c:\Users\hp\OneDrive\Desktop\carebridge AI\android"
.\gradlew.bat assembleDebug
```

The output APK will be generated at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```
Install it onto your connected phone with:
```powershell
adb install app/build/outputs/apk/debug/app-debug.apk
```

---

## 🌐 Connecting to the Backend Server

| Environment | Backend Address in App Settings | Note |
|---|---|---|
| **Android Studio Emulator** | `http://10.0.2.2:8000` | `10.0.2.2` routes directly to your computer's `127.0.0.1` |
| **Physical Phone (Same Wi-Fi)** | `http://172.16.224.135:8000` | Replace with your computer's local Wi-Fi IPv4 address |
| **Production / Cloud URL** | `https://your-domain.com` | Standard secure URL |

To change the server address inside the app at any time:
- Tap the **Settings (⚙️)** gear icon on the top right of the dashboard.
- Pick a preset or enter your custom IP, then tap **Save**.

---

## ⚡ Instant Alternative: Progressive Web App (PWA)

If you want to test on an Android device **without compiling**:
1. Run the backend server (`uvicorn main:app --host 0.0.0.0 --port 8000`).
2. Open **Google Chrome** on your Android phone.
3. Visit: `http://172.16.224.135:8000/frontend`
4. Tap the three dots menu (⋮) in Chrome and tap **"Add to Home screen"** or **"Install App"**.
5. CareBridge AI installs as a standalone, full-screen mobile app with offline caching and microphone voice recognition!

---

## 📁 Android Project Structure

```
android/
├── build.gradle                              # Top-level Gradle config
├── settings.gradle                           # Module inclusion & repositories
├── gradle.properties                         # JVM & AndroidX settings
├── gradlew & gradlew.bat                     # Gradle wrapper scripts
├── gradle/wrapper/gradle-wrapper.properties  # Gradle 8.4 binary definition
└── app/
    ├── build.gradle                          # App dependencies & SDK versions (min 24, target 34)
    ├── proguard-rules.pro                    # ProGuard optimization rules
    └── src/main/
        ├── AndroidManifest.xml               # Permissions (INTERNET, RECORD_AUDIO) & Activities
        ├── res/                              # Layouts, icons, color styles, and themes
        └── java/com/carebridge/ai/
            ├── CareBridgeApp.kt              # Application initialization
            ├── data/
            │   ├── model/                    # User, CheckIn, and HealthStatus models
            │   └── api/                      # OkHttp + Gson API client
            ├── util/                         # Risk evaluator, preferences
            └── ui/                           # Activities & RecyclerView adapters
```
