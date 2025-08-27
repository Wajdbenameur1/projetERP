const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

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

      if (user.is_blocked) {
        return res.status(403).json({ success: false, message: 'Votre compte est bloqué' });
      }

      console.log('User found, checking password:', email);
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        console.log('Incorrect password for:', email);
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
      }

      console.log('Login successful, generating token for:', email);
      const token = jwt.sign(
        { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role },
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