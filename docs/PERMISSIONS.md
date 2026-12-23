# TUGON Permissions Model

**Version:** 0.1 · **Date:** 21 December 2026 · **Status:** Reference for M1

## Principle

**Deny by default.** Check permissions on the server for every request, before returning any row, count, name, search result, export, file or notification.

Three permission checks per operation:
1. **Authentication:** Is the token valid?
2. **Role:** Does this user have the required role (and is it not expired)?
3. **Data:** Can this role see/do this data?

Always checked server-side. Frontend hiding is not security.

---

## Role-based access

| Role | Key responsibilities | Can see | Can do |
|---|---|---|---|
| **Manager** | Approves, escalates, makes decisions | Authorized categories within office scope; not W6 unless member | Sign letters, make decisions, escalate, return for revision, manage workload |
| **Admin Head** | Endorses, clears, coordinates work | Authorized categories; not W6 unless member | Endorse, initial W4 letters, coordinate workload, return for revision |
| **Legal Counsel** | Reviews legal soundness, evaluates restricted cases | Authorized categories; W6 when member | Clear review, evaluate restricted cases, return for revision |
| **Legal Researcher** | Drafts, processes, tracks requests | All 7 categories (W6 only as member) | Draft, correct, mark step done, intake submission |
| **Records** | Verifies, registers, releases, reconciles | Intake and release details; not W6 content unless member | Log intake, release, reconcile intake log, approve configurations |
| **Liaison** | Hospital intake, paper dispatch, receipt | Categories 1–5, 7; W6 only transmittal # and destination of assigned sealed envelope | Officially receive submissions, dispatch (including sealed W6), confirm receipts |
| **Tech Administrator** | Configures system without code changes | Configuration and logs; not confidential case content | Draft, validate, publish, roll back configuration |

---

## W6 Restriction (Critical)

**Rule:** Only case members can see the case exists, its subject, parties, documents, files or references.

**Applies to:**
- Direct links to case
- Search results
- Case counts (dashboard and indicators)
- Exports (CSV, reports)
- Notifications and alerts
- Transmittal details (Liaison sees only TR-YYYY-NNNNN and destination, never LS-YYYY-NNNN or subject)

**Check on every operation:**
```
IF case.category_code == 'W6':
  IF case_id NOT IN (SELECT case_id FROM case_memberships WHERE user_id = current_user_id AND removed_at IS NULL):
    RETURN 403 FORBIDDEN
```

**Sealed envelope rule (Liaison):**
- Liaison assigned a sealed W6 envelope sees only:
  - Transmittal ID (TR-YYYY-NNNNN)
  - Destination office
  - Delivery status
- Never:
  - Case reference (LS-YYYY-NNNN)
  - Subject or respondent
  - Any file content
  - Any counts

---

## Case membership

**Who gets added to a W6 case:**
- The investigator (researcher or counsel)
- Their supervisor (manager or admin head)
- The disciplining authority (if different)
- Liaison (if transporting)

**When membership ends:**
- Role ends (revoked or expired)
- Case closed and retention period elapsed
- Explicit removal

**How membership is verified:**
```sql
SELECT 1 FROM case_memberships
WHERE case_id = $1 AND user_id = $2 AND removed_at IS NULL
```

---

## Action authorization matrix

