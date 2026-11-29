import axios from 'axios';

// API Client pointing to FastAPI backend running on Ubuntu VM
const configuredApiUrl = import.meta.env.VITE_API_URL;
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL must be set to the deployed API base URL before building for production.');
}
const API_BASE_URL = configuredApiUrl || 'http://localhost:8000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const api = {
  baseURL: API_BASE_URL,

  // --- Health & Availability ---
  checkHealth: async () => {
    try {
      const res = await apiClient.get('/health');
      return { success: true, ...res.data };
    } catch (e) {
      return { success: false, status: 'offline', isOffline: true, error: e.message };
    }
  },

  checkHadoopHealth: async () => {
    try {
      const res = await apiClient.get('/health/hadoop');
      return { success: true, ...res.data };
    } catch (e) {
      return { success: false, isOffline: true, error: e.message, all_daemons_running: false };
    }
  },

  // --- Upload & HDFS ---
  uploadDataset: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return res.data;
  },

  stageToHDFS: async (datasetId) => {
    const res = await apiClient.post(`/hdfs/upload/${datasetId}`);
    return res.data;
  },

  getHDFSFiles: async (dirPath) => {
    try {
      const res = await apiClient.get('/hdfs/files', { params: { dir_path: dirPath } });
      return res.data;
    } catch (e) {
      return { success: false, isOffline: true, files: [] };
    }
  },

  getHDFSStorage: async () => {
    try {
      const res = await apiClient.get('/hdfs/storage');
      return res.data;
    } catch (e) {
      return { success: false, isOffline: true, storage: null };
    }
  },

  // --- MapReduce Processing ---
  submitProcessingJob: async (datasetId) => {
    const res = await apiClient.post('/process', { dataset_id: datasetId });
    return res.data;
  },

  // --- Jobs Management ---
  getJobs: async (params = {}) => {
    try {
      const res = await apiClient.get('/jobs', { params });
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        total: 0,
        page: 1,
        limit: params.limit || 10,
        jobs: []
      };
    }
  },

  getJobDetails: async (jobId) => {
    const res = await apiClient.get(`/jobs/${jobId}`);
    return res.data;
  },

  getJobStatus: async (jobId) => {
    const res = await apiClient.get(`/jobs/${jobId}/status`);
    return res.data;
  },

  getJobLogs: async (jobId) => {
    try {
      const res = await apiClient.get(`/jobs/${jobId}/logs`);
      return res.data;
    } catch (e) {
      return { success: false, isOffline: true, logs: 'Unable to retrieve execution logs from backend.' };
    }
  },

  getJobResult: async (jobId, limit) => {
    const res = await apiClient.get(`/jobs/${jobId}/result`, { params: { limit } });
    return res.data;
  },

  downloadRawResultUrl: (jobId) => `${API_BASE_URL}/jobs/${jobId}/download`,

  cancelJob: async (jobId) => {
    const res = await apiClient.post(`/jobs/${jobId}/cancel`);
    return res.data;
  },

  // --- Analytics ---
  getAnalyticsOverview: async () => {
    try {
      const res = await apiClient.get('/analytics/overview');
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        total_files_processed: 0,
        total_words_processed: 0,
        unique_words: 0,
        successful_jobs: 0,
        failed_jobs: 0,
        running_jobs: 0,
        queued_jobs: 0,
        success_rate: 0,
        error: e.message
      };
    }
  },

  getTopWords: async (limit = 10) => {
    try {
      const res = await apiClient.get('/analytics/top-words', { params: { limit } });
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        words: [],
        total_words: 0,
        unique_words: 0
      };
    }
  },

  getWordFrequency: async (jobId = 'all', limit) => {
    try {
      const res = await apiClient.get(`/analytics/word-frequency/${jobId}`, { params: { limit } });
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        words: [],
        total_words: 0,
        unique_words: 0,
        error: e.message
      };
    }
  },

  getProcessingActivity: async (range = '7 Days') => {
    try {
      const res = await apiClient.get('/analytics/processing-activity', { params: { range } });
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        range,
        data: []
      };
    }
  },

  getDistribution: async () => {
    try {
      const res = await apiClient.get('/analytics/distribution');
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        total_jobs: 0,
        distribution: []
      };
    }
  },

  getExportCSVUrl: (jobId = 'all') => `${API_BASE_URL}/analytics/word-frequency/${jobId}/export`,

  // --- Cluster Monitoring ---
  getClusterStatus: async () => {
    try {
      const res = await apiClient.get('/cluster/status');
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        overall_health: 'OFFLINE',
        daemons: [],
        storage: null,
        yarn: null,
        error: e.message
      };
    }
  },

  getClusterResources: async () => {
    try {
      const res = await apiClient.get('/cluster/resources');
      return res.data;
    } catch (e) {
      return {
        success: false,
        isOffline: true,
        resources: null,
        error: e.message
      };
    }
  }
};
