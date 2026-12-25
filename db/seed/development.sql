-- TUGON Development Seed Data
-- Fictional staff, cases, tasks, and dispatch for testing

INSERT INTO offices (code, name, region) VALUES
  ('HDMP_LEGAL', 'HDMP Legal Services', 'Palawan'),
  ('HDMP_ADMIN', 'HDMP Administration', 'Palawan'),
  ('CITY_ADMIN', 'City Administrator', 'Puerto Princesa');

-- Create fictional users (all in HDMP_LEGAL office; demo password: tugon-demo-2026)
INSERT INTO users (username, email, password_hash, full_name, office_id) VALUES
  ('jane_manager', 'jane@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'Jane Manager', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ('john_researcher', 'john@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'John Researcher', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ('mary_counsel', 'mary@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'Mary Legal Counsel', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ('bob_liaison', 'bob@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'Bob Liaison', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ('alice_records', 'alice@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'Alice Records', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ('admin_head', 'admin@hdmp.local', '$2a$10$2yZrt2AT8RKpkaY1rZQKv.9Pkiot3b/A1zwY1E0fx2J4EZ7T25Bf.', 'Admin Head', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'));

-- Grant roles
INSERT INTO role_grants (user_id, role_id, office_id) VALUES
  ((SELECT id FROM users WHERE username = 'jane_manager'), (SELECT id FROM roles WHERE code = 'manager'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ((SELECT id FROM users WHERE username = 'john_researcher'), (SELECT id FROM roles WHERE code = 'legal_researcher'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ((SELECT id FROM users WHERE username = 'mary_counsel'), (SELECT id FROM roles WHERE code = 'legal_counsel'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ((SELECT id FROM users WHERE username = 'bob_liaison'), (SELECT id FROM roles WHERE code = 'liaison'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ((SELECT id FROM users WHERE username = 'alice_records'), (SELECT id FROM roles WHERE code = 'records'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL')),
  ((SELECT id FROM users WHERE username = 'admin_head'), (SELECT id FROM roles WHERE code = 'admin_head'), (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'));

-- Create workflows for W4 Correspondence
INSERT INTO workflows (code, category_code, name, version, effective_at) VALUES
  ('W4Correspondence', 'W4', 'Correspondence Workflow', 1, NOW());

INSERT INTO steps (workflow_id, step_id, position, role_code, target_days_open, description) VALUES
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'evaluate', 1, 'legal_researcher', 2, 'Evaluate incoming request'),
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'draft', 2, 'legal_researcher', 3, 'Draft response'),
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'initial', 3, 'admin_head', 1, 'Initial by Admin Head'),
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'review', 4, 'legal_counsel', 2, 'Legal review'),
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'sign', 5, 'manager', 1, 'Manager signature'),
  ((SELECT id FROM workflows WHERE code = 'W4Correspondence'), 'release', 6, 'liaison', 1, 'Release to recipient');

-- Create sample cases for W4
INSERT INTO cases (reference, office_id, letter_type_code, category_code, owner_user_id, status, workflow_version_id, created_at, submitted_at, registered_at, metadata) VALUES
  ('LS-2026-0001', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'), '09', 'W4', (SELECT id FROM users WHERE username = 'john_researcher'), 'open', (SELECT id FROM workflows WHERE code = 'W4Correspondence'), NOW(), NOW(), NOW(), '{"subject": "Response to City Administrator inquiry"}'),
  ('LS-2026-0002', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'), '10', 'W4', (SELECT id FROM users WHERE username = 'john_researcher'), 'open', (SELECT id FROM workflows WHERE code = 'W4Correspondence'), NOW(), NOW(), NOW(), '{"subject": "Endorsement for hospital request"}'),
  ('LS-2026-0003', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'), '11', 'W4', (SELECT id FROM users WHERE username = 'john_researcher'), 'closed', (SELECT id FROM workflows WHERE code = 'W4Correspondence'), NOW(), NOW(), NOW(), '{"subject": "Memorandum to all departments"}');

-- Create sample tasks
INSERT INTO tasks (case_id, task_id, step_id, status, assigned_to_user_id, assigned_by_user_id, due_at, created_at) VALUES
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0001'), 'LS-2026-0001-evaluate', 'evaluate', 'open', (SELECT id FROM users WHERE username = 'john_researcher'), (SELECT id FROM users WHERE username = 'jane_manager'), NOW() + INTERVAL '2 days', NOW()),
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0001'), 'LS-2026-0001-draft', 'draft', 'open', (SELECT id FROM users WHERE username = 'john_researcher'), (SELECT id FROM users WHERE username = 'jane_manager'), NOW() + INTERVAL '5 days', NOW()),
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0002'), 'LS-2026-0002-evaluate', 'evaluate', 'completed', (SELECT id FROM users WHERE username = 'john_researcher'), (SELECT id FROM users WHERE username = 'jane_manager'), NOW() - INTERVAL '10 days', NOW()),
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0003'), 'LS-2026-0003-draft', 'draft', 'completed', (SELECT id FROM users WHERE username = 'john_researcher'), (SELECT id FROM users WHERE username = 'jane_manager'), NOW() - INTERVAL '20 days', NOW());

-- Create sample documents
INSERT INTO documents (case_id, letter_type_code, document_id, status, metadata) VALUES
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0001'), '09', 'LSR-2026-00001', 'draft', '{"recipient": "City Administrator"}'),
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0002'), '10', 'LSR-2026-00002', 'draft', '{"recipient": "Hospital Director"}'),
  ((SELECT id FROM cases WHERE reference = 'LS-2026-0003'), '11', 'LSR-2026-00003', 'released', '{"recipients": ["All Departments"]}');

-- Create sample document versions
INSERT INTO document_versions (document_id, version_number, body, signatory_role_code, saved_by_user_id) VALUES
  ((SELECT id FROM documents WHERE document_id = 'LSR-2026-00001'), 1, 'This is a draft response letter.', 'manager', (SELECT id FROM users WHERE username = 'john_researcher')),
  ((SELECT id FROM documents WHERE document_id = 'LSR-2026-00002'), 1, 'This is a draft endorsement letter.', 'manager', (SELECT id FROM users WHERE username = 'john_researcher')),
  ((SELECT id FROM documents WHERE document_id = 'LSR-2026-00003'), 1, 'This is a released memorandum.', 'manager', (SELECT id FROM users WHERE username = 'john_researcher'));

-- Create sample dispatch
INSERT INTO dispatches (transmittal_id, office_id, case_id, document_version_ids, destination_office_code, carrier_user_id, carrier_name_at_dispatch, dispatched_by_user_id, status) VALUES
  ('TR-2026-00001', (SELECT id FROM offices WHERE code = 'HDMP_LEGAL'), (SELECT id FROM cases WHERE reference = 'LS-2026-0003'), ARRAY[(SELECT id FROM document_versions WHERE document_id = (SELECT id FROM documents WHERE document_id = 'LSR-2026-00003') AND version_number = 1)], 'CITY_ADMIN', (SELECT id FROM users WHERE username = 'bob_liaison'), 'Bob Liaison', (SELECT id FROM users WHERE username = 'jane_manager'), 'received');

-- Create sample receipt
INSERT INTO receipts (dispatch_id, received_by_user_id, received_office_code, pages_counted, pages_expected, received_all) VALUES
  ((SELECT id FROM dispatches WHERE transmittal_id = 'TR-2026-00001'), (SELECT id FROM users WHERE username = 'bob_liaison'), 'CITY_ADMIN', 1, 1, TRUE);

-- Create sample calendar for 2026
INSERT INTO calendars (office_id, year, holidays) VALUES
  ((SELECT id FROM offices WHERE code = 'HDMP_LEGAL'), 2026, '{"2026-01-01": "New Year", "2026-02-25": "EDSA Revolution", "2026-04-09": "Araw ng Kagitingan", "2026-04-10": "Good Friday", "2026-06-12": "Independence Day", "2026-08-21": "Ninoy Aquino Day", "2026-11-01": "All Saints Day", "2026-11-30": "Bonifacio Day", "2026-12-08": "Feast of Immaculate Conception", "2026-12-25": "Christmas Day", "2026-12-30": "Rizal Day", "2026-12-31": "New Years Eve"}');
