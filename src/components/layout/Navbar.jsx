import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Bell, 
  ChevronDown, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  X, 
  ExternalLink, 
  Wifi, 
  User, 
  Settings as SettingsIcon, 
  LogOut, 
  Database,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useJobs } from '../../context/JobContext';
import { api } from '../../services/api';

export default function Navbar({ pageTitle = "Overview", breadcrumbs = ["Home", "Overview"] }) {
  const navigate = useNavigate();
  const { jobs, setSelectedJob, notifications, unreadCount, markAllNotificationsAsRead, clearNotification } = useJobs();

  // Dropdown & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isClusterOpen, setIsClusterOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [pingStatus, setPingStatus] = useState(null);
  const [clusterState, setClusterState] = useState({ isConnected: false, label: 'Checking...' });
  const [searchWords, setSearchWords] = useState([]);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const clusterRef = useRef(null);
  const profileRef = useRef(null);

  // Check live cluster status and load search vocabulary
  useEffect(() => {
    async function initNavbarStatus() {
      try {
        const health = await api.checkHadoopHealth();
        if (health && health.success && health.all_daemons_running) {
          setClusterState({ isConnected: true, label: 'Connected' });
        } else if (health && health.success) {
          setClusterState({ isConnected: true, label: 'Degraded' });
        } else {
          setClusterState({ isConnected: false, label: 'Disconnected' });
        }
      } catch (e) {
        setClusterState({ isConnected: false, label: 'Offline' });
      }

      try {
        const topWordsRes = await api.getTopWords(20);
        if (topWordsRes && topWordsRes.words) {
          setSearchWords(topWordsRes.words);
        }
      } catch (e) {
        setSearchWords([]);
      }
    }
    initNavbarStatus();
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
      if (clusterRef.current && !clusterRef.current.contains(event.target)) {
        setIsClusterOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global Ctrl + K shortcut
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) searchInput.focus();
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
        setIsClusterOpen(false);
        setIsProfileOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Search Results filtering
  const matchingJobs = jobs.filter(
    (j) =>
      j.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.datasetName.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 4);

  const matchingWords = searchWords.filter(
    (w) => w.word.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 4);

  const handleTestPing = async () => {
    setPingStatus('testing');
    const t0 = performance.now();
    try {
      const res = await api.checkHadoopHealth();
      const elapsed = (performance.now() - t0).toFixed(1);
      if (res && res.success && res.all_daemons_running) {
        setPingStatus({ ok: true, latency: `${elapsed} ms`, msg: 'Heartbeat OK' });
        setClusterState({ isConnected: true, label: 'Connected' });
      } else {
        setPingStatus({ ok: false, latency: `${elapsed} ms`, msg: res?.error || 'Degraded / Missing Daemons' });
        setClusterState({ isConnected: false, label: 'Degraded' });
      }
    } catch (e) {
      const elapsed = (performance.now() - t0).toFixed(1);
      setPingStatus({ ok: false, latency: `${elapsed} ms`, msg: 'Backend Offline' });
      setClusterState({ isConnected: false, label: 'Offline' });
    }
    setTimeout(() => setPingStatus(null), 4000);
  };

  return (
    <header className="h-16 border-b border-border-subtle bg-background/80 backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
      {/* Title & Breadcrumbs */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">{pageTitle}</h1>
        <div className="flex items-center space-x-1.5 text-xs text-text-muted mt-0.5">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              <span className={idx === breadcrumbs.length - 1 ? 'text-text-secondary font-medium' : ''}>{crumb}</span>
              {idx < breadcrumbs.length - 1 && <span className="text-text-muted/60">&gt;</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Global Actions */}
      <div className="flex items-center space-x-3.5">
        {/* Global Search Bar with Live Palette */}
        <div className="relative w-64 md:w-80" ref={searchRef}>
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            id="global-search-input"
            type="text"
            placeholder="Search datasets, jobs, or words..."
            value={searchQuery}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            className="w-full bg-[#121B2B] border border-border-subtle rounded-xl pl-10 pr-14 py-2 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
          />
          <div 
            onClick={() => {
              setIsSearchOpen(true);
              document.getElementById('global-search-input')?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/5 border border-border-subtle text-[10px] font-mono text-text-muted select-none cursor-pointer hover:bg-white/10 transition-colors"
          >
            Ctrl + K
          </div>

          {/* Interactive Search Results Dropdown */}
          {isSearchOpen && (
            <div className="absolute top-12 left-0 w-full md:w-96 bg-card border border-border-subtle rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-border-subtle text-[11px] text-text-muted">
                <span>Search Results {searchQuery && `for "${searchQuery}"`}</span>
                <button onClick={() => setIsSearchOpen(false)} className="hover:text-white">
                  <X size={13} />
                </button>
              </div>

              {/* Jobs section */}
              <div className="mt-2.5">
                <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">
                  Jobs & Datasets
                </span>
                {matchingJobs.length === 0 ? (
                  <p className="text-xs text-text-muted py-1">No matching jobs found.</p>
                ) : (
                  <div className="space-y-1">
                    {matchingJobs.map((j) => (
                      <div
                        key={j.id}
                        onClick={() => {
                          setSelectedJob(j);
                          setIsSearchOpen(false);
                        }}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 cursor-pointer text-xs transition-colors"
                      >
                        <div className="flex items-center space-x-2 truncate">
                          <Database size={13} className="text-cyan-400 shrink-0" />
                          <span className="font-mono text-cyan-400 font-medium truncate">{j.id}</span>
                          <span className="text-text-secondary truncate">({j.datasetName})</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-semibold shrink-0 ml-2">
                          {j.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Vocabulary section */}
              <div className="mt-3 pt-2 border-t border-border-subtle">
                <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">
                  Vocabulary Words
                </span>
                {matchingWords.length === 0 ? (
                  <p className="text-xs text-text-muted py-1">No matching vocabulary words.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {matchingWords.map((w) => (
                      <button
                        key={w.word}
                        onClick={() => {
                          navigate('/analytics');
                          setIsSearchOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-background border border-border-subtle hover:border-primary/50 text-xs text-slate-200 flex items-center space-x-1.5 transition-colors"
                      >
                        <span>{w.word}</span>
                        <span className="font-mono text-[10px] text-indigo-400 font-semibold">{w.count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer quick link */}
              <div className="mt-3 pt-2 border-t border-border-subtle flex justify-between items-center text-[11px]">
                <button
                  onClick={() => {
                    navigate('/analytics');
                    setIsSearchOpen(false);
                  }}
                  className="text-indigo-400 hover:underline flex items-center space-x-1"
                >
                  <span>View all in Analytics</span>
                  <ExternalLink size={11} />
                </button>
                <span className="text-text-muted text-[10px]">Esc to close</span>
              </div>
            </div>
          )}
        </div>

        {/* Functional Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button 
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className={`relative p-2 rounded-xl bg-card border border-border-subtle hover:bg-card-hover text-text-secondary hover:text-white transition-colors ${
              isNotifOpen ? 'border-primary text-white' : ''
            }`}
            title="System Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-500 ring-2 ring-background"></span>
            )}
          </button>

          {/* Notifications Flyout Panel */}
          {isNotifOpen && (
            <div className="absolute right-0 top-12 w-80 bg-card border border-border-subtle rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                <div className="flex items-center space-x-2">
                  <h4 className="text-xs font-bold text-white">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-[10px] text-indigo-400 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-xs text-text-muted py-4 text-center">No notifications.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl border transition-colors ${
                        n.read
                          ? 'bg-background/40 border-border-subtle/50 text-text-secondary'
                          : 'bg-background border-indigo-500/30 text-white'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-1.5">
                          {n.type === 'success' ? (
                            <CheckCircle size={13} className="text-emerald-400 shrink-0" />
                          ) : (
                            <Info size={13} className="text-cyan-400 shrink-0" />
                          )}
                          <p className="text-xs font-semibold leading-tight">{n.title}</p>
                        </div>
                        <button
                          onClick={() => clearNotification(n.id)}
                          className="text-text-muted hover:text-rose-400 ml-1"
                          title="Clear notification"
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <p className="text-[11px] text-text-muted mt-1 leading-normal">{n.description}</p>
                      <span className="text-[9px] text-text-muted/80 block mt-1">{n.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Functional Hadoop Cluster Connection Dropdown */}
        <div className="relative" ref={clusterRef}>
          <div 
            onClick={() => setIsClusterOpen(!isClusterOpen)}
            className="flex items-center space-x-2.5 px-3 py-1.5 rounded-xl bg-card border border-border-subtle hover:border-white/20 transition-colors cursor-pointer select-none"
            title="Hadoop Cluster Status"
          >
            <span className="relative flex h-2.5 w-2.5">
              {clusterState.isConnected ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
              )}
            </span>
            <div className="flex flex-col text-left">
              <span className="text-[10px] text-text-muted font-medium leading-none">Hadoop Cluster</span>
              <span className={`text-xs font-semibold leading-tight ${clusterState.isConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
                {clusterState.label}
              </span>
            </div>
            <ChevronDown size={13} className="text-text-muted ml-0.5" />
          </div>

          {/* Cluster Status Card Dropdown */}
          {isClusterOpen && (
            <div className="absolute right-0 top-12 w-72 bg-card border border-border-subtle rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                <div className="flex items-center space-x-2">
                  <Wifi size={14} className={clusterState.isConnected ? 'text-emerald-400' : 'text-amber-400'} />
                  <h4 className="text-xs font-bold text-white">Cluster Telemetry Status</h4>
                </div>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                  clusterState.isConnected 
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' 
                    : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                }`}>
                  {clusterState.isConnected ? 'ONLINE' : 'DISCONNECTED'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-border-subtle/50">
                  <span className="text-text-muted">Topology:</span>
                  <span className="text-slate-200 font-medium">Single-Node Pseudo-Distributed</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border-subtle/50">
                  <span className="text-text-muted">NameNode:</span>
                  <span className="font-mono text-cyan-400">localhost:9870</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border-subtle/50">
                  <span className="text-text-muted">ResourceManager:</span>
                  <span className="font-mono text-cyan-400">localhost:8088</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-text-muted">Environment:</span>
                  <span className="text-slate-200 font-medium">Apache Hadoop 3.3.6</span>
                </div>
              </div>

              {/* Ping action feedback */}
              {pingStatus && pingStatus !== 'testing' && (
                <div className={`p-2 rounded-xl border text-[11px] flex items-center justify-between ${
                  pingStatus.ok 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                  <span>Latency: {pingStatus.latency}</span>
                  <span className="font-semibold">{pingStatus.msg}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col space-y-2">
                <button
                  onClick={handleTestPing}
                  disabled={pingStatus === 'testing'}
                  className="w-full py-1.5 rounded-xl bg-background border border-border-subtle hover:bg-white/5 text-xs text-white font-medium transition-colors"
                >
                  {pingStatus === 'testing' ? 'Testing Ping...' : 'Test Cluster Heartbeat'}
                </button>
                <button
                  onClick={() => {
                    navigate('/cluster');
                    setIsClusterOpen(false);
                  }}
                  className="w-full py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 text-xs text-white font-semibold shadow-glow-purple transition-all"
                >
                  Open Full Cluster Monitor
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Functional Profile Avatar Dropdown */}
        <div className="relative" ref={profileRef}>
          <div 
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-xs flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-primary transition-all shadow-sm select-none"
            title="User Profile: Abhijit Das"
          >
            AD
          </div>

          {/* Profile Menu Dropdown */}
          {isProfileOpen && (
            <div className="absolute right-0 top-12 w-64 bg-card border border-border-subtle rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 space-y-3">
              <div className="flex items-center space-x-3 pb-3 border-b border-border-subtle">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  AD
                </div>
                <div className="truncate">
                  <h4 className="text-xs font-bold text-white truncate">Abhijit Das</h4>
                  <p className="text-[10px] text-text-muted truncate">abhijit.das@hadoop.local</p>
                  <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[9px] font-semibold mt-1">
                    Student / Developer
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <button
                  onClick={() => {
                    navigate('/settings');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center space-x-2.5 p-2 rounded-xl text-text-secondary hover:text-white hover:bg-white/5 transition-colors"
                >
                  <SettingsIcon size={14} />
                  <span>Dashboard Preferences</span>
                </button>
                <button
                  onClick={() => {
                    navigate('/cluster');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center space-x-2.5 p-2 rounded-xl text-text-secondary hover:text-white hover:bg-white/5 transition-colors"
                >
                  <Database size={14} />
                  <span>Single-Node Hadoop Status</span>
                </button>
              </div>

              <div className="pt-2 border-t border-border-subtle">
                <button
                  onClick={() => {
                    alert('Session active in Local Single-Node Profile.');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center space-x-2 p-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut size={14} />
                  <span>Active Session (Local Node)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
