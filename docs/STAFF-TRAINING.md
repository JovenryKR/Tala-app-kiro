# TALA Staff Training Guide

This guide prepares HDMP staff for the TALA pilot. It covers role-specific workflows, daily tasks, and troubleshooting.

## Quick Start

**For Everyone:**
1. Bookmark the app: http://localhost:3040 (or your server)
2. Your login: Use provided username and temporary password
3. First time: Change your password immediately
4. Desktop: 1280×800px minimum. Mobile: portrait orientation recommended
5. Issues: Contact [Support Contact] or see Troubleshooting section below

---

## Role Guides

### Records Officer

**Your Role:** Gateway for all incoming matters. Register intakes, track incoming paper, manage reconciliation.

#### Daily Tasks

**Morning (9 AM)**
1. Sign in to TALA
2. Click "Intake" (top menu)
3. Review "Waiting to be registered" section
4. For each entry:
   - Confirm it matches the envelope/email
   - Check required fields are complete
   - Click the checkbox → "Register entry"
5. System assigns a reference number (LS-YYYY-NNNN)

**Mid-Morning**
1. Check "Signed receiving copies" section
2. These are letters that came back already signed
3. For each, record who signed and when
4. Update case status if complete

**End of Day**
1. Click "Reconciliation"
2. Select today's date
3. Verify: all physical entries received are registered
4. If mismatch: click to link entries or note as pending
5. Mark as reconciled

#### Key Workflows

**New Matter Submission**
```
Envelope arrives
    ↓
You register in TALA (get reference)
    ↓
System creates case
    ↓
Admin assigns to researcher
    ↓
You track progress on dashboard
```

**Receiving a Response Letter**
```
Liaison brings back signed envelope
    ↓
You click "Record signed receiving copy"
    ↓
Fill: name, copies, signature
    ↓
Case status updates automatically
```

**Handling Missing Items**
```
Letter incomplete when it arrives
    ↓
You record actual pages/items received
    ↓
TALA flags as "deficiency"
    ↓
Researcher notified to send missing items
```

#### Tips & Tricks

- **Duplicate Prevention:** References are unique per day. If you see LS-2026-0001 twice, the second one failed. Try registering again.
- **Linking Paper to Cases:** Use search to find the right case if the entry needs to be linked to an existing one.
- **Offline Receipts:** If paper arrives but liaison can't scan QR code (no network), scan it again later and TALA remembers the first receipt.
- **Print Transmittal Slip:** Click the case reference to print the QR code slip. Tape it to the envelope.

#### Common Issues

| Problem | Solution |
|---|---|
| "Reference already exists" | The entry was already registered. Search to find the case. |
| "Required field missing" | Check the envelope again. Some fields may not have been filled. |
| "Can't find the envelope" | Search by subject or date. Check the week before if dates overlap. |
| "Liaison says receipt isn't scanning" | Try again with better lighting. If it still doesn't work, ask Liaison to enter reference manually. |

---

### Liaison Officer

**Your Role:** Courier between offices. Carry letters, collect signatures, record receipts, maintain custody chain.

#### Daily Tasks

**Morning: Review Outgoing**
1. Sign in to TALA
2. Click "Inbox" or "Outgoing items"
3. Check: Which letters/items are ready to pick up
4. Each shows:
   - Addressed to: (recipient office)
   - What's in it: (description and page count)
   - Special notes: (if any)

**Delivery Routine**
1. Collect item and QR code slip from Records
2. Travel to recipient office
3. Find the recipient or designee
4. Have them verify contents (page count, all items present)
5. Get signature on the QR code slip

**Recording Receipt**
1. Return to TALA
2. Click "Receive items" or scan QR code
3. Enter: Receiver name, pages for each item, signature
4. Click "Confirm receipt"
5. If pages don't match, note in "remarks": "X pages instead of Y"

**Return Signatures**
1. Bring signed letters back to Records
2. Records records them in TALA
3. Status updates to "Signed"

#### Key Workflows

**Standard Delivery**
```
You pick up letter with QR code slip
    ↓
Travel to recipient office
    ↓
Recipient verifies contents (page count matches)
    ↓
You get signature on slip
    ↓
Back at office, scan QR code
    ↓
Enter receipt details
    ↓
Confirm receipt
    ↓
Case automatically updated
```

