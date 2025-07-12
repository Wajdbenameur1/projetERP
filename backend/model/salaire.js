const db = require('../db');

const SalaireBrut = {
  create: (employeId, callback) => {
    const sql = `
      INSERT INTO salairebrut (
        juin, juillet, aout, septembre, octobre, novembre,
        decembre, janvier, fevrier, mars, avril, mai, idemploye
      )
      VALUES (0,0,0,0,0,0,0,0,0,0,0,0, ?)
    `;
    console.log('REQ INSERT SalaireBrut pour idemploye=', employeId); // ➜ AJOUTE ÇA
    db.query(sql, [employeId], callback);
  },
};

module.exports = SalaireBrut;
