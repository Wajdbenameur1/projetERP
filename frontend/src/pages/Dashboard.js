import React from 'react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();

  const handleAddEmployer = () => {
    navigate('/add-employer'); // redirige vers la page d'ajout
  };

  return (
    <div
      className="container"
      style={{
        minHeight: '50vh',
        position: 'relative',
      }}
    >

      {/* Ton contenu principal */}

      {/* Bouton fixé en bas à droite */}
      <div
        style={{
          position: 'fixed',
          right: '20px',
          bottom: '20px',
        }}
      >
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleAddEmployer}
        >
          Ajouter un Employé
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
