import React, { useState, useEffect } from 'react';
import { Server, HardDrive, Network, CheckCircle, Activity, ShieldCheck, Database, RefreshCw, Zap, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '../services/api';

export default function ClusterMonitoring() {
  const [clusterData, setClusterData] = useState({
    overall_health: 'CHECKING',
    daemons: [
      { name: 'NameNode', host: 'localhost', port: 9870, status: 'Checking...', role: 'HDFS Metadata Master' },
      { name: 'DataNode', host: 'localhost', port: 9864, status: 'Checking...', role: 'Local Block Storage Daemon' },
      { name: 'ResourceManager', host: 'localhost', port: 8088, status: 'Checking...', role: 'YARN Core Job Scheduler' },
      { name: 'NodeManager', host: 'localhost', port: 8042, status: 'Checking...', role: 'Local Container Executor' },
      { name: 'SecondaryNameNode', host: 'localhost', port: 9868, status: 'Checking...', role: 'FSImage Checkpointer' }
    ],
    storage: { total: '500 GB', used: '0 GB', free: '500 GB', percentUsed: 0 },
    yarn: { totalMemory: '8 GB', usedMemory: '0 GB', totalVCores: 4, allocatedVCores: 0, runningApps: 0 }
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState('Just now');
  const [testResult, setTestResult] = useState(null);
  const [isLiveBackend, setIsLiveBackend] = useState(false);

  const fetchStatus = async () => {
    setIsRefreshing(true);
    try {
      const res = await api.getClusterStatus();
      if (res && res.daemons && !res.isOffline) {
        setClusterData(res);
        setIsLiveBackend(true);
      } else {
        setIsLiveBackend(false);
        setClusterData((prev) => ({
          ...prev,
          overall_health: 'OFFLINE',
          daemons: prev.daemons.map((d) => ({ ...d, status: 'Offline / Unreachable' }))
        }));
      }
    } catch (e) {
      setIsLiveBackend(false);
    } finally {
      setIsRefreshing(false);
      setLastRefreshed(new Date().toLocaleTimeString());
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleTestDaemons = async () => {
    setTestResult({ status: 'testing' });
    try {
      const res = await api.checkHadoopHealth();
      if (res && res.success && res.all_daemons_running) {
        setTestResult({
          status: 'pass',
          msg: `All ${res.active_daemons?.length || 5} Hadoop daemons responding via JPS.`,
        });
      } else if (res && res.success) {
        setTestResult({
          status: 'warn',
          msg: `Degraded state: Only ${res.active_daemons?.length || 0}/5 daemons detected.`,
        });
      } else {
        setTestResult({
          status: 'fail',
          msg: res?.error || 'Unable to reach Hadoop services.',
        });
      }
    } catch (e) {
      setTestResult({
        status: 'fail',
        msg: 'Connection to backend health endpoint failed.',
      });
    } finally {
      setTimeout(() => setTestResult(null), 5000);
    }
  };

  const { daemons, storage, yarn, overall_health } = clusterData;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Real Live vs Offline Status Banner */}
      <div className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ${
        isLiveBackend && overall_health === 'HEALTHY'
          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
          : isLiveBackend
          ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
          : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
      }`}>
        <div className="flex items-center space-x-2">
          <span>{isLiveBackend && overall_health === 'HEALTHY' ? '🟢' : isLiveBackend ? '⚠️' : '🔴'}</span>
          <span>
            {isLiveBackend ? (
              <strong>Live Hadoop Telemetry Connected:</strong>
            ) : (
              <strong>Backend Offline / Unreachable:</strong>
            )}{' '}
            {isLiveBackend 
              ? 'Telemetry queried directly from NameNode, DataNode, and YARN via FastAPI backend.' 
              : 'Cannot connect to http://localhost:8000/api. Start the backend in Ubuntu to query cluster state.'}
          </span>
        </div>
        <span className="font-mono text-[10px] bg-white/10 px-2.5 py-0.5 rounded shrink-0">
          {isLiveBackend ? 'LIVE HADOOP 3.3.6' : 'OFFLINE'}
        </span>
      </div>

      {/* Header with Title and Refresh Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Hadoop Cluster Monitoring</h2>
          <p className="text-sm text-text-secondary mt-1">
            Real-time health, daemon status, HDFS storage, and YARN resource management.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleTestDaemons}
            disabled={testResult?.status === 'testing'}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-[#0D1320] border border-border-subtle hover:bg-white/5 text-xs text-text-secondary hover:text-white transition-colors"
          >
            <Zap size={14} className="text-amber-400" />
            <span>{testResult?.status === 'testing' ? 'Testing Daemons Ping...' : 'Test Daemons Ping'}</span>
          </button>

          <button
            onClick={fetchStatus}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-card border border-border-subtle hover:bg-white/5 text-xs text-text-secondary hover:text-white transition-colors"
            title="Refresh cluster telemetry"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-indigo-400' : ''} />
            <span>Refresh ({lastRefreshed})</span>
          </button>
        </div>
      </div>

      {/* Test feedback alert */}
      {testResult && testResult.status !== 'testing' && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between animate-in fade-in duration-200 ${
          testResult.status === 'pass'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : testResult.status === 'warn'
            ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          <span>{testResult.msg}</span>
          <span className="font-semibold text-[10px] uppercase">{testResult.status}</span>
        </div>
      )}

      {/* SECTION 1: Cluster Daemons & Service Health */}
      <div className="rounded-2xl bg-card border border-border-subtle p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Server size={18} className="text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Cluster Daemons & Service Health</h3>
          </div>
          <span className={`text-xs font-semibold flex items-center ${
            overall_health === 'HEALTHY' ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            {overall_health === 'HEALTHY' ? (
              <><ShieldCheck size={14} className="mr-1" /> All Daemons Running</>
            ) : (
              <><AlertTriangle size={14} className="mr-1" /> {overall_health || 'OFFLINE'}</>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {daemons.map((d) => (
            <div key={d.name} className="p-4 rounded-xl bg-background border border-border-subtle flex flex-col justify-between space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white tracking-tight">{d.name}</h4>
                  <p className="text-[11px] text-text-muted mt-0.5">{d.role}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  d.status === 'RUNNING' || d.status === 'Running'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  {d.status}
                </span>
              </div>

              <div className="pt-2 border-t border-border-subtle/50 text-[11px] space-y-1">
                <div className="flex justify-between text-text-muted">
                  <span>Host Endpoint:</span>
                  <span className="font-mono text-cyan-400">{d.host}:{d.port}</span>
                </div>
                {d.uptime && (
                  <div className="flex justify-between text-text-muted">
                    <span>Daemon Uptime:</span>
                    <span className="text-slate-300 font-medium">{d.uptime}</span>
                  </div>
                )}
                {d.active && (
                  <div className="flex justify-between text-text-muted">
                    <span>Active Containers/Nodes:</span>
                    <span className="text-slate-300 font-medium">{d.active}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: HDFS Storage & YARN Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* HDFS Storage Capacity */}
        <div className="rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
          <div className="flex items-center space-x-2">
            <HardDrive size={18} className="text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">HDFS Storage Capacity</h3>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Storage Utilization</span>
              <span className="font-mono text-white font-semibold">
                {storage?.used || '0 GB'} / {storage?.total || '500 GB'} ({storage?.percentUsed || 0}%)
              </span>
            </div>
            <div className="h-2.5 bg-background rounded-full overflow-hidden p-0.5 border border-border-subtle">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-500"
                style={{ width: `${Math.max(storage?.percentUsed || 0, 1)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted">Remaining Storage</span>
              <p className="font-semibold text-emerald-400 mt-0.5">{storage?.free || '500 GB'}</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted">User HDFS Path</span>
              <p className="font-mono text-slate-300 text-[11px] mt-0.5 truncate">/user/abhijit</p>
            </div>
          </div>
        </div>

        {/* YARN Cluster Resources */}
        <div className="rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
          <div className="flex items-center space-x-2">
            <Network size={18} className="text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">YARN Cluster Resources</h3>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted">Allocated Memory</span>
              <p className="font-semibold text-white mt-0.5">{yarn?.usedMemory || '0 GB'} / {yarn?.totalMemory || '8 GB'}</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted">Virtual Cores</span>
              <p className="font-semibold text-white mt-0.5">{yarn?.allocatedVCores || 0} / {yarn?.totalVCores || 4} vCores</p>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border-subtle">
              <span className="text-[10px] text-text-muted">Running Apps</span>
              <p className="font-semibold text-cyan-400 mt-0.5">{yarn?.runningApps || 0} Active</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border-subtle text-xs flex justify-between items-center">
            <span className="text-text-muted">Cluster Scheduler Type:</span>
            <span className="font-mono text-indigo-400 font-semibold">CapacityScheduler (Single-Node)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
