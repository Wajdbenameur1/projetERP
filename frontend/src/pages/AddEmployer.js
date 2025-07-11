import React, { useState } from 'react';

const AddEmployer = () => {
  const [formData, setFormData] = useState({
    ncnss: '',
    company: '',
    nom: '',
    prenom: '',
    matricule: '',
    cin: '',
    secSocial: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Employer ajouté :', formData);
    setFormData({
      ncnss: '',
      company: '',
      nom: '',
      prenom: '',
      matricule: '',
      cin: '',
      secSocial: '',
    });
  };

  return (
    <div className="container">
      <div style={{ marginTop: '170px',padding:'20px' }}> {/* 👉 Espace en haut */}
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6">
            <label htmlFor="ncnss" className="form-label">N° CNSS</label>
            <input
              type="text"
              className="form-control"
              id="ncnss"
              name="ncnss"
              value={formData.ncnss}
              onChange={handleChange}
              placeholder="Ex: 12345678"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="company" className="form-label">Société</label>
            <input
              type="text"
              className="form-control"
              id="company"
              name="company"
              value={formData.company}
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
            <label htmlFor="secSocial" className="form-label">N° Sécurité Sociale</label>
            <input
              type="text"
              className="form-control"
              id="secSocial"
              name="secSocial"
              value={formData.secSocial}
              onChange={handleChange}
              placeholder="Ex: 123-45-6789"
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
