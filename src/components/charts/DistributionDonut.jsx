import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { api } from '../../services/api';

export default function DistributionDonut({ refreshTrigger }) {
  const [distribution, setDistribution] = useState([
    { name: 'Successful', count: 0, percentage: 0, color: '#10B981' },
    { name: 'Failed', count: 0, percentage: 0, color: '#EF4444' },
    { name: 'Running', count: 0, percentage: 0, color: '#06B6D4' }
  ]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDistribution() {
      setIsLoading(true);
      try {
        const res = await api.getDistribution();
        if (res && res.success && res.distribution) {
          setDistribution(res.distribution);
          setTotalJobs(res.total_jobs || 0);
        } else {
          setTotalJobs(0);
        }
      } catch (e) {
        setTotalJobs(0);
      } finally {
        setIsLoading(false);
      }
    }
    fetchDistribution();
  }, [refreshTrigger]);

  const chartData = totalJobs > 0 
    ? distribution.filter(d => d.count > 0) 
    : [{ name: 'No Jobs', count: 1, color: '#1E293B' }];

  return (
    <div className="rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between">
      <div className="flex items-center space-x-2 mb-4">
        <PieIcon size={18} className="text-secondary" />
        <h3 className="text-sm font-semibold text-white tracking-wide">Processing Distribution</h3>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around h-64">
        {/* Donut Chart Container with Center Text */}
        <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={78}
                paddingAngle={totalJobs > 0 ? 4 : 0}
                dataKey="count"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="#121B2B" strokeWidth={3} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
            <span className="text-2xl font-bold text-white tracking-tight">{totalJobs}</span>
            <span className="text-xs text-text-muted font-medium">Jobs</span>
          </div>
        </div>

        {/* Legend matching screenshot */}
        <div className="space-y-3 mt-4 sm:mt-0 pr-2">
          {distribution.map((item) => (
            <div key={item.name} className="flex items-center space-x-2.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
              <span className="text-text-secondary w-20">{item.name}</span>
              <span className="font-semibold text-white">
                {item.count} <span className="text-text-muted font-normal">({item.percentage}%)</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
