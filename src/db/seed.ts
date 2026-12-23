import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './client.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seed(): Promise<void> {
  const client = await pool.connect();
  try {
    logger.info('Starting database seed...');

    const seedPath = path.join(__dirname, '../../db/seed/development.sql');
    const sql = fs.readFileSync(seedPath, 'utf-8');

    await client.query(sql);

    logger.info('✓ Seed completed successfully');
  } catch (error) {
    logger.error('Seed failed', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  logger.error(err);
  process.exit(1);
});
