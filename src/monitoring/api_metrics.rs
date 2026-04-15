use crate::monitoring::{MetricsCollector, OperationType};
use rocket::{Data, Request, Response};
use rocket::fairing::{Fairing, Info, Kind};
use rocket::http::Status;
use std::sync::Arc;
use std::time::Instant;

/// State object for storing metrics in Rocket
pub struct ApiMetricsState {
    collector: Arc<MetricsCollector>,
}

impl ApiMetricsState {
    /// Create a new API metrics state with the given collector
    pub fn new(collector: Arc<MetricsCollector>) -> Self {
        Self { collector }
    }
    
    /// Get a reference to the metrics collector
    pub fn collector(&self) -> &MetricsCollector {
        &self.collector
    }
}

/// Middleware for collecting API metrics
pub struct ApiMetricsMiddleware;

#[rocket::async_trait]
impl Fairing for ApiMetricsMiddleware {
    fn info(&self) -> Info {
        Info {
            name: "API Metrics Middleware",
            kind: Kind::Request | Kind::Response,
        }
    }

    async fn on_request(&self, request: &mut Request<'_>, _: &mut Data<'_>) {
        // Start timing the request
        let start_time = Instant::now();
        request.local_cache(|| start_time);
    }

    async fn on_response<'r>(&self, request: &'r Request<'_>, response: &mut Response<'r>) {
        // Get the metrics collector from state
        if let Some(metrics_state) = request.rocket().state::<ApiMetricsState>() {
            // Get the start time
            let start_time = request.local_cache(|| Instant::now());
            let duration_ms = start_time.elapsed().as_secs_f64() * 1000.0;
            
            // Determine operation type based on route
            let operation_type = determine_operation_type(request);
            
            // Record the operation
            let success = response.status() < Status::BadRequest;
            
            // Create metadata for the operation
            let mut metadata = std::collections::HashMap::new();
            metadata.insert("route".to_string(), request.uri().path().to_string());
            metadata.insert("method".to_string(), request.method().to_string());
            metadata.insert("status".to_string(), response.status().code.to_string());
            
            // Start and complete the operation tracker
            let tracker = metrics_state.collector().start_operation(operation_type)
                .with_metadata("route", request.uri().path())
                .with_metadata("method", request.method().to_string())
                .with_metadata("status", response.status().code.to_string());
            
            tracker.complete(success);
        }
    }
}

/// Map request path to an operation type
fn determine_operation_type(request: &Request) -> OperationType {
    let path = request.uri().path();
    let method = request.method();
    
    match (method.as_str(), path) {
        // Memory node operations
        ("GET", p) if p.starts_with("/v1/memory-nodes") && !p.contains("/search") => 
            OperationType::MemoryNodeRead,
        ("POST", p) if p.starts_with("/v1/memory-nodes") => 
            OperationType::MemoryNodeCreate,
        ("PUT", p) if p.starts_with("/v1/memory-nodes") => 
            OperationType::MemoryNodeUpdate,
        ("DELETE", p) if p.starts_with("/v1/memory-nodes") => 
            OperationType::MemoryNodeDelete,
            
        // Search operations
        ("POST", p) if p.contains("/search") => 
            OperationType::VectorSearch,
            
        // Connection operations
        ("POST", p) if p.starts_with("/v1/connections") => 
            OperationType::ConnectionCreate,
        ("DELETE", p) if p.starts_with("/v1/connections") => 
            OperationType::ConnectionDelete,
            
        // Database operations
        ("GET", p) if p.starts_with("/v1/databases") => 
            OperationType::DatabaseRead,
        ("POST", p) if p.starts_with("/v1/databases") => 
            OperationType::DatabaseLoad,
        ("PUT", p) if p.starts_with("/v1/databases") => 
            OperationType::DatabaseSave,
            
        // Embedding operations
        ("POST", p) if p.starts_with("/v1/embeddings") => 
            OperationType::EmbeddingGeneration,
            
        // Default for other routes
        _ => OperationType::QueryExecution,
    }
}