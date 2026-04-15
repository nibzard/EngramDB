#!/usr/bin/env python3
"""
EngramDB Inspector Web Interface

This application provides a web-based monitoring and debugging interface for EngramDB,
similar to Chrome DevTools but specialized for database operations, vector indices,
and memory usage monitoring.
"""

import asyncio
import json
import os
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Union

import aiohttp_cors
from aiohttp import web
import jinja2
import aiohttp_jinja2
import os.path
import random
import math

# Import from EngramDB Python bindings
# Mock imports for development - will be replaced with actual imports when available
# import engramdb
# from engramdb import Database, MemoryNode

# Path configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")

# Operation types (matching Rust enums)
OPERATION_TYPES = [
    "VectorSearch",
    "MemoryNodeCreate",
    "MemoryNodeUpdate",
    "MemoryNodeDelete",
    "MemoryNodeRead",
    "DatabaseSave",
    "DatabaseLoad",
    "DatabaseRead",
    "EmbeddingGeneration",
    "BackgroundTask",
    "ConnectionCreate",
    "ConnectionDelete",
    "QueryExecution",
]

# Memory metrics collection
class MetricsCollector:
    """Collects and stores metrics data for the inspector interface"""
    
    def __init__(self, max_history: int = 1000):
        self.operations: List[Dict] = []
        self.max_history = max_history
        self.operation_counts: Dict[str, int] = {op_type: 0 for op_type in OPERATION_TYPES}
        self.operation_durations: Dict[str, List[float]] = {op_type: [] for op_type in OPERATION_TYPES}
        self.memory_usage_history: List[Dict] = []
        self.background_tasks: List[Dict] = []
        self.vector_index_stats: Dict = {
            "total_vectors": 0,
            "dimensions": 0,
            "connections": 0,
            "avg_query_time_ms": 0,
            "queries_per_second": 0,
        }
        
        # Mock data for development
        self._initialize_mock_data()
    
    def _initialize_mock_data(self):
        """Initialize with mock data for development"""
        # Create mock operations
        for i in range(50):
            op_type = OPERATION_TYPES[i % len(OPERATION_TYPES)]
            success = random.random() > 0.1  # 90% success rate
            # Simple approximation of gamma distribution
            duration = random.random() * 20 if op_type != "BackgroundTask" else random.random() * 200
            timestamp = datetime.now() - timedelta(minutes=random.randint(0, 60))
            
            self.record_operation(
                operation_type=op_type,
                duration_ms=duration,
                success=success,
                metadata={"node_id": f"mock-{i}" if "Node" in op_type else None},
                timestamp=timestamp
            )
        
        # Create mock background tasks
        task_statuses = ["running", "pending", "completed", "failed"]
        for i in range(10):
            status = task_statuses[i % len(task_statuses)]
            created = datetime.now() - timedelta(minutes=random.randint(0, 60))
            duration = random.random() * 300 if status in ["completed", "failed"] else None
            
            self.background_tasks.append({
                "id": f"task-{i}",
                "type": "BackgroundTask",
                "status": status,
                "created": created.isoformat(),
                "duration": duration,
                "progress": random.random() if status == "running" else (1.0 if status == "completed" else 0),
                "details": {
                    "description": f"Mock task {i}",
                    "parameters": {"param1": "value1"}
                }
            })
        
        # Initialize vector index stats
        self.vector_index_stats = {
            "total_vectors": 10000,
            "dimensions": 384,
            "connections": 120000,
            "avg_query_time_ms": 4.2,
            "queries_per_second": 42.3,
        }
        
        # Initialize memory usage history
        for i in range(60):
            timestamp = datetime.now() - timedelta(minutes=i)
            # Simple sine wave pattern with noise
            total = 200 + math.sin(i/10) * 50 + (random.random() * 10 - 5)
            self.memory_usage_history.append({
                "timestamp": timestamp.isoformat(),
                "total_mb": total,
                "vector_index_mb": total * 0.6,
                "memory_nodes_mb": total * 0.3,
                "background_tasks_mb": total * 0.1,
            })
        
        # Sort memory usage by timestamp
        self.memory_usage_history.sort(key=lambda x: x["timestamp"])
    
    def record_operation(self, operation_type: str, duration_ms: float, success: bool, 
                        metadata: Optional[Dict] = None, timestamp: Optional[datetime] = None):
        """Record a database operation"""
        if operation_type not in OPERATION_TYPES:
            raise ValueError(f"Unknown operation type: {operation_type}")
        
        if timestamp is None:
            timestamp = datetime.now()
        
        operation = {
            "operation_type": operation_type,
            "timestamp": timestamp.isoformat(),
            "duration_ms": duration_ms,
            "metadata": metadata or {},
            "success": success
        }
        
        # Add to operations list
        self.operations.append(operation)
        if len(self.operations) > self.max_history:
            self.operations.pop(0)
        
        # Update aggregate stats
        self.operation_counts[operation_type] += 1
        self.operation_durations[operation_type].append(duration_ms)
        if len(self.operation_durations[operation_type]) > 1000:
            self.operation_durations[operation_type].pop(0)
    
    def get_recent_operations(self, limit: int = 100, 
                             operation_type: Optional[str] = None,
                             time_filter: Optional[str] = None) -> List[Dict]:
        """Get recent operations with filtering options"""
        filtered_ops = self.operations
        
        # Filter by operation type
        if operation_type and operation_type != "all":
            filtered_ops = [op for op in filtered_ops if op["operation_type"] == operation_type]
        
        # Filter by time
        if time_filter:
            now = datetime.now()
            time_threshold = now
            if time_filter == "last-hour":
                time_threshold = now - timedelta(hours=1)
            elif time_filter == "last-day":
                time_threshold = now - timedelta(days=1)
            elif time_filter == "last-week":
                time_threshold = now - timedelta(weeks=1)
                
            filtered_ops = [
                op for op in filtered_ops 
                if datetime.fromisoformat(op["timestamp"]) >= time_threshold
            ]
            
        # Sort by timestamp (newest first)
        filtered_ops = sorted(filtered_ops, key=lambda x: x["timestamp"], reverse=True)
        
        # Apply limit
        return filtered_ops[:limit]
    
    def get_operation_stats(self) -> Dict:
        """Get aggregate operation statistics"""
        stats = {}
        for op_type in OPERATION_TYPES:
            durations = self.operation_durations[op_type]
            if not durations:
                continue
                
            # Calculate statistics manually without numpy
            count = len(durations)
            avg_duration = sum(durations) / count if count > 0 else 0
            min_duration = min(durations) if durations else 0
            max_duration = max(durations) if durations else 0
            
            # Simple p95 calculation
            if len(durations) > 10:
                sorted_durations = sorted(durations)
                idx = int(0.95 * len(sorted_durations))
                p95 = sorted_durations[idx]
            else:
                p95 = 0
                
            success_count = sum(1 for op in self.operations 
                              if op["operation_type"] == op_type and op["success"])
            success_rate = success_count / max(1, self.operation_counts[op_type])
                
            stats[op_type] = {
                "count": self.operation_counts[op_type],
                "avg_duration_ms": avg_duration,
                "min_duration_ms": min_duration,
                "max_duration_ms": max_duration,
                "p95_duration_ms": p95,
                "success_rate": success_rate
            }
        
        return stats
    
    def get_memory_usage(self) -> Dict:
        """Get current memory usage"""
        if self.memory_usage_history:
            return self.memory_usage_history[-1]
        return {
            "timestamp": datetime.now().isoformat(),
            "total_mb": 0,
            "vector_index_mb": 0,
            "memory_nodes_mb": 0,
            "background_tasks_mb": 0,
        }
    
    def get_memory_usage_history(self, limit: int = 60) -> List[Dict]:
        """Get memory usage history"""
        return self.memory_usage_history[-limit:]
    
    def get_background_tasks(self, status_filter: Optional[str] = None) -> List[Dict]:
        """Get background tasks with optional filtering"""
        if status_filter and status_filter != "all":
            return [task for task in self.background_tasks if task["status"] == status_filter]
        return self.background_tasks
    
    def get_vector_index_stats(self) -> Dict:
        """Get vector index statistics"""
        return self.vector_index_stats
    
    def record_memory_usage(self, total_mb: float, vector_index_mb: float, 
                           memory_nodes_mb: float, background_tasks_mb: float):
        """Record current memory usage"""
        self.memory_usage_history.append({
            "timestamp": datetime.now().isoformat(),
            "total_mb": total_mb,
            "vector_index_mb": vector_index_mb,
            "memory_nodes_mb": memory_nodes_mb,
            "background_tasks_mb": background_tasks_mb,
        })
        
        if len(self.memory_usage_history) > self.max_history:
            self.memory_usage_history.pop(0)

