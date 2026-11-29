import React, { useState } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Play, Server, Database, Cpu, RefreshCw, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { useJobs } from '../context/JobContext';
import { api } from '../services/api';

export default function FileProcessing() {
  const navigate = useNavigate();
  const { addJob } = useJobs();

  const [file, setFile] = useState(null);
  const [processingState, setProcessingState] = useState('idle'); // 'idle' | 'uploading' | 'processing' | 'completed' | 'failed'
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  const [completedJob, setCompletedJob] = useState(null);
  const [executionMode, setExecutionMode] = useState('detecting'); // 'backend' | 'simulation'

  const validateAndSetFile = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.txt')) {
      setToastMsg('Invalid file type! Please upload a plain text (.txt) file.');
      setToastType('error');
      return;
    }

    if (selectedFile.size === 0) {
      setToastMsg('The selected file is empty. Please choose a valid text corpus.');
      setToastType('error');
      return;
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setToastMsg('File exceeds 50 MB limit for execution.');
      setToastType('error');
      return;
    }

    setFile(selectedFile);
    setProcessingState('idle');
    setProgress(0);
    setLogs([]);
    setCompletedJob(null);
    setToastMsg(`Selected ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`);
    setToastType('info');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleStartProcessing = async () => {
    if (!file) return;

    setProcessingState('uploading');
    setProgress(10);
    setLogs(['[00:01] Connecting to FastAPI backend at http://localhost:8000/api...']);

    try {
      // 1. Upload file to FastAPI backend
      const uploadRes = await api.uploadDataset(file, (progressEvent) => {
        if (progressEvent.total) {
          const pct = Math.round((progressEvent.loaded * 40) / progressEvent.total);
          setProgress(Math.max(10, pct));
        }
      });

      const datasetId = uploadRes.dataset.dataset_id;
      setExecutionMode('backend');
      setProgress(40);
      setLogs((prev) => [
        ...prev,
        `[00:02] Staged file to backend storage (Dataset ID: ${datasetId})`,
        '[00:03] Submitting Hadoop Streaming MapReduce job via YARN...',
      ]);

      // 2. Submit processing job
      setProcessingState('processing');
      const processRes = await api.submitProcessingJob(datasetId);
      const jobId = processRes.job.job_id;

      setLogs((prev) => [
        ...prev,
        `[00:04] Job queued: ${jobId}`,
        `[00:05] Target HDFS output: ${processRes.job.hdfs_output_path}`,
      ]);

      // 3. Poll job status until COMPLETED or FAILED
      let attempts = 0;
      const pollInterval = setInterval(async () => {
        attempts++;
        try {
          const statusRes = await api.getJobStatus(jobId);
          const currentStatus = statusRes.status;

          // Fetch updated logs
          const logRes = await api.getJobLogs(jobId);
          if (logRes.logs) {
            const rawLines = logRes.logs.split('\n').filter((l) => l.trim().length > 0);
            if (rawLines.length > 0) {
              setLogs((prev) => [...prev.slice(0, 4), ...rawLines.slice(-6)]);
            }
          }

          if (currentStatus === 'RUNNING') {
            setProgress(70);
            if (statusRes.yarn_application_id) {
              setLogs((prev) => [
                ...prev,
                `[INFO] YARN Application ID: ${statusRes.yarn_application_id}`,
              ]);
            }
          } else if (currentStatus === 'COMPLETED') {
            clearInterval(pollInterval);
            setProgress(100);
            setProcessingState('completed');

            // Fetch final result
            const resultRes = await api.getJobResult(jobId);
            const finishedRecord = {
              id: jobId,
              datasetName: file.name,
              inputSize: `${(file.size / 1024).toFixed(1)} KB`,
              totalWords: resultRes.total_words || 0,
              status: 'Completed',
              processingTime: `${statusRes.processing_time || 1.2}s`,
              completedAt: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
              uniqueWords: resultRes.unique_words || 0,
              mapperStatus: 'Finished (1/1)',
              reducerStatus: 'Finished (1/1)',
              hdfsPath: processRes.job.hdfs_output_path,
            };

            setCompletedJob(finishedRecord);
            addJob(finishedRecord);

            setToastMsg(`Hadoop MapReduce job ${jobId} finished successfully!`);
            setToastType('success');
          } else if (currentStatus === 'FAILED') {
            clearInterval(pollInterval);
            setProcessingState('failed');
            setToastMsg(`Job failed: ${statusRes.error_message || 'MapReduce error'}`);
            setToastType('error');
            setLogs((prev) => [
              ...prev,
              `[ERROR] Execution failed: ${statusRes.error_message}`,
            ]);
          }

          // Timeout after 90 seconds of polling
          if (attempts > 60) {
            clearInterval(pollInterval);
            setProcessingState('failed');
            setToastMsg('Job polling timed out.');
            setToastType('error');
          }
        } catch (pollErr) {
          console.warn('Error polling job status:', pollErr);
        }
      }, 1500);

    } catch (backendError) {
      console.error('Backend execution error:', backendError);
      setExecutionMode('failed');
      setProcessingState('failed');
      const errorMsg = backendError?.response?.data?.error || backendError?.message || 'Connection to backend failed.';
      setToastMsg(`Execution failed: ${errorMsg}`);
      setToastType('error');
      setLogs((prev) => [
        ...prev,
        `[ERROR] Connection failed: ${errorMsg}`,
        '[ERROR] Unable to complete Hadoop MapReduce execution.',
        'ℹ️ Ensure the FastAPI backend is running inside your Ubuntu VM (`uvicorn app.main:app --host 0.0.0.0 --port 8000`) and port 8000 is accessible.',
      ]);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Notice Banner */}
      <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs flex items-center justify-between">
        <span>
          🚀 <strong>FastAPI + Hadoop Integration:</strong> Uploads are dispatched to FastAPI at{' '}
          <code>http://localhost:8000/api</code> and executed via Hadoop Streaming on YARN.
        </span>
        <span className="font-mono text-[10px] bg-indigo-600/30 px-2 py-0.5 rounded">
          {executionMode === 'backend' ? 'LIVE BACKEND CONNECTED' : 'FASTAPI READY'}
        </span>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Dataset File Processing</h2>
        <p className="text-sm text-text-secondary mt-1">
          Upload your text dataset to process it using Hadoop MapReduce.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Upload & Execution Area (2 Columns) */}
        <div className="md:col-span-2 space-y-5">
          {/* Drag & Drop Area */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-border-subtle hover:border-indigo-500/50 bg-card rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/15 text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <UploadCloud size={28} />
            </div>
            <h3 className="text-base font-semibold text-white mb-1">Upload Your Text Dataset</h3>
            <p className="text-xs text-text-secondary max-w-sm mb-4">
              Drag & drop your <code>.txt</code> dataset here, or click browse to choose from your computer.
            </p>

            <input
              type="file"
              accept=".txt"
              id="file-upload"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  validateAndSetFile(e.target.files[0]);
                }
              }}
            />
            <label
              htmlFor="file-upload"
              className="px-5 py-2.5 rounded-xl bg-card border border-border-subtle hover:bg-white/5 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Browse Files
            </label>

            {/* Selected File Card */}
            {file && (
              <div className="mt-5 w-full p-3.5 rounded-xl bg-background border border-border-subtle flex items-center justify-between">
                <div className="flex items-center space-x-3 truncate">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </div>
                  <div className="text-left truncate">
                    <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                    <p className="text-[10px] text-text-muted">
                      {(file.size / 1024).toFixed(1)} KB • Plain Text File
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => { 
                    setFile(null); 
                    setProcessingState('idle'); 
                    setCompletedJob(null);
                  }}
                  className="p-1 text-text-muted hover:text-rose-400 transition-colors"
                  title="Remove Selected File"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Execution & Live Telemetry Box */}
          {file && (
            <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">Execution Orchestrator</h4>
                  <p className="text-xs text-text-muted">
                    {executionMode === 'backend' ? 'FastAPI + Apache Hadoop Streaming' : 'Hadoop MapReduce Job'}
                  </p>
                </div>
                {processingState === 'idle' && (
                  <button
                    onClick={handleStartProcessing}
                    className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 text-white font-semibold text-xs shadow-glow-purple transition-all"
                  >
                    <Play size={14} />
                    <span>Upload & Process Dataset</span>
                  </button>
                )}
              </div>

              {/* Progress & Logs */}
              {processingState !== 'idle' && (
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-text-secondary flex items-center space-x-2">
                      {processingState !== 'completed' && processingState !== 'failed' && (
                        <RefreshCw size={13} className="animate-spin text-indigo-400" />
                      )}
                      <span className="capitalize">
                        {processingState === 'completed' 
                          ? 'Execution Completed' 
                          : processingState === 'failed'
                          ? 'Execution Failed'
                          : `${processingState} files and executing MapReduce on YARN...`}
                      </span>
                    </span>
                    <span className="text-indigo-400 font-bold">{progress}%</span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-background overflow-hidden p-0.5 border border-border-subtle">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        processingState === 'failed'
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  {/* Terminal Log Console */}
                  <div className="p-4 bg-black/60 rounded-xl font-mono text-[11px] text-slate-300 space-y-1 max-h-48 overflow-y-auto border border-white/5">
                    {logs.map((log, index) => (
                      <p
                        key={index}
                        className={
                          log.startsWith('✓')
                            ? 'text-emerald-400 font-semibold'
                            : log.startsWith('[ERROR]')
                            ? 'text-rose-400 font-semibold'
                            : log.startsWith('⚠️')
                            ? 'text-amber-300'
                            : ''
                        }
                      >
                        {log}
                      </p>
                    ))}
                  </div>

                  {/* Post-execution action */}
                  {completedJob && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => navigate('/history')}
                        className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-card border border-border-subtle hover:border-indigo-500 text-xs font-semibold text-white transition-colors"
                      >
                        <span>View in Processing History</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Informational Configuration Panel (1 Column) */}
        <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-4 h-fit">
          <div className="flex items-center space-x-2">
            <Cpu size={18} className="text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Processing Architecture</h3>
          </div>
          <p className="text-xs text-text-muted">Single-Node Hadoop Streaming parameters.</p>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Processing Algorithm</span>
              <p className="font-semibold text-slate-200 mt-0.5">Word Count (Token Frequency)</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Execution Engine</span>
              <p className="font-semibold text-slate-200 mt-0.5">Apache Hadoop MapReduce 3.3.6</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Distributed Storage</span>
              <p className="font-semibold text-slate-200 mt-0.5">HDFS (/user/abhijit/wordcount)</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Scheduler</span>
              <p className="font-semibold text-slate-200 mt-0.5">YARN CapacityScheduler</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Mapper Script</span>
              <p className="font-mono text-cyan-400 mt-0.5">Python Mapper (mapper.py)</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-semibold">Reducer Script</span>
              <p className="font-mono text-cyan-400 mt-0.5">Python Reducer (reducer.py)</p>
            </div>
          </div>
        </div>
      </div>

      <Toast message={toastMsg} type={toastType} onClose={() => setToastMsg(null)} />
    </div>
  );
}
