#!/bin/bash

# Script to run the EngramDB Inspector dashboard

# Ensure we're in the web directory
cd "$(dirname "$0")"

# Check if Python virtual environment exists
if [ ! -d "venv_inspector" ]; then
    echo "Creating Python virtual environment for the inspector..."
    python3 -m venv venv_inspector
    source venv_inspector/bin/activate
    pip install --upgrade pip
    
    # Install dependencies directly (avoiding requirements.txt issues)
    echo "Installing inspector dependencies..."
    pip install aiohttp aiohttp_cors aiohttp_jinja2
else
    source venv_inspector/bin/activate
fi

# Add path to EngramDB module if available
export PYTHONPATH=$PYTHONPATH:$(cd .. && pwd)

# Make script executable
chmod +x app_inspect.py

# Run the Inspector application
echo "Starting EngramDB Inspector on http://localhost:8000"
python app_inspect.py

# Deactivate virtual environment on exit
deactivate