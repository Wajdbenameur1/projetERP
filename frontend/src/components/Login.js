import React, { useState, useRef, useContext, useEffect } from 'react';
import { Form, Button, Alert, Card } from 'react-bootstrap';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import { AuthContext } from './AuthContext';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const captchaRef = useRef(null);
  const wrapperRef = useRef(null); // Ref for login-wrapper
  const cardRef = useRef(null); // Ref for login-card
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/info-societe');
    }
  }, [user, navigate]);

  useEffect(() => {
    const adjustWrapperHeight = () => {
      if (wrapperRef.current && cardRef.current) {
        const cardHeight = cardRef.current.offsetHeight;
        wrapperRef.current.style.height = `${cardHeight * 1.1}px`; // Wrapper 10% taller
      }
    };

    adjustWrapperHeight();
    window.addEventListener('resize', adjustWrapperHeight);
    return () => window.removeEventListener('resize', adjustWrapperHeight);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!captchaVerified) {
      setError('Veuillez vérifier que vous n\'êtes pas un robot');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      login(response.data.token);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la connexion');
      captchaRef.current.reset();
      setCaptchaVerified(false);
    } finally {
      setLoading(false);
    }
  };

  const onCaptchaChange = (value) => {
    setCaptchaVerified(!!value);
  };

  return (
    <div className="login-wrapper" ref={wrapperRef} role="main">
      <Card className="login-card" ref={cardRef}>
        <Card.Body>
          <div className="text-center mb-4">
           
            <div className="login-icon-wrapper">
              <i className="login-icon bi bi-person-circle" aria-hidden="true"></i>
            </div>
            <Card.Title as="h1" className="login-title">Connexion</Card.Title>
            <p className="login-subtitle">Accédez à votre espace professionnel</p>
          </div>
          
          {error && (
            <Alert variant="danger" className="login-alert" role="alert">
              {error}
            </Alert>
          )}
          
          <Form onSubmit={handleSubmit} aria-label="Login Form">
            <Form.Group className="mb-4" controlId="email">
              <Form.Label className="form-label">Email</Form.Label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-envelope" aria-hidden="true"></i>
                </span>
                <Form.Control
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Entrez votre email"
                  className="login-input"
                  aria-describedby="emailHelp"
                />
              </div>
            </Form.Group>
            
            <Form.Group className="mb-4" controlId="password">
              <Form.Label className="form-label">Mot de passe</Form.Label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-lock" aria-hidden="true"></i>
                </span>
                <Form.Control
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Entrez votre mot de passe"
                  className="login-input"
                  aria-describedby="passwordHelp"
                />
              </div>
            </Form.Group>
            
            <div className="recaptcha-wrapper mb-4">
              <ReCAPTCHA
                ref={captchaRef}
                sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
                onChange={onCaptchaChange}
                aria-label="reCAPTCHA Verification"
              />
            </div>
            
            <Button
              variant="primary"
              type="submit"
              className="login-button w-100"
              disabled={loading || !captchaVerified}
              aria-label={loading ? 'Connexion en cours' : 'Se connecter'}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Connexion en cours...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2" aria-hidden="true"></i>
                  Se connecter
                </>
              )}
            </Button>
          </Form>
          
        </Card.Body>
      </Card>
    </div>
  );
};

export default Login;