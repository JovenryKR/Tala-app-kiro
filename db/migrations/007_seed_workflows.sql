-- Seed workflow definitions for each category

-- W1: Agreements & Legal Instruments
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W1', 'Agreements Workflow', 'W1', 'Standard workflow for legal agreements and instruments');

-- W2: Hospital Administrative
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W2', 'Hospital Admin Workflow', 'W2', 'Standard workflow for hospital administrative requests');

-- W3: Private Practice
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W3', 'Private Practice Workflow', 'W3', 'Standard workflow for private practice authorizations');

-- W4: Communications
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W4', 'Communications Workflow', 'W4', 'Standard workflow for communications and correspondence');

-- W5: Fact-Finding
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W5', 'Fact-Finding Workflow', 'W5', 'Standard workflow for fact-finding and document submission');

-- W6: Investigations
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W6', 'Investigations Workflow', 'W6', 'Restricted workflow for legal affairs and investigations');

-- W7: Ordinances
INSERT INTO workflow_definitions (code, name, category_code, description)
VALUES ('WF_W7', 'Ordinances Workflow', 'W7', 'Standard workflow for ordinances, resolutions, and EOs');

-- Seed workflow steps for W1 (use as template for others)
-- Step 1: Submission
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_SUBMIT', 'Submission', 1, 'requester,manager', 1, FALSE 
FROM workflow_definitions WHERE code = 'WF_W1';

-- Step 2: Review
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_REVIEW', 'Review', 2, 'legal_researcher,manager', 3, FALSE 
FROM workflow_definitions WHERE code = 'WF_W1';

-- Step 3: Approval
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_APPROVE', 'Approval', 3, 'approver,manager', 2, TRUE 
FROM workflow_definitions WHERE code = 'WF_W1';

-- Step 4: Dispatch
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_DISPATCH', 'Dispatch', 4, 'dispatcher,manager', 1, FALSE 
FROM workflow_definitions WHERE code = 'WF_W1';

-- Step 5: Closure (terminal)
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval, is_terminal)
SELECT id, 'STEP_CLOSE', 'Closure', 5, 'manager', 0, FALSE, TRUE 
FROM workflow_definitions WHERE code = 'WF_W1';

-- Repeat steps for other categories
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_SUBMIT', 'Submission', 1, 'requester,manager', 1, FALSE FROM workflow_definitions WHERE code IN ('WF_W2', 'WF_W3', 'WF_W4', 'WF_W5', 'WF_W7')
UNION ALL
SELECT id, 'STEP_REVIEW', 'Review', 2, 'legal_researcher,manager', 3, FALSE FROM workflow_definitions WHERE code IN ('WF_W2', 'WF_W3', 'WF_W4', 'WF_W5', 'WF_W7')
UNION ALL
SELECT id, 'STEP_APPROVE', 'Approval', 3, 'approver,manager', 2, TRUE FROM workflow_definitions WHERE code IN ('WF_W2', 'WF_W3', 'WF_W4', 'WF_W5', 'WF_W7')
UNION ALL
SELECT id, 'STEP_DISPATCH', 'Dispatch', 4, 'dispatcher,manager', 1, FALSE FROM workflow_definitions WHERE code IN ('WF_W2', 'WF_W3', 'WF_W4', 'WF_W5', 'WF_W7')
UNION ALL
SELECT id, 'STEP_CLOSE', 'Closure', 5, 'manager', 0, FALSE FROM workflow_definitions WHERE code IN ('WF_W2', 'WF_W3', 'WF_W4', 'WF_W5', 'WF_W7');

-- W6 has longer review/investigation period
INSERT INTO workflow_steps (workflow_definition_id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval)
SELECT id, 'STEP_SUBMIT', 'Submission', 1, 'investigator,manager', 1, FALSE FROM workflow_definitions WHERE code = 'WF_W6'
UNION ALL
SELECT id, 'STEP_REVIEW', 'Investigation', 2, 'investigator,manager', 5, FALSE FROM workflow_definitions WHERE code = 'WF_W6'
UNION ALL
SELECT id, 'STEP_APPROVE', 'Approval', 3, 'approver,manager', 2, TRUE FROM workflow_definitions WHERE code = 'WF_W6'
UNION ALL
SELECT id, 'STEP_DISPATCH', 'Dispatch', 4, 'dispatcher,manager', 1, FALSE FROM workflow_definitions WHERE code = 'WF_W6'
UNION ALL
SELECT id, 'STEP_CLOSE', 'Closure', 5, 'manager', 0, FALSE FROM workflow_definitions WHERE code = 'WF_W6';

