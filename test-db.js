// test-db.js
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

console.log("🔍 Loaded DATABASE_URL:", process.env.DATABASE_URL);

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.connect()
  .then(() => console.log("✅ Connected successfully!"))
  .catch(err => console.error("❌ Connection error:", err))
  .finally(() => pool.end());