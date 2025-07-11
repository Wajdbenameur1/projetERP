// models/Employer.js
const db = require('../db');

const Employer = {
  create: (data, callback) => {
    const sql = `
      INSERT INTO employers (ncnss, company, nom, prenom, matricule, cin, sec_social)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const values = [
      data.ncnss,
      data.company,
      data.nom,
      data.prenom,
      data.matricule,
      data.cin,
      data.secSocial,
    ];

    db.query(sql, values, callback);
  },
};

module.exports = Employer;
