# TALA: Getting Started Guide

**Complete step-by-step guide for starting, deploying, and testing TALA**

---

## Table of Contents

1. [Quick Start (5 minutes)](#quick-start)
2. [Demo Environment (Local Testing)](#demo-environment)
3. [Pilot Deployment](#pilot-deployment)
4. [Testing & Verification](#testing--verification)
5. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

Before starting, ensure you have:

```bash
# Check Node.js version (need 22.18+)
node --version
# Output should be: v22.18.0 or higher

# Check PostgreSQL version (need 16+)
psql --version
# Output should be: psql (PostgreSQL) 16.x or higher
```

**If not installed:**
- **Node.js:** Download from https://nodejs.org/ (22.18 LTS)
- **PostgreSQL:** Download from https://www.postgresql.org/ (16+)

### Step 1: Navigate to Project

```bash
cd /Users/hdmp/Documents/Codex/Personal\ Project/TUGON/task-monitoring
```

### Step 2: Install Dependencies

```bash
npm ci
# This installs exact versions from package-lock.json
# Takes 2-3 minutes first time
```

### Step 3: Start PostgreSQL (if not running)

```bash
# macOS (if installed via Homebrew):
brew services start postgresql

# macOS (if installed via installer):
# Start via Applications > PostgreSQL > pgAdmin, or:
# /Library/PostgreSQL/[version]/bin/pg_ctl -D /Library/PostgreSQL/[version]/data start

# Linux:
sudo systemctl start postgresql

# Windows (WSL/Git Bash):
sudo service postgresql start
```

### Step 4: Start TALA Demo

```bash
npm run demo
# Output:
# - Database initialized (or existing used)
# - Sample data loaded
# - Server running on http://localhost:3040
# - Ready for access
```

The first time takes ~1 minute (creates sample cases). Subsequent runs are instant.

### Step 5: Open in Browser

```
http://localhost:3040
```

### Step 6: Login

Use any of these demo credentials (password: `tugon-demo-2026`):

| Username | Role | Access |
|---|---|---|
| manager | Manager | Dashboard, oversight |
| adminhead | Admin Head | Approvals, assignments |
| researcher | Researcher | Letter composition |
| records | Records Officer | Intake, registration |
| liaison | Liaison Officer | Delivery, receipts |
| counsel | Counsel | Restricted cases |
| sysadmin | System Admin | Settings, configuration |

---

## Demo Environment

### What You Can Do

✓ Create new legal cases (intake)  
✓ Compose and version letters  
✓ Assign tasks and track workload  
✓ Send transmittals with QR codes  
✓ Record receipts and custody chain  
✓ View dashboard and reports  
✓ Test all features (fictional data)

### How to Reset Demo

If you want to start fresh with sample data:

```bash
npm run db:reset-demo -- --yes
# Deletes all entries you created
# Resets to original sample data
# Keep this for testing
```

### How to Stop TALA

Press `Ctrl+C` in the terminal where TALA is running.

### How to Check if Running

```bash
ps aux | grep "npm run demo"
# If you see the process, TALA is running
```

---

## Pilot Deployment

### Overview

This takes TALA from local demo to a pilot environment that runs continuously.

### Timeline

- **Preparation:** 1-2 weeks (decisions, user checks)
- **Setup:** 1 week (server setup, configuration)
- **Pilot:** 2-4 weeks (real case testing)
- **Total:** 4-8 weeks

### Prerequisites for Pilot

Before deploying, complete:

✓ All office decisions (D01-D08) made and signed  
✓ User checks completed (T16, T17, staff trials)  
✓ Manager approval to proceed  
✓ Dedicated server or VM reserved

### Step 1: Choose Deployment Location

**Option A: Local Development Machine (Quick Test)**
```
Good for: Initial testing, small pilot
Duration: Few hours setup
Cost: Free
Scale: 1-5 users
```

**Option B: Dedicated Server in Office (Recommended Pilot)**
```
Good for: Realistic pilot with real staff
Duration: 1 week setup
Cost: Server hardware
Scale: 5-50 users
```

**Option C: Cloud Hosting (Future Production)**
```
Good for: Production deployment
Duration: 2-3 weeks setup
Cost: AWS/Azure subscription
Scale: 100+ users
```

### Step 2: Set Up Pilot Server

Assuming you're using **Option B: Dedicated Server in Office**

#### On the Pilot Server

1. **Install Requirements**

```bash
# macOS
brew install node
brew install postgresql
brew install git

# Or Linux - Ubuntu/Debian:
sudo apt-get update
sudo apt-get install nodejs postgresql postgresql-contrib git
```

2. **Clone Code**

```bash
# Navigate to desired location
cd /opt/tala  # Or your preferred location

# Clone repository
git clone https://github.com/[your-org]/tugon-task-monitoring.git
cd tugon-task-monitoring

# Install dependencies
npm ci
```

3. **Create Pilot Database**

```bash
# Create database user and database
sudo -u postgres psql <<EOF
CREATE USER tala_pilot WITH PASSWORD 'tala-secure-password-here';
CREATE DATABASE tala_pilot OWNER tala_pilot;
GRANT ALL ON DATABASE tala_pilot TO tala_pilot;
EOF
```

4. **Configure Environment**

```bash
# Create .env file for pilot
cat > .env.pilot << 'EOF'
NODE_ENV=pilot
DATABASE_URL=postgres://tala_pilot:tala-secure-password-here@localhost:5432/tala_pilot
PORT=3040
SESSION_SECRET=your-secret-key-here-min-32-chars
LOG_LEVEL=info
EOF
```

5. **Initialize Database**

```bash
npm run db:migrate
# Creates all tables and loads seed data
```

6. **Update Staff Accounts**

Edit `seed/demo-accounts.json` with actual HDMP staff:

```json
{
  "accounts": [
    {
      "username": "mlopez",
      "name": "Maria Lopez",
      "office": "legal",
      "position": "records_officer"
    },
    // Add other staff...
  ]
}
```

Then reload:

```bash
npm run db:reset-demo -- --yes
```

### Step 3: Start Pilot Service

#### Option A: Foreground (Testing)

```bash
npm run dev
# Runs in foreground
# Kill with Ctrl+C
```

#### Option B: Background (Production-Like)

```bash
# Using PM2 (recommended)
npm install -g pm2

pm2 start npm -- run dev --name "tala-pilot"
pm2 save           # Auto-restart on reboot
pm2 logs          # View logs
pm2 stop tala-pilot  # Stop service
```

#### Option C: Systemd Service (Advanced)

```bash
sudo tee /etc/systemd/system/tala-pilot.service > /dev/null <<EOF
[Unit]
Description=TALA Pilot Service
After=network.target postgresql.service

[Service]
Type=simple
User=tala-pilot
WorkingDirectory=/opt/tala/tugon-task-monitoring
Environment="NODE_ENV=pilot"
ExecStart=/usr/bin/npm run dev
Restart=always

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable tala-pilot
sudo systemctl start tala-pilot
sudo systemctl status tala-pilot
```

### Step 4: Configure Backups

```bash
# Create backup directory
mkdir -p /data/tala-pilot/backups
chmod 700 /data/tala-pilot

# Create backup script
cat > /opt/tala/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/data/tala-pilot/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
pg_dump -U tala_pilot -d tala_pilot -F custom \
  -f "$BACKUP_DIR/tala_pilot_$TIMESTAMP.sql"

# Keep only last 7 days
find $BACKUP_DIR -name "tala_pilot_*.sql" -mtime +7 -delete
EOF

chmod +x /opt/tala/backup.sh

# Schedule daily backup (crontab)
crontab -e
# Add: 0 2 * * * /opt/tala/backup.sh
```

### Step 5: Verify Pilot is Running

```bash
# From the pilot server
curl http://localhost:3040/api/health

# From another machine on network
curl http://[server-ip]:3040/api/health

# Should return: {"status":"ok"}
```

---

## Testing & Verification

### Test 1: Basic Access

```bash
# Step 1: Open browser
http://localhost:3040

# Step 2: Sign in
Username: records
Password: tugon-demo-2026

# Step 3: Verify
- Dashboard should load
- See service cards with case counts
- Can navigate between pages
```

### Test 2: Create Case

```bash
# Step 1: Sign in as "adminhead"
# Step 2: Go to Intake
# Step 3: Click "Submit a new entry"
# Step 4: Fill form:
  - Service: Communications & Correspondence
  - Letter type: Response letter
  - Subject: Test case [date]
  - Requester name: Test user
  - Channel: Email
# Step 5: Click "Submit entry"

# Verification:
✓ Intake created with reference LS-YYYY-NNNN
✓ Records officer can register it
✓ Case appears in dashboard
```

### Test 3: Letter Composition & Transmittal

```bash
# Step 1: As researcher, open the case
# Step 2: Click "Write the letter"
# Step 3: Fill form:
  - Body: "This is a test letter."
  - Recipient: "Outside addressee"
  - Name: "Ms. Test"
# Step 4: Click "Save and submit for review"
# Step 5: As adminhead:
  - Click "Clear and initial"
# Step 6: As manager:
  - Click "Record signature"
# Step 7: As researcher:
  - Click "Send this letter"
  - Create transmittal

# Verification:
✓ QR code appears on slip
✓ Letter prints correctly
✓ Transmittal created with reference TR-YYYY-NNNNN
```

### Test 4: Receipt Recording

```bash
# Step 1: As liaison, go to "/receive"
# Step 2: Scan or enter transmittal reference TR-YYYY-NNNNN
# Step 3: Fill form:
  - Receiver name: Test receiver
  - Pages: 1
  - Condition: good
  - Signature: "Test receiver - Dec 24, 2:00 PM"
# Step 4: Click "Confirm receipt"

# Verification:
✓ Receipt recorded
✓ Case status updates to "Received"
✓ Custody entry appears in case
```

### Test 5: Dashboard Accuracy

```bash
# Step 1: As manager, view dashboard
# Step 2: Note the numbers shown:
  - Open cases per service
  - Overdue tasks
  - Totals at bottom
# Step 3: Click on a number

# Verification:
✓ Clicking number shows matching list
✓ All items in list are correct
✓ No items missing or extra
```

### Test 6: QR Code Scanning

```bash
# Step 1: Create transmittal (as researcher)
# Step 2: Open transmittal slip
# Step 3: Print or screenshot QR code
# Step 4: Scan with phone or QR app

# Verification:
✓ QR code scans successfully
✓ Opens transmittal reference in TALA
✓ Can record receipt from scan
```

### Test 7: Automated Testing

```bash
# Run all tests
npm run check

# Output should show:
✓ names (privacy check)
✓ types (TypeScript)
✓ unit tests (6/6)
✓ server tests (89/89)
✓ load and recovery drill

# All should pass
```

---

## Troubleshooting

### "Port 3040 is already in use"

```bash
# Find what's using it
lsof -i :3040

# Kill the process
kill -9 [PID]

# Or use different port
PORT=3041 npm run demo
```

### "Cannot connect to database"

```bash
# Check PostgreSQL is running
pg_isready

# If not running, start it:
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql

# Check database exists:
psql -U tala_pilot -d tala_pilot -c "SELECT 1;"
```

### "npm ci fails"

```bash
# Clear cache and try again
npm cache clean --force
rm package-lock.json
npm install

# If still fails:
npm install --legacy-peer-deps
```

### "TALA loads but shows blank page"

```bash
# Check browser console for errors (F12)
# Check server logs for errors:
npm run dev
# Should show any errors in terminal

# Try clearing browser cache:
# In Chrome: Ctrl+Shift+Delete
# In Safari: Develop > Empty Caches
```

### "QR code won't scan"

```bash
# Try:
1. Better lighting (try outdoors)
2. Phone camera zoom (don't crop)
3. Different QR scanner app
4. Manual entry of transmittal reference

# If slip is damaged, re-print from TALA
```

### "Database connection refused"

```bash
# Check PostgreSQL running:
brew services list  # macOS

# Check connection settings in .env:
echo $DATABASE_URL

# Try connecting directly:
psql -U tala_pilot -d tala_pilot

# If it asks for password, it's working
# If fails, check PostgreSQL installation
```

### "Backup not running"

```bash
# Check cron logs:
log stream --predicate 'eventMessage contains[cd] "cron"'  # macOS
grep CRON /var/log/syslog  # Linux

# Test backup manually:
/opt/tala/backup.sh

# Check backups created:
ls -la /data/tala-pilot/backups/
```

---

## Daily Operations

### Morning Checklist (5 minutes)

```bash
# 1. Check service running
ps aux | grep "npm run"

# 2. Check no errors in logs
npm logs | tail -20

# 3. Check backups completed
ls -la /data/tala-pilot/backups/
```

### Weekly Checklist (30 minutes)

```bash
# 1. Backup test
./backup.sh
psql -U tala_pilot -d tala_test < /data/tala-pilot/backups/latest.sql
psql -U tala_pilot -d tala_test -c "SELECT COUNT(*) FROM cases;"
psql -U postgres -c "DROP DATABASE tala_test;"

# 2. Check all staff can sign in
# (Manual: test with 1 user from each role)

# 3. Run one complete case
# (Create intake → draft → sign → send → receive → close)

# 4. Performance check
# (Page load time should be <5 seconds)
```

### Monthly Checklist (1 hour)

```bash
# 1. Full test suite
npm run check

# 2. Database integrity
psql -U tala_pilot -d tala_pilot -c "
SELECT * FROM pg_stat_user_tables
ORDER BY seq_scan DESC LIMIT 5;
"

# 3. Disk space
df -h /data/tala-pilot/

# 4. User feedback
# (Gather feedback from Records, Liaison, Researcher)
```

---

## Post-Deployment: Next Steps

### After Pilot Runs Successfully (2-4 weeks)

1. **Gather Results**
   - Document metrics (avg case time, QR scan success, etc.)
   - Collect staff feedback
   - Note any issues found

2. **Evaluate Against Success Criteria**
   - Zero lost cases? ✓/✗
   - QR codes working? ✓/✗
   - Average case time acceptable? ✓/✗
   - Staff report usability 4+/5? ✓/✗
   - All letters printing correctly? ✓/✗

3. **Go/No-Go Decision**
   - **Go:** Extend to other services, then production
   - **No-Go:** Debug issues, reschedule pilot

### Extending to Production (If Go Decision)

```bash
# 1. Scale to production database (managed service)
# 2. Set up multiple app servers
# 3. Add load balancer (reverse proxy)
# 4. Enable HTTPS (SSL certificates)
# 5. Set up continuous monitoring
# 6. Configure 24/7 on-call support

# See DEPLOYMENT-GUIDE.md for details
```

---

## Quick Reference

### Key Files

```
GETTING-STARTED.md        ← You are here
QUICK-START-CHECKLIST.md  ← One-page reference
DEPLOYMENT-GUIDE.md       ← Full deployment procedure
STAFF-TRAINING.md         ← Training manual
USER-CHECKS.md            ← Testing procedures
```

### Key Commands

```bash
npm run demo              # Start demo locally
npm ci                    # Install dependencies
npm run build            # Build for production
npm run check            # Run all tests
npm run db:migrate       # Initialize database
npm run db:reset-demo    # Reset to sample data
```

### Key Ports

```
3040  - TALA application
5432  - PostgreSQL database (default)
```

### Key Credentials (Demo)

```
Password: tugon-demo-2026
Users: manager, adminhead, researcher, records, liaison, counsel, sysadmin
```

---

## Support

| Issue | Solution |
|---|---|
| Can't start TALA | Check Node.js installed (node --version) |
| Database won't connect | Check PostgreSQL running (pg_isready) |
| Port already in use | Use different port (PORT=3041 npm run demo) |
| QR codes won't scan | Try different lighting, app, or manual entry |
| Staff can't sign in | Check database loaded (npm run db:migrate) |

**Contact:** [Project Manager / IT Support]

---

## Glossary

| Term | Meaning |
|---|---|
| **TALA** | Legal services monitoring system |
| **Demo** | Local testing environment (npm run demo) |
| **Pilot** | Real data testing (2-4 weeks) |
| **Production** | Live system for all staff |
| **QR Code** | Scannable code on transmittal slip |
| **Transmittal** | Document dispatch (letter + QR code) |
| **Receipt** | Record of document received |
| **Custody Chain** | History of who held document when |

---

**Last Updated:** 24 December 2026  
**Version:** 1.0  
**Status:** Ready for Pilot

For detailed information, see [DEPLOYMENT-GUIDE.md](docs/DEPLOYMENT-GUIDE.md)
