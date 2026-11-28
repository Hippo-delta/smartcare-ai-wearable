"""
Pydantic data schemas for SmartCare AI prototype.
All models support clear data provenance (synthetic vs live/experimental vs unavailable).
"""
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

DataMode = Literal["mock", "hardware"]
DataQuality = Literal["synthetic", "live_experimental", "simulated", "estimated", "unavailable"]

class BaselineMetrics(BaseModel):
    resting_hr_bpm: float
    usual_spo2_percent: float
    usual_sleep_hours: float

class MedicalHistoryItem(BaseModel):
    record_id: str
    event_type: str
    display_title: str
    event_date: str
    source: str
    status: str
    note: str

class PatientProfile(BaseModel):
    patient_id: str
    display_name: str
    age: int
    profile_label: str
    device_id: str
    medical_history: List[MedicalHistoryItem] = []
    baseline: BaselineMetrics

class PatientListResponse(BaseModel):
    notice: str
    patients: List[PatientProfile]

class MetricValue(BaseModel):
    value: Optional[float] = None
    unit: str
    state: DataQuality
    status_label: str
    timestamp: Optional[str] = None
    note: Optional[str] = None

class PatientSummary(BaseModel):
    patient_id: str
    display_name: str
    age: int
    profile_label: str
    device_id: str
    data_mode: DataMode
    heart_rate: MetricValue
    spo2: MetricValue
    activity: MetricValue
    sleep_duration: MetricValue
    baseline: BaselineMetrics
    latest_timestamp: Optional[str] = None
    notice: str

class VitalPoint(BaseModel):
    timestamp: str
    patient_id: str
    heart_rate_bpm: Optional[float] = None
    spo2_percent: Optional[float] = None
    motion_magnitude_g: Optional[float] = None
    sleep_state: Optional[str] = None
    source: str

class VitalsHistoryResponse(BaseModel):
    patient_id: str
    total_records: int
    data: List[VitalPoint]
    notice: str

class SleepRecord(BaseModel):
    date: str
    patient_id: str
    sleep_duration_hours: float
    bedtime_local: str
    wake_count: int
    sleep_efficiency_percent: float
    pattern_label: str
    source: str

class SleepAnalysisMetric(BaseModel):
    average_duration_hours: float
    average_efficiency_percent: float
    consistency_score: str
    fragmentation_note: str
    is_statistical_estimate: bool = True
    disclaimer: str

class SleepHistoryResponse(BaseModel):
    patient_id: str
    records: List[SleepRecord]
    analysis: SleepAnalysisMetric
    notice: str

class TimelineEvent(BaseModel):
    event_id: str
    patient_id: str
    timestamp: str
    category: Literal["medical_history", "wearable_observation", "sleep_pattern", "ml_anomaly"]
    title: str
    details: str
    source: str
    severity: Literal["history", "review", "info", "attention"]

class TimelineResponse(BaseModel):
    patient_id: str
    events: List[TimelineEvent]
    notice: str

class AnomalyFlag(BaseModel):
    timestamp: str
    patient_id: str
    anomaly_score: float
    label: str  # "unusual pattern" / "needs review"
    severity: Literal["low", "medium", "high"]
    contributing_factors: List[str]
    context_details: Dict[str, Any]
    heart_rate_bpm: Optional[float] = None
    spo2_percent: Optional[float] = None
    motion_magnitude_g: Optional[float] = None
    source: str

class AnomalyResponse(BaseModel):
    patient_id: str
    method: str
    total_anomalies: int
    anomalies: List[AnomalyFlag]
    baseline_reference: Dict[str, Any]
    notice: str

class RawSensorSample(BaseModel):
    type: Literal["sample", "status"] = "sample"
    device_id: str = "SMARTCARE-ESP32-01"
    sequence: Optional[int] = None
    uptime_ms: int = 0
    max30102_ok: bool = False
    mpu6050_ok: bool = False
    red: Optional[int] = None
    ir: Optional[int] = None
    accel_x_mps2: Optional[float] = None
    accel_y_mps2: Optional[float] = None
    accel_z_mps2: Optional[float] = None
    gyro_x_rads: Optional[float] = None
    gyro_y_rads: Optional[float] = None
    gyro_z_rads: Optional[float] = None
    timestamp: Optional[str] = None

class DeviceStatus(BaseModel):
    mode: DataMode
    configured_port: str
    baud_rate: int
    is_connected: bool
    port_open: bool
    last_seen_timestamp: Optional[str] = None
    max30102_detected: bool
    mpu6050_detected: bool
    status_message: str

class ModeChangeRequest(BaseModel):
    mode: DataMode
    port: Optional[str] = None
    baud: Optional[int] = 115200

class ModeChangeResponse(BaseModel):
    success: bool
    mode: DataMode
    message: str
    device_status: DeviceStatus
