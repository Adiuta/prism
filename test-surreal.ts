import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';

async function test() {
  const db = new Surreal({ engines: createNodeEngines() });
  await db.connect('rocksdb://./server/db/surreal_secure_data');
  await db.use({ namespace: 'production', database: 'prism' });
  try {
    const result = await db.query('SELECT * FROM type::table($table)', { table: 'users' });
    console.log('Query result:', result);
  } catch(e) {
    console.log('Query ERR:', e);
  }
  process.exit(0);
}
test();
