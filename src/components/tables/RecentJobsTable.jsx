import React, { useState } from 'react';
import { Eye, Download, Search, RefreshCw, Layers } from 'lucide-react';
import { api } from '../../services/api';

export default function RecentJobsTable({ jobs, onViewDetails, onRefresh }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    if (onRefresh) {
      await onRefresh();
    }
    setTimeout(() => {
      setIsRefreshing(false);
    }, 400);
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = 
      job.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.datasetName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            ✓ Completed
          </span>
        );
      case 'Running':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse mr-1.5"></span>
            Running
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            ✕ Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Queued
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl bg-card border border-border-subtle p-5">
      {/* Table Top Controls matching screenshot */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5">
        <div className="flex items-center space-x-2">
          <Layers size={18} className="text-indigo-400" />
          <h3 className="text-sm font-semibold text-white tracking-wide">Recent Processing Jobs</h3>
          <span className="text-xs text-text-muted font-mono font-medium">({filteredJobs.length})</span>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0D1320] border border-border-subtle rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* Status Dropdown Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0D1320] border border-border-subtle rounded-xl px-3 py-1.5 text-xs text-text-secondary focus:outline-none focus:border-primary cursor-pointer transition-colors"
          >
            <option value="All">All Status</option>
            <option value="Completed">Completed</option>
            <option value="Running">Running</option>
            <option value="Failed">Failed</option>
          </select>

          {/* Refresh Action */}
          <button 
            onClick={handleRefresh}
            className="p-1.5 rounded-xl border border-border-subtle bg-[#0D1320] text-text-muted hover:text-white transition-colors"
            title="Refresh job records"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-indigo-400' : ''} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle text-text-muted font-medium">
              <th className="py-3 px-3">Job ID</th>
              <th className="py-3 px-3">Dataset Name</th>
              <th className="py-3 px-3">Input Size</th>
              <th className="py-3 px-3">Total Words</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Processing Time</th>
              <th className="py-3 px-3">Completed At</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {filteredJobs.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-10 text-text-muted space-y-2">
                  <p>No matching jobs found for "{searchTerm}"</p>
                  {(searchTerm || statusFilter !== 'All') && (
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setStatusFilter('All');
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-semibold hover:bg-indigo-600/30 transition-colors"
                    >
                      Reset Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredJobs.map((job) => (
                <tr key={job.id} className="hover:bg-white/[0.02] transition-colors">
                  <td 
                    className="py-3 px-3 font-mono text-cyan-400 font-semibold cursor-pointer hover:underline" 
                    onClick={() => onViewDetails(job)}
                    title="View job telemetry details"
                  >
                    {job.id}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-200">{job.datasetName}</td>
                  <td className="py-3 px-3 text-text-muted">{job.inputSize}</td>
                  <td className="py-3 px-3 text-slate-200 font-medium">
                    {job.status === 'Running' || job.status === 'Queued' ? (
                      <span className="text-sky-400 font-medium italic">Processing...</span>
                    ) : (
                      (job.totalWords || 0).toLocaleString()
                    )}
                  </td>
                  <td className="py-3 px-3">{getStatusBadge(job.status)}</td>
                  <td className="py-3 px-3 text-text-muted">{job.processingTime}</td>
                  <td className="py-3 px-3 text-text-muted">{job.completedAt}</td>
                  <td className="py-3 px-3 text-right space-x-2">
                    <button
                      onClick={() => onViewDetails(job)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors"
                      title="View Job Telemetry"
                    >
                      <Eye size={15} />
                    </button>
                    {job.status === 'Completed' ? (
                      <a
                        href={api.getExportCSVUrl(job.id)}
                        download={`${job.id}_word_frequency.csv`}
                        className="inline-block p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors"
                        title="Export Real Word Count CSV"
                      >
                        <Download size={15} />
                      </a>
                    ) : (
                      <button
                        disabled
                        className="p-1.5 rounded-lg text-text-muted/30 cursor-not-allowed"
                        title="Results available once job completes"
                      >
                        <Download size={15} />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
