use crate::api::config::EngramDbApiConfig;
use crate::api::error::ApiError;
use crate::api::routes;
use crate::monitoring::api_metrics::{ApiMetricsMiddleware, ApiMetricsState};
use crate::monitoring::inspector::InspectorServer;
use crate::monitoring::MetricsCollector;
use crate::Result;

use rocket::fs::{FileServer, relative};
use rocket::{Build, Rocket};
use rocket_okapi::swagger_ui::{make_swagger_ui, SwaggerUIConfig};
use std::sync::Arc;

/// Configures and starts the EngramDB API server
pub struct EngramDbServer {
    config: EngramDbApiConfig,
    metrics_collector: Arc<MetricsCollector>,
    inspector_port: Option<u16>,
}

impl EngramDbServer {
    /// Creates a new server with the given configuration
    pub fn new(config: EngramDbApiConfig) -> Self {
        Self {
            config,
            metrics_collector: Arc::new(MetricsCollector::new(10000)),
            inspector_port: None,
        }
    }
    
    /// Enables the inspector on the specified port
    pub fn with_inspector(mut self, port: u16) -> Self {
        self.inspector_port = Some(port);
        self
    }

    /// Builds the Rocket instance without launching
    pub fn build(&self) -> Rocket<Build> {
        let metrics_state = ApiMetricsState::new(self.metrics_collector.clone());
        
        // Build the Rocket instance
        let rocket_instance = rocket::build()
            .manage(self.config.clone())
            .manage(metrics_state)
            .attach(ApiMetricsMiddleware)
            .mount("/v1/databases", routes::databases::routes())
            .mount("/v1/memory-nodes", routes::memory_nodes::routes())
            .mount("/v1/search", routes::search::routes())
            .mount("/v1/connections", routes::connections::routes())
            .mount("/v1/embeddings", routes::embeddings::routes())
            .mount("/v1/metrics", routes::metrics::routes())
            .mount("/swagger-ui/", make_swagger_ui(&SwaggerUIConfig {
                url: "../openapi.json".to_owned(),
                ..Default::default()
            }))
            .mount("/", FileServer::from(relative!("static")));
            
        rocket_instance
    }

    /// Launches the API server
    pub async fn launch(self) -> Result<()> {
        // If inspector is enabled, start it in the background
        if let Some(port) = self.inspector_port {
            let collector = self.metrics_collector.clone();
            tokio::spawn(async move {
                let inspector = InspectorServer::new(collector, port);
                if let Err(e) = inspector.start() {
                    eprintln!("Failed to start inspector server: {}", e);
                }
            });
        }
        
        // Launch the Rocket instance
        let result = self.build().launch().await.map_err(|e| {
            ApiError::Internal(format!("Failed to launch server: {}", e))
        })?;
        
        Ok(())
    }
}