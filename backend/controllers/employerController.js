const Employer = require('../model/Employer');
const db = require('../db');
const xlsx = require('xlsx');
const fs = require('fs');

// IMPORT des employés (inchangé)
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

// Lister
exports.getAllEmployers = (req, res) => {
  db.query('SELECT * FROM employes', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    res.status(200).json(results);
  });
};

// Supprimer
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

exports.importSalaireBrutParMois = async (req, res) => {
  const mois = req.body.mois;
  const moisAutorises = [
    'janvier','fevrier','mars','avril','mai','juin',
    'juillet','aout','septembre','octobre','novembre','decembre'
  ];

  if (!mois || !moisAutorises.includes(mois)) {
    return res.status(400).json({ message: '❌ Mois invalide ou manquant.' });
  }

  if (!req.files || !req.files.file || req.files.file.length === 0) {
    return res.status(400).json({ message: '❌ Aucun fichier reçu.' });
  }

  const file = req.files.file[0];

  try {
    const workbook = xlsx.readFile(file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 }); // <-- Mode tableau

    console.log('=== RAW ARRAY ===', data);

    // Ignore la première ligne (en-têtes parasites)
    const rows = data.slice(1);

    // Remappe proprement
    const validRows = rows
      .map(row => ({
        matricule: row[0],
        brut: row[1]
      }))
      .filter(r => r.matricule && r.brut);

    console.log('=== REMAPPED ===', validRows);

    if (validRows.length === 0) {
      return res.status(400).json({ message: '❌ Aucune ligne valide dans le fichier.' });
    }

    const promises = validRows.map(row => {
      return new Promise((resolve, reject) => {
        const sql = `UPDATE salairebrut SET ${mois} = ? WHERE matricule = ?`;
        db.query(sql, [row.brut, row.matricule], (err) => {
          if (err) return reject(err);
          resolve();
        });
      });
    });

    const results = await Promise.allSettled(promises);

    const success = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.length - success;

    res.json({
      message: `✅ Mise à jour terminée : ${success} ligne(s) mises à jour, ${failed} erreur(s).`
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '❌ Erreur lors du traitement du fichier.' });
  } finally {
    fs.unlink(file.path, (err) => {
      if (err) console.error('Erreur suppression fichier:', err);
    });
  }

  
};
exports.getSalaireBrut = (req, res) => {
  const sql = `
    SELECT e.num_securite_sociale, s.*
    FROM salairebrut s
    JOIN employes e ON s.matricule = e.matricule
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Erreur lors de la récupération des salaires bruts:', err);
      return res.status(500).json({ message: 'Erreur serveur lors de la récupération des salaires bruts.' });
    }
    res.status(200).json(results);
  });
};

