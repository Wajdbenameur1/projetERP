const Employer = require('../model/Employer');
const db = require('../db');
const xlsx = require('xlsx');
const fs = require('fs');

exports.importExcel = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Aucun fichier envoyé.' });
  }

  try {
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    const validRows = data.filter(row => row.matricule && row.matricule.trim() !== '');

    if (validRows.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Aucune ligne valide (matricule manquant).' });
    }

    const promises = validRows.map(row => {
      return new Promise((resolve, reject) => {
        const insertEmployeSql = `
          INSERT INTO employes 
            (numcnss, societe, nom, prenom, matricule, cin, num_securite_sociale, regime)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const employeValues = [
          row.numcnss || null,
          row.societe,
          row.nom || null,
          row.prenom || null,
          row.matricule,
          row.cin || null,
          row.num_securite_sociale || null,
          row.regime || null,
        ];

        db.query(insertEmployeSql, employeValues, (err, result) => {
          if (err) {
            console.error('❌ Erreur insertion employé :', err.sqlMessage);
            return reject(err);
          }

          // Après insertion employé → on insère le salairebrut pour ce matricule
          const insertSalaireSql = `
            INSERT INTO salairebrut 
              (juin, juillet, aout, septembre, octobre, novembre, decembre, janvier, fevrier, mars, avril, mai, matricule)
            VALUES (0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ?)
          `;

          db.query(insertSalaireSql, [row.matricule], (err2) => {
            if (err2) {
              console.error('❌ Erreur insertion salairebrut :', err2.sqlMessage);
              return reject(err2);
            }

            resolve();
          });
        });
      });
    });

    Promise.allSettled(promises)
      .then(() => {
        fs.unlinkSync(req.file.path);

        const sql = 'SELECT * FROM employes';
        db.query(sql, (err, results) => {
          if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Erreur lors de la récupération des employés.' });
          }

          res.status(200).json({
            message: 'Import terminé avec création automatique des salaires.',
            employes: results
          });
        });
      })
      .catch(error => {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors de l\'import.' });
      });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur traitement fichier Excel.' });
  }
};
exports.getAllEmployers = (req, res) => {
  db.query('SELECT * FROM employes', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    res.status(200).json(results);
  });
};
exports.deleteAllEmployers = (req, res) => {
  const sql = 'DELETE FROM employes';
  db.query(sql, (err, result) => {
    if (err) {
      console.error('Erreur lors de la suppression de tous les employés :', err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    res.json({ message: 'Tous les employés ont été supprimés.' });
  });
};

