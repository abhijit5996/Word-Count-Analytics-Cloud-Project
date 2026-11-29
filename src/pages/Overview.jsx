import React, { useState, useEffect } from 'react';
import HeroBanner from '../components/dashboard/HeroBanner';
import KPICards from '../components/dashboard/KPICards';
import ActivityChart from '../components/charts/ActivityChart';
import DistributionDonut from '../components/charts/DistributionDonut';
import TopWordsChart from '../components/charts/TopWordsChart';
import RecentJobsTable from '../components/tables/RecentJobsTable';
import { useJobs } from '../context/JobContext';
import { api } from '../services/api';
import { AlertCircle } from 'lucide-react';

export default function Overview() {
  const { jobs, setSelectedJob, fetchJobs } = useJobs();
  const [isOffline, setIsOffline] = useState(false);
  const [kpis, setKpis] = useState([
    {
      id: 'files-processed',
      title: 'Total Files Processed',
      value: '0',
      subtitle: 'Completed MapReduce jobs',
      color: '#8B5CF6',
      icon: 'Files',
    },
    {
      id: 'words-processed',
      title: 'Total Words Processed',
      value: '0',
      subtitle: 'Across all processed datasets',
      color: '#06B6D4',
      icon: 'Type',
    },
    {
      id: 'unique-words',
      title: 'Unique Words',
      value: '0',
      subtitle: 'Unique vocabulary detected',
      color: '#10B981',
      icon: 'Hash',
    },
    {
      id: 'successful-jobs',
      title: 'Successful Jobs',
      value: '0.0%',
      subtitle: 'Job execution success rate',
      color: '#22C55E',
      icon: 'CheckCircle',
    },
  ]);

  const loadLiveData = async () => {
    try {
      const overview = await api.getAnalyticsOverview();
      if (overview && overview.success) {
        setIsOffline(false);
        setKpis([
          {
            id: 'files-processed',
            title: 'Total Files Processed',
            value: String(overview.total_files_processed),
            change: overview.total_files_processed > 0 ? `${overview.total_files_processed} files verified` : undefined,
            subtitle: overview.total_files_processed === 0 ? 'No files processed yet' : undefined,
            trend: 'up',
            color: '#8B5CF6',
            icon: 'Files',
          },
          {
            id: 'words-processed',
            title: 'Total Words Processed',
            value: overview.total_words_processed >= 1000000 
              ? `${(overview.total_words_processed / 1000000).toFixed(2)}M` 
              : overview.total_words_processed.toLocaleString(),
            subtitle: 'Across all processed datasets',
            color: '#06B6D4',
            icon: 'Type',
          },
          {
            id: 'unique-words',
            title: 'Unique Words',
            value: overview.unique_words.toLocaleString(),
            subtitle: 'Unique vocabulary detected',
            color: '#10B981',
            icon: 'Hash',
          },
          {
            id: 'successful-jobs',
            title: 'Successful Jobs',
            value: `${overview.success_rate}%`,
            subtitle: `${overview.successful_jobs}/${overview.successful_jobs + overview.failed_jobs} completed`,
            color: '#22C55E',
            icon: 'CheckCircle',
          },
        ]);
      } else if (overview && overview.isOffline) {
        setIsOffline(true);
      }
    } catch (e) {
      setIsOffline(true);
    }
  };

  useEffect(() => {
    loadLiveData();
  }, []);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Offline Alert Banner if backend is not reachable */}
      {isOffline && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle size={16} className="text-amber-400 shrink-0" />
            <span>
              <strong>FastAPI Backend Offline:</strong> The dashboard cannot connect to <code>http://localhost:8000/api</code>. Start the backend in your Ubuntu VM (<code>uvicorn app.main:app</code>) to load real Hadoop cluster analytics.
            </span>
          </div>
          <button
            onClick={loadLiveData}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded text-[11px] font-semibold text-amber-200 transition-colors shrink-0"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 1. Hero Welcome Banner matching screenshot with cyber mascot */}
      <HeroBanner />

      {/* 2. 4 Metric KPI Cards in one row */}
      <KPICards kpis={kpis} />

      {/* 3. Middle Charts Row: Word Processing Activity & Processing Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ActivityChart />
        </div>
        <div className="lg:col-span-1">
          <DistributionDonut />
        </div>
      </div>

      {/* 4. Bottom Row: Top 10 Most Frequent Words & Recent Processing Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <TopWordsChart />
        </div>
        <div className="lg:col-span-2">
          <RecentJobsTable 
            jobs={jobs} 
            onViewDetails={(job) => setSelectedJob(job)} 
            onRefresh={fetchJobs}
          />
        </div>
      </div>
    </div>
  );
}
