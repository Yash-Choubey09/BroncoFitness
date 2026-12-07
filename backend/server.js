import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes.js';
import workoutRoutes from './routes/workoutRoutes.js';
import dietRoutes from './routes/dietRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import trackerRoutes from './routes/trackerRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = [...new Set([
  'http://localhost:5173',
  'https://fitness-wala-ai.vercel.app',
  'https://broncofitness.vercel.app',
  ...(process.env.CLIENT_URL || '').split(',').map((origin) => origin.trim()),
].filter(Boolean))];

// Middleware
app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true
}));
app.use(helmet());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/diet', dietRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/tracker', trackerRoutes);

app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable', database: ready ? 'connected' : 'disconnected' });
});

const start = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required to start the API');
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required to start the API');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected successfully');
  app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
};

start().catch((error) => {
  console.error('API startup failed:', error.message);
  process.exit(1);
});
