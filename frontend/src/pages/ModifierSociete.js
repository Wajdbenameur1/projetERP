import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Container, Form, Alert, Row, Col, ListGroup } from 'react-bootstrap';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Ajouter.css';

// 🛠️ Import des images pour l'icône du marker
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// 📌 Définition de l'icône personnalisée
const defaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const ModifierSociete = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [formData, setFormData] = useState({
    nom: '',
    matriculeFiscal: '',
    adresse: '',
    numCnss: '',
    activite: '',
    coordinates: { lat: 36.8065, lng: 10.1815 },
  });
  const [errors, setErrors] = useState({});
  const [submitStatus, setSubmitStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [mapCenter, setMapCenter] = useState({ lat: 36.8065, lng: 10.1815 });
  const [markerPosition, setMarkerPosition] = useState({ lat: 36.8065, lng: 10.1815 });
  const inputRef = useRef(null);

  // 📌 Récupérer les détails de la société
  useEffect(() => {
    console.log('URL Parameter ID:', id);
    if (!id || id === '0') {
      setSubmitStatus({
        type: 'danger',
        message: 'ID de la société invalide ou manquant dans l’URL.',
      });
      setLoading(false);
      return;
    }

    const fetchSociete = async () => {
      try {
        console.log(`Fetching data for Société ID: ${id}`);
        const response = await axios.get(`http://localhost:5000/api/employers/get-soc/${id}`);
        console.log('API Response:', response.data);
        const { nom, matriculeFiscal, adresse, numCnss, activite, lat, lng } = response.data;
        if (!nom && !matriculeFiscal && !adresse && !numCnss && !activite) {
          throw new Error('Les données de la société sont vides ou incomplètes.');
        }
        const newFormData = {
          nom: nom || '',
          matriculeFiscal: matriculeFiscal || '',
          adresse: adresse || '',
          numCnss: numCnss || '',
          activite: activite || '',
          coordinates: { lat: lat || 36.8065, lng: lng || 10.1815 },
        };
        setFormData(newFormData);
        console.log('Updated formData:', newFormData);
        setMapCenter({ lat: lat || 36.8065, lng: lng || 10.1815 });
        setMarkerPosition({ lat: lat || 36.8065, lng: lng || 10.1815 });
        setSubmitStatus(null);
      } catch (err) {
        console.error('Erreur lors de la récupération de la société:', err);
        setSubmitStatus({
          type: 'danger',
          message: `Impossible de charger les données de la société: ${err.response?.data?.message || err.message}`,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchSociete();
  }, [id]);

  // 📌 Récupérer l'adresse à partir des coordonnées
  const getAddressFromCoordinates = async (lat, lon) => {
    try {
      const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
        params: {
          lat,
          lon,
          format: 'json',
        },
        headers: {
          'User-Agent': 'projetERP/1.0 (your-email@example.com)',
        },
      });
      return response.data.display_name || '';
    } catch (error) {
      console.error('Erreur lors du reverse geocoding :', error);
      return '';
    }
  };

  // 📍 Me localiser
  const handleLocate = () => {
    if (!navigator.geolocation) {
      alert("La géolocalisation n'est pas prise en charge par votre navigateur.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const address = await getAddressFromCoordinates(latitude, longitude);

        setMapCenter({ lat: latitude, lng: longitude });
        setMarkerPosition({ lat: latitude, lng: longitude });

        setFormData((prev) => ({
          ...prev,
          coordinates: { lat: latitude, lng: longitude },
          adresse: address,
        }));
      },
      (error) => {
        console.error('Erreur de géolocalisation:', error);
        alert('Impossible d’obtenir votre position.');
      }
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  const fetchAddressSuggestions = async (query) => {
    if (!query || query.length < 3) {
      setAddressSuggestions([]);
      return;
    }
    try {
      const response = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: {
          q: query,
          format: 'json',
          addressdetails: 1,
          limit: 5,
          countrycodes: 'tn',
        },
        headers: {
          'User-Agent': 'projetERP/1.0 (your-email@example.com)',
        },
      });
      setAddressSuggestions(response.data);
    } catch (err) {
      console.error('Erreur lors de la recherche d’adresse:', err.message);
      setAddressSuggestions([]);
    }
  };

  const handleAddressChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, adresse: value });
    setErrors({ ...errors, adresse: '' });
    fetchAddressSuggestions(value);
  };

  const handleSuggestionSelect = (suggestion) => {
    const { display_name, lat, lon } = suggestion;
    const newLat = parseFloat(lat);
    const newLng = parseFloat(lon);
    setFormData({
      ...formData,
      adresse: display_name,
      coordinates: { lat: newLat, lng: newLng },
    });
    setMapCenter({ lat: newLat, lng: newLng });
    setMarkerPosition({ lat: newLat, lng: newLng });
    setAddressSuggestions([]);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nom.trim()) newErrors.nom = 'Le nom de la société est requis.';
    if (!formData.matriculeFiscal.trim()) newErrors.matriculeFiscal = 'Le matricule fiscal est requis.';
    if (!formData.adresse.trim()) newErrors.adresse = 'L’adresse est requise.';
    if (!formData.numCnss.trim()) newErrors.numCnss = 'Le numéro CNSS est requis.';
    if (!formData.activite.trim()) newErrors.activite = 'L’activité est requise.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      console.log('Submitting update for Société ID:', id, 'with data:', formData);
      const response = await axios.put(`http://localhost:5000/api/employers/update-soc/${id}`, formData);
      setSubmitStatus({ type: 'success', message: 'Société modifiée avec succès !' });
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      console.error('Erreur lors de la modification de la société:', err);
      setSubmitStatus({
        type: 'danger',
        message: `Erreur lors de la modification de la société: ${err.response?.data?.message || err.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const MapHandler = ({ center }) => {
    const map = useMap();
    useEffect(() => {
      if (map && center) {
        map.setView([center.lat, center.lng], 15);
      }
    }, [map, center]);
    return null;
  };

  return (
    <Container className="py-4">
      <div className="ajouter-card">
        <h2>Modifier la Société</h2>
        {submitStatus && (
          <Alert variant={submitStatus.type} className="mt-3">
            {submitStatus.message}
          </Alert>
        )}
        {loading ? (
          <Alert variant="info">Chargement des données de la société...</Alert>
        ) : (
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
                    ref={inputRef}
                    type="text"
                    name="adresse"
                    value={formData.adresse}
                    onChange={handleAddressChange}
                    isInvalid={!!errors.adresse}
                    placeholder="Entrez l’adresse"
                  />
                  <Form.Control.Feedback type="invalid">{errors.adresse}</Form.Control.Feedback>

                  {addressSuggestions.length > 0 && (
                    <ListGroup className="address-suggestions">
                      {addressSuggestions.map((suggestion) => (
                        <ListGroup.Item
                          key={suggestion.place_id}
                          action
                          onClick={() => handleSuggestionSelect(suggestion)}
                        >
                          {suggestion.display_name}
                        </ListGroup.Item>
                      ))}
                    </ListGroup>
                  )}

                  <Button variant="secondary" onClick={handleLocate} className="mt-2 mb-2">
                    📍 Me localiser
                  </Button>

                  <div className="map-container mt-2">
                    <MapContainer
                      center={[mapCenter.lat, mapCenter.lng]}
                      zoom={13}
                      style={{ height: '200px', width: '100%' }}
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      />
                      {markerPosition && (
                        <Marker
                          position={[markerPosition.lat, markerPosition.lng]}
                          icon={defaultIcon}
                          draggable={true}
                          eventHandlers={{
                            dragend: async (e) => {
                              const newPos = e.target.getLatLng();
                              const address = await getAddressFromCoordinates(newPos.lat, newPos.lng);

                              setMarkerPosition({ lat: newPos.lat, lng: newPos.lng });
                              setMapCenter({ lat: newPos.lat, lng: newPos.lng });
                              setFormData((prev) => ({
                                ...prev,
                                coordinates: { lat: newPos.lat, lng: newPos.lng },
                                adresse: address,
                              }));
                            },
                          }}
                        />
                      )}
                      <MapHandler center={mapCenter} />
                    </MapContainer>
                  </div>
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
                    placeholder="Ex: 123456"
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
              <Button variant="secondary" onClick={() => navigate('/')} disabled={loading}>
                Annuler
              </Button>
              <Button variant="primary" type="submit" disabled={loading}>
                {loading ? 'Modification...' : 'Modifier'}
              </Button>
            </div>
          </Form>
        )}
      </div>
    </Container>
  );
};

export default ModifierSociete;