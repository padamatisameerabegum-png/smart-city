import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { ENV } from '../config/env.js';

let dbMode = 'local'; // 'mongo' | 'local'
let localStore = {
  users: [],
  complaints: [],
  notifications: [],
  approvalActions: [],
  passwordResets: [],
};

export function getDbMode() {
  return dbMode;
}

export function getLocalStore() {
  return localStore;
}

export function saveLocalStore() {
  if (dbMode !== 'local') return;
  const dir = path.dirname(ENV.DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const payload = JSON.stringify(localStore, null, 2);
  try {
    const tmpFile = `${ENV.DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, payload, 'utf-8');
    fs.renameSync(tmpFile, ENV.DATA_FILE);
  } catch {
    // OneDrive or Windows antivirus can briefly lock files during rename; write directly as fallback
    fs.writeFileSync(ENV.DATA_FILE, payload, 'utf-8');
  }
}

export async function connectDatabase() {
  // Ensure uploads dir exists
  if (!fs.existsSync(ENV.UPLOADS_DIR)) {
    fs.mkdirSync(ENV.UPLOADS_DIR, { recursive: true });
  }

  if (ENV.MONGODB_URI) {
    try {
      await mongoose.connect(ENV.MONGODB_URI, {
        serverSelectionTimeoutMS: 8000,
      });
      dbMode = 'mongo';
      console.log('[DB] Connected to MongoDB Atlas successfully.');
      return 'mongo';
    } catch (err) {
      if (ENV.NODE_ENV === 'production') {
        throw new Error('MongoDB connection failed in production. Check Atlas network access and Render environment variable configuration.');
      }
      console.warn(`[DB] MongoDB connection failed (${err.message}). Falling back to local persistent JSON store.`);
    }
  }

  if (ENV.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI must be configured in production. Refusing to start with an ephemeral local database.');
  }

  dbMode = 'local';
  const dir = path.dirname(ENV.DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (fs.existsSync(ENV.DATA_FILE)) {
    try {
      const raw = fs.readFileSync(ENV.DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      localStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        approvalActions: Array.isArray(parsed.approvalActions) ? parsed.approvalActions : [],
        passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      };
    } catch (err) {
      console.warn('[DB] Could not parse local db.json, starting fresh:', err.message);
      saveLocalStore();
    }
  } else {
    saveLocalStore();
  }
  console.log(`[DB] Using persistent local database at ${ENV.DATA_FILE}`);
  return 'local';
}
