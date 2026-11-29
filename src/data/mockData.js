export const KPI_DATA = [
  {
    id: 'files-processed',
    title: 'Total Files Processed',
    value: '128',
    change: '+12.5% from last month',
    trend: 'up',
    color: '#8B5CF6',
    icon: 'Files'
  },
  {
    id: 'words-processed',
    title: 'Total Words Processed',
    value: '2.45M',
    subtitle: 'Across all processed datasets',
    color: '#06B6D4',
    icon: 'Type'
  },
  {
    id: 'unique-words',
    title: 'Unique Words',
    value: '48,290',
    subtitle: 'Unique vocabulary detected',
    color: '#10B981',
    icon: 'Hash'
  },
  {
    id: 'successful-jobs',
    title: 'Successful Jobs',
    value: '96.8%',
    subtitle: 'Job execution success rate',
    color: '#22C55E',
    icon: 'CheckCircle'
  }
];

export const ACTIVITY_TIMELINE_DATA = {
  '7 Days': [
    { date: 'Nov 16', words: 340000 },
    { date: 'Nov 17', words: 520000 },
    { date: 'Nov 18', words: 710000 },
    { date: 'Nov 19', words: 580000 },
    { date: 'Nov 20', words: 890000 },
    { date: 'Nov 21', words: 1240000 },
    { date: 'Nov 22', words: 1100000 }
  ],
  '30 Days': [
    { date: 'Week 1', words: 2800000 },
    { date: 'Week 2', words: 3950000 },
    { date: 'Week 3', words: 4400000 },
    { date: 'Week 4', words: 5600000 }
  ],
  '90 Days': [
    { date: 'Sep', words: 12500000 },
    { date: 'Oct', words: 16800000 },
    { date: 'Nov', words: 19400000 }
  ]
};

export const PROCESSING_DISTRIBUTION = [
  { name: 'Successful', count: 240, percentage: 96.8, color: '#10B981' },
  { name: 'Failed', count: 6, percentage: 2.4, color: '#EF4444' },
  { name: 'Running', count: 2, percentage: 0.8, color: '#06B6D4' }
];

export const TOP_WORDS_DATA = [
  { word: 'Hadoop', count: 3200, percentage: 12.8 },
  { word: 'Data', count: 2850, percentage: 11.4 },
  { word: 'Processing', count: 2400, percentage: 9.6 },
  { word: 'Python', count: 1950, percentage: 7.8 },
  { word: 'Analytics', count: 1800, percentage: 7.2 },
  { word: 'MapReduce', count: 1600, percentage: 6.4 },
  { word: 'Cluster', count: 1400, percentage: 5.6 },
  { word: 'File', count: 1200, percentage: 4.8 },
  { word: 'Storage', count: 950, percentage: 3.8 },
  { word: 'System', count: 800, percentage: 3.2 }
];

export const EXTENDED_WORD_LIST = [
  ...TOP_WORDS_DATA,
  { word: 'Distributed', count: 750, percentage: 3.0 },
  { word: 'YARN', count: 710, percentage: 2.8 },
  { word: 'Node', count: 680, percentage: 2.7 },
  { word: 'Memory', count: 620, percentage: 2.5 },
  { word: 'Execution', count: 590, percentage: 2.4 },
  { word: 'Dataset', count: 540, percentage: 2.2 },
  { word: 'Mapper', count: 510, percentage: 2.0 },
  { word: 'Reducer', count: 480, percentage: 1.9 },
  { word: 'Partition', count: 430, percentage: 1.7 },
  { word: 'HDFS', count: 410, percentage: 1.6 },
  { word: 'Compute', count: 390, percentage: 1.5 },
  { word: 'Container', count: 370, percentage: 1.4 },
  { word: 'Resource', count: 350, percentage: 1.4 },
  { word: 'Worker', count: 320, percentage: 1.3 },
  { word: 'Pipeline', count: 300, percentage: 1.2 },
  { word: 'Algorithm', count: 280, percentage: 1.1 },
  { word: 'Framework', count: 260, percentage: 1.0 },
  { word: 'Scale', count: 240, percentage: 0.9 },
  { word: 'Throughput', count: 220, percentage: 0.8 },
  { word: 'FaultTolerance', count: 210, percentage: 0.8 },
  { word: 'Replication', count: 200, percentage: 0.8 },
  { word: 'Telemetry', count: 180, percentage: 0.7 },
  { word: 'Metrics', count: 160, percentage: 0.6 },
  { word: 'Topology', count: 150, percentage: 0.6 },
  { word: 'Capacity', count: 140, percentage: 0.5 }
];

