const db = require('../db');
const xlsx = require('xlsx');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const fs = require('fs');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key'; // Store in .env in production

// Existing functions (unchanged)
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
      const { nom, numcnss, matricule, societe, cin, regime, brute1, brute2, brute3 } = row;
      if (!nom) {
        console.log('Ligne ignorée : nom ou prénom manquant.');
        return;
      }
      const brute1Num = parseFloat(brute1) || 0;
      const brute2Num = parseFloat(brute2) || 0;
      const brute3Num = parseFloat(brute3) || 0;
      const sql = `
        INSERT INTO Employes (nom, numcnss, matricule, societe, cin, regime, brute1, brute2, brute3)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      db.query(sql, [nom || '', numcnss || '', matricule || '', societe || '', cin || '', regime || '', brute1Num, brute2Num, brute3Num], (err) => {
        if (err) console.error('❌ Erreur insertion :', err);
      });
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
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des sociétés', error: err.message });
    }
    const formattedResults = results.map(societe => ({
      id: societe.id,
      nom: societe.nom || 'Non spécifié',
      adresse: societe.adresse || 'Non spécifié',
      matriculeFiscal: societe.matriculeFiscal || 'Non spécifié',
      numCnss: societe.numCnss || 'Non spécifié',
      activite: societe.activite || 'Non spécifié'
    }));
    res.json({ success: true, data: formattedResults });
  });
};

exports.deleteSociete = (req, res) => {
  console.log(`Received DELETE request for society ID: ${req.params.id}`);
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  const sql = 'DELETE FROM Societes WHERE id = ?';
  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de la suppression de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la suppression de la société', error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    res.status(204).json({ success: true, message: 'Société supprimée avec succès' });
  });
};

exports.getSocieteById = (req, res) => {
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  const sql = 'SELECT id, nom, matriculeFiscal, adresse, numCnss, activite, lat, lng FROM Societes WHERE id = ?';
  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération de la société', error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    const societe = results[0];
    res.json({
      success: true,
      nom: societe.nom || '',
      matriculeFiscal: societe.matriculeFiscal || '',
      adresse: societe.adresse || '',
      numCnss: societe.numCnss || '',
      activite: societe.activite || '',
      lat: societe.lat || 36.8065,
      lng: societe.lng || 10.1815
    });
  });
};

exports.updateSociete = (req, res) => {
  const { id } = req.params;
  const { nom, matriculeFiscal, adresse, numCnss, activite, coordinates } = req.body;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  if (!nom || !matriculeFiscal || !adresse || !numCnss || !activite) {
    return res.status(400).json({ success: false, message: 'Tous les champs obligatoires sont requis.' });
  }
  const sql = `
    UPDATE Societes
    SET nom = ?, matriculeFiscal = ?, adresse = ?, numCnss = ?, activite = ?, lat = ?, lng = ?
    WHERE id = ?
  `;
  db.query(sql, [nom, matriculeFiscal, adresse, numCnss, activite, coordinates?.lat || 36.8065, coordinates?.lng || 10.1815, id], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de la modification de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la modification de la société', error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    res.json({ success: true, message: 'Société modifiée avec succès' });
  });
};

// New login function
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email et mot de passe sont requis.' });
  }
  try {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.query(sql, [email], async (err, results) => {
      if (err) {
        console.error('❌ Erreur lors de la recherche de l’utilisateur:', err);
        return res.status(500).json({ success: false, message: 'Erreur serveur' });
      }
      if (results.length === 0) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }
      const user = results[0];
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role || 'user' }, JWT_SECRET, { expiresIn: '1h' });
      res.json({ success: true, token, message: 'Connexion réussie.' });
    });
  } catch (err) {
    console.error('❌ Erreur lors de la connexion:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// Middleware to verify JWT
exports.verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Aucun token fourni.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('❌ Token invalide:', err);
    res.status(401).json({ success: false, message: 'Token invalide ou expiré.' });
  }
};