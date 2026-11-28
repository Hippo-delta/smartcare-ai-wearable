# SmartCare anomaly model — model card

- **Purpose:** Educational demonstration of unusual-pattern flagging from synthetic wearable-like time series.
- **Model:** To be implemented by Antigravity using an unsupervised IsolationForest.
- **Training data:** Synthetic examples only (`data/mock/vitals_history.csv`).
- **Intended use:** UI/prototype demonstration and software integration testing only.
- **Not intended for:** Diagnosis, screening, triage, heart-attack prediction, treatment decisions, or emergency decisions.
- **Validation:** No clinical validation. Synthetic data is not representative of real patient physiology.
- **Known limitations:** Small synthetic sample; no population generalization; sensor fit, skin tone, movement, perfusion, device quality and calibration can affect optical readings; sleep states are simulated.
- **Output wording:** "unusual pattern" / "needs review" only. Never label an ML flag as a disease.
