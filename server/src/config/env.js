import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const ENV = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'smartcity_ai_fallback_secret_change_in_prod',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173',
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  AUTO_SEED: process.env.AUTO_SEED !== 'false',
  UPLOADS_DIR: path.resolve(__dirname, '../../uploads'),
  DATA_FILE: path.resolve(__dirname, '../../data/db.json'),
};
