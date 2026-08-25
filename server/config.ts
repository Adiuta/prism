export const config = {
  port: 3001,
  jwtSecret: process.env.JWT_SECRET || 'prism_stable_secret_key_2026_do_not_share',
  jwtExpiresIn: '7d',
  bcryptSaltRounds: 10,
  dbPath: './server/db',
};
