const { Pool, types } = require('pg');
types.setTypeParser(1082, v => v); // DATE 'YYYY-MM-DD' kimi qalır
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 15, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined });
pool.on('error', err => console.error('Unexpected PostgreSQL pool error:', err));
module.exports = pool;
