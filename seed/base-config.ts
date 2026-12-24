// Starting configuration. Every value is a demo setting that the office has not approved.
// Services are switched OFF here; only the demo seed switches them on.
import type { Kind, Payload, Requirement, Role, Step, Outcome } from '../src/server/schema.ts';

type Entry = { [K in Kind]: { kind: K; key: string; payload: Payload<K> } }[Kind];
const out: Entry[] = [];
const add = <K extends Kind>(kind: K, key: string, payload: Payload<K>) => { out.push({ kind, key, payload } as Entry); };

// ---------- services ----------
const svc = (key: string, order: number, name: string, short: string, scope: string, owner: Role, icon: Payload<'service'>['icon'], extra: Partial<Payload<'service'>> = {}) =>
  add('service', key, { order, name, short, scope, owner, icon, restricted: false, enabled: false, liaisonReceives: false, ...extra });
svc('W1', 1, 'Agreements & Legal Instruments', 'Agreements', 'MOA, MOU, affiliation agreements and affidavits, from draft review to signed release.', 'researcher', 'handshake');
svc('W2', 2, 'Hospital Administrative Requests', 'Hospital requests', 'SCO, SDO and cash advance requests from hospitals.', 'researcher', 'hospital', { liaisonReceives: true });
svc('W3', 3, 'Authority to Engage in Private Practice', 'Private practice', 'Requests for authority, up to the decision and its communication.', 'researcher', 'person');
svc('W4', 4, 'Communications & Correspondence', 'Correspondence', 'Responses, endorsements and memoranda, from instruction to delivery and reply.', 'researcher', 'mail');
svc('W5', 5, 'Fact-Finding & Document Submission', 'Fact-finding', 'Fact-finding reports and document bundles, up to a reconciled receipt.', 'researcher', 'search');
svc('W6', 6, 'Legal Affairs & Investigations', 'Investigations', 'Restricted matters. Only members of a case can see it.', 'counsel', 'shield', { restricted: true });
svc('W7', 7, 'Ordinances, Resolutions & EOs', 'Ordinances', 'Drafting, review and turnover. Turnover is not enactment.', 'researcher', 'gavel');

// ---------- positions ----------
const pos = (key: string, title: string, role: Role | null, single = false, more: Partial<Payload<'position'>> = {}) => add('position', key, { title, role, single, ...more });
const leads: Partial<Payload<'position'>> = { home: 'manager_page', assigns: 'yes' };
pos('manager', 'Manager', 'manager', true, leads); pos('admin_head', 'Admin Head', 'admin_head', true, leads); pos('legal_counsel', 'Legal Counsel', 'counsel');
pos('legal_researcher', 'Legal Researcher', 'researcher'); pos('legal_assistant', 'Legal Assistant', 'researcher'); pos('records_officer', 'Records Officer', 'records');
pos('liaison_officer', 'Liaison Officer', 'liaison'); pos('office_focal', 'Office Focal', 'requester'); pos('receiving_officer', 'Receiving Officer', 'receiver');
pos('tech_admin', 'Technical Administrator', 'tech_admin'); pos('governor', 'Provincial Governor', null, true); pos('sp_presiding', 'Presiding Officer, Sangguniang Panlalawigan', null, true);
pos('admin_officer', 'Provincial Administrative Officer', null, true);

// ---------- helpers for routes ----------
const next = (label = 'Mark step done', extra: Partial<Outcome> = {}): Outcome => ({ key: 'done', label, to: 'next', kind: 'advance', ...extra });
const back = (to: string, label = 'Return for revision'): Outcome => ({ key: 'return', label, to, kind: 'return', noteRequired: true });
const step = (key: string, name: string, kind: Step['kind'], roles: Role[], days: number, outcomes: Outcome[], extra: Partial<Step> = {}): Step =>
  ({ key, name, kind, roles, days, basis: 'chart', approval: 'demo_not_approved', assign: 'holder', needs: [], outcomes, ...extra });
