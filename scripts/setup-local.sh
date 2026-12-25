#!/bin/bash

# Local development setup without Docker
# Automatically detects Homebrew PostgreSQL (15–18+) and macOS/postgres superusers.

set -e

echo "TUGON Local Setup"
echo "=================="

# Ensure Homebrew PostgreSQL binaries are in PATH on macOS
for ver in 18 17 16 15 14; do
  for prefix in /opt/homebrew/opt /usr/local/opt; do
    if [ -d "${prefix}/postgresql@${ver}/bin" ]; then
      export PATH="${prefix}/postgresql@${ver}/bin:$PATH"
    fi
  done
done

if ! command -v psql >/dev/null 2>&1; then
  echo "❌ psql not found. Install PostgreSQL first (e.g. brew install postgresql@18)."
  exit 1
fi

# Start Homebrew PostgreSQL automatically if not already accepting connections
echo "Checking PostgreSQL connection..."
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    PG_FORMULA=""
    for ver in 18 17 16 15 14; do
      if brew list --formula "postgresql@${ver}" >/dev/null 2>&1; then
        PG_FORMULA="postgresql@${ver}"
        break
      fi
    done
    if [ -z "$PG_FORMULA" ] && brew list --formula postgresql >/dev/null 2>&1; then
      PG_FORMULA="postgresql"
    fi

    if [ -n "$PG_FORMULA" ]; then
      echo "Starting Homebrew service: $PG_FORMULA..."
      brew services start "$PG_FORMULA" >/dev/null 2>&1 || true
      for _ in 1 2 3 4 5 6 7 8 9 10; do
        if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
          break
        fi
        sleep 1
      done
    fi
  fi
fi

if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  echo "❌ Cannot connect to PostgreSQL on localhost:5432"
  echo "   Start PostgreSQL manually (e.g. brew services start postgresql@18)"
  exit 1
fi

# Auto-detect working superuser (macOS Homebrew uses $USER; Linux/Docker uses postgres)
PG_SUPERUSER=""
for candidate in "${PGUSER:-}" "$USER" "postgres"; do
  if [ -n "$candidate" ] && psql -h localhost -U "$candidate" -d postgres -c "SELECT 1" >/dev/null 2>&1; then
    PG_SUPERUSER="$candidate"
    break
  fi
done

if [ -z "$PG_SUPERUSER" ]; then
  echo "❌ PostgreSQL is running, but could not authenticate as '$USER' or 'postgres'."
  echo "   Set PGUSER=<your_pg_superuser> and re-run ./scripts/setup-local.sh"
  exit 1
fi

echo "✓ Connected to PostgreSQL as superuser '$PG_SUPERUSER'"

# Create role and database idempotently
echo "Setting up role 'tugon' and database 'tugon_dev'..."
psql -h localhost -U "$PG_SUPERUSER" -d postgres -tc "SELECT 1 FROM pg_roles WHERE rolname = 'tugon'" | grep -q 1 \
  || psql -h localhost -U "$PG_SUPERUSER" -d postgres -c "CREATE USER tugon WITH PASSWORD 'tugon' SUPERUSER CREATEDB;"

psql -h localhost -U "$PG_SUPERUSER" -d postgres -c "ALTER USER tugon WITH PASSWORD 'tugon' SUPERUSER CREATEDB;" >/dev/null

psql -h localhost -U "$PG_SUPERUSER" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'tugon_dev'" | grep -q 1 \
  || psql -h localhost -U "$PG_SUPERUSER" -d postgres -c "CREATE DATABASE tugon_dev OWNER tugon;"

psql -h localhost -U "$PG_SUPERUSER" -d postgres -c "GRANT ALL PRIVILEGES ON DATABASE tugon_dev TO tugon;" >/dev/null
psql -h localhost -U "$PG_SUPERUSER" -d tugon_dev -c "GRANT ALL PRIVILEGES ON SCHEMA public TO tugon;" >/dev/null

# Install npm dependencies only if missing
if [ ! -d "node_modules" ]; then
  echo "Installing npm dependencies..."
  npm install
fi

# Ensure .env exists
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  cp .env.example .env
  echo "✓ Created .env from .env.example"
fi

# Run migrations
echo "Running database migrations..."
npm run db:migrate

# Load seed data (skip gracefully if already seeded)
echo "Loading seed data..."
if psql -h localhost -U tugon -d tugon_dev -tc "SELECT COUNT(*) FROM offices" 2>/dev/null | grep -q '[1-9]'; then
  echo "⊘ Seed data already present — skipping (run 'npm run db:reset' for a fresh database)"
else
  npm run db:seed
fi

echo ""
echo "✓ Setup complete!"
echo ""
echo "Next steps:"
echo "  npm run dev         # Start Express backend API on :3000"
echo "  npm run dev:site    # Start Next.js frontend on :3001"
echo "  npm run test:unit   # Run backend unit tests"
echo "  npm run test:integration # Run PostgreSQL integration tests"
echo ""
echo "Demo user (from seed data):"
echo "  Username: jane_manager"
echo "  Office: HDMP_LEGAL"
echo "  Roles: manager"
