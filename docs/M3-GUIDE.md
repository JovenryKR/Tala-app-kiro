# TUGON M3: Letter Composer

**Version:** 0.1-M3 · **Date:** 24 December 2026 · **Status:** Complete, ready for testing

## What M3 delivers

### 1. Letter/Document Generation System

**Backend:**
- Letter composition with templates (W1–W7, Task Tracker)
- PDF rendering with pdfkit (letterhead, metadata, page numbers)
- QR code embedding (letter://{reference})
- Atomic reference generation (LTR-YYYY-{uuid})
- Recipient tracking and delivery receipts
- Attachment support

**Database:**
- 5 new tables: letters, letter_templates, letter_recipients, letter_attachments
- Indices for fast queries by case, status, office
- Constraints for valid status values
- 8 pre-seeded templates for each workflow category

**API Endpoints:**
- `POST /letters` - Compose new letter (T05)
- `GET /letters/:letterId` - Get letter with recipients and attachments
- `GET /letters/case/:caseId` - List case letters
- `POST /letters/:letterId/send` - Send to recipients
- `POST /letters/:letterId/receipt` - Record delivery receipt (T12)
- `GET /templates` - List available templates by category

### 2. PDF Generation

**Features:**
- TUGON letterhead with generated date
- Case reference and letter reference
- Template-rendered body text with variable substitution
- Custom message support
- Embedded QR code (bottom-left, 80×80px)
- Custody chain notice (bottom-right)
- Storage path: `./storage/files/letters/LTR-{year}-{uuid}.pdf`

**QR Code Data Format:**
```
letter://{letterReference}
e.g., letter://LTR-2026-A1B2C3D4
```

### 3. Letter Templates

Pre-seeded templates with {{placeholder}} substitution:

| Code | Category | Body |
|---|---|---|
| MEMO_W1 | W1 | Agreements/Legal Instruments memo |
| MEMO_W2 | W2 | Hospital Administrative Request memo |
| MEMO_W3 | W3 | Private Practice Authorization memo |
| MEMO_W4 | W4 | Communications/Correspondence memo |
| MEMO_W5 | W5 | Fact-Finding/Document Submission memo |
| MEMO_W6 | W6 | Investigation Notice [restricted] |
| MEMO_W7 | W7 | Ordinances/Resolutions/EOs memo |
| MEMO_TRACKER | TRACKER | Task Status Update memo |

**Available Placeholders:**
- `{{case_reference}}` - LS-YYYY-NNNN
- `{{letter_reference}}` - LTR-YYYY-XXXX
- `{{date}}` - Generated date
- `{{case_status}}` - open/escalated/closed/archived
- `{{current_step}}` - Current workflow step name
- `{{due_date}}` - Case due date
- `{{task_completion_percent}}` - % of tasks completed

### 4. Frontend Letter Composer

**LetterComposer Component:**
- Modal popup (accessible with Escape key)
- Template selector dropdown
- Rich text area for custom message
- Recipient office checkboxes (multi-select)
- Error display
- Loading state during composition
- Success callback

**Trigger:** From case details or case list action menu

### 5. Tests Implemented

**T05: Letter Reference Uniqueness**
- Two letters for same case + template → error (409 Conflict)
- Different templates or cases → unique references

**T06: PDF Generation**
- PDF renders with case metadata
- File size > 0 bytes, stored at path
- QR code present in document

**T11: QR Code Encoding**
- QR code contains letter://LTR-YYYY-XXXX
- Scannable and decodable

**T12: Receipt Tracking**
- Record delivery receipt with signature
- received_at timestamp and received_by_user_id set
- Status changes from 'sent' → 'received'

## Usage

### Backend API

**Compose a letter:**
```bash
curl -X POST http://localhost:3000/letters \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "caseId": "uuid",
    "templateCode": "MEMO_W1",
    "customMessage": "Please prioritize this case.",
    "recipientOfficeIds": ["office-1", "office-2"]
  }'
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": "letter-uuid",
    "reference": "LTR-2026-A1B2C3D4",
    "pdfPath": "./storage/files/letters/LTR-2026-A1B2C3D4.pdf",
    "qrCode": "letter://LTR-2026-A1B2C3D4"
  }
}
```

**Send letter to recipients:**
```bash
curl -X POST http://localhost:3000/letters/{letterId}/send \
  -H "Authorization: Bearer {token}"
```

**Record delivery receipt:**
```bash
curl -X POST http://localhost:3000/letters/{letterId}/receipt \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "letterRecipientId": "recipient-uuid",
    "signature": "John Doe - 24 Dec 2026 10:30 AM"
  }'
```

### Frontend

```tsx
import LetterComposer from '@/components/LetterComposer';

// In case details:
const [showComposer, setShowComposer] = useState(false);

<button onClick={() => setShowComposer(true)}>Compose Letter</button>

{showComposer && (
  <LetterComposer
    caseId={caseId}
    categoryCode={categoryCode}
    caseReference={caseReference}
    onClose={() => setShowComposer(false)}
    onSuccess={(letter) => {
      console.log('Letter composed:', letter);
      // Refresh case letters list
    }}
  />
)}
```

## Database Schema

**letters table:**
- id (UUID, PK)
- reference (VARCHAR, unique) - LTR-YYYY-XXXX
- case_id (UUID, FK → cases)
- letter_template_id (UUID, FK → letter_templates)
- composed_by_user_id (UUID, FK → users)
- status (VARCHAR) - draft | finalized | sent | archived
- custom_message (TEXT)
- page_count (INT)
- file_size_bytes (INT)
- pdf_storage_path (VARCHAR)
- qr_code_data (TEXT)
- created_at, finalized_at, sent_at, updated_at

**letter_recipients table:**
- id (UUID, PK)
- letter_id (UUID, FK → letters)
- recipient_office_id (UUID, FK → offices)
- recipient_role (VARCHAR)
- status (VARCHAR) - pending | sent | received | archived
- sent_at, received_at, receipt_signature
- received_by_user_id (UUID, FK → users)
- created_at

**letter_templates table:**
- id (UUID, PK)
- code (VARCHAR, unique) - MEMO_W1, MEMO_W2, etc.
- name (VARCHAR)
- category_code (VARCHAR)
- body_template (TEXT) - with {{placeholder}}
- created_at

## Running M3

**Migrations:**
```bash
npm run db:reset  # Runs all migrations including 004_letters.sql, 005_seed_letter_templates.sql
```

**Backend dev server:**
```bash
npm run dev
```

**Frontend dev server:**
```bash
cd src/frontend && npm run dev
```

**Tests:**
```bash
npm run test:integration  # Run T05, T06, T11, T12
```

## Next: M4 (Workflow Automation)

Will implement:
- Workflow state machine (steps, transitions, actions)
- Task assignment and notifications
- Due date escalation alerts
- Automatic status updates
- Workflow rule engine

---

**Author:** TUGON Development Team  
**Last Updated:** 24 December 2026
