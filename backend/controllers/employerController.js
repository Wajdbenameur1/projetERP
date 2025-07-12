const Employer = require('../model/Employer');
const SalaireBrut = require('../model/salaire');

exports.addEmployer = (req, res) => {
  const data = req.body;

  Employer.create(data, (err, result) => {
    if (err) {
      console.error('Erreur lors de l’ajout Employé :', err);
      return res.status(500).json({ message: 'Erreur serveur (Employé)' });
    }

    const employeId = result.insertId;
    console.log('ID nouvel employé =', employeId); // ➜ AJOUTE ÇA pour vérifier


    SalaireBrut.create(employeId, (err2) => {
      if (err2) {
        console.error('Erreur lors de l’ajout SalaireBrut :', err2);
        return res.status(500).json({ message: 'Erreur serveur (Salaire)' });
      }

      res.status(201).json({ message: 'Employé et SalaireBrut ajoutés avec succès !' });
    });
  });
};