# Shared metrics collector instance
metrics = MetricsCollector()

# Set up the web application
app = web.Application()

# Configure template engine
aiohttp_jinja2.setup(
    app,
    loader=jinja2.FileSystemLoader(TEMPLATES_DIR)
)

# Routes
async def index(request):
    """Serve the main inspector page"""
    return aiohttp_jinja2.render_template('inspect.html', request, {})

# API routes
async def get_recent_operations(request):
    """Get recent operations with optional filtering"""
    params = request.query
    limit = int(params.get('limit', 100))
    operation_type = params.get('type')
    time_filter = params.get('time')
    
    operations = metrics.get_recent_operations(
        limit=limit,
        operation_type=operation_type,
        time_filter=time_filter
    )
    
    return web.json_response(operations)

async def get_operation_stats(request):
    """Get aggregate operation statistics"""
    stats = metrics.get_operation_stats()
    return web.json_response(stats)

async def get_memory_usage(request):
    """Get current memory usage"""
    usage = metrics.get_memory_usage()
    return web.json_response(usage)

async def get_memory_history(request):
    """Get memory usage history"""
    params = request.query
    limit = int(params.get('limit', 60))
    
    history = metrics.get_memory_usage_history(limit=limit)
    return web.json_response(history)

async def get_background_tasks(request):
    """Get background tasks"""
    params = request.query
    status = params.get('status')
    
    tasks = metrics.get_background_tasks(status_filter=status)
    return web.json_response(tasks)

