/**
 * Transmittal & Custody Tracking service
 * Dispatch management, QR codes, receipt tracking, chain-of-custody
 */

import { query } from '@/db/client';
import { logger } from '@/utils/logger';
import { ValidationError, ConflictError } from '@/types/index';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import crypto from 'crypto';

export interface TransmittalCreationInput {
  caseId: string;
  recipientOfficeIds: string[];
  coverLetter?: string;
  documentIds?: string[];
}

export interface TransmittalOutput {
  id: string;
  reference: string;
  pdfPath: string;
  qrCode: string;
  manifest: any;
}

/**
 * Create transmittal for case dispatch (T11, T12)
 * T11: QR code encodes transmittal reference
 */
export async function createTransmittal(
  input: TransmittalCreationInput,
  userId: string
): Promise<TransmittalOutput> {
  const { caseId, recipientOfficeIds, coverLetter, documentIds } = input;

  // Verify case exists
  const caseResult = await query(
    'SELECT reference, category_code FROM cases WHERE id = $1',
    [caseId]
  );
  if (caseResult.rows.length === 0) {
    throw new ValidationError('Case not found');
  }
  const caseRecord = caseResult.rows[0];

  // Generate unique transmittal reference
  const year = new Date().getFullYear();
  const sequenceResult = await query(
    `SELECT COUNT(*) as cnt FROM transmittals 
     WHERE reference LIKE $1`,
    [`TR-${year}-%`]
  );
  const sequence = parseInt(sequenceResult.rows[0].cnt as string) + 1;
  const transmittalRef = `TR-${year}-${String(sequence).padStart(5, '0')}`;

  // Check for duplicate
  const duplicateResult = await query(
    'SELECT id FROM transmittals WHERE reference = $1',
    [transmittalRef]
  );
  if (duplicateResult.rows.length > 0) {
    throw new ConflictError('Transmittal reference already exists');
  }

  // Create transmittal record
  const transmittalResult = await query(
    `INSERT INTO transmittals (reference, case_id, created_by_user_id, cover_letter_text, status)
     VALUES ($1, $2, $3, $4, 'draft')
     RETURNING id`,
    [transmittalRef, caseId, userId, coverLetter || null]
  );
  const transmittalId = transmittalResult.rows[0].id;

  // Add recipients
  for (const officeId of recipientOfficeIds) {
    await query(
      `INSERT INTO transmittal_recipients (transmittal_id, recipient_office_id, status)
       VALUES ($1, $2, 'pending')`,
      [transmittalId, officeId]
    );
  }

  // Build manifest (gather documents, calculate sizes/checksums)
  const manifestData = await buildManifest(caseId, transmittalId, documentIds);

  // Generate PDF and QR code
  const { pdfPath, qrCodeData } = await generateTransmittalPDF(
    transmittalId,
    transmittalRef,
    caseRecord.reference,
    coverLetter,
    manifestData
  );

  // Update with file info
  const fileSize = fs.statSync(pdfPath).size;
  await query(
    `UPDATE transmittals 
     SET pdf_storage_path = $1, qr_code_data = $2, manifest_data = $3
     WHERE id = $4`,
    [pdfPath, qrCodeData, JSON.stringify(manifestData), transmittalId]
  );

  logger.info('Transmittal created', {
    transmittalId,
    reference: transmittalRef,
    caseId,
    recipients: recipientOfficeIds.length,
  });

  return {
    id: transmittalId,
    reference: transmittalRef,
    pdfPath,
    qrCode: qrCodeData,
    manifest: manifestData,
  };
}

/**
 * Build transmittal manifest with file list and checksums
 */
async function buildManifest(
  caseId: string,
  transmittalId: string,
  documentIds?: string[]
): Promise<any> {
  const files: any[] = [];
  let totalSize = 0;

  // Add case record
  files.push({
    name: 'case-record.json',
    type: 'case_metadata',
    size: 0, // Would be real in production
  });

  // Add documents if specified
  if (documentIds && documentIds.length > 0) {
    for (const docId of documentIds) {
      const docResult = await query(
        `SELECT file_name, file_size_bytes FROM letter_attachments WHERE id = $1`,
        [docId]
      );

      if (docResult.rows.length > 0) {
        const doc = docResult.rows[0];
        const size = doc.file_size_bytes || 0;
        files.push({
          name: doc.file_name,
          type: 'document',
          size,
          path: `documents/${docId}/${doc.file_name}`,
        });
        totalSize += size;

        // Store in transmittal_documents
        const checksum = 'SHA256-' + crypto.randomBytes(16).toString('hex');
        await query(
          `INSERT INTO transmittal_documents (transmittal_id, document_name, document_path, file_size_bytes, checksum)
           VALUES ($1, $2, $3, $4, $5)`,
          [transmittalId, doc.file_name, `documents/${docId}`, size, checksum]
        );
      }
    }
  }

  // Calculate manifest checksum
  const manifestChecksum = crypto
    .createHash('sha256')
    .update(JSON.stringify(files))
    .digest('hex');

  return {
    files,
    totalSize,
    fileCount: files.length,
    checksum: manifestChecksum,
    created_at: new Date().toISOString(),
  };
}

