import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';

async function test() {
  try {
    const db = new Surreal({ engines: createNodeEngines() });
    await db.connect(`rocksdb://./server/db/surreal_secure_data`);
    await db.use({ namespace: 'production', database: 'prism' });
    
    // create a dummy record
    await db.query(`CREATE dummy:test SET followed = NONE`);
    
    console.log("Testing array::concat UPDATE query...");
    const result = await db.query(`UPDATE dummy:test SET followed = array::distinct(array::concat(followed OR [], ['test']))`);
    console.log("Result:", result);
  } catch (err) {
    console.error("ERROR:", err);
  }
  process.exit(0);
}
test();
