# SmartCare AI — Complete Technical Audit, Architecture & Implementation Guide

---

## 1. Overall System Architecture

SmartCare AI is a wearable health telemetry and intelligent analytics prototype. It bridges physical Internet-of-Things (IoT) biometric sensors, local machine learning models, an asynchronous Python API service, and a responsive web dashboard.

### 1.1 The Complete Pipeline

The pipeline is organized into five distinct operational stages:

1. **Sensing Layer (Edge Hardware):**
   - **ESP32 Dev Module:** Microcontroller board (Tensilica dual-core 32-bit Xtensa CPU with Wi-Fi and Bluetooth). In this project, it is used for real-time sensor sampling and USB serial communication.
   - **MAX30102:** Integrated pulse oximetry and heart-rate sensor module. It shines red (660 nm) and infrared (880 nm) LEDs through skin capillaries and measures light absorption with a photodetector.
   - **MPU6050:** 6-axis MotionTracking device combining a 3-axis MEMS accelerometer and 3-axis gyroscope. It captures user movement intensity and posture.
   - **I2C Bus:** Both sensors share the ESP32 hardware I2C bus on **GPIO 21 (SDA)** and **GPIO 22 (SCL)**.

2. **Transport Layer (USB Serial):**
   The ESP32 encodes readings into formatted, newline-terminated JSON strings and transmits them across the USB-to-UART bridge at **115,200 baud**.

3. **Backend Service Layer (FastAPI & Python 3.11+):**
   - **Serial Ingestion:** A background worker thread reads incoming serial packets, safely decodes JSON lines, checks sensor presence flags, and updates a thread-safe telemetry buffer.
   - **Data Service:** Loads structured baseline records and time-series history from local JSON/CSV files.
   - **FastAPI Framework:** Exposes asynchronous REST endpoints and a Server-Sent Events (SSE) telemetry stream.

4. **Analytics Layer (Machine Learning & Statistics):**
   - **Anomaly Detector:** An unsupervised `IsolationForest` model trained on multi-sensor baseline features (`heart_rate_bpm`, `spo2_percent`, `motion_magnitude_g`, rolling deviations). Flags statistical outliers and explains contributing features.
   - **Sleep Continuity Engine:** A rule-based statistical module that analyzes duration, sleep efficiency, nocturnal awakenings, and bedtime regularity.

5. **Presentation Layer (React, Vite & TypeScript):**
   A client dashboard rendered using Tailwind CSS and Recharts. Connects to the backend via standard HTTP queries and persistent SSE streams.

### 1.2 Data Flow Diagram

```
+-------------------------------------------------------------------------+
|                              EDGE HARDWARE                              |
|                                                                         |
|   +-----------------------+              +--------------------------+   |
|   | MAX30102 (Red/IR LED) |              | MPU6050 (Accel & Gyro)   |   |
|   +-----------+-----------+              +------------+-------------+   |
|               |                                       |                 |
|               +-------------> I2C Bus <---------------+                 |
|                        (SDA: GPIO21, SCL: GPIO22)                       |
|                                     |                                   |
|                                     v                                   |
|                          +---------------------+                        |
|                          |   ESP32 Dev Board   |                        |
|                          +----------+----------+                        |
+-------------------------------------|-----------------------------------+
                                      | USB Serial (115200 Baud JSON)
                                      v
+-------------------------------------------------------------------------+
|                        LOCAL PYTHON BACKEND SERVER                      |
|                                                                         |
|             +-----------------------------------------------+           |
|             |  backend/serial_reader.py (Background Thread) |           |
|             +-----------------------+-----------------------+           |
|                                     |                                   |
|            +------------------------+-----------------------+           |
|            |                                                |           |
|            v                                                v           |
|  +--------------------+                           +------------------+  |
|  | data_service.py    |                           | backend/ml/      |  |
|  | (Mock / History)   |                           | IsolationForest  |  |
|  +---------+----------+                           +--------+---------+  |
|            |                                               |            |
|            +-----------------------+-----------------------+            |
|                                    |                                    |
|                                    v                                    |
|                      +--------------------------+                       |
|                      |   FastAPI Application    |                       |
|                      |     (backend/main.py)    |                       |
|                      +-------------+------------+                       |
+------------------------------------|------------------------------------+
                                     | HTTP REST & Server-Sent Events (SSE)
                                     v
+-------------------------------------------------------------------------+
|                         WEB DASHBOARD (BROWSER)                         |
|                                                                         |
|      +-----------------------------------------------------------+      |
|      | Header: Patient Selector & Connection Status              |      |
|      | Sidebar: Navigation (Overview, Trends, Sleep, Anomalies)  |      |
|      | Metric Cards: Live/Baseline HR, SpO2, Activity, Sleep     |      |
|      | Interactive Charts: 24-Hour & 7-Day Trend Curves          |      |
|      | Event Timeline: Historical Records vs Sensor Observations |      |
|      +-----------------------------------------------------------+      |
+-------------------------------------------------------------------------+
```

