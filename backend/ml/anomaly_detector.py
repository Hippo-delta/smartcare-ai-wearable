"""
Unsupervised Anomaly Detector using IsolationForest.
Detects statistical outliers in wearable vital time-series using baseline features.
Does NOT diagnose clinical conditions.
"""
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import joblib

MODEL_DIR = Path(__file__).resolve().parent / "saved_models"
MODEL_FILE = MODEL_DIR / "isolation_forest.joblib"

FEATURE_NAMES = [
    "heart_rate_bpm",
    "spo2_percent",
    "motion_magnitude_g",
    "hr_rolling_std",
    "spo2_rolling_std",
    "hr_diff_from_median"
]

class AnomalyDetector:
    def __init__(self):
        self.model: IsolationForest = None
        self.feature_stats: Dict[str, Dict[str, float]] = {}
        self._ensure_model()

    def _extract_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Creates model features from vitals time-series.
        Notice: patient_id and timestamps are excluded from features.
        """
        feats = df[["heart_rate_bpm", "spo2_percent", "motion_magnitude_g"]].copy()

        # Rolling deviations (5-step window)
        feats["hr_rolling_std"] = feats["heart_rate_bpm"].rolling(window=5, min_periods=1).std().fillna(0.0)
        feats["spo2_rolling_std"] = feats["spo2_percent"].rolling(window=5, min_periods=1).std().fillna(0.0)

        # Difference from median
        hr_median = feats["heart_rate_bpm"].median()
        feats["hr_diff_from_median"] = (feats["heart_rate_bpm"] - hr_median).abs()

        return feats[FEATURE_NAMES]

    def _ensure_model(self):
        if MODEL_FILE.exists():
            try:
                data = joblib.load(MODEL_FILE)
                self.model = data.get("model")
                self.feature_stats = data.get("stats", {})
                return
            except Exception:
                pass

        # Train on synthetic mock baseline
        self.train_on_mock_data()

    def train_on_mock_data(self):
        csv_path = Path(__file__).resolve().parent.parent.parent / "data" / "mock" / "vitals_history.csv"
        if not csv_path.exists():
            return

        df = pd.read_csv(csv_path)
        X = self._extract_features(df)

        # Calculate baseline statistics for explainability
        stats = {}
        for col in FEATURE_NAMES:
            stats[col] = {
                "mean": float(X[col].mean()),
                "std": float(X[col].std()) if float(X[col].std()) > 0 else 1.0,
                "p05": float(X[col].quantile(0.05)),
                "p95": float(X[col].quantile(0.95)),
                "median": float(X[col].median())
            }
        self.feature_stats = stats

        # IsolationForest with 3% nominal contamination for baseline outlier detection
        self.model = IsolationForest(
            n_estimators=100,
            contamination=0.035,
            random_state=42
        )
        self.model.fit(X)

        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        joblib.dump({"model": self.model, "stats": self.feature_stats}, MODEL_FILE)

    def explain_instance(self, row: pd.Series) -> Tuple[List[str], Dict[str, Any], str]:
        """
        Computes explainable feature context for why an instance was flagged as an unusual pattern.
        Compares against the synthetic baseline distribution.
        """
        factors = []
        details = {}
        severity = "low"

        hr = float(row["heart_rate_bpm"])
        spo2 = float(row["spo2_percent"])
        motion = float(row["motion_magnitude_g"])

        hr_stats = self.feature_stats.get("heart_rate_bpm", {})
        spo2_stats = self.feature_stats.get("spo2_percent", {})

        # Low HR check
        if hr_stats and hr < hr_stats.get("p05", 55.0):
            diff = round(hr_stats.get("median", 68.0) - hr, 1)
            factors.append(f"Heart rate noticeably below patient baseline ({hr:.1f} BPM vs typical {hr_stats.get('p05'):.1f}–{hr_stats.get('p95'):.1f} BPM)")
            severity = "medium" if hr < 48.0 else "low"

        # High HR check
        elif hr_stats and hr > hr_stats.get("p95", 85.0):
            factors.append(f"Elevated heart rate relative to quiet baseline ({hr:.1f} BPM vs typical {hr_stats.get('p05'):.1f}–{hr_stats.get('p95'):.1f} BPM)")
            severity = "medium" if hr > 110.0 else "low"

        # SpO2 check
        if spo2_stats and spo2 < 95.0:
            factors.append(f"Lower SpO2 reading compared to baseline range ({spo2:.1f}% vs typical {spo2_stats.get('p05'):.1f}%–{spo2_stats.get('p95'):.1f}%)")
            severity = "high" if spo2 < 92.0 else "medium"

        # Motion check
        if motion > 1.2:
            factors.append(f"High motion surge detected ({motion:.2f} g)")

        if not factors:
            factors.append("Multi-variable statistical deviation from baseline multi-sensor cluster")

        details["observed_hr"] = hr
        details["observed_spo2"] = spo2
        details["observed_motion_g"] = motion

        return factors, details, severity

    def detect_anomalies(self, df: pd.DataFrame, patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if df.empty or self.model is None:
            return []

        if patient_id:
            df = df[df["patient_id"] == patient_id].copy()

        if len(df) == 0:
            return []

        X = self._extract_features(df)
        preds = self.model.predict(X)  # -1 for anomaly, 1 for inlier
        scores = self.model.decision_function(X) # lower score -> more abnormal

        anomalies = []
        for idx, (pred, score) in enumerate(zip(preds, scores)):
            if pred == -1:
                row = df.iloc[idx]
                feat_row = X.iloc[idx]
                factors, details, severity = self.explain_instance(feat_row)

                # Normalize decision function score into a 0.0 - 1.0 anomaly index
                # Decision function in sklearn typically ranges from ~ -0.2 to +0.2
                norm_score = round(max(0.0, min(1.0, 0.5 - float(score))), 3)

                anomalies.append({
                    "timestamp": str(row["timestamp"]),
                    "patient_id": str(row["patient_id"]),
                    "anomaly_score": norm_score,
                    "label": "unusual pattern (needs review)",
                    "severity": severity,
                    "contributing_factors": factors,
                    "context_details": details,
                    "heart_rate_bpm": float(row["heart_rate_bpm"]) if pd.notnull(row["heart_rate_bpm"]) else None,
                    "spo2_percent": float(row["spo2_percent"]) if pd.notnull(row["spo2_percent"]) else None,
                    "motion_magnitude_g": float(row["motion_magnitude_g"]) if pd.notnull(row["motion_magnitude_g"]) else None,
                    "source": "IsolationForest baseline model"
                })

        return anomalies

anomaly_detector = AnomalyDetector()
