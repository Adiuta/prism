import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { config } from './config';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import contentRoutes from './routes/content';
import { initSecureDB } from './db/index.js';

const app = express();

// ─── Middleware ──────────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));

// ─── Block direct access to database files ──────────────────────────
app.use('/server', (_req, res) => {
  res.status(403).json({ error: 'Access denied. This directory is quarantined.' });
});

// ─── API Routes ─────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/content', contentRoutes);

// ─── Health check ───────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Start Server ───────────────────────────────────────────────────
initSecureDB().then(() => {
app.listen(config.port, () => {
  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log('  🔮 Prism Backend Server');
  console.log(`  🌐 http://localhost:${config.port}`);
  console.log(`  📂 DB Path: ${path.resolve(config.dbPath)}`);
  console.log('  🔒 Database quarantined & secured');
  console.log('═══════════════════════════════════════════');
  console.log('');
});
});

export default app;