---

## 2. Dashboard Sections & User Interface

The web interface is split into six main sections. Below is an explanation of what the user sees, where the data originates, the API endpoints used, and what each section communicates.

### 2.1 Patient Overview (Default Screen)
- **What the user sees:**
  - Four primary metric cards: Heart Rate (BPM), Blood Oxygen (SpO₂), Movement / Activity (g), and Sleep Duration (hours).
  - An interactive heart-rate trend chart covering recent history.
  - Side-by-side summary panels for Sleep Continuity and Anomaly Insights.
  - A chronological Recent Events timeline.
- **Where the information comes from:**
  - Metric values are computed by comparing the latest recorded sample against the selected patient's baseline profile.
- **Supplying Endpoint:** `GET /api/patients/{patient_id}/summary`
- **Processing:** The backend extracts the latest vitals row, retrieves the patient's personalized baseline (`resting_hr_bpm`, `usual_spo2_percent`, `usual_sleep_hours`), assigns provenance tags, and calculates live accelerometer magnitude when available.
- **Communication Goal:** Provides an immediate high-level overview of patient status and highlights any parameters requiring attention.

### 2.2 Vitals Monitoring (Trends & Analytics)
- **What the user sees:**
  - A high-resolution time-series chart with a range selector toggle (**Last 24 Hours** vs. **7-Day History**).
  - A smooth gradient area line representing heart rate over time.
  - A horizontal dashed reference line showing the patient's baseline resting heart rate.
  - Prominent amber marker dots highlighting points where statistical outliers were flagged.
- **Where the information comes from:** `data/mock/vitals_history.csv` (or the live buffered history in hardware mode).
- **Supplying Endpoint:** `GET /api/patients/{patient_id}/history?limit={n}`
- **Processing:** The frontend parses timestamps into local date/time strings, merges ML anomaly timestamps to place visual flags on the chart, and renders tooltips with exact BPM, SpO₂, and activity states.
- **Communication Goal:** Enables visual review of circadian rhythms, daytime active pulses, nocturnal dips, and any unusual spikes or dips relative to the patient's individual baseline.

### 2.3 Sleep Analysis
- **What the user sees:**
  - Four summary metric cards: Average Sleep Duration, Sleep Efficiency Percentage, Bedtime Schedule Consistency score, and Sleep Fragmentation notes.
  - A complete 7-day nightly log table displaying Date, Total Sleep Duration, Bedtime, Number of Awakenings, Efficiency Estimate, and Status label.
- **Where the information comes from:** `data/mock/sleep_history.csv`.
- **Supplying Endpoint:** `GET /api/patients/{patient_id}/sleep`
- **Processing:** `backend/ml/sleep_analysis.py` aggregates duration, computes average efficiency, calculates the standard deviation of bedtime in minutes to measure schedule consistency, and evaluates nighttime awakenings.
- **Communication Goal:** Presents sleep quality and stability over time. Identifies sleep disruption without making clinical diagnoses.

### 2.4 Anomaly Detection
- **What the user sees:**
  - An overview header showing the count of flagged outlier patterns.
  - Individual anomaly cards with severity ratings (low, medium, high), observation timestamps, and a list of specific contributing factors.
  - A breakdown of observed telemetry at the moment of deviation (observed HR, SpO₂, motion magnitude, and normalized anomaly score).
