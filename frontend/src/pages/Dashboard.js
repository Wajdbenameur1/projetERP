import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaEdit, FaTrash } from 'react-icons/fa';

const Dashboard = () => {
  const navigate = useNavigate();
  const [employes, setEmployes] = useState([]);

  useEffect(() => {
    const fetchEmployes = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/employers/all');
        setEmployes(response.data);
      } catch (error) {
        console.error('Erreur lors de la récupération des employés:', error);
      }
    };

    fetchEmployes();
  }, []);

  const handleAddEmployer = () => {
    navigate('/add-employer');
  };

  const handleEdit = (id) => {
    navigate(`/edit-employer/${id}`);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) {
      try {
        await axios.delete(`http://localhost:5000/api/employers/${id}`);
        // MAJ liste après suppression
        setEmployes((prev) => prev.filter((emp) => emp.id !== id));
      } catch (error) {
        console.error('Erreur lors de la suppression :', error);
      }
    }
  };

  return (
    <div className="container" style={{ marginTop: '100px', padding: '20px' }}>
      <h2 className="mb-4">📋 Liste des Employés</h2>

      <div className="table-responsive">
        <table className="table table-hover table-bordered">
          <thead className="table-primary">
            <tr>
              <th>Nom</th>
              <th>Prénom</th>
              <th>Matricule</th>
              <th>CIN</th>
              <th>NCNSS</th>
              <th>Société</th>
              <th>Régime</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {employes.length > 0 ? (
              employes.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.nom}</td>
                  <td>{emp.prenom}</td>
                  <td>{emp.matricule}</td>
                  <td>{emp.cin}</td>
                  <td>{emp.numcnss}</td>
                  <td>{emp.societe}</td>
                  <td>{emp.regime}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary me-2"
                      onClick={() => handleEdit(emp.id)}
                    >
                      <FaEdit />
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDelete(emp.id)}
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="text-center">Aucun employé trouvé.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          position: 'fixed',
          right: '20px',
          bottom: '20px',
        }}
      >
        <button
          type="button"
          className="btn btn-primary shadow"
          onClick={handleAddEmployer}
        >
          ➕ Ajouter un Employé
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
