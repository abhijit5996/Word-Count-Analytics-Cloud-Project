import React, { useState, useEffect } from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { api } from '../../services/api';

export default function ActivityChart({ refreshTrigger }) {
  const [range, setRange] = useState('7 Days');
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchActivity() {
      setIsLoading(true);
      try {
        const res = await api.getProcessingActivity(range);
        if (res && res.data && res.data.length > 0) {
          setData(res.data);
        } else {
          // Default timeline range with 0 words if no jobs processed
          const now = new Date();
          const daysCount = range === '90 Days' ? 90 : range === '30 Days' ? 30 : 7;
          const fallback = [];
          for (let i = daysCount - 1; i >= 0; i--) {
            const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            fallback.push({
              date: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
              words: 0
            });
          }
          setData(fallback);
        }
      } catch (e) {
        setData([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchActivity();
  }, [range, refreshTrigger]);

  const totalWordsInRange = data.reduce((acc, curr) => acc + (curr.words || 0), 0);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0D1526] border border-indigo-500/30 rounded-xl p-3 shadow-2xl text-xs backdrop-blur-md">
          <p className="font-semibold text-slate-200">{label}</p>
          <p className="text-indigo-400 font-semibold mt-1 flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block"></span>
            <span>Words Processed: {payload[0].value.toLocaleString()}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between">
      {/* Header matching visual reference */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <BarChart3 size={18} className="text-indigo-400" />
          <h3 className="text-sm font-semibold text-white tracking-wide">Word Processing Activity</h3>
        </div>

        {/* Date Selector Pills */}
        <div className="flex items-center bg-[#090D16] p-1 rounded-xl border border-border-subtle">
          {['7 Days', '30 Days', '90 Days'].map((item) => (
            <button
              key={item}
              onClick={() => setRange(item)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                range === item
                  ? 'bg-indigo-600 text-white shadow-glow-purple'
                  : 'text-text-muted hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="h-64 w-full mt-2 relative">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : totalWordsInRange === 0 && data.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-text-muted text-xs">
            <p>No processing activity recorded in this period.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="activityGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818CF8" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                stroke="#475569"
                tick={{ fill: '#64748B', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#475569"
                tick={{ fill: '#64748B', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => {
                  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                  if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
                  return value;
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="words"
                stroke="#818CF8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#activityGlow)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