const ev = (key: string, label: string, roles: Role[], extra: object = {}): Requirement => ({ kind: 'evidence', key, label, roles, ...extra });
const letter = (state: 'drafted' | 'cleared' | 'signed' | 'delivered', label: string, own = true): Requirement => ({ kind: 'letter', state, label, ...(own ? { own } : {}) });
const STAFF: Role[] = ['researcher', 'records', 'admin_head', 'manager'];
const own = { assign: 'owner' as const };

// ---------- W1 ----------
const spApplies = [{ on: 'fact' as const, key: 'sp_action', in: ['required'] }];
add('route', 'W1', {
  service: 'W1', name: 'Agreements route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 3, reviseTo: 'final',
  facts: [{ key: 'sp_action', label: 'Does this instrument need Sangguniang Panlalawigan (SP) action?', initial: 'unknown', atIntake: false, roles: ['counsel', 'admin_head', 'manager'],
    options: [{ value: 'unknown', label: 'Unknown' }, { value: 'required', label: 'Yes, SP action is required' }, { value: 'not_required', label: 'No, SP action is not required' }], help: 'Decide this for each instrument. While it is unknown, signing is blocked.' }],
  sideTasks: [],
  steps: [
    step('review_draft', 'Review and revise draft', 'work', ['researcher'], 3, [next()], own),
    step('prepare_authority', 'Prepare authority to sign, endorsement and SP resolution', 'draft', ['researcher'], 3, [next('Send for endorsement')], { ...own, needs: [letter('drafted', 'The instrument is drafted')] }),
    step('endorse_head', 'Endorse to Admin Head', 'review', ['admin_head'], 2, [next('Endorse'), back('prepare_authority')]),
    step('coordinate', 'Coordinate with legal counsel and SP', 'work', ['counsel'], 10, [next('Coordination complete'), back('prepare_authority')], {
      needs: [{ kind: 'fact', key: 'sp_action', in: ['required', 'not_required'], label: 'SP action is decided (not "Unknown")' }, ev('sp_authority', 'SP authority: session date and resolution number', ['counsel', 'researcher', 'admin_head'], { needsFile: true, when: spApplies })] }),
    step('final', 'Prepare final agreement', 'draft', ['researcher'], 3, [next('Send final for clearance')], { ...own, needs: [letter('drafted', 'The final agreement is drafted')] }),
    step('endorse_gov', "Endorse to Admin, then Governor's Office", 'signature', ['admin_head'], 5, [next('Signed copy is on file'), back('final')], {
      needs: [{ kind: 'fact', key: 'sp_action', in: ['required', 'not_required'], label: 'SP action is decided (not "Unknown")' }, letter('cleared', 'The current version is cleared'), letter('signed', 'The current version is signed')], help: 'Clear the current version, then record the signature with a scan of the signed copy.' }),
    step('release', 'Release signed agreement', 'release', ['researcher', 'records'], 2, [next('Release confirmed')], { ...own, needs: [letter('delivered', 'The signed agreement was received by each addressee')] }),
  ],
});
// ---------- W2 ----------
add('route', 'W2', {
  service: 'W2', name: 'Hospital requests route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 2, reviseTo: 'draft', facts: [], sideTasks: [],
  steps: [
    step('check', 'Check requirements', 'work', ['researcher'], 1, [next('Requirements complete')], { ...own, needs: [ev('checklist', 'Requirements checklist checked', ['researcher', 'liaison', 'records'])] }),
    step('draft', 'Draft endorsement', 'draft', ['researcher'], 2, [next('Send for endorsement')], { ...own, needs: [letter('drafted', 'The endorsement is drafted', false)] }),
    step('endorse_head', 'Endorse to Admin Head', 'review', ['admin_head'], 2, [next('Clear and endorse', { clears: true }), back('draft')], { needs: [letter('cleared', 'The current version is cleared', false)] }),
    step('forward', 'Forward to Liaison', 'release', ['researcher', 'records'], 1, [next('Handed to Liaison')], { ...own, needs: [{ kind: 'dispatched', to: 'admin_office', carrier: 'liaison', sinceStep: 'forward', withLetter: true, label: 'A transmittal to the Admin Office names the Liaison as carrier' }] }),
    step('submit', 'Submit to Admin Office', 'work', ['liaison'], 2, [next('Admin Office acknowledged')], { needs: [{ kind: 'received', to: 'admin_office', sinceStep: 'forward', withLetter: true, label: 'Admin Office acknowledged the complete package' }] }),
    step('follow_up', 'Follow up with hospital', 'follow_up', ['researcher', 'liaison'], 5, [next('Result recorded')], { ...own, escalateAfter: 3, help: 'If no result arrives, the matter is escalated. It never closes by itself.',
      needs: [{ kind: 'any', label: "The hospital's result, or an authorized disposition", of: [{ kind: 'evidence', key: 'hospital_result', label: "Hospital's result, sent to the hospital", roles: ['researcher', 'liaison'], afterStep: 'submit' }, { kind: 'evidence', key: 'disposition', label: 'Authorized disposition', roles: ['manager', 'admin_head'], afterStep: 'submit' }] }] }),
  ],
});
// ---------- W3 ----------
add('route', 'W3', {
  service: 'W3', name: 'Private practice route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 2, reviseTo: 'prepare', facts: [], sideTasks: [],
  steps: [
    step('review', 'Review request and template', 'work', ['researcher'], 2, [next('Request complete')], { ...own, needs: [ev('request_complete', 'Request and requirements are complete', ['researcher', 'records'])] }),
    step('prepare', 'Prepare endorsement', 'draft', ['researcher'], 2, [next('Send for endorsement')], { ...own, needs: [letter('drafted', 'The endorsement is drafted', false)] }),
    step('endorse_head', 'Endorse to Admin Head', 'review', ['admin_head'], 2, [next('Clear and endorse', { clears: true }), back('prepare')], { needs: [letter('cleared', 'The current version is cleared', false)] }),
    step('forward', 'Forward to Liaison', 'release', ['researcher', 'records'], 1, [next('Handed to Liaison')], { ...own, needs: [{ kind: 'dispatched', to: 'admin_office', carrier: 'liaison', sinceStep: 'forward', withLetter: true, label: 'A transmittal to the Admin Office names the Liaison as carrier' }] }),
    step('submit', 'Submit to Admin Office', 'work', ['liaison'], 2, [next('Admin Office acknowledged')], { needs: [{ kind: 'received', to: 'admin_office', sinceStep: 'forward', withLetter: true, label: 'Admin Office acknowledged the complete package' }] }),
    step('decide', 'Record decision', 'decision', ['manager', 'admin_head'], 5, [
      { key: 'approve', label: 'Approved', to: 'next', kind: 'advance', decision: 'approved', noteRequired: true }, { key: 'deny', label: 'Denied', to: 'next', kind: 'advance', decision: 'denied', noteRequired: true },
      { ...back('review', 'Returned for correction'), skipNeeds: true }], { basis: 'audit', needs: [ev('decision_document', 'Reference of the written decision', ['manager', 'admin_head', 'liaison'], { afterStep: 'submit' })] }),
    step('communicate', 'Communicate the decision', 'work', ['researcher', 'liaison'], 2, [next('Requester was told')], { ...own, basis: 'audit',
      needs: [ev('requester_told', 'Proof the requester was told of the decision', ['researcher', 'liaison'], { afterDecision: true }), ev('authority_issued', 'Authority issued to the requester', ['researcher', 'liaison'], { afterDecision: true, when: [{ on: 'decision', in: ['approved'] }] })] }),
  ],
});
// ---------- W4 ----------
const W4_FACTS: Payload<'route'>['facts'] = [{ key: 'reply_required', label: 'Is a reply required?', initial: 'no', atIntake: true, roles: STAFF, options: [{ value: 'yes', label: 'Yes, a reply is required' }, { value: 'no', label: 'No reply is required' }], help: 'If yes, delivery alone does not finish the case.' }];
add('route', 'W4', {
  service: 'W4', name: 'Correspondence route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 10, reviseTo: 'prepare', facts: W4_FACTS, sideTasks: [],
  steps: [
    step('evaluate', 'Evaluate instructions', 'work', ['researcher'], 1, [next('Instructions are clear')], { assign: 'none' }),
    step('prepare', 'Prepare response or endorsement', 'draft', ['researcher'], 2, [next('Submit for review')], { ...own, needs: [letter('drafted', 'The letter is drafted')] }),
    step('review', 'Review and initial', 'review', ['admin_head'], 1, [next('Clear and initial', { clears: true }), back('prepare')], { needs: [letter('cleared', 'The current version is cleared')], help: 'The chart names the researcher here. The demo uses the Admin Head so that drafters do not check their own work.' }),
    step('sign', 'Signature', 'signature', ['manager'], 2, [next('Signature recorded'), back('prepare')], { needs: [letter('cleared', 'The current version is cleared'), letter('signed', 'The current version is signed')] }),
    step('release', 'Release to recipient', 'release', ['researcher', 'records'], 1, [next('Delivery confirmed')], { ...own, needs: [letter('delivered', 'Every addressee confirmed receipt of the signed letter')] }),
  ],
});
// ---------- W5 ----------
add('route', 'W5', {
  service: 'W5', name: 'Fact-finding route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 2, reviseTo: 'collect', facts: [], sideTasks: [],
  steps: [
    step('memo', 'Prepare memorandum', 'draft', ['researcher'], 2, [next('Memorandum ready')], { ...own, needs: [letter('drafted', 'The memorandum or report is drafted')] }),
    step('collect', 'Collect and consolidate documents', 'work', ['researcher'], 5, [next('Bundle consolidated')], { ...own, needs: [letter('drafted', 'The memorandum has no unanswered return'), ev('items_checklist', 'Items checklist completed', ['researcher', 'records'], { when: [{ on: 'letter_type', in: ['LT13'] }] }), ev('findings', 'Findings report completed', ['researcher'], { when: [{ on: 'letter_type', in: ['LT12'] }] })], help: 'Report each missing item so that a deficiency task is opened.' }),
    step('endorse_head', 'Endorse to Admin Head', 'review', ['admin_head'], 2, [next('Clear and endorse', { clears: true }), back('collect')], { needs: [letter('cleared', 'The current version is cleared')] }),
    step('forward', 'Forward to PLO or Admin', 'release', ['researcher', 'liaison'], 1, [next('Forwarded')], { ...own, needs: [{ kind: 'dispatched', sinceStep: 'forward', withLetter: true, label: 'A transmittal to the PLO or Admin was created' }] }),
    step('reconcile', 'Reconcile receipt', 'work', ['researcher', 'records'], 2, [next('Receipt reconciled')], { ...own, basis: 'audit', needs: [{ kind: 'received', sinceStep: 'forward', withLetter: true, label: 'The recipient acknowledged the bundle' }] }),
  ],
});
// ---------- W6 ----------
const charged = [{ on: 'decision' as const, in: ['dismissed'], not: true }];
add('route', 'W6', {
  service: 'W6', name: 'Investigations route', closeRoles: ['counsel', 'admin_head', 'manager'], closeDays: 3, reviseTo: 'prepare', facts: [], sideTasks: [],
  steps: [
    step('evaluate', 'Evaluate matter', 'decision', ['counsel', 'researcher'], 2, [next('Proceed with the case', { noteRequired: true }), { key: 'dismiss', label: 'Dismiss at evaluation', to: 'close', kind: 'end', decision: 'dismissed', noteRequired: true }], { needs: [ev('evaluation', 'Written evaluation', ['counsel', 'researcher'])] }),
    step('prepare', 'Prepare notice or report', 'draft', ['researcher', 'counsel'], 2, [next('Submit for approval')], { ...own, needs: [letter('drafted', 'The notice or report is drafted')] }),
    step('approve', 'Endorse for approval', 'review', ['admin_head', 'manager'], 2, [next('Clear and approve', { clears: true }), back('prepare')], { needs: [letter('cleared', 'The current version is cleared')] }),
    step('serve', 'Serve notice', 'release', ['researcher', 'counsel', 'admin_head'], 2, [next('Notice served')], { basis: 'audit', needs: [letter('signed', 'The current notice is signed'), ev('notice_served', 'Proof the notice was served', ['researcher', 'counsel', 'admin_head'], { afterStep: 'approve' })] }),
    step('explanation', 'Written explanation or recorded non-response', 'wait', ['researcher', 'counsel'], 5, [next('Recorded')], { basis: 'audit', needs: [{ kind: 'any', label: 'The explanation, or a recorded non-response', of: [
      { kind: 'evidence', key: 'explanation', label: 'Written explanation received', roles: ['researcher', 'counsel'], afterStep: 'serve' }, { kind: 'evidence', key: 'non_response', label: 'Non-response recorded after the window ended', roles: ['counsel', 'admin_head', 'manager'], afterStep: 'serve', afterDue: true }] }] }),
    step('counsel_eval', 'Counsel evaluation', 'work', ['counsel'], 5, [next('Evaluation complete')], { basis: 'audit', needs: [ev('counsel_evaluation', "Counsel's written evaluation", ['counsel'], { afterStep: 'explanation' })] }),
    step('decide', 'Decision', 'decision', ['manager', 'admin_head'], 5, [{ key: 'penalty', label: 'Decision with sanction', to: 'next', kind: 'advance', decision: 'sanctioned', noteRequired: true }, { key: 'exonerate', label: 'Exonerated', to: 'next', kind: 'advance', decision: 'exonerated', noteRequired: true }], { basis: 'audit', needs: [ev('decision_document', 'Signed decision of the disciplining authority', ['manager', 'admin_head', 'counsel'], { needsFile: true, afterStep: 'counsel_eval' })] }),
    step('serve_decision', 'Service of decision', 'release', ['researcher', 'counsel', 'admin_head'], 3, [next('Decision served')], { basis: 'audit', needs: [ev('decision_served', 'Proof the decision was served', ['researcher', 'counsel', 'admin_head'], { afterDecision: true })] }),
    step('appeal', 'Appeal period', 'wait', ['counsel'], 15, [next('Appeal period settled')], { basis: 'audit', needs: [{ kind: 'any', label: 'The appeal period lapsed, or the appeal was resolved', of: [
      { kind: 'evidence', key: 'appeal_lapsed', label: 'No appeal was filed by the end of the period', roles: ['counsel'], afterStep: 'serve_decision', afterDue: true }, { kind: 'evidence', key: 'appeal_resolved', label: 'Appeal resolved', roles: ['counsel'], afterStep: 'serve_decision' }] }] }),
    step('compliance', 'Compliance follow-up', 'follow_up', ['researcher', 'counsel', 'admin_head'], 10, [next('Compliance settled')], { needs: [ev('compliance', 'Compliance with the decision', ['researcher', 'counsel', 'admin_head'], { afterDecision: true })] }),
  ],
});
// ---------- W7 ----------
add('route', 'W7', {
  service: 'W7', name: 'Ordinances, resolutions and EOs route', closeRoles: ['researcher', 'admin_head', 'manager'], closeDays: 3, reviseTo: 'draft',
  facts: [{ key: 'follow_through', label: 'Should TALA follow the draft until formal action?', initial: 'no', atIntake: true, roles: ['manager', 'admin_head', 'researcher', 'records', 'requester'], options: [{ value: 'yes', label: 'Yes, follow it until formal action' }, { value: 'no', label: 'No, drafting only' }], help: 'Turnover of a draft is never shown as enactment.' }],
  sideTasks: [{ key: 'formal_action', after: 'turnover', title: 'Record the formal action (enactment, adoption or signing)', roles: ['researcher', 'liaison', 'admin_head'], days: 30, evidence: 'formal_action', when: [{ on: 'fact', key: 'follow_through', in: ['yes'] }] }],
  steps: [
    step('assign', 'Assignment', 'work', ['researcher'], 1, [next('Instructions received')], { assign: 'none' }),
    step('draft', 'Drafting', 'draft', ['researcher'], 5, [next('Submit for review')], { ...own, needs: [letter('drafted', 'The draft is written')] }),
    step('review', 'Review', 'review', ['requester', 'admin_head', 'manager'], 3, [next('Draft is satisfactory'), back('draft', 'Return with comments')], { assign: 'none' }),
    step('approve', 'Approval (internal clearance)', 'approval', ['requester', 'admin_head', 'manager'], 2, [next('Clear this version', { clears: true }), back('draft', 'Return with comments')], { assign: 'none', needs: [letter('cleared', 'The current version is cleared')], help: 'This is internal clearance only. It is not enactment, adoption or signing.' }),
    step('turnover', 'Turnover for execution', 'release', ['researcher'], 2, [next('Focal received the draft')], { ...own, needs: [letter('delivered', "The focal's receipt of the cleared draft")] }),
  ],
});

