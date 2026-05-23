const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'YOUR_DB_PASSWORD',
  database: 'hotel_management',
});

db.connect((err) => {
  if (err) {
    console.error('❌ MySQL connection failed:', err.message);
    process.exit(1);
  }
  console.log('✅ Connected to MySQL — hotel_management');
});

function logQuery(query, params) {
  let finalQuery = query;
  if (params && params.length > 0) {
    params.forEach((param) => {
      const value = param === null || param === undefined
        ? 'NULL'
        : typeof param === 'number'
          ? String(param)
          : `'${String(param)}'`;
      finalQuery = finalQuery.replace('?', value);
    });
  }
  finalQuery = finalQuery.replace(/\s+/g, ' ').trim();

  const upper = finalQuery.trimStart().toUpperCase();
  let label;
  if (upper.startsWith('INSERT')) label = '🟢 INSERT';
  else if (upper.startsWith('UPDATE')) label = '🟡 UPDATE';
  else if (upper.startsWith('DELETE')) label = '🔴 DELETE';
  else if (upper.startsWith('SELECT')) label = '🔵 SELECT';
  else label = '📋 SQL';

  console.log(`\n${label} Query:\n${finalQuery};\n`);
}

const originalQuery = db.query.bind(db);
db.query = function (sql, params, callback) {
  if (typeof params === 'function') {
    callback = params;
    params = [];
  }
  if (params === undefined) {
    params = [];
  }
  logQuery(sql, params);
  return originalQuery(sql, params, callback);
};

module.exports = db;
