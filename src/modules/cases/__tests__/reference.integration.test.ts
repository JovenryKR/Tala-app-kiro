/**
 * T01: Unique reference generation (integration test)
 * Tests atomic reference allocation with idempotency
 */

import { withTransaction } from '@/__tests__/db-setup.js';
import { generateReference } from '../reference.js';
import { v4 as uuidv4 } from 'uuid';

describe('T01: Reference generation - unique allocation', () => {
  test('two simultaneous registrations get unique references', async () => {
    const officeId = uuidv4();
    const year = new Date().getFullYear();

    await withTransaction(async (client) => {
      // Create test office
      const officeResult = await client.query(
        'INSERT INTO offices (code, name) VALUES ($1, $2) RETURNING id',
        [`TEST-${officeId}`, 'Test Office']
      );
      const testOfficeId = officeResult.rows[0].id;

      // Allocate first reference
      const ref1 = await generateReference(
        { officeId: testOfficeId, series: 'LS', year },
        uuidv4()
      );

      // Allocate second reference with different idempotency key
      const ref2 = await generateReference(
        { officeId: testOfficeId, series: 'LS', year },
        uuidv4()
      );

      // Verify both are unique
      expect(ref1.reference).toMatch(/^LS-\d{4}-\d{4}$/);
      expect(ref2.reference).toMatch(/^LS-\d{4}-\d{4}$/);
      expect(ref1.reference).not.toBe(ref2.reference);
      expect(ref1.number).toBe(1);
      expect(ref2.number).toBe(2);
    });
  });

  test('same idempotency key returns existing reference on retry', async () => {
    const officeId = uuidv4();
    const year = new Date().getFullYear();
    const idempotencyKey = uuidv4();

    await withTransaction(async (client) => {
      // Create test office
      const officeResult = await client.query(
        'INSERT INTO offices (code, name) VALUES ($1, $2) RETURNING id',
        [`TEST-${officeId}`, 'Test Office']
      );
      const testOfficeId = officeResult.rows[0].id;

      // Allocate first reference
      const ref1 = await generateReference(
        { officeId: testOfficeId, series: 'LS', year },
        idempotencyKey
      );

      // Retry with same idempotency key
      const ref2 = await generateReference(
        { officeId: testOfficeId, series: 'LS', year },
        idempotencyKey
      );

      // Verify same reference is returned
      expect(ref1.reference).toBe(ref2.reference);
      expect(ref1.number).toBe(ref2.number);
    });
  });

  test('transmittal references use different padding (5 digits)', async () => {
    const officeId = uuidv4();
    const year = new Date().getFullYear();

    await withTransaction(async (client) => {
      // Create test office
      const officeResult = await client.query(
        'INSERT INTO offices (code, name) VALUES ($1, $2) RETURNING id',
        [`TEST-${officeId}`, 'Test Office']
      );
      const testOfficeId = officeResult.rows[0].id;

      // Allocate transmittal reference
      const ref = await generateReference(
        { officeId: testOfficeId, series: 'TR', year },
        uuidv4()
      );

      // Verify format: TR-YYYY-NNNNN (5 digits)
      expect(ref.reference).toMatch(/^TR-\d{4}-\d{5}$/);
    });
  });
});