// ---------- letter types ----------
const lt = (code: string, name: string, service: string, closure: Requirement[], extra: Partial<Payload<'letter_type'>> = {}) =>
  add('letter_type', `LT${code}`, { code, name, service, route: service, template: 'plain_letter', active: true, closure, ...extra });
const instrument = (label: string): Requirement[] => [letter('signed', label), { kind: 'fact', key: 'sp_action', in: ['required', 'not_required'], label: 'SP action was decided for this instrument' }, ev('sp_authority', 'SP authority', ['counsel', 'researcher', 'admin_head'], { needsFile: true, when: spApplies }), letter('delivered', 'Release receipt')];
lt('01', 'Memorandum of Agreement (MOA)', 'W1', instrument('Signed instrument'), { assignTo: 'legal_researcher', template: 'plain_instrument' });
lt('02', 'Memorandum of Understanding (MOU)', 'W1', instrument('Signed instrument'), { assignTo: 'legal_researcher', template: 'plain_instrument' });
lt('03', 'Affiliation agreement', 'W1', instrument('Signed agreement'), { assignTo: 'legal_researcher', template: 'plain_instrument' });
lt('04', 'Affidavit', 'W1', instrument('Notarized affidavit'), { assignTo: 'legal_researcher', template: 'plain_instrument' });
const w2: Requirement[] = [ev('checklist', 'Requirements checklist', ['researcher', 'liaison', 'records']), { kind: 'received', to: 'admin_office', sinceStep: 'forward', withLetter: true, label: 'Admin Office acknowledgment' },
  { kind: 'any', label: 'Result sent to the hospital, or an authorized disposition', of: [{ kind: 'evidence', key: 'hospital_result', label: "Hospital's result, sent to the hospital", roles: ['researcher', 'liaison'], afterStep: 'submit' }, { kind: 'evidence', key: 'disposition', label: 'Authorized disposition', roles: ['manager', 'admin_head'], afterStep: 'submit' }] }];
