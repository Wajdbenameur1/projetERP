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
      const response = await axios.delete('http://localhost:5000/api/employers/delete-allEmployees');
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
    <div className="container py-5" style={{ maxWidth: '900px' }}>
      <div className="card shadow p-4">
        <h2 className="mb-4 text-primary">
          📁 Importer une liste d'employés
        </h2>

        <div className="mb-3">
          <label htmlFor="excelFile" className="form-label">
            Sélectionnez votre fichier Excel
          </label>
          <input
            id="excelFile"
            type="file"
            accept=".xlsx, .xls"
            className="form-control"
            onChange={handleFileChange}
          />
        </div>

        <div className="d-flex gap-3 mb-4">
          <button className="btn btn-primary" onClick={handleUpload}>
            📤 Importer
          </button>

          <button className="btn btn-outline-danger" onClick={handleDeleteAll}>
            🗑️ Supprimer tout
          </button>
        </div>

        {rows.length > 0 && (
          <div className="table-responsive">
            <table className="table table-hover table-bordered align-middle">
              <thead className="table-dark">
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
    </div>
  );
};

export default ImportExcel;
