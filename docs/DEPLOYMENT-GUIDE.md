# TALA Deployment Guide

This guide covers how to deploy TALA from the demo/development environment to a production or pilot environment.

---

## Pre-Deployment Checklist

Before deploying to any environment, verify:

- [ ] All office decisions (D01-D08) are made and approved
- [ ] User checks (T16, T17) have been completed
- [ ] Staff training has been conducted
- [ ] Test results summary: All server tests passing (89/89)
- [ ] Privacy check passing (fictional names only)
- [ ] TypeScript build successful
- [ ] Backup of previous data (if exists)

---

## Deployment Environments

### Development (Current State)
```
Location: Single computer (dev machine)
Access: Local network only (localhost:3040)
Data: Fictional demo data
Backup: Manual, not encrypted
Use: Testing, training, troubleshooting
```

### Pilot Environment (Recommended for First Phase)
```
Location: Dedicated server or secured workstation in HDMP office
Access: Office network only (not internet-exposed)
Data: Real cases starting from [Pilot Start Date]
Backup: Automatic daily, encrypted
Duration: 2 weeks to 1 month (per D08)
Monitoring: Automatic uptime/performance tracking
Transition back: Paper fallback available if problems arise
```

### Production Environment (Phase 2)
```
Location: Secure hosted environment (AWS, Azure, or on-prem server)
Access: Secured with authentication, encrypted connections
Data: All cases
Backup: Encrypted, redundant, tested quarterly
Support: 24/7 on-call if needed
Monitoring: Continuous uptime and security monitoring
```

---

## Step-by-Step Deployment

### Phase 1: Pre-Pilot Deployment (Dev → Pilot Server)

**1. Set Up Pilot Server**

Requirements:
- [ ] Linux or macOS server in HDMP office (or secured VM)
- [ ] Node.js 22.18+ installed
- [ ] PostgreSQL 16+ installed
- [ ] At least 20GB free disk space
- [ ] Network access verified (can reach office machines)

**On the Pilot Server:**

```bash
# 1. Install dependencies
cd /opt/tala-pilot  # or appropriate path
git clone https://github.com/[your-org]/tugon-task-monitoring.git
cd tugon-task-monitoring
npm ci  # Install exact versions from package-lock.json

# 2. Create data directory
mkdir -p /data/tala-pilot/backups
chmod 700 /data/tala-pilot

# 3. Start PostgreSQL (or verify it's running)
# On Linux: sudo systemctl start postgresql
# On macOS: brew services start postgresql

# 4. Create pilot database user (not root)
sudo -u postgres psql <<EOF
CREATE USER tala_pilot WITH PASSWORD '[strong-password]';
CREATE DATABASE tala_pilot OWNER tala_pilot;
GRANT ALL ON DATABASE tala_pilot TO tala_pilot;
EOF

# 5. Configure environment
cp .env.example .env.pilot
# Edit .env.pilot:
#   DATABASE_URL=postgres://tala_pilot:[password]@localhost:5432/tala_pilot
#   NODE_ENV=pilot
#   PORT=3040
#   LOG_LEVEL=info
```

**2. Initialize Pilot Database**

```bash
# This creates all tables and loads seed data (fictional)
npm run db:migrate

# Verify: Check that tables exist
psql -U tala_pilot -d tala_pilot -c "\dt"
# Should show: transmittals, cases, users, offices, etc.
```

**3. Start Pilot Service**

```bash
# Option A: Direct start (for testing)
npm run dev  # Runs on http://localhost:3040

# Option B: Systemd service (for production-like pilot)
# See "Systemd Service Setup" section below

# Option C: PM2 (process manager, recommended for pilot)
npm install -g pm2
pm2 start npm -- run dev --name "tala-pilot"
pm2 save  # Auto-restart on reboot
pm2 logs  # Monitor logs
```

**4. Configure Backup**

```bash
# Create backup script
cat > /opt/tala-pilot/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/data/tala-pilot/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/tala_pilot_$TIMESTAMP.sql"

pg_dump -U tala_pilot -d tala_pilot -F custom -f "$BACKUP_FILE"

# Keep only last 7 days
find $BACKUP_DIR -name "tala_pilot_*.sql" -mtime +7 -delete

echo "Backup completed: $BACKUP_FILE"
EOF

chmod +x /opt/tala-pilot/backup.sh

# Schedule daily backup (crontab)
# Add to crontab: 0 2 * * * /opt/tala-pilot/backup.sh
# (runs daily at 2 AM)
```

**5. Verify Pilot is Running**

```bash
# Test from same machine
curl http://localhost:3040

# Test from another machine on network
# Open browser: http://[pilot-server-ip]:3040/login

# Should see: TALA login page
# Try login: username "records", password "tugon-demo-2026"
```

### Phase 2: Transition to Real Data

**Before Starting Pilot with Real Cases:**