lt('05', 'SCO', 'W2', w2, { coverLetter: 'LT10', assignTo: 'legal_researcher', note: 'The office has not defined this abbreviation.' }); lt('06', 'SDO', 'W2', w2, { coverLetter: 'LT10', assignTo: 'legal_researcher', note: 'The office has not defined this abbreviation.' }); lt('07', 'Cash advance', 'W2', w2, { coverLetter: 'LT10', assignTo: 'legal_researcher' });
lt('08', 'Authority to engage in private practice', 'W3', [ev('request_complete', 'Complete request', ['researcher', 'records']), { kind: 'decision', in: ['approved', 'denied'], label: 'Recorded decision (approved or denied)' }, ev('requester_told', "Requester's receipt of the decision", ['researcher', 'liaison'], { afterDecision: true })], { assignTo: 'legal_researcher', coverLetter: 'LT10', releaseNeedsDecision: ['approved'], note: 'The authority itself. It can be cleared, signed and released only after approval.' });
const w4: Requirement[] = [letter('signed', 'Signed letter'), letter('delivered', 'Delivery receipt from each addressee'), { kind: 'any', label: 'The reply, or an authorized disposition', when: [{ on: 'fact', key: 'reply_required', in: ['yes'] }], of: [
  { kind: 'evidence', key: 'reply_received', label: 'Reply received', roles: ['researcher', 'records', 'liaison', 'admin_head'], afterStep: 'sign' }, { kind: 'evidence', key: 'disposition', label: 'Authorized disposition', roles: ['manager', 'admin_head'], afterStep: 'sign' }] }];
