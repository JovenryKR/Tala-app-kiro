-- M1: W6 (Investigations) workflow for restricted case testing
-- Minimal workflow for M1; full workflow added in M5

INSERT INTO workflows (code, category_code, name, version, effective_at)
VALUES ('W6Investigations', 'W6', 'Investigations Workflow', 1, NOW());

INSERT INTO steps (workflow_id, step_id, position, role_code, target_days_open, description)
SELECT 
  id,
  'evaluate',
  1,
  'legal_counsel',
  3,
  'Evaluate investigation matter'
FROM workflows WHERE code = 'W6Investigations';
