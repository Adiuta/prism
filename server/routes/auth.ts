import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { usersDb, IUser, adminExists, getUserCount } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// ─── POST /api/auth/register ────────────────────────────────────────
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    // Validation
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

    // Check if email already exists
    const existing = await usersDb.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    // Determine role: first user = admin, all others = user
    const userCount = await getUserCount();
    const role: 'admin' | 'user' = userCount === 0 ? 'admin' : 'user';

    // Hash password
    const hashedPassword = await bcrypt.hash(password, config.bcryptSaltRounds);

    // Create user
    const now = new Date().toISOString();
    const newUser: IUser = {
      username: username.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role,
      avatar: username.trim().charAt(0).toUpperCase(),
      createdAt: now,
      updatedAt: now,
    };

    const created = await usersDb.insert(newUser) as IUser;

    // Generate JWT
    const token = jwt.sign({ userId: created._id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });

    // Return user (without password)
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
    // NeDB duplicate key error
    if (err.errorType === 'uniqueViolated') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── POST /api/auth/login ───────────────────────────────────────────
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    // Find user
    const user = await usersDb.findOne({ email: email.toLowerCase().trim() }) as IUser | null;
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    // Generate JWT
    const token = jwt.sign({ userId: user._id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });

    // Return user (without password)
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
  res.json({ user: req.user });
});

// ─── GET /api/auth/admin-exists ─────────────────────────────────────
// Public endpoint to check if an admin has been created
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
