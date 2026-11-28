import React, { useState } from 'react';
import { DeviceStatus } from '../types';
import { setDeviceMode } from '../services/api';
import { Cpu, Radio, CheckCircle, AlertCircle, X, ShieldAlert } from 'lucide-react';

interface DeviceModeModalProps {
  status: DeviceStatus | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated: (updated: DeviceStatus) => void;
}

export const DeviceModeModal: React.FC<DeviceModeModalProps> = ({
  status,
  isOpen,
  onClose,
  onStatusUpdated
}) => {
  if (!isOpen) return null;

  const [selectedMode, setSelectedMode] = useState<'mock' | 'hardware'>(status?.mode || 'mock');
  const [port, setPort] = useState<string>(status?.configured_port || 'COM5');
  const [baud, setBaud] = useState<number>(status?.baud_rate || 115200);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleApply = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await setDeviceMode(selectedMode, port, baud);
      onStatusUpdated(res.device_status);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update device mode');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full border border-oat-300 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-oat-100 px-6 py-4 border-b border-oat-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-clay-500" />
            <h3 className="font-serif text-lg font-medium text-charcoal-900">
              Telemetry Data Mode
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-charcoal-500 hover:text-charcoal-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-800 text-xs rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          {/* Mode Selector Radio */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-charcoal-500 block">
              Choose Data Source:
            </label>

            {/* Mock Option */}
            <label
              className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-all ${
                selectedMode === 'mock'
                  ? 'border-clay-500 bg-clay-50/50 shadow-2xs'
                  : 'border-oat-300 hover:bg-oat-50'
              }`}
            >
              <input
                type="radio"
                name="dataMode"
                value="mock"
                checked={selectedMode === 'mock'}
                onChange={() => setSelectedMode('mock')}
                className="mt-0.5 text-clay-500 focus:ring-clay-500"
              />
              <div className="text-xs">
                <span className="font-semibold text-charcoal-900 block flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-clay-500" />
                  Mock Demo (Recommended Default)
                </span>
                <p className="text-charcoal-600 mt-1 leading-relaxed">
                  Loads provided synthetic patient time-series. Works locally with zero hardware connected.
                </p>
              </div>
            </label>

            {/* Hardware Serial Option */}
            <label
              className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-all ${
                selectedMode === 'hardware'
                  ? 'border-clay-500 bg-clay-50/50 shadow-2xs'
                  : 'border-oat-300 hover:bg-oat-50'
              }`}
            >
              <input
                type="radio"
                name="dataMode"
                value="hardware"
                checked={selectedMode === 'hardware'}
                onChange={() => setSelectedMode('hardware')}
                className="mt-0.5 text-clay-500 focus:ring-clay-500"
              />
              <div className="text-xs">
                <span className="font-semibold text-charcoal-900 block flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-clay-500" />
                  Hardware Serial (ESP32 USB)
                </span>
                <p className="text-charcoal-600 mt-1 leading-relaxed">
                  Connects to physical ESP32 board over USB serial JSON stream at 115200 baud.
                </p>
              </div>
            </label>
          </div>

          {/* Hardware Configuration Fields (if hardware selected) */}
          {selectedMode === 'hardware' && (
            <div className="p-4 bg-oat-50 rounded-lg border border-oat-300 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-charcoal-600 block mb-1">
                    Serial Port (e.g. COM5):
                  </label>
                  <input
                    type="text"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="w-full text-xs font-mono px-3 py-1.5 bg-white border border-oat-300 rounded focus:border-clay-500 outline-none"
                    placeholder="COM5"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-charcoal-600 block mb-1">
                    Baud Rate:
                  </label>
                  <input
                    type="number"
                    value={baud}
                    onChange={(e) => setBaud(Number(e.target.value))}
                    className="w-full text-xs font-mono px-3 py-1.5 bg-white border border-oat-300 rounded focus:border-clay-500 outline-none"
                  />
                </div>
              </div>

              <div className="text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded border border-amber-200 space-y-1">
                <p className="font-semibold">Hardware Tip:</p>
                <p>Close the Arduino IDE Serial Monitor before connecting; only one program can hold the COM port open.</p>
              </div>
            </div>
          )}

          {/* Current Device Diagnostic Status */}
          <div className="pt-3 border-t border-oat-200 text-xs space-y-2">
            <div className="flex items-center justify-between text-charcoal-600">
              <span>Port Connection Status:</span>
              <span className="font-medium text-charcoal-800">
                {status?.is_connected ? (
                  <span className="text-sage-600 font-semibold">&bull; Connected</span>
                ) : (
                  <span className="text-charcoal-500">&bull; Disconnected</span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-charcoal-600">
              <span>MAX30102 Pulse Sensor:</span>
              <span className="font-medium">
                {status?.max30102_detected ? (
                  <span className="text-sage-600">&bull; Detected</span>
                ) : (
                  <span className="text-charcoal-500">&bull; Not Detected</span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-charcoal-600">
              <span>MPU6050 Motion Sensor:</span>
              <span className="font-medium">
                {status?.mpu6050_detected ? (
                  <span className="text-sage-600">&bull; Detected</span>
                ) : (
                  <span className="text-charcoal-500">&bull; Not Detected</span>
                )}
              </span>
            </div>
            <p className="text-[11px] text-charcoal-500 italic mt-1">{status?.status_message}</p>
          </div>
        </div>

        <div className="bg-oat-50 px-6 py-3 border-t border-oat-300 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-charcoal-600 hover:text-charcoal-900 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={isSubmitting}
            className="px-4 py-1.5 text-xs font-medium bg-clay-500 text-white rounded-lg hover:bg-clay-600 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Applying...' : 'Apply Mode'}
          </button>
        </div>
      </div>
    </div>
  );
};
