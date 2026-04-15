//! EngramDB Monitoring and Inspector System
//! 
//! This module provides monitoring capabilities for EngramDB, including performance
//! metrics collection, real-time operation tracking, and visualization for database
//! operations and vector indices.

use std::collections::HashMap;
use std::sync::{Arc, Mutex, RwLock};
use std::time::Instant;

use serde::{Deserialize, Serialize};

/// Enum representing different operation types that can be tracked
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum OperationType {
    VectorSearch,
    MemoryNodeCreate,
    MemoryNodeUpdate,
    MemoryNodeDelete,
    MemoryNodeRead,
    DatabaseSave,
    DatabaseLoad,
    DatabaseRead,
    EmbeddingGeneration,
    BackgroundTask,
    ConnectionCreate,
    ConnectionDelete,
    QueryExecution,
}

/// Represents a single operation tracked by the monitoring system
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OperationMetric {
    /// The type of operation
    pub operation_type: OperationType,
    /// When the operation started
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// How long the operation took (in milliseconds)
    pub duration_ms: f64,
    /// Optional metadata about the operation
    pub metadata: HashMap<String, String>,
    /// Whether the operation succeeded
    pub success: bool,
}

/// Main metrics collection system for EngramDB operations
#[derive(Debug, Clone)]
pub struct MetricsCollector {
    /// Recent operations stored in memory
    recent_operations: Arc<Mutex<Vec<OperationMetric>>>,
    /// Aggregate metrics for each operation type
    aggregate_metrics: Arc<RwLock<HashMap<OperationType, AggregateMetrics>>>,
    /// Maximum number of recent operations to store
    max_recent_operations: usize,
}

