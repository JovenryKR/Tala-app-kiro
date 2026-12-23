import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './client.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    logger.info('Starting database migration...');

    // Create migrations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Get list of migration files
    const migrationsDir = path.join(__dirname, '../../db/migrations');
    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

    for (const file of files) {
      const name = path.basename(file, '.sql');

      // Check if migration already ran
      const result = await client.query('SELECT * FROM migrations WHERE name = $1', [name]);
      if (result.rows.length > 0) {
        logger.info(`⊘ Skipping migration: ${name}`);
        continue;
      }

      // Read and execute migration
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf-8');

      logger.info(`▶ Running migration: ${name}`);
      await client.query(sql);

      // Record migration
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
      logger.info(`✓ Completed migration: ${name}`);
    }

    logger.info('All migrations completed successfully');
  } catch (error) {
    logger.error('Migration failed', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  logger.error(err);
  process.exit(1);
});
