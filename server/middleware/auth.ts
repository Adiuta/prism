import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db, IUser } from '../db/index.js';

export interface AuthRequest extends Request {
  user?: Omit<IUser, 'password'>;
}

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token = '';

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query.token && typeof req.query.token === 'string') {
      token = req.query.token;
    }

    if (!token) {
      res.status(401).json({ error: 'Access denied. No token provided.' });
      return;
    }

    const decoded = jwt.verify(token, config.jwtSecret) as { userId: string };

    const targetId = decoded.userId.includes(':') ? decoded.userId : `users:${decoded.userId}`;
    const userResult = await db.query(`SELECT * FROM ${targetId}`);
    
    if (!Array.isArray(userResult[0]) || userResult[0].length === 0) {
      res.status(401).json({ error: 'Invalid token. User not found.' });
      return;
    }
    
    const user = userResult[0][0];

    const { password, ...safeUser } = user;
    safeUser._id = safeUser.id; // Map id to _id
    req.user = safeUser;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(401).json({ error: 'Invalid or expired token.', detail: err.message, stack: err.stack });
  }
}

export function adminOnly(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Access denied. Admin only.' });
    return;
  }
  next();
}
