const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

exports.register = async (req, res) => {
  const { email, password, nom, prenom } = req.body;

  if (!email || !password || !nom || !prenom) {
    console.log('Missing required fields:', { email, password, nom, prenom });
    return res.status(400).json({ success: false, message: 'Email, mot de passe, nom et prénom requis' });
  }

  try {
    console.log('Checking if user exists:', email);
    const checkUserSql = 'SELECT * FROM users WHERE email = ?';
    db.query(checkUserSql, [email], async (err, results) => {
      if (err) {
        console.error('Database error during user check:', err);
        return res.status(500).json({ success: false, message: 'Erreur serveur' });
      }

      if (results.length > 0) {
        console.log('Duplicate email:', email);
        return res.status(409).json({ success: false, message: 'Email déjà utilisé' });
      }

      console.log('Hashing password for:', email);
      const hashedPassword = await bcrypt.hash(password, 10);

      const insertSql = 'INSERT INTO users (email, password, nom, prenom) VALUES (?, ?, ?, ?)';
      db.query(insertSql, [email, hashedPassword, nom, prenom], (err, result) => {
        if (err) {
          console.error('Database error during registration:', err);
          return res.status(500).json({ success: false, message: 'Erreur serveur' });
        }

        console.log('User registered, generating token:', email);
        const token = jwt.sign(
          { id: result.insertId, email, nom, prenom, role: 'user' },
          JWT_SECRET,
          { expiresIn: '1h' }
        );

        res.status(201).json({
          success: true,
          message: 'Utilisateur créé avec succès',
          token: token
        });
      });
    });
  } catch (err) {
    console.error('Unexpected error during registration:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    console.log('Missing email or password for login:', { email, password });
    return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
  }

  try {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.query(sql, [email], async (err, results) => {
      if (err) {
        console.error('Database error during login:', err);
        return res.status(500).json({ success: false, message: 'Erreur serveur' });
      }

      if (results.length === 0) {
        console.log('No user found for email:', email);
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
      }

      const user = results[0];
      console.log('User found, checking password:', email);
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        console.log('Incorrect password for:', email);
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
      }

      console.log('Login successful, generating token for:', email);
      const token = jwt.sign(
        { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role || 'user' },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.json({
        success: true,
        token: token,
        message: 'Connexion réussie'
      });
    });
  } catch (err) {
    console.error('Unexpected error during login:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};