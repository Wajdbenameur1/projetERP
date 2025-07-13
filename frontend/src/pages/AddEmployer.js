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
    regime: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    if (['numcnss', 'societe', 'cin'].includes(name)) {
      newValue = newValue.replace(/\D/g, '');
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: newValue };

      // Générer auto le numéro de sécurité sociale
      if (name === 'numcnss' || name === 'societe') {
        if (updated.numcnss.length === 8 && updated.societe.length === 2) {
          updated.num_securite_sociale = `${updated.numcnss}${updated.societe}`;
        } else {
          updated.num_securite_sociale = '';
        }
      }

      return updated;
    });

    // Effacer l'erreur de ce champ
    setErrors((prev) => ({ ...prev, [name]: false }));
    // Réinitialiser une éventuelle erreur serveur
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (formData.numcnss.length !== 8) newErrors.numcnss = true;
    if (formData.societe.length !== 2) newErrors.societe = true;
    if (formData.cin.length !== 7) newErrors.cin = true;
    if (formData.num_securite_sociale.length !== 10) newErrors.num_securite_sociale = true;

    ['nom', 'prenom', 'matricule', 'regime'].forEach((field) => {
      if (formData[field].trim() === '') newErrors[field] = true;
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      alert('Veuillez corriger les champs en rouge.');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/employers/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Employé ajouté :', data);
        alert('Employé ajouté avec succès !');

        setFormData({
          numcnss: '',
          societe: '',
          nom: '',
          prenom: '',
          matricule: '',
          cin: '',
          num_securite_sociale: '',
          regime: '',
        });
        setErrors({});
        setServerError('');
      } else {
        const errorData = await response.json();

        // Vérifie si le serveur renvoie une erreur sur le matricule
        if (errorData.message && errorData.message.toLowerCase().includes('matricule')) {
          setErrors((prev) => ({ ...prev, matricule: true }));
          setServerError(errorData.message);
          alert(errorData.message);
        } else {
          alert('Erreur lors de l\'ajout : ' + (errorData.message || 'Erreur serveur'));
        }
      }
    } catch (error) {
      console.error('❌ Erreur réseau :', error);
      alert('Erreur réseau : impossible de joindre le serveur.');
    }
  };

  return (
    <div className="container">
      <div style={{ marginTop: '170px', padding: '20px' }}>
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6">
            <label htmlFor="numcnss" className="form-label">N° CNSS (8 chiffres)</label>
            <input
              type="text"
              className={`form-control ${errors.numcnss ? 'is-invalid' : ''}`}
              id="numcnss"
              name="numcnss"
              value={formData.numcnss}
              onChange={handleChange}
              placeholder="Ex: 12345678"
              maxLength={8}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="societe" className="form-label">Société (2 chiffres)</label>
            <input
              type="text"
              className={`form-control ${errors.societe ? 'is-invalid' : ''}`}
              id="societe"
              name="societe"
              value={formData.societe}
              onChange={handleChange}
              placeholder="Ex: 01"
              maxLength={2}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="nom" className="form-label">Nom</label>
            <input
              type="text"
              className={`form-control ${errors.nom ? 'is-invalid' : ''}`}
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
              className={`form-control ${errors.prenom ? 'is-invalid' : ''}`}
              id="prenom"
              name="prenom"
              value={formData.prenom}
              onChange={handleChange}
              placeholder="Prénom"
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="matricule" className="form-label">Matricule (Unique)</label>
            <input
              type="text"
              className={`form-control ${errors.matricule ? 'is-invalid' : ''}`}
              id="matricule"
              name="matricule"
              value={formData.matricule}
              onChange={handleChange}
              placeholder="Ex: MAT123"
            />
            {serverError && <div className="text-danger mt-1">{serverError}</div>}
          </div>

          <div className="col-md-6">
            <label htmlFor="cin" className="form-label">N° CIN (7 chiffres)</label>
            <input
              type="text"
              className={`form-control ${errors.cin ? 'is-invalid' : ''}`}
              id="cin"
              name="cin"
              value={formData.cin}
              onChange={handleChange}
              placeholder="Ex: 0123456"
              maxLength={7}
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="num_securite_sociale" className="form-label">N° Sécurité Sociale (auto)</label>
            <input
              type="text"
              className={`form-control ${errors.num_securite_sociale ? 'is-invalid' : ''}`}
              id="num_securite_sociale"
              name="num_securite_sociale"
              value={formData.num_securite_sociale}
              placeholder="Auto : CNSS + Société"
              readOnly
            />
          </div>

          <div className="col-md-6">
            <label htmlFor="regime" className="form-label">Régime</label>
            <input
              type="text"
              className={`form-control ${errors.regime ? 'is-invalid' : ''}`}
              id="regime"
              name="regime"
              value={formData.regime}
              onChange={handleChange}
              placeholder="Ex: Karama"
            />
          </div>

          <div className="col-12">
            <button type="submit" className="btn btn-primary">
              Ajouter Employé
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEmployer;
