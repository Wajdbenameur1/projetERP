// controllers/employerController.js
const Employer = require('../model/Employer');

exports.addEmployer = (req, res) => {
  const data = req.body;

  Employer.create(data, (err, result) => {
    if (err) {
      console.error('Erreur lors de l’ajout :', err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }

    res.status(201).json({ message: 'Employé ajouté avec succès' });
  });
};