```bash
# 1. Clear demo data (optional, safer to keep as reference)
npm run db:reset-demo -- --yes

# 2. Update seed data with actual office names, positions, signatories
# Edit: seed/demo-accounts.json
#   Change accounts to actual HDMP staff
#   Change signatories to actual approval authorities
#   Keep usernames simple (e.g., "mlopez", "jmitchell")

# 3. Reset and reload with real data
npm run db:reset  # Clears everything
npm run db:migrate  # Reloads with new seed data

# 4. Create additional users/offices as needed
# (Via TALA Settings page, or direct database)

# 5. Configure all D01-D08 decisions in settings
# (See OFFICE-DECISIONS.md)

# 6. Test: Verify staff can sign in with new credentials
```

### Phase 3: Monitor During Pilot

**Daily Checklist:**

```bash
# Check service is running
ps aux | grep "npm run dev"  # Should see running process

# Check logs for errors
npm logs  # or: tail -f /path/to/logs/tala-pilot.log

# Verify backups happened
ls -la /data/tala-pilot/backups/  # Should see today's backup

# Quick database check
psql -U tala_pilot -d tala_pilot -c "SELECT COUNT(*) FROM cases;"
psql -U tala_pilot -d tala_pilot -c "SELECT COUNT(*) FROM events;"
```

**Weekly Checklist:**

- [ ] All staff can sign in
- [ ] Dashboard numbers are accurate
- [ ] At least 1 full case completed (intake → closure)
- [ ] QR codes scanning works
- [ ] Backups are succeeding
- [ ] No errors in logs
- [ ] Performance acceptable (pages load <5s)

**Weekly Backup Test:**

```bash
# Restore backup to test database
LATEST_BACKUP=$(ls -t /data/tala-pilot/backups/*.sql | head -1)

# Create test database
psql -U postgres -c "CREATE DATABASE tala_test;"

# Restore
pg_restore -U postgres -d tala_test $LATEST_BACKUP

# Verify: Can connect and query
psql -U postgres -d tala_test -c "SELECT COUNT(*) FROM cases;"

# Clean up
psql -U postgres -c "DROP DATABASE tala_test;"
```

---

## Systemd Service Setup (Production-Like Pilot)

Create a systemd service file so TALA auto-starts and auto-restarts:

```bash
sudo tee /etc/systemd/system/tala-pilot.service > /dev/null <<EOF
[Unit]
Description=TALA Pilot Service
After=network.target postgresql.service

[Service]
Type=simple
User=tala-pilot  # Create this user: sudo useradd tala-pilot
WorkingDirectory=/opt/tala-pilot
Environment="NODE_ENV=pilot"
Environment="PORT=3040"
ExecStart=/usr/bin/npm run dev
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl enable tala-pilot
sudo systemctl start tala-pilot

# Monitor
sudo systemctl status tala-pilot
sudo journalctl -u tala-pilot -f  # Follow logs
```

---

## Configuration for Different Environments

### Development (.env.dev)
```
NODE_ENV=development
DATABASE_URL=postgres://user:pass@localhost:5432/tala_dev
PORT=3040
LOG_LEVEL=debug
SESSION_TIMEOUT=28800
BACKUP_ENABLED=false
```

### Pilot (.env.pilot)
```
NODE_ENV=pilot
DATABASE_URL=postgres://tala_pilot:pass@localhost:5432/tala_pilot
PORT=3040
LOG_LEVEL=info
SESSION_TIMEOUT=28800
BACKUP_ENABLED=true
BACKUP_SCHEDULE="0 2 * * *"  # 2 AM daily
```

### Production (.env.prod)
```
NODE_ENV=production
DATABASE_URL=postgres://tala_prod:pass@[prod-server]:5432/tala_prod
PORT=3040
HTTPS_ENABLED=true
LOG_LEVEL=warn
SESSION_TIMEOUT=3600
BACKUP_ENABLED=true
BACKUP_SCHEDULE="0 2 * * *"  # 2 AM daily
BACKUP_LOCATION="s3://tala-backups"  # Cloud backup
MONITORING_ENABLED=true
```

---

## Disaster Recovery

### If TALA Service Crashes

**Immediate Response:**

```bash
# 1. Check service status
sudo systemctl status tala-pilot

# 2. Check logs for error
sudo journalctl -u tala-pilot -n 50  # Last 50 lines

# 3. Restart service
sudo systemctl restart tala-pilot

# 4. Wait for startup (usually 5-10 seconds)
sleep 10

# 5. Verify it's running
curl http://localhost:3040/api/health

# 6. If still down, escalate to IT
```

### If Database is Corrupt

**Recovery Steps:**

```bash
# 1. Stop TALA service
sudo systemctl stop tala-pilot

# 2. Find latest good backup
ls -la /data/tala-pilot/backups/
# Pick the most recent backup before the problem occurred

# 3. Create new database
psql -U postgres -c "DROP DATABASE tala_pilot;"
psql -U postgres -c "CREATE DATABASE tala_pilot OWNER tala_pilot;"

# 4. Restore backup
BACKUP_FILE="/data/tala-pilot/backups/tala_pilot_20261220_020000.sql"
pg_restore -U postgres -d tala_pilot -F custom $BACKUP_FILE

# 5. Restart TALA
sudo systemctl start tala-pilot

# 6. Verify
curl http://localhost:3040/api/health
```

