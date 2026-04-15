use crate::monitoring::{MetricsCollector, OperationTracker, OperationType};

/// Trait for systems that can be monitored
pub trait Monitorable {
    /// Get a reference to the metrics collector for this component
    fn metrics_collector(&self) -> &MetricsCollector;
    
    /// Start tracking an operation
    fn start_operation(&self, operation_type: OperationType) -> OperationTracker {
        self.metrics_collector().start_operation(operation_type)
    }
}

impl dyn Monitorable {
    /// Track database operation execution time and success
    pub fn track_operation<F, R>(&self, operation_type: OperationType, f: F) -> R
    where
        F: FnOnce() -> R,
    {
        let tracker = self.start_operation(operation_type);
        let result = f();
        // Determine if operation was successful (you might need different logic based on return type)
        let success = true; // This is a simplification
        tracker.complete(success);
        result
    }
    
    /// Track database operation execution time with success/failure
    pub fn track_result_operation<F, R, E>(&self, operation_type: OperationType, f: F) -> Result<R, E>
    where
        F: FnOnce() -> Result<R, E>,
    {
        let tracker = self.start_operation(operation_type);
        let result = f();
        tracker.complete(result.is_ok());
        result
    }
}