- **Where the information comes from:** Unsupervised `IsolationForest` calculations over the vitals dataset.
- **Supplying Endpoint:** `GET /api/patients/{patient_id}/anomalies`
- **Processing:** The backend runs feature vectors through the fitted model's decision function. Points falling into low-density feature space are flagged. An explainability routine compares the sample with the patient's baseline distribution percentiles to describe *why* the point is unusual.
- **Communication Goal:** Surfaces unusual multi-variable patterns (e.g. low heart rate during sleep or daytime spikes without motion) in non-diagnostic language for clinical review.

### 2.5 Patient Profile
- **What the user sees:**
  - Patient demographic information: Full Name, Age, Identification Code (`SC-P001`, `SC-P002`), Profile Label, and Assigned Device ID.
  - Established baseline parameters (Resting HR, Typical SpO₂, Typical Sleep).
  - Clinician-entered medical history records.
- **Where the information comes from:** `data/mock/patients.json`.
- **Supplying Endpoints:** `GET /api/patients` and `GET /api/patients/{patient_id}/summary`
- **Processing:** The backend deserializes patient records into Pydantic models.
- **Communication Goal:** Grounds the sensor data in the patient's clinical context (e.g., displaying that Patient A has a historical record of a prior heart attack entered by a clinician, which helps explain lower baseline target ranges).

### 2.6 Device & Hardware Status
- **What the user sees:**
  - Active data source indicator (**Preview Mode** vs. **Hardware Serial**).
  - Hardware port connection diagnostics: COM port name, baud rate, physical link state.
  - Individual sensor availability badges for **MAX30102** and **MPU6050**.
  - ESP32 hardware wiring guide showing exact GPIO pin connections.
  - Modal dialog to switch between Preview Mode and live USB Serial streaming.
- **Where the information comes from:** `backend/serial_reader.py`.
- **Supplying Endpoints:**
  - `GET /api/device/status` (current connection state)
  - `POST /api/device/mode` (switch between preview and hardware mode)
  - `GET /api/device/stream` (real-time SSE telemetry stream)
- **Communication Goal:** Provides transparent feedback on whether real sensors are connected or simulated baseline data is being displayed.

---

## 3. Backend Implementation & Modules

The backend is built in Python 3.11+ using the **FastAPI** asynchronous web framework.

### 3.1 Module Breakdown

#### `backend/main.py`
The application entry point.
- **FastAPI Initialization:** Creates the core application object and registers the `lifespan` handler. On startup, the lifespan function checks whether the Isolation Forest model exists locally; if not, it automatically trains it on baseline data.
- **CORS Middleware:** Configures `CORSMiddleware` to allow local frontend origins (`http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`). This allows browser requests from Vite without wildcard security issues.
- **Route Handlers:** Exposes REST endpoints (`/api/health`, `/api/patients`, `/api/patients/{id}/summary`, `/api/patients/{id}/history`, `/api/patients/{id}/sleep`, `/api/patients/{id}/anomalies`, `/api/patients/{id}/timeline`, `/api/device/status`, `/api/device/mode`).
- **Server-Sent Events (SSE):** The `/api/device/stream` endpoint uses an asynchronous generator to push JSON updates to the browser once per second.

#### `backend/data_service.py`
The data access layer.
- **Dataset Loading:** Uses `pandas` and Python's built-in `json` module to load the mock patient files (`patients.json`, `history_events.json`, `vitals_history.csv`, `sleep_history.csv`).
- **Data Normalization:** Converts timestamps to standard ISO strings, structures records into typed dictionaries, and provides filtering methods by `patient_id`.
- **Summary Generation:** Contains the business logic that compares the latest telemetry against baseline targets and returns formatted `PatientSummary` objects.

#### `backend/schemas.py`
Defines the data contract using **Pydantic v2**.
- Ensures that every input and output is strictly typed and validated before reaching route handlers or the frontend.
- Key models include:
  - `PatientProfile` & `BaselineMetrics`
  - `MetricValue` (with explicit provenance tracking: `synthetic`, `live_experimental`, `estimated`, `unavailable`)
  - `PatientSummary`
  - `VitalPoint` & `VitalsHistoryResponse`
  - `SleepRecord` & `SleepAnalysisMetric`
  - `AnomalyFlag` & `AnomalyResponse`
  - `TimelineEvent`
  - `DeviceStatus` & `ModeChangeRequest`