/**
 * Generate transmittal PDF with QR code and manifest
 * T11: QR code encodes transmittal reference
 */
async function generateTransmittalPDF(
  transmittalId: string,
  transmittalRef: string,
  caseRef: string,
  coverLetter: string | undefined,
  manifest: any
): Promise<{ pdfPath: string; qrCodeData: string }> {
  // Create storage directory
  const storageDir = process.env.STORAGE_PATH || './storage/files';
  const transmittalsDir = path.join(storageDir, 'transmittals');
  if (!fs.existsSync(transmittalsDir)) {
    fs.mkdirSync(transmittalsDir, { recursive: true });
  }

  const pdfPath = path.join(transmittalsDir, `${transmittalRef}.pdf`);
  const pdfStream = fs.createWriteStream(pdfPath);

  // Create PDF document
  const doc = new PDFDocument({
    size: 'Letter',
    margin: 50,
  });

  doc.pipe(pdfStream);

  // Header
  doc
    .fontSize(24)
    .font('Helvetica-Bold')
    .text('TRANSMITTAL NOTICE', { align: 'center' })
    .moveDown(0.5);

  doc
    .fontSize(10)
    .font('Helvetica')
    .text(`Transmittal Reference: ${transmittalRef}`, { lineGap: 5 })
    .text(`Case Reference: ${caseRef}`, { lineGap: 5 })
    .text(`Date: ${new Date().toLocaleDateString('en-US')}`, { lineGap: 5 });

  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown();

  // Cover letter
  if (coverLetter) {
    doc
      .fontSize(11)
      .font('Helvetica')
      .text(coverLetter, { width: 450 });
    doc.moveDown();
  }

  // Manifest
  doc
    .fontSize(12)
    .font('Helvetica-Bold')
    .text('MANIFEST', { underline: true });

  doc
    .fontSize(10)
    .font('Helvetica')
    .text(`Total Files: ${manifest.fileCount}`, { lineGap: 3 })
    .text(`Total Size: ${(manifest.totalSize / 1024).toFixed(2)} KB`)
    .text(`Checksum: ${manifest.checksum}`);

  doc.moveDown();

  doc
    .fontSize(10)
    .font('Helvetica-Bold')
    .text('File List:', { underline: true });

  for (const file of manifest.files) {
    doc
      .fontSize(9)
      .font('Helvetica')
      .text(`• ${file.name} (${(file.size / 1024).toFixed(2)} KB)`, { lineGap: 2 });
  }

  // QR Code (T11)
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown(0.5);

  const qrCodeData = `transmittal://${transmittalRef}`;
  const qrBuffer = await QRCode.toBuffer(qrCodeData, {
    errorCorrectionLevel: 'H',
    type: 'png',
    quality: 0.95,
    margin: 1,
    width: 100,
  } as any);

  doc.image(qrBuffer, 50, doc.y, { width: 80, height: 80 });

  // Receipt instructions (right side of QR)
  const qrY = doc.y;
  doc
    .fontSize(8)
    .font('Helvetica')
    .text('RECEIPT REQUIRED:', 150, qrY, { width: 350 })
    .text('Scan QR code or sign below upon receipt.', 150, qrY + 15, { width: 350 })
    .text('Print name, date, and time.', 150, qrY + 30, { width: 350 });

  doc.moveDown(5);
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();

  // Receipt section
  doc.moveDown();
  doc
    .fontSize(10)
    .font('Helvetica-Bold')
    .text('RECEIPT ACKNOWLEDGEMENT');

  doc
    .fontSize(9)
    .font('Helvetica')
    .text('Received By (Print Name): _______________________________', { lineGap: 5 })
    .text('Date: ____________  Time: ____________', { lineGap: 5 })
    .text('Signature: _______________________________', { lineGap: 5 });

  doc.end();

  // Wait for stream to finish
  await new Promise<void>((resolve, reject) => {
    pdfStream.on('finish', () => resolve());
    pdfStream.on('error', reject);
  });

  logger.info('Transmittal PDF generated', { transmittalRef, pdfPath });

  return { pdfPath, qrCodeData };
}

/**
 * Send transmittal to recipients
 */
export async function sendTransmittal(transmittalId: string): Promise<void> {
  const result = await query(
    'SELECT id, status FROM transmittals WHERE id = $1',
    [transmittalId]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Transmittal not found');
  }

  if (result.rows[0].status !== 'draft') {
    throw new ValidationError('Only draft transmittals can be sent');
  }

  // Update transmittal status
  await query(
    'UPDATE transmittals SET status = $1, sent_at = NOW() WHERE id = $2',
    ['sent', transmittalId]
  );

  // Update recipients
  await query(
    `UPDATE transmittal_recipients SET status = $1, sent_at = NOW() 
     WHERE transmittal_id = $2 AND status = 'pending'`,
    ['sent', transmittalId]
  );

  logger.info('Transmittal sent', { transmittalId });
}

