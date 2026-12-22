require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const pool = require('./pool');

(async () => {
  const dir = path.join(__dirname, '../../migrations');
  const files = fs.readdirSync(dir).filter(name => /^\d+.*\.sql$/.test(name)).sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    await pool.query('BEGIN');
    try {
      await pool.query(sql);
      await pool.query('COMMIT');
      console.log(`Database migration applied: ${file}`);
    } catch (error) {
      await pool.query('ROLLBACK');
      throw new Error(`Migration ${file} failed: ${error.message}`, { cause: error });
    }
  }
  await pool.end();
})().catch(async error => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
