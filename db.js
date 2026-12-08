require('dotenv').config();
const { Pool } = require('pg');

// Jest sets NODE_ENV to "test" automatically, so tests always use the test database
const database = process.env.NODE_ENV === 'test' ? 'parking_test_db' : process.env.DB_NAME;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
});

pool.connect()
    .then((client) => {
        client.release();
        console.log(`✅ Connected to PostgreSQL (${database})`);
    })
    .catch(err => console.error('❌ Connection error:', err));

module.exports = pool;