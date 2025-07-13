const Employer = require('../model/Employer');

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