async def get_vector_stats(request):
    """Get vector index statistics"""
    stats = metrics.get_vector_index_stats()
    return web.json_response(stats)

async def record_operation(request):
    """API endpoint to record an operation"""
    try:
        data = await request.json()
        metrics.record_operation(
            operation_type=data['operation_type'],
            duration_ms=data['duration_ms'],
            success=data['success'],
            metadata=data.get('metadata'),
            timestamp=datetime.fromisoformat(data.get('timestamp', datetime.now().isoformat()))
        )
        return web.json_response({"status": "success"})
    except Exception as e:
        return web.json_response({"status": "error", "message": str(e)}, status=400)

# Create and serve static directory if it doesn't exist
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(os.path.join(STATIC_DIR, 'css'), exist_ok=True)
os.makedirs(os.path.join(STATIC_DIR, 'js'), exist_ok=True)

# Set up routes
app.router.add_get('/', index)
app.router.add_static('/static', STATIC_DIR, name='static')

# API routes
app.router.add_get('/api/operations', get_recent_operations)
app.router.add_get('/api/stats', get_operation_stats)
app.router.add_get('/api/memory', get_memory_usage)
app.router.add_get('/api/memory/history', get_memory_history)
app.router.add_get('/api/tasks', get_background_tasks)
app.router.add_get('/api/vector', get_vector_stats)
app.router.add_post('/api/record', record_operation)

