import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import Overview from './pages/Overview';
import FileProcessing from './pages/FileProcessing';
import Analytics from './pages/Analytics';
import ProcessingHistory from './pages/ProcessingHistory';
import ClusterMonitoring from './pages/ClusterMonitoring';
import Settings from './pages/Settings';
import JobDetailsModal from './components/common/JobDetailsModal';
import { JobProvider, useJobs } from './context/JobContext';

function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { selectedJob, setSelectedJob } = useJobs();

  const getPageInfo = (pathname) => {
    switch (pathname) {
      case '/processing':
        return { title: 'File Processing', breadcrumbs: ['Home', 'File Processing'] };
      case '/analytics':
        return { title: 'Analytics', breadcrumbs: ['Home', 'Analytics'] };
      case '/history':
        return { title: 'Processing History', breadcrumbs: ['Home', 'Processing History'] };
      case '/cluster':
        return { title: 'Hadoop Cluster', breadcrumbs: ['Home', 'System', 'Hadoop Cluster'] };
      case '/settings':
        return { title: 'Settings', breadcrumbs: ['Home', 'Settings'] };
      default:
        return { title: 'Overview', breadcrumbs: ['Home', 'Overview'] };
    }
  };

  const { title, breadcrumbs } = getPageInfo(location.pathname);

  return (
    <div className="min-h-screen bg-background flex text-text-primary selection:bg-indigo-500/30 selection:text-white">
      {/* Fixed Collapsible Left Sidebar */}
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Main Content Area */}
      <div 
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        <Navbar pageTitle={title} breadcrumbs={breadcrumbs} />
        <main className="flex-1 pb-12">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/processing" element={<FileProcessing />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/history" element={<ProcessingHistory />} />
            <Route path="/cluster" element={<ClusterMonitoring />} />
            
            {/* Redundant routes cleaned up: redirecting legacy paths to /cluster */}
            <Route path="/hdfs" element={<Navigate to="/cluster" replace />} />
            <Route path="/yarn" element={<Navigate to="/cluster" replace />} />
            
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Global Job Details Modal accessible from any page / search */}
      <JobDetailsModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <JobProvider>
        <DashboardLayout />
      </JobProvider>
    </Router>
  );
}