#### `backend/serial_reader.py`
The hardware integration layer.
- **Safe Initialization:** Does not open serial ports on import, preventing startup failures when hardware is not plugged in.
- **Thread Management:** When hardware mode is enabled, it spawns a daemon thread running `_reader_loop()`.
- **Resilience:** Catches missing ports, disconnections, and corrupted serial lines without crashing the FastAPI application.
- **Data Parsing:** Parses JSON lines emitted by the ESP32, inspects sensor status flags (`max30102_ok`, `mpu6050_ok`), and updates the latest telemetry state inside a thread-safe mutex lock.

---

## 4. Machine Learning & Statistical Analytics

SmartCare AI uses two analytical modules: an unsupervised machine learning model for vitals anomalies and a rule-based statistical engine for sleep patterns.

### 4.1 Unsupervised Anomaly Detection (`backend/ml/anomaly_detector.py`)

#### Algorithm: Isolation Forest (`sklearn.ensemble.IsolationForest`)
- **How it works:**
  Most anomaly detection models attempt to define what is "normal" and flag points that fall outside. The Isolation Forest algorithm works differently: it isolates anomalies directly.

  The algorithm builds an ensemble of randomized decision trees. At each step, a feature is selected at random, and a random split value between that feature's minimum and maximum is chosen.

  - **Inliers (typical points):** Grouped closely together in high-density regions. Isolating a normal point requires many cuts (deep in the tree).
  - **Anomalies (outliers):** Located far from the cluster in low-density space. A random cut isolates an outlier in very few steps (shallow in the tree).

  Points with a noticeably shorter average path length across the trees are flagged as anomalies.

#### Features Used:
The model extracts six numerical features from each time window:
1. `heart_rate_bpm`: Current pulse rate.
2. `spo2_percent`: Blood oxygen saturation.
3. `motion_magnitude_g`: Total acceleration vector magnitude $\sqrt{a_x^2 + a_y^2 + a_z^2} / g$.
4. `hr_rolling_std`: 5-sample rolling standard deviation of heart rate (captures pulse volatility).
5. `spo2_rolling_std`: 5-sample rolling standard deviation of oxygen saturation.
6. `hr_diff_from_median`: Absolute difference between the current heart rate and the dataset median.

> **Important:** Demographic identifiers (`patient_id`) and timestamps (`timestamp`) are strictly excluded from the feature matrix to prevent temporal overfitting and demographic bias.

#### Scoring & Explainability:
- **Contamination:** Set to `0.035` (3.5% nominal outlier budget on baseline data).
- **Normalized Score:** The decision function output is normalized to a readable index between `0.0` (normal) and `1.0` (pronounced outlier).
- **Explainability:** When an anomaly is detected, `explain_instance()` compares each feature against baseline 5th and 95th percentiles:
  - If HR < 5th percentile: *"Heart rate noticeably below patient baseline (43.0 BPM vs typical 54.0–76.0 BPM)"*.
  - If SpO₂ < 95%: *"Lower SpO₂ reading compared to baseline range (93.5% vs typical 96.0%–98.0%)"*.
  - If motion > 1.2 g during rest: *"High motion surge detected"*.

### 4.2 Sleep Continuity Engine (`backend/ml/sleep_analysis.py`)

The sleep analysis module is **statistical and rule-based**, not a trained ML classifier. It computes:
- **Average Duration:** $\frac{1}{N}\sum \text{duration}$.
- **Average Efficiency:** Mean ratio of total sleep time to time spent in bed.
- **Bedtime Regularity:** Computes local bedtime converted to minutes past noon (to handle midnight transitions), then calculates the standard deviation $\sigma$.
  - $\sigma < 25 \text{ min}$: High consistency schedule.
  - $25 \le \sigma < 50 \text{ min}$: Moderate consistency.
  - $\sigma \ge 50 \text{ min}$: Variable bedtime schedule.
- **Fragmentation Note:** Evaluates whether awakenings per night exceed 3 or efficiency drops below 75%.

---

## 5. ESP32 Firmware & Hardware Integration

### 5.1 Physical Wiring & Pinout

