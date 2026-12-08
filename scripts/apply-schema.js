require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const database = process.argv[2] || process.env.DB_NAME;
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const sql = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');

pool
  .query(sql)
  .then(() => console.log(`Schema applied to ${database}`))
  .catch((err) => {
    console.error('Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());