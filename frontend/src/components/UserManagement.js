import React, { useState, useEffect, useContext } from 'react';
import { Table, Button, Modal, Form, Alert, Card, OverlayTrigger, Tooltip } from 'react-bootstrap';
import axios from 'axios';
import { AuthContext } from './AuthContext';
import { useNavigate } from 'react-router-dom';
import './UserManagement.css';

const UserManagement = () => {
  const { isAdmin, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState({ email: '', password: '', nom: '', prenom: '', role: 'user' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin()) {
      navigate('/login');
    } else {
      fetchUsers();
    }
  }, [isAdmin, navigate]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/users', { timeout: 5000 });
      setUsers(response.data.users);
    } catch (err) {
      console.error('fetchUsers error:', err.message, err.code, err.response?.data);
      setError('Erreur lors du chargement des utilisateurs: ' + (err.message || 'Erreur inconnue'));
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (currentUser) {
        await axios.put(`http://localhost:5000/api/users/${currentUser.id}`, formData);
      } else {
        await axios.post('http://localhost:5000/api/users', formData);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      setError('Erreur lors de l\'opération');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (user = null) => {
    setCurrentUser(user);
    setFormData(user ? { email: user.email, nom: user.nom, prenom: user.prenom, role: user.role, password: '' } : { email: '', password: '', nom: '', prenom: '', role: 'user' });
    setShowModal(true);
  };

  const deleteUser = async (id) => {
    if (window.confirm('Confirmer la suppression de cet utilisateur ?')) {
      try {
        setLoading(true);
        await axios.delete(`http://localhost:5000/api/users/${id}`);
        fetchUsers();
      } catch (err) {
        setError('Erreur lors de la suppression');
      } finally {
        setLoading(false);
      }
    }
  };

  const blockUser = async (id, isBlocked) => {
    try {
      setLoading(true);
      await axios.put(`http://localhost:5000/api/users/${id}/${isBlocked ? 'unblock' : 'block'}`);
      fetchUsers();
    } catch (err) {
      setError('Erreur lors du blocage/déblocage');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="user-management-wrapper">
      <div className="user-management-container">
        {isAdmin() && (
          <Card className="user-management-card shadow-sm">
            <Card.Body>
              <Card.Title as="h1" className="text-center mb-3">Gestion des Utilisateurs</Card.Title>
              <Card.Text className="text-center">
                Administrez les comptes utilisateurs : ajoutez, modifiez, supprimez ou gérez les statuts de blocage.
              </Card.Text>
              <div className="text-center">
                <OverlayTrigger placement="top" overlay={<Tooltip>Ajouter un nouvel utilisateur</Tooltip>}>
                  <Button variant="primary" onClick={() => openModal()} disabled={loading}>
                    {loading ? 'Chargement...' : 'Ajouter un Utilisateur'}
                  </Button>
                </OverlayTrigger>
              </div>
            </Card.Body>
          </Card>
        )}
        {error && <Alert variant="danger" className="mt-3">{error}</Alert>}
        {loading && <div className="loading-spinner">Chargement...</div>}
        <Table responsive striped hover className="user-management-table mt-4">
          <thead>
            <tr>
              <th>ID</th>
              <th>Email</th>
              <th>Nom</th>
              <th>Prénom</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.email}</td>
                <td>{user.nom}</td>
                <td>{user.prenom}</td>
                <td>{user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}</td>
                <td>{user.is_blocked ? 'Bloqué' : 'Actif'}</td>
                <td className="action-buttons">
                  <OverlayTrigger placement="top" overlay={<Tooltip>Modifier l'utilisateur</Tooltip>}>
                    <Button
                      variant="info"
                      size="sm"
                      onClick={() => openModal(user)}
                      disabled={loading}
                      className="me-2"
                    >
                      Modifier
                    </Button>
                  </OverlayTrigger>
                  <OverlayTrigger placement="top" overlay={<Tooltip>Supprimer l'utilisateur</Tooltip>}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => deleteUser(user.id)}
                      disabled={loading}
                      className="me-2"
                    >
                      Supprimer
                    </Button>
                  </OverlayTrigger>
                  <OverlayTrigger placement="top" overlay={<Tooltip>{user.is_blocked ? 'Débloquer' : 'Bloquer'} l'utilisateur</Tooltip>}>
                    <Button
                      variant={user.is_blocked ? 'success' : 'warning'}
                      size="sm"
                      onClick={() => blockUser(user.id, user.is_blocked)}
                      disabled={loading}
                    >
                      {user.is_blocked ? 'Débloquer' : 'Bloquer'}
                    </Button>
                  </OverlayTrigger>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>

        <Modal show={showModal} onHide={() => setShowModal(false)} centered className="user-management-modal">
          <Modal.Header closeButton>
            <Modal.Title>{currentUser ? 'Modifier' : 'Ajouter'} un Utilisateur</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Entrez l'adresse email"
                />
              </Form.Group>
              {!currentUser && (
                <Form.Group className="mb-3">
                  <Form.Label>Mot de passe</Form.Label>
                  <Form.Control
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    placeholder="Entrez le mot de passe"
                  />
                </Form.Group>
              )}
              <Form.Group className="mb-3">
                <Form.Label>Nom</Form.Label>
                <Form.Control
                  name="nom"
                  value={formData.nom}
                  onChange={handleChange}
                  required
                  placeholder="Entrez le nom"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Prénom</Form.Label>
                <Form.Control
                  name="prenom"
                  value={formData.prenom}
                  onChange={handleChange}
                  required
                  placeholder="Entrez le prénom"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Rôle</Form.Label>
                <Form.Select name="role" value={formData.role} onChange={handleChange}>
                  <option value="user">Utilisateur</option>
                  <option value="admin">Administrateur</option>
                </Form.Select>
              </Form.Group>
              <Button variant="primary" type="submit" disabled={loading} className="w-100">
                {loading ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </Form>
          </Modal.Body>
        </Modal>
      </div>
    </div>
  );
};

export default UserManagement;