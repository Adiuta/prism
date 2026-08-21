import crypto from 'crypto';

export const config = {
  port: 3001,
  jwtSecret: crypto.randomBytes(32).toString('hex'),
  jwtExpiresIn: '7d',
  bcryptSaltRounds: 10,
  dbPath: './server/db',
};
