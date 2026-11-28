import React from 'react';
import { SleepRecord, SleepAnalysisMetric } from '../types';
import { Moon, Clock, Bed, Activity, ShieldCheck } from 'lucide-react';

interface SleepPanelProps {
  records: SleepRecord[];
  analysis: SleepAnalysisMetric | null;
  patientId: string;
}

export const SleepPanel: React.FC<SleepPanelProps> = ({ records, analysis, patientId }) => {
  return (
    <div className="space-y-4">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-soft p-4">
          <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Moon className="w-3.5 h-3.5 text-charcoal-600" />
            Avg Sleep Duration
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-serif font-medium text-charcoal-900">
              {analysis?.average_duration_hours || '—'}
            </span>
            <span className="text-xs text-charcoal-500">hours/night</span>
          </div>
          <p className="text-[11px] text-charcoal-500 mt-1">Over 7 logged nights</p>
        </div>

        <div className="card-soft p-4">
          <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Activity className="w-3.5 h-3.5 text-sage-600" />
            Sleep Efficiency
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-serif font-medium text-charcoal-900">
              {analysis?.average_efficiency_percent || '—'}%
            </span>
          </div>
          <p className="text-[11px] text-sage-600 mt-1 font-medium">
            Estimated Efficiency
          </p>
        </div>

        <div className="card-soft p-4">
          <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Clock className="w-3.5 h-3.5 text-clay-500" />
            Bedtime Consistency
          </span>
          <p className="text-sm font-medium text-charcoal-800 mt-1">
            {analysis?.consistency_score || 'Calculating...'}
          </p>
          <p className="text-[11px] text-charcoal-500 mt-1">Nightly schedule variance</p>
        </div>

        <div className="card-soft p-4">
          <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Bed className="w-3.5 h-3.5 text-charcoal-600" />
            Continuity Evaluation
          </span>
          <p className="text-xs text-charcoal-700 leading-relaxed mt-1">
            {analysis?.fragmentation_note || 'Consistent nocturnal continuity.'}
          </p>
        </div>
      </div>

      {/* History Table */}
      <div className="card-soft p-5">
        <h3 className="font-serif text-base font-medium text-charcoal-900 mb-3 tracking-tight">
          Nightly Sleep Log (7-Day Record)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-oat-300 text-charcoal-500 font-medium">
              <tr>
                <th className="pb-2.5">Date</th>
                <th className="pb-2.5">Duration</th>
                <th className="pb-2.5">Bedtime</th>
                <th className="pb-2.5">Wake Count</th>
                <th className="pb-2.5">Efficiency (Est.)</th>
                <th className="pb-2.5">Pattern Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oat-200 text-charcoal-700">
              {records.map((r, idx) => (
                <tr key={idx} className="hover:bg-oat-50 transition-colors">
                  <td className="py-2.5 font-medium">{r.date}</td>
                  <td className="py-2.5">{r.sleep_duration_hours} hrs</td>
                  <td className="py-2.5 font-mono text-[11px]">{r.bedtime_local}</td>
                  <td className="py-2.5">{r.wake_count} awakenings</td>
                  <td className="py-2.5">
                    <span className="font-semibold text-charcoal-800">
                      {r.sleep_efficiency_percent}%
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        r.pattern_label === 'fragmented'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sage-100 text-sage-700'
                      }`}
                    >
                      {r.pattern_label === 'fragmented' ? 'Fragmented' : 'Normal Baseline'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t border-oat-200 text-[11px] text-charcoal-500">
          Telemetry Analysis: Sleep metrics evaluated from nocturnal activity and pulse stability records.
        </div>
      </div>
    </div>
  );
};
