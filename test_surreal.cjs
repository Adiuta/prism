const { Surreal } = require('surrealdb');
const { createNodeEngines } = require('@surrealdb/node');

async function run() {
  try {
    const db = new Surreal({ engines: createNodeEngines() });
    await db.connect('http://127.0.0.1:8000/rpc');
    await db.use({ ns: 'prism', db: 'prism' });
    const res = await db.query('SELECT * FROM users LIMIT 1');
    console.log("RESPONSE:", JSON.stringify(res, null, 2));
    console.log("isArray(res[0]):", Array.isArray(res[0]));
    console.log("isArray(res[0].result):", res[0] ? Array.isArray(res[0].result) : 'n/a');
  } catch (err) {
    console.error(err);
  }
}
run();
