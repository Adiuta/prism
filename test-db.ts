import { db, initSecureDB } from './server/db/index.ts';

(async () => {
  await initSecureDB();
  try {
    await db.query('SELECT * FROM users WHERE 1 = 1 LIMIT 1');
    console.log('1 = 1 WORKED');
  } catch(e) { console.error('1 = 1 FAILED', e.message); }
  
  try {
    await db.query('SELECT * FROM users WHERE id = $_id LIMIT 1', { _id: 'users:foo' });
    console.log('id = $_id WORKED');
  } catch(e) { console.error('id = $_id FAILED', e.message); }
  
  process.exit(0);
})();
