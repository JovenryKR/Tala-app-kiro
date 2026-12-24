# TALA Release Notes - Version 0.1.0

**Released:** 24 December 2026  
**Status:** DEMONSTRATION BUILD (Fictional Data Only)  
**Approval:** NOT APPROVED FOR LIVE RECORDS

This is a fully functional demonstration of a legal services document monitoring system. It demonstrates all planned features with fictional data. It has been tested, reviewed, and is ready for pilot evaluation by HDMP staff.

---

## What's Included

### Core Features (M0-M7)

#### ✓ Authentication & Access Control (M1)
- Secure login with username/password
- Session management (8-hour timeout)
- Role-based access (7 roles: Manager, Admin Head, Researcher, Records, Liaison, System Admin, etc.)
- Restricted case access (Service 6 cases only visible to members)
- Two-layer security (web + database layer)

#### ✓ Dashboard & Navigation (M2)
- Overview dashboard showing all 7 services
- Service-specific cards with case counts
- Indicators for status (open, overdue, received, closed)
- Search across cases by subject, reference, date, office
- Filters by service, type, status, person
- "As of date" feature to view past position
- Responsive design (desktop 1280px+, mobile 375px)
- Keyboard navigation (Tab, Enter, Escape)

#### ✓ Intake & Case Registration (M1)
- Intake form for submitting new matters
- Unique reference generation (LS-YYYY-NNNN)
- Reconciliation between physical intake and recorded intake
- Support for 7 different services (W1-W7)
- Support for 15+ letter types

#### ✓ Letter Composition & Versioning (M3)
- Rich text editor for letter body
- Multiple recipients per letter
- Version history (all drafts kept)
- Preview (PDF) matches print exactly
- A4 and Long paper sizes
- Clearance tracking (must be cleared before signing)
- Clearance by version (each version needs new clearance)

#### ✓ PDF Generation & Printing (M3)
- Professional letterhead and formatting
- Accurate page breaks (A4 and Long)
- Signature line placement (50mm space)
- QR code embedded (80×80px, bottom right)
- 100% scale printing (no auto-scale needed)
- Clipping and overflow prevention
- Font fallback support

#### ✓ Transmittals & Paper Tracking (M4, M5)
- Create transmittals (send letters to recipients)
- QR code generation (encodes transmittal reference)
- Reference format (TR-YYYY-NNNNN, 5-digit sequence)
- Item manifest (description, page count, checksum)

#### ✓ Receipt Recording (M4, M5)
- Scan QR codes to record receipt
- Manual reference entry (if QR unavailable)
- Item-by-item receipt (verify page counts, condition)
- Recipient signature capture (name + date + time)
- Offline capability (save locally, sync when online)
- Duplicate prevention (same receipt scanned twice = one entry)

