import {
  PatientProfile,
  PatientSummary,
  VitalPoint,
  SleepHistoryResponse,
  TimelineEvent,
  AnomalyResponse,
  DeviceStatus
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.statusText}`);
  return res.json();
}

export async function fetchPatients(): Promise<{ notice: string; patients: PatientProfile[] }> {
  const res = await fetch(`${API_BASE}/api/patients`);
  if (!res.ok) throw new Error(`Failed to load patients: ${res.statusText}`);
  return res.json();
}

export async function fetchPatientSummary(patientId: string): Promise<PatientSummary> {
  const res = await fetch(`${API_BASE}/api/patients/${patientId}/summary`);
  if (!res.ok) throw new Error(`Failed to load summary for ${patientId}: ${res.statusText}`);
  return res.json();
}

export async function fetchVitalsHistory(patientId: string, limit?: number): Promise<{ patient_id: string; data: VitalPoint[]; notice: string }> {
  const url = limit ? `${API_BASE}/api/patients/${patientId}/history?limit=${limit}` : `${API_BASE}/api/patients/${patientId}/history`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load vitals for ${patientId}: ${res.statusText}`);
  return res.json();
}

export async function fetchSleepHistory(patientId: string): Promise<SleepHistoryResponse> {
  const res = await fetch(`${API_BASE}/api/patients/${patientId}/sleep`);
  if (!res.ok) throw new Error(`Failed to load sleep history for ${patientId}: ${res.statusText}`);
  return res.json();
}

export async function fetchAnomalies(patientId: string): Promise<AnomalyResponse> {
  const res = await fetch(`${API_BASE}/api/patients/${patientId}/anomalies`);
  if (!res.ok) throw new Error(`Failed to load anomalies for ${patientId}: ${res.statusText}`);
  return res.json();
}

export async function fetchTimeline(patientId: string): Promise<{ patient_id: string; events: TimelineEvent[]; notice: string }> {
  const res = await fetch(`${API_BASE}/api/patients/${patientId}/timeline`);
  if (!res.ok) throw new Error(`Failed to load timeline for ${patientId}: ${res.statusText}`);
  return res.json();
}

export async function fetchDeviceStatus(): Promise<DeviceStatus> {
  const res = await fetch(`${API_BASE}/api/device/status`);
  if (!res.ok) throw new Error(`Failed to load device status: ${res.statusText}`);
  return res.json();
}

export async function setDeviceMode(mode: 'mock' | 'hardware', port?: string, baud?: number) {
  const res = await fetch(`${API_BASE}/api/device/mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, port, baud })
  });
  if (!res.ok) throw new Error(`Failed to set mode: ${res.statusText}`);
  return res.json();
}

export function subscribeToDeviceStream(onMessage: (data: any) => void, onError?: (err: any) => void): () => void {
  const eventSource = new EventSource(`${API_BASE}/api/device/stream`);
  eventSource.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data);
      onMessage(parsed);
    } catch (e) {
      console.warn('Error parsing SSE event:', e);
    }
  };
  eventSource.onerror = (err) => {
    if (onError) onError(err);
  };
  return () => {
    eventSource.close();
  };
}
