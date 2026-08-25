import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';

async function test() {
  try {
    const db = new Surreal({ engines: createNodeEngines() });
    await db.connect(`rocksdb://./server/db/surreal_secure_data`);
    await db.use({ namespace: 'production', database: 'prism' });
    
    console.log("Testing array::concat query...");
    const result = await db.query(`SELECT array::distinct(array::concat(NONE OR [], ['test']))`);
    console.log("Result:", result);
  } catch (err) {
    console.error("ERROR:", err);
  }
  process.exit(0);
}
test();
