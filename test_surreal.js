const { Surreal } = require('surrealdb.js');
async function run() {
  const db = new Surreal();
  await db.connect('http://127.0.0.1:8000/rpc');
  await db.use({ ns: 'prism', db: 'prism' });
  const res = await db.query('SELECT * FROM users LIMIT 1');
  console.log("RESULT_STR:", JSON.stringify(res));
  console.log("isArray(res[0]):", Array.isArray(res[0]));
}
run().catch(console.error);
