// models/Employer.js
const db = require('../db');


const Employer = {
  create: (data, callback) => {
    const sql = `
      INSERT INTO employes (numcnss, societe, nom, prenom, matricule, cin, num_securite_sociale,regime)
      VALUES (?, ?, ?, ?, ?, ?, ?,?)
    `;
    const values = [
      data.numcnss,
      data.societe,
      data.nom,
      data.prenom,
      data.matricule,
      data.cin,
      data.num_securite_sociale,
      data.regime,
    ];

    db.query(sql, values, callback);
  },
  getAll: (callback) => {
    const sql = 'SELECT * FROM employes';
    db.query(sql, callback);
  },
};



module.exports = Employer;
