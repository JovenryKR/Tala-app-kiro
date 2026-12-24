# TALA Office Decisions Guide (D01-D08)

This document helps the HDMP office make the eight required decisions before the pilot begins. Each decision affects how TALA operates and what workflows are enabled.

---

## Decision Structure

Each decision is presented with:
- **Description:** What needs to be decided
- **Impact:** How it affects the system
- **Current Setting (Demo):** What's configured for demonstration
- **Options:** The choices available
- **Input Needed:** Who should decide
- **Timeline:** When this is needed

---

## D01: Service 4 Workflow

**Description:** Define who does what in Service 4 (Communications & Correspondence). This is the pilot service.

**Impact:** Controls which staff members can perform each step, assignment rules, deadlines, and escalations.

**Current Setting (Demo):**
```
Intake → Records registers
       → Admin assigns to Researcher
       → Researcher drafts letter
       → Admin Head approves
       → Manager signs
       → Liaison transmits (delivers)
       → Recipient receives
       → Researcher closes case
```

**Options to Decide:**

1. **Request Source**
   - [ ] Only from known offices (HR, Admin, Hospital, PLO)
   - [ ] From any external office
   - [ ] Include internal staff requests
   - Your choice: _______________________________

2. **Review Authority**
   - [ ] Admin Head reviews all letters
   - [ ] Different reviewers based on letter type
   - [ ] No review needed (direct to signature)
   - Your choice: _______________________________

3. **Signature Authority**
   - [ ] Manager signs everything
   - [ ] Different signers for different letter types
   - [ ] Rotating signers (Mon-Wed vs Thu-Fri, etc.)
   - Your choice: _______________________________

4. **Stand-In Policy**
   - [ ] Allow alternates during leave (auto-activate)
   - [ ] Require manual appointment of stand-in
   - [ ] No stand-ins (cases wait if Manager is away)
   - Your choice: _______________________________

5. **Delivery Authority**
   - [ ] Liaison always carries letters
   - [ ] Different carriers for different destinations
   - [ ] Researcher can self-deliver (internal offices)
   - Your choice: _______________________________

6. **Case Closure**
   - [ ] Automatic when receipt confirmed
   - [ ] Manual by Researcher (after receipt)
   - [ ] Requires Admin Head approval before closing
   - Your choice: _______________________________

**Input Needed From:**
- [ ] Manager (approval authority)
- [ ] Admin Head (workflow owner)
- [ ] Counsel (legal review authority)
- [ ] Liaison (delivery lead)

**Timeline:** Needed before pilot starts (at least 1 week to configure)

**Current Configuration Summary:**
```
Manager: signs  |  Admin Head: approves  |  Researcher: drafts
Liaison: delivers  |  Records: registers, tracks
```

---

## D02: Deadlines & Calendar

**Description:** Define working deadlines, holidays, and escalation rules.

**Impact:** Affects all task deadlines, automatic escalations, and when cases can be closed.

**Current Setting (Demo):**
```
Default deadline: 2 working days from assignment
Holidays: PH national holidays + HDMP local holidays (file: docs/DECISIONS.md)
Cutoff time: 9:00 AM (tasks due by end of business)
Escalation: Automatic if overdue by 1+ days
Pause rule: Cases on hold don't count toward deadline
Reopen rule: New deadline from reopening date
```

**Options to Decide:**

1. **Default Task Deadline**
   - [ ] 1 working day (urgent)
   - [ ] 2 working days (normal)
   - [ ] 5 working days (routine)
   - [ ] Other: _______________________________

2. **Holiday Calendar**
   - [ ] PH national holidays only
   - [ ] + HDMP-specific holidays (e.g., founding day)
   - [ ] + Department-specific holidays
   - Holidays to add: _______________________________

3. **Working Days Definition**
   - [ ] Mon-Fri (Mon is day 1)
   - [ ] Mon-Fri with custom hours (Sat half-day for delivery?)
   - Your choice: _______________________________

4. **Escalation Trigger**
   - [ ] Automatic if 1+ days overdue
   - [ ] Only if 3+ days overdue
   - [ ] Manual escalation only (no auto)
   - Your choice: _______________________________