| Sensor | Breakout Pin | ESP32 GPIO | Description |
| :--- | :--- | :--- | :--- |
| **MAX30102** | VIN | 3V3 | Power (3.3V DC regulated) |
| | GND | GND | Ground reference |
| | SDA | **GPIO 21** | I2C Serial Data |
| | SCL | **GPIO 22** | I2C Serial Clock |
| **MPU6050** | VCC | 3V3 | Power (3.3V DC) |
| | GND | GND | Ground reference |
| | SDA | **GPIO 21** | Shared I2C Data line |
| | SCL | **GPIO 22** | Shared I2C Clock line |

### 5.2 Sensor Reading Mechanics

The Arduino sketch (`firmware/esp32/SmartCare_ESP32_Serial.ino`) configures the hardware:
1. Initializes `Wire.begin(21, 22)` at **100 kHz I2C clock speed**.
2. Probes `mpu.begin()`: If detected, enables accelerometer range ($\pm 8\text{g}$) and gyro range ($\pm 500^\circ/\text{s}$). Sets `mpuReady = true`.
3. Probes `maxSensor.begin()`: If detected, configures LED pulse amplitude (Red: `0x1F`, IR: `0x1F`), sample averaging (4 samples), and sample rate (100 Hz). Sets `maxReady = true`.
4. The `loop()` continuously reads raw photodiode counts via `maxSensor.getRed()` and `maxSensor.getIR()`, and reads motion events via `mpu.getEvent(&accel, &gyro, &temp)`.

### 5.3 Serial Data Contract

The ESP32 transmits one JSON string per line over USB Serial at **115,200 baud**.

#### Status Message Format (periodic heartbeat):
```json
{
  "type": "status",
  "device_id": "SMARTCARE-ESP32-01",
  "uptime_ms": 28450,
  "max30102_ok": true,
  "mpu6050_ok": true
}
```

#### Sample Message Format (streamed sensor readings):
```json
{
  "type": "sample",
  "device_id": "SMARTCARE-ESP32-01",
  "sequence": 1420,
  "uptime_ms": 28480,
  "max30102_ok": true,
  "mpu6050_ok": true,
  "red": 148520,
  "ir": 162340,
  "accel_x_mps2": 0.1245,
  "accel_y_mps2": 0.0892,
  "accel_z_mps2": 9.7821,
  "gyro_x_rads": 0.0012,
  "gyro_y_rads": -0.0024,
  "gyro_z_rads": 0.0008
}
```

#### Sensor Availability Handling:
- If a sensor fails to initialize or is disconnected, its status flag is sent as `false` and its readings are sent as `null` (not zero).
- The Python reader verifies that the field names match between the Arduino sketch and `backend/serial_reader.py`:
  - `max30102_ok`, `mpu6050_ok`
  - `red`, `ir`
  - `accel_x_mps2`, `accel_y_mps2`, `accel_z_mps2`
  - `gyro_x_rads`, `gyro_y_rads`, `gyro_z_rads`

---

## 6. Current Project Status Audit

| Component | Status | Details & Current Verification |
| :--- | :--- | :--- |
| **Data Service & Mock Pipelines** | **Implemented & Tested** | Fully operational. Loads 2 patient profiles, 672 vitals points, sleep logs, and medical history. Covered by unit tests. |
| **ML Isolation Forest Anomaly Detector** | **Implemented & Tested** | Fully operational. Automatically trains on startup, persists via Joblib, scores multi-sensor features, and generates explainability context. |
| **Rule-Based Sleep Analysis** | **Implemented & Tested** | Fully operational. Calculates duration, efficiency, wake count, and schedule variance. |
| **FastAPI REST API & SSE Stream** | **Implemented & Tested** | Fully operational. All 9 endpoints return typed JSON models. Live Server-Sent Events stream telemetry once per second. |
| **Local CORS Security** | **Implemented & Tested** | Verified. Whitelists `http://localhost:5173` and `http://127.0.0.1:5173`. Preflight OPTIONS requests verified in test suite. |
| **React Web Dashboard** | **Implemented & Tested** | Fully operational. Clean presentation, responsive Recharts vitals charts, timeline, modal dialogs, and navigation. Production build passes cleanly. |
| **ESP32 Arduino Firmware** | **Implemented, Untested on Hardware** | Complete C++ source written (`SmartCare_ESP32_Serial.ino`). Matches backend JSON schema. Awaiting physical ESP32 flashing and bench verification. |
| **Python Serial Worker (`serial_reader.py`)** | **Implemented, Untested on Hardware** | Safe background thread implemented with error handling. Needs testing with an active physical COM port. |
| **Real-Time Optical PPG Pulse Algorithm** | **Partially Implemented** | Firmware streams raw red/IR counts. Basic optical detection logic is implemented. Clinical peak-to-peak HR/SpO2 extraction from raw optical streams requires physical calibration. |

