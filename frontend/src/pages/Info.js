import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Table, Alert } from 'react-bootstrap';
import { FaTrash, FaEdit } from 'react-icons/fa';
import './Ajouter.css';

const Info = () => {
  const [societes, setSocietes] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    fetchSocietes();
  }, [navigate]);

  const fetchSocietes = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/employers/get-soc', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Erreur inconnue du serveur');
      }

      setSocietes(response.data.data);
      setErrorMessage('');
    } catch (error) {
      console.error('Erreur lors du chargement des sociétés :', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        setErrorMessage(`Erreur lors du chargement des sociétés : ${error.response?.data?.message || error.message}`);
        setSocietes([]);
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette société ?')) {
      try {
        await axios.delete(`http://localhost:5000/api/employers/delete-soc/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setSocietes((prev) => prev.filter((s) => s.id !== id));
        setErrorMessage('');
      } catch (error) {
        console.error('Erreur lors de la suppression :', error);
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
        } else {
          setErrorMessage(`Erreur lors de la suppression : ${error.response?.data?.message || error.message}`);
        }
      }
    }
  };

  const handleEdit = (id) => {
    navigate(`/modifier-soc/${id}`);
  };

  const handleNavigate = () => {
    navigate('/ajouter-soc');
  };

  return (
    <Container className="py-4">
      <div className="ajouter-card">
        <div className="d-flex justify-content-end mb-3">
          <Button variant="primary" onClick={handleNavigate}>
            Ajouter société
          </Button>
        </div>

        {errorMessage && (
          <Alert variant="danger" className="text-center">
            {errorMessage}
          </Alert>
        )}

        <div className="table-responsive">
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Matricule fiscale</th>
                <th>Adresse</th>
                <th>Numcnss</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {societes.length > 0 ? (
                societes.map((societe) => (
                  <tr key={societe.id}>
                    <td>{societe.nom || 'N/A'}</td>
                    <td>{societe.matriculeFiscal || 'N/A'}</td>
                    <td>{societe.adresse || 'N/A'}</td>
                    <td>{societe.numCnss || 'N/A'}</td>
                    <td>
                      <Button
                        variant="warning"
                        className="me-2"
                        title="Modifier"
                        onClick={() => handleEdit(societe.id)}
                      >
                        <FaEdit />
                      </Button>
                      <Button
                        variant="danger"
                        title="Supprimer"
                        onClick={() => handleDelete(societe.id)}
                      >
                        <FaTrash />
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center">
                    Aucune société disponible.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      </div>
    </Container>
  );
};

export default Info;