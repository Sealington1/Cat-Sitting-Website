// db.js
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "DATABASE_URL=postgres://postgres:Sealington07@localhost:5432/cat-sitting"
});

module.exports = pool;