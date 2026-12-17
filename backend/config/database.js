const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');

require('dotenv').config();

// DB_DIALECT=mysql  -> use DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD
// DB_DIALECT=sqlite -> use DB_STORAGE (file path or :memory:)
// If DB_DIALECT is unset, MySQL is used when DB_NAME+DB_USER are configured,
// otherwise the backend falls back to a local SQLite file so it can run
// (and be demoed/tested) without a MySQL server.
const dialect = (process.env.DB_DIALECT
  || (process.env.DB_NAME && process.env.DB_USER ? 'mysql' : 'sqlite')).toLowerCase();

const logging = process.env.DB_LOGGING === 'true' ? console.log : false;

let sequelize;

if (dialect === 'sqlite') {
  const storage = process.env.DB_STORAGE
    || path.join(__dirname, '..', 'data', 'dev.sqlite');
  if (storage !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(storage)), { recursive: true });
  }
  sequelize = new Sequelize({ dialect: 'sqlite', storage, logging });
} else if (dialect === 'mysql') {
  const missing = ['DB_NAME', 'DB_USER'].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required database environment variables: ${missing.join(', ')}`);
  }
  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      dialect: 'mysql',
      logging,
    }
  );
} else {
  throw new Error(`Unsupported DB_DIALECT "${dialect}". Use "mysql" or "sqlite".`);
}

module.exports = sequelize;
