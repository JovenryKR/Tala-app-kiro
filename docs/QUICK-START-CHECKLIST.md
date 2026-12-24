# TALA Quick Start Checklist

A one-page quick reference for deploying and verifying TALA before the pilot.

---

## Pre-Pilot (Week 1-2)

### User Checks (1 week)
- [ ] **T16 - Print Testing**
  - [ ] Print A4 letter, verify at 100%
  - [ ] Print Long letter, verify at 100%
  - [ ] Verify QR codes scan from prints
  - **Owner:** Records Officer
  - **Time:** 2 hours

- [ ] **T17 - Mobile & Accessibility**
  - [ ] Test on real phone (access, QR scan, receipt form)
  - [ ] Test with screen reader (keyboard + voice)
  - [ ] Test keyboard-only navigation
  - **Owner:** Any user (accessibility testing optional)
  - **Time:** 2-3 hours

- [ ] **Staff Trials** (3-4 hours each)
  - [ ] Records Officer: Register intakes, track progress
  - [ ] Liaison Officer: Receive packages, record receipts
  - [ ] Researcher: Draft, transmit, handle responses
  - [ ] Admin Head: Assign, escalate, approve

### Office Decisions (1-2 weeks)
- [ ] **D01:** Service 4 workflow (who does each step)
  - **Decision Owner:** Manager
  - **Input:** Admin Head, Counsel
  - **Time:** 1-2 hours

- [ ] **D02:** Deadlines & calendar
  - **Decision Owner:** Manager + HR
  - **Input:** Admin Head
  - **Time:** 1 hour (+ time to gather holidays)

- [ ] **D03:** Letter specification
  - **Decision Owner:** Manager
  - **Input:** Records, Communications
  - **Time:** 2 hours (sample print + review)

- [ ] **D04:** Metrics definitions
  - **Decision Owner:** Manager
  - **Input:** Admin Head, Counsel
  - **Time:** 1 hour

- [ ] **D05:** Restricted cases (Service 6)
  - **Decision Owner:** Manager + Counsel
  - **Input:** Records, Privacy Officer
  - **Time:** 1-2 hours

- [ ] **D06:** Hosting & support
  - **Decision Owner:** IT + Manager
  - **Input:** System Admin
  - **Time:** 1 hour

- [ ] **D07:** Routes & authority (all services)
  - **Decision Owner:** Counsel + Manager
  - **Input:** Admin for each service
  - **Time:** 2-3 hours

- [ ] **D08:** Pilot scope & success
  - **Decision Owner:** Manager
  - **Input:** Admin Head, all staff
  - **Time:** 1-2 hours

**Total Time:** 2-3 weeks (concurrent, not sequential)

---

## Deployment (Week 3)

### Server Setup (3-4 hours)
```bash
# 1. Provision server or VM
# - Linux or macOS
# - Node.js 22.18+
# - PostgreSQL 16+
# - 20GB free disk

# 2. Clone code
git clone https://github.com/[org]/tugon-task-monitoring.git
cd tugon-task-monitoring

# 3. Install
npm ci

# 4. Create database
# - User: tala_pilot
# - Database: tala_pilot
# - Password: [strong]

# 5. Initialize
npm run db:migrate

# 6. Configure backups
# - Create: /data/tala-pilot/backups/
# - Script: backup.sh (daily at 2 AM)

# 7. Start service
npm run dev  # or systemd/pm2 for persistent

# 8. Verify
curl http://localhost:3040/api/health
```

### Configuration (2-3 hours)
- [ ] Update staff accounts (seed/demo-accounts.json)
- [ ] Update offices (seed data)
- [ ] Load D01-D08 decisions into Settings
- [ ] Set holiday calendar
- [ ] Configure letter types (D03 spec)
- [ ] Enable/disable services as needed

### Verification (1 hour)
- [ ] All staff can sign in with new credentials
- [ ] Dashboard loads, shows correct staff
- [ ] At least 1 test case created and tracked
- [ ] QR code generates and scans
- [ ] Backup completed successfully
- [ ] Error logs are clean

**Deployment Total:** 1 week

---

## Pilot Execution (2-4 weeks)

### Daily Checklist
```
Every morning (5 min):
  [ ] Service running? ps aux | grep npm
  [ ] No errors? tail -f logs
  [ ] Backup succeeded? ls -la /data/tala-pilot/backups/
```

### Weekly Checklist
```
Every Friday (30 min):
  [ ] All staff can sign in
  [ ] Dashboard numbers make sense
  [ ] At least 1 full case completed
  [ ] QR codes working
  [ ] Backups all present
  [ ] No errors in logs
  [ ] Performance acceptable (<5s page load)
  
Weekly Backup Test (20 min):
  [ ] Restore latest backup to test DB
  [ ] Query it successfully
  [ ] Delete test DB
```

### Emergency Response
```
If service down:
  1. Check: systemctl status tala-pilot
  2. Check: Logs for error
  3. Restart: systemctl restart tala-pilot
  4. Wait: 10 seconds
  5. Verify: curl http://localhost:3040/api/health
  6. If still down: Restore from backup
```

---

## Post-Pilot Decision (Week 5)

### Success Criteria Review
- [ ] Zero lost cases
- [ ] QR codes working (100% scan rate)
- [ ] Average case time < [target] days
- [ ] Zero security incidents
- [ ] Staff report usability 4+/5
- [ ] Letters printing correctly
- [ ] Mobile access works
- [ ] Dashboard numbers match physical

### Go/No-Go Decision
- **Go:** Extend to other services
- **No-Go:** Debug, reschedule pilot
- **Modified Go:** Partial services only

**Decision Maker:** Manager + Counsel

---

## Document Checklist

| Document | Status | Completed By |
|---|---|---|
| USER-GUIDE.md | ✓ Done | Development |
| STAFF-TRAINING.md | ✓ Done | Development |
| USER-CHECKS.md | ✓ Done | Development |
| OFFICE-DECISIONS.md | ✓ Done | Development |
| DEPLOYMENT-GUIDE.md | ✓ Done | Development |
| RELEASE-NOTES-v0.1.0.md | ✓ Done | Development |
| Decisions D01-D08 | ⏳ Manager | Manager |
| Operations Manual | ⏳ IT | IT (after deploy) |
| Staff Training Completion | ⏳ Each role | Staff |
| User Checks Completion | ⏳ Testers | Records/Liaison/User |

---

## Key Contacts

| Role | Name | Phone | Email |
|---|---|---|---|
| Project Manager | [Name] | [Phone] | [Email] |
| Development Lead | [Name] | [Phone] | [Email] |
| System Admin / IT | [Name] | [Phone] | [Email] |
| Manager (Decision) | [Name] | [Phone] | [Email] |
| Counsel | [Name] | [Phone] | [Email] |

---

## Quick Links

- Login: http://localhost:3040 (or your server IP)
- Docs: `docs/` folder in repo
- Issues: [Issue tracker URL]
- Support: [Support contact]

---

## Notes

```
Pre-Pilot To-Dos:
_________________________________________
_________________________________________
_________________________________________

Deployment Issues:
_________________________________________
_________________________________________
_________________________________________

Pilot Observations:
_________________________________________
_________________________________________
_________________________________________

Post-Pilot Actions:
_________________________________________
_________________________________________
_________________________________________
```

---

**Version:** 0.1.0  
**Last Updated:** 24 December 2026
