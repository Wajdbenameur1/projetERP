import React, { useState } from 'react';

const CarsDash = () => {
  const [formData, setFormData] = useState({
    marque: '',
    modele: '',
    annee: '',
    immatriculation: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Nouvelle voiture :', formData);
    // 👉 Ici tu peux faire un fetch / axios pour envoyer à ton backend
    // Exemple : axios.post('/api/cars', formData)

    // Optionnel : réinitialiser le formulaire
    setFormData({
      marque: '',
      modele: '',
      annee: '',
      immatriculation: '',
    });
  };

  return (
    <div className="container mt-4">
      <h1>Gestion Voiture</h1>
      <p>Bienvenue sur la page de gestion des voitures 🚗</p>

      <form onSubmit={handleSubmit} className="mt-4">
        <div className="mb-3">
          <label htmlFor="marque" className="form-label">Marque</label>
          <input
            type="text"
            id="marque"
            name="marque"
            className="form-control"
            value={formData.marque}
            onChange={handleChange}
            placeholder="Ex: Toyota"
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="modele" className="form-label">Modèle</label>
          <input
            type="text"
            id="modele"
            name="modele"
            className="form-control"
            value={formData.modele}
            onChange={handleChange}
            placeholder="Ex: Corolla"
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="annee" className="form-label">Année</label>
          <input
            type="number"
            id="annee"
            name="annee"
            className="form-control"
            value={formData.annee}
            onChange={handleChange}
            placeholder="Ex: 2022"
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="immatriculation" className="form-label">Immatriculation</label>
          <input
            type="text"
            id="immatriculation"
            name="immatriculation"
            className="form-control"
            value={formData.immatriculation}
            onChange={handleChange}
            placeholder="Ex: 123-TN-4567"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary">Ajouter Voiture</button>
      </form>
    </div>
  );
};

export default CarsDash;
