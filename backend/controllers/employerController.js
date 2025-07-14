const Employer = require('../model/Employer');
const db = require('../db');
exports.addEmployer = (req, res) => {
  const data = req.body;

  Employer.create(data, (err, result) => {
    if (err) {
      console.error('Erreur lors de l’ajout Employé :', err);

      // 🟥 Vérifier doublon matricule
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'Le matricule existe déjà.' });
      }

      return res.status(500).json({ message: 'Erreur serveur (Employé)' });
    }

    const employeId = result.insertId;

    SalaireBrut.create(employeId, (err2) => {
      if (err2) {
        console.error('Erreur lors de l’ajout SalaireBrut :', err2);
        return res.status(500).json({ message: 'Erreur serveur (Salaire)' });
      }

      res.status(201).json({ message: 'Employé et SalaireBrut ajoutés avec succès !' });
    });
  });
};
exports.getAllEmployers = (req, res) => {
  Employer.getAll((err, results) => {
    if (err) {
      console.error('Erreur lors de la récupération :', err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }

    res.status(200).json(results);
  });
};
exports.deleteEmployer = (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM employes WHERE id = ?';
  // utilise db directement → donc il faut require db !
  const db = require('../db'); // ⚠️ AJOUTE CECI

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error('Erreur suppression employé :', err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    res.status(200).json({ message: 'Employé supprimé avec succès' });
  });
};
exports.getEmployerById = (req, res) => {
  const id = req.params.id;
  db.query('SELECT * FROM employes WHERE id = ?', [id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur' });
    if (results.length === 0) return res.status(404).json({ message: 'Employé non trouvé' });
    res.status(200).json(results[0]);
  });
};
exports.updateEmployer = (req, res) => {
  const id = req.params.id;
  const data = req.body;

  const sql = `
    UPDATE employes SET
      numcnss = ?,
      societe = ?,
      nom = ?,
      prenom = ?,
      matricule = ?,
      cin = ?,
      num_securite_sociale = ?,
      regime = ?
    WHERE id = ?
  `;

  const values = [
    data.numcnss,
    data.societe,
    data.nom,
    data.prenom,
    data.matricule,
    data.cin,
    data.num_securite_sociale,
    data.regime,
    id
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      console.error(err);
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'Matricule déjà existant.' });
      }
      return res.status(500).json({ message: 'Erreur serveur' });
    }

    res.status(200).json({ message: 'Employé mis à jour' });
  });
};
