import { query } from '@/db/client.js';
import { ReferenceGenerationInput, ReferenceGenerationOutput, ConflictError } from '@/types/index.js';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/utils/logger.js';

/**
 * Generate a unique case reference in format: LS-YYYY-NNNN
 * Or transmittal reference in format: TR-YYYY-NNNNN
 *
 * Uses idempotency key to ensure retry safety (T01)
 */
export async function generateReference(
  input: ReferenceGenerationInput,
  idempotencyKey: string
): Promise<ReferenceGenerationOutput> {
  const { officeId, series, year } = input;

  // Check if this idempotency key was already processed
  const existingResult = await query(
    `SELECT reference, number FROM case_references
     WHERE office_id = $1 AND idempotency_key = $2`,
    [officeId, idempotencyKey]
  );

  if (existingResult.rows.length > 0) {
    logger.info('Idempotency key hit, returning existing reference', {
      idempotencyKey,
      reference: existingResult.rows[0].reference,
    });
    return {
      reference: existingResult.rows[0].reference,
      number: existingResult.rows[0].number,
    };
  }

  // Allocate new reference atomically
  const client = await query('SELECT pg_advisory_xact_lock($1::bigint)', [
    hashOfficeAndSeries(officeId, series, year),
  ]);

  const countResult = await query(
    `SELECT COUNT(*) as cnt FROM case_references
     WHERE office_id = $1 AND series = $2 AND year = $3`,
    [officeId, series, year]
  );

  const count = parseInt(countResult.rows[0].cnt as string) + 1;
  const number = count;

  // Format reference with leading zeros
  const paddedNumber = series === 'LS' ? String(number).padStart(4, '0') : String(number).padStart(5, '0');
  const reference = `${series}-${year}-${paddedNumber}`;

  // Store allocation with idempotency key
  await query(
    `INSERT INTO case_references (office_id, series, year, number, reference, idempotency_key)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (office_id, idempotency_key) DO NOTHING`,
    [officeId, series, year, number, reference, idempotencyKey]
  );

  logger.info('Generated reference', { reference, officeId, series, year, number });

  return { reference, number };
}

/**
 * Hash office, series, and year into a unique advisory lock ID
 * Prevents simultaneous reference generation for the same office/series/year
 */
function hashOfficeAndSeries(officeId: string, series: string, year: number): bigint {
  // Simple hash: concatenate and use first 8 bytes as bigint
  const str = `${officeId}:${series}:${year}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return BigInt(Math.abs(hash) % 9223372036854775807); // Max safe PostgreSQL bigint
}
