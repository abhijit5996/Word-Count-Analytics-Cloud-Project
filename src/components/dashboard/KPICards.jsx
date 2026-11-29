import React from 'react';
import { Files, Type, Hash, CheckCircle, ArrowUp } from 'lucide-react';

const iconMap = {
  Files: Files,
  Type: Type,
  Hash: Hash,
  CheckCircle: CheckCircle
};

export default function KPICards({ kpis }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => {
        const IconComponent = iconMap[kpi.icon] || Files;

        return (
          <div
            key={kpi.id}
            className="relative overflow-hidden rounded-2xl bg-card border border-border-subtle p-5 hover:border-white/20 hover:shadow-card transition-all duration-300 group"
          >
            <div className="flex items-start justify-between">
              {/* Rounded Square Icon Badge */}
              <div 
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${kpi.color}15`, color: kpi.color }}
              >
                <IconComponent size={22} />
              </div>

              {/* Sparkline wave decoration matching screenshot */}
              <svg width="60" height="28" viewBox="0 0 60 28" fill="none">
                <path
                  d="M2 20C12 10 22 25 32 14C42 3 50 18 58 6"
                  stroke={kpi.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="mt-4">
              <span className="text-xs font-medium text-text-secondary tracking-wide">
                {kpi.title}
              </span>
              <div className="text-2xl font-bold text-white mt-1 tracking-tight">
                {kpi.value}
              </div>

              {/* Trend / Subtitle */}
              <div className="mt-2 text-xs flex items-center space-x-1">
                {kpi.change ? (
                  <span className="text-emerald-400 font-medium flex items-center">
                    <ArrowUp size={12} className="mr-0.5" />
                    {kpi.change}
                  </span>
                ) : (
                  <span className="text-text-muted">{kpi.subtitle}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
