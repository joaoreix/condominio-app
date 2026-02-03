import pg from 'pg';
import dotenv from 'dotenv';
import logger from './logger.js';

const { Pool } = pg;
dotenv.config();

let pool = null;

export const connectDatabase = async () => {
  try {
    pool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    await pool.query('SELECT NOW()');
    logger.info('Database pool created successfully');
  } catch (error) {
    logger.error('Failed to connect to database:', error);
    throw error;
  }
};

export const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    
    if (duration > 1000) {
      logger.warn(`Slow query (${duration}ms): ${text.substring(0, 100)}`);
    }
    
    return result;
  } catch (error) {
    logger.error('Query error:', error);
    throw error;
  }
};

export const getPool = () => pool;

export default { connectDatabase, query, getPool };
