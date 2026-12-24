-- Seed standard letter templates for each category

INSERT INTO letter_templates (code, name, category_code, body_template) VALUES
('MEMO_W1', 'Agreement Memo', 'W1', 'RE: Agreements and Legal Instruments
Case Reference: {{case_reference}}
Date: {{date}}

The referenced legal agreement has been received and filed in accordance with HDMP legal services protocols.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Please acknowledge receipt of this communication.'),

('MEMO_W2', 'Hospital Administrative Request', 'W2', 'RE: Hospital Administrative Request
Case Reference: {{case_reference}}
Date: {{date}}

This confirms receipt of the hospital administrative request noted above.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Your cooperation is appreciated.'),

('MEMO_W3', 'Private Practice Authorization', 'W3', 'RE: Authority to Engage in Private Practice
Case Reference: {{case_reference}}
Date: {{date}}

This letter serves to inform of the status of the private practice authorization request.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Please refer to the case reference for follow-up inquiries.'),

('MEMO_W4', 'Correspondence', 'W4', 'RE: Communications and Correspondence
Case Reference: {{case_reference}}
Date: {{date}}

The referenced correspondence has been processed and logged in our system.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Thank you for your communication.'),

('MEMO_W5', 'Document Submission', 'W5', 'RE: Fact-Finding and Document Submission
Case Reference: {{case_reference}}
Date: {{date}}

The submitted documents have been received and logged for further processing.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

A detailed review will follow.'),

('MEMO_W6', 'Investigation Notice', 'W6', 'RE: Legal Affairs and Investigations [RESTRICTED]
Case Reference: {{case_reference}}
Date: {{date}}

This communication is restricted to authorized personnel only.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Access to case materials is limited to designated investigators.'),

('MEMO_W7', 'EO Publication', 'W7', 'RE: Ordinances, Resolutions and Executive Orders
Case Reference: {{case_reference}}
Date: {{date}}

The referenced executive order has been prepared for publication and official release.

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Publication scheduled for the official gazette.'),

('MEMO_TRACKER', 'Task Tracker Memo', 'TRACKER', 'RE: Task Status Update
Case Reference: {{case_reference}}
Date: {{date}}

The referenced case has the following task completion status: {{task_completion_percent}}%

Status: {{case_status}}
Current Step: {{current_step}}
Due Date: {{due_date}}

Pending tasks will be escalated if due date approaches.');
