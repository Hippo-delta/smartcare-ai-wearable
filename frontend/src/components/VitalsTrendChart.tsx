import React, { useState, useMemo } from 'react';
import { VitalPoint, AnomalyFlag } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { Calendar, Heart, Info } from 'lucide-react';

interface VitalsTrendChartProps {
  vitals: VitalPoint[];
  anomalies: AnomalyFlag[];
  restingHrBaseline: number;
  patientId: string;
}

export const VitalsTrendChart: React.FC<VitalsTrendChartProps> = ({
  vitals,
  anomalies,
  restingHrBaseline,
  patientId
}) => {
  const [timeRange, setTimeRange] = useState<'24h' | '7d'>('24h');

  // Filter vitals based on range
  const filteredData = useMemo(() => {
    if (!vitals || vitals.length === 0) return [];
    // 24h = 48 points (at 30-min intervals)
    return timeRange === '24h' ? vitals.slice(-48) : vitals;
  }, [vitals, timeRange]);

  // Map anomaly timestamps for easy lookup
  const anomalyMap = useMemo(() => {
    const set = new Set<string>();
    anomalies.forEach((a) => set.add(a.timestamp));
    return set;
  }, [anomalies]);

  const chartData = useMemo(() => {
    return filteredData.map((d) => {
      const dateObj = new Date(d.timestamp);
      const timeStr = isNaN(dateObj.getTime())
        ? d.timestamp.slice(11, 16)
        : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const dayStr = isNaN(dateObj.getTime())
        ? d.timestamp.slice(5, 10)
        : dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' });

      return {
        timestamp: d.timestamp,
        timeLabel: timeRange === '24h' ? timeStr : `${dayStr} ${timeStr}`,
        heart_rate: d.heart_rate_bpm,
        spo2: d.spo2_percent,
        isAnomaly: anomalyMap.has(d.timestamp),
        sleepState: d.sleep_state
      };
    });
  }, [filteredData, timeRange, anomalyMap]);

  return (
    <div className="card-soft p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-clay-500" />
            <h2 className="font-serif text-lg font-medium text-charcoal-900 tracking-tight">
              Heart Rate Telemetry Trend
            </h2>
          </div>
          <p className="text-xs text-charcoal-500 mt-0.5">
            Wearable photoplethysmography sensor readings (BPM) relative to resting baseline
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex items-center gap-1 bg-oat-200/80 p-1 rounded-lg border border-oat-300 text-xs font-medium">
          <button
            onClick={() => setTimeRange('24h')}
            className={`px-3 py-1 rounded-md transition-colors ${
              timeRange === '24h' ? 'bg-white text-charcoal-900 shadow-2xs' : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            Last 24 Hours
          </button>
          <button
            onClick={() => setTimeRange('7d')}
            className={`px-3 py-1 rounded-md transition-colors ${
              timeRange === '7d' ? 'bg-white text-charcoal-900 shadow-2xs' : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            7-Day History
          </button>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-charcoal-400 text-xs italic">
          No telemetry readings available for {patientId}.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="hrGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B9785E" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#B9785E" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECE6DC" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 11, fill: '#7C7774' }}
                stroke="#D5CBB9"
                tickLine={false}
                interval={timeRange === '24h' ? 5 : 40}
              />
              <YAxis
                domain={['dataMin - 5', 'dataMax + 5']}
                tick={{ fontSize: 11, fill: '#7C7774' }}
                stroke="#D5CBB9"
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white/95 backdrop-blur border border-oat-300 p-3 rounded-lg shadow-md text-xs space-y-1">
                        <p className="font-semibold text-charcoal-800">{data.timeLabel}</p>
                        <p className="text-clay-600 font-medium">
                          Pulse: <span className="font-bold">{data.heart_rate} BPM</span>
                        </p>
                        {data.spo2 && (
                          <p className="text-sage-600">
                            SpO₂: <span>{data.spo2}%</span>
                          </p>
                        )}
                        <p className="text-[11px] text-charcoal-500 capitalize">
                          State: {data.sleepState || 'recorded'}
                        </p>
                        {data.isAnomaly && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                            Flagged Anomaly Candidate
                          </span>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine
                y={restingHrBaseline}
                stroke="#7F8E77"
                strokeDasharray="4 4"
                label={{
                  value: `Resting Baseline (${restingHrBaseline} BPM)`,
                  fill: '#7F8E77',
                  fontSize: 10,
                  position: 'insideBottomRight'
                }}
              />
              <Area
                type="monotone"
                dataKey="heart_rate"
                stroke="#B9785E"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#hrGradient)"
                dot={(props: any) => {
                  if (props.payload.isAnomaly) {
                    return (
                      <circle
                        key={props.index}
                        cx={props.cx}
                        cy={props.cy}
                        r={4}
                        fill="#D97706"
                        stroke="#FFF"
                        strokeWidth={1.5}
                      />
                    );
                  }
                  return <React.Fragment key={props.index} />;
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-oat-200 flex flex-wrap items-center justify-between text-[11px] text-charcoal-500 gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-clay-500 inline-block" /> Heart Rate (BPM)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-sage-500 border-b border-dashed inline-block" /> Baseline
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-600 inline-block" /> Flagged Outlier
          </span>
        </div>
        <span className="italic">
          Synthetic sensor data stream &bull; Optical sample rate: 30-min aggregate
        </span>
      </div>
    </div>
  );
};
