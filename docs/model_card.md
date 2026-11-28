# Model Card: SmartCare Anomaly Model

## 1. Model Details
- **Model Name:** SmartCare IsolationForest Anomaly Detector
- **Architecture:** `sklearn.ensemble.IsolationForest` (unsupervised decision trees ensemble)
- **Model Version:** 0.1.0 (Educational Prototype)
- **Primary Maintainer:** SmartCare AI Development Team
- **Intended Deployment:** Local Python / FastAPI backend runtime

## 2. Intended Use
- **Primary Use Case:** Educational demonstration of multivariate outlier detection in wearable health telemetry (heart rate, SpO₂, accelerometer motion magnitude, and short-term rolling deviations).
- **Secondary Use Case:** Integration testing for edge-to-cloud telemetry pipelines and visual anomaly explanation UI.
- **Explicit Out-of-Scope Uses:**
  - **No Clinical Diagnostics:** Not designed, verified, or certified to diagnose bradycardia, tachycardia, arrhythmias, myocardial infarction, or any other cardiac or medical condition.
  - **No Triage or Emergency Alerting:** Must never be relied upon for life-critical alerts or treatment guidance.
  - **No Heart Attack Detection:** Wearable photoplethysmography (PPG) and motion sensors cannot diagnose myocardial infarction; fictional historical events are strictly patient-reported clinical background.

## 3. Training & Baseline Data
- **Dataset:** Synthetic mock dataset located in `data/mock/vitals_history.csv`.
- **Sample Count:** 672 half-hour synthetic observations spanning 7 days for two fictional patients (SC-P001 and SC-P002).
- **Features Used:**
  - `heart_rate_bpm` (Heart rate in beats per minute)
  - `spo2_percent` (Blood oxygen saturation percentage)
  - `motion_magnitude_g` (3-axis acceleration vector magnitude)
  - `hr_rolling_std` (Rolling standard deviation over 5 samples)
  - `spo2_rolling_std` (Rolling standard deviation of SpO₂)
  - `hr_diff_from_median` (Absolute deviation from dataset median)
- **Excluded Features:** Patient identifier (`patient_id`) and timestamps are explicitly excluded from model inputs to prevent demographic bias or temporal overfitting.

## 4. Evaluation & Interpretability
- **Detection Mechanism:** Decision function thresholding identifying points lying in low-density feature space regions.
- **Explainability:** Each flagged sample is evaluated against the synthetic baseline distribution (5th and 95th percentiles, median, and z-score). Contributing factors are surfaced directly to clinicians/operators with plain-language, non-diagnostic terminology such as:
  - *"Heart rate noticeably below patient baseline (43.0 BPM vs typical 54.0–76.0 BPM)"*
  - *"Reduced SpO₂ reading compared to baseline range"*
  - *"Elevated motion surge detected during quiet period"*
- **Terminology Standard:** All outputs are strictly labelled as `"unusual pattern"` or `"needs review"`.

## 5. Limitations & Ethical Considerations
- **Synthetic Data Bias:** The model is trained purely on synthetic simulated data. Real physiological signals contain complex motion artifacts, arrhythmia morphologies, variable skin pigmentation reflectance attenuation, and perfusion variations that this model does not capture.
- **Hardware Limitations:** In hardware mode with the ESP32 and MAX30102, raw red/IR optical readings require clinical-grade calibration and proper optical shielding. If the optical return is low or absent, the pipeline reports `"Sensor not detected"` rather than fabricating estimates.
- **Replacement of Demo Data:** To replace demo data safely, provide a CSV with matching column schema (`timestamp`, `patient_id`, `heart_rate_bpm`, `spo2_percent`, `motion_magnitude_g`) under `data/mock/` or point to a validated dataset. Retraining occurs automatically upon startup if the persisted `.joblib` model artifact is removed.

---
*Notice: Educational prototype only. Not a medical device; not for diagnosis or treatment.*
