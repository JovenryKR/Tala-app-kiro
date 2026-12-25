import { AsyncLocalStorage } from 'node:async_hooks';
import pg from 'pg';
import { logger } from '../utils/logger';

const { Pool } = pg;

const activeClientStorage = new AsyncLocalStorage<pg.PoolClient>();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'tugon_dev',
  user: process.env.DB_USER || 'tugon',
  password: process.env.DB_PASSWORD || 'tugon',
});

pool.on('error', (err) => {
  logger.error('Unexpected pool error', err);
  process.exit(-1);
});

/**
 * Run a callback with all `query()` calls bound to a specific transaction client
 * (used by transactional tests and multi-step atomic operations).
 */
export function runWithClient<T>(
  client: pg.PoolClient,
  callback: () => Promise<T>
): Promise<T> {
  return activeClientStorage.run(client, callback);
}

export async function query(text: string, params?: unknown[]): Promise<pg.QueryResult> {
  const start = Date.now();
  const executor = activeClientStorage.getStore() ?? pool;
  try {
    const result = await executor.query(text, params);
    const duration = Date.now() - start;
    logger.debug({ text, duration }, 'Executed query');
    return result;
  } catch (error) {
    logger.error({ text, error }, 'Query failed');
    throw error;
  }
}

export async function getClient(): Promise<pg.PoolClient> {
  return pool.connect();
}

export async function closePool(): Promise<void> {
  await pool.end();
}

export default pool;
