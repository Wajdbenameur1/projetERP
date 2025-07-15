import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ImportExcel = () => {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      alert('Choisissez un fichier Excel.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(
        'http://localhost:5000/api/employers/import-excel',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      alert(response.data.message || 'Import terminé.');
      fetchEmployers();
    } catch (error) {
      console.error('Erreur lors de l\'import :', error.response?.data || error);
      alert('Erreur lors de l\'import');
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer TOUS les employés ?')) {
      return;
    }

    try {
      const response = await axios.delete('http://localhost:5000/api/employers/delete-all');
      alert(response.data.message || 'Tous les employés ont été supprimés.');
      fetchEmployers();
    } catch (error) {
      console.error('Erreur lors de la suppression :', error.response?.data || error);
      alert('Erreur lors de la suppression');
    }
  };

  const fetchEmployers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/employers');
      setRows(response.data);
    } catch (error) {
      console.error('Erreur lors de la récupération des employés :', error);
    }
  };

  useEffect(() => {
    fetchEmployers();
  }, []);

  return (
    <div className="container" style={{ marginTop: '150px' }}>
      <h2>📁 Importer un fichier Excel Liste Employés</h2>
      <div className="mb-3">
        <input type="file" accept=".xlsx, .xls" onChange={handleFileChange} />
      </div>

      <button className="btn btn-success mb-2 me-2" onClick={handleUpload}>
        Importer
      </button>

      <button className="btn btn-danger mb-2 me-2" onClick={handleDeleteAll}>
        Supprimer tout
      </button>

      {rows.length > 0 && (
        <div className="table-responsive">
          <table className="table table-bordered">
            <thead className="table-primary">
              <tr>
                {Object.keys(rows[0])
                  .filter((key) => key !== 'id')
                  .map((key) => (
                    <th key={key}>{key}</th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx}>
                  {Object.entries(row)
                    .filter(([key]) => key !== 'id')
                    .map(([_, val], i) => (
                      <td key={i}>{val !== null ? val.toString() : ''}</td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ImportExcel;
