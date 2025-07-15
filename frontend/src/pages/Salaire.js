import React, { useState } from 'react';
import axios from 'axios';

const months = [
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'
];

const Salaire = () => {
  const [files, setFiles] = useState({});
  const [importMessage, setImportMessage] = useState('');
  const [loadingMonth, setLoadingMonth] = useState(null);

  const handleFileChange = (month, e) => {
    setFiles({ ...files, [month]: e.target.files[0] });
    setImportMessage('');
  };

  const handleUpload = async (month) => {
    const file = files[month];
    if (!file) {
      alert(`Choisissez un fichier pour ${month}`);
      return;
    }

    setLoadingMonth(month);
    setImportMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('mois', month);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/employers/import-excel-mois',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      setImportMessage(response.data.message);
    } catch (error) {
      console.error('Erreur import:', error.response?.data || error);
      alert('Erreur lors de l\'import');
      setImportMessage('');
    } finally {
      setLoadingMonth(null);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '50px auto', padding: 20 }}>
      <h2 style={{ textAlign: 'center', marginBottom: 40 }}>📁 Import Salaire Mensuel</h2>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 30
      }}>
        {months.map((month) => {
          const fileName = files[month]?.name || '';
          const isLoading = loadingMonth === month;
          return (
            <div
              key={month}
              style={{
                border: '1px solid #e0e0e0',
                padding: 20,
                borderRadius: 12,
                textAlign: 'center',
                boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
                transition: 'transform 0.2s',
                backgroundColor: '#fff'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <label style={{
                display: 'block',
                fontWeight: 'bold',
                textTransform: 'capitalize',
                fontSize: 18,
                marginBottom: 15
              }}>{month}</label>
              <input
                type="file"
                onChange={(e) => handleFileChange(month, e)}
                accept=".xlsx,.xls"
                style={{
                  display: 'block',
                  margin: '0 auto 10px auto',
                  cursor: 'pointer'
                }}
              />
              {fileName && (
                <div style={{
                  fontSize: 12,
                  color: '#555',
                  marginBottom: 15,
                  wordBreak: 'break-all'
                }}>
                  📄 {fileName}
                </div>
              )}
              <button
                onClick={() => handleUpload(month)}
                disabled={!files[month] || isLoading}
                style={{
                  padding: '10px 20px',
                  backgroundColor: files[month] && !isLoading ? '#4CAF50' : '#ccc',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: files[month] && !isLoading ? 'pointer' : 'not-allowed',
                  width: '100%',
                  fontSize: 14,
                  transition: 'background-color 0.2s'
                }}
              >
                {isLoading ? 'Import en cours...' : 'Importer'}
              </button>
            </div>
          );
        })}
      </div>

      {importMessage && (
        <p style={{
          marginTop: 40,
          color: '#2E7D32',
          fontWeight: 'bold',
          textAlign: 'center',
          fontSize: 16
        }}>
          ✅ {importMessage}
        </p>
      )}
    </div>
  );
};

export default Salaire;
