/**
 * Letter/Document generation service
 * Handles PDF rendering, QR codes, templates, and tracking
 */

import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { query } from '@/db/client';
import { logger } from '@/utils/logger';
import { ValidationError, ConflictError } from '@/types/index';

export interface LetterCompositionInput {
  caseId: string;
  templateCode: string;
  customMessage?: string;
  recipientOfficeIds: string[];
}

export interface LetterGenerationOutput {
  id: string;
  reference: string;
  pdfPath: string;
  qrCode: string;
}

/**
 * Compose a new letter for a case
 * T05: Unique letter reference per case per template
 */
export async function composeLetter(
  input: LetterCompositionInput,
  userId: string
): Promise<LetterGenerationOutput> {
  const { caseId, templateCode, customMessage, recipientOfficeIds } = input;

  // Get case details
  const caseResult = await query(
    'SELECT reference, category_code, status, current_step_id FROM cases WHERE id = $1',
    [caseId]
  );
  if (caseResult.rows.length === 0) {
    throw new ValidationError('Case not found');
  }
  const caseRecord = caseResult.rows[0];

  // Get template
  const templateResult = await query(
    'SELECT id, body_template, category_code FROM letter_templates WHERE code = $1',
    [templateCode]
  );
  if (templateResult.rows.length === 0) {
    throw new ValidationError('Letter template not found');
  }
  const template = templateResult.rows[0];

  // Verify template matches case category or is generic (TRACKER)
  if (template.category_code !== caseRecord.category_code && template.category_code !== 'TRACKER') {
    throw new ValidationError('Template does not match case category');
  }

  // Check for existing letter with same template for this case (T05)
  const existingResult = await query(
    `SELECT id FROM letters 
     WHERE case_id = $1 AND letter_template_id = $2 AND status != 'archived'`,
    [caseId, template.id]
  );
  if (existingResult.rows.length > 0) {
    throw new ConflictError('Letter already exists for this case and template');
  }

  // Generate unique reference
  const year = new Date().getFullYear();
  const letterRef = `LTR-${year}-${uuidv4().substring(0, 8).toUpperCase()}`;

  // Create letter record
  const letterResult = await query(
    `INSERT INTO letters (reference, case_id, letter_template_id, composed_by_user_id, custom_message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [letterRef, caseId, template.id, userId, customMessage || null]
  );
  const letterId = letterResult.rows[0].id;

  // Add recipients
  for (const officeId of recipientOfficeIds) {
    await query(
      `INSERT INTO letter_recipients (letter_id, recipient_office_id, status)
       VALUES ($1, $2, 'pending')`,
      [letterId, officeId]
    );
  }

  // Generate PDF and QR code
  const { pdfPath, qrCodeData } = await generatePDFAndQR(
    letterId,
    letterRef,
    caseRecord.reference,
    template.body_template,
    customMessage
  );

  // Update letter with file info
  const fileSize = fs.statSync(pdfPath).size;
  await query(
    `UPDATE letters 
     SET pdf_storage_path = $1, qr_code_data = $2, file_size_bytes = $3, status = 'finalized'
     WHERE id = $4`,
    [pdfPath, qrCodeData, fileSize, letterId]
  );

  logger.info('Letter composed', {
    letterId,
    reference: letterRef,
    caseId,
    template: templateCode,
  });

  return {
    id: letterId,
    reference: letterRef,
    pdfPath,
    qrCode: qrCodeData,
  };
}

/**
 * Generate PDF with letterhead, metadata, and embedded QR code
 * T06: PDF renders with case metadata
 * T11: QR code encodes letter path
 */
async function generatePDFAndQR(
  letterId: string,
  letterRef: string,
  caseRef: string,
  bodyTemplate: string,
  customMessage?: string
): Promise<{ pdfPath: string; qrCodeData: string }> {
  // Create storage directory if needed
  const storageDir = process.env.STORAGE_PATH || './storage/files';
  const lettersDir = path.join(storageDir, 'letters');
  if (!fs.existsSync(lettersDir)) {
    fs.mkdirSync(lettersDir, { recursive: true });
  }

  const pdfPath = path.join(lettersDir, `${letterRef}.pdf`);
  const pdfStream = fs.createWriteStream(pdfPath);

  // Create PDF document
  const doc = new PDFDocument({
    size: 'Letter',
    margin: 50,
  });

  doc.pipe(pdfStream);

  // Header: TUGON wordmark and date
  doc
    .fontSize(24)
    .font('Helvetica-Bold')
    .text('TUGON', { align: 'center' })
    .fontSize(10)
    .font('Helvetica')
    .text('Legal Services Monitoring Dashboard', { align: 'center' })
    .moveDown(0.5)
    .fontSize(9)
    .text(`Generated: ${new Date().toLocaleDateString('en-US')}`, { align: 'right' });

  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown();

  // Letter reference and case reference
  doc
    .fontSize(10)
    .font('Helvetica-Bold')
    .text(`Letter Reference: ${letterRef}`, { lineGap: 5 })
    .text(`Case Reference: ${caseRef}`, { lineGap: 5 });

  doc.moveDown();

  // Body text (render template)
  const bodyText = bodyTemplate
    .replace('{{case_reference}}', caseRef)
    .replace('{{letter_reference}}', letterRef)
    .replace('{{date}}', new Date().toLocaleDateString('en-US'));

  doc
    .fontSize(11)
    .font('Helvetica')
    .text(bodyText, { align: 'left', width: 450 });

  // Custom message if provided
  if (customMessage) {
    doc.moveDown();
    doc.text('---', { align: 'center' });
    doc.moveDown();
    doc.text(customMessage, { align: 'left', width: 450 });
  }

  // Footer: QR code and custody note
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();

  // Generate QR code with letter path
  const qrCodeData = `letter://${letterRef}`;
  const qrBuffer = await QRCode.toBuffer(qrCodeData, {
    errorCorrectionLevel: 'H',
    type: 'png',
    quality: 0.95,
    margin: 1,
    width: 100,
  } as any);

  // Embed QR code in PDF (bottom left)
  doc.moveDown(0.5);
  doc.image(qrBuffer, 50, doc.y, { width: 80, height: 80 });

  // Custody chain text (right side of QR)
  const qrY = doc.y;
  doc
    .fontSize(8)
    .font('Helvetica')
    .text('CUSTODY CHAIN:', 150, qrY, { width: 350 })
    .text('Receipt signature required on delivery.', 150, qrY + 15, { width: 350 })
    .text('Do not reproduce without authorization.', 150, qrY + 30, { width: 350 });

  doc.end();

  // Wait for stream to finish
  await new Promise<void>((resolve, reject) => {
    pdfStream.on('finish', () => resolve());
    pdfStream.on('error', reject);
  });

  logger.info('PDF generated', { letterRef, pdfPath });

  return {
    pdfPath,
    qrCodeData,
  };
}

/**
 * Send letter to recipients (mark as sent, update status)
 */
export async function sendLetter(letterId: string): Promise<void> {
  // Check letter exists and is finalized
  const letterResult = await query(
    'SELECT id, status FROM letters WHERE id = $1',
    [letterId]
  );
  if (letterResult.rows.length === 0) {
    throw new ValidationError('Letter not found');
  }
  if (letterResult.rows[0].status !== 'finalized') {
    throw new ValidationError('Letter must be finalized before sending');
  }

  // Update letter status
  await query(
    'UPDATE letters SET status = $1, sent_at = NOW() WHERE id = $2',
    ['sent', letterId]
  );

  // Mark all recipients as sent
  await query(
    'UPDATE letter_recipients SET status = $1, sent_at = NOW() WHERE letter_id = $2',
    ['sent', letterId]
  );

  logger.info('Letter sent', { letterId });
}

/**
 * Record delivery receipt (T12)
 */
export async function recordReceipt(
  letterRecipientId: string,
  signature: string,
  receivedByUserId: string
): Promise<void> {
  const result = await query(
    `UPDATE letter_recipients 
     SET status = 'received', received_at = NOW(), receipt_signature = $1, received_by_user_id = $2
     WHERE id = $3`,
    [signature, receivedByUserId, letterRecipientId]
  );

  if (result.rowCount === 0) {
    throw new ValidationError('Letter recipient not found');
  }

  logger.info('Receipt recorded', { letterRecipientId });
}

/**
 * Get letter details with recipients and attachments
 */
export async function getLetterById(letterId: string): Promise<any> {
  const letterResult = await query(
    `SELECT l.*, t.name as template_name, t.category_code
     FROM letters l
     JOIN letter_templates t ON l.letter_template_id = t.id
     WHERE l.id = $1`,
    [letterId]
  );

  if (letterResult.rows.length === 0) {
    throw new ValidationError('Letter not found');
  }

  const letter = letterResult.rows[0];

  // Get recipients
  const recipientsResult = await query(
    `SELECT lr.id, lr.recipient_office_id, lr.status, lr.sent_at, lr.received_at
     FROM letter_recipients lr
     WHERE lr.letter_id = $1`,
    [letterId]
  );

  // Get attachments
  const attachmentsResult = await query(
    `SELECT id, file_name, file_size_bytes, storage_path, created_at
     FROM letter_attachments
     WHERE letter_id = $1`,
    [letterId]
  );

  return {
    ...letter,
    recipients: recipientsResult.rows,
    attachments: attachmentsResult.rows,
  };
}
