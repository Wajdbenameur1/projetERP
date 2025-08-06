import React from 'react';
import { Button } from 'react-bootstrap';
import logo from '../assets/images/logos/logo-wrappixel.svg';

const Topstrip = () => {
  return (
    <div
      className="app-topstrip bg-dark py-6 px-3 d-lg-flex align-items-center justify-content-between"
      style={{ width: '100%', maxWidth: '', height: '65px' }} // Ajustez width/maxWidth et height selon vos besoins
    >
      <div className="d-flex align-items-center justify-content-center gap-5 mb-2 mb-lg-0">
        {/* Contenu gauche */}
      </div>
      <div className="d-lg-flex align-items-center gap-2">
        <div className="d-flex align-items-center justify-content-center gap-2">
          <div className="dropdown d-flex">
            {/* Contenu du dropdown */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Topstrip;