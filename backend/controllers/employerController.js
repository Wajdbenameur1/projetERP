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
    const worksheet = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (worksheet.length === 0) {
      return res.status(400).json({ message: 'Fichier vide.' });
    }

    worksheet.forEach((row) => {
      const {
        nom,
        numcnss,
        matricule,
        societe,
        cin,
        regime,
        brute1,
        brute2,
        brute3,
      } = row;

      if (!nom ) {
        console.log('Ligne ignorée : nom ou prénom manquant.');
        return;
      }

      // ✅ Conversion forcée en nombres
      const brute1Num = parseFloat(brute1) || 0;
      const brute2Num = parseFloat(brute2) || 0;
      const brute3Num = parseFloat(brute3) || 0;

      console.log(`👉 Import : ${nom} - Brute1: ${brute1} (${brute1Num})`);

      const sql = `
        INSERT INTO Employes (nom, numcnss, matricule, societe, cin, regime, brute1, brute2, brute3)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.query(
        sql,
        [
          nom || '',
          numcnss || '',
          matricule || '',
          societe || '',
          cin || '',
          regime || '',
          brute1Num,
          brute2Num,
          brute3Num,
        ],
        (err) => {
          if (err) console.error('❌ Erreur insertion :', err);
        }
      );
    });

    res.json({ message: '✅ Import terminé avec succès !' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '❌ Erreur lors de l\'import' });
  }
};

exports.deleteAll = (req, res) => {
  const sql = 'DELETE FROM Employes';
  db.query(sql, (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: '❌ Erreur lors de la suppression' });
    }
    res.json({ message: '✅ Tous les employés ont été supprimés.' });
  });
};

exports.getAll = (req, res) => {
  const sql = 'SELECT * FROM Employes';
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: '❌ Erreur lors de la récupération' });
    }
    res.json(results);
  });

};
exports.addSociete = (req, res) => {
  const { nom, matriculeFiscal, adresse, numCnss, activite } = req.body;

  if (!nom || !matriculeFiscal || !adresse || !numCnss || !activite) {
    return res.status(400).json({ message: 'Tous les champs sont requis.' });
  }


  const sql = `
    INSERT INTO Societes (nom, matriculeFiscal, adresse, numCnss, activite)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [nom, matriculeFiscal, adresse, numCnss, activite], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de l’ajout de la société:', err);
      return res.status(500).json({ message: 'Erreur lors de l’ajout de la société', error: err.message });
    }
    res.status(201).json({ message: 'Société ajoutée avec succès !', id: result.insertId });
  });
};

exports.getAllSocietes = (req, res) => {
  const sql = 'SELECT id, nom, adresse, matriculeFiscal, numCnss, activite FROM Societes';
  db.query(sql, (err, results) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération des sociétés:', err);
      return res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la récupération des sociétés', 
        error: err.message 
      });
    }
    
    // Formater les résultats
    const formattedResults = results.map(societe => ({
      id: societe.id,
      nom: societe.nom || 'Non spécifié',
      adresse: societe.adresse || 'Non spécifié',
      matriculeFiscal: societe.matriculeFiscal || 'Non spécifié',
      numCnss: societe.numCnss || 'Non spécifié',
      activite: societe.activite || 'Non spécifié'
    }));

    res.json({
      success: true,
      data: formattedResults
    });
  });
};
exports.deleteSociete = (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    return res.status(400).json({ 
      success: false,
      message: "ID de la société manquant" 
    });
  }

  const sql = 'DELETE FROM Societes WHERE id = ?';
  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de la suppression:', err);
      return res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la suppression', 
        error: err.message 
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false,
        message: `Aucune société trouvée avec l'ID ${id}` 
      });
    }

    res.json({ 
      success: true,
      message: `Société ${id} supprimée avec succès` 
    });
  });
};