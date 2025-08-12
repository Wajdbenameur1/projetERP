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
    fs.unlinkSync(req.file.path); // Clean up uploaded file
    res.json({ message: '✅ Import terminé avec succès !' });
  } catch (err) {
    console.error(err);
    fs.unlinkSync(req.file.path); // Clean up on error
    res.status(500).json({ message: '❌ Erreur lors de l\'import' });
  }
};

exports.deleteAll = async (req, res) => {
  try {
    const society = req.params.society?.toLowerCase();
    
    // Mapping des tables
    const tableMap = {
      'orient': 'Orient',
      'cofem': 'Cofem',
      'victory': 'Victory',
      'aviculture': 'Aviculture'
    };

    const table = tableMap[society];
    if (!table) {
      console.error(`Société non reconnue: ${society}`);
      return res.status(400).json({ 
        success: false,
        message: `Société non reconnue: ${society}` 
      });
    }

    console.log(`Tentative de suppression de toutes les lignes de la table: ${table}`);

    // Verify table exists
    const [tableExists] = await new Promise((resolve, reject) => {
      db.query("SHOW TABLES LIKE ?", [table], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    if (!tableExists) {
      console.error(`La table ${table} n'existe pas`);
      return res.status(400).json({
        success: false,
        message: `La table ${table} n'existe pas dans la base de données`
      });
    }

    // Execute DELETE query
    await new Promise((resolve, reject) => {
      db.query(`DELETE FROM ${table}`, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (society === 'orient') {
      // Also delete from Affectation table for orient
      await new Promise((resolve, reject) => {
        db.query(`DELETE FROM Affectation`, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });
    }

    console.log(`Suppression réussie pour la table ${table}`);
    res.json({ 
      success: true, 
      message: `✅ Toutes les lignes de ${table} ont été supprimées.` 
    });
  } catch (err) {
    console.error('❌ Erreur lors de la suppression:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur lors de la suppression des données', 
      error: err.message 
    });
  }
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

exports.importJournal = async (req, res) => {
  const society = req.params.society.toLowerCase();
  const { journal, affectation } = req.body;

  console.log(`Données reçues pour ${society} (${journal.length} lignes journal) :`, JSON.stringify(journal.slice(0, 3), null, 2));
  if (affectation) {
    console.log(`Données affectation pour orient (${affectation.length} lignes) :`, JSON.stringify(affectation.slice(0, 3), null, 2));
  }

  // Validation des données journal
  if (!journal || !Array.isArray(journal)) {
    return res.status(400).json({ 
      success: false,
      message: 'Données journal invalides: doit être un tableau' 
    });
  }

  // Vérification des données minimales pour journal
  const requiredFieldsJournal = ['code', 'nom', 'regime', 'brut', 'net'];
  const invalidRowsJournal = journal.filter(row => 
    !requiredFieldsJournal.every(field => row[field] !== undefined && row[field] !== null)
  );

  if (invalidRowsJournal.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${invalidRowsJournal.length} lignes journal invalides (manque des champs obligatoires)`,
      invalidRows: invalidRowsJournal.slice(0, 3)
    });
  }

  // Mapping des tables
  const tableMap = {
    'orient': 'Orient',
    'cofem': 'Cofem',
    'victory': 'Victory',
    'aviculture': 'Aviculture'
  };

  const table = tableMap[society];
  if (!table) {
    return res.status(400).json({ 
      success: false,
      message: 'Société non reconnue' 
    });
  }

  try {
    // Démarrer une transaction
    await new Promise((resolve, reject) => {
      db.query('START TRANSACTION', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Supprimer les anciennes données journal
    await new Promise((resolve, reject) => {
      db.query(`DELETE FROM ${table}`, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Insérer les nouvelles données journal
    const resultsJournal = await Promise.all(journal.map(row => {
      return new Promise((resolve) => {
        const sql = `
          INSERT INTO ${table} (
            code, nom, regime, j_t, cp, brut, 
            cnss, net_impos, irpp, css, avance, 
            pret_aid, prets_soc, prets_cnss, net, regl
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        db.query(sql, [
          row.code || '',
          row.nom || '',
          row.regime || '',
          parseFloat(row.j_t) || 0,
          parseFloat(row.cp) || 0,
          parseFloat(row.brut) || 0,
          parseFloat(row.cnss) || 0,
          parseFloat(row.net_impos) || 0,
          parseFloat(row.irpp) || 0,
          parseFloat(row.css) || 0,
          parseFloat(row.avance) || 0,
          parseFloat(row.pret_aid) || 0,
          parseFloat(row.prets_soc) || 0,
          parseFloat(row.prets_cnss) || 0,
          parseFloat(row.net) || 0,
          row.regl || ''
        ], (err) => {
          if (err) {
            console.error(`Erreur sur la ligne journal ${JSON.stringify(row)}:`, err);
            resolve({ success: false, error: err.message });
          } else {
            resolve({ success: true });
          }
        });
      });
    }));

    let successCountAffectation = 0;
    let errorCountAffectation = 0;

    if (society === 'orient' && affectation && Array.isArray(affectation)) {
      // Validation affectation
      const requiredFieldsAffectation = ['code', 'nom'];
      const invalidRowsAffectation = affectation.filter(row => 
        !requiredFieldsAffectation.every(field => row[field] !== undefined && row[field] !== null)
      );

      if (invalidRowsAffectation.length > 0) {
        throw new Error(`${invalidRowsAffectation.length} lignes affectation invalides (manque des champs obligatoires)`);
      }

      // Supprimer les anciennes données affectation
      await new Promise((resolve, reject) => {
        db.query(`DELETE FROM Affectation`, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Insérer les nouvelles données affectation
      const resultsAffectation = await Promise.all(affectation.map(row => {
        return new Promise((resolve) => {
          const sql = `
            INSERT INTO Affectation (
              code, nom
            ) VALUES (?, ?)
          `;

          db.query(sql, [
            row.code || '',
            row.nom || ''
          ], (err) => {
            if (err) {
              console.error(`Erreur sur la ligne affectation ${JSON.stringify(row)}:`, err);
              resolve({ success: false, error: err.message });
            } else {
              resolve({ success: true });
            }
          });
        });
      }));

      successCountAffectation = resultsAffectation.filter(r => r.success).length;
      errorCountAffectation = affectation.length - successCountAffectation;
    }

    // Valider la transaction
    await new Promise((resolve, reject) => {
      db.query('COMMIT', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const successCountJournal = resultsJournal.filter(r => r.success).length;
    const errorCountJournal = journal.length - successCountJournal;

    if (errorCountJournal > 0 || errorCountAffectation > 0) {
      console.warn(`Import partiel: Journal - ${successCountJournal} réussites, ${errorCountJournal} erreurs; Affectation - ${successCountAffectation} réussites, ${errorCountAffectation} erreurs`);
    }

    let message = `Import terminé pour ${table}. ${successCountJournal} lignes journal insérées, ${errorCountJournal} erreurs.`;
    if (society === 'orient') {
      message += ` Affectation: ${successCountAffectation} lignes insérées, ${errorCountAffectation} erreurs.`;
    }

    res.json({ 
      success: true,
      message,
      detailsJournal: errorCountJournal > 0 ? resultsJournal.filter(r => !r.success).map(r => r.error) : undefined,
      detailsAffectation: errorCountAffectation > 0 ? resultsAffectation.filter(r => !r.success).map(r => r.error) : undefined
    });

  } catch (err) {
    // Annuler la transaction en cas d'erreur
    await new Promise((resolve) => {
      db.query('ROLLBACK', () => resolve());
    });

    console.error("Erreur globale:", err);
    res.status(500).json({ 
      success: false,
      message: "Erreur serveur lors de l'import",
      error: err.message 
    });
  }
};
