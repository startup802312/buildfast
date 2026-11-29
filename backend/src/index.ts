import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import productsRouter from './routes/products';
import ordersRouter from './routes/orders';
import aiRouter from './routes/ai';
import paymentsRouter from './routes/payments';
import agentsRouter from './routes/agents';
import geoRouter from './routes/geo';
import shopsRouter from './routes/shops';
import authRouter from './routes/auth';
import { extractUser } from './middleware/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Basic Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(extractUser);

// Routes
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/ai', aiRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/agents', agentsRouter);
app.use('/api/geo', geoRouter);
app.use('/api/shops', shopsRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BuildFast Marketplace API', version: '2.1.0-sec' });
});

// Serve built frontend bundle in single-server production deployments
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
const frontendIndex = path.join(frontendDist, 'index.html');
if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(frontendIndex);
  });
}

app.listen(PORT, () => {
  console.log(`\n🚀 BuildFast API running at http://localhost:${PORT}`);
  console.log(`🔒 Auth: http://localhost:${PORT}/api/auth/me`);
  console.log(`🏪 Shops: http://localhost:${PORT}/api/shops`);
  console.log(`📦 Products: http://localhost:${PORT}/api/products`);
});

export default app;