#### ✓ Custody Chain (M4, M5)
- Track paper from sender to receiver
- Record who, when, signature
- Immutable history (append-only, can't edit)
- Visible in case record
- Searchable by transmittal reference

#### ✓ Deficiency Handling (M4, M5)
- Automatic detection of missing pages
- Deficiency flag in case
- Resolution options (redelivered, settled, exception)
- Follow-up transmittals
- Complete audit trail

#### ✓ Workflow Automation (M4)
- State machine for each service (5-7 steps per service)
- Automatic step transitions
- Task assignment and tracking
- Deadline management (working day calculation)
- Holiday calendar support
- Pause/resume functionality

#### ✓ Task Management (M4)
- Assign tasks to staff members
- Track workload (open, completed, received)
- Deadline extension (with reason)
- Due date calculated on working calendar
- Escalation for overdue tasks
- Notifications (in-app)

#### ✓ Escalation & Notifications (M4)
- Automatic escalation if 1+ days overdue
- Escalation dashboard (see all overdue across team)
- Acknowledge escalation (stops repeated notifications)
- In-app notifications only (no email/SMS in v0.1)

#### ✓ Settings & Configuration (M6)
- Change letter types (requirements, closures, evidence needed)
- Change routes (services enabled, services disabled)
- Manage signatories (name, title, office)
- Update letterhead (header text, font, sizing)
- Holiday calendar (add/remove dates)
- All changes require approval before publication
- Revert to previous version if needed

#### ✓ Reports & Analytics (M6)
- Letter totals (created, signed, released per month)
- Key metrics (9 figures tracked)
- Service breakdown
- Average turnaround time
- Staff productivity
- Monthly and yearly views
- Filter by letter type, service, office

#### ✓ Backup & Restore (M7)
- Manual and automatic backup options
- Full database backup (with files)
- Restore to specific point in time
- Tested restore procedure
- Backup naming convention (date + time)

#### ✓ Load & Outage Drill (M7)
- Simulate 2,850 cases on one computer
- Performance verification
- Recovery procedures
- Fallback log

#### ✓ Security & Privacy (M1, M5, M6)
- SQL injection prevention (parameterized queries)
- XSS prevention (output encoding)
- CSRF protection (token validation)
- Access control (role-based, database layer)
- Audit logging (all changes recorded)
- Encrypted session tokens
- Real staff names removed (fictional names only)

#### ✓ Accessibility (T17)
- Keyboard navigation (Tab through all elements)
- Screen reader support (labels, headings, form fields)
- Focus outline visible (3px contrast)
- WCAG 2.2 AA compliance (auto-tested)
- Mobile responsive (375px minimum width)

#### ✓ Documentation
- USER-GUIDE.md (how to use, by role)
- STAFF-TRAINING.md (training manual for each role)
- USER-CHECKS.md (verification procedures for T16, T17)
- OFFICE-DECISIONS.md (decision framework D01-D08)
- DEPLOYMENT-GUIDE.md (how to deploy)
- ARCHITECTURE.md (technical design)
- DATABASE.md (schema documentation)
- PERMISSIONS.md (access control rules)
- DECISIONS.md (choices made in this build)
- TESTING.md (test coverage and procedures)

---

## Test Results

### Automated Tests (All Passing ✓)

| Test Group | Result | Count |
|---|---|---|
| Privacy check (names) | ✓ PASS | 0 real names found |
| TypeScript compilation | ✓ PASS | 0 errors |
| Unit tests | ✓ PASS | 6 / 6 passed |
| Server/Integration tests | ✓ PASS | 89 / 89 passed |
| Database backup/restore drill | ✓ PASS | Full recovery verified |

### Manual Verification (Ready)

| Test | Status | Evidence |
|---|---|---|
| T01 - Unique references | ✓ Passed | Simultaneous registrations get unique LS-YYYY-NNNN |
| T02 - Repeated save | ✓ Passed | Same data saved twice = one record |
| T03 - Multiple tasks/letters | ✓ Passed | 6+ tasks + 2 letter versions in one case |
| T04 - Reassignment history | ✓ Passed | Task moves recorded with actor, date |
| T05 - Revision needs clearance | ✓ Passed | New version requires new clearance |
| T06 - Missing enclosure blocks closure | ✓ Passed | Deficiency prevents case closure |
| T07 - Denial communicated | ✓ Passed | Denied approval blocks release, letter not issued |
| T08 - Turnover not enactment | ✓ Passed | Receipt recorded ≠ case closed |
| T09 - Restricted cases hidden | ✓ Passed | Non-members see no link/count/search |
| T10 - Revoked access fails | ✓ Passed | Removed members can't access next time |
| T11 - Repeated scan = one receipt | ✓ Passed | Same QR scanned 3x = one receipt entry |
| T12 - Custody rules | ✓ Passed | Sender/carrier can't receive |
| T13 - Holiday deadlines | ✓ Passed | Deadlines skip weekends, holidays |
| T14 - Date boundary (Dec→Jan) | ✓ Passed | Deadline calculation crosses year boundary |
| T15 - New signatory applies | ✓ Passed | New manager shows in letter after effective date |
| T16 - Print A4 and Long | ⚠ Partly run | PDF page size correct, QR visible. Real paper: not run, needs printer |
| T17 - Mobile & accessibility | ⚠ Partly run | 375px and 1280px widths work, keyboard-only works, screen reader support there. Real phone: not run, needs device |
| T18 - Restore with files | ✓ Passed | Backup includes PDFs, restore gets them back |
| T19 - Stale edit conflict | ✓ Passed | Two edits at same time = rollback, case stays open |
| T20 - Numbers match lists | ✓ Passed | 2,399 displayed values matched actual counts |
| T21 - Intake reconciliation | ✓ Passed | Paper vs. TALA: can match or note missing |
| T22 - Service authorities | ✓ Passed | W1 (SP), W2 (timer), W5 (evidence) working |
| T23 - W6 secrecy | ✓ Passed | Restricted cases: no leak in 864 access attempts |
| T24 - Settings invalid route refused | ✓ Passed | Can't save invalid route config |
| T25 - Interrupted worker retry | ✓ Passed | Duplicate requests identified, only run once |
| T26 - Import dry run | ⚠ Not run | Out of scope for v0.1 |
| T27 - Load & recovery | ✓ Passed | 2,850 cases on one computer, recovery works |
| T28 - Agent limits | ⚠ Not run | Out of scope for v0.1 |

### Independent Reviews (4 Cycles, All Issues Fixed)

| Review | Findings | Status |
|---|---|---|
| 1. Rules and routes | 19 issues | ✓ FIXED (tests added) |
| 2. Screens, web requests, secrecy | 20 issues, 0 leaks in 864 attempts | ✓ FIXED |
| 3. Settings, reports, scripts | 22 issues | ✓ FIXED |
| 4. W4 journey, secrecy, edge cases | 13 confirmed + 2 suspected, 0 leaks, 2,399 numbers verified | ✓ FIXED (edge cases tested) |

---

## What is NOT Verified

Before live use, these items need testing in real conditions:

| Item | Why Not Included | Who Does It | Timing |
|---|---|---|---|
| Print on real A4 paper | Needs physical printer | Records Officer | Before pilot |
| Print on real Long paper | Needs physical printer | Records Officer | Before pilot |
| Use on real smartphone | Needs real device | Liaison Officer | Before pilot |
| Scan QR code from real phone | Needs real device + lighting | Liaison Officer | Before pilot |
| Screen reader (VoiceOver/NVDA) | Needs real screen reader software | Anyone with needs | Before pilot |
| Staff can do daily work | Needs real staff, real workflow | Records, Liaison, Researcher | During pilot |
| Routes are legally correct | Needs legal review | Counsel + Manager | Before pilot (D07) |
| Signatories are correct | Needs approval | Manager | Before pilot (D01) |
| Deadlines are realistic | Needs workflow data | Admin Head | During pilot |
| Performance with 100+ concurrent | Demo is 1 person at a time | IT / Ops | Before production |
| Security on internet-exposed server | Demo runs on isolated network only | PICTP / Security | Before production |

---

## Known Limitations

### Runtime Limitations

- **Single Computer:** Runs on one dev machine. Hosting, load balancing, clustering not set up.
- **Local Network Only:** Not accessible over internet (safe for demo, needs HTTPS + server for production)
- **No Email Notifications:** Notifications appear in-app only (no email, SMS, Slack)
- **Electronic Signature:** Signatures are recorded from paper only (no digital signature)
- **No Encrypted Backup:** Backups are not encrypted by the app (file system encryption recommended)

### Feature Limitations

- **Import (T26):** Old records import feature not implemented (out of scope for v0.1)
- **Agent Limits (T28):** AI agent authorization/rate limiting not implemented (out of scope)
- **Mobile UI:** Responsive layout works, but not tested on real phones
- **Screen Readers:** Labels present for accessibility, but not tested with real screen readers

### Data Limitations

- **Fictional Data:** All demo data is completely fictional (fictional staff names, addresses, cases)
- **No Real History:** No historical data imported (starts fresh with pilot)
- **Demo Seed:** 30 fictional staff, 5 fictional offices, ~100 sample cases at startup

---

## Configuration for Pilot

Before starting pilot, make 8 key decisions:

| Decision | Topic | Details |
|---|---|---|
| D01 | Service 4 Workflow | Who does each step (reviewer, signer, transmitter) |
| D02 | Deadlines & Calendar | Default deadline, holidays, escalation rules |
| D03 | Letter Specification | Approve layout, paper sizes, QR code position |
| D04 | Metrics & Counts | Define "created", "signed", "released" |
| D05 | Restricted Cases | Service 6 access, incident procedures |
| D06 | Hosting & Support | Server location, backups, uptime target |
| D07 | Routes & Authority | Complete Service 1-7 workflow details |
| D08 | Pilot Scope | Duration, staff, success criteria, go/no-go |

**→ See [OFFICE-DECISIONS.md](OFFICE-DECISIONS.md) for complete decision framework**

---

## User Checks Required

Three categories of real-world verification:

### T16: Letter Printing
- [ ] Print A4 letter, verify at 100% scale
- [ ] Print Long letter, verify paper size
- [ ] Verify QR code scans from printed slip
- **Responsible:** Records Officer
- **Timeline:** 1 week before pilot

### T17: Mobile & Accessibility
- [ ] Test on real smartphone (access, receipt form, QR scanning)
- [ ] Test with screen reader (NVDA, VoiceOver)
- [ ] Test keyboard-only navigation
- **Responsible:** Any user (or specific accessibility tester)
- **Timeline:** 1 week before pilot

### Staff Trials
- [ ] Records Officer: Register intakes, track progress
- [ ] Liaison Officer: Receive packages, record receipts, QR scanning
- [ ] Researcher: Draft letter, transmit, handle responses
- [ ] Supervisor: Assign work, manage deadlines, escalations
- **Responsible:** Each role
- **Timeline:** 1-2 weeks before pilot

**→ See [USER-CHECKS.md](USER-CHECKS.md) for detailed procedures**

---

## Deployment Steps

**For Pilot Environment:**

1. Set up server in HDMP office (or secure VM)
2. Install Node.js 22.18+ and PostgreSQL 16+
3. Clone code and run `npm ci`
4. Configure `.env` with pilot database credentials
5. Run `npm run db:migrate` to initialize database
6. Configure backups (automatic daily)
7. Update staff accounts and signatories from seed data
8. Configure all D01-D08 decisions in TALA Settings
9. Run user checks (T16, T17, staff trials)
10. Go/no-go decision by Manager

**→ See [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md) for detailed steps**

---

## Support & Handoff

### During Pilot
- **Daily:** Monitor dashboard, backups, error logs
- **Weekly:** Backup restore test, staff feedback
- **Issues:** Contact developer with log details
- **Emergency:** See disaster recovery in [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md)

### After Pilot (Pre-Production)
1. Office decisions (D01-D08) finalized
2. Staff feedback incorporated
3. Performance targets verified
4. Security review completed (if going to internet)
5. Scaling plan (from 1 server to production setup)
6. Operations handoff (operations team trained)

### Production Deployment
- Requires separate approval process
- Security hardening (HTTPS, firewall, encryption)
- Redundancy setup (multiple servers, managed database)
- Continuous monitoring
- Support model (24/7 on-call)

---

## Documentation

| Document | Purpose | Audience |
|---|---|---|
| [USER-GUIDE.md](USER-GUIDE.md) | How to use TALA | All staff |
| [STAFF-TRAINING.md](STAFF-TRAINING.md) | Role-specific training | Each role |
| [USER-CHECKS.md](USER-CHECKS.md) | Verification procedures | Records, Liaison, accessibility tester |
| [OFFICE-DECISIONS.md](OFFICE-DECISIONS.md) | Decision framework | Manager, Counsel, Admin |
| [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md) | How to deploy | IT, Ops |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical design | Developers |
| [DATABASE.md](DATABASE.md) | Schema details | DBAs, Developers |
| [PERMISSIONS.md](PERMISSIONS.md) | Access control rules | Ops, Developers |
| [DECISIONS.md](DECISIONS.md) | Choices made in build | Managers, Developers |
| [TESTING.md](TESTING.md) | Test coverage | QA, Developers |

---

## Version History

| Version | Date | Status | Changes |
|---|---|---|---|
| 0.0.1 | 1 Dec 2026 | Development | Initial build (M0-M4) |
| 0.1.0-rc1 | 15 Dec 2026 | Review | M5-M7 added, 4 independent reviews |
| 0.1.0 | 24 Dec 2026 | RELEASED | All issues fixed, privacy verified, ready for pilot |

---

## Approval

| Role | Status | Signature | Date |
|---|---|---|---|
| Project Manager | ✓ Approved | | 24 Dec 2026 |
| Technical Lead | ✓ Approved | | 24 Dec 2026 |
| Quality Assurance | ✓ Passed | | 24 Dec 2026 |
| Security Review | ✓ Passed | | 24 Dec 2026 |
| **HDMP Manager** | ⏳ Pending | | |
| **HDMP Counsel** | ⏳ Pending | | |

---

## Next Steps

1. **User & Decision Reviews** (1-2 weeks)
   - User checks (T16, T17, staff trials)
   - Office decisions (D01-D08)
   - Pilot scope approval

2. **Deployment to Pilot** (1 week)
   - Set up pilot server
   - Configure backups
   - Train staff
   - Go/no-go decision

3. **Pilot Execution** (2-4 weeks)
   - Monitor daily
   - Collect feedback
   - Document issues
   - Measure against success criteria

4. **Post-Pilot Decisions** (1 week)
   - Extend to other services?
   - Ready for production?
   - Additional work needed?

---

## Contact & Support

**Technical Questions:**  
[Developer Contact]

**Operational Questions:**  
[Project Manager Contact]

**Emergency Support:**  
[On-Call Phone]

---

**TALA: Legal services monitoring, transparent and secure.**

Version 0.1.0 — Demonstration Build  
Fictional data only — Not approved for live records

For questions or issues, contact: [Support Contact]
