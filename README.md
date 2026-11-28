# SmartCare AI — Wearable Monitoring Prototype

> **Notice:** SYNTHETIC DEMO DATA — NOT REAL PATIENTS.
> **Educational prototype only. Not a medical device; not for clinical diagnosis or treatment.**

SmartCare AI is an end-to-end wearable health telemetry demonstration connecting an ESP32 microcontroller with biometric sensors to an applied machine-learning anomaly detection backend and a calm, tactile web dashboard.

---

## 1. System Architecture & Pipeline

```
[ ESP32 Dev Module ]
  ├─ MAX30102 (Red/IR Photodiode Pulse Oximeter)
  └─ MPU6050  (3-Axis Accelerometer & Gyroscope)
         │
         │ USB Serial (115200 baud JSON lines)
         ▼
[ Python 3.11+ Backend / FastAPI ]
  ├─ Serial Reader (Non-blocking, graceful fallback)
  ├─ Synthetic Mock Data Service (CSV/JSON records)
  ├─ ML Anomaly Detector (sklearn IsolationForest + Explainability)
  └─ Sleep Analysis Engine (Continuity & schedule metrics)
         │
         │ REST API + Server-Sent Events (SSE)
         ▼
[ React + TypeScript + Vite Dashboard ]
  ├─ Visual Mood: Inspired by Yonobi (warm oat, clay, soft sage, editorial serif)
  ├─ Dual-patient dossier (Patient A & Patient B)
  ├─ 24-Hour & 7-Day interactive vitals charts (Recharts)
  └─ Medical history timeline separating clinical records from sensor observations
```

---

## 2. Directory Structure

```
D:\Webistes\SmartCare-AI
├── backend/
│   ├── ml/
│   │   ├── __init__.py
│   │   ├── anomaly_detector.py      # IsolationForest unsupervised outlier detector
│   │   ├── sleep_analysis.py        # Statistical sleep continuity & schedule metrics
│   │   └── saved_models/            # Local persisted joblib models
│   ├── __init__.py
│   ├── main.py                      # FastAPI routes, CORS, and live SSE streaming
│   ├── data_service.py              # Mock dataset loaders and summaries
│   ├── serial_reader.py             # Optional USB serial JSON worker
│   └── schemas.py                   # Pydantic data schemas
├── data/
│   └── mock/
│       ├── history_events.json      # Clinician history & wearable observations
│       ├── patients.json            # 2 fictional synthetic patient profiles
│       ├── sleep_history.csv        # 7-day synthetic sleep logs
│       └── vitals_history.csv       # 672 synthetic time-series points
├── docs/
│   ├── model_card.md                # Comprehensive ML Model Card & limitations
│   └── model_card_template.md
├── firmware/
│   └── esp32/
│       └── SmartCare_ESP32_Serial.ino # ESP32 Arduino C++ firmware
├── frontend/
│   ├── src/
│   │   ├── components/              # MetricCards, Trends, Sleep, Anomalies, Timeline
│   │   ├── services/api.ts          # API client with VITE_API_URL support
│   │   ├── types/index.ts           # Shared TypeScript interfaces
│   │   ├── App.tsx                  # Main dashboard application
│   │   └── index.css                # Tailwind CSS + Yonobi warm oat theme
│   ├── package.json
│   └── vite.config.ts
├── tests/
│   └── test_backend.py              # 13 pytest unit tests
├── requirements.txt                 # Python dependencies
├── start_backend.bat                # 1-click Windows backend starter
├── start_frontend.bat               # 1-click Windows frontend starter
└── README.md
```

---

## 3. Quick Start (Windows PowerShell)

All commands must be executed inside: `D:\Webistes\SmartCare-AI`

### Step A: Set up Python Virtual Environment
```powershell
cd D:\Webistes\SmartCare-AI
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt pytest httpx
```

### Step B: Run Backend Unit Tests
```powershell
.\.venv\Scripts\pytest -v tests/test_backend.py
```

### Step C: Start the FastAPI Backend
```powershell
# Either run the batch script:
.\start_backend.bat

# Or run directly via PowerShell:
.\.venv\Scripts\python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend API will be running at:* `http://localhost:8000`
*Interactive Swagger docs:* `http://localhost:8000/docs`

### Step D: Start the Web Dashboard
Open a new PowerShell terminal:
```powershell
cd D:\Webistes\SmartCare-AI\frontend
npm install
npm run dev
```
*Or simply double-click:* `start_frontend.bat`
*Dashboard will open at:* `http://localhost:5173`

---

## 4. Telemetry Modes: Mock vs Hardware Serial

| Mode | Behavior | Sensor Status |
| :--- | :--- | :--- |
| **Mock Demo** *(Default)* | Reads synthetic CSV/JSON data. Runs immediately with zero hardware connected. | Values are explicitly badged as `Synthetic baseline` or `Synthetic estimate`. |
| **Hardware Serial** *(Optional)* | Connects to ESP32 over USB (e.g. `COM5` at 115200 baud). Reads raw red/IR counts and accelerometer vectors. | If MAX30102 is disconnected or has low optical return, reports `Sensor not detected` instead of fabricating fake data. |

> **Hardware note:** If flashing or monitoring the ESP32 in Arduino IDE, ensure the Arduino Serial Monitor window is closed before enabling Hardware mode in SmartCare AI; Windows allows only one application to hold an open serial handle on a COM port.

---

## 5. Medical Safety & Diagnostic Disclaimers

1. **Synthetic Demo Profiles:** Both patients (Patient A `SC-P001` and Patient B `SC-P002`) are purely fictional.
2. **Prior Heart Attack Record:** In Patient A's medical history, a prior myocardial infarction appears strictly as a **synthetic clinician-entered historical record**. It was **never** detected, predicted, or diagnosed by the wristband or ML model.
3. **No Clinical Diagnosis:** A low heart-rate observation (e.g. 43 BPM) is an alert candidate / sensor observation, not a clinical diagnosis of bradycardia.
4. **Machine Learning Scope:** The `IsolationForest` anomaly detector computes statistical outlier distance from baseline multi-variable clusters. Output labels are restricted to non-diagnostic terminology: `"unusual pattern"` or `"needs review"`.

---

## 6. Build and Verification Summary

- **Backend tests:** 13 unit tests passed (`pytest -v tests/test_backend.py`) covering data services, medical history safety invariants, ML anomaly feature extraction, sleep analysis, and FastAPI REST endpoints.
- **Frontend production build:** `npm run build` completed cleanly producing optimized production assets in `frontend/dist/`.
