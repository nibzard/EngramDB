/**
 * EngramDB Inspector JavaScript
 * Handles data fetching, UI updates, and visualizations
 */

// Configuration
const config = {
  pollingInterval: 5000, // 5 seconds by default
  chartAnimation: 'normal',
  theme: 'auto'
};

// Global chart objects for updates
const charts = {
  memoryNodes: null,
  vectorOps: null,
  memoryUsage: null,
  backgroundTasks: null,
  operationDuration: null,
  operationSuccess: null,
  memoryBreakdown: null,
  memoryTimeline: null
};

// Data cache
const dataCache = {
  recentOperations: [],
  operationStats: {},
  memoryUsage: {},
  backgroundTasks: [],
  vectorStats: {}
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  initializeDashboard();
  setupPolling();
  setupEventListeners();
});

/**
 * Sets up navigation between panels
 */
function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      // Update active nav item
      document.querySelectorAll('.nav-item').forEach(navItem => {
        navItem.classList.remove('active');
      });
      item.classList.add('active');
      
      // Show corresponding panel
      const targetId = item.getAttribute('data-target') + '-panel';
      document.querySelectorAll('.panel').forEach(panel => {
        panel.classList.remove('active');
      });
      document.getElementById(targetId).classList.add('active');
    });
  });
}

/**
 * Initializes the dashboard
 */
function initializeDashboard() {
  // Fetch initial data
  fetchAllData().then(() => {
    // Initialize all charts and displays
    initializeCharts();
    updateDashboardCounters();
    updateRecentActivity();
    initializeVectorVisualization();
  });
}

/**
 * Sets up periodic data polling
 */
function setupPolling() {
  setInterval(() => {
    fetchAllData().then(() => {
      updateCharts();
      updateDashboardCounters();
      updateRecentActivity();
    });
  }, config.pollingInterval);
}

/**
 * Sets up event listeners for interactive elements
 */
