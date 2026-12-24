# TALA release notes

Version 0.1.0, demonstration with fictional data. **Do not use it for live records.** It is not deployed, and no legal route or signatory is approved.

## What works

- **Two home pages:** the manager page with decisions, risks, paper outside and workload, and the eight cards for legal staff.
- **HDMP-only accounts.** Other offices receive and return paper with the QR code on the slip. Every hand-off is in one paper trail per case.
- **Dashboard:** eight cards, search, filters, indicators, process steps and the position on a past date. Each number opens its list.
- **All seven services** from intake to closure. Each letter type asks for its own closure evidence, and a receipt alone never closes a case.
- **Service 6:** only members of a case can find it. This covers links, search, counts, exports, files and notifications, and a second barrier in the database repeats the rule.
- **Letters:** versions, clearance of one exact version, preview that matches the print, A4 and Long PDFs that never change.
- **Paper:** transmittals with QR codes, receipt by item, missing items, receipts that wait when there is no connection.
- **Tasks:** assignment, workload, deadlines on the working calendar, reminders and escalation.
- **Settings:** letter types, routes, signatories, headers and holidays can be changed without a programmer. A change that would break a rule is refused.
- **Backup and restore**, and a daily check for arrivals that were never entered.

The evidence for each test is in [PROGRESS.md](PROGRESS.md).

## What is not verified

| Item | Who can do it |
|---|---|
| Printing on real A4 and Long paper | User, Records |
| Real phones, cameras and screen readers | User, PICTP |
| Whether staff can do their daily work with it | HDMP staff |
| Whether routes, signatories and deadlines are legally right | Counsel and the Manager |
| Speed and recovery against office targets. Only demo targets were used: 30 people and about 2,850 cases on one computer. | PICTP |
| Security on a real server, including encrypted connections, encrypted backups and an outside security test | PICTP |
| Import of old records (T26) and agent limits (T28) | Out of scope for this build |

## Known limits

- It runs on one computer. Hosting, encrypted connections and monitoring are not set up.
- Backups are not encrypted by the app, and they contain restricted cases.
- Signatures are recorded from signed paper. There is no electronic signature.
- Notifications appear inside the app only. There is no email or text message.
- The "time from arrival to closure" figures need the original arrival time. The report says how many closed cases have none.

## Decisions needed before a live pilot

The pilot in the plan covers service 4 only. It needs D01 to D06 and D08. D07 is needed before the other services open.

| | The office must decide |
|---|---|
| D01 | Service 4: where requests come from, who reviews, signs, stands in, releases and closes |
| D02 | Deadlines, holiday calendar, cutoff time, and rules for pausing, replies, reopening and escalation |
| D03 | The approved letter specimen, paper and signature layout |
| D04 | What counts as a created, signed and released letter, how cancelled letters count, how far back to import, and the definitions of the nine figures |
| D05 | Service 6 membership, accounts, delegation, how restricted paper travels, retention, incidents and personal data |
| D06 | Hosting, backups and who runs them, speed and recovery targets, support |
| D07 | The missing route details, the meaning of SCO and SDO, authority and alternates for the other services |
| D08 | Pilot scope, the paper fallback, staff, training, what success means and who can stop it |

The settings that stand in for these decisions are marked "Demo setting, not approved" on screen. The choices already made in the build are in [DECISIONS.md](DECISIONS.md).
