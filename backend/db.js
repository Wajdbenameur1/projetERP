// db.js
const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // Ton mdp MySQL
  database: 'your_database_name',
});

db.connect((err) => {
  if (err) {
    console.error('Erreur connexion DB:', err);
    return;
  }
  console.log('✅ Connexion DB OK');
});

module.exports = db;
