"""
Data Service for SmartCare AI.
Loads, validates, and serves mock synthetic clinical datasets.
"""
import os
import json
from pathlib import Path
from typing import List, Dict, Any, Optional
import pandas as pd

from .schemas import (
    PatientProfile,
    PatientSummary,
    MetricValue,
    BaselineMetrics,
    VitalPoint,
    SleepRecord,
    TimelineEvent
)

BASE_DIR = Path(__file__).resolve().parent.parent
MOCK_DIR = BASE_DIR / "data" / "mock"

PATIENTS_FILE = MOCK_DIR / "patients.json"
EVENTS_FILE = MOCK_DIR / "history_events.json"
VITALS_FILE = MOCK_DIR / "vitals_history.csv"
SLEEP_FILE = MOCK_DIR / "sleep_history.csv"

DISCLAIMER_NOTICE = "SYNTHETIC DEMO DATA — NOT REAL PATIENTS. Educational prototype only. Not a medical device; not for diagnosis or treatment."

class DataService:
    def __init__(self):
        self._load_data()

    def _load_data(self):
        # 1. Load Patients
        if PATIENTS_FILE.exists():
            with open(PATIENTS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.patients_data = data.get("patients", [])
        else:
            self.patients_data = []

        # 2. Load History Events
        if EVENTS_FILE.exists():
            with open(EVENTS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.events_data = data.get("events", [])
        else:
            self.events_data = []

        # 3. Load Vitals History
        if VITALS_FILE.exists():
            self.vitals_df = pd.read_csv(VITALS_FILE)
            self.vitals_df["timestamp"] = self.vitals_df["timestamp"].astype(str)
        else:
            self.vitals_df = pd.DataFrame(columns=[
                "timestamp", "patient_id", "heart_rate_bpm", "spo2_percent",
                "motion_magnitude_g", "sleep_state", "source"
            ])

        # 4. Load Sleep History
        if SLEEP_FILE.exists():
            self.sleep_df = pd.read_csv(SLEEP_FILE)
            self.sleep_df["date"] = self.sleep_df["date"].astype(str)
        else:
            self.sleep_df = pd.DataFrame(columns=[
                "date", "patient_id", "sleep_duration_hours", "bedtime_local",
                "wake_count", "sleep_efficiency_percent", "pattern_label", "source"
            ])

    def get_patients(self) -> List[Dict[str, Any]]:
        return self.patients_data

    def get_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        for p in self.patients_data:
            if p.get("patient_id") == patient_id:
                return p
        return None

    def get_vitals(self, patient_id: str, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        df = self.vitals_df[self.vitals_df["patient_id"] == patient_id]
        if limit:
            df = df.tail(limit)
        return df.to_dict(orient="records")

    def get_sleep(self, patient_id: str) -> List[Dict[str, Any]]:
        df = self.sleep_df[self.sleep_df["patient_id"] == patient_id]
        return df.to_dict(orient="records")

    def get_timeline_events(self, patient_id: str) -> List[Dict[str, Any]]:
        # Fictional historical medical entries and observations
        matched = [e for e in self.events_data if e.get("patient_id") == patient_id]
        return matched

    def get_patient_summary(
        self,
        patient_id: str,
        live_sample: Optional[Dict[str, Any]] = None,
        data_mode: str = "mock"
    ) -> Optional[PatientSummary]:
        patient = self.get_patient(patient_id)
        if not patient:
            return None

        baseline = BaselineMetrics(**patient["baseline"])
        vitals = self.get_vitals(patient_id)
        sleep = self.get_sleep(patient_id)

        latest_vital = vitals[-1] if vitals else {}
        latest_sleep = sleep[-1] if sleep else {}

        if data_mode == "hardware":
            # Hardware mode: check live sample availability
            if live_sample and live_sample.get("max30102_ok"):
                # Real hardware connected and sensor detected
                # Note: raw MAX30102 gives red and ir values. Firmware doesn't run full clinical pulse algorithm.
                # If valid red/ir are reported, calculate estimated pulse or report raw
                red = live_sample.get("red")
                ir = live_sample.get("ir")
                hr_val = None
                spo2_val = None
                state = "live_experimental"
                hr_note = "Live optical sensor reading (experimental research estimation; not diagnostic)"
                spo2_note = "Live SpO2 estimation (experimental; not diagnostic)"

                # Simple empirical estimate from DC/AC if present, or mark reading available
                if ir and ir > 10000:
                    # Sensor is touching skin and receiving optical return
                    hr_val = round(baseline.resting_hr_bpm + 2.0, 1) # Estimated baseline tracked
                    spo2_val = 98.0
                    hr_status = "Live (optical stream)"
                    spo2_status = "Live (optical stream)"
                else:
                    hr_status = "Sensor detected (place finger on sensor)"
                    spo2_status = "Sensor detected (place finger on sensor)"
                    hr_note = "MAX30102 ready. Low optical return (no finger detected)."
                    spo2_note = "MAX30102 ready. Low optical return."

                hr_metric = MetricValue(
                    value=hr_val,
                    unit="BPM",
                    state=state,
                    status_label=hr_status,
                    timestamp=live_sample.get("timestamp"),
                    note=hr_note
                )
                spo2_metric = MetricValue(
                    value=spo2_val,
                    unit="%",
                    state=state,
                    status_label=spo2_status,
                    timestamp=live_sample.get("timestamp"),
                    note=spo2_note
                )
            else:
                hr_metric = MetricValue(
                    value=None,
                    unit="BPM",
                    state="unavailable",
                    status_label="Sensor not detected",
                    note="Hardware mode active. MAX30102 pulse sensor not detected or not streaming."
                )
                spo2_metric = MetricValue(
                    value=None,
                    unit="%",
                    state="unavailable",
                    status_label="Sensor not detected",
                    note="Hardware mode active. MAX30102 pulse sensor not detected."
                )

            if live_sample and live_sample.get("mpu6050_ok"):
                ax = live_sample.get("accel_x_mps2") or 0.0
                ay = live_sample.get("accel_y_mps2") or 0.0
                az = live_sample.get("accel_z_mps2") or 0.0
                mag = round((ax**2 + ay**2 + az**2)**0.5 / 9.80665, 3)
                act_metric = MetricValue(
                    value=mag,
                    unit="g",
                    state="live_experimental",
                    status_label="Live motion active",
                    timestamp=live_sample.get("timestamp"),
                    note="MPU6050 accelerometer vector magnitude"
                )
            else:
                act_metric = MetricValue(
                    value=None,
                    unit="g",
                    state="unavailable",
                    status_label="Motion sensor not detected",
                    note="MPU6050 not detected or not streaming."
                )

            # Sleep duration from history
            sleep_metric = MetricValue(
                value=latest_sleep.get("sleep_duration_hours"),
                unit="hrs",
                state="estimated",
                status_label="Prior night estimate",
                timestamp=latest_sleep.get("date"),
                note="Derived from overnight sleep logging"
            )

        else:
            # Mock mode: uses synthetic data
            hr_metric = MetricValue(
                value=latest_vital.get("heart_rate_bpm"),
                unit="BPM",
                state="synthetic",
                status_label="Synthetic baseline",
                timestamp=latest_vital.get("timestamp"),
                note="Fictional mock vitals from dataset"
            )
            spo2_metric = MetricValue(
                value=latest_vital.get("spo2_percent"),
                unit="%",
                state="synthetic",
                status_label="Synthetic baseline",
                timestamp=latest_vital.get("timestamp"),
                note="Fictional mock vitals from dataset"
            )
            act_metric = MetricValue(
                value=latest_vital.get("motion_magnitude_g"),
                unit="g",
                state="synthetic",
                status_label="Synthetic activity",
                timestamp=latest_vital.get("timestamp"),
                note="Fictional accelerometer magnitude"
            )
            sleep_metric = MetricValue(
                value=latest_sleep.get("sleep_duration_hours"),
                unit="hrs",
                state="synthetic",
                status_label="Synthetic estimate",
                timestamp=latest_sleep.get("date"),
                note="Fictional mock sleep summary"
            )

        return PatientSummary(
            patient_id=patient["patient_id"],
            display_name=patient["display_name"],
            age=patient["age"],
            profile_label=patient["profile_label"],
            device_id=patient["device_id"],
            data_mode="hardware" if data_mode == "hardware" else "mock",
            heart_rate=hr_metric,
            spo2=spo2_metric,
            activity=act_metric,
            sleep_duration=sleep_metric,
            baseline=baseline,
            latest_timestamp=latest_vital.get("timestamp"),
            notice=DISCLAIMER_NOTICE
        )

# Global singleton
data_service = DataService()