function setupEventListeners() {
  // Vector visualization controls
  document.getElementById('vector-visualization-size').addEventListener('input', (e) => {
    document.getElementById('vector-size-value').textContent = `${e.target.value} nodes`;
  });
  
  // Operation filters
  document.getElementById('operation-type-filter').addEventListener('change', () => {
    fetchOperations().then(() => updateOperationsTable());
  });
  
  document.getElementById('operation-time-filter').addEventListener('change', () => {
    fetchOperations().then(() => updateOperationsTable());
  });
  
  // Settings controls
  document.getElementById('polling-interval').addEventListener('change', (e) => {
    config.pollingInterval = parseInt(e.target.value) * 1000;
    // Restart polling with new interval
    setupPolling();
  });
  
  document.getElementById('theme-selector').addEventListener('change', (e) => {
    config.theme = e.target.value;
    applyTheme();
  });
  
  document.getElementById('chart-animation').addEventListener('change', (e) => {
    config.chartAnimation = e.target.value;
    // Update chart animations
    updateChartAnimations();
  });
  
  // Task controls
  document.getElementById('pause-tasks-btn').addEventListener('click', () => {
    // API call to pause tasks would go here
    alert('Task pausing would be implemented in a real system');
  });
  
  document.getElementById('resume-tasks-btn').addEventListener('click', () => {
    // API call to resume tasks would go here
    alert('Task resuming would be implemented in a real system');
  });
  
  document.getElementById('clear-completed-btn').addEventListener('click', () => {
    // API call to clear tasks would go here
    alert('Clearing completed tasks would be implemented in a real system');
  });
  
  // Export/Reset metrics
  document.getElementById('export-metrics-btn').addEventListener('click', () => {
    // Export metrics
    const exportData = {
      operations: dataCache.recentOperations,
      stats: dataCache.operationStats,
      memory: dataCache.memoryUsage,
      tasks: dataCache.backgroundTasks,
      vector: dataCache.vectorStats
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFilename = `engramdb-metrics-${new Date().toISOString()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFilename);
    linkElement.click();
  });
  
  document.getElementById('reset-metrics-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all metrics? This cannot be undone.')) {
      // API call to reset metrics would go here
      alert('Metrics reset would be implemented in a real system');
    }
  });
}

/**
 * Fetches all data from the API
 */
async function fetchAllData() {
  try {
    await Promise.all([
      fetchOperations(),
      fetchOperationStats(),
      fetchMemoryUsage(),
      fetchMemoryHistory(),
      fetchBackgroundTasks(),
      fetchVectorStats()
    ]);
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}

/**
 * Fetches recent operations
 */
async function fetchOperations() {
  const typeFilter = document.getElementById('operation-type-filter').value;
  const timeFilter = document.getElementById('operation-time-filter').value;
  
  try {
    const response = await fetch(`/api/operations?type=${typeFilter}&time=${timeFilter}`);
    if (response.ok) {
      dataCache.recentOperations = await response.json();
    }
  } catch (error) {
    console.error('Error fetching operations:', error);
  }
}

/**
 * Fetches operation statistics
 */
async function fetchOperationStats() {
  try {
    const response = await fetch('/api/stats');
    if (response.ok) {
      dataCache.operationStats = await response.json();
    }
  } catch (error) {
    console.error('Error fetching operation stats:', error);
  }
}

/**
 * Fetches current memory usage
 */
async function fetchMemoryUsage() {
  try {
    const response = await fetch('/api/memory');
    if (response.ok) {
      dataCache.memoryUsage = await response.json();
    }
  } catch (error) {
    console.error('Error fetching memory usage:', error);
  }
}

/**
 * Fetches memory usage history
 */
async function fetchMemoryHistory() {
  try {
    const response = await fetch('/api/memory/history');
    if (response.ok) {
      dataCache.memoryHistory = await response.json();
    }
  } catch (error) {
    console.error('Error fetching memory history:', error);
  }
}

/**
 * Fetches background tasks
 */
async function fetchBackgroundTasks() {
  try {
    const response = await fetch('/api/tasks');
    if (response.ok) {
      dataCache.backgroundTasks = await response.json();
    }
  } catch (error) {
    console.error('Error fetching background tasks:', error);
  }
}

/**
 * Fetches vector index statistics
 */
async function fetchVectorStats() {
  try {
    const response = await fetch('/api/vector');
    if (response.ok) {
      dataCache.vectorStats = await response.json();
    }
  } catch (error) {
    console.error('Error fetching vector stats:', error);
  }
}

/**
 * Initializes all charts
 */
function initializeCharts() {
  // Dashboard charts
  initializeMemoryNodesChart();
  initializeVectorOpsChart();
  initializeMemoryUsageChart();
  initializeBackgroundTasksChart();
  
  // Operations charts
  initializeOperationDurationChart();
  initializeOperationSuccessChart();
  
  // Memory usage charts
  initializeMemoryBreakdownChart();
  initializeMemoryTimelineChart();
}

/**
 * Initializes memory nodes chart
 */
function initializeMemoryNodesChart() {
  const ctx = document.getElementById('memory-nodes-chart').getContext('2d');
  
  // Prepare data
  const timestamps = dataCache.memoryHistory ? 
    dataCache.memoryHistory.slice(-6).map(entry => {
      const date = new Date(entry.timestamp);
      return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    }) : 
    ['10m ago', '8m ago', '6m ago', '4m ago', '2m ago', 'Now'];
  
  const nodeCount = dataCache.memoryHistory ?
    dataCache.memoryHistory.slice(-6).map(entry => entry.memory_nodes_mb) :
    [120, 132, 141, 154, 162, 175];
  
  charts.memoryNodes = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [{
        label: 'Memory Node Count',
        data: nodeCount,
        borderColor: 'rgba(75, 192, 192, 1)',
        tension: 0.1,
        fill: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

/**
 * Initializes vector operations chart
 */
function initializeVectorOpsChart() {
  const ctx = document.getElementById('vector-ops-chart').getContext('2d');
  
  // Prepare mock data for now
  const timestamps = ['10m ago', '8m ago', '6m ago', '4m ago', '2m ago', 'Now'];
  const opsData = [38.2, 40.5, 39.8, 42.1, 41.3, 42.3];
  
  charts.vectorOps = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [{
        label: 'Vector Ops/Second',
        data: opsData,
        borderColor: 'rgba(153, 102, 255, 1)',
        tension: 0.1,
        fill: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

/**
 * Initializes memory usage chart
 */
function initializeMemoryUsageChart() {
  const ctx = document.getElementById('memory-usage-chart').getContext('2d');
  
  // Prepare data
  const timestamps = dataCache.memoryHistory ? 
    dataCache.memoryHistory.slice(-6).map(entry => {
      const date = new Date(entry.timestamp);
      return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    }) : 
    ['10m ago', '8m ago', '6m ago', '4m ago', '2m ago', 'Now'];
  
  const memoryData = dataCache.memoryHistory ?
    dataCache.memoryHistory.slice(-6).map(entry => entry.total_mb) :
    [230, 242, 251, 248, 255, 256];
  
  charts.memoryUsage = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [{
        label: 'Memory Usage (MB)',
        data: memoryData,
        borderColor: 'rgba(255, 99, 132, 1)',
        tension: 0.1,
        fill: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: false
        }
      }
    }
  });
}

/**
 * Initializes background tasks chart
 */
function initializeBackgroundTasksChart() {
  const ctx = document.getElementById('background-tasks-chart').getContext('2d');
  
  // Count tasks by status
  const taskCounts = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0
  };
  
  if (dataCache.backgroundTasks) {
    dataCache.backgroundTasks.forEach(task => {
      taskCounts[task.status]++;
    });
  } else {
    taskCounts.pending = 1;
    taskCounts.running = 2;
    taskCounts.completed = 5;
    taskCounts.failed = 1;
  }
  
  charts.backgroundTasks = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Pending', 'Running', 'Completed', 'Failed'],
      datasets: [{
        data: [
          taskCounts.pending,
          taskCounts.running,
          taskCounts.completed,
          taskCounts.failed
        ],
        backgroundColor: [
          'rgba(255, 206, 86, 0.8)',
          'rgba(54, 162, 235, 0.8)',
          'rgba(75, 192, 192, 0.8)',
          'rgba(255, 99, 132, 0.8)'
        ],
        borderColor: [
          'rgba(255, 206, 86, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(255, 99, 132, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
}

/**
 * Initializes operation duration chart
 */
function initializeOperationDurationChart() {
  const ctx = document.getElementById('operation-duration-chart').getContext('2d');
  
  // Prepare data from operation stats
  const opTypes = [];
  const avgDurations = [];
  const minDurations = [];
  const maxDurations = [];
  
  if (dataCache.operationStats) {
    Object.entries(dataCache.operationStats).forEach(([type, stats]) => {
      opTypes.push(type);
      avgDurations.push(stats.avg_duration_ms);
      minDurations.push(stats.min_duration_ms);
      maxDurations.push(stats.max_duration_ms);
    });
  } else {
    // Mock data
    opTypes.push('VectorSearch', 'MemoryNodeCreate', 'BackgroundTask');
    avgDurations.push(4.2, 12.5, 150.3);
    minDurations.push(1.2, 8.5, 90.1);
    maxDurations.push(10.5, 25.3, 300.6);
  }
  
  charts.operationDuration = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: opTypes,
      datasets: [
        {
          label: 'Avg Duration (ms)',
          data: avgDurations,
          backgroundColor: 'rgba(54, 162, 235, 0.8)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        },
        {
          label: 'Min Duration (ms)',
          data: minDurations,
          backgroundColor: 'rgba(75, 192, 192, 0.8)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        },
        {
          label: 'Max Duration (ms)',
          data: maxDurations,
          backgroundColor: 'rgba(255, 99, 132, 0.8)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: {
          ticks: {
            maxRotation: 90,
            minRotation: 45
          }
        },
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Duration (ms)'
          }
        }
      }
    }
  });
}

/**
 * Initializes operation success chart
 */
function initializeOperationSuccessChart() {
  const ctx = document.getElementById('operation-success-chart').getContext('2d');
  
  // Prepare data from operation stats
  const opTypes = [];
  const successRates = [];
  
  if (dataCache.operationStats) {
    Object.entries(dataCache.operationStats).forEach(([type, stats]) => {
      opTypes.push(type);
      successRates.push(stats.success_rate * 100); // Convert to percentage
    });
  } else {
    // Mock data
    opTypes.push('VectorSearch', 'MemoryNodeCreate', 'BackgroundTask');
    successRates.push(98.5, 99.2, 95.1);
  }
  
  charts.operationSuccess = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: opTypes,
      datasets: [
        {
          label: 'Success Rate (%)',
          data: successRates,
          backgroundColor: 'rgba(75, 192, 192, 0.8)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: {
          ticks: {
            maxRotation: 90,
            minRotation: 45
          }
        },
        y: {
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Success Rate (%)'
          }
        }
      }
    }
  });
}

/**
 * Initializes memory breakdown chart
 */
function initializeMemoryBreakdownChart() {
  const ctx = document.getElementById('memory-breakdown-chart').getContext('2d');
  
  // Prepare data
  let vectorIndex = 0;
  let memoryNodes = 0;
  let backgroundTasks = 0;
  
  if (dataCache.memoryUsage) {
    vectorIndex = dataCache.memoryUsage.vector_index_mb;
    memoryNodes = dataCache.memoryUsage.memory_nodes_mb;
    backgroundTasks = dataCache.memoryUsage.background_tasks_mb;
  } else {
    vectorIndex = 153.6;
    memoryNodes = 76.8;
    backgroundTasks = 25.6;
  }
  
  charts.memoryBreakdown = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Vector Index', 'Memory Nodes', 'Background Tasks'],
      datasets: [{
        data: [vectorIndex, memoryNodes, backgroundTasks],
        backgroundColor: [
          'rgba(54, 162, 235, 0.8)',
          'rgba(75, 192, 192, 0.8)',
          'rgba(255, 206, 86, 0.8)'
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(255, 206, 86, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'right'
        }
      }
    }
  });
}

/**
 * Initializes memory timeline chart
 */
function initializeMemoryTimelineChart() {
  const ctx = document.getElementById('memory-timeline-chart').getContext('2d');
  
  // Prepare data
  const timestamps = [];
  const totalData = [];
  const vectorData = [];
  const nodesData = [];
  const tasksData = [];
  
  if (dataCache.memoryHistory) {
    dataCache.memoryHistory.forEach(entry => {
      const date = new Date(entry.timestamp);
      timestamps.push(`${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`);
      totalData.push(entry.total_mb);
      vectorData.push(entry.vector_index_mb);
      nodesData.push(entry.memory_nodes_mb);
      tasksData.push(entry.background_tasks_mb);
    });
  } else {
    // Mock data
    for (let i = 0; i < 12; i++) {
      timestamps.push(`${(new Date().getHours() - i) % 24}:00`);
    }
    timestamps.reverse();
    
    // Generate some mock memory usage data
    for (let i = 0; i < 12; i++) {
      const total = 200 + Math.sin(i/2) * 50 + (Math.random() * 10 - 5);
      totalData.push(total);
      vectorData.push(total * 0.6);
      nodesData.push(total * 0.3);
      tasksData.push(total * 0.1);
    }
  }
  
  charts.memoryTimeline = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [
        {
          label: 'Total',
          data: totalData,
          borderColor: 'rgba(75, 192, 192, 1)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          fill: true,
          tension: 0.1
        },
        {
          label: 'Vector Index',
          data: vectorData,
          borderColor: 'rgba(54, 162, 235, 1)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          fill: true,
          tension: 0.1
        },
        {
          label: 'Memory Nodes',
          data: nodesData,
          borderColor: 'rgba(255, 206, 86, 1)',
          backgroundColor: 'rgba(255, 206, 86, 0.1)',
          fill: true,
          tension: 0.1
        },
        {
          label: 'Background Tasks',
          data: tasksData,
          borderColor: 'rgba(255, 99, 132, 1)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          fill: true,
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Memory (MB)'
          }
        }
      }
    }
  });
}

/**
 * Updates all charts with latest data
 */
function updateCharts() {
  // Update dashboard charts
  updateMemoryNodesChart();
  updateVectorOpsChart();
  updateMemoryUsageChart();
  updateBackgroundTasksChart();
  
  // Update operations charts
  updateOperationDurationChart();
  updateOperationSuccessChart();
  
  // Update memory charts
  updateMemoryBreakdownChart();
  updateMemoryTimelineChart();
}

/**
 * Updates memory nodes chart
 */
function updateMemoryNodesChart() {
  if (!charts.memoryNodes || !dataCache.memoryHistory) return;
  
  const timestamps = dataCache.memoryHistory.slice(-6).map(entry => {
    const date = new Date(entry.timestamp);
    return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
  });
  
  const nodeCount = dataCache.memoryHistory.slice(-6).map(entry => entry.memory_nodes_mb);
  
  charts.memoryNodes.data.labels = timestamps;
  charts.memoryNodes.data.datasets[0].data = nodeCount;
  charts.memoryNodes.update();
}

/**
 * Updates vector operations chart
 */
function updateVectorOpsChart() {
  if (!charts.vectorOps || !dataCache.vectorStats) return;
  
  // For now, just update the last value with the current value
  const data = [...charts.vectorOps.data.datasets[0].data];
  data.shift();
  data.push(dataCache.vectorStats.queries_per_second);
  
  charts.vectorOps.data.datasets[0].data = data;
  charts.vectorOps.update();
}

/**
 * Updates memory usage chart
 */
function updateMemoryUsageChart() {
  if (!charts.memoryUsage || !dataCache.memoryHistory) return;
  
  const timestamps = dataCache.memoryHistory.slice(-6).map(entry => {
    const date = new Date(entry.timestamp);
    return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
  });
  
  const memoryData = dataCache.memoryHistory.slice(-6).map(entry => entry.total_mb);
  
  charts.memoryUsage.data.labels = timestamps;
  charts.memoryUsage.data.datasets[0].data = memoryData;
  charts.memoryUsage.update();
}

/**
 * Updates background tasks chart
 */
function updateBackgroundTasksChart() {
  if (!charts.backgroundTasks || !dataCache.backgroundTasks) return;
  
  // Count tasks by status
  const taskCounts = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0
  };
  
  dataCache.backgroundTasks.forEach(task => {
    taskCounts[task.status]++;
  });
  
  charts.backgroundTasks.data.datasets[0].data = [
    taskCounts.pending,
    taskCounts.running,
    taskCounts.completed,
    taskCounts.failed
  ];
  
  charts.backgroundTasks.update();
}

/**
 * Updates operation duration chart
 */
function updateOperationDurationChart() {
  if (!charts.operationDuration || !dataCache.operationStats) return;
  
  const opTypes = [];
  const avgDurations = [];
  const minDurations = [];
  const maxDurations = [];
  
  Object.entries(dataCache.operationStats).forEach(([type, stats]) => {
    opTypes.push(type);
    avgDurations.push(stats.avg_duration_ms);
    minDurations.push(stats.min_duration_ms);
    maxDurations.push(stats.max_duration_ms);
  });
  
  charts.operationDuration.data.labels = opTypes;
  charts.operationDuration.data.datasets[0].data = avgDurations;
  charts.operationDuration.data.datasets[1].data = minDurations;
  charts.operationDuration.data.datasets[2].data = maxDurations;
  
  charts.operationDuration.update();
}

/**
 * Updates operation success chart
 */
function updateOperationSuccessChart() {
  if (!charts.operationSuccess || !dataCache.operationStats) return;
  
  const opTypes = [];
  const successRates = [];
  
  Object.entries(dataCache.operationStats).forEach(([type, stats]) => {
    opTypes.push(type);
    successRates.push(stats.success_rate * 100); // Convert to percentage
  });
  
  charts.operationSuccess.data.labels = opTypes;
  charts.operationSuccess.data.datasets[0].data = successRates;
  
  charts.operationSuccess.update();
}

/**
 * Updates memory breakdown chart
 */
function updateMemoryBreakdownChart() {
  if (!charts.memoryBreakdown || !dataCache.memoryUsage) return;
  
  charts.memoryBreakdown.data.datasets[0].data = [
    dataCache.memoryUsage.vector_index_mb,
    dataCache.memoryUsage.memory_nodes_mb,
    dataCache.memoryUsage.background_tasks_mb
  ];
  
  charts.memoryBreakdown.update();
}

/**
 * Updates memory timeline chart
 */
function updateMemoryTimelineChart() {
  if (!charts.memoryTimeline || !dataCache.memoryHistory) return;
  
  const timestamps = dataCache.memoryHistory.map(entry => {
    const date = new Date(entry.timestamp);
    return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
  });
  
  const totalData = dataCache.memoryHistory.map(entry => entry.total_mb);
  const vectorData = dataCache.memoryHistory.map(entry => entry.vector_index_mb);
  const nodesData = dataCache.memoryHistory.map(entry => entry.memory_nodes_mb);
  const tasksData = dataCache.memoryHistory.map(entry => entry.background_tasks_mb);
  
  charts.memoryTimeline.data.labels = timestamps;
  charts.memoryTimeline.data.datasets[0].data = totalData;
  charts.memoryTimeline.data.datasets[1].data = vectorData;
  charts.memoryTimeline.data.datasets[2].data = nodesData;
  charts.memoryTimeline.data.datasets[3].data = tasksData;
  
  charts.memoryTimeline.update();
}

/**
 * Updates dashboard counters
 */
function updateDashboardCounters() {
  // Memory node count
  if (dataCache.memoryUsage) {
    document.getElementById('memory-node-count').textContent = Math.round(dataCache.memoryUsage.memory_nodes_mb);
  }
  
  // Vector operations per second
  if (dataCache.vectorStats) {
    document.getElementById('vector-ops-per-second').textContent = 
      dataCache.vectorStats.queries_per_second.toFixed(1) + '/s';
  }
  
  // Memory usage
  if (dataCache.memoryUsage) {
    document.getElementById('memory-usage-value').textContent = 
      Math.round(dataCache.memoryUsage.total_mb) + ' MB';
  }
  
  // Background tasks count
  if (dataCache.backgroundTasks) {
    const activeTasks = dataCache.backgroundTasks.filter(
      task => task.status === 'running' || task.status === 'pending'
    );
    document.getElementById('background-tasks-count').textContent = activeTasks.length;
  }
  
  // Update memory panel metrics
  if (dataCache.memoryUsage) {
    document.getElementById('total-memory-usage').textContent = 
      Math.round(dataCache.memoryUsage.total_mb) + ' MB';
    
    document.getElementById('vector-index-memory').textContent = 
      Math.round(dataCache.memoryUsage.vector_index_mb) + ' MB';
    
    document.getElementById('memory-nodes-memory').textContent = 
      Math.round(dataCache.memoryUsage.memory_nodes_mb) + ' MB';
    
    document.getElementById('background-tasks-memory').textContent = 
      Math.round(dataCache.memoryUsage.background_tasks_mb) + ' MB';
  }
  
  // Update vector panel metrics
  if (dataCache.vectorStats) {
    document.getElementById('avg-query-time').textContent = 
      dataCache.vectorStats.avg_query_time_ms.toFixed(2) + ' ms';
    
    document.getElementById('queries-per-second').textContent = 
      dataCache.vectorStats.queries_per_second.toFixed(1) + '/s';
    
    document.getElementById('index-size').textContent = 
      Math.round(dataCache.memoryUsage?.vector_index_mb || 0) + ' MB';
    
    document.getElementById('vector-count').textContent = 
      dataCache.vectorStats.total_vectors.toLocaleString();
    
    document.getElementById('vector-dimensions').textContent = 
      dataCache.vectorStats.dimensions;
    
    document.getElementById('connection-density').textContent = 
      (dataCache.vectorStats.connections / Math.max(1, dataCache.vectorStats.total_vectors)).toFixed(1);
  }
  
  // Update task panel metrics
  if (dataCache.backgroundTasks) {
    const activeTasks = dataCache.backgroundTasks.filter(task => task.status === 'running').length;
    const pendingTasks = dataCache.backgroundTasks.filter(task => task.status === 'pending').length;
    const completedTasks = dataCache.backgroundTasks.filter(task => task.status === 'completed').length;
    const failedTasks = dataCache.backgroundTasks.filter(task => task.status === 'failed').length;
    
    document.getElementById('active-tasks-count').textContent = activeTasks;
    document.getElementById('pending-tasks-count').textContent = pendingTasks;
    document.getElementById('completed-tasks-count').textContent = completedTasks;
    document.getElementById('failed-tasks-count').textContent = failedTasks;
    
    // Update tasks table
    updateTasksTable();
  }
}

/**
 * Updates recent activity table
 */
function updateRecentActivity() {
  const activityTable = document.getElementById('recent-activity-body');
  activityTable.innerHTML = '';
  
  // Take the most recent 5 operations
  const recentOps = dataCache.recentOperations.slice(0, 5);
  
  recentOps.forEach(op => {
    const time = formatTimeDifference(new Date(op.timestamp));
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${time}</td>
      <td>${op.operation_type}</td>
      <td>${op.duration_ms.toFixed(1)}ms</td>
      <td><span class="status-badge ${op.success ? 'success' : 'error'}">${op.success ? 'Success' : 'Error'}</span></td>
    `;
    activityTable.appendChild(row);
  });
  
  // Update operations table as well
  updateOperationsTable();
}

/**
 * Updates operations table
 */
function updateOperationsTable() {
  const operationsTable = document.getElementById('operations-table-body');
  operationsTable.innerHTML = '';
  
  dataCache.recentOperations.forEach(op => {
    const time = formatTimeDifference(new Date(op.timestamp));
    const row = document.createElement('tr');
    
    // Format metadata as JSON string
    const metadata = JSON.stringify(op.metadata, null, 2);
    
    row.innerHTML = `
      <td>${time}</td>
      <td>${op.operation_type}</td>
      <td>${op.duration_ms.toFixed(1)}ms</td>
      <td><span class="status-badge ${op.success ? 'success' : 'error'}">${op.success ? 'Success' : 'Error'}</span></td>
      <td><pre>${metadata}</pre></td>
    `;
    operationsTable.appendChild(row);
  });
}

/**
 * Updates tasks table
 */
function updateTasksTable() {
  const tasksTable = document.getElementById('tasks-table-body');
  tasksTable.innerHTML = '';
  
  dataCache.backgroundTasks.forEach(task => {
    const created = formatTimeDifference(new Date(task.created));
    const row = document.createElement('tr');
    
    // Calculate duration display
    let durationDisplay = task.duration ? `${task.duration.toFixed(1)}ms` : '-';
    
    // Calculate progress display
    const progressPercent = Math.round(task.progress * 100);
    const progressDisplay = `
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progressPercent}%"></div>
        <span>${progressPercent}%</span>
      </div>
    `;
    
    // Actions buttons
    const actionsDisplay = `
      <button class="small-btn view-btn" data-task-id="${task.id}">View</button>
      ${task.status === 'running' ? '<button class="small-btn pause-btn">Pause</button>' : ''}
      ${task.status === 'pending' ? '<button class="small-btn cancel-btn">Cancel</button>' : ''}
    `;
    
    row.innerHTML = `
      <td>${task.id}</td>
      <td>${task.type}</td>
      <td><span class="status-badge ${task.status}">${task.status}</span></td>
      <td>${created}</td>
      <td>${durationDisplay}</td>
      <td>${progressDisplay}</td>
      <td>${actionsDisplay}</td>
    `;
    tasksTable.appendChild(row);
    
    // Add event listeners for task buttons
    row.querySelector('.view-btn').addEventListener('click', () => showTaskDetails(task));
    
    const pauseBtn = row.querySelector('.pause-btn');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        // API call to pause task would go here
        alert(`Pausing task ${task.id} would be implemented in a real system`);
      });
    }
    
    const cancelBtn = row.querySelector('.cancel-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        // API call to cancel task would go here
        alert(`Cancelling task ${task.id} would be implemented in a real system`);
      });
    }
  });
}

