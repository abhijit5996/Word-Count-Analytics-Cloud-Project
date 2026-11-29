import React, { useState, useEffect } from 'react';
import RecentJobsTable from '../components/tables/RecentJobsTable';
import { useJobs } from '../context/JobContext';
import { Clock, CheckCircle, AlertCircle, HardDrive, Download, RefreshCw } from 'lucide-react';
import { exportToCSV } from '../utils/exportCSV';
import { api } from '../services/api';

export default function ProcessingHistory() {
  const { jobs, setJobs, setSelectedJob, fetchJobs } = useJobs();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const fetchHistory = async () => {
    setIsRefreshing(true);
    try {
      const res = await api.getJobs({ limit: 50 });
      if (res && res.jobs) {
        setIsOffline(false);
        const mappedJobs = res.jobs.map((j) => ({
          id: j.job_id,
          datasetName: j.dataset_name,
          inputSize: 'HDFS Staged',
          totalWords: j.total_words || 0,
          status: j.status === 'COMPLETED' ? 'Completed' : j.status === 'RUNNING' ? 'Running' : j.status === 'FAILED' ? 'Failed' : 'Queued',
          processingTime: `${j.processing_time || 0}s`,
          completedAt: j.completed_at ? new Date(j.completed_at).toLocaleString() : '—',
          uniqueWords: j.unique_words || 0,
          mapperStatus: j.status === 'COMPLETED' ? 'Finished (1/1)' : j.status === 'FAILED' ? 'Failed' : 'In Progress',
          reducerStatus: j.status === 'COMPLETED' ? 'Finished (1/1)' : j.status === 'FAILED' ? 'Failed' : 'Pending',
          hdfsPath: j.hdfs_output_path,
        }));
        setJobs(mappedJobs);
      } else if (res && res.isOffline) {
        setIsOffline(true);
      }
    } catch (e) {
      setIsOffline(true);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const totalJobs = jobs.length;
  const completedJobs = jobs.filter((j) => j.status === 'Completed').length;
  const failedJobs = jobs.filter((j) => j.status === 'Failed').length;
  const successRate = totalJobs > 0 ? ((completedJobs / totalJobs) * 100).toFixed(1) : '0.0';

  const completedDurations = jobs
    .filter((j) => j.status === 'Completed' && parseFloat(j.processingTime))
    .map((j) => parseFloat(j.processingTime));
  const avgDurationSec = completedDurations.length > 0 
    ? (completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length).toFixed(1) 
    : 0;
  const avgDurationDisplay = avgDurationSec > 0 ? `${avgDurationSec}s` : '—';

  const handleExportAllJobs = () => {
    if (jobs.length === 0) return;
    const exportData = jobs.map((j) => ({
      word: `${j.id} (${j.datasetName})`,
      count: j.totalWords,
      percentage: j.status,
    }));
    exportToCSV(exportData, 'hadoop_job_execution_history.csv');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {isOffline && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
          <span>
            <strong>Backend Offline:</strong> Historical records cannot be synced with SQLite. Verify that the FastAPI backend is listening at <code>http://localhost:8000</code>.
          </span>
          <button
            onClick={fetchHistory}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded text-[11px] font-semibold text-amber-200 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Processing History & Audit Log</h2>
          <p className="text-sm text-text-secondary mt-1">
            Historical record of actual distributed MapReduce execution jobs on the cluster.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchHistory}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-card border border-border-subtle hover:bg-white/5 text-text-secondary hover:text-white text-xs transition-colors"
            title="Refresh history"
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-indigo-400' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleExportAllJobs}
            disabled={jobs.length === 0}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-card border border-border-subtle hover:bg-white/5 disabled:opacity-40 text-white font-medium text-xs transition-colors shadow-sm"
          >
            <Download size={14} className="text-indigo-400" />
            <span>Export Jobs Log (CSV)</span>
          </button>
        </div>
      </div>

      {/* Historical Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border-subtle flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <span className="text-[10px] text-text-muted uppercase font-semibold">Total Jobs Logged</span>
            <p className="text-xl font-bold text-white">{totalJobs}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border-subtle flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle size={20} />
          </div>
          <div>
            <span className="text-[10px] text-text-muted uppercase font-semibold">Successful Jobs</span>
            <p className="text-xl font-bold text-emerald-400">{completedJobs} ({successRate}%)</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border-subtle flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
            <AlertCircle size={20} />
          </div>
          <div>
            <span className="text-[10px] text-text-muted uppercase font-semibold">Failed Jobs</span>
            <p className="text-xl font-bold text-rose-400">{failedJobs}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border-subtle flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
            <HardDrive size={20} />
          </div>
          <div>
            <span className="text-[10px] text-text-muted uppercase font-semibold">Avg Processing Time</span>
            <p className="text-xl font-bold text-cyan-400">{avgDurationDisplay}</p>
          </div>
        </div>
      </div>

      {/* Main Jobs Table */}
      <RecentJobsTable 
        jobs={jobs} 
        onViewDetails={(job) => setSelectedJob(job)} 
        onRefresh={fetchHistory}
      />
    </div>
  );
}
