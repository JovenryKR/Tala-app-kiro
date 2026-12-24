# Frontend User Acceptance Test (UAT) Scenarios

*Status: Ready for role-based staff walkthrough. Mark Actual Outcome during live UAT.*

| ID | Role Persona | Scenario & Steps | Expected Outcome |
|---|---|---|---|
| **UAT-01** | Manager (`jane_manager`) | Sign in → review Executive Oversight → open `LS-2026-0002` (W1) → attempt to sign | Sign button disabled with Ruling N1 warning until SP authority set |
| **UAT-02** | Admin Head (`admin_head`) | Open W4 Initialing Queue → inspect `LS-2026-0001` v2 → initial draft | Advances to Approval & Signature with audit entry |
| **UAT-03** | Legal Researcher (`john_researcher`) | Open `LS-2026-0001` → verify own initial button is blocked → open Letter Composer → save v3 | Prior v2 marked `superseded`; v3 becomes authoritative awaiting clearance |
| **UAT-04** | Legal Researcher (`john_researcher`) | Search `LS-2026-0008` in `⌘K`, check `/cases/case-008`, export CSV | Zero W6 results, neutral 403 screen, CSV omits `LS-2026-0008` |
| **UAT-05** | Liaison (`bob_liaison`) | Open `/custody` → inspect `TR-2026-00004` → record receipt on `TR-2026-00002` with fewer pages | `TR-2026-00004` shows destination + status only (no case ref/subject); partial receipt flagged |
| **UAT-06** | Records (`alice_records`) | Open `/intake` → type duplicate subject → register new W4 item | Duplicate warning appears; new `LS-YYYY-NNNN` issued |
| **UAT-07** | Tech Admin (`carlo_techadmin`) | Verify `/cases` is blocked → open `/admin` → preview & publish draft `v1.4` | Zero confidential case content exposed; active revision updates |
| **UAT-08** | Multi-Role (`elena_dual`) | Use TopBar role switcher to toggle `Admin Head` ↔ `Legal Counsel` | Workspace & active authority banner update immediately |
| **UAT-09** | Requester (`dr_garcia`) | Submit request in `/portal` | Sees only own submissions; zero internal comments or W6 items |
| **UAT-10** | Any User | Switch to Dark mode, select Civic Navy accent, toggle Compact density | Semantic status colors remain locked; contrast stays legible |
