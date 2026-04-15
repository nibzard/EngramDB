#!/bin/bash
# EngramDB Inspector Demo Script

echo "EngramDB Inspector Demo"
echo "----------------------"
echo "This script demonstrates how to use the EngramDB Inspector Dashboard"
echo

# Make sure the script is executable
chmod +x web/run_inspector.sh

# First approach: CLI with environment variable
echo "Option 1: Starting inspector with CLI"
echo "  ENGRAMDB_INSPECTOR_PORT=9000 cargo run --bin engramdb-cli"
echo "  (Press Ctrl+C to stop and try the next option)"
echo
read -p "Press Enter to continue..."

# Set the environment variable and run the CLI
ENGRAMDB_INSPECTOR_PORT=9000 cargo run --bin engramdb-cli

# Second approach: Web-based interface
echo
echo "Option 2: Starting inspector with web interface"
echo "  ./web/run_inspector.sh"
echo "  (Press Ctrl+C to stop)"
echo
read -p "Press Enter to continue..."

# Run the web inspector
./web/run_inspector.sh

echo
echo "Demo completed."
echo "Try connecting the inspector to your EngramDB database to monitor operations in real-time!"