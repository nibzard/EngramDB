use crate::api::models::ApiResponse;
use crate::monitoring::api_metrics::ApiMetricsState;
use crate::monitoring::OperationType;
use rocket::get;
use rocket::serde::json::Json;
use rocket::State;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Routes for metrics endpoint
pub fn routes() -> Vec<rocket::Route> {
    rocket::routes![get_metrics, get_recent_operations]
}

/// Aggregate metrics for the API
#[derive(Serialize, Deserialize)]
pub struct ApiMetrics {
    /// Total number of operations
    pub total_operations: u64,
    /// Total number of successful operations
    pub successful_operations: u64,
    /// Failed operations count
    pub failed_operations: u64,
    /// Operations per second
    pub operations_per_second: f64,
    /// Metrics by operation type
    pub operation_metrics: HashMap<String, OperationMetrics>,
}

/// Metrics for a specific operation type
#[derive(Serialize, Deserialize)]
pub struct OperationMetrics {
    /// Count of operations
    pub count: u64,
    /// Successful operations count
    pub successful: u64,
    /// Failed operations count
    pub failed: u64,
    /// Average duration in milliseconds
    pub avg_duration_ms: f64,
    /// Minimum duration in milliseconds
    pub min_duration_ms: f64,
    /// Maximum duration in milliseconds
    pub max_duration_ms: f64,
}

/// Get metrics for the API
#[get("/")]
pub fn get_metrics(
    metrics_state: &State<ApiMetricsState>,
) -> Json<ApiResponse<ApiMetrics>> {
    let collector = metrics_state.collector();
    let aggregate_metrics = collector.get_aggregate_metrics();
    
    // Calculate total metrics
    let mut total_operations = 0;
    let mut successful_operations = 0;
    let mut failed_operations = 0;
    let mut total_ops_per_second = 0.0;
    
    // Convert metrics to the API response format
    let mut operation_metrics = HashMap::new();
    
    for (op_type, metrics) in aggregate_metrics {
        let op_type_str = format!("{:?}", op_type);
        total_operations += metrics.count;
        successful_operations += metrics.successful;
        failed_operations += metrics.failed;
        total_ops_per_second += metrics.ops_per_second;
        
        operation_metrics.insert(op_type_str, OperationMetrics {
            count: metrics.count,
            successful: metrics.successful,
            failed: metrics.failed,
            avg_duration_ms: metrics.avg_duration_ms,
            min_duration_ms: metrics.min_duration_ms,
            max_duration_ms: metrics.max_duration_ms,
        });
    }
    
    // Calculate average ops per second across all operations
    let operations_per_second = if !operation_metrics.is_empty() {
        total_ops_per_second / operation_metrics.len() as f64
    } else {
        0.0
    };
    
    let api_metrics = ApiMetrics {
        total_operations,
        successful_operations,
        failed_operations,
        operations_per_second,
        operation_metrics,
    };
    
    Json(ApiResponse::success(api_metrics))
}

/// Recent operation entry
#[derive(Serialize, Deserialize)]
pub struct RecentOperation {
    /// Operation type
    pub operation_type: String,
    /// Timestamp when the operation occurred
    pub timestamp: String,
    /// Duration in milliseconds
    pub duration_ms: f64,
    /// Whether the operation succeeded
    pub success: bool,
    /// Additional metadata
    pub metadata: HashMap<String, String>,
}

/// Get recent operations
#[get("/operations?<limit>")]
pub fn get_recent_operations(
    metrics_state: &State<ApiMetricsState>,
    limit: Option<usize>,
) -> Json<ApiResponse<Vec<RecentOperation>>> {
    let collector = metrics_state.collector();
    let recent_ops = collector.get_recent_operations();
    
    // Convert to API format and apply limit
    let limit = limit.unwrap_or(100);
    let operations: Vec<RecentOperation> = recent_ops
        .iter()
        .take(limit)
        .map(|op| RecentOperation {
            operation_type: format!("{:?}", op.operation_type),
            timestamp: op.timestamp.to_rfc3339(),
            duration_ms: op.duration_ms,
            success: op.success,
            metadata: op.metadata.clone(),
        })
        .collect();
    
    Json(ApiResponse::success(operations))
}