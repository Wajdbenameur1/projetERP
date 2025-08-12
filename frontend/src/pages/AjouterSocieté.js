import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Form, Alert, Row, Col, ListGroup } from 'react-bootstrap';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Ajouter.css';

// 🛠️ Importation des images pour l'icône du marqueur
import iconeMarqueur from 'leaflet/dist/images/marker-icon.png';
import ombreMarqueur from 'leaflet/dist/images/marker-shadow.png';

// 📌 Définition de l'icône personnalisée
const iconeParDefaut = L.icon({
  iconUrl: iconeMarqueur,
  shadowUrl: ombreMarqueur,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const AjouterSociete = () => {
  const naviguer = useNavigate();
  const [donneesFormulaire, setDonneesFormulaire] = useState({
    nom: '',
    matriculeFiscal: '',
    adresse: '',
    numCnss: '',
    activite: '',
    coordonnees: { lat: 36.8065, lng: 10.1815 },
  });
  const [erreurs, setErreurs] = useState({});
  const [etatSoumission, setEtatSoumission] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [suggestionsAdresse, setSuggestionsAdresse] = useState([]);
  const [centreCarte, setCentreCarte] = useState({ lat: 36.8065, lng: 10.1815 });
  const [positionMarqueur, setPositionMarqueur] = useState({ lat: 36.8065, lng: 10.1815 });
  const referenceInput = useRef(null);

  // 📌 Récupérer l'adresse à partir des coordonnées en français
  const obtenirAdresseDepuisCoordonnees = async (lat, lon) => {
    try {
      const reponse = await axios.get('https://nominatim.openstreetmap.org/reverse', {
        params: {
          lat,
          lon,
          format: 'json',
          email: 'votre-email@example.com',
          'accept-language': 'fr', // Forcer les résultats en français
        },
      });
      // Prioriser un format d'adresse clair et en français
      const adresseDetails = reponse.data.address;
      const adresseFormatee = adresseDetails
        ? `${adresseDetails.road || ''}, ${adresseDetails.city || adresseDetails.town || adresseDetails.village || ''}, ${adresseDetails.country || 'Tunisie'}`
        : reponse.data.display_name || '';
      return adresseFormatee.trim();
    } catch (erreur) {
      console.error('Erreur lors du géocodage inverse :', erreur);
      return '';
    }
  };

  // 📍 Me localiser
  const gererLocalisation = () => {
    if (!navigator.geolocation) {
      alert("La géolocalisation n'est pas prise en charge par votre navigateur.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const adresse = await obtenirAdresseDepuisCoordonnees(latitude, longitude);

        setCentreCarte({ lat: latitude, lng: longitude });
        setPositionMarqueur({ lat: latitude, lng: longitude });

        setDonneesFormulaire((prev) => ({
          ...prev,
          coordonnees: { lat: latitude, lng: longitude },
          adresse: adresse,
        }));
      },
      (erreur) => {
        console.error('Erreur de géolocalisation :', erreur);
        alert("Impossible d'obtenir votre position.");
      }
    );
  };

  const gererChangement = (e) => {
    const { name, value } = e.target;
    setDonneesFormulaire({ ...donneesFormulaire, [name]: value });
    setErreurs({ ...erreurs, [name]: '' });
  };

  const recupererSuggestionsAdresse = async (requete) => {
    if (!requete || requete.length < 3) {
      setSuggestionsAdresse([]);
      return;
    }
    try {
      const reponse = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: {
          q: requete,
          format: 'json',
          addressdetails: 1,
          limit: 5,
          countrycodes: 'tn',
          email: 'votre-email@example.com',
          'accept-language': 'fr', // Forcer les résultats en français
        },
      });
      // Formater les suggestions pour prioriser le français
      const suggestionsFormatees = reponse.data.map((suggestion) => ({
        ...suggestion,
        display_name: suggestion.address
          ? `${suggestion.address.road || ''}, ${suggestion.address.city || suggestion.address.town || suggestion.address.village || ''}, ${suggestion.address.country || 'Tunisie'}`
          : suggestion.display_name,
      }));
      setSuggestionsAdresse(suggestionsFormatees);
    } catch (erreur) {
      console.error('Erreur lors de la recherche d’adresse :', erreur.message);
      setSuggestionsAdresse([]);
    }
  };

  const gererChangementAdresse = (e) => {
    const valeur = e.target.value;
    setDonneesFormulaire({ ...donneesFormulaire, adresse: valeur });
    setErreurs({ ...erreurs, adresse: '' });
    recupererSuggestionsAdresse(valeur);
  };

  const gererSelectionSuggestion = (suggestion) => {
    const { display_name, lat, lon } = suggestion;
    const nouvelleLat = parseFloat(lat);
    const nouveauLng = parseFloat(lon);
    setDonneesFormulaire({
      ...donneesFormulaire,
      adresse: display_name,
      coordonnees: { lat: nouvelleLat, lng: nouveauLng },
    });
    setCentreCarte({ lat: nouvelleLat, lng: nouveauLng });
    setPositionMarqueur({ lat: nouvelleLat, lng: nouveauLng });
    setSuggestionsAdresse([]);
  };

  const validerFormulaire = () => {
    const nouvellesErreurs = {};
    if (!donneesFormulaire.nom.trim()) nouvellesErreurs.nom = 'Le nom de la société est requis.';
    if (!donneesFormulaire.matriculeFiscal.trim()) nouvellesErreurs.matriculeFiscal = 'Le matricule fiscal est requis.';
    if (!donneesFormulaire.adresse.trim()) nouvellesErreurs.adresse = 'L’adresse est requise.';
    if (!donneesFormulaire.numCnss.trim()) nouvellesErreurs.numCnss = 'Le numéro CNSS est requis.';
    if (!donneesFormulaire.activite.trim()) nouvellesErreurs.activite = 'L’activité est requise.';
    setErreurs(nouvellesErreurs);
    return Object.keys(nouvellesErreurs).length === 0;
  };

  const gererSoumission = async (e) => {
    e.preventDefault();
    if (!validerFormulaire()) return;

    setChargement(true);
    try {
      const reponse = await axios.post('http://localhost:5000/api/employers/add-soc', donneesFormulaire);
      setEtatSoumission({ type: 'success', message: 'Société ajoutée avec succès !' });
      setDonneesFormulaire({
        nom: '',
        matriculeFiscal: '',
        adresse: '',
        numCnss: '',
        activite: '',
        coordonnees: { lat: 36.8065, lng: 10.1815 },
      });
      setPositionMarqueur({ lat: 36.8065, lng: 10.1815 });
      setCentreCarte({ lat: 36.8065, lng: 10.1815 });
      setSuggestionsAdresse([]);
    } catch (erreur) {
      console.error('Erreur lors de l’ajout de la société :', erreur.message, erreur.response);
      setEtatSoumission({
        type: 'danger',
        message: `Erreur lors de l’ajout de la société : ${erreur.response?.data?.message || erreur.message}`,
      });
    } finally {
      setChargement(false);
    }
  };

  const GestionnaireCarte = ({ centre }) => {
    const carte = useMap();
    useEffect(() => {
      if (carte && centre) {
        carte.setView([centre.lat, centre.lng], 15);
      }
    }, [carte, centre]);
    return null;
  };

  return (
    <Container className="py-4">
      <div className="ajouter-card">
        {etatSoumission && (
          <Alert variant={etatSoumission.type} className="mt-3">
            {etatSoumission.message}
          </Alert>
        )}
        <Form onSubmit={gererSoumission}>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="nom">
                <Form.Label>Nom de la société</Form.Label>
                <Form.Control
                  type="text"
                  name="nom"
                  value={donneesFormulaire.nom}
                  onChange={gererChangement}
                  isInvalid={!!erreurs.nom}
                  placeholder="Entrez le nom de la société"
                />
                <Form.Control.Feedback type="invalid">{erreurs.nom}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="matriculeFiscal">
                <Form.Label>Matricule Fiscal</Form.Label>
                <Form.Control
                  type="text"
                  name="matriculeFiscal"
                  value={donneesFormulaire.matriculeFiscal}
                  onChange={gererChangement}
                  isInvalid={!!erreurs.matriculeFiscal}
                  placeholder="Ex: 139341/DAM/000"
                />
                <Form.Control.Feedback type="invalid">{erreurs.matriculeFiscal}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3" controlId="adresse">
                <Form.Label>Adresse</Form.Label>
                <Form.Control
                  ref={referenceInput}
                  type="text"
                  name="adresse"
                  value={donneesFormulaire.adresse}
                  onChange={gererChangementAdresse}
                  isInvalid={!!erreurs.adresse}
                  placeholder="Entrez l’adresse"
                />
                <Form.Control.Feedback type="invalid">{erreurs.adresse}</Form.Control.Feedback>

                {suggestionsAdresse.length > 0 && (
                  <ListGroup className="address-suggestions">
                    {suggestionsAdresse.map((suggestion) => (
                      <ListGroup.Item
                        key={suggestion.place_id}
                        action
                        onClick={() => gererSelectionSuggestion(suggestion)}
                      >
                        {suggestion.display_name}
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}

                <Button variant="secondary" onClick={gererLocalisation} className="mt-2 mb-2">
                  📍 Me localiser
                </Button>

                <div className="map-container mt-2">
                  <MapContainer
                    center={[centreCarte.lat, centreCarte.lng]}
                    zoom={13}
                    style={{ height: '200px', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributeurs, Données © contributeurs OSM, rendu OSM France'
                    />
                    {positionMarqueur && (
                      <Marker
                        position={[positionMarqueur.lat, positionMarqueur.lng]}
                        icon={iconeParDefaut}
                        draggable={true}
                        eventHandlers={{
                          dragend: async (e) => {
                            const nouvellePosition = e.target.getLatLng();
                            const adresse = await obtenirAdresseDepuisCoordonnees(nouvellePosition.lat, nouvellePosition.lng);

                            setPositionMarqueur({ lat: nouvellePosition.lat, lng: nouvellePosition.lng });
                            setCentreCarte({ lat: nouvellePosition.lat, lng: nouvellePosition.lng });
                            setDonneesFormulaire((prev) => ({
                              ...prev,
                              coordonnees: { lat: nouvellePosition.lat, lng: nouvellePosition.lng },
                              adresse: adresse,
                            }));
                          },
                        }}
                      />
                    )}
                    <GestionnaireCarte centre={centreCarte} />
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
                  value={donneesFormulaire.numCnss}
                  onChange={gererChangement}
                  isInvalid={!!erreurs.numCnss}
                  placeholder="Ex: 123456"
                />
                <Form.Control.Feedback type="invalid">{erreurs.numCnss}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3" controlId="activite">
            <Form.Label>Activité</Form.Label>
            <Form.Control
              type="text"
              name="activite"
              value={donneesFormulaire.activite}
              onChange={gererChangement}
              isInvalid={!!erreurs.activite}
              placeholder="Entrez l’activité de la société"
            />
            <Form.Control.Feedback type="invalid">{erreurs.activite}</Form.Control.Feedback>
          </Form.Group>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="primary" type="submit" disabled={chargement}>
              {chargement ? 'Enregistrement...' : 'Ajouter'}
            </Button>
          </div>
        </Form>
      </div>
    </Container>
  );
};

export default AjouterSociete;