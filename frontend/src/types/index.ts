export type DataMode = 'mock' | 'hardware';
export type DataQuality = 'synthetic' | 'live_experimental' | 'simulated' | 'estimated' | 'unavailable';

export interface BaselineMetrics {
  resting_hr_bpm: number;
  usual_spo2_percent: number;
  usual_sleep_hours: number;
}

export interface MedicalHistoryItem {
  record_id: string;
  event_type: string;
  display_title: string;
  event_date: string;
  source: string;
  status: string;
  note: string;
}

export interface PatientProfile {
  patient_id: string;
  display_name: string;
  age: number;
  profile_label: string;
  device_id: string;
  medical_history: MedicalHistoryItem[];
  baseline: BaselineMetrics;
}

export interface MetricValue {
  value: number | null;
  unit: string;
  state: DataQuality;
  status_label: string;
  timestamp?: string;
  note?: string;
}

export interface PatientSummary {
  patient_id: string;
  display_name: string;
  age: number;
  profile_label: string;
  device_id: string;
  data_mode: DataMode;
  heart_rate: MetricValue;
  spo2: MetricValue;
  activity: MetricValue;
  sleep_duration: MetricValue;
  baseline: BaselineMetrics;
  latest_timestamp?: string;
  notice: string;
}

export interface VitalPoint {
  timestamp: string;
  patient_id: string;
  heart_rate_bpm: number | null;
  spo2_percent: number | null;
  motion_magnitude_g: number | null;
  sleep_state?: string;
  source: string;
}

export interface SleepRecord {
  date: string;
  patient_id: string;
  sleep_duration_hours: number;
  bedtime_local: string;
  wake_count: number;
  sleep_efficiency_percent: number;
  pattern_label: string;
  source: string;
}

export interface SleepAnalysisMetric {
  average_duration_hours: number;
  average_efficiency_percent: number;
  consistency_score: string;
  fragmentation_note: string;
  is_statistical_estimate: boolean;
  disclaimer: string;
}

export interface SleepHistoryResponse {
  patient_id: string;
  records: SleepRecord[];
  analysis: SleepAnalysisMetric;
  notice: string;
}

export interface TimelineEvent {
  event_id: string;
  patient_id: string;
  timestamp: string;
  category: 'medical_history' | 'wearable_observation' | 'sleep_pattern' | 'ml_anomaly';
  title: string;
  details: string;
  source: string;
  severity: 'history' | 'review' | 'info' | 'attention';
}

export interface AnomalyFlag {
  timestamp: string;
  patient_id: string;
  anomaly_score: number;
  label: string;
  severity: 'low' | 'medium' | 'high';
  contributing_factors: string[];
  context_details: Record<string, any>;
  heart_rate_bpm: number | null;
  spo2_percent: number | null;
  motion_magnitude_g: number | null;
  source: string;
}

export interface AnomalyResponse {
  patient_id: string;
  method: string;
  total_anomalies: number;
  anomalies: AnomalyFlag[];
  baseline_reference: Record<string, any>;
  notice: string;
}

export interface DeviceStatus {
  mode: DataMode;
  configured_port: string;
  baud_rate: number;
  is_connected: boolean;
  port_open: boolean;
  last_seen_timestamp?: string;
  max30102_detected: boolean;
  mpu6050_detected: boolean;
  status_message: string;
}