5. **Escalation Notification**
   - [ ] Notify team lead only
   - [ ] Notify team lead + Manager
   - [ ] Notify team lead + Manager + Counsel
   - Your choice: _______________________________

6. **Pause Behavior**
   - [ ] Paused cases don't count toward deadline
   - [ ] Pause adds extra time (paused + N days)
   - [ ] Deadline doesn't change, but escalation stops
   - Your choice: _______________________________

7. **Reopening Deadline**
   - [ ] New deadline calculated from reopen date
   - [ ] Original deadline extended by X days
   - [ ] Manual deadline set for reopened case
   - Your choice: _______________________________

**Example:**
```
Task assigned:   Mon Jan 6
Deadline:        Wed Jan 8 (2 working days)
If overdue:      Thu Jan 9 → escalates
If paused:       Wed-Fri (3 calendar days) → deadline doesn't count
If resumed:      Mon Jan 12 → new deadline calculated
```

**Input Needed From:**
- [ ] Manager (escalation policy)
- [ ] Admin Head (day-to-day management)
- [ ] HR (holiday calendar)

**Timeline:** Needed before pilot (2 weeks minimum to gather holiday calendar)

**Current Configuration:**
```
Deadline: 2 working days
Holidays: PH + HDMP calendar (see docs/DECISIONS.md)
Escalation: Auto at 1+ days overdue
Paused cases: Don't count toward deadline
```

---

## D03: Letter Specification

**Description:** Approve the layout, format, and presentation of printed letters.

**Impact:** All letters printed in pilot will follow this spec. Changing it later requires reprinting old letters if they differ.

**Current Setting (Demo):**
```
Paper: A4 and Long (Legal 8.5×14")
Header: 25mm with organization name, office, contact
Body: 10pt, single-spaced, justified
Signature line: 50mm for hand signature
Footer: Page number on all pages after first
Margins: 20mm on all sides
QR Code: 80×80px, bottom right corner
Font: DejaVu Sans / fallback to system sans-serif
```

**Options to Decide:**

1. **Official Letter Design**
   - [ ] Approve current design (shown in USER-CHECKS.md)
   - [ ] Modify header (add seal, change layout)
   - [ ] Modify footer (add reference numbers, etc.)
   - Desired changes: _______________________________