lt('09', 'Response letter', 'W4', w4); lt('10', 'Endorsement letter', 'W4', w4); lt('11', 'Memorandum', 'W4', w4, { template: 'plain_memo' });
const w5 = (own: Requirement): Requirement[] => [own, letter('cleared', "Admin Head's endorsement"), { kind: 'any', label: 'Complete acknowledgment, or an approved exception', of: [{ kind: 'received', sinceStep: 'forward', withLetter: true, label: 'The recipient acknowledged a complete bundle' }, { kind: 'evidence', key: 'approved_exception', label: 'Approved exception', roles: ['manager', 'admin_head'], afterStep: 'forward' }] }];
lt('12', 'Fact-finding report', 'W5', w5(ev('findings', 'Findings report', ['researcher'])), { template: 'plain_memo' });
lt('13', 'Document submission', 'W5', w5(ev('items_checklist', 'Items checklist', ['researcher', 'records'])), { template: 'plain_memo' });
const w6 = (notice: string): Requirement[] => [ev('evaluation', 'Written evaluation', ['counsel', 'researcher']), { kind: 'decision', in: ['dismissed', 'sanctioned', 'exonerated'], label: 'Decision or dismissal' },
  ev('notice_served', notice, ['researcher', 'counsel', 'admin_head'], { when: charged }), { kind: 'any', label: 'The explanation, or a note of none', when: charged, of: [{ kind: 'evidence', key: 'explanation', label: 'Written explanation', roles: ['researcher', 'counsel'] }, { kind: 'evidence', key: 'non_response', label: 'Recorded non-response', roles: ['counsel', 'admin_head', 'manager'], afterDue: true }] },
  ev('decision_served', 'Decision served on the employee', ['researcher', 'counsel', 'admin_head'], { when: charged, afterDecision: true }), { kind: 'step_done', step: 'appeal', label: 'Appeal period settled', when: charged }, { kind: 'step_done', step: 'compliance', label: 'Compliance settled', when: charged },
  ev('final_action', 'Documented final action', ['counsel', 'admin_head', 'manager'], { afterDecision: true })];
