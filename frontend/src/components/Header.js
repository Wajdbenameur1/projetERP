import React from 'react';
import userProfile from '../assets/images/profile/user-1.jpg';
import { Icon } from '@iconify/react';

const Header = ({ title, toggleSidebar }) => {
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
          </button>
          <ul
            className="dropdown-menu dropdown-menu-end"
            aria-labelledby="profileDropdown"
          >
            <li>
              <a className="dropdown-item" href="#">
                <Icon icon="tabler:user" className="me-2" />
                Profil
              </a>
            </li>
            <li>
              <a className="dropdown-item" href="#">
                <Icon icon="tabler:settings" className="me-2" />
                Paramètres
              </a>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <a className="dropdown-item" href="#">
                <Icon icon="tabler:logout" className="me-2" />
                Déconnexion
              </a>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
};

export default Header;