| Action | Required role | Additional conditions |
|---|---|---|
| **Intake: submit** | LegalResearcher, Records | Valid office, authorized origin channel |
| **Intake: register** | Records | Duplicate check, intake exists |
| **Case: view** | (depends on case type) | If W6, member required |
| **Case: assign task** | Manager, AdminHead | Current owner role check |
| **Task: take/reassign** | (task's assignee or manager) | Task is open, old assignment ends |
| **Task: mark complete** | (task assignee or manager) | All subtasks done |
| **Document: save version** | (case owner or assigned reviewer) | Valid letter type, body not blank for first save |
| **Document: clear** | Manager, AdminHead, LegalCounsel | Appropriate role for letter type, prior version not in flight |
| **Document: dispatch** | Manager, AdminHead, Liaison | Cleared versions only, authorized recipient, role check |
| **Document: sign** | (signatory from authority matrix) | Letter ready, clearance on file, authority revalidated |
| **Dispatch: receive** | Liaison, receiving office staff | Destination matches, carrier is known, role check |
| **Case: close** | Manager, case owner | All mandatory evidence on file |
| **Configuration: publish** | Records, Tech Administrator | Validation passed, preview on sample data confirmed |

---

## Office scope

A user's access is scoped to their office.

```
IF request.office_id != current_user.office_id:
  AND current_user is not in a cross-office role:
  RETURN 403 FORBIDDEN
```

Exception: Liaison may send to other offices; receiving office may confirm receipt.

---

## Delegation

A Manager can temporarily delegate their role to another user.

```sql
INSERT INTO delegations (delegated_by_user_id, delegated_to_user_id, office_id, expires_at, reason)
VALUES (manager_id, researcher_id, office_id, NOW() + INTERVAL '7 days', 'Manager out of office');
```

**Check on every request:**
```
IF user has delegation:
  IF delegation.expires_at < NOW():
    REVOKE delegation (do not use)
  ELSE:
    GRANT delegated role(s)
```

---

## Data minimization

### Logs and audit trails

Logged for every operation:
- Actor (user ID)
- Role (at time of operation, never updated)
- Timestamp (Asia/Manila)
- Operation (what changed)
- Request ID (for idempotency)

**Never logged:**
- JWT tokens
- Document bodies or personal information
- File contents
- Passwords

### Export and reporting

Every export is permission-filtered:
```
1. Authenticate user
2. Check role
3. For each row, verify data access (W6 membership check, office scope, etc.)
4. Return only rows the user may see
```

Exports include audit metadata (who, when, what, office).

---

## Revocation and incident response

**Immediate revocation:**
```sql
UPDATE role_grants SET revoked_at = NOW() WHERE user_id = $1;
UPDATE delegations SET revoked_at = NOW() WHERE delegated_to_user_id = $1 OR delegated_by_user_id = $1;
```

**Effect:** Next operation by that user fails (token invalid or role expired).

**Incident log:**
```sql
INSERT INTO audit_log (event_type, actor_user_id, incident_type, reason, timestamp)
VALUES ('revoked_access', revoking_user_id, 'suspected_breach', 'User account compromised', NOW());
```

---

## Permission checks in code

Every API endpoint must check:

1. **Authentication:** Decode token, verify signature, check expiry.
   ```typescript
   const user = await verifyToken(req.headers.authorization);
   if (!user) return res.status(401).json({ error: 'UNAUTHENTICATED' });
   ```

2. **Role:** Verify user has required role in office.
   ```typescript
   const hasRole = await checkRole(user.id, office_id, 'manager');
   if (!hasRole) return res.status(403).json({ error: 'FORBIDDEN' });
   ```

3. **Data:** Verify data access (especially W6 membership).
   ```typescript
   if (caseData.category_code === 'W6') {
     const isMember = await checkCaseMembership(user.id, case_id);
     if (!isMember) return res.status(403).json({ error: 'FORBIDDEN' });
   }
   ```

**Pattern:**
```typescript
// Every operation
export async function handleOperation(req, res) {
  // 1. Authenticate
  const user = await verifyToken(req.headers.authorization);
  if (!user) return res.status(401).json({ error: 'UNAUTHENTICATED' });

  // 2. Check role
  if (!await checkRole(user.id, req.body.office_id, 'required_role')) {
    return res.status(403).json({ error: 'FORBIDDEN' });
  }

  // 3. Get and check data
  const data = await db.query('SELECT ...', [req.body.resource_id]);
  if (!data) return res.status(404).json({ error: 'NOT_FOUND' });

  // For W6 or restricted data:
  if (data.restricted) {
    if (!await checkDataAccess(user.id, data.id)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
  }

  // 4. Execute operation
  const result = await executeOperation(user, data, req.body);
  res.json(result);
}
```

---

## Testing permissions

Every permission boundary must have a test:

| Test | Coverage |
|---|---|
| `test_role_required_manager` | Manager-only endpoint rejects non-manager |
| `test_w6_membership_required` | W6 case hidden from non-member |
| `test_office_scope` | User cannot access other office's cases |
| `test_delegation_expiry` | Expired delegation is revoked |
| `test_revocation_immediate` | Revoked role takes effect on next request |
| `test_w6_liaison_transmittal_only` | Liaison sees only TR-YYYY-NNNNN, not LS-YYYY-NNNN |
| `test_case_counts_w6_filtered` | Unauthorized user gets zero W6 count |
| `test_export_w6_filtered` | Export contains no W6 cases for non-member |
| `test_search_w6_hidden` | Search does not return W6 case to non-member |
| `test_notification_w6_hidden` | W6 case not mentioned in alerts for non-members |

---

## Decision log (decisions D01–D08)

**D05:** "Approve case membership, accounts, delegation expiry, transport, retention, incident handling and permitted processing of records."

**Pending with PICTP and Records owner:**
- Session expiry timeout
- Multi-factor authentication (MFA) requirement
- Account revocation process and notice
- Upload restrictions (file types, sizes)
- Data retention period after case closure
- Incident response procedure

**Demo setting (not approved):**
- No MFA
- Session timeout: 2 hours
- File uploads: 50 MB max per file, 500 MB per case
- Retention: 7 years after closure

---

## Roll back and audit

**Configuration change:** Permission changes are version-controlled. Rolling back a configuration revision reverts all permissions to that version.

**Incident investigation:** Every operation has an audit entry with actor, role, timestamp, and operation details. Use to trace who saw what and when.

**Restore:** After data restore from backup, permissions remain in the restored database (timestamped at restore). Do not update permissions retroactively; instead, log the restore event and audit the results.
