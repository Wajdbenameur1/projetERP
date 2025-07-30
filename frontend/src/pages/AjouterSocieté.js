import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Form, Alert, Row, Col } from 'react-bootstrap';
import './Ajouter.css'; // Import the CSS file

const Ajouter = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nom: '',
    matriculeFiscal: '',
    adresse: '',
    numCnss: '',
    activite: '',
  });
  const [errors, setErrors] = useState({});
  const [submitStatus, setSubmitStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  // Validate form data
  const validateForm = () => {
    const newErrors = {};
    if (!formData.nom.trim()) newErrors.nom = 'Le nom de la société est requis.';
    if (!formData.matriculeFiscal.trim()) newErrors.matriculeFiscal = 'Le matricule fiscal est requis.';
    if (!formData.adresse.trim()) newErrors.adresse = 'L’adresse est requise.';
    if (!formData.numCnss.trim()) {
      newErrors.numCnss = 'Le numéro CNSS est requis.';
    } 
    if (!formData.activite.trim()) newErrors.activite = 'L’activité est requise.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/api/employers/add-soc', formData);
      setSubmitStatus({ type: 'success', message: 'Société ajoutée avec succès !' });
      setFormData({
        nom: '',
        matriculeFiscal: '',
        adresse: '',
        numCnss: '',
        activite: '',
      });
    } catch (err) {
      console.error('Erreur lors de l’ajout de la société:', err.message, err.response);
      setSubmitStatus({
        type: 'danger',
        message: `Erreur lors de l’ajout de la société: ${err.response?.data?.message || err.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  

  return (
    <Container className="py-4">
      <div className="ajouter-card">
        {submitStatus && (
          <Alert variant={submitStatus.type} className="mt-3">
            {submitStatus.message}
          </Alert>
        )}
        <Form onSubmit={handleSubmit}>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="nom">
                <Form.Label>Nom de la société</Form.Label>
                <Form.Control
                  type="text"
                  name="nom"
                  value={formData.nom}
                  onChange={handleChange}
                  isInvalid={!!errors.nom}
                  placeholder="Entrez le nom de la société"
                />
                <Form.Control.Feedback type="invalid">{errors.nom}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="matriculeFiscal">
                <Form.Label>Matricule Fiscal</Form.Label>
                <Form.Control
                  type="text"
                  name="matriculeFiscal"
                  value={formData.matriculeFiscal}
                  onChange={handleChange}
                  isInvalid={!!errors.matriculeFiscal}
                  placeholder="Ex: 139341/DAM/000"
                />
                <Form.Control.Feedback type="invalid">{errors.matriculeFiscal}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="adresse">
                <Form.Label>Adresse</Form.Label>
                <Form.Control
                  type="text"
                  name="adresse"
                  value={formData.adresse}
                  onChange={handleChange}
                  isInvalid={!!errors.adresse}
                  placeholder="Entrez l’adresse"
                />
                <Form.Control.Feedback type="invalid">{errors.adresse}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="numCnss">
                <Form.Label>Numéro CNSS</Form.Label>
                <Form.Control
                  type="text"
                  name="numCnss"
                  value={formData.numCnss}
                  onChange={handleChange}
                  isInvalid={!!errors.numCnss}
                  placeholder="Ex:"
                />
                <Form.Control.Feedback type="invalid">{errors.numCnss}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3" controlId="activite">
            <Form.Label>Activité</Form.Label>
            <Form.Control
              type="text"
              name="activite"
              value={formData.activite}
              onChange={handleChange}
              isInvalid={!!errors.activite}
              placeholder="Entrez l’activité de la société"
            />
            <Form.Control.Feedback type="invalid">{errors.activite}</Form.Control.Feedback>
          </Form.Group>
          <div className="d-flex justify-content-end gap-2">
          
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Enregistrement...' : 'Ajouter'}
            </Button>
          </div>
        </Form>
      </div>
    </Container>
  );
};

export default Ajouter;