# Enable CORS
cors = aiohttp_cors.setup(app, defaults={
    "*": aiohttp_cors.ResourceOptions(
        allow_credentials=True,
        expose_headers="*",
        allow_headers="*",
    )
})

# Apply CORS to all routes
for route in list(app.router.routes()):
    cors.add(route)

# Background task to simulate database activity for demo purposes
async def generate_mock_activity():
    """Generate mock activity data for demonstration"""
    while True:
        # Record a random operation
        op_type = random.choice(OPERATION_TYPES)
        success = random.random() > 0.05  # 95% success rate
        duration = random.random() * 20 if op_type != "BackgroundTask" else random.random() * 200
        
        metrics.record_operation(
            operation_type=op_type,
            duration_ms=duration,
            success=success,
            metadata={"source": "mock"}
        )
        
        # Update memory usage with small variations
        current = metrics.get_memory_usage()
        variation = random.random() * 4 - 2  # Small random variation between -2 and 2
        
        metrics.record_memory_usage(
            total_mb=current["total_mb"] + variation,
            vector_index_mb=current["vector_index_mb"] + variation * 0.6,
            memory_nodes_mb=current["memory_nodes_mb"] + variation * 0.3,
            background_tasks_mb=current["background_tasks_mb"] + variation * 0.1
        )
        
        # Add/update background tasks occasionally
        if random.random() < 0.1:  # 10% chance each loop
            if metrics.background_tasks and random.random() < 0.7:
                # Update an existing task
                task = random.choice(metrics.background_tasks)
                if task["status"] == "running":
                    task["progress"] = min(1.0, task["progress"] + random.random() * 0.2)
                    if task["progress"] >= 1.0:
                        task["status"] = "completed"
                        task["duration"] = random.random() * 300
                elif task["status"] == "pending":
                    task["status"] = "running"
                    task["progress"] = random.random() * 0.1
            else:
                # Create a new task
                task_id = f"task-{int(time.time())}"
                metrics.background_tasks.append({
                    "id": task_id,
                    "type": "BackgroundTask",
                    "status": "pending",
                    "created": datetime.now().isoformat(),
                    "duration": None,
                    "progress": 0.0,
                    "details": {
                        "description": f"Mock task {task_id}",
                        "parameters": {"param1": "value1"}
                    }
                })
                
                # Limit number of tasks
                if len(metrics.background_tasks) > 20:
                    # Remove oldest completed or failed tasks
                    completed_tasks = [t for t in metrics.background_tasks 
                                      if t["status"] in ["completed", "failed"]]
                    if completed_tasks:
                        metrics.background_tasks.remove(min(
                            completed_tasks, 
                            key=lambda x: x["created"]
                        ))
        
        # Update vector stats occasionally
        if random.random() < 0.05:  # 5% chance each loop
            current_stats = metrics.vector_index_stats
            metrics.vector_index_stats = {
                "total_vectors": current_stats["total_vectors"] + random.randint(0, 10),
                "dimensions": current_stats["dimensions"],  # Dimensions don't change
                "connections": current_stats["connections"] + random.randint(0, 100),
                "avg_query_time_ms": current_stats["avg_query_time_ms"] * 0.95 + random.random() * 0.05 * 4,
                "queries_per_second": current_stats["queries_per_second"] * 0.9 + random.random() * 0.1 * 40,
            }
        
        await asyncio.sleep(1)  # Generate data once per second

# Start the mock data generation on app startup
async def start_background_tasks(app):
    app['mock_task'] = asyncio.create_task(generate_mock_activity())

async def cleanup_background_tasks(app):
    app['mock_task'].cancel()
    try:
        await app['mock_task']
    except asyncio.CancelledError:
        pass

app.on_startup.append(start_background_tasks)
app.on_cleanup.append(cleanup_background_tasks)

if __name__ == '__main__':
    web.run_app(app, port=8000)