/**
 * Shows task details
 */
function showTaskDetails(task) {
  const detailsContainer = document.getElementById('task-details');
  const detailsContent = detailsContainer.querySelector('.task-details-content');
  
  // Format created time
  const created = new Date(task.created).toLocaleString();
  
  // Format task details
  const detailsHTML = `
    <h4>Task ${task.id}</h4>
    <div class="detail-item">
      <span class="detail-label">Type:</span>
      <span class="detail-value">${task.type}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Status:</span>
      <span class="detail-value"><span class="status-badge ${task.status}">${task.status}</span></span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Created:</span>
      <span class="detail-value">${created}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Duration:</span>
      <span class="detail-value">${task.duration ? `${task.duration.toFixed(1)}ms` : '-'}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Progress:</span>
      <span class="detail-value">${Math.round(task.progress * 100)}%</span>
    </div>
    <div class="detail-section">
      <h5>Task Details</h5>
      <pre>${JSON.stringify(task.details, null, 2)}</pre>
    </div>
  `;
  
  detailsContent.innerHTML = detailsHTML;
}

/**
 * Initializes vector visualization
 */
function initializeVectorVisualization() {
  const container = document.getElementById('vector-visualization');
  const width = container.clientWidth;
  const height = container.clientHeight || 400;
  
  // Mock data - random points
  const points = Array.from({ length: 100 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    id: Math.random().toString(36).substring(2, 8),
    cluster: Math.floor(Math.random() * 3)
  }));
  
  // Create SVG
  const svg = d3.select('#vector-visualization')
    .append('svg')
    .attr('width', width)
    .attr('height', height);
  
  // Color scale
  const colorScale = d3.scaleOrdinal()
    .domain([0, 1, 2])
    .range(['#4285F4', '#EA4335', '#34A853']);
  
  // Add circles for each point
  svg.selectAll('circle')
    .data(points)
    .enter()
    .append('circle')
    .attr('cx', d => d.x)
    .attr('cy', d => d.y)
    .attr('r', 5)
    .attr('fill', d => colorScale(d.cluster))
    .attr('stroke', '#fff')
    .attr('stroke-width', 1)
    .on('mouseover', function(event, d) {
      d3.select(this).attr('r', 8);
      
      // Show tooltip
      svg.append('text')
        .attr('id', 'tooltip')
        .attr('x', d.x + 10)
        .attr('y', d.y - 10)
        .text(`Node ID: ${d.id}`)
        .attr('fill', 'black')
        .attr('font-size', '12px');
    })
    .on('mouseout', function() {
      d3.select(this).attr('r', 5);
      d3.select('#tooltip').remove();
    });
  
  // Add some connections between points to simulate the graph
  const links = [];
  for (let i = 0; i < 50; i++) {
    const source = Math.floor(Math.random() * points.length);
    const target = Math.floor(Math.random() * points.length);
    if (source !== target) {
      links.push({
        source: points[source],
        target: points[target]
      });
    }
  }
  
  svg.selectAll('line')
    .data(links)
    .enter()
    .append('line')
    .attr('x1', d => d.source.x)
    .attr('y1', d => d.source.y)
    .attr('x2', d => d.target.x)
    .attr('y2', d => d.target.y)
    .attr('stroke', '#ccc')
    .attr('stroke-width', 0.5);
}

/**
 * Updates chart animations based on settings
 */
function updateChartAnimations() {
  const animationOptions = {
    fast: 200,
    normal: 500,
    slow: 1000,
    off: 0
  };
  
  const duration = animationOptions[config.chartAnimation] || 500;
  
  // Update all charts with new animation duration
  for (const chart of Object.values(charts)) {
    if (chart) {
      chart.options.animation.duration = duration;
    }
  }
}

/**
 * Applies theme based on settings
 */
function applyTheme() {
  const root = document.documentElement;
  
  if (config.theme === 'dark') {
    root.classList.add('dark-theme');
    root.classList.remove('light-theme');
  } else if (config.theme === 'light') {
    root.classList.add('light-theme');
    root.classList.remove('dark-theme');
  } else {
    // Auto - based on system preference
    root.classList.remove('dark-theme');
    root.classList.remove('light-theme');
  }
}

/**
 * Formats a timestamp as a time difference from now
 */
function formatTimeDifference(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  
  if (diffSec < 60) {
    return `${diffSec}s ago`;
  } else if (diffMin < 60) {
    return `${diffMin}m ago`;
  } else if (diffHr < 24) {
    return `${diffHr}h ago`;
  } else {
    return date.toLocaleDateString();
  }
}