const Salaire = require('../model/salaire');

exports.addSalaire = (req, res) => {
  const data = req.body;

   Salaire.create(data, (err, result) => {
    if (err) {
      console.error('Erreur lors de l’ajout :', err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }

    res.status(201).json({ message: 'Salaire ajouté avec succès' });
  });
};
