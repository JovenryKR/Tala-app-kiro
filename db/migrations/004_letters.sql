-- M3: Letter/Document Generation
-- Tracks composed letters, recipients, delivery receipts, and custody chain

CREATE TABLE letter_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  category_code VARCHAR(16) NOT NULL,
  body_template TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference VARCHAR(32) UNIQUE NOT NULL,
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  letter_template_id UUID NOT NULL REFERENCES letter_templates(id),
  composed_by_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'draft', -- draft, finalized, sent, archived
  custom_message TEXT,
  page_count INT DEFAULT 1,
  file_size_bytes INT DEFAULT 0,
  pdf_storage_path VARCHAR(512),
  qr_code_data TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  finalized_at TIMESTAMP,
  sent_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE letter_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  letter_id UUID NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
  recipient_office_id UUID NOT NULL REFERENCES offices(id),
  recipient_role VARCHAR(64),
  status VARCHAR(32) DEFAULT 'pending', -- pending, sent, received, archived
  sent_at TIMESTAMP,
  received_at TIMESTAMP,
  receipt_signature VARCHAR(255),
  received_by_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE letter_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  letter_id UUID NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_size_bytes INT NOT NULL,
  storage_path VARCHAR(512) NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indices for fast queries
CREATE INDEX idx_letters_case_id ON letters(case_id);
CREATE INDEX idx_letters_status ON letters(status);
CREATE INDEX idx_letters_reference ON letters(reference);
CREATE INDEX idx_letter_recipients_letter_id ON letter_recipients(letter_id);
CREATE INDEX idx_letter_recipients_office_id ON letter_recipients(recipient_office_id);
CREATE INDEX idx_letter_recipients_status ON letter_recipients(status);
CREATE INDEX idx_letter_attachments_letter_id ON letter_attachments(letter_id);

-- Constraints
ALTER TABLE letters ADD CONSTRAINT check_letter_status 
  CHECK (status IN ('draft', 'finalized', 'sent', 'archived'));
ALTER TABLE letter_recipients ADD CONSTRAINT check_recipient_status 
  CHECK (status IN ('pending', 'sent', 'received', 'archived'));