**Partial Receipt (Missing Items)**
```
Letter should have 5 pages, but only 3 are in envelope
    ↓
You receive the 3 pages
    ↓
In receipt form, change "Pages" to 3
    ↓
Add remark: "Pages 4-5 missing from envelope"
    ↓
Confirm receipt
    ↓
TALA flags deficiency, researcher notified
```

**Offline Receipt (No QR Scanner)**
```
You're in field, no network or QR scanner
    ↓
Get signature on slip as normal
    ↓
Back at office, go to case
    ↓
Click "Record receipt"
    ↓
Enter transmittal reference manually (TR-YYYY-NNNNN)
    ↓
System finds it and records receipt
    ↓
Later QR scan reads same receipt (no duplicate)
```

#### Tips & Tricks

- **Multiple Copies:** If sending same letter to 3 offices, you need 3 trips (or 1 trip with 3 stops). Each needs its own receipt.
- **Signature Line:** Print clearly: "Name - Date Time". Example: "Maria Lopez - Dec 24, 9:15 AM"
- **Bad Addresses:** If office isn't where the system says, note it in remarks. This helps next time.
- **QR Code Won't Scan:** Try:
  1. Better lighting
  2. Phone camera zoom (don't crop, just zoom)
  3. If slip is damaged, ask Records to reprint it
  4. If none work, manual entry with transmittal reference

#### Common Issues

| Problem | Solution |
|---|---|
| "QR code won't scan" | Lighting issue usually. Try outdoors or different angle. |
| "Recipient says this isn't the right office" | Check TALA - you may have selected wrong destination. Return to Records, file corrected. |
| "Signature won't record" | Make sure name and date are both there. Format: "Name - Date Time" |
| "Can't find the case in TALA" | Ask Records. It may not be registered yet, or search by reference if you have it. |

---

### Researcher / Legal Staff

**Your Role:** Draft, refine, and release legal correspondence. Manage the full lifecycle of a matter.

#### Daily Tasks

**Check Inbox**
1. Sign in to TALA
2. Click "W4" (Communications) or your assigned service
3. Review "Assigned to me"
4. Click each to see what's needed

**Task: Draft Letter**
1. Open assigned case
2. Click "Write the letter"
3. Fill out form:
   - Service/Letter type (usually pre-filled)
   - Recipient: office and contact name
   - Add more recipients: click "+" button
   - Body: type or paste letter text
   - Paper size: A4 (default) or Long if multi-page
4. Click "Save and submit for review"
5. Status changes to "Waiting for review"

**Task: Address Review Feedback**
1. Admin Head (supervisor) reviews letter
2. If denied: feedback appears in case
3. Click "Revise" or "Edit letter"
4. Update text based on feedback
5. Resubmit
6. This creates a new version (versions are tracked)

**Task: Approve & Sign**
1. Admin Head approves, Manager signs
2. Letter status: "Signed"
3. Only now can it be transmitted

**Task: Release Letter**
1. After signature approved, go to case
2. Click "Send this letter"
3. Create transmittal:
   - Destination office (dropdown)
   - Addressed to: (recipient name)
   - Carried by: usually "Liaison Officer"
   - Add enclosures if any (description + page count)
4. Click "Create transmittal"
5. QR code slip prints (use to track delivery)

**After Delivery**
1. TALA notifies you when receipt is recorded
2. Status: "Received" (green checkmark)
3. If pages were missing: "Received with deficiencies"
4. Handle deficiencies: send missing items, resolve issues

**Task: Close Case**
1. All requirements met (letter sent, receipt confirmed, etc.)
2. Click "Close the case"
3. Enter: Closing reason (optional)
4. Case moves to archive (can still be viewed)

#### Key Workflows

**Simple Request → Response → Sent → Closed**
```
Intake received by Records
    ↓
Assigned to you
    ↓
You draft response letter
    ↓
Admin Head approves
    ↓
Manager signs
    ↓
You send to recipient
    ↓
Liaison delivers, gets receipt
    ↓
You close case
    ↓
Matter archived
```

**Complex Matter with Revisions**
```
Version 1: Draft submitted
    ↓
Admin denies: "Missing details"
    ↓
Version 2: You revise and resubmit
    ↓
Admin approves
    ↓
Manager signs Version 2
    ↓
Send to recipient
    ↓
...rest as above
```

**Multi-Recipient (Send to Multiple Offices)**
```
Case: "Notify all departments"
    ↓
Version 1: To HR Office
    - Create transmittal #1
    - Liaison delivers to HR
    - Receipt recorded
    
    ↓ Meanwhile:
    
    Create transmittal #2: Same letter, different office
    - To Admin Office
    - Liaison delivers to Admin
    - Receipt recorded
    
    ↓ When all recipients signed:
    
    Case can close
```

#### Tips & Tricks

- **Preview Before Sending:** Click "Preview" before creating transmittal. Confirms PDF looks right and QR code is visible.
- **Version History:** Hover over letter version number to see when each version was created and by whom.
- **Deadlines:** Default 2 working days. If you need more time, ask Admin Head to extend (they can, with reason).
- **Can't Send?** Check:
  1. Is letter signed? (needs Manager signature)
  2. Is destination office correct?
  3. Are enclosures listed in transmittal?
- **Offline Scenario:** If you draft but network goes down, local copy is saved. When network returns, click "Save again" and it syncs.

#### Common Issues

| Problem | Solution |
|---|---|
| "Can't edit letter after submitting" | Submit for review makes a copy. To revise, click "Revise" (not "Edit new version"). |
| "Preview PDF is blank" | Reload the page. Sometimes preview needs refresh. |
| "Admin says letter needs clearance but it shows as cleared" | Your version may not be the one being signed. Check version number matches. |
| "QR code not visible in PDF" | QR code only appears on signed, final PDFs. Draft previews might not show it. |
| "Can't transmit - missing something" | Check closure requirements in case. Some letters need evidence (like a reply) before they can be sent. |

---

### Admin Head / Supervisor

**Your Role:** Oversee team workflow, manage approvals, escalations, and deadlines.

#### Daily Tasks

**Morning: Workload Review**
1. Sign in to TALA
2. Click "Tracker" → "Workload" or "All tasks"
3. View per-person:
   - Open (assigned, not done)
   - Received this month
   - Done this month
4. Check: Workload balanced? Anyone overloaded?

**Review Submitted Letters**
1. Click "W4" or your service
2. Look for "Waiting for review" status
3. Open letter, click "Preview"
4. Read it, check for:
   - Accuracy
   - Proper recipient
   - Format and tone
   - Completeness
5. Approve: Click "Approve" → letter moves to Manager for signature
6. Deny (if issues): Click "Return for revision" → add feedback
   - Researcher gets notification
   - They revise and resubmit

**Manage Deadlines**
1. Go to "Tracker" → "Escalations"
2. If task is overdue:
   - See it listed here
   - Can click "Extend deadline" → new date + reason
   - New deadline is recorded
3. Researcher is notified of extension

**Assign & Reassign Work**
1. New case arrives (after Records registers it)
2. Go to case
3. Click "Assign" → select staff member
4. Set deadline (default T+2)
5. If reassigning: click existing assignee, change to new person

**Approve Signatures**
1. After letter is ready, Manager needs to sign
2. You may help prepare signature document
3. Manager signs and you record it in TALA
4. Click "Record signature" → upload signed PDF or note signature details

#### Key Workflows

**Daily Oversight**
```
Morning: Check workload balance
    ↓
Review any letters waiting for approval
    ↓
If denied: researcher revised
    ↓
Approve revised version
    ↓
Check escalations (overdue tasks)
    ↓
Extend deadlines if needed
    ↓
Researcher notified
```

**Approving a Letter**
```
Researcher submits letter
    ↓
You receive notification
    ↓
Click to open and preview
    ↓
Decision:
   - Approve → Manager can sign
   - Return for revision → researcher fixes
     (creates new version)
    
    If approved:
    ↓
    Manager signs
    ↓
    Researcher can transmit
```

**Handling Overdue Tasks**
```
Task deadline passed (e.g., was due 2 days ago)
    ↓
Appears in "Escalations" list
    ↓
Decision:
   - Give more time: Extend deadline (with reason)
   - Reassign: Move to different staff member
    
    Either action:
    ↓
    Staff member notified
    ↓
    Task moves out of escalation list
```

#### Tips & Tricks

- **Workload Balance:** Watch for anyone with 10+ open tasks. Consider reassigning.
- **Quick Feedback:** Use "Return for revision" with clear feedback in notes. Researcher can often fix it in an hour.
- **Deadline Extensions:** Always note reason (e.g., "Waiting for client response" or "Complex matter"). History is kept.
- **Can't Find Letter:** Use search by subject or date. Use filters (Service, Status, Person).
- **Bulk Approvals:** You can't approve multiple letters at once, but you can process them quickly (usually 2-3 min each).

#### Common Issues

| Problem | Solution |
|---|---|
| "Letter shows as approved but Manager can't sign" | Reload page. Sometimes it takes a moment to sync. |
| "Researcher says they didn't get notification of my feedback" | Notifications are in-app only. Tell them verbally or they can check "History" on case. |
| "Task shows as overdue but researcher is on leave" | Extend deadline to date they return. Add note: "On leave". |
| "Can't see team member in assignment list" | They may not have an active appointment for this office/position. Check Settings → People. |

---

## General Troubleshooting

### Signing In

**Problem:** "Username or password not correct"
- Check: Caps Lock is off
- Check: You're using the right username (provided in onboarding)
- Try: Password reset (if option available)
- Ask: Records Officer or IT

**Problem:** "Session expired"
- You were inactive for >8 hours
- Sign out and sign back in

**Problem:** "Can't connect to server"
- Check: Server is running (`npm run demo`)
- Check: Network connection (ping the server)
- Check: Correct URL (http://localhost:3040 or http://[ip]:3040)
- Ask: IT to verify server is up

### Using the App

**Problem:** "Numbers don't match - dashboard says 5 but I see 3"
- Reload page (press F5)
- Wait a minute (numbers auto-update every 60 seconds)
- Check: Filters. You might have filtered some out.

**Problem:** "Letter won't save"
- Check: All required fields filled (marked with *)
- Check: Text isn't too long (max ~50KB per letter)
- Try: Clearing browser cache
- Try: Different browser if problem persists

**Problem:** "QR code won't print right"
- Check: Printer set to 100% scale (not auto-scale)
- Check: Printer paper size matches (A4 or Long)
- Try: Restarting printer
- Try: Exporting PDF to file, then printing from file

**Problem:** "Can't transmit letter - getting error"
- Check: Destination office is correct
- Check: Recipient office is in the system (ask Admin)
- Check: Letter is signed (Manager signature required)
- Check: All required enclosures are listed

### Mobile/Phone Issues

**Problem:** "App on phone looks broken / overlaps"
- Try: Rotating phone (sometimes forces reload)
- Try: Zoom out in browser (Ctrl+Minus)
- Ask: IT - might need responsive design fix

**Problem:** "QR code from phone won't scan"
- Try: Phone's light on
- Try: Steadier positioning
- Try: Different QR app (try Google Lens, etc.)
- If still doesn't work: Manual entry of transmittal reference

**Problem:** "Keyboard covers form on phone"
- Try: Scrolling down first
- Try: Different phone orientation
- Ask: IT if this keeps happening

---

## Getting Help

**During Business Hours:**
1. First: Check this guide for your role and common issues
2. Next: Ask a colleague who has used TALA longer
3. Then: Contact your Records Officer or Admin Head
4. Last: IT helpdesk: [Phone/Email]

**Emergency (System Down):**
- Use paper process (keep default procedures available)
- Notify IT immediately
- Continue recording items on paper, enter into TALA when it's back up

**After Hours:**
- Save your work (auto-saves every minute)
- Leave note in TALA (or paper) for next person
- Restart system if network dropped

---

## Weekly Check-In

Every Friday at [TIME]:
- Team checks: Dashboard numbers make sense
- Any odd cases or errors reported to Admin Head
- Feedback on TALA usability collected
- Issues forwarded to IT or developers

---

## Pilot Success Criteria

Your feedback will be used to judge if TALA is ready for wider use. We're looking for:

✓ Can you do your daily work efficiently?
✓ Are the case numbers correct?
✓ Do letters print properly?
✓ Are QR codes working?
✓ Are deadlines and workload manageable?
✓ What's missing or confusing?

Please note any issues and suggestions for improvement.

---

## Appendix: Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| Ctrl+/ | Open search (most pages) |
| Tab | Move between fields (forms) |
| Enter | Submit form or activate button |
| Esc | Close modal or cancel form |
| Ctrl+P | Print (browser default) |

---

## Appendix: Reference Numbers

| Format | Example | Meaning |
|---|---|---|
| LS-YYYY-NNNN | LS-2026-0042 | Case reference (Legal Services, year, sequence) |
| TR-YYYY-NNNNN | TR-2026-00123 | Transmittal reference (5-digit, tracks delivery) |
| LT## | LT09 | Letter type code (W4 uses LT09) |
| W# | W4 | Service code (W1-W7 for 7 services) |

---

**Last Updated:** 24 December 2026  
**Version:** 0.1.0 (Demo, fictional data)

For updates or corrections, contact: [Project Manager]
