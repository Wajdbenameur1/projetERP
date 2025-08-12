import React, { useContext } from 'react';
import userProfile from '../assets/images/profile/user-1.jpg';
import { Icon } from '@iconify/react';
import { AuthContext } from './AuthContext';
import { useNavigate } from 'react-router-dom';

const Header = ({ title, toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="app-header shadow-sm bg-white">
      <nav className="navbar navbar-expand-lg navbar-light px-4 py-2 d-flex justify-content-between align-items-center">
        {/* Bouton burger pour sidebar */}
        <button
          className="btn btn-link d-lg-none p-0 me-3"
          onClick={toggleSidebar}
          aria-label="Toggle Sidebar"
        >
          <Icon icon="tabler:menu-2" width="28" height="28" />
        </button>

        {/* Titre */}
        <h4 className="mb-0 fw-semibold">{title}</h4>

        {/* Profil utilisateur */}
        <div className="dropdown">
          <button
            className="btn btn-link d-flex align-items-center text-decoration-none"
            id="profileDropdown"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <img
              src={userProfile}
              alt="Profile"
              width="40"
              height="40"
              className="rounded-circle"
            />
            <span className="ms-2 d-none d-lg-inline">{user?.email}</span>
          </button>
          <ul
            className="dropdown-menu dropdown-menu-end"
            aria-labelledby="profileDropdown"
          >
            <li>
              <div className="dropdown-item-text px-3 py-2">
                <small>Connecté en tant que</small>
                <div className="fw-bold">{user?.email}</div>
              </div>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <button className="dropdown-item" onClick={() => navigate('/profile')}>
                <Icon icon="tabler:user" className="me-2" />
                Profil
              </button>
            </li>
            <li>
              <button className="dropdown-item" onClick={() => navigate('/settings')}>
                <Icon icon="tabler:settings" className="me-2" />
                Paramètres
              </button>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <button className="dropdown-item" onClick={handleLogout}>
                <Icon icon="tabler:logout" className="me-2" />
                Déconnexion
              </button>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
};

export default Header;