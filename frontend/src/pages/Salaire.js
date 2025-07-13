import React, { useState } from 'react';

const Salaire = () => {
  const [employes, setEmployes] = useState([
    { id: 1, matricule: 'EMP001' },
    { id: 2, matricule: 'EMP002' },
    { id: 3, matricule: 'EMP003' },
  ]);

  const [selectedMatricule, setSelectedMatricule] = useState('');
  const [salaires, setSalaires] = useState({
    juin: '',
    juillet: '',
    aout: '',
    septembre: '',
    octobre: '',
    novembre: '',
    decembre: '',
    janvier: '',
    fevrier: '',
    mars: '',
    avril: '',
    mai: '',
  });

  const handleSelectChange = (e) => setSelectedMatricule(e.target.value);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSalaires((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataToSend = { matricule: selectedMatricule, salaires };
    console.log('Données soumises :', dataToSend);
    // POST vers backend ici
  };

  return (
    <div style={{ marginTop: '170px', padding: '20px' }}>
    <div style={styles.container}>
      <h2 style={styles.title}>Formulaire de saisie des salaires</h2>

      <form onSubmit={handleSubmit} style={styles.form}>
        <label style={styles.label}>
          Sélectionner matricule employé :
          <select
            value={selectedMatricule}
            onChange={handleSelectChange}
            required
            style={styles.select}
          >
            <option value="">-- Choisir un matricule --</option>
            {employes.map((emp) => (
              <option key={emp.id} value={emp.matricule}>
                {emp.matricule}
              </option>
            ))}
          </select>
        </label>

        <div style={styles.inputsGrid}>
          {Object.keys(salaires).map((mois) => (
            <label key={mois} style={styles.labelInput}>
              {mois.charAt(0).toUpperCase() + mois.slice(1)} :
              <input
                type="number"
                name={mois}
                value={salaires[mois]}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                required
                style={styles.input}
                placeholder="0.00"
              />
            </label>
          ))}
        </div>

        <button type="submit" style={styles.button}>
          Enregistrer
        </button>
      </form>
    </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: 600,
    margin: '40px auto',
    padding: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    boxShadow: '0 6px 15px rgba(0,0,0,0.1)',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  title: {
    textAlign: 'center',
    marginBottom: 25,
    color: '#333',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  label: {
    fontWeight: 600,
    color: '#444',
    display: 'flex',
    flexDirection: 'column',
    fontSize: 16,
  },
  select: {
    marginTop: 8,
    padding: '8px 12px',
    fontSize: 16,
    borderRadius: 6,
    border: '1px solid #ccc',
    transition: 'border-color 0.3s',
  },
  inputsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: 15,
  },
  labelInput: {
    display: 'flex',
    flexDirection: 'column',
    fontWeight: 500,
    color: '#555',
    fontSize: 14,
  },
  input: {
    marginTop: 6,
    padding: '8px 10px',
    fontSize: 16,
    borderRadius: 6,
    border: '1px solid #ccc',
    transition: 'border-color 0.3s, box-shadow 0.3s',
  },
  button: {
    marginTop: 10,
    padding: '12px',
    fontSize: 18,
    backgroundColor: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 'bold',
    boxShadow: '0 4px 10px rgba(79, 70, 229, 0.5)',
    transition: 'background-color 0.3s, box-shadow 0.3s',
  },
};

export default Salaire;