2. **Paper Sizes**
   - [ ] A4 only (210×297mm)
   - [ ] Long only (8.5×14" = 216×356mm)
   - [ ] Both (long for multi-page)
   - Your choice: _______________________________

3. **Signature Authority Line**
   - [ ] Space for hand signature (50mm)
   - [ ] Printed signatory name + date
   - [ ] Include title below signature
   - Your choice: _______________________________

4. **QR Code Placement**
   - [ ] Bottom right corner (current)
   - [ ] Bottom left corner
   - [ ] Top right corner
   - Your choice: _______________________________

5. **QR Code Size**
   - [ ] 50×50px (small)
   - [ ] 80×80px (current)
   - [ ] 100×100px (large)
   - Your choice: _______________________________

6. **Multi-Page Letters**
   - [ ] Show "Page X of Y" on each page
   - [ ] Show only page number
   - [ ] Don't show page number
   - Your choice: _______________________________

7. **Official Letterhead**
   - [ ] None (simple header only)
   - [ ] With organization logo
   - [ ] With office seal
   - [ ] File to upload: _______________________________

**Visual Approval:**
- Researcher will print sample letters
- Manager will review and approve
- Once approved, design is locked for pilot

**Input Needed From:**
- [ ] Manager (official approval)
- [ ] Records Officer (printing feasibility)
- [ ] Communications/Branding (if seal/logo involved)

**Timeline:** Needed 1 week before pilot (allow time for sample printing and approval)

**Current Configuration:**
```
A4 and Long paper supported
Header with organization name, 25mm
Body: 10pt sans-serif, justified
Signature: 50mm space for hand signature
QR code: 80×80px, bottom right
Multi-page: "Page X of Y" shown
```

---

## D04: Letter Counts & Metrics

**Description:** Define what counts as "created," "signed," "released," and what shows in reports.

**Impact:** Affects all statistics, reporting, and how success is measured.

**Current Setting (Demo):**
```
Created: When first version is saved (even if never released)
Signed: When Manager records signature
Released: When transmittal is created (letter leaves office)
Received: When recipient QR scan or manual receipt is recorded
Closed: When case status set to "closed"
Cancelled: Letter marked cancelled (not counted as sent)

Reports show:
- Total created this month
- Total signed this month
- Total released this month
- Total received (all time)
- Average days from created to released
- Average days from released to received
```

**Options to Decide:**

1. **"Created" Definition**
   - [ ] First save (even if draft)
   - [ ] Only when submitted for review
   - [ ] Only when approved by Admin Head
   - Your choice: _______________________________

2. **"Signed" Definition**
   - [ ] When Manager records signature
   - [ ] When PDF is signed (digital signature)
   - [ ] When physically signed by Manager
   - Your choice: _______________________________

3. **"Released" Definition**
   - [ ] When transmittal created
   - [ ] When transmittal reaches recipient office
   - [ ] When recipient signs receipt
   - Your choice: _______________________________

4. **Cancelled Letters**
   - [ ] Don't count in any metric
   - [ ] Count as "created" but not "released"
   - [ ] Count in monthly totals (noted as cancelled)
   - Your choice: _______________________________

5. **Multi-Recipient Letters**
   - [ ] Count as 1 letter (even if sent to 3 offices)
   - [ ] Count as 3 letters (once per recipient)
   - [ ] Count as 1 + (N-1) depending on context
   - Your choice: _______________________________

6. **Far Back Import**
   - [ ] Don't import old letters
   - [ ] Import from [Year/Month]: _______________________________
   - [ ] Import all historical letters available

7. **Key Figures Definition**
   - [ ] Manager agrees on the 9 key metrics shown in reports
   - [ ] Manager wants metrics changed (specify): _______________________________

**Example:**
```
Manager creates letter Jan 2 → "created"
Admin approves Jan 3 → (doesn't change created date)
Manager signs Jan 5 → "signed"
Liaison delivers Jan 6 → (doesn't change signed date)
Recipient confirms Jan 8 → "received"
Case closed Jan 9 → move to archive

Report shows: "1 created, 1 signed, 1 released" (all Jan)
```

**Input Needed From:**
- [ ] Manager (official definitions)
- [ ] Admin Head (reporting owner)
- [ ] Counsel (what counts for legal purposes)

**Timeline:** Needed before pilot (affects all reporting)

**Current Configuration:**
```
Created: First save
Signed: Manager records signature
Released: Transmittal created
Multi-recipient: Count as 1 letter
9 key metrics: See reports page
```

---

## D05: Service 6 (Restricted Cases)

**Description:** Define who can see restricted cases, how they're protected, and incident procedures.

**Impact:** High security/privacy implications. Affects all restricted case handling.

**Current Setting (Demo):**
```
Service 6 cases: Only assigned members can see (links, search, counts hidden from non-members)
Database layer: SQL permission checks prevent even root access to cases user isn't member of
Member roles: Can add/remove members (must be existing office staff)
Incident log: All access logged (who accessed, when, what they saw)
Retention: Cases kept per law (usually 5-7 years)
Data deletion: Manual process, requires Manager + Records Officer approval
```

**Options to Decide:**

1. **Membership Authority**
   - [ ] Admin Head can add/remove members
   - [ ] Manager only can modify membership
   - [ ] Counsel must approve each member
   - Your choice: _______________________________

2. **Member Transparency**
   - [ ] All members see who else is on the case
   - [ ] Members don't see other members' names
   - [ ] Only Admin Head sees member list
   - Your choice: _______________________________

3. **Paper Security**
   - [ ] Only assigned members can receive
   - [ ] Paper can be received by any Records Officer
   - [ ] Liaison must verify recipient identity
   - Your choice: _______________________________

4. **Incident Procedure**
   - [ ] Any breach suspected → notify Manager immediately
   - [ ] Log incident + Manager decides escalation
   - [ ] Log incident + Manager + Counsel decide
   - Your choice: _______________________________

5. **Data Retention**
   - [ ] Keep per law (5 years) then auto-delete
   - [ ] Keep indefinitely
   - [ ] Keep [X] years then archive to cold storage
   - Your choice: _______________________________

6. **Deletion Authority**
   - [ ] Manager + Records Officer both sign off
   - [ ] Manager only
   - [ ] Outside legal team must approve
   - Your choice: _______________________________

7. **Personal Data Protection**
   - [ ] Encrypt at rest (not currently implemented)
   - [ ] Log access only (current)
   - [ ] Mask sensitive fields (names, IDs)
   - Your choice: _______________________________

**Audit Considerations:**
```
Who accessed this case?    → Searchable in audit log
When did they access it?   → Timestamps recorded
What did they see?         → Full record history
Could they access data?    → Yes only if member / No if DB layer blocked
```

**Input Needed From:**
- [ ] Manager (authority & incidents)
- [ ] Records Officer (data handling)
- [ ] Counsel (legal requirements)
- [ ] Privacy Officer (if exists)

**Timeline:** Needed before pilot (legal requirement)

**Current Configuration:**
```
Only members see cases (links, search, counts hidden)
Database prevents access for non-members
All access logged
Incidents: Log + Manager decides
Retention: Per law (manager sets specific period)
```

---

## D06: Hosting, Backups & Support

**Description:** Define where TALA runs, how often backups happen, disaster recovery, and who supports it.

**Impact:** Affects uptime, data safety, and incident response.

**Current Setting (Demo):**
```
Running on: Single computer (development machine)
Backups: Manual backup only (not encrypted)
Encryption: Not implemented
Support: Developer on-call
Recovery: Manual restore from latest backup
Targets: Not set (demo runs on 1 computer)
```

**Options to Decide:**

1. **Hosting Location**
   - [ ] Single office computer (current for pilot)
   - [ ] Dedicated server in office
   - [ ] Cloud hosting (AWS, Azure, etc.)
   - Your choice: _______________________________

2. **Backup Frequency**
   - [ ] Manual only (before close of business)
   - [ ] Automatic daily at [TIME]
   - [ ] Automatic hourly
   - Your choice: _______________________________

3. **Backup Encryption**
   - [ ] Not encrypted (current for demo)
   - [ ] Encrypted with office IT master key
   - [ ] Encrypted with individual passwords
   - Your choice: _______________________________

4. **Backup Location**
   - [ ] USB drive stored in Records office
   - [ ] External hard drive in safe
   - [ ] Off-site location (describe): _______________________________
   - Your choice: _______________________________

5. **Recovery Testing**
   - [ ] No regular testing
   - [ ] Quarterly drill (restore and verify)
   - [ ] Monthly drill
   - Your choice: _______________________________

6. **Performance Targets**
   - [ ] No targets (demo only)
   - [ ] <1 second response time
   - [ ] <5 second response time
   - [ ] Other: _______________________________

7. **Uptime Target**
   - [ ] 95% ("one 9s": ~36 minutes/month downtime allowed)
   - [ ] 99% ("two 9s": ~7 minutes/month)
   - [ ] 99.9% ("three 9s": ~40 seconds/month)
   - Your choice: _______________________________

8. **Support Model**
   - [ ] Developer on-call 24/7
   - [ ] Business hours only (9 AM - 5 PM)
   - [ ] Dedicated IT person trained
   - Your choice: _______________________________

**Disaster Recovery Plan:**
```
If system goes down:
1. Notify IT immediately
2. Switch to paper process (pre-approved fallback)
3. IT attempts recovery:
   a. Restart system
   b. If still down, restore from backup
4. Data entry: Catch up items entered during downtime
5. Document: What happened and how long down
```

**Input Needed From:**
- [ ] IT/System Administrator (feasibility)
- [ ] Manager (uptime requirements)
- [ ] Records Officer (backup responsibility)

**Timeline:** Needed before pilot (1-2 weeks to set up hosting if needed)

**Current Configuration:**
```
Single computer (development machine)
Manual backups only
No encryption
Developer support
```

---

## D07: Routes & Authority Details

**Description:** Complete the missing route details for Services 1, 2, 3, 5, 6, 7 (Service 4 covered in D01).

**Impact:** Enables other services. Affects who can submit, review, sign, and release for each service.

**Current Setting (Demo):**
```
W1 (Agreements): Demo route only, needs approval authority
W2 (SC0 Requests): Demo route, needs timer and reviewer details
W3 (Approvals): Demo route, needs decision-maker authority
W4 (Communications): Configured (see D01)
W5 (Findings): Demo route, needs evidence requirements
W6 (Restricted): Demo route with minimal members
W7 (Office Coordination): Demo route, needs coordinator role
```

**Options to Decide for Each Service:**

**W1: Agreements (Memoranda, MOA, etc.)**
- Authority: Who can sign MOA documents? _______________________________
- Review: Who reviews before signature? _______________________________
- Transmit: Liaison or specific person? _______________________________
- Special rules: _______________________________

**W2: SCO Requests (Service/Coordination Requests)**
- Timer: How many days for SCO office to respond? _______________________________
- Reviewer: Who reviews incoming requests? _______________________________
- Followup: Who tracks if no response? _______________________________
- Special rules: _______________________________

**W3: Approvals/Denials**
- Approver: Who decides yes/no? _______________________________
- Denier: Can someone else deny? _______________________________
- Communication: Automatic letter or manual? _______________________________
- Special rules: _______________________________

**W5: Findings (Legal Research, Analysis)**
- Evidence requirement: What must be on file before case closes? _______________________________
- Final action: Who decides when findings are "complete"? _______________________________
- Transmit: How are findings shared? _______________________________
- Special rules: _______________________________

**W6: Restricted Cases**
- Covered in D05 above
- Authority: See D05

**W7: Office Coordination**
- Coordinator role: Who is responsible? _______________________________
- Approver: Who approves coordination steps? _______________________________
- Transmit: Liaison or coordinator? _______________________________
- Special rules: _______________________________

**Meaning of Terms:**
- **SCO:** Service/Coordination Officer (what does this role do?)
- **SDO:** Signature/Deputy Officer (what authority do they have?)

**Input Needed From:**
- [ ] Counsel (legal authority for each service)
- [ ] Manager (approval authority)
- [ ] Admin Head (workflow details)

**Timeline:** Needed 2-3 weeks before services beyond W4 go live

**Current Configuration:**
```
W1-W7 all have demo routes
Only W4 is fully configured for pilot
Other services ready but not activated until D07 decisions made
```

---

## D08: Pilot Scope & Success Criteria

**Description:** Define what the pilot does, what counts as success, and when to stop if problems arise.

**Impact:** Affects expectations, resource allocation, and go/no-go decisions.

**Current Setting (Demo):**
```
Scope: Service 4 only (Communications & Correspondence)
Duration: [Not set - manager decides]
Staff: [Not set - manager decides]
Success: [Not set - manager decides]
Data: Fictional demo data only
```

**Options to Decide:**

1. **Pilot Duration**
   - [ ] 1 week (quick test)
   - [ ] 2 weeks (short pilot)
   - [ ] 1 month (normal pilot)
   - [ ] 3 months (extended pilot)
   - Your choice: _______________________________

2. **Staff Involved**
   - [ ] Records: 1 person full-time
   - [ ] Records: [X] people, [Y] hours/week
   - [ ] Liaison: 1 person full-time
   - [ ] Liaison: [X] people, [Y] hours/week
   - [ ] Researcher: [X] people full-time
   - [ ] Admin Head: Overlay (not dedicated)
   - Total estimated hours/week: _______________________________

3. **Cases to Process**
   - [ ] Only new incoming cases
   - [ ] Real cases from [Start Date]: _______________________________
   - [ ] Expected volume: [X] cases/week
   - Your choice: _______________________________

4. **Paper Fallback**
   - [ ] Stop paper process, only use TALA
   - [ ] Run parallel (paper + TALA) for comparison
   - [ ] Use TALA, keep paper as backup only
   - Your choice: _______________________________

5. **Success Metrics (Choose 3-5 Key Ones)**
   - [ ] No lost cases (100% tracked in TALA)
   - [ ] All QR codes scan correctly
   - [ ] Average case time < [X] days
   - [ ] Zero security incidents
   - [ ] Staff report usability 4+/5
   - [ ] All letters print correctly at 100%
   - [ ] Mobile/phone access works for Liaison
   - [ ] Dashboard numbers match physical records
   - Other: _______________________________

6. **Stop Decision**
   - If a critical problem found, stop and investigate
   - Examples:
     - [ ] Lost case data
     - [ ] Security breach
     - [ ] All cases show wrong recipient
     - [ ] >3 unresolved escalations
     - [ ] Other: _______________________________
   - Who decides to stop: Manager + Counsel

7. **Go/No-Go Decision**
   - After pilot completes, manager decides:
     - [ ] Go: Extend to all services
     - [ ] No-Go: Return to paper, debug
     - [ ] Modified Go: Use TALA for some services only
   - Decision maker: Manager + Admin Head

8. **Data Handling**
   - [ ] Pilot data kept in archive after pilot
   - [ ] Pilot data deleted, start fresh with real data
   - [ ] Keep some pilot data for training
   - Your choice: _______________________________

**Example Pilot Plan:**
```
Duration: 2 weeks
Start: [Date]
End: [Date]

Staff:
- Records: 1 person (full-time)
- Liaison: 1 person (part-time, shared with other duties)
- Researcher: 1 person (full-time)
- Admin Head: 4 hours/week oversight

Cases: Real new cases from start date
Expected: 15-20 cases/week

Success Criteria:
1. Zero lost cases
2. QR codes scan 100% of time
3. Average case time < 10 days
4. Staff report usability 4+/5
5. All letters print correctly

Stop If:
- Lost case data found
- Security breach
- Researcher can't access assigned cases
```

**Input Needed From:**
- [ ] Manager (approval)
- [ ] Admin Head (resource availability)
- [ ] Records, Liaison, Researcher (feasibility)

**Timeline:** Needed 1 week before pilot starts (plan is finalized)

**Current Configuration:**
```
Scope: W4 only (Service 4)
Duration: TBD by Manager
Staff: TBD by Manager
Success criteria: TBD by Manager
```

---

## Decision Summary & Sign-Off

**Before the Pilot Can Start, All 8 Decisions Must Be Made:**

| Decision | Status | Owner | Date |
|---|---|---|---|
| D01: Service 4 Workflow | [ ] Complete | Manager | ____________ |
| D02: Deadlines & Calendar | [ ] Complete | Manager + HR | ____________ |
| D03: Letter Specification | [ ] Complete | Manager | ____________ |
| D04: Letter Counts & Metrics | [ ] Complete | Manager | ____________ |
| D05: Service 6 / Restricted | [ ] Complete | Manager + Counsel | ____________ |
| D06: Hosting & Support | [ ] Complete | IT + Manager | ____________ |
| D07: Routes & Authority | [ ] Complete | Counsel + Manager | ____________ |
| D08: Pilot Scope & Success | [ ] Complete | Manager | ____________ |

**Final Approval:**

Pilot is approved to begin on: ______________________

Manager signature: ______________________________ Date: ______________

Admin Head signature: ______________________________ Date: ______________

Counsel signature: ______________________________ Date: ______________

---

**Once All Decisions Are Made:**
1. Decisions are configured in TALA by developers
2. System is locked for pilot (settings marked "Demo setting, not approved" become "Pilot-approved")
3. Staff are trained (see STAFF-TRAINING.md)
4. User checks are conducted (see USER-CHECKS.md)
5. Pilot begins

---

**Questions or Need Clarification?**

Contact: [Project Manager / Developer]  
Email: [Contact]  
Phone: [Contact]  

For more details, see:
- RELEASE.md (what works, what's not verified)
- PROGRESS.md (test evidence)
- DECISIONS.md (choices already made in demo)
- USER-GUIDE.md (how to use TALA)

---

**Last Updated:** 24 December 2026  
**Version:** 0.1.0 (Demo, fictional data)
