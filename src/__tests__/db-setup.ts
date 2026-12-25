/**
 * Test database setup and teardown
 * Provides pooled database connection with transaction rollback between tests
 */

import pg, { Pool } from 'pg';
import { runWithClient } from '@/db/client';
import { logger } from '@/utils/logger';

let pool: Pool | null = null;

export async function setupTestDatabase(): Promise<Pool> {
  if (pool) return pool;

  pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'tugon_dev',
    user: process.env.DB_USER || 'tugon',
    password: process.env.DB_PASSWORD || 'tugon',
  });

  logger.info('Test database pool created');
  return pool;
}

export async function teardownTestDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('Test database pool closed');
  }
}

export async function getTestClient(): Promise<pg.PoolClient> {
  const p = await setupTestDatabase();
  return p.connect();
}

export async function withTransaction<T>(
  callback: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const client = await getTestClient();

  try {
    await client.query('BEGIN');
    const result = await runWithClient(client, () => callback(client));
    await client.query('ROLLBACK'); // Always rollback for test isolation
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
