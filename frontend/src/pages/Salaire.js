import React, { useState } from 'react';
import axios from 'axios';

const months = [
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'
];

const Salaire = () => {
  const [files, setFiles] = useState({});
  const [importedRows, setImportedRows] = useState([]);

  const handleFileChange = (month, e) => {
    setFiles({ ...files, [month]: e.target.files[0] });
  };

  const handleUpload = async (month) => {
    const file = files[month];
    if (!file) {
      alert(`Choisissez un fichier pour ${month}`);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('mois', month);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/salaires/import-excel',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      alert(response.data.message || `Import ${month} terminé`);
      setImportedRows(response.data.salaires || []);

    } catch (error) {
      console.error('Erreur import:', error.response?.data || error);
      alert('Erreur lors de l\'import');
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h2 style={styles.title}>📁 Importer salaires par mois</h2>

        <div style={styles.grid}>
          {months.map((month) => (
            <div key={month} style={styles.card}>
              <label style={styles.label}>
                {month.charAt(0).toUpperCase() + month.slice(1)}
              </label>
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={(e) => handleFileChange(month, e)}
                style={styles.inputFile}
              />
              <button style={styles.button} onClick={() => handleUpload(month)}>
                Importer
              </button>
            </div>
          ))}
        </div>

        {importedRows.length > 0 && (
          <div className="table-responsive" style={{ marginTop: 40 }}>
            <h3 style={styles.subTitle}>✅ Données importées</h3>
            <table style={styles.table}>
              <thead>
                <tr>
                  {Object.keys(importedRows[0]).map((key) => (
                    <th key={key} style={styles.th}>{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {importedRows.map((row, idx) => (
                  <tr key={idx}>
                    {Object.values(row).map((val, i) => (
                      <td key={i} style={styles.td}>{val !== null ? val.toString() : ''}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  page: {
    padding: '50px 20px',
    background: '#f0f4f8',
    minHeight: '100vh',
  },
  container: {
    maxWidth: 1000,
    margin: '0 auto',
    background: '#fff',
    borderRadius: 12,
    padding: 40,
    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
  },
  title: {
    textAlign: 'center',
    marginBottom: 30,
    fontSize: 28,
    color: '#333',
  },
  subTitle: {
    marginBottom: 15,
    fontSize: 20,
    color: '#444',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 20,
  },
  card: {
    background: '#f9fafb',
    borderRadius: 8,
    padding: 20,
    boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  label: {
    fontWeight: 600,
    marginBottom: 5,
    color: '#333',
  },
  inputFile: {
    padding: '8px 12px',
    border: '1px solid #ddd',
    borderRadius: 6,
    fontSize: 14,
  },
  button: {
    backgroundColor: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '10px 15px',
    fontSize: 14,
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'background 0.3s',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    background: '#4f46e5',
    color: '#fff',
    padding: '10px',
    textAlign: 'left',
  },
  td: {
    borderBottom: '1px solid #ddd',
    padding: '8px',
  },
};

export default Salaire;
