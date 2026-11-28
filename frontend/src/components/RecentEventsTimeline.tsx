import React from 'react';
import { TimelineEvent } from '../types';
import { Calendar, Heart, Moon, AlertTriangle, ShieldAlert } from 'lucide-react';

interface RecentEventsTimelineProps {
  events: TimelineEvent[];
  patientId: string;
}

export const RecentEventsTimeline: React.FC<RecentEventsTimelineProps> = ({ events, patientId }) => {
  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'medical_history':
        return {
          bg: 'bg-charcoal-800 text-white',
          label: 'Historical Clinical Record',
          icon: ShieldAlert
        };
      case 'wearable_observation':
        return {
          bg: 'bg-clay-500 text-white',
          label: 'Wearable Observation',
          icon: Heart
        };
      case 'sleep_pattern':
        return {
          bg: 'bg-sage-600 text-white',
          label: 'Sleep Pattern Summary',
          icon: Moon
        };
      case 'ml_anomaly':
        return {
          bg: 'bg-amber-600 text-white',
          label: 'ML Anomaly Flag',
          icon: AlertTriangle
        };
      default:
        return {
          bg: 'bg-oat-300 text-charcoal-800',
          label: 'Event',
          icon: Calendar
        };
    }
  };

  return (
    <div className="card-soft p-6">
      <div className="border-b border-oat-300 pb-3 mb-4">
        <h2 className="font-serif text-lg font-medium text-charcoal-900 tracking-tight">
          Recent Events &amp; Clinical History Timeline
        </h2>
        <p className="text-xs text-charcoal-500 mt-0.5">
          Chronological record separating past clinician-entered history from wearable sensor observations
        </p>
      </div>

      {events.length === 0 ? (
        <div className="py-6 text-center text-charcoal-400 text-xs italic">
          No events recorded for {patientId}.
        </div>
      ) : (
        <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-oat-300">
          {events.map((e) => {
            const badge = getCategoryBadge(e.category);
            const Icon = badge.icon;
            const dateStr = new Date(e.timestamp).toLocaleString([], {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            const isHistory = e.category === 'medical_history';

            return (
              <div key={e.event_id} className="relative group">
                {/* Node circle */}
                <div
                  className={`absolute -left-[1.8rem] top-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-2xs ${
                    isHistory ? 'bg-charcoal-800 text-white' : 'bg-clay-500 text-white'
                  }`}
                >
                  <Icon className="w-2.5 h-2.5" />
                </div>

                <div
                  className={`p-4 rounded-lg border transition-all ${
                    isHistory
                      ? 'bg-oat-100 border-charcoal-300 border-l-4 border-l-charcoal-700'
                      : 'bg-white border-oat-300 group-hover:border-clay-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded ${badge.bg}`}
                      >
                        {badge.label}
                      </span>
                      <h4 className="text-sm font-semibold text-charcoal-900">{e.title}</h4>
                    </div>
                    <span className="text-[11px] text-charcoal-500 font-mono">{dateStr}</span>
                  </div>

                  <p className="text-xs text-charcoal-700 leading-relaxed mb-2">{e.details}</p>

                  <div className="pt-2 border-t border-oat-200/80 flex flex-wrap items-center justify-between text-[11px] text-charcoal-500">
                    <span>
                      Data Provenance: <strong className="text-charcoal-700">{e.source}</strong>
                    </span>
                    <span className="font-mono text-[10px]">ID: {e.event_id}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
