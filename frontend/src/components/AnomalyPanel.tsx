import React from 'react';
import { AnomalyFlag } from '../types';
import { AlertTriangle, CheckCircle, Info, Sparkles } from 'lucide-react';

interface AnomalyPanelProps {
  anomalies: AnomalyFlag[];
  patientId: string;
}

export const AnomalyPanel: React.FC<AnomalyPanelProps> = ({ anomalies, patientId }) => {
  return (
    <div className="card-soft p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-oat-300 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-clay-500" />
            <h2 className="font-serif text-lg font-medium text-charcoal-900 tracking-tight">
              Anomaly Insights &amp; Outlier Explanations
            </h2>
          </div>
          <p className="text-xs text-charcoal-500 mt-0.5">
            Trained IsolationForest unsupervised detection over multi-sensor baseline features
          </p>
        </div>

        <span className="text-xs bg-clay-50 text-clay-700 px-3 py-1 rounded-full border border-clay-200 font-medium">
          {anomalies.length} Flagged Pattern{anomalies.length !== 1 ? 's' : ''}
        </span>
      </div>

      {anomalies.length === 0 ? (
        <div className="p-8 text-center bg-oat-50 rounded-lg border border-dashed border-oat-300">
          <CheckCircle className="w-8 h-8 text-sage-600 mx-auto mb-2" />
          <p className="font-serif text-base text-charcoal-800">
            No unusual patterns flagged in this observation window
          </p>
          <p className="text-xs text-charcoal-500 mt-1 max-w-md mx-auto">
            All recorded telemetry for {patientId} falls within the typical multi-dimensional cluster boundaries of the synthetic baseline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {anomalies.map((item, idx) => {
            const dateStr = new Date(item.timestamp).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={idx}
                className="p-4 rounded-lg bg-oat-50/70 border border-oat-300 hover:border-clay-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase ${
                        item.severity === 'high'
                          ? 'bg-red-100 text-red-800'
                          : item.severity === 'medium'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-oat-200 text-charcoal-700'
                      }`}
                    >
                      {item.severity} severity
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 capitalize">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xs text-charcoal-500 font-mono">{dateStr}</span>
                </div>

                {/* Contributing factors */}
                <div className="space-y-1 mb-3">
                  <p className="text-[11px] font-medium text-charcoal-500 uppercase tracking-wider">
                    Contributing Factors (Model Feature Context):
                  </p>
                  <ul className="list-disc list-inside space-y-0.5 text-xs text-charcoal-700">
                    {item.contributing_factors.map((factor, fIdx) => (
                      <li key={fIdx}>{factor}</li>
                    ))}
                  </ul>
                </div>

                {/* Observed Values Bar */}
                <div className="pt-2 border-t border-oat-200 flex flex-wrap items-center gap-4 text-[11px] text-charcoal-600">
                  {item.heart_rate_bpm !== null && (
                    <span>
                      Observed HR: <strong className="text-charcoal-800">{item.heart_rate_bpm} BPM</strong>
                    </span>
                  )}
                  {item.spo2_percent !== null && (
                    <span>
                      SpO₂: <strong className="text-charcoal-800">{item.spo2_percent}%</strong>
                    </span>
                  )}
                  {item.motion_magnitude_g !== null && (
                    <span>
                      Motion: <strong className="text-charcoal-800">{item.motion_magnitude_g} g</strong>
                    </span>
                  )}
                  <span className="text-charcoal-400 font-mono">
                    Outlier Score: {item.anomaly_score}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-3 border-t border-oat-200 text-[11px] text-charcoal-500 flex items-start gap-1.5 leading-relaxed">
        <Info className="w-4 h-4 text-charcoal-400 shrink-0 mt-0.5" />
        <span>
          <strong>Ethical &amp; Clinical Safety Notice:</strong> Anomaly detection uses unsupervised density estimation based on synthetic training data. Flags denote statistical observation candidates for clinical review, not medical diagnoses.
        </span>
      </div>
    </div>
  );
};
