import { initSecureDB, usersDb } from './server/db/index.js';
async function test() {
  await initSecureDB();
  try {
    await usersDb.update({ _id: 'users:admin' }, { $addToSet: { followedCollections: 'collection:123' } });
    console.log('SUCCESS');
  } catch(e) {
    console.error('ERROR:', e);
  }
  process.exit(0);
}
test();
