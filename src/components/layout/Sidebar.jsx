import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  UploadCloud,
  BarChart2,
  Clock,
  Server,
  Settings,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown
} from 'lucide-react';

export default function Sidebar({ collapsed, setCollapsed }) {
  const navigate = useNavigate();

  const mainNav = [
    { to: '/', label: 'Overview', icon: Home },
    { to: '/processing', label: 'File Processing', icon: UploadCloud },
    { to: '/analytics', label: 'Analytics', icon: BarChart2 },
    { to: '/history', label: 'Processing History', icon: Clock },
  ];

  // System navigation cleaned: HDFS and YARN are inside Hadoop Cluster page
  const systemNav = [
    { to: '/cluster', label: 'Hadoop Cluster', icon: Server },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-sidebar border-r border-border-subtle z-40 transition-all duration-300 flex flex-col justify-between ${collapsed ? 'w-20' : 'w-64'
        }`}
    >
      <div>
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border-subtle">
          <div
            className="flex items-center space-x-3 overflow-hidden cursor-pointer"
            onClick={() => navigate('/')}
            title="Go to Overview"
          >
            {/* Elephant Mascot Icon */}
            <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center shrink-0 shadow-inner">
              <span className="text-xl select-none" role="img" aria-label="Hadoop">🐘</span>
            </div>
            {!collapsed && (
              <div className="flex flex-col truncate">
                <span className="font-bold text-white text-[15px] tracking-tight leading-tight">WordCount Analytics</span>
                <span className="text-[10px] text-text-muted font-medium tracking-wide">Distributed Data Processing</span>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg hover:bg-white/5 text-text-muted hover:text-white transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="p-3 space-y-5">
          {/* Main Group */}
          <div>
            {!collapsed && (
              <h3 className="px-3 text-[11px] font-semibold text-text-muted tracking-wider uppercase mb-2">
                MAIN
              </h3>
            )}
            <nav className="space-y-1">
              {mainNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group ${isActive
                      ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-glow-purple font-semibold'
                      : 'text-text-secondary hover:text-white hover:bg-white/5'
                    } ${collapsed ? 'justify-center px-0' : ''}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* System Group - Retains only Hadoop Cluster */}
          <div>
            {!collapsed && (
              <h3 className="px-3 text-[11px] font-semibold text-text-muted tracking-wider uppercase mb-2">
                SYSTEM
              </h3>
            )}
            <nav className="space-y-1">
              {systemNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${isActive
                      ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-glow-purple font-semibold'
                      : 'text-text-secondary hover:text-white hover:bg-white/5'
                    } ${collapsed ? 'justify-center px-0' : ''}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* Bottom Footer Section */}
      <div className="p-3 border-t border-border-subtle space-y-2">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center space-x-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? 'text-white bg-white/10' : 'text-text-secondary hover:text-white hover:bg-white/5'
            } ${collapsed ? 'justify-center px-0' : ''}`
          }
          title={collapsed ? "Settings" : undefined}
        >
          <Settings size={18} className="shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>

        {/* User Profile Card */}
        <div
          onClick={() => navigate('/settings')}
          className={`flex items-center p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors ${collapsed ? 'justify-center' : 'space-x-3'}`}
          title="Account Profile & Settings"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-md">
            AD
          </div>
          {!collapsed && (
            <div className="flex items-center justify-between flex-1 min-w-0">
              <div className="truncate">
                <p className="text-xs font-semibold text-white truncate">Abhijit Das</p>
                <p className="text-[10px] text-text-muted truncate">Student / Developer</p>
              </div>
              <ChevronDown size={14} className="text-text-muted shrink-0 ml-1" />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
