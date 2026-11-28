import React from 'react';
import { PatientProfile, DeviceStatus } from '../types';
import { User, Radio, Cpu, RefreshCw } from 'lucide-react';

interface HeaderProps {
  patients: PatientProfile[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  deviceStatus: DeviceStatus | null;
  onOpenDeviceModal: () => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  deviceStatus,
  onOpenDeviceModal,
  onRefresh,
  isLoading
}) => {
  const isHardware = deviceStatus?.mode === 'hardware';
  const isConnected = deviceStatus?.is_connected;

  return (
    <header className="bg-oat-50/90 backdrop-blur border-b border-oat-300 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sticky top-0 z-20">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-clay-500 animate-pulse"></span>
          <h1 className="font-serif text-2xl tracking-tight text-charcoal-900 font-medium">
            SmartCare AI
          </h1>
          <span className="text-xs font-sans tracking-wide uppercase px-2 py-0.5 rounded-full bg-oat-200 text-charcoal-600 border border-oat-300">
            Prototype
          </span>
        </div>
        <p className="text-xs text-charcoal-500 mt-0.5 font-sans">
          Wearable telemetry, explainable anomaly detection &amp; sleep analysis
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
        {/* Patient Selector */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-oat-300 text-xs shadow-2xs">
          <User className="w-4 h-4 text-clay-500" />
          <span className="text-charcoal-500 font-medium">Patient:</span>
          <select
            value={selectedPatientId}
            onChange={(e) => onSelectPatient(e.target.value)}
            className="bg-transparent font-medium text-charcoal-800 outline-none cursor-pointer"
          >
            {patients.map((p) => (
              <option key={p.patient_id} value={p.patient_id}>
                {p.display_name} ({p.patient_id}, Age {p.age})
              </option>
            ))}
          </select>
        </div>

        {/* Device Mode Badge */}
        <button
          onClick={onOpenDeviceModal}
          className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-oat-300 text-xs hover:border-clay-300 transition-colors shadow-2xs group"
          title="Click to configure Hardware Serial or Mock Mode"
        >
          <Cpu className="w-4 h-4 text-charcoal-600 group-hover:text-clay-500 transition-colors" />
          {isHardware ? (
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-sage-500' : 'bg-amber-500'}`} />
              <span className="font-medium text-charcoal-800">
                Hardware: {deviceStatus?.configured_port || 'COM5'}
              </span>
              <span className="text-[10px] text-charcoal-500">
                ({isConnected ? 'Streaming' : 'Disconnected'})
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-clay-500" />
              <span className="font-medium text-charcoal-800">Mock demo</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-oat-200 text-charcoal-600">
                Synthetic
              </span>
            </div>
          )}
        </button>

        {/* Manual Refresh */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-2 rounded-lg bg-white border border-oat-300 text-charcoal-600 hover:text-charcoal-900 hover:border-oat-400 transition-colors disabled:opacity-50"
          title="Refresh dataset"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </header>
  );
};