lt('14', 'Incident report (IR)', 'W6', w6('Service of the report or notice'), { template: 'plain_memo', mustBeSigned: true }); lt('15', 'Notice to explain (NTE)', 'W6', w6('Served notice'), { template: 'plain_memo', mustBeSigned: true }); lt('16', 'Show cause order', 'W6', w6('Served order'), { template: 'plain_memo', mustBeSigned: true });
const w7 = (outcomes: string[]): Requirement[] => [letter('cleared', 'Reviewer cleared the current version'), letter('delivered', "Focal's turnover receipt"), ev('formal_action', 'Formal action recorded', ['researcher', 'liaison', 'admin_head'], { outcomes, afterStep: 'turnover', when: [{ on: 'fact', key: 'follow_through', in: ['yes'] }] })];
lt('17', 'Ordinance', 'W7', w7(['Enacted by the SP and approved by the Governor', 'Enacted after a veto was overridden', 'Vetoed', 'Returned', 'Not pursued']), { template: 'plain_instrument' });
lt('18', 'Resolution', 'W7', w7(['Adopted by the SP', 'Returned', 'Not pursued']), { template: 'plain_instrument' });
lt('19', 'Executive order', 'W7', w7(['Signed by the Governor', 'Returned', 'Not pursued']), { template: 'plain_instrument' });

