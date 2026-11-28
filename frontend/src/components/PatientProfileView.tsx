import React from 'react';
import { PatientProfile } from '../types';
import { User, Heart, Moon, ShieldCheck, Activity, AlertCircle, FileText } from 'lucide-react';

interface PatientProfileViewProps {
  patient: PatientProfile | null;
}

export const PatientProfileView: React.FC<PatientProfileViewProps> = ({ patient }) => {
  if (!patient) {
    return (
      <div className="card-soft p-8 text-center text-charcoal-400 text-xs italic">
        No patient profile selected.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <div className="card-soft p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-oat-300 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-clay-100 border border-clay-300 flex items-center justify-center text-clay-700 font-serif text-lg font-bold">
              {patient.display_name.slice(-1)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xl font-medium text-charcoal-900 tracking-tight">
                  {patient.display_name}
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-oat-200 text-charcoal-700">
                  {patient.patient_id}
                </span>
              </div>
              <p className="text-xs text-charcoal-500 mt-0.5">
                {patient.profile_label.replace(/synthetic\s*/i, '')} &bull; Age: {patient.age} years
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-charcoal-500 block">Assigned Telemetry Device:</span>
            <span className="font-mono text-xs font-semibold text-charcoal-800">
              {patient.device_id}
            </span>
          </div>
        </div>

        {/* Baseline Values Grid */}
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wider text-charcoal-500 mb-3">
            Established Baseline Parameters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-lg bg-oat-50 border border-oat-200">
              <span className="text-[11px] text-charcoal-500 block mb-1">Resting Heart Rate</span>
              <span className="text-xl font-serif font-medium text-charcoal-900">
                {patient.baseline.resting_hr_bpm} <span className="text-xs font-sans font-normal text-charcoal-500">BPM</span>
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-oat-50 border border-oat-200">
              <span className="text-[11px] text-charcoal-500 block mb-1">Usual Blood Oxygen (SpO₂)</span>
              <span className="text-xl font-serif font-medium text-charcoal-900">
                {patient.baseline.usual_spo2_percent}%
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-oat-50 border border-oat-200">
              <span className="text-[11px] text-charcoal-500 block mb-1">Typical Sleep Duration</span>
              <span className="text-xl font-serif font-medium text-charcoal-900">
                {patient.baseline.usual_sleep_hours} <span className="text-xs font-sans font-normal text-charcoal-500">hours</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Medical Records */}
      <div className="card-soft p-6">
        <div className="border-b border-oat-300 pb-3 mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-medium text-charcoal-900 tracking-tight">
              Clinical History Records
            </h3>
            <p className="text-xs text-charcoal-500 mt-0.5">
              Documented clinical chart entries for patient context
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-oat-200 text-charcoal-700 font-medium">
            {patient.medical_history.length} Record{patient.medical_history.length !== 1 ? 's' : ''}
          </span>
        </div>

        {patient.medical_history.length === 0 ? (
          <div className="p-6 text-center text-charcoal-500 text-xs italic bg-oat-50 rounded-lg">
            No past clinical events or prior cardiovascular events entered for {patient.display_name}.
          </div>
        ) : (
          <div className="space-y-4">
            {patient.medical_history.map((record) => (
              <div
                key={record.record_id}
                className="p-4 rounded-lg bg-oat-100/70 border border-charcoal-300 border-l-4 border-l-charcoal-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-charcoal-800 text-white text-[10px] uppercase font-semibold px-2 py-0.5 rounded">
                      Historical Record
                    </span>
                    <h4 className="text-sm font-semibold text-charcoal-900">
                      {record.display_title}
                    </h4>
                  </div>
                  <span className="text-xs text-charcoal-500 font-mono">
                    {new Date(record.event_date).toLocaleDateString([], {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>

                <p className="text-xs text-charcoal-700 leading-relaxed mb-3">
                  {record.note}
                </p>

                <div className="pt-2 border-t border-oat-300 text-[11px] text-charcoal-600 flex flex-wrap items-center justify-between">
                  <span>
                    Source: <strong>{record.source.replace(/synthetic\s*/i, '')}</strong>
                  </span>
                  <span className="text-clay-600 font-medium">
                    &bull; Not detected or diagnosed by wearable sensors
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
