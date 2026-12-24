# TALA user guide

This is a demonstration with invented people and cases. Do not enter real records.

## Sign in and look around

Open the address you were given and sign in. Only HDMP staff sign in. Other offices receive paper with a QR code and need no account.

The home page depends on your position:

- **Legal staff** see eight cards, which open the seven services and the Task Tracker. Select a card again to close it.
- **The Manager and the Admin Head** see what waits for them, what is late and why, which paper is outside HDMP, and how much work each person has. The buttons at the top show one service at a time.

- **Numbers are links.** Select one to see exactly the records it counts.
- **Colours always come with words.** Red is overdue, amber is due within two working days, green was finished on time.
- **As of** shows the position at the end of a past day. You cannot act on a past day.

## Send something in

1. Open **Intake** and choose the service and letter type.
2. Enter the office it came from, the subject and when it arrived. Attach a file if you have one.
3. Records checks for duplicates and registers it. The case then gets its number.

Hospitals do not sign in. The Liaison or Records enters their requests, and the Liaison records the official receipt.

## Work on a case

Open the case from **Next for you**, the Task Tracker or a service list. The page shows the current step, who has it, where the paper is and what is still needed.

- Do the action shown under the current step. If it is not possible yet, the page says what is missing.
- **Return** sends it back with your comments and opens a correction task.
- **Put on hold** pauses the deadline. **Resume** continues it.

## Write a letter

1. On the case, choose **Write** beside the letter type. The heading, reference, date, recipient, subject and signatory are filled in.
2. Type only the body. Choose A4 or Long. The preview matches the print at 100% scale.
3. Save, then send it for review. Someone else must clear it.
4. Print the cleared PDF and have it signed on paper. Then record the signature.

If you change a cleared letter, it becomes a new version and must be cleared again.

## Send and receive paper

**To send:** on the case choose **Send paper**, then what goes, the destination and who carries it. Print the slip with the QR code.

**Another office receives:** it scans the code on the slip with a phone, counts the pages, and enters a name and position. It can confirm only once, and HDMP is told each time. Its slip works only while its phone can reach TALA. If it cannot, record the signed receiving copy on the case.

**When paper comes back:** the office scans the slip again and records who carries it. Until HDMP confirms, TALA still shows the paper with that office. On the case, choose **Record the return to HDMP** and count the pages. The code stops working when everything is back, or when the case ends.

**Paper trail** on each case lists every hand-off: who sent it, who received it, and when. If two offices each need a copy, send each its own package.

**To receive at HDMP:** open **Paper hand-offs**, scan the code or type the reference, then confirm the pages, items and condition. Mark anything missing or damaged. Only what you accept becomes yours, and a task opens for the rest.

If there is no connection, your confirmation waits on that device and is marked as not received yet. It is sent when you sign in again with a connection.

## Close a case

The **Closure checklist** shows the evidence this type of case needs. The case closes only when everything is there. A receipt alone is not enough.

## Supervisors

The Task Tracker shows workload per person. You can assign or move a task, change a deadline with a reason, and escalate. **Reports** gives time taken, returns and overdue share for a period.

## Settings (technical administrator)

**Positions** set a person's title, permissions, home page and whether they may assign work. Change the position there when duties change. **Reminders and aging** lists the offices that may sign in.

Change letter types, routes, signing authority, headers, print sizes, holidays and staff without a programmer:

1. Open the item, change it and save a draft with your reason.
2. Read the preview and the check. A setting that would break the rules cannot be published. If the change gives up a step or a proof, you must confirm that you read this.
3. Publish now or on a later date. A later change can be withdrawn until it takes effect, unless another setting depends on it.

Open cases keep the settings they started with, and old PDFs never change. To go back, restore an earlier revision.

## For the person who looks after the computer

| Task | Command |
|---|---|
| Start | `npm run demo` |
| Let phones on the same office network connect | `TUGON_LAN=1 npm run demo` |
| Put the demo back to its starting state (deletes what was entered) | `npm run db:reset-demo -- --yes` |
| Back up | `npm run backup -- <new folder>` |
| Restore into a new database | `npm run restore -- <backup folder>` |

The restore prints the command that opens the restored copy. A backup never overwrites another, and a restore never overwrites the current data. Backups contain restricted cases and are not encrypted by the app. Keep them in a protected place.

If the system is down, write each hand-off and arrival on the paper log. When it is back, add those lines under **Intake**, in the daily check. Any line without an entry is shown as missing until someone matches it.
