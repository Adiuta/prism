import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';

async function run() {
  try {
    const db = new Surreal({ engines: createNodeEngines() });
    await db.connect('http://127.0.0.1:8000/rpc');
    await db.use({ ns: 'prism', db: 'prism' });
    const res = await db.query('SELECT * FROM folders');
    console.log("FOLDERS:", JSON.stringify(res, null, 2));
  } catch (err) {
    console.error(err);
  }
}
run();
