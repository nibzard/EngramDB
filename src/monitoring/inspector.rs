use crate::monitoring::MetricsCollector;
use std::sync::Arc;
use std::thread;
use std::time::Duration;
use std::net::{TcpListener, TcpStream};
use std::io::{Read, Write};

#[allow(dead_code)]
/// Server for the inspector dashboard UI
pub struct InspectorServer {
    metrics_collector: Arc<MetricsCollector>,
    port: u16,
    running: bool,
}

impl InspectorServer {
    /// Creates a new inspector server with the given metrics collector and port
    pub fn new(metrics_collector: Arc<MetricsCollector>, port: u16) -> Self {
        Self {
            metrics_collector,
            port,
            running: false,
        }
    }
    
    /// Starts the inspector server in a background thread
    pub fn start(&self) -> Result<(), String> {
        let collector = self.metrics_collector.clone();
        let port = self.port;
        
        // Spawn a thread for the server
        thread::spawn(move || {
            let address = format!("127.0.0.1:{}", port);
            
            match TcpListener::bind(&address) {
                Ok(listener) => {
                    println!("EngramDB Inspector server running on http://{}", address);
                    
                    for stream in listener.incoming() {
                        if let Ok(stream) = stream {
                            // Handle the connection
                            let collector = collector.clone();
                            thread::spawn(move || {
                                handle_connection(stream, collector);
                            });
                        }
                    }
                },
                Err(e) => {
                    eprintln!("Failed to start inspector server: {}", e);
                }
            }
        });
        
        Ok(())
    }
    
    /// Stops the inspector server
    pub fn stop(&mut self) {
        self.running = false;
    }
}

/// Handle an individual HTTP connection
fn handle_connection(mut stream: TcpStream, collector: Arc<MetricsCollector>) {
    let mut buffer = [0; 1024];
    
    // Read the request
    if let Ok(size) = stream.read(&mut buffer) {
        let request = String::from_utf8_lossy(&buffer[..size]);
        let request_line = request.lines().next().unwrap_or("");
        
        // Parse the request
        if request_line.starts_with("GET /") {
            // Determine what resource is being requested
            if request_line.starts_with("GET /api/operations") {
                // Return recent operations as JSON
                let operations = collector.get_recent_operations();
                let json = serde_json::to_string(&operations).unwrap_or_else(|_| "[]".to_string());
                
                let response = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{}",
                    json.len(),
                    json
                );
                
                let _ = stream.write_all(response.as_bytes());
            } else if request_line.starts_with("GET /api/stats") {
                // Return operation stats as JSON
                let stats = collector.get_aggregate_metrics();
                let json = serde_json::to_string(&stats).unwrap_or_else(|_| "{}".to_string());
                
                let response = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{}",
                    json.len(),
                    json
                );
                
                let _ = stream.write_all(response.as_bytes());
            } else {
                // For all other requests, redirect to the web interface
                let response = 
                    "HTTP/1.1 302 Found\r\nLocation: http://localhost:8000\r\n\r\n";
                
                let _ = stream.write_all(response.as_bytes());
            }
        } else {
            // Method not allowed
            let response = 
                "HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\n\r\n";
            
            let _ = stream.write_all(response.as_bytes());
        }
    }
}