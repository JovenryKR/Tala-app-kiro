import pg from 'pg';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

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

export async function query(text: string, params?: unknown[]): Promise<pg.QueryResult> {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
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