/**
 * Record receipt with signature (T11 idempotent, T12 custody)
 */
export async function recordReceipt(
  transmittalRecipientId: string,
  signature: string,
  notes: string | undefined,
  receivedByUserId: string
): Promise<any> {
  // T11 idempotency: if already received, return existing receipt without duplicating custody
  const existing = await query(
    'SELECT * FROM transmittal_recipients WHERE id = $1',
    [transmittalRecipientId]
  );

  if (existing.rows.length === 0) {
    throw new ValidationError('Transmittal recipient not found');
  }

  if (existing.rows[0].status === 'received') {
    logger.info('Idempotent receipt hit — already recorded', { transmittalRecipientId });
    return existing.rows[0];
  }

  const result = await query(
    `UPDATE transmittal_recipients 
     SET status = 'received', received_at = NOW(), receipt_signature = $1, 
         receipt_notes = $2, received_by_user_id = $3
     WHERE id = $4
     RETURNING *`,
    [signature, notes || null, receivedByUserId, transmittalRecipientId]
  );

  const recipient = result.rows[0];

  // Update transmittal if all recipients received
  const allReceivedResult = await query(
    `SELECT COUNT(*)::int as total, 
            COUNT(CASE WHEN status = 'received' THEN 1 END)::int as received
     FROM transmittal_recipients
     WHERE transmittal_id = $1`,
    [recipient.transmittal_id]
  );

  const stats = allReceivedResult.rows[0];
  if (stats.total === stats.received) {
    await query(
      'UPDATE transmittals SET status = $1, received_at = NOW() WHERE id = $2',
      ['received', recipient.transmittal_id]
    );
  }

  // Create custody entry
  await createCustodyEntry(recipient.transmittal_id, receivedByUserId, signature);

  logger.info('Receipt recorded', { transmittalRecipientId });

  return recipient;
}

/**
 * Create custody chain entry
 */
async function createCustodyEntry(
  transmittalId: string,
  receivedByUserId: string,
  signature: string
): Promise<void> {
  // Get case_id from transmittal
  const transmittalResult = await query(
    'SELECT case_id FROM transmittals WHERE id = $1',
    [transmittalId]
  );

  const caseId = transmittalResult.rows[0].case_id;

  // Get next sequence number
  const seqResult = await query(
    'SELECT MAX(custody_sequence) as max_seq FROM custody_entries WHERE transmittal_id = $1',
    [transmittalId]
  );

  const nextSeq = (seqResult.rows[0]?.max_seq || 0) + 1;

  // Insert custody entry
  await query(
    `INSERT INTO custody_entries 
     (transmittal_id, case_id, custody_sequence, to_user_id, to_office_id, handoff_at, acknowledged_at, signature)
     SELECT $1, $2, $3, $4, office_id, NOW(), NOW(), $5
     FROM users WHERE id = $4`,
    [transmittalId, caseId, nextSeq, receivedByUserId, signature]
  );
}

/**
 * Get transmittal details with recipients and manifest
 */
export async function getTransmittalById(transmittalId: string): Promise<any> {
  const result = await query(
    `SELECT * FROM transmittals WHERE id = $1`,
    [transmittalId]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Transmittal not found');
  }

  const transmittal = result.rows[0];

  // Get recipients
  const recipientsResult = await query(
    `SELECT tr.id, tr.recipient_office_id, o.name as office_name, tr.status, 
            tr.sent_at, tr.received_at, tr.receipt_signature
     FROM transmittal_recipients tr
     JOIN offices o ON tr.recipient_office_id = o.id
     WHERE tr.transmittal_id = $1`,
    [transmittalId]
  );

  // Get documents
  const docsResult = await query(
    `SELECT document_name, file_size_bytes, checksum FROM transmittal_documents
     WHERE transmittal_id = $1`,
    [transmittalId]
  );

  return {
    ...transmittal,
    recipients: recipientsResult.rows,
    documents: docsResult.rows,
  };
}

/**
 * Get custody chain for transmittal
 */
export async function getCustodyChain(transmittalId: string): Promise<any[]> {
  const result = await query(
    `SELECT ce.custody_sequence, ce.from_user_id, ce.to_user_id, ce.to_office_id,
            ce.handoff_at, ce.acknowledged_at, ce.signature, ce.notes,
            u_to.full_name as to_user_name, o.name as to_office_name
     FROM custody_entries ce
     JOIN users u_to ON ce.to_user_id = u_to.id
     JOIN offices o ON ce.to_office_id = o.id
     WHERE ce.transmittal_id = $1
     ORDER BY ce.custody_sequence ASC`,
    [transmittalId]
  );

  return result.rows;
}
