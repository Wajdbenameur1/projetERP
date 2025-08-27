import React, { useState, useEffect, useContext } from 'react';
import { Nav } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import SimpleBar from 'simplebar';
import 'simplebar/dist/simplebar.min.css';
import PropTypes from 'prop-types';
import logo from '../assets/images/orient.png';
import { AuthContext } from './AuthContext';

// Define sections outside the component for better performance
const sections = [
  {
    title: 'Home',
    icon: 'solar:menu-dots-linear',
    items: [
      { icon: 'tabler:home', label: 'Gestion Employées', href: '/' },
      { icon: 'tabler:chart-donut-3', label: 'Declaration CNSS', href: '/declaration-cnss' },
      { icon: 'tabler:chart-donut-3', label: 'Information Societé', href: '/info-societe' },
      { icon: 'tabler:chart-donut-3', label: 'Journal', href: '/journal' },
      { icon: 'tabler:chart-donut-3', label: 'ORIENT', href: '/orient' },
      { icon: 'tabler:chart-donut-3', label: 'COFEM', href: '/cofem' },
      { icon: 'tabler:chart-donut-3', label: 'VICTORY', href: '/victory' },
      { icon: 'tabler:chart-donut-3', label: 'AVICULTURE', href: '/aviculture' },
    ],
  },
  {
    title: 'Administration', // Nouvelle section pour les actions admin
    icon: 'solar:shield-user-linear',
    items: [
      { icon: 'tabler:users', label: 'Gestion des Utilisateurs', href: '/admin/users', adminOnly: true }, // Lien admin uniquement
    ],
  },
  {
    title: 'Compte',
    icon: 'solar:settings-linear',
    items: [
      { icon: 'tabler:logout', label: 'Déconnexion', isLogout: true },
    ],
  },
];

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const [openSections, setOpenSections] = useState({});
  const { logout, isAdmin } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Initialize and cleanup SimpleBar
  useEffect(() => {
    const sidebarNav = document.querySelector('.sidebar-nav');
    let simpleBarInstance = null;

    if (sidebarNav) {
      simpleBarInstance = new SimpleBar(sidebarNav);
    } else {
      console.warn('Sidebar navigation element not found');
    }

    return () => {
      if (simpleBarInstance) {
        simpleBarInstance.unMount();
      }
    };
  }, []);

  return (
    <aside
      className={`left-sidebar ${isOpen ? 'd-block' : 'd-none d-xl-block'}`}
      data-simplebar
    >
      <div className="brand-logo d-flex align-items-center justify-content-between">
        <Link to="/" className="text-nowrap logo-img">
          <img src={logo} alt="Logo" style={{ width: '150px' }} />
        </Link>
        <button
          type="button"
          className="close-btn d-xl-none d-block sidebartoggler cursor-pointer"
          onClick={toggleSidebar}
          aria-label="Close sidebar"
        >
          <Icon icon="tabler:x" className="fs-6" />
        </button>
      </div>
      <Nav className="sidebar-nav scroll-sidebar" data-simplebar>
        <ul id="sidebarnav">
          {sections.map((section, sectionIndex) => (
            <React.Fragment key={section.title}>
              {sectionIndex > 0 && <li className="sidebar-divider lg"></li>}
              <li className="nav-small-cap">
                <Icon icon={section.icon} className="nav-small-cap-icon fs-4" />
                <span className="hide-menu">{section.title}</span>
              </li>
              {section.items
                .filter((item) => !item.adminOnly || (item.adminOnly && isAdmin())) // Filtrer les liens adminOnly
                .map((item) => (
                  <li key={`${section.title}-${item.label}`} className="sidebar-item">
                    {item.subItems ? (
                      <>
                        <button
                          type="button"
                          className="sidebar-link justify-content-between has-arrow"
                          onClick={() => toggleSection(`${section.title}-${item.label}`)}
                          aria-expanded={openSections[`${section.title}-${item.label}`]}
                          aria-controls={`collapse-${section.title}-${item.label}`}
                        >
                          <div className="d-flex align-items-center gap-3">
                            <span className="d-flex">
                              <Icon icon={item.icon} className="fs-4" />
                            </span>
                            <span className="hide-menu">{item.label}</span>
                          </div>
                        </button>
                        <ul
                          id={`collapse-${section.title}-${item.label}`}
                          className={`collapse first-level ${
                            openSections[`${section.title}-${item.label}`] ? 'show' : ''
                          }`}
                        >
                          {item.subItems.map((subItem, subItemIndex) => (
                            <li
                              key={`${section.title}-${item.label}-${subItemIndex}`}
                              className="sidebar-item"
                            >
                              <Link
                                to={`/${subItem.toLowerCase().replace(/\s+/g, '-')}`}
                                className="sidebar-link justify-content-between"
                              >
                                <div className="d-flex align-items-center gap-3">
                                  <div className="round-16 d-flex align-items-center justify-content-center">
                                    <Icon icon="tabler:circle" />
                                  </div>
                                  <span className="hide-menu">{subItem}</span>
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : item.isLogout ? (
                      <button className="sidebar-link justify-content-between" onClick={handleLogout}>
                        <div className="d-flex align-items-center gap-3">
                          <span className="d-flex">
                            <Icon icon={item.icon} className="fs-4" />
                          </span>
                          <span className="hide-menu">{item.label}</span>
                        </div>
                      </button>
                    ) : (
                      <Link to={item.href} className="sidebar-link justify-content-between">
                        <div className="d-flex align-items-center gap-3">
                          <span className="d-flex">
                            <Icon icon={item.icon} className="fs-4" />
                          </span>
                          <span className="hide-menu">{item.label}</span>
                        </div>
                      </Link>
                    )}
                  </li>
                ))}
            </React.Fragment>
          ))}
        </ul>
      </Nav>
    </aside>
  );
};

Sidebar.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  toggleSidebar: PropTypes.func.isRequired,
};

export default Sidebar;