### Current Test Summary
- **Backend Unit Tests:** 14 passed out of 14 tests (`pytest -v tests/test_backend.py`).
- **Frontend Production Build:** Succeeded (`tsc && vite build`) producing optimized bundles in `frontend/dist/`.

---

## 7. Step-by-Step Hardware Integration Roadmap

Follow this 5-stage roadmap to test and connect the physical ESP32 and sensors to the running website.

```
+-----------------------------------------------------------------------------+
| STAGE 1: Sensor Wiring & I2C Address Verification                           |
| Checkpoint: I2C scanner detects 0x57 (MAX30102) and 0x68 (MPU6050)         |
+-----------------------------------------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
| STAGE 2: Flash Firmware & Arduino Serial Monitor Check                      |
| Checkpoint: ESP32 outputs valid JSON strings at 115200 baud                 |
+-----------------------------------------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
| STAGE 3: Close Arduino Monitor & Verify Windows COM Port                    |
| Checkpoint: Device Manager confirms single open COM port (e.g. COM5)        |
+-----------------------------------------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
| STAGE 4: Backend Hardware Serial Mode Activation                            |
| Checkpoint: GET /api/device/status returns is_connected: true               |
+-----------------------------------------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
| STAGE 5: End-to-End Live Dashboard Telemetry                               |
| Checkpoint: Dashboard displays live optical return and 3-axis motion        |
+-----------------------------------------------------------------------------+
```

### Stage 1: Sensor Wiring & I2C Verification
1. Connect the ESP32 to the breadboard.
2. Wire both sensors to **3.3V**, **GND**, **GPIO 21 (SDA)**, and **GPIO 22 (SCL)**.
3. Open Arduino IDE, select board **ESP32 Dev Module**, and upload a basic I2C Scanner sketch.
4. **Verification Checkpoint:** The Serial Monitor reports:
   - Device found at address `0x57` (MAX30102)
   - Device found at address `0x68` (MPU6050)

### Stage 2: Flash Firmware & Verify Serial JSON Output
1. Open `firmware/esp32/SmartCare_ESP32_Serial.ino` in Arduino IDE.
2. Install the required libraries via Arduino Library Manager:
   - *SparkFun MAX3010x Pulse and Proximity Sensor Library*
   - *Adafruit MPU6050*
   - *Adafruit Unified Sensor*
3. Compile and upload to the ESP32.
4. Open Arduino Serial Monitor at **115,200 baud**.
5. **Verification Checkpoint:** Confirm the board emits valid JSON lines every ~50ms containing `"type":"sample"`, `"max30102_ok":true`, and non-null `red` and `ir` integers.

### Stage 3: Close Arduino Monitor & Prepare Port
1. **Critical Step:** Close the Arduino Serial Monitor window. Windows locks serial handles; only one process can access a COM port at a time.
2. Check Windows Device Manager under **Ports (COM & LPT)** to note your port number (e.g., `COM5`).

### Stage 4: Connect Python Backend to Hardware
1. Start the backend:
   ```powershell
   cd D:\Webistes\SmartCare-AI
   .\start_backend.bat
   ```
2. In the web dashboard, open the **Hardware & Serial** section or click the connection badge in the header.
3. Select **Hardware Serial**, enter your port (e.g. `COM5`), and click **Apply Mode**.
4. **Verification Checkpoint:** The status badge changes to `Connected`, and `GET /api/device/status` reports `"is_connected": true`.

### Stage 5: End-to-End Live Dashboard Verification
1. Place your index finger gently over the MAX30102 optical sensor window.
2. Gently tilt or shake the breadboard.
3. **Verification Checkpoint:**
   - The Metric Cards display live pulse/oxygen readings as the optical signal is received.
   - The Movement card reflects live 3-axis acceleration changes.
   - The status indicators confirm active hardware communication.
