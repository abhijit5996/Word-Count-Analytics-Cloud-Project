import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const JobContext = createContext();

export function JobProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);

  const fetchJobs = useCallback(async () => {
    try {
      setIsLoadingJobs(true);
      const res = await api.getJobs({ limit: 50 });
      if (res && res.jobs) {
        const mapped = res.jobs.map((j) => ({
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
        setJobs(mapped);
      }
    } catch (e) {
      console.debug('JobContext: Backend unavailable on initial load:', e);
    } finally {
      setIsLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const addJob = (newJob) => {
    setJobs((prevJobs) => [newJob, ...prevJobs.filter(j => j.id !== newJob.id)]);
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: `Job ${newJob.status || 'Finished'}`,
      description: `${newJob.id} (${newJob.datasetName}) completed in ${newJob.processingTime}.`,
      time: 'Just now',
      type: newJob.status === 'Failed' ? 'error' : 'success',
      read: false
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <JobContext.Provider
      value={{
        jobs,
        setJobs,
        addJob,
        fetchJobs,
        isLoadingJobs,
        selectedJob,
        setSelectedJob,
        notifications,
        unreadCount,
        markAllNotificationsAsRead,
        clearNotification
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJobs() {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJobs must be used within a JobProvider');
  }
  return context;
}
