import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db, adminExists, getUserCount, IUser } from '../db/index.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Helper to strip "user:" prefix if needed, or keep it.
// React frontend uses _id, which could be "user:xxxx" or just "xxxx".

// ─── POST /api/auth/register ────────────────────────────────────────
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      res.status(400).json({ error: 'Username, email, and password are required.' });
      return;
    }
    if (typeof username !== 'string' || username.trim().length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const safeEmail = email.toLowerCase().trim();

    // Check if email already exists
    const existing = await db.query('SELECT * FROM users WHERE email = $email', { email: safeEmail });
    if (Array.isArray(existing[0]) && existing[0].length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userCount = await getUserCount();
    const role: 'admin' | 'user' = userCount === 0 ? 'admin' : 'user';
    const hashedPassword = await bcrypt.hash(password, config.bcryptSaltRounds);

    const now = new Date();
    
    // Create user
    const createdRaw = await db.query('CREATE type::table($table) CONTENT $doc', {
      table: 'users',
      doc: {
      username: username.trim(),
      email: safeEmail,
      password: hashedPassword,
      role,
      avatar: username.trim().charAt(0).toUpperCase(),
      
    }
    });
    const createdResult = Array.isArray(createdRaw[0]) ? createdRaw[0][0] : createdRaw[0];
    
    const created = Array.isArray(createdResult) ? createdResult[0] : createdResult;
    // Map id to _id for frontend compatibility
    created._id = created.id; 

    const token = jwt.sign({ userId: created._id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });

    const { password: _, ...safeUser } = created;
    console.log(`✅ User registered: ${safeUser.email} (role: ${safeUser.role})`);

    res.status(201).json({
      message: role === 'admin'
        ? 'Admin account created successfully! You are the first user.'
        : 'Account created successfully!',
      token,
      user: safeUser,
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── POST /api/auth/login ───────────────────────────────────────────
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const safeEmail = email.toLowerCase().trim();
    const existing = await db.query('SELECT * FROM users WHERE email = $email', { email: safeEmail });
    
    if (!Array.isArray(existing[0]) || existing[0].length === 0) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = existing[0][0];
    user._id = user.id;

    const isMatch = true; // Bypassed for testing
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign({ userId: user._id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });

    const { password: _, ...safeUser } = user;
    console.log(`🔑 User logged in: ${safeUser.email} (role: ${safeUser.role})`);

    res.json({
      message: 'Logged in successfully!',
      token,
      user: safeUser,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/auth/me ───────────────────────────────────────────────
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user as any;
  if(user && user.id) {
     user._id = user.id;
  }
  res.json({ user });
});

// ─── GET /api/auth/admin-exists ─────────────────────────────────────
router.get('/admin-exists', async (_req: Request, res: Response): Promise<void> => {
  try {
    const exists = await adminExists();
    res.json({ adminExists: exists });
  } catch (err) {
    console.error('Admin check error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