export const INITIAL_RECENT_JOBS = [
  {
    id: 'job_1795329853_0001',
    datasetName: 'wordcount_input.txt',
    inputSize: '128 KB',
    totalWords: 13,
    status: 'Completed',
    processingTime: '1m 51s',
    completedAt: 'Nov 22, 2026 12:23 PM',
    uniqueWords: 9,
    mapperStatus: 'Finished (1/1)',
    reducerStatus: 'Finished (1/1)',
    hdfsPath: '/user/hadoop/output/wordcount_0001'
  },
  {
    id: 'job_1795329701_0003',
    datasetName: 'bigdata_sample.txt',
    inputSize: '4.2 MB',
    totalWords: 425890,
    status: 'Running',
    processingTime: '2m 14s',
    completedAt: '—',
    uniqueWords: 18450,
    mapperStatus: 'Running (1/1)',
    reducerStatus: 'Pending (0/1)',
    hdfsPath: '/user/hadoop/output/bigdata_0003'
  },
  {
    id: 'job_1795318420_0007',
    datasetName: 'analytics_dataset.txt',
    inputSize: '2.8 MB',
    totalWords: 296430,
    status: 'Completed',
    processingTime: '2m 08s',
    completedAt: 'Nov 21, 2026 05:47 PM',
    uniqueWords: 14200,
    mapperStatus: 'Finished (1/1)',
    reducerStatus: 'Finished (1/1)',
    hdfsPath: '/user/hadoop/output/analytics_0007'
  },
  {
    id: 'job_1795306612_0004',
    datasetName: 'hadoop_logs.txt',
    inputSize: '512 KB',
    totalWords: 62340,
    status: 'Failed',
    processingTime: '1m 06s',
    completedAt: 'Nov 21, 2026 02:18 PM',
    uniqueWords: 3410,
    mapperStatus: 'Failed (Exit code 1)',
    reducerStatus: 'Killed',
    hdfsPath: '/user/hadoop/output/logs_0004'
  },
  {
    id: 'job_1795298801_0002',
    datasetName: 'sample_corpus.txt',
    inputSize: '1.6 MB',
    totalWords: 187920,
    status: 'Completed',
    processingTime: '1m 37s',
    completedAt: 'Nov 20, 2026 11:05 AM',
    uniqueWords: 9840,
    mapperStatus: 'Finished (1/1)',
    reducerStatus: 'Finished (1/1)',
    hdfsPath: '/user/hadoop/output/corpus_0002'
  }
];

export const RECENT_JOBS = INITIAL_RECENT_JOBS;

// Realistic single-node pseudo-distributed Hadoop 3.3.6 specifications
export const CLUSTER_MONITORING_DATA = {
  profile: 'Single-Node Pseudo-Distributed Hadoop 3.3.6 (Demonstration Telemetry)',
  daemons: [
    { name: 'NameNode', host: 'localhost', port: 9870, status: 'Running', uptime: '4d 18h', role: 'HDFS Metadata Master (Active)' },
    { name: 'DataNode', host: 'localhost', port: 9864, status: 'Running', active: '1/1 (Single-Node)', role: 'Local Block Storage Daemon' },
    { name: 'ResourceManager', host: 'localhost', port: 8088, status: 'Running', uptime: '4d 18h', role: 'YARN Core Job Scheduler' },
    { name: 'NodeManager', host: 'localhost', port: 8042, status: 'Running', active: '1/1 (Single-Node)', role: 'Local Container Executor' },
    { name: 'SecondaryNameNode', host: 'localhost', port: 9868, status: 'Running', lastCheckpoint: '14m ago', role: 'FSImage Checkpointer' }
  ],
  storage: {
    total: '500.0 GB',
    used: '38.4 GB',
    available: '461.6 GB',
    usedPercentage: 7.7,
    configuredCapacity: '500.0 GB',
    dfsUsed: '38.4 GB',
    nonDfsUsed: '32.1 GB',
    blockCount: 312,
    corruptBlocks: 0,
    missingBlocks: 0
  },
  yarn: {
    totalMemory: '8.0 GB',
    usedMemory: '2.0 GB',
    totalCores: 4,
    allocatedCores: 1,
    runningApps: 1,
    completedApps: 128,
    failedApps: 4,
    activeNodes: 1,
    decommissionedNodes: 0
  }
};

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Job Completed Successfully',
    description: 'job_1795329853_0001 (wordcount_input.txt) completed in 1m 51s.',
    time: '12m ago',
    type: 'success',
    read: false
  },
  {
    id: 'notif-2',
    title: 'Hadoop Daemon Heartbeat OK',
    description: 'All 5 single-node cluster daemons report normal health.',
    time: '45m ago',
    type: 'info',
    read: false
  },
  {
    id: 'notif-3',
    title: 'HDFS Storage Notice',
    description: 'Current DFS utilization is 38.4 GB / 500.0 GB (7.7%).',
    time: '2h ago',
    type: 'info',
    read: true
  }
];
