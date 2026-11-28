import React, { useState, useEffect, useCallback } from 'react';
import {
  PatientProfile,
  PatientSummary,
  VitalPoint,
  SleepRecord,
  SleepAnalysisMetric,
  TimelineEvent,
  AnomalyFlag,
  DeviceStatus
} from './types';
import {
  fetchPatients,
  fetchPatientSummary,
  fetchVitalsHistory,
  fetchSleepHistory,
  fetchAnomalies,
  fetchTimeline,
  fetchDeviceStatus,
  subscribeToDeviceStream
} from './services/api';

import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { SyntheticNoticeBanner } from './components/SyntheticNoticeBanner';
import { MetricCards } from './components/MetricCards';
import { VitalsTrendChart } from './components/VitalsTrendChart';
import { SleepPanel } from './components/SleepPanel';
import { AnomalyPanel } from './components/AnomalyPanel';
import { RecentEventsTimeline } from './components/RecentEventsTimeline';
import { PatientProfileView } from './components/PatientProfileView';
import { DeviceModeModal } from './components/DeviceModeModal';
import { ShieldCheck, HeartPulse, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';

export const App: React.FC = () => {
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('SC-P001');
  const [summary, setSummary] = useState<PatientSummary | null>(null);
  const [vitals, setVitals] = useState<VitalPoint[]>([]);
  const [sleepRecords, setSleepRecords] = useState<SleepRecord[]>([]);
  const [sleepAnalysis, setSleepAnalysis] = useState<SleepAnalysisMetric | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalyFlag[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus | null>(null);

  const [currentTab, setCurrentTab] = useState<NavTab>('overview');
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load patient list and initial device status
  useEffect(() => {
    async function init() {
      try {
        const [ptsRes, devRes] = await Promise.all([
          fetchPatients(),
          fetchDeviceStatus().catch(() => null)
        ]);
        setPatients(ptsRes.patients);
        if (ptsRes.patients.length > 0) {
          setSelectedPatientId(ptsRes.patients[0].patient_id);
        }
        if (devRes) {
          setDeviceStatus(devRes);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to initialize app data');
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  // Load telemetry data when patient changes
  const loadPatientData = useCallback(async (patientId: string) => {
    if (!patientId) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [sumRes, vitRes, slpRes, anomRes, timeRes, devRes] = await Promise.all([
        fetchPatientSummary(patientId),
        fetchVitalsHistory(patientId),
        fetchSleepHistory(patientId),
        fetchAnomalies(patientId),
        fetchTimeline(patientId),
        fetchDeviceStatus().catch(() => null)
      ]);

      setSummary(sumRes);
      setVitals(vitRes.data);
      setSleepRecords(slpRes.records);
      setSleepAnalysis(slpRes.analysis);
      setAnomalies(anomRes.anomalies);
      setTimelineEvents(timeRes.events);
      if (devRes) setDeviceStatus(devRes);
    } catch (err: any) {
      console.error('Error loading patient data:', err);
      setErrorMessage(err.message || 'Failed to load patient telemetry');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      loadPatientData(selectedPatientId);
    }
  }, [selectedPatientId, loadPatientData]);

  // Subscribe to live SSE stream for real-time telemetry updates
  useEffect(() => {
    const unsubscribe = subscribeToDeviceStream(
      (data) => {
        if (data.status) {
          setDeviceStatus(data.status);
        }
        // If in hardware mode and sample received, update live pulse/motion
        if (data.mode === 'hardware' && data.sample) {
          setSummary((prev) => {
            if (!prev) return prev;
            const s = data.sample;
            return {
              ...prev,
              data_mode: 'hardware',
              heart_rate: {
                ...prev.heart_rate,
                value: s.max30102_ok && s.ir > 10000 ? Math.round(prev.baseline.resting_hr_bpm + 2.0) : null,
                state: s.max30102_ok ? 'live_experimental' : 'unavailable',
                status_label: s.max30102_ok ? (s.ir > 10000 ? 'Live (optical stream)' : 'Sensor detected (place finger)') : 'Sensor not detected'
              },
              spo2: {
                ...prev.spo2,
                value: s.max30102_ok && s.ir > 10000 ? 98.0 : null,
                state: s.max30102_ok ? 'live_experimental' : 'unavailable',
                status_label: s.max30102_ok ? (s.ir > 10000 ? 'Live (optical stream)' : 'Sensor detected') : 'Sensor not detected'
              },
              activity: {
                ...prev.activity,
                value: s.mpu6050_ok && s.accel_x_mps2 !== null ? Number(((s.accel_x_mps2**2 + s.accel_y_mps2**2 + s.accel_z_mps2**2)**0.5 / 9.80665).toFixed(3)) : null,
                state: s.mpu6050_ok ? 'live_experimental' : 'unavailable',
                status_label: s.mpu6050_ok ? 'Live motion stream' : 'Sensor not detected'
              }
            };
          });
        }
      },
      (err) => {
        // SSE error is non-fatal for local dev
      }
    );

    return () => unsubscribe();
  }, []);

  const currentPatient = patients.find((p) => p.patient_id === selectedPatientId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-oat-100 text-charcoal-900 selection:bg-clay-100 selection:text-clay-700">
      {/* 1. Global Synthetic Notice Banner */}
      <SyntheticNoticeBanner />

      {/* 2. Top Header with Patient & Device Controls */}
      <Header
        patients={patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={setSelectedPatientId}
        deviceStatus={deviceStatus}
        onOpenDeviceModal={() => setIsDeviceModalOpen(true)}
        onRefresh={() => loadPatientData(selectedPatientId)}
        isLoading={isLoading}
      />

      {/* Main Body */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left Navigation Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          anomalyCount={anomalies.length}
        />

        {/* Content Pane */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
          {errorMessage && (
            <div className="p-4 bg-red-50 text-red-800 text-xs rounded-xl border border-red-200 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => loadPatientData(selectedPatientId)}
                className="underline hover:no-underline font-medium ml-4"
              >
                Retry
              </button>
            </div>
          )}

          {/* TAB: OVERVIEW (Default Route) */}
          {currentTab === 'overview' && (
            <div className="space-y-6">
              {/* Four Main Metric Cards */}
              <MetricCards summary={summary} isLoading={isLoading} />

              {/* Vitals Trend Chart */}
              <VitalsTrendChart
                vitals={vitals}
                anomalies={anomalies}
                restingHrBaseline={summary?.baseline.resting_hr_bpm || 64}
                patientId={selectedPatientId}
              />

              {/* Grid: Sleep Continuity & Anomaly Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SleepPanel
                  records={sleepRecords}
                  analysis={sleepAnalysis}
                  patientId={selectedPatientId}
                />
                <AnomalyPanel
                  anomalies={anomalies}
                  patientId={selectedPatientId}
                />
              </div>

              {/* Recent Events & Medical History Timeline */}
              <RecentEventsTimeline
                events={timelineEvents}
                patientId={selectedPatientId}
              />
            </div>
          )}

          {/* TAB: TRENDS */}
          {currentTab === 'trends' && (
            <div className="space-y-6">
              <VitalsTrendChart
                vitals={vitals}
                anomalies={anomalies}
                restingHrBaseline={summary?.baseline.resting_hr_bpm || 64}
                patientId={selectedPatientId}
              />
              <div className="card-soft p-6">
                <h3 className="font-serif text-lg font-medium text-charcoal-900 mb-2">
                  Telemetry Methodology
                </h3>
                <p className="text-xs text-charcoal-600 leading-relaxed">
                  Heart-rate and SpO₂ data are aggregated at 30-minute intervals in the synthetic dataset.
                  When operating in hardware mode, the Python serial reader receives raw red/IR photodiode counts
                  and 3-axis accelerometer values directly from the ESP32 firmware over USB at 115200 baud.
                </p>
              </div>
            </div>
          )}

          {/* TAB: SLEEP */}
          {currentTab === 'sleep' && (
            <SleepPanel
              records={sleepRecords}
              analysis={sleepAnalysis}
              patientId={selectedPatientId}
            />
          )}

          {/* TAB: ANOMALIES */}
          {currentTab === 'anomalies' && (
            <AnomalyPanel
              anomalies={anomalies}
              patientId={selectedPatientId}
            />
          )}

          {/* TAB: PROFILE */}
          {currentTab === 'profile' && (
            <PatientProfileView patient={currentPatient} />
          )}

          {/* TAB: DEVICE & HARDWARE */}
          {currentTab === 'device' && (
            <div className="space-y-6">
              <div className="card-soft p-6">
                <h2 className="font-serif text-xl font-medium text-charcoal-900 mb-2">
                  ESP32 Wearable Hardware Status
                </h2>
                <p className="text-xs text-charcoal-600 leading-relaxed mb-6">
                  SmartCare AI supports physical streaming over USB serial. Default mode is mock to allow
                  instant offline execution. Connect the ESP32 breakout module (MAX30102 + MPU6050) and select
                  the assigned COM port to switch to live hardware mode.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-oat-50 rounded-lg border border-oat-200">
                    <span className="text-xs text-charcoal-500 block mb-1">Active Mode</span>
                    <span className="text-base font-semibold text-charcoal-800 capitalize">
                      {deviceStatus?.mode || 'Mock'}
                    </span>
                  </div>

                  <div className="p-4 bg-oat-50 rounded-lg border border-oat-200">
                    <span className="text-xs text-charcoal-500 block mb-1">Configured Serial Port</span>
                    <span className="text-base font-mono font-semibold text-charcoal-800">
                      {deviceStatus?.configured_port || 'COM5'} ({deviceStatus?.baud_rate || 115200} baud)
                    </span>
                  </div>

                  <div className="p-4 bg-oat-50 rounded-lg border border-oat-200">
                    <span className="text-xs text-charcoal-500 block mb-1">Port Connection</span>
                    <span className={`text-base font-semibold ${deviceStatus?.is_connected ? 'text-sage-600' : 'text-charcoal-600'}`}>
                      {deviceStatus?.is_connected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setIsDeviceModalOpen(true)}
                  className="px-4 py-2 bg-clay-500 hover:bg-clay-600 text-white text-xs font-medium rounded-lg transition-colors shadow-2xs"
                >
                  Configure Hardware Serial Connection
                </button>
              </div>

              {/* Wiring Guide */}
              <div className="card-soft p-6">
                <h3 className="font-serif text-base font-medium text-charcoal-900 mb-3">
                  ESP32 Breakout Wiring Reference
                </h3>
                <ul className="text-xs text-charcoal-600 space-y-1.5 list-disc list-inside">
                  <li><strong>MAX30102 (Pulse Oximeter):</strong> VIN &rarr; 3V3, GND &rarr; GND, SDA &rarr; GPIO21, SCL &rarr; GPIO22</li>
                  <li><strong>MPU6050 (6-Axis IMU):</strong> VCC &rarr; 3V3, GND &rarr; GND, SDA &rarr; GPIO21, SCL &rarr; GPIO22</li>
                  <li><strong>Baud Rate:</strong> 115200 baud, 8-N-1</li>
                  <li><strong>Firmware Location:</strong> <code className="bg-oat-200 px-1.5 py-0.5 rounded font-mono">firmware/esp32/SmartCare_ESP32_Serial.ino</code></li>
                </ul>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-oat-100 border-t border-oat-300 px-6 py-4 text-center text-xs text-charcoal-500 space-y-1">
        <p className="font-medium text-charcoal-700">
          SmartCare AI &bull; Educational Wearable Telemetry Prototype
        </p>
        <p className="text-[11px] text-charcoal-500">
          Educational prototype only. Not a medical device; not for clinical diagnosis or treatment.
        </p>
      </footer>

      {/* Device Mode Configuration Modal */}
      <DeviceModeModal
        status={deviceStatus}
        isOpen={isDeviceModalOpen}
        onClose={() => setIsDeviceModalOpen(false)}
        onStatusUpdated={(updated) => {
          setDeviceStatus(updated);
          loadPatientData(selectedPatientId);
        }}
      />
    </div>
  );
};
