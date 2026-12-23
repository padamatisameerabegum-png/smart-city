import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { ENV } from './config/env.js';
import { connectDatabase, getDbMode } from './db/connect.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import authRoutes from './routes/auth.js';
import commissionerRoutes from './routes/commissioner.js';
import complaintRoutes from './routes/complaints.js';
import notificationRoutes from './routes/notifications.js';
import { seedDatabase } from './services/seed.js';

const app = express();

// Security headers (allow cross-origin images from uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration
const allowedOrigins = [
  ...ENV.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean),
  'https://smart-city-rho-six.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded complaint images
app.use('/uploads', express.static(path.resolve(ENV.UPLOADS_DIR)));

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'AI Smart City Problem Solving Agent API',
    status: 'healthy',
    database: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/commissioner', commissionerRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  if (ENV.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
    throw new Error('JWT_SECRET must be set to a strong secret of at least 32 characters in production.');
  }
  await connectDatabase();
  if (ENV.AUTO_SEED) {
    await seedDatabase();
  }
  app.listen(ENV.PORT, () => {
    console.log(`\n🚀 AI Smart City Server running on http://localhost:${ENV.PORT}`);
    console.log(`   Database mode: ${getDbMode().toUpperCase()}`);
    console.log(`   Allowed client origin: ${ENV.CLIENT_URL}\n`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
