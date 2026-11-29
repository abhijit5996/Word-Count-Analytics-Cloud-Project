import React from 'react';
import { X, CheckCircle, Clock, Database, Cpu, HardDrive } from 'lucide-react';
import { api } from '../../services/api';

export default function JobDetailsModal({ job, onClose }) {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-card border border-border-subtle rounded-2xl shadow-2xl p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-xl text-text-muted hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
            <Database size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">Job Execution Details</h3>
            <p className="text-xs font-mono text-cyan-400 font-semibold">{job.id}</p>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Dataset Name</span>
            <p className="text-xs font-semibold text-white mt-0.5 truncate">{job.datasetName}</p>
          </div>
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Job Status</span>
            <p className="text-xs font-semibold text-emerald-400 mt-0.5">{job.status}</p>
          </div>
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Input Size</span>
            <p className="text-xs font-semibold text-white mt-0.5">{job.inputSize}</p>
          </div>
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Total Words</span>
            <p className="text-xs font-semibold text-white mt-0.5">{job.totalWords.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Unique Vocabulary</span>
            <p className="text-xs font-semibold text-white mt-0.5">{job.uniqueWords ? job.uniqueWords.toLocaleString() : 'N/A'}</p>
          </div>
          <div className="p-3 bg-background rounded-xl border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Processing Duration</span>
            <p className="text-xs font-semibold text-white mt-0.5">{job.processingTime}</p>
          </div>
        </div>

        {/* MapReduce Telemetry Box */}
        <div className="border border-border-subtle rounded-xl p-4 bg-background/60 mb-6 space-y-3">
          <h4 className="text-xs font-semibold text-white flex items-center space-x-2">
            <Cpu size={14} className="text-indigo-400" />
            <span>MapReduce Stage Telemetry</span>
          </h4>
          <div className="flex justify-between items-center text-xs py-1.5 border-b border-border-subtle">
            <span className="text-text-secondary">Python Mapper Phase:</span>
            <span className="font-mono text-emerald-400 font-semibold">{job.mapperStatus || 'Finished (2/2)'}</span>
          </div>
          <div className="flex justify-between items-center text-xs py-1.5 border-b border-border-subtle">
            <span className="text-text-secondary">Python Reducer Phase:</span>
            <span className="font-mono text-emerald-400 font-semibold">{job.reducerStatus || 'Finished (1/1)'}</span>
          </div>
          <div className="flex justify-between items-center text-xs py-1.5">
            <span className="text-text-secondary">HDFS Storage Target:</span>
            <span className="font-mono text-cyan-400 text-[11px] truncate">{job.hdfsPath || '/user/hadoop/output/wordcount_dataset'}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end space-x-3">
          {job.status === 'Completed' ? (
            <a
              href={api.getExportCSVUrl(job.id)}
              download={`${job.id}_word_frequency.csv`}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 text-white font-semibold text-xs shadow-glow-purple transition-all"
            >
              Export Word Count (CSV)
            </a>
          ) : (
            <button
              disabled
              className="px-4 py-2 rounded-xl bg-white/5 text-text-muted/40 font-semibold text-xs cursor-not-allowed"
            >
              Export Unavailable ({job.status})
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-card hover:bg-white/5 border border-border-subtle text-text-secondary text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