/// Aggregate metrics for a specific operation type
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AggregateMetrics {
    /// Total number of operations
    pub count: u64,
    /// Total successful operations
    pub successful: u64,
    /// Total failed operations
    pub failed: u64,
    /// Average duration in milliseconds
    pub avg_duration_ms: f64,
    /// Min duration in milliseconds
    pub min_duration_ms: f64,
    /// Max duration in milliseconds
    pub max_duration_ms: f64,
    /// Operations per second (calculated over last minute)
    pub ops_per_second: f64,
    /// Last time this metric was updated
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

impl Default for AggregateMetrics {
    fn default() -> Self {
        Self {
            count: 0,
            successful: 0,
            failed: 0,
            avg_duration_ms: 0.0,
            min_duration_ms: f64::MAX,
            max_duration_ms: 0.0,
            ops_per_second: 0.0,
            last_updated: chrono::Utc::now(),
        }
    }
}

impl Default for MetricsCollector {
    fn default() -> Self {
        Self::new(1000)
    }
}

impl MetricsCollector {
    /// Create a new metrics collector with a specified capacity for recent operations
    pub fn new(max_recent_operations: usize) -> Self {
        Self {
            recent_operations: Arc::new(Mutex::new(Vec::with_capacity(max_recent_operations))),
            aggregate_metrics: Arc::new(RwLock::new(HashMap::new())),
            max_recent_operations,
        }
    }

    /// Begin tracking a new operation
    pub fn start_operation(&self, operation_type: OperationType) -> OperationTracker {
        OperationTracker {
            operation_type,
            start_time: Instant::now(),
            metadata: HashMap::new(),
            metrics_collector: self.clone(),
        }
    }

    /// Add a completed operation metric directly
    pub fn record_operation(&self, metric: OperationMetric) {
        // Update recent operations
        {
            let mut operations = self.recent_operations.lock().unwrap();
            if operations.len() >= self.max_recent_operations {
                operations.remove(0);
            }
            operations.push(metric.clone());
        }

        // Update aggregate metrics
        {
            let mut agg_metrics = self.aggregate_metrics.write().unwrap();
            let entry = agg_metrics
                .entry(metric.operation_type)
                .or_insert_with(AggregateMetrics::default);

            entry.count += 1;
            if metric.success {
                entry.successful += 1;
            } else {
                entry.failed += 1;
            }

            // Update min/max
            entry.min_duration_ms = entry.min_duration_ms.min(metric.duration_ms);
            entry.max_duration_ms = entry.max_duration_ms.max(metric.duration_ms);

            // Update average (weighted)
            let prev_total = entry.avg_duration_ms * (entry.count - 1) as f64;
            entry.avg_duration_ms = (prev_total + metric.duration_ms) / entry.count as f64;

            // Update ops per second (simple calculation for now)
            // A more sophisticated implementation would use a sliding window
            let now = chrono::Utc::now();
            let time_diff = (now - entry.last_updated).num_milliseconds() as f64;
            if time_diff > 0.0 {
                // Decay the previous value a bit to smooth it out
                let decay_factor = 0.8;
                let new_rate = 1000.0 / time_diff; // convert to operations per second
                entry.ops_per_second = entry.ops_per_second * decay_factor + new_rate * (1.0 - decay_factor);
            }
            entry.last_updated = now;
        }
    }

    /// Get metrics for recent operations
    pub fn get_recent_operations(&self) -> Vec<OperationMetric> {
        self.recent_operations.lock().unwrap().clone()
    }

    /// Get aggregate metrics for all operation types
    pub fn get_aggregate_metrics(&self) -> HashMap<OperationType, AggregateMetrics> {
        self.aggregate_metrics.read().unwrap().clone()
    }

    /// Get aggregate metrics for a specific operation type
    pub fn get_operation_metrics(&self, operation_type: OperationType) -> Option<AggregateMetrics> {
        self.aggregate_metrics
            .read()
            .unwrap()
            .get(&operation_type)
            .cloned()
    }

    /// Clear all metrics
    pub fn clear(&self) {
        {
            let mut operations = self.recent_operations.lock().unwrap();
            operations.clear();
        }
        {
            let mut agg_metrics = self.aggregate_metrics.write().unwrap();
            agg_metrics.clear();
        }
    }
}

/// Helper struct to track an ongoing operation
pub struct OperationTracker {
    operation_type: OperationType,
    start_time: Instant,
    metadata: HashMap<String, String>,
    metrics_collector: MetricsCollector,
}

impl OperationTracker {
    /// Add metadata to the operation
    pub fn with_metadata(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.metadata.insert(key.into(), value.into());
        self
    }

    /// Complete the operation and record its metrics
    pub fn complete(self, success: bool) {
        let duration = self.start_time.elapsed();
        let metric = OperationMetric {
            operation_type: self.operation_type,
            timestamp: chrono::Utc::now(),
            duration_ms: duration.as_secs_f64() * 1000.0,
            metadata: self.metadata,
            success,
        };
        self.metrics_collector.record_operation(metric);
    }
}

/// System statistics collector to track memory and CPU usage
#[derive(Debug, Clone)]
pub struct SystemStatsCollector {
    // Implementation depends on platform-specific details
    // This is a placeholder that would be implemented with platform-specific
    // libraries like sysinfo or similar
}

impl SystemStatsCollector {
    /// Create a new system stats collector
    pub fn new() -> Self {
        Self {}
    }

    /// Get current memory usage of the database
    pub fn memory_usage(&self) -> u64 {
        // Placeholder implementation
        0
    }

    /// Get current CPU usage
    pub fn cpu_usage(&self) -> f32 {
        // Placeholder implementation
        0.0
    }
}

/// Server for the inspector dashboard
/// This would serve a web-based dashboard for viewing metrics
pub struct InspectorServer {
    // Settings and state for the web server
    metrics_collector: MetricsCollector,
    system_stats: SystemStatsCollector,
    port: u16,
}

impl InspectorServer {
    /// Create a new inspector server
    pub fn new(metrics_collector: MetricsCollector, port: u16) -> Self {
        Self {
            metrics_collector,
            system_stats: SystemStatsCollector::new(),
            port,
        }
    }

    /// Start the inspector server in the background
    pub fn start(&self) -> Result<(), String> {
        // In a real implementation, this would start a web server
        // that serves the inspector dashboard
        Ok(())
    }

    /// Stop the inspector server
    pub fn stop(&self) -> Result<(), String> {
        // Stop the web server
        Ok(())
    }
}

/// Integrates with OpenTelemetry for standard metrics exporting
#[derive(Debug, Clone)]
pub struct TelemetryExporter {
    // OpenTelemetry integration would go here
}

impl TelemetryExporter {
    /// Create a new OpenTelemetry exporter
    pub fn new() -> Self {
        Self {}
    }

    /// Export metrics to OpenTelemetry
    pub fn export_metrics(&self, _metrics: &HashMap<OperationType, AggregateMetrics>) {
        // OpenTelemetry export implementation would go here
    }
}

// API for integrating the monitoring system with the database
pub mod api {
    use super::*;

    /// Trait for systems that can be monitored
    pub trait Monitorable {
        /// Get a reference to the metrics collector for this component
        fn metrics_collector(&self) -> &MetricsCollector;
        
        /// Start tracking an operation
        fn start_operation(&self, operation_type: OperationType) -> OperationTracker {
            self.metrics_collector().start_operation(operation_type)
        }
    }
}