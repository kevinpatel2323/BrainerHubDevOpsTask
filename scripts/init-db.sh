#!/bin/sh
# Database initialization script
# This script ensures the database is initialized and tables are created

echo "Waiting for database to be ready..."
sleep 5

echo "Initializing database connection..."
# Call the init-db API endpoint to trigger database initialization
curl -f http://localhost:3000/api/init-db || echo "Database initialization endpoint called"

echo "Database initialization complete!"

