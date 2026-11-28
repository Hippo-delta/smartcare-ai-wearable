import React from 'react';
import { PatientSummary } from '../types';
import { Heart, Droplet, Activity, Moon, Info } from 'lucide-react';

interface MetricCardsProps {
  summary: PatientSummary | null;
  isLoading: boolean;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ summary, isLoading }) => {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card-soft p-5 animate-pulse">
            <div className="h-4 bg-oat-200 rounded w-1/3 mb-3"></div>
            <div className="h-8 bg-oat-200 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-oat-200 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  const { heart_rate, spo2, activity, sleep_duration, baseline } = summary;

  const renderBadge = (state: string, rawLabel: string) => {
    let bg = 'bg-oat-200 text-charcoal-700';
    let displayLabel = rawLabel;

    if (state === 'live_experimental') {
      bg = 'bg-sage-100 text-sage-700 border border-sage-200';
      displayLabel = rawLabel.includes('optical') ? 'Live Optical' : 'Live Motion';
    } else if (state === 'unavailable') {
      bg = 'bg-amber-100 text-amber-800 border border-amber-200';
      displayLabel = 'Disconnected';
    } else if (state === 'synthetic') {
      bg = 'bg-oat-200 text-charcoal-700 border border-oat-300';
      displayLabel = 'Recorded Baseline';
    } else if (state === 'estimated') {
      bg = 'bg-oat-200 text-charcoal-700 border border-oat-300';
      displayLabel = 'Estimated';
    }

    return (
      <span className={`text-[10px] tracking-wide font-medium px-2 py-0.5 rounded-full ${bg}`}>
        {displayLabel}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Heart Rate Card */}
      <div className="card-soft p-5 flex flex-col justify-between relative group hover:border-clay-300 transition-colors">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-clay-500" />
              Heart Rate
            </span>
            {renderBadge(heart_rate.state, heart_rate.status_label)}
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-serif font-medium tracking-tight text-charcoal-900">
              {heart_rate.value !== null ? heart_rate.value : '—'}
            </span>
            <span className="text-xs font-sans text-charcoal-500 font-medium">{heart_rate.unit}</span>
          </div>
        </div>
        <div className="pt-3 border-t border-oat-200 text-xs text-charcoal-500 flex items-center justify-between">
          <span>Resting Baseline:</span>
          <span className="font-medium text-charcoal-700">{baseline.resting_hr_bpm} BPM</span>
        </div>
      </div>

      {/* 2. SpO2 Card */}
      <div className="card-soft p-5 flex flex-col justify-between relative group hover:border-clay-300 transition-colors">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5">
              <Droplet className="w-4 h-4 text-sage-500" />
              Blood Oxygen (SpO₂)
            </span>
            {renderBadge(spo2.state, spo2.status_label)}
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-serif font-medium tracking-tight text-charcoal-900">
              {spo2.value !== null ? `${spo2.value}%` : '—'}
            </span>
          </div>
        </div>
        <div className="pt-3 border-t border-oat-200 text-xs text-charcoal-500 flex items-center justify-between">
          <span>Usual SpO₂:</span>
          <span className="font-medium text-charcoal-700">{baseline.usual_spo2_percent}%</span>
        </div>
      </div>

      {/* 3. Movement / Activity Card */}
      <div className="card-soft p-5 flex flex-col justify-between relative group hover:border-clay-300 transition-colors">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-charcoal-600" />
              Movement / Activity
            </span>
            {renderBadge(activity.state, activity.status_label)}
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-serif font-medium tracking-tight text-charcoal-900">
              {activity.value !== null ? activity.value : '—'}
            </span>
            <span className="text-xs font-sans text-charcoal-500 font-medium">{activity.unit}</span>
          </div>
        </div>
        <div className="pt-3 border-t border-oat-200 text-xs text-charcoal-500 flex items-center justify-between">
          <span>Sensor Source:</span>
          <span className="font-medium text-charcoal-700">
            {activity.state === 'live_experimental' ? 'MPU6050 3-Axis' : 'Telemetry Record'}
          </span>
        </div>
      </div>

      {/* 4. Sleep Duration Card */}
      <div className="card-soft p-5 flex flex-col justify-between relative group hover:border-clay-300 transition-colors">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider flex items-center gap-1.5">
              <Moon className="w-4 h-4 text-charcoal-600" />
              Sleep Duration
            </span>
            {renderBadge(sleep_duration.state, sleep_duration.status_label)}
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-serif font-medium tracking-tight text-charcoal-900">
              {sleep_duration.value !== null ? sleep_duration.value : '—'}
            </span>
            <span className="text-xs font-sans text-charcoal-500 font-medium">hours</span>
          </div>
        </div>
        <div className="pt-3 border-t border-oat-200 text-xs text-charcoal-500 flex items-center justify-between">
          <span>Usual Baseline:</span>
          <span className="font-medium text-charcoal-700">{baseline.usual_sleep_hours} hrs</span>
        </div>
      </div>
    </div>
  );
};
