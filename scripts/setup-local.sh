#!/bin/bash

# Local development setup without Docker
# Prerequisites: PostgreSQL 15 running on localhost, npm installed

set -e

echo "TUGON Local Setup"
echo "=================="

# Check PostgreSQL connection
echo "Checking PostgreSQL connection..."
if ! psql -h localhost -U postgres -c "SELECT 1" > /dev/null 2>&1; then
  echo "❌ Cannot connect to PostgreSQL on localhost"
  echo "   Please ensure PostgreSQL 15 is running:"
  echo "   brew services start postgresql@15"
  exit 1
fi

# Create database and user
echo "Setting up database..."
psql -h localhost -U postgres -tc "CREATE USER tugon WITH PASSWORD 'tugon';" 2>/dev/null || true
psql -h localhost -U postgres -tc "ALTER USER tugon WITH PASSWORD 'tugon';" 2>/dev/null || true
psql -h localhost -U postgres -tc "CREATE DATABASE tugon_dev OWNER tugon;" 2>/dev/null || true
psql -h localhost -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE tugon_dev TO tugon;" 2>/dev/null || true

# Install npm dependencies
echo "Installing npm dependencies..."
npm install

# Run migrations
echo "Running database migrations..."
npm run db:migrate

# Load seed data
echo "Loading seed data..."
npm run db:seed

echo ""
echo "✓ Setup complete!"
echo ""
echo "Next steps:"
echo "  npm run dev        # Start development server"
echo "  npm run test       # Run tests"
echo "  npm run all-checks # Run all checks"
echo ""
echo "Demo user (from seed data):"
echo "  Username: jane_manager"
echo "  Office: HDMP_LEGAL"
echo "  Roles: manager"
