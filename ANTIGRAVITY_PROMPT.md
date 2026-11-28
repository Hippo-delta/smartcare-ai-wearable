# Antigravity build prompt — SmartCare AI

You are a senior full-stack engineer and applied ML engineer. Work inside this existing repository. Build a complete, runnable local prototype named **SmartCare AI**. Do not replace the project architecture or discard the existing mock data and ESP32 firmware.

## Product goal
Create a simple wearable-health monitoring demo with this pipeline:
**ESP32 (MAX30102 + MPU6050) → USB serial JSON → Python processing / experimental ML → FastAPI → responsive web dashboard.**

The user is a beginner, so keep the code readable, commented, and straightforward. Do not over-engineer, add paid services, require API keys, or use a cloud database. It must run locally on Windows.

## Required tech stack
- Backend: Python 3.11+, FastAPI, Uvicorn, pandas, NumPy, SciPy, scikit-learn, joblib, pyserial.
- Frontend: React + Vite + TypeScript, Tailwind CSS, Recharts, Lucide icons.
- Use local JSON/CSV mock files as the default data source. Hardware/serial mode must be optional and disabled by default.
- No authentication is required for this classroom/demo prototype. Make it clear it is a demo and do not expose real health records.

## Important reference aesthetic
Use https://yonobi.com/ as a **visual mood reference only**. The desired feel is calm, airy, warm, minimal, tactile, editorial, and natural. Do not copy Yonobi's logo, text, images, or exact layout. Translate that mood into a health dashboard:
- warm ivory / oat background (for example #F6F3EC), dark warm charcoal text, muted terracotta/clay accent (for example #B9785E), soft sage (for example #87947F), pale sand cards and subtle borders;
- generous whitespace, restrained shadows, soft rounded corners, hairline dividers;
- editorial serif for large page headings paired with a clean sans-serif for labels/data;
- simple thin-line icons, clear hierarchy, no neon gradients, no dark cyberpunk styling, no excessive charts or clutter.
Keep the dashboard highly legible and accessible. Use color sparingly; warning states must also have text/icon labels.

## Dashboard pages and interactions
Build a polished but simple dashboard with:
1. **Overview** as the default route: left sidebar, top header, patient selector, connection badge, "Demo data" label when mock data is active.
2. Four main metric cards: heart rate (BPM), SpO₂ (%), movement/activity, and sleep duration. Each card must show whether the value is simulated, estimated, live, or unavailable.
3. A readable 24-hour / 7-day heart-rate trend chart with a patient/date selector.
4. A small sleep panel with duration, sleep efficiency (clearly described as an estimate), awakenings, and bedtime consistency.
5. A concise "Recent events" timeline: historical medical-history entries must be visually distinct from wearable observations and ML anomaly flags.
6. An "Anomaly insights" panel that reports unusual patterns and explains which features contributed. Use non-diagnostic language such as "unusual pattern" or "needs review".
7. A patient profile/history view for the two provided fictional patients.
8. A visible data-mode selector / status: Mock demo vs Hardware serial. In hardware mode show port and connection state. Do not pretend hardware is connected when it is not.
9. Useful empty/error/loading states. The dashboard must still work beautifully when no ESP32 is connected.

## Synthetic patient data — use the supplied files
Read and use:
- `data/mock/patients.json`
- `data/mock/history_events.json`
- `data/mock/vitals_history.csv`
- `data/mock/sleep_history.csv`

There are exactly two fictional sample patients. Add an unmistakable "SYNTHETIC DEMO DATA — NOT REAL PATIENTS" notice on the UI and README. Do not invent extra clinical events beyond the supplied history unless explicitly labelled generated demo data.

**Medical safety requirements:**
- A past myocardial infarction / heart attack may appear only as a fictional historical item explicitly labelled "synthetic clinician-entered history". Never imply the wristband, MAX30102, classifier, or ML model detected or diagnosed a heart attack.
- A low heart-rate episode is a sensor observation / alert candidate, not automatically a diagnosis of bradycardia. Use labels like "low-HR observation".
- Do not produce medical advice, risk scores for heart attack, emergency predictions, or claims of clinical accuracy.
- SpO₂ and heart-rate values from synthetic data must carry a `synthetic` source label. Live readings must show `live/experimental` and quality/availability state.
- Include a footer note: "Educational prototype only. Not a medical device; not for diagnosis or treatment."

## ML requirements (real code, not decorative labels)
Create a small, inspectable ML module in `backend/ml/`:
- An unsupervised `IsolationForest` anomaly detector trained on the supplied synthetic baseline features (or a clearly separated training dataset derived from those synthetic rows).
- Features should include heart rate, SpO₂, motion magnitude, and rolling deviations where available. Do not use patient ID or timestamps as model features.
- Add a separate sleep-pattern analysis module using sleep duration, bedtime variation, wake count/fragmentation, and sleep efficiency. State plainly if this is statistical rule-based analysis rather than trained ML.
- Persist the fitted model locally with joblib only if needed; if absent, train on startup from synthetic data.
- Return explainable feature context for each flagged window (e.g. unusually low HR relative to this patient's recent baseline, unusually low SpO₂, or unusual movement). Do not claim model explanations that were not computed.
- Add unit tests for data loading, feature creation, anomaly output schema, and mock-mode API responses.
- Add a `model_card.md` explaining synthetic training data, limitations, no clinical validation, and how to replace demo data safely.

## Backend/API requirements
Create clean modules, for example:
- `backend/main.py` — FastAPI app and CORS for local Vite dev server.
- `backend/data_service.py` — loads mock JSON/CSV and normalizes records.
- `backend/serial_reader.py` — optional pyserial JSON-lines reader; configurable with `.env`/environment variables; handle missing port, disconnects, malformed lines, and sensor-not-found statuses without crashing.
- `backend/ml/anomaly_detector.py` and `backend/ml/sleep_analysis.py`.
- `backend/schemas.py` for response models.

Endpoints should include:
- `GET /api/health`
- `GET /api/mode`
- `GET /api/patients`
- `GET /api/patients/{patient_id}/summary`
- `GET /api/patients/{patient_id}/history`
- `GET /api/patients/{patient_id}/sleep`
- `GET /api/patients/{patient_id}/anomalies`
- `GET /api/device/status`
- `POST /api/device/mode` to switch mock/hardware mode safely (validate inputs; never open a port on import).
- `GET /api/device/stream` using WebSocket or simple polling/SSE for live samples; choose the simplest reliable implementation.

Default mode is mock. Mock endpoints must return useful demo data immediately even when serial hardware is disconnected. Do not block startup waiting for a COM port.

## Serial data contract
The ESP32 firmware in `firmware/esp32/` emits one JSON object per line at 115200 baud. It sends raw MAX30102 red/IR samples and MPU6050 accelerometer/gyroscope measurements plus sensor availability flags. Read the actual firmware before implementing the parser; match its field names exactly. Treat a sensor flag false or a null field as unavailable, not as zero. If the MAX30102 is not detected, show "Sensor not detected"; do not fabricate a live HR/SpO₂ number.

## Developer experience
- Create `frontend/` using Vite React TypeScript.
- Include scripts and one clear root README section with exact Windows PowerShell commands.
- Add `start_backend.bat` and `start_frontend.bat` if helpful.
- Ensure API URLs are configurable through Vite environment variables, with localhost defaults.
- Run the tests, lint/type-check where configured, and run a production frontend build. Fix errors rather than merely reporting them.
- Do not delete or rewrite supplied data/firmware without reason. Before changing existing files, inspect them.
- At the end, list exactly which files were created, exact commands to start the app, and what is still simulated vs actually connected.

## First action
Inspect the existing repository tree and supplied mock data/firmware. Then implement in small coherent stages: backend mock API → ML/sleep analysis → dashboard → optional serial mode → tests/build. Do not stop after generating a static screenshot; deliver the working application code.
