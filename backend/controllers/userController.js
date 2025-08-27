const db = require('../db');
const bcrypt = require('bcryptjs');

exports.getAllUsers = (req, res) => {
  const sql = 'SELECT id, email, nom, prenom, role, is_blocked FROM users';
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching users:', err);
      return res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
    res.json({ success: true, users: results });
  });
};

exports.createUser = async (req, res) => {
  const { email, password, nom, prenom, role = 'user' } = req.body;

  if (!email || !password || !nom || !prenom) {
    return res.status(400).json({ success: false, message: 'Champs requis manquants' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = 'INSERT INTO users (email, password, nom, prenom, role, is_blocked) VALUES (?, ?, ?, ?, ?, 0)';
    db.query(sql, [email, hashedPassword, nom, prenom, role], (err, result) => {
      if (err) {
        console.error('Error creating user:', err);
        return res.status(500).json({ success: false, message: 'Erreur serveur' });
      }
      res.status(201).json({ success: true, message: 'Utilisateur créé' });
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const { email, nom, prenom, role, password } = req.body;

  let sql = 'UPDATE users SET email = ?, nom = ?, prenom = ?, role = ?';
  const params = [email, nom, prenom, role];

  if (password) {
    const hashedPassword = await bcrypt.hash(password, 10);
    sql += ', password = ?';
    params.push(hashedPassword);
  }

  sql += ' WHERE id = ?';
  params.push(id);

  db.query(sql, params, (err) => {
    if (err) {
      console.error('Error updating user:', err);
      return res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
    res.json({ success: true, message: 'Utilisateur mis à jour' });
  });
};

exports.deleteUser = (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM users WHERE id = ?';
  db.query(sql, [id], (err) => {
    if (err) {
      console.error('Error deleting user:', err);
      return res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
    res.json({ success: true, message: 'Utilisateur supprimé' });
  });
};

exports.blockUser = (req, res) => {
  const { id } = req.params;
  const sql = 'UPDATE users SET is_blocked = 1 WHERE id = ?';
  db.query(sql, [id], (err) => {
    if (err) {
      console.error('Error blocking user:', err);
      return res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
    res.json({ success: true, message: 'Utilisateur bloqué' });
  });
};

exports.unblockUser = (req, res) => {
  const { id } = req.params;
  const sql = 'UPDATE users SET is_blocked = 0 WHERE id = ?';
  db.query(sql, [id], (err) => {
    if (err) {
      console.error('Error unblocking user:', err);
      return res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
    res.json({ success: true, message: 'Utilisateur débloqué' });
  });
};