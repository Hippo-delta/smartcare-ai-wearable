"""
SmartCare AI - FastAPI Backend Application
Wearable Health Monitoring Educational Prototype
"""
import asyncio
import json
from datetime import datetime
from contextlib import asynccontextmanager
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from .schemas import (
    PatientListResponse,
    PatientProfile,
    PatientSummary,
    VitalsHistoryResponse,
    SleepHistoryResponse,
    TimelineResponse,
    TimelineEvent,
    AnomalyResponse,
    DeviceStatus,
    ModeChangeRequest,
    ModeChangeResponse,
    RawSensorSample
)
from .data_service import data_service, DISCLAIMER_NOTICE
from .serial_reader import serial_manager
from .ml.anomaly_detector import anomaly_detector
from .ml.sleep_analysis import analyze_sleep_patterns

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Model auto-trains / verifies on startup
    try:
        anomaly_detector.train_on_mock_data()
    except Exception as e:
        print(f"Startup ML init notice: {e}")
    yield

app = FastAPI(
    title="SmartCare AI API",
    description="Local Educational Health Monitoring Prototype. Non-diagnostic. Synthetic Demo Data.",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS to permit local frontend origins securely
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def get_health():
    return {
        "status": "healthy",
        "service": "SmartCare AI",
        "prototype": True,
        "mode": serial_manager.mode,
        "timestamp": datetime.now().isoformat(),
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/mode")
async def get_mode():
    status = serial_manager.get_status()
    return {
        "mode": status.mode,
        "port": status.configured_port,
        "baud": status.baud_rate,
        "is_connected": status.is_connected,
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/patients", response_model=PatientListResponse)
async def list_patients():
    patients = data_service.get_patients()
    return {
        "notice": DISCLAIMER_NOTICE,
        "patients": patients
    }

@app.get("/api/patients/{patient_id}/summary", response_model=PatientSummary)
async def get_patient_summary(patient_id: str):
    live_sample = serial_manager.get_latest_sample()
    mode = serial_manager.mode
    summary = data_service.get_patient_summary(patient_id, live_sample=live_sample, data_mode=mode)
    if not summary:
        raise HTTPException(status_code=404, detail=f"Patient {patient_id} not found")
    return summary

@app.get("/api/patients/{patient_id}/history", response_model=VitalsHistoryResponse)
async def get_patient_vitals_history(patient_id: str, limit: Optional[int] = Query(None, ge=1, le=1000)):
    patient = data_service.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient {patient_id} not found")

    vitals = data_service.get_vitals(patient_id, limit=limit)
    return {
        "patient_id": patient_id,
        "total_records": len(vitals),
        "data": vitals,
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/patients/{patient_id}/sleep", response_model=SleepHistoryResponse)
async def get_patient_sleep_history(patient_id: str):
    patient = data_service.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient {patient_id} not found")

    records = data_service.get_sleep(patient_id)
    analysis = analyze_sleep_patterns(records)

    return {
        "patient_id": patient_id,
        "records": records,
        "analysis": analysis,
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/patients/{patient_id}/anomalies", response_model=AnomalyResponse)
async def get_patient_anomalies(patient_id: str):
    patient = data_service.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient {patient_id} not found")

    df = data_service.vitals_df
    anomalies = anomaly_detector.detect_anomalies(df, patient_id=patient_id)

    return {
        "patient_id": patient_id,
        "method": "IsolationForest (multivariate baseline outlier detector)",
        "total_anomalies": len(anomalies),
        "anomalies": anomalies,
        "baseline_reference": patient.get("baseline", {}),
        "notice": "All findings indicate unusual patterns or observations requiring clinical review. Not clinical diagnoses."
    }

@app.get("/api/patients/{patient_id}/timeline", response_model=TimelineResponse)
async def get_patient_timeline(patient_id: str):
    patient = data_service.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient {patient_id} not found")

    events = data_service.get_timeline_events(patient_id)

    # Also augment with computed ML anomalies for complete timeline visibility
    df = data_service.vitals_df
    ml_anomalies = anomaly_detector.detect_anomalies(df, patient_id=patient_id)

    combined: List[TimelineEvent] = []
    for e in events:
        combined.append(TimelineEvent(**e))

    for idx, ma in enumerate(ml_anomalies):
        factors_text = "; ".join(ma.get("contributing_factors", []))
        combined.append(TimelineEvent(
            event_id=f"ML-{idx+1:03d}",
            patient_id=patient_id,
            timestamp=ma["timestamp"],
            category="ml_anomaly",
            title=f"Unusual vitals pattern ({ma['severity']} deviation)",
            details=f"{factors_text}. Statistical anomaly score: {ma['anomaly_score']}. Observation candidate, not a diagnosis.",
            source="IsolationForest ML Model",
            severity="attention" if ma["severity"] == "high" else "review"
        ))

    # Sort reverse chronological
    combined.sort(key=lambda x: x.timestamp, reverse=True)

    return {
        "patient_id": patient_id,
        "events": combined,
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/device/status", response_model=DeviceStatus)
async def get_device_status():
    return serial_manager.get_status()

@app.post("/api/device/mode", response_model=ModeChangeResponse)
async def set_device_mode(req: ModeChangeRequest):
    try:
        updated_status = serial_manager.set_mode(req.mode, port=req.port, baud=req.baud)
        return {
            "success": True,
            "mode": updated_status.mode,
            "message": f"Data mode successfully switched to {updated_status.mode}",
            "device_status": updated_status
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/device/sample")
async def get_latest_device_sample():
    sample = serial_manager.get_latest_sample()
    status = serial_manager.get_status()
    return {
        "sample": sample,
        "status": status,
        "notice": DISCLAIMER_NOTICE
    }

@app.get("/api/device/stream")
async def stream_device_samples(request: Request):
    """
    Server-Sent Events (SSE) stream for real-time frontend telemetry updates.
    Sends live hardware samples if in hardware mode, or simulated heartbeats in mock mode.
    """
    async def event_generator():
        seq = 0
        while True:
            if await request.is_disconnected():
                break

            status = serial_manager.get_status()
            if status.mode == "hardware":
                sample = serial_manager.get_latest_sample()
                payload = {
                    "mode": "hardware",
                    "status": status.dict(),
                    "sample": sample,
                    "timestamp": datetime.now().isoformat()
                }
            else:
                seq += 1
                payload = {
                    "mode": "mock",
                    "status": status.dict(),
                    "sequence": seq,
                    "timestamp": datetime.now().isoformat(),
                    "note": "Mock stream heartbeat active"
                }

            yield f"data: {json.dumps(payload)}\n\n"
            await asyncio.sleep(1.0)

    return StreamingResponse(event_generator(), media_type="text/event-stream")
