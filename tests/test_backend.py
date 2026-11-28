"""
Unit tests for SmartCare AI backend, ML anomaly detector, and sleep analysis.
"""
import pytest
from fastapi.testclient import TestClient
import pandas as pd

from backend.main import app
from backend.data_service import data_service
from backend.ml.anomaly_detector import anomaly_detector
from backend.ml.sleep_analysis import analyze_sleep_patterns
from backend.serial_reader import serial_manager

client = TestClient(app)

def test_data_service_patients_loaded():
    patients = data_service.get_patients()
    assert len(patients) == 2
    patient_ids = [p["patient_id"] for p in patients]
    assert "SC-P001" in patient_ids
    assert "SC-P002" in patient_ids

def test_data_service_vitals_loaded():
    vitals_p1 = data_service.get_vitals("SC-P001")
    assert len(vitals_p1) > 0
    first = vitals_p1[0]
    assert "heart_rate_bpm" in first
    assert "spo2_percent" in first
    assert "motion_magnitude_g" in first
    assert first["source"] == "synthetic"

def test_data_service_medical_history_safety():
    """Verify medical history items are labelled as synthetic clinician-entered history, not wearable detections."""
    events = data_service.get_timeline_events("SC-P001")
    hist_events = [e for e in events if e.get("category") == "medical_history"]
    assert len(hist_events) > 0
    for e in hist_events:
        assert "wearable" not in e.get("source", "").lower()
        assert "synthetic" in e.get("source", "").lower()
        assert "clinician" in e.get("source", "").lower()

def test_ml_anomaly_detector():
    df = data_service.vitals_df
    anomalies = anomaly_detector.detect_anomalies(df, patient_id="SC-P001")
    assert isinstance(anomalies, list)
    assert len(anomalies) > 0

    first = anomalies[0]
    assert "anomaly_score" in first
    assert "label" in first
    assert "unusual pattern" in first["label"]
    assert "contributing_factors" in first
    assert isinstance(first["contributing_factors"], list)
    assert len(first["contributing_factors"]) > 0
    assert first["severity"] in ["low", "medium", "high"]

def test_sleep_analysis():
    records = data_service.get_sleep("SC-P001")
    assert len(records) > 0
    analysis = analyze_sleep_patterns(records)
    assert analysis["average_duration_hours"] > 0
    assert analysis["average_efficiency_percent"] > 0
    assert analysis["is_statistical_estimate"] is True
    assert "disclaimer" in analysis

def test_api_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "SYNTHETIC DEMO DATA" in data["notice"]

def test_api_patients_list():
    res = client.get("/api/patients")
    assert res.status_code == 200
    data = res.json()
    assert len(data["patients"]) == 2
    assert "SYNTHETIC DEMO DATA" in data["notice"]

def test_api_patient_summary():
    res = client.get("/api/patients/SC-P001/summary")
    assert res.status_code == 200
    data = res.json()
    assert data["patient_id"] == "SC-P001"
    assert data["heart_rate"]["state"] == "synthetic"
    assert data["heart_rate"]["unit"] == "BPM"
    assert data["spo2"]["unit"] == "%"

def test_api_patient_summary_not_found():
    res = client.get("/api/patients/NON_EXISTENT/summary")
    assert res.status_code == 404

def test_api_patient_history():
    res = client.get("/api/patients/SC-P001/history?limit=10")
    assert res.status_code == 200
    data = res.json()
    assert len(data["data"]) == 10

def test_api_patient_sleep():
    res = client.get("/api/patients/SC-P001/sleep")
    assert res.status_code == 200
    data = res.json()
    assert "records" in data
    assert "analysis" in data
    assert data["analysis"]["is_statistical_estimate"] is True

def test_api_patient_anomalies():
    res = client.get("/api/patients/SC-P001/anomalies")
    assert res.status_code == 200
    data = res.json()
    assert "anomalies" in data
    assert data["total_anomalies"] > 0

def test_api_device_mode_switch():
    # Verify switching mode safely
    res = client.post("/api/device/mode", json={"mode": "mock"})
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["mode"] == "mock"

    # In mock mode, status shows port is closed and hardware disconnected
    status_res = client.get("/api/device/status")
    assert status_res.status_code == 200
    status_data = status_res.json()
    assert status_data["mode"] == "mock"
    assert status_data["port_open"] is False

def test_cors_headers_permitted_origins():
    # Test origin http://localhost:5173
    res1 = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert res1.status_code == 200
    assert res1.headers.get("access-control-allow-origin") == "http://localhost:5173"

    # Test origin http://127.0.0.1:5173
    res2 = client.get("/api/patients", headers={"Origin": "http://127.0.0.1:5173"})
    assert res2.status_code == 200
    assert res2.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"

    # Test preflight OPTIONS request
    preflight = client.options(
        "/api/patients/SC-P001/summary",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "content-type"
        }
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"
