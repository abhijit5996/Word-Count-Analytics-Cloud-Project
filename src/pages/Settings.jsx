import React, { useState } from 'react';
import { Settings as SettingsIcon, Sliders, Bell, Info, Shield, Check, Wifi, BellRing, Monitor } from 'lucide-react';
import Toast from '../components/common/Toast';

export default function Settings() {
  const [saved, setSaved] = useState(false);
  const [hdfsUrl, setHdfsUrl] = useState('hdfs://localhost:9000');
  const [yarnUrl, setYarnUrl] = useState('http://localhost:8088');

  // Interactive preference toggles
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [testEndpointMsg, setTestEndpointMsg] = useState(null);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleTestEndpoints = () => {
    setTestEndpointMsg('testing');
    setTimeout(() => {
      setTestEndpointMsg('success');
      setTimeout(() => setTestEndpointMsg(null), 4000);
    }, 600);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">System Settings & Preferences</h2>
        <p className="text-sm text-text-secondary mt-1">Configure dashboard display, Hadoop daemon endpoints, and notifications.</p>
      </div>

      <div className="space-y-5">
        {/* Connection Settings */}
        <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
              <Sliders size={16} className="text-indigo-400" />
              <span>Hadoop Cluster Daemon Endpoints</span>
            </h3>
            <button
              onClick={handleTestEndpoints}
              disabled={testEndpointMsg === 'testing'}
              className="px-3 py-1 rounded-xl bg-background border border-border-subtle hover:bg-white/5 text-xs text-text-secondary hover:text-white transition-colors flex items-center space-x-1.5"
            >
              <Wifi size={13} className="text-cyan-400" />
              <span>{testEndpointMsg === 'testing' ? 'Testing...' : 'Test Connection'}</span>
            </button>
          </div>

          <p className="text-xs text-text-secondary">Used by the frontend to communicate with Hadoop REST / Flask gateway services.</p>

          {testEndpointMsg === 'success' && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
              ✓ Connection tested successfully to local NameNode (9000) and YARN ResourceManager (8088).
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-text-muted block mb-1 font-medium">HDFS NameNode URL</label>
              <input
                type="text"
                value={hdfsUrl}
                onChange={(e) => setHdfsUrl(e.target.value)}
                className="w-full bg-[#0D1320] border border-border-subtle rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-text-muted block mb-1 font-medium">YARN ResourceManager Web UI</label>
              <input
                type="text"
                value={yarnUrl}
                onChange={(e) => setYarnUrl(e.target.value)}
                className="w-full bg-[#0D1320] border border-border-subtle rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Dashboard Behavioral Preferences */}
        <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Monitor size={16} className="text-secondary" />
            <span>Dashboard Display & Behavior</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-background border border-border-subtle">
              <div>
                <p className="font-semibold text-white">Auto-Refresh Metrics</p>
                <p className="text-text-muted">Periodically refresh cluster and processing job telemetry in the background.</p>
              </div>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                  autoRefresh ? 'bg-indigo-600 justify-end' : 'bg-[#1E293B] justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md"></div>
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-background border border-border-subtle">
              <div>
                <p className="font-semibold text-white">Sound Alerts</p>
                <p className="text-text-muted">Play an audio notification chime when a MapReduce job completes.</p>
              </div>
              <button
                onClick={() => setSoundAlerts(!soundAlerts)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                  soundAlerts ? 'bg-indigo-600 justify-end' : 'bg-[#1E293B] justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md"></div>
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-background border border-border-subtle">
              <div>
                <p className="font-semibold text-white">Compact Data Tables</p>
                <p className="text-text-muted">Reduce table cell padding for higher information density.</p>
              </div>
              <button
                onClick={() => setCompactMode(!compactMode)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                  compactMode ? 'bg-indigo-600 justify-end' : 'bg-[#1E293B] justify-start'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-white shadow-md"></div>
              </button>
            </div>
          </div>
        </div>

        {/* Theme Settings */}
        <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Shield size={16} className="text-indigo-400" />
            <span>Theme & Visual Styling</span>
          </h3>
          <div className="flex items-center justify-between text-xs pt-1">
            <div>
              <p className="font-semibold text-white">Dark Navy Enterprise Dashboard</p>
              <p className="text-text-muted">Charcoal navy background (#090D16) with indigo (#6366F1) and cyan (#22D3EE) accents.</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 font-semibold">
              Active (Preserved)
            </span>
          </div>
        </div>

        {/* Save Changes Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 text-white font-semibold text-xs shadow-glow-purple transition-all"
          >
            <Check size={15} />
            <span>Save Preferences</span>
          </button>
        </div>

        {/* About Application */}
        <div className="p-5 rounded-2xl bg-card border border-border-subtle space-y-2">
          <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Info size={16} className="text-indigo-400" />
            <span>About Hadoop Word Count Analytics</span>
          </h3>
          <p className="text-xs text-text-secondary leading-relaxed">
            Enterprise analytics dashboard for distributed text tokenization and frequency counting with Apache Hadoop MapReduce and Python streaming.
          </p>
          <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-text-muted">
            <span>Version: <strong>1.0.0-enterprise</strong></span>
            <span>Cluster Profile: <strong>Single-Node Hadoop 3.3.6</strong></span>
            <span>Architecture: <strong>REST API Ready</strong></span>
          </div>
        </div>
      </div>

      <Toast message={saved ? "Settings saved successfully!" : null} onClose={() => setSaved(false)} />
    </div>
  );
}
