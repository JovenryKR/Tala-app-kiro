-- M5: Transmittal & Custody Tracking
-- Dispatch, QR code tracking, receipt signatures, chain-of-custody

CREATE TABLE transmittals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference VARCHAR(32) UNIQUE NOT NULL, -- TR-YYYY-NNNNN
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'draft', -- draft, sent, received, archived
  manifest_data JSONB, -- {"files": [...], "totalSize": 0, "checksum": "..."}
  pdf_storage_path VARCHAR(512), -- Transmittal document path
  qr_code_data TEXT, -- transmittal://TR-YYYY-NNNNN
  cover_letter_text TEXT, -- Optional cover message
  created_at TIMESTAMP DEFAULT NOW(),
  sent_at TIMESTAMP,
  received_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transmittal_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transmittal_id UUID NOT NULL REFERENCES transmittals(id) ON DELETE CASCADE,
  recipient_office_id UUID NOT NULL REFERENCES offices(id),
  recipient_role VARCHAR(64), -- e.g., 'dispatcher', 'records_manager'
  status VARCHAR(32) DEFAULT 'pending', -- pending, sent, received, archived
  sent_at TIMESTAMP,
  received_at TIMESTAMP,
  received_by_user_id UUID REFERENCES users(id),
  receipt_signature VARCHAR(255), -- Handwritten name/date/time
  receipt_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE custody_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transmittal_id UUID NOT NULL REFERENCES transmittals(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES cases(id),
  custody_sequence INT NOT NULL, -- 1, 2, 3... order of chain
  from_office_id UUID REFERENCES offices(id),
  from_user_id UUID REFERENCES users(id),
  to_office_id UUID NOT NULL REFERENCES offices(id),
  to_user_id UUID REFERENCES users(id),
  handoff_at TIMESTAMP NOT NULL,
  acknowledged_at TIMESTAMP,
  signature VARCHAR(255), -- Receiver signature
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(transmittal_id, custody_sequence)
);

CREATE TABLE transmittal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transmittal_id UUID NOT NULL REFERENCES transmittals(id) ON DELETE CASCADE,
  document_name VARCHAR(255) NOT NULL,
  document_path VARCHAR(512) NOT NULL,
  file_size_bytes INT NOT NULL,
  checksum VARCHAR(64), -- SHA256 for integrity
  added_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transmittal_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_reference VARCHAR(32) UNIQUE NOT NULL, -- BTH-YYYY-NNNNN
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'draft', -- draft, sent, received, archived
  case_count INT DEFAULT 0,
  total_size_bytes INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  sent_at TIMESTAMP,
  received_at TIMESTAMP
);

CREATE TABLE batch_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES transmittal_batches(id) ON DELETE CASCADE,
  transmittal_id UUID NOT NULL REFERENCES transmittals(id) ON DELETE CASCADE,
  sequence_order INT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(batch_id, transmittal_id)
);

-- Indices
CREATE INDEX idx_transmittals_case_id ON transmittals(case_id);
CREATE INDEX idx_transmittals_status ON transmittals(status);
CREATE INDEX idx_transmittals_reference ON transmittals(reference);
CREATE INDEX idx_transmittal_recipients_transmittal_id ON transmittal_recipients(transmittal_id);
CREATE INDEX idx_transmittal_recipients_office_id ON transmittal_recipients(recipient_office_id);
CREATE INDEX idx_transmittal_recipients_status ON transmittal_recipients(status);
CREATE INDEX idx_custody_entries_transmittal_id ON custody_entries(transmittal_id);
CREATE INDEX idx_custody_entries_case_id ON custody_entries(case_id);
CREATE INDEX idx_custody_entries_sequence ON custody_entries(transmittal_id, custody_sequence);
CREATE INDEX idx_transmittal_documents_transmittal_id ON transmittal_documents(transmittal_id);
CREATE INDEX idx_transmittal_batches_status ON transmittal_batches(status);
CREATE INDEX idx_batch_members_batch_id ON batch_members(batch_id);

-- Constraints
ALTER TABLE transmittals ADD CONSTRAINT check_transmittal_status 
  CHECK (status IN ('draft', 'sent', 'received', 'archived'));
ALTER TABLE transmittal_recipients ADD CONSTRAINT check_recipient_status 
  CHECK (status IN ('pending', 'sent', 'received', 'archived'));
ALTER TABLE transmittal_batches ADD CONSTRAINT check_batch_status 
  CHECK (status IN ('draft', 'sent', 'received', 'archived'));