### If Network is Down

**Paper Fallback:**

```
1. Stop recording new data in TALA
2. Switch to paper process (pre-printed forms available)
3. Record manually:
   - Case intake forms
   - Transmittal slips
   - Receipt signatures
4. When network/TALA is back:
   - Enter accumulated data
   - Use same date/timestamp from paper
   - Verify totals match paper counts
```

---

## Scaling for Production

### From Pilot (1 server) to Production (Redundancy)

**Single Pilot Server:**
```
   TALA App
   |
   |-- PostgreSQL (local)
   |-- Backups (local USB)
```

**Production Setup (Recommended):**
```
   Load Balancer (Azure/AWS)
   |
   |-- TALA App Server 1
   |-- TALA App Server 2
   |
   |-- PostgreSQL (managed, replicated)
   |
   |-- Backups (encrypted cloud storage)
   |
   |-- Monitoring (continuous uptime/security alerts)
```

**Steps to Scale:**

1. **Split Database** (PostgreSQL move to managed service)
   ```bash
   # In production DB service, restore data
   # Update TALA connection strings
   ```

2. **Add Load Balancer** (distribute traffic)
   ```
   App 1 (3040) \
                 Load Balancer (443)
   App 2 (3040) /
   ```

3. **Enable HTTPS** (required for production)
   ```bash
   # Install certificates (Let's Encrypt recommended)
   # Configure reverse proxy (nginx)
   ```

4. **Set up Monitoring** (uptime, performance, errors)
   ```bash
   # Tools: Datadog, New Relic, Prometheus, etc.
   # Alerting: Automatic alerts if down >5 minutes
   ```

---

## Rollback Plan

If pilot reveals critical problems:

**Decision to Rollback:**
- Manager + Counsel decide (consensus)
- Decision logged with reason

**Rollback Steps:**

```bash
# 1. Stop TALA on pilot server
sudo systemctl stop tala-pilot

# 2. Restore backup from last good day
BACKUP_DATE="20261217"  # Day before problem found
pg_restore -U postgres -d tala_pilot \
  /data/tala-pilot/backups/tala_pilot_${BACKUP_DATE}_020000.sql

# 3. Switch back to paper process
# Notify all staff: "TALA is offline, use paper forms"

# 4. Manual data entry (catch-up)
# Records officer enters any pending items from TALA into paper system

# 5. Post-mortem
# Document what happened, what caused it, how to prevent
```

---

## Handoff to Operations

Before ending pilot:

1. **Operations Manual** (created)
   - [ ] How to start/stop TALA
   - [ ] How to monitor for problems
   - [ ] How to backup and restore
   - [ ] Who to contact for issues

2. **Staff Trained** (documented)
   - [ ] Records Officer on daily operations
   - [ ] Liaison Officer on receipt scanning
   - [ ] Researcher on letter workflows
   - [ ] Admin Head on oversight

3. **Documentation** (complete)
   - [ ] STAFF-TRAINING.md (ongoing)
   - [ ] USER-GUIDE.md (reference)
   - [ ] DECISIONS.md (what was decided)
   - [ ] This deployment guide

4. **Monitoring** (set up)
   - [ ] Automated backups working
   - [ ] Error logs accessible
   - [ ] Performance baseline established
   - [ ] Alert contacts configured

5. **Source Code** (archived)
   - [ ] Deployment version tagged in git
   - [ ] Deployment config backed up
   - [ ] Recovery procedures documented

---

## Checklist Before Going Live

| Item | Done | Date | Who |
|---|---|---|---|
| All D01-D08 decisions approved | [ ] | _____ | _____ |
| User checks (T16, T17) complete | [ ] | _____ | _____ |
| Staff training completed | [ ] | _____ | _____ |
| Pilot server set up and tested | [ ] | _____ | _____ |
| Automated backups configured | [ ] | _____ | _____ |
| Backup restore tested | [ ] | _____ | _____ |
| All staff can sign in | [ ] | _____ | _____ |
| Sample case completed end-to-end | [ ] | _____ | _____ |
| QR codes scanning properly | [ ] | _____ | _____ |
| Dashboard numbers accurate | [ ] | _____ | _____ |
| Monitoring/alerts set up | [ ] | _____ | _____ |
| Go/No-Go decision made | [ ] | _____ | Manager |

**Go/No-Go Decision:**

- [ ] Go: Begin pilot
- [ ] No-Go: Return to paper, debug, reschedule

Manager Signature: ______________________________ Date: ______________

---

## Support During Pilot

**Primary Contact:** [IT Manager / TALA Admin]
**Phone:** [Emergency Number]
**Email:** [Support Email]

**Escalation Path:**
1. First: IT Support (troubleshoot)
2. If system issue: Call Developer
3. If data loss: Activate disaster recovery
4. If security breach: Notify Manager + Counsel

---

**Version:** 0.1.0 (Demo, fictional data)  
**Last Updated:** 24 December 2026  

For questions: Contact [Project Manager]
