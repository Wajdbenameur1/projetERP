import React, { useState } from 'react';

const AddEmployer = () => {
  const [formData, setFormData] = useState({
    numcnss: '',
    societe: '',
    nom: '',
    prenom: '',
    matricule: '',
    cin: '',
    num_securite_sociale: '',
    regime:'',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    const response = await fetch('http://localhost:5000/api/employers/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('Employé ajouté avec succès:', data);
      alert('Employé ajouté avec succès !');

      // Réinitialiser le formulaire
      setFormData({
        numcnss: '',
        societe: '',
        nom: '',
        prenom: '',
        matricule: '',
        cin: '',
        num_securite_sociale: '',
        regime:'',
      });
    } else {
      const errorData = await response.json();
      alert('Erreur lors de l\'ajout : ' + (errorData.message || 'Erreur serveur'));
    }
  } catch (error) {
    console.error('Erreur réseau:', error);
    alert('Erreur réseau : impossible de joindre le serveur.');
  }
};


  return (
    <div className="container">
      <div style={{ marginTop: '170px',padding:'20px' }}> {/* 👉 Espace en haut */}
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6">
            <label htmlFor="numcnss" className="form-label">N° CNSS</label>
            <input
              type="text"
              className="form-control"
              id="numcnss"
              name="numcnss"
              value={formData.numcnss}
              onChange={handleChange}
              placeholder="Ex: 12345678"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="societe" className="form-label">Société</label>
            <input
              type="text"
              className="form-control"
              id="societe"
              name="societe"
              value={formData.societe}
              onChange={handleChange}
              placeholder="Ex: Nom Société"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="nom" className="form-label">Nom</label>
            <input
              type="text"
              className="form-control"
              id="nom"
              name="nom"
              value={formData.nom}
              onChange={handleChange}
              placeholder="Nom"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="prenom" className="form-label">Prénom</label>
            <input
              type="text"
              className="form-control"
              id="prenom"
              name="prenom"
              value={formData.prenom}
              onChange={handleChange}
              placeholder="Prénom"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="matricule" className="form-label">Matricule</label>
            <input
              type="text"
              className="form-control"
              id="matricule"
              name="matricule"
              value={formData.matricule}
              onChange={handleChange}
              placeholder="Ex: MAT123"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="cin" className="form-label">N° CIN</label>
            <input
              type="text"
              className="form-control"
              id="cin"
              name="cin"
              value={formData.cin}
              onChange={handleChange}
              placeholder="Ex: 01234567"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="num_securite_sociale" className="form-label">N° Sécurité Sociale</label>
            <input
              type="text"
              className="form-control"
              id="num_securite_sociale"
              name="num_securite_sociale"
              value={formData.num_securite_sociale}
              onChange={handleChange}
              placeholder="Ex: 123-45-6789"
            />
          </div>
          

          <div className="col-md-6">
              <label htmlFor="regime" className="form-label">Régime</label>
              <input
              type="text"
              className="form-control"
              id="regime"
              name="regime"
              value={formData.regime}
              onChange={handleChange}
              placeholder="Ex:Karama"
             />
            </div>


          <div className="col-12">
            <button type="submit" className="btn btn-primary">
              Ajouter Employée
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEmployer;