// ---------- signing authority (plan section 9, to be confirmed by counsel) ----------
const auth = (codes: string[], p: Partial<Payload<'authority'>>) => codes.forEach(c => add('authority', `LT${c}`, { signer: 'position', recordedBy: ['admin_head'], needsFile: true, ...p }));
auth(['01', '02', '03'], { position: 'governor', note: 'After any required SP authority.' });
auth(['04'], { signer: 'named', namedLabel: 'Affiant', note: 'Signed before a notary.' });
auth(['05', '06', '07'], { position: 'admin_officer' });
auth(['08'], { position: 'governor', note: 'Governor or delegate.' });
auth(['09', '10', '11'], { position: 'manager', recordedBy: ['manager'], needsFile: false });
auth(['12', '13'], { position: 'admin_head', recordedBy: ['admin_head'], needsFile: false });
auth(['14', '15', '16'], { position: 'manager', recordedBy: ['manager', 'admin_head'], note: 'Disciplining authority, to be confirmed.' });
auth(['17', '18'], { position: 'sp_presiding' }); auth(['19'], { position: 'governor' });

// ---------- letter headers and print profile ----------
const header = [{ text: 'SAMPLE PROVINCIAL OFFICE (FICTIONAL)', size: 13, bold: true }, { text: 'Demonstration Legal Services Unit', size: 11, bold: false }, { text: 'Not an official letterhead', size: 9, bold: false }];
add('template', 'plain_letter', { name: 'Plain fictional letter', header, title: '', showRecipient: true, closing: 'Very truly yours,', profile: 'standard' });
add('template', 'plain_memo', { name: 'Plain fictional memorandum', header, title: 'MEMORANDUM', showRecipient: true, closing: '', profile: 'standard' });
add('template', 'plain_instrument', { name: 'Plain fictional instrument', header, title: 'DRAFT INSTRUMENT', showRecipient: false, closing: '', profile: 'standard' });
add('print_profile', 'standard', { name: 'Standard margins', marginTop: 20, marginRight: 25.4, marginBottom: 20, marginLeft: 25.4, fontSize: 12, lineHeight: 1.35, signatureSpace: 18, keepLines: 2, continuationHeader: true, pageNumbers: true });

// ---------- calendar and reminders ----------
const fixed: [string, string][] = [['01-01', "New Year's Day"], ['04-09', 'Araw ng Kagitingan'], ['05-01', 'Labor Day'], ['06-12', 'Independence Day'], ['11-01', "All Saints' Day"], ['11-30', 'Bonifacio Day'], ['12-08', 'Immaculate Conception'], ['12-25', 'Christmas Day'], ['12-30', 'Rizal Day'], ['12-31', 'Last day of the year']];
add('calendar', 'default', { workdays: [1, 2, 3, 4, 5], cutoff: '17:00', holidays: [2025, 2026, 2027, 2028].flatMap(y => fixed.map(([d, name]) => ({ date: `${y}-${d}`, name }))) });
add('policy', 'default', { notifyDueSoon: true, notifyOverdue: true, escalateOverdueAfter: 5, agingBands: [2, 5, 10, 15], signInOffices: ['legal', 'hdmp_admin'] });

export const baseConfig = out;
