# TALA User Checks & Verification Guide

This guide walks through the manual verification steps needed before the pilot. These tests require real-world conditions and human judgment.

## Overview

Three categories of user checks must be completed by HDMP staff:

1. **T16: Letter Printing** (Records Officer)
2. **T17: Mobile & Accessibility** (Any user with a smartphone)
3. **Staff Trial Runs** (Records, Liaison, Researcher, Supervisor)

---

## T16: Letter Printing Verification

**Purpose:** Confirm that printed letters match the preview, paper sizes are correct, and QR codes scan properly.

**Prerequisites:**
- TALA demo running: `npm run demo` (takes ~1 minute first run)
- Access: Sign in as "researcher" (password: `tugon-demo-2026`)
- Printer: Set to 100% scale (not auto-scale)
- Paper: Both A4 and Long (Legal size, 8.5×14")

### A4 Letter Test (T16-A4)

**Step 1: Create a Letter**
1. Go to http://localhost:3040 → Dashboard
2. Click "Communications & Correspondence" card
3. Click the first open case (or create one via Intake if none exist)
4. Scroll to "Letters" section → Click "Write the letter"
5. Fill out form:
   - Service: Communications & Correspondence (W4)
   - Letter type: Response letter (LT09)
   - Add recipient: Select "Outside addressee", name "Ms. Sample Addressee"
   - Body: "This is a test letter for printing verification. [Date and content here]"
6. Click "Save and submit for review"
7. Manager approves clearance and signs

**Step 2: Preview & Print**
1. Click "Preview" in the letter record
2. Verify on screen:
   - Page size shows "A4" (210×297mm)
   - Text is readable at 100%
   - No text is clipped on any edge
   - QR code is visible (bottom right)
3. Print: **Printer settings → 100% scale, A4 paper**
4. Check printed output:

| Item | Expected | Your Result |
|---|---|---|
| Paper size | Exactly A4 (210×297mm) | |
| Text margins | 20mm on all sides | |
| QR code position | Bottom right corner, 80×80px | |
| QR code scannability | Scans with phone camera/QR app | |
| Text clarity | No smudging or clipping | |
| Signature line | Present, 50mm below text | |
| Header | Letterhead appears | |

**Step 3: QR Code Scan Test**
1. Use any phone with QR code scanner or camera app
2. Point at printed QR code
3. Should resolve to: `transmittal://TR-YYYY-NNNNN` (transmittal reference)
4. Document: Reference number scanned: ____________

**Step 4: Sign Off**
- [ ] A4 letter prints correctly at 100% scale
- [ ] QR code scans and resolves properly
- [ ] All text is legible with no clipping
- **Date completed:** ____________
- **Printed by:** ____________

---

### Long Letter Test (T16-Long)

**Step 1: Create a Multi-Page Letter**
1. Same as A4 test, but in Body add more text to create 2+ pages:
   ```
   Page 1 content here...
   
   [Additional content to push to page 2]
   
   Page 2 content...
   ```
2. Create the letter and get approval/signature

**Step 2: Preview & Print**
1. Click "Preview"
2. Verify on screen:
   - Page size shows "Long" (Legal, 8.5×14")
   - Text flows across multiple pages
   - No orphaned lines or awkward breaks
3. Print: **Printer settings → 100% scale, Long paper (8.5×14")**
4. Check printed output:

| Item | Expected | Your Result |
|---|---|---|
| Paper size | Long (216×356mm / 8.5×14") | |
| Page breaks | Natural breaks, no orphans | |
| Text flow | Continuous across pages | |
| All pages print | No missing pages | |
| Footer on each page | Present with page number | |
| Final signature line | On last page, properly positioned | |

**Step 3: Sign Off**
- [ ] Long letter prints correctly across multiple pages
- [ ] Page breaks are natural and logical
- [ ] All text is legible
- **Date completed:** ____________
- **Printed by:** ____________

---

## T17: Mobile & Accessibility Verification

**Purpose:** Confirm the app works on actual mobile devices and with assistive technologies.

### Mobile Phone Test (T17-Mobile)

**Prerequisites:**
- Smartphone (Android or iPhone)
- Same network as the computer running TALA (or port-forwarded)
- QR code from a printed letter (from T16)

**Step 1: Access from Phone**
1. On phone, open browser (Chrome, Safari, etc.)
2. Navigate to: `http://[computer-ip]:3040` (get IP from `ipconfig` on Windows / `ifconfig` on Mac/Linux)
3. Try to sign in with username "records"

| Check | Expected | Result |
|---|---|---|
| Page loads | Yes, no errors | |
| Input fields visible | Yes, text readable | |
| Keyboard fits screen | Yes, no horizontal scroll | |
| Sign-in button accessible | Yes, easy to tap | |

**Step 2: Dashboard on Mobile**
1. After signing in, view dashboard
2. Check all elements:

| Element | Expected on 375px | Result |
|---|---|---|
| Cards stack vertically | Yes | |
| Search box usable | Yes, keyboard doesn't cover it | |
| Filters accessible | Yes, can open/close | |
| Numbers are tappable | Yes, links work | |
| No horizontal scrolling | Yes | |

**Step 3: Letter Viewing on Mobile**
1. Navigate to a case with a letter
2. Click "Preview" → open letter PDF
3. Check:

| Check | Expected | Result |
|---|---|---|
| PDF displays | Yes, readable | |
| Zoom possible | Yes, pinch to zoom works | |
| All text visible | Yes, no overflow | |
| QR code visible | Yes, in corner | |
| QR code scans | Yes, from phone's own camera app | |

**Step 4: Receipt Form on Mobile**
1. Navigate to a transmittal (dispatch)
2. Try to record a receipt:
   - Receiver name field
   - Signature field (text: "Name - Date Time")
   - Pages counted for each item
   - Submit button

| Check | Expected | Result |
|---|---|---|
| Form is usable | Yes, no overlaps | |
| All inputs accessible | Yes, keyboard fits | |
| Submit button reachable | Yes, thumb can tap | |
| Confirmation shown | Yes, receipt recorded | |

**Step 5: Sign Off**
- [ ] App loads and signs in on phone
- [ ] Dashboard is usable at 375px width
- [ ] Letters display and QR codes work
- [ ] Receipt forms are accessible
- **Device type:** ____________ (iOS/Android model)
- **Date completed:** ____________
- **Tested by:** ____________

---

### Screen Reader Test (T17-Accessibility)

**Prerequisites:**
- Computer with screen reader installed:
  - **Windows:** NVDA (free) or JAWS
  - **Mac:** VoiceOver (built-in, Settings → Accessibility)
  - **Linux:** Orca (built-in on most distros)

**Step 1: Enable Screen Reader**
- **Windows (NVDA):** Download from nvaccess.org, run installer, start NVDA
- **Mac (VoiceOver):** System Settings → Accessibility → VoiceOver → Enable
- **Linux (Orca):** System Settings → Accessibility → Screen Reader → Enable

**Step 2: Navigate Login Page**
1. Go to http://localhost:3040/login
2. With screen reader on, check:

| Element | Expected | Result |
|---|---|---|
| Page title read | "TALA - Sign in" | |
| Username field labeled | Yes, "Username" announced | |
| Password field labeled | Yes, "Password" announced | |
| Field type announced | Yes, "password" field | |
| Button text read | "Sign in" button | |
| Alert text readable | Yes, error messages announced | |

**Step 3: Navigate Dashboard**
1. Sign in and navigate to dashboard
2. Check:

| Element | Expected | Result |
|---|---|---|
| Headings announced | Yes, "Dashboard", "W1 Agreements" etc. | |
| Card descriptions | Yes, "X cases in this service" | |
| Navigation menu | Yes, all links announced | |
| Form labels | All inputs have labels | |
| Buttons have text | Yes, not just icons | |

**Step 4: Navigate Letter Preview**
1. Open a letter preview
2. Check:

| Element | Expected | Result |
|---|---|---|
| Document title | Yes, "Letter - [reference]" | |
| Page info | "Page 1 of X" announced | |
| Content readable | Yes, letter text flows | |
| Navigation | Can navigate between pages | |

**Step 5: Keyboard-Only Navigation**
1. Disable mouse completely (use accessibility settings)
2. With keyboard only, check:

| Task | Expected | Result |
|---|---|---|
| Tab through login | All fields reachable with Tab | |
| Enter password | Yes, in password field | |
| Submit form | Yes, Space or Enter on button | |
| Tab through dashboard | All cards/links reachable | |
| Tab to menu items | Yes, all navigation accessible | |
| Focus outline visible | Yes, can see where focus is | |
| Skip links work | Yes, "Skip to content" or similar | |

**Step 6: Focus Outline Visibility**
1. Tab through the page
2. Verify:

| Check | Expected | Result |
|---|---|---|
| Focus ring visible | Yes, clear outline on focused element | |
| Contrast sufficient | Yes, 3:1 minimum | |
| Remains visible | Yes, doesn't disappear | |

**Step 7: Sign Off**
- [ ] Screen reader announces all labels and content
- [ ] Keyboard navigation reaches all elements
- [ ] Focus outline is visible and clear
- [ ] All form fields are accessible
- **Screen reader used:** ____________
- **Date completed:** ____________
- **Tested by:** ____________

---

## Staff Trial Runs

**Purpose:** Verify that actual HDMP staff can perform their daily workflows in TALA.

### Pre-Requisites
- TALA demo running: `npm run demo`
- Reset demo data (optional): `npm run db:reset-demo -- --yes`
- Sample logins:
  - **Records Officer:** username "records", password "tugon-demo-2026"
  - **Liaison Officer:** username "liaison", password "tugon-demo-2026"
  - **Researcher:** username "researcher", password "tugon-demo-2026"
  - **Admin Head:** username "adminhead", password "tugon-demo-2026"

### Records Officer Trial (T17-Records)

**Workflow:** Intake registration → assignment → task tracking

**Step 1: Register New Intake**
1. Sign in as "records"
2. Click "Intake" → "Waiting to be registered"
3. Submit a new entry:
   - Service: Communications & Correspondence (W4)
   - Letter type: Response letter
   - Subject: "Records test - [date]"
4. Click "Register entry"
5. Verify: Reference generated (LS-YYYY-NNNN format)

**Step 2: Assign Task**
1. After registration, case opens
2. Click "Assign" → check "researcher"
3. Provide reason: "For standard processing"
4. Verify: Task appears in researcher's list

**Step 3: Track Progress**
1. Go to "Workload" or "Tasks" (admin view)
2. Check: Assigned case appears
3. Monitor: Track status changes as researcher works

**Checklist:**
- [ ] Can register new intakes
- [ ] References are unique and correct format
- [ ] Can assign tasks to colleagues
- [ ] Can see workload and pending items
- [ ] Dashboard numbers update correctly

**Sign Off:**
- **Records Officer:** ____________
- **Date:** ____________
- **Issues encountered:** ____________

---

### Liaison Officer Trial (T17-Liaison)

**Workflow:** Receiving packages → recording receipt → tracking custody

**Step 1: Receive Package**
1. Sign in as "liaison"
2. Have a researcher create and send a transmittal (letter dispatch)
3. Liaison receives notification of incoming package
4. Click on package → "Record receipt"
5. Fill form:
   - Receiver name: "Liaison Officer"
   - Pages counted: (match number on package)
   - Item condition: "good"
   - Signature: "Liaison Officer - [date/time]"
6. Click "Confirm receipt"

**Step 2: View Custody Chain**
1. Go to case details
2. Scroll to "Paper" section
3. View "Custody chain" showing:
   - From: [previous holder]
   - To: Liaison Officer
   - When: [timestamp]
   - Signature: recorded

**Step 3: Handle Missing Items**
1. If testing with missing pages:
   - Record actual pages received (less than declared)
   - Verify deficiency is flagged in case

**Checklist:**
- [ ] Can access and receive packages
- [ ] Receipt form is usable
- [ ] Custody chain records correctly
- [ ] Signatures are stored
- [ ] Can handle partial receipts

**Sign Off:**
- **Liaison Officer:** ____________
- **Date:** ____________
- **Issues encountered:** ____________

---

### Researcher Trial (T17-Researcher)

**Workflow:** Draft letter → submit for review → route to recipient → handle response

**Step 1: Write & Submit Letter**
1. Sign in as "researcher"
2. Open assigned case
3. Click "Write the letter"
4. Fill form:
   - Letter type: (as required)
   - Recipient: (as required)
   - Body: (sample text)
5. Click "Save and submit for review"

**Step 2: Address Review Comments**
1. Admin head provides feedback (if any)
2. Researcher revises and resubmits
3. Verify version history shows changes

**Step 3: Route to Recipient**
1. After signature approved, go to "Send this letter"
2. Create transmittal:
   - Destination: recipient office
   - Addressed to: (recipient name)
   - Carried by: Liaison
3. Click "Create transmittal"
4. Verify: QR code displayed, can print slip

**Step 4: Monitor Delivery**
1. Check case status: "Waiting for receipt"
2. When liaison records receipt: auto-updates to "Received"
3. If problems: "Received with deficiencies"

**Checklist:**
- [ ] Can draft and edit letters
- [ ] Preview matches what will be printed
- [ ] Can create and track transmittals
- [ ] QR codes display and work
- [ ] Case status updates automatically
- [ ] Can handle missing items/deficiencies

**Sign Off:**
- **Researcher:** ____________
- **Date:** ____________
- **Issues encountered:** ____________

---

### Supervisor Trial (T17-Supervisor)

**Workflow:** Assign work → monitor deadlines → escalate overdue → approve release

**Step 1: Assign Work**
1. Sign in as "adminhead" (supervisor)
2. Go to "Tracker" → "All tasks"
3. Click on unassigned task
4. Click "Assign" → select staff member
5. Set deadline (default: T+2 working days)
6. Verify: Assigned staff sees task

**Step 2: Monitor Workload**
1. Go to "Workload"
2. View per-person: open tasks, completed, received this month
3. Check: Balance looks reasonable
4. Can click names to reassign if needed

**Step 3: Check Deadlines**
1. Go to task with approaching deadline
2. Verify: Days until due calculated
3. Can extend deadline: click task → "Extend deadline" → new date + reason
4. Verify: Original and new dates both recorded

**Step 4: Escalation Handling**
1. If task is overdue:
   - Should appear in "Escalation" section
   - Can click "Acknowledge" → note received
2. Task stops escalating until deadline extended

**Step 5: Approve Release**
1. After researcher submits for signature
2. As supervisor/manager, click "Record signature"
3. QR code for signed PDF appears
4. Letter can now be transmitted

**Checklist:**
- [ ] Can assign tasks and set deadlines
- [ ] Workload view shows accurate numbers
- [ ] Can reassign or extend deadlines
- [ ] Overdue tasks escalate properly
- [ ] Can acknowledge escalations
- [ ] Can approve signatures and release

**Sign Off:**
- **Supervisor/Admin Head:** ____________
- **Date:** ____________
- **Issues encountered:** ____________

---

## Documentation of Results

After completing all checks, please document:

1. **Completion Date:** ____________
2. **Participants:** ____________
3. **Issues Found:**
   - [ ] No issues
   - [ ] Minor issues (cosmetic, doesn't affect function): ____________
   - [ ] Major issues (blocks workflow): ____________

4. **Printer Details:**
   - Model: ____________
   - Paper sizes supported: ____________
   - 100% scale available: [ ] Yes [ ] No

5. **Device Details:**
   - Phone: ____________
   - Screen reader (if tested): ____________
   - Browser used: ____________

6. **Overall Assessment:**
   ```
   Ready for pilot: [ ] Yes [ ] No
   
   If not ready, reason:
   _________________________________
   _________________________________
   ```

7. **Sign-Off:**
   - Verified by: ____________
   - Date: ____________
   - Contact: ____________

---

## Next Steps

After all three user checks are complete:

1. Report results in reply to this document
2. Submit issues to the development team (if any)
3. Proceed to office decisions (RELEASE.md, D01-D08)
4. Schedule pilot start date
