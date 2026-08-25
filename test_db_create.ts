import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';

async function run() {
  try {
    const db = new Surreal({ engines: createNodeEngines() });
    await db.connect('rocksdb://./server/db/surreal_secure_data');
    await db.use({ ns: 'prism', db: 'prism' });
    
    console.log("Trying db.create...");
    const resCreate = await db.create('test_table', { name: 'hello', ts: Date.now() });
    console.log("db.create result:", resCreate);

    console.log("Trying db.insert...");
    const resInsert = await db.insert('test_table', { name: 'hello2', ts: Date.now() });
    console.log("db.insert result:", resInsert);
    
    console.log("Trying db.query CREATE...");
    const resQuery = await db.query(`CREATE test_table CONTENT $doc`, { doc: { name: 'hello3' } });
    console.log("db.query CREATE result:", resQuery);
  } catch (err) {
    console.error("ERROR CAUGHT:", err);
  }
}
run();
