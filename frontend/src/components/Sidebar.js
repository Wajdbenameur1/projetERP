import React, { useState, useEffect } from 'react';
import { Nav } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';
import SimpleBar from 'simplebar';
import 'simplebar/dist/simplebar.min.css';
import PropTypes from 'prop-types';
import logo from '../assets/images/logos/logo.svg';

// Define sections outside the component for better performance
const sections = [
  {
    title: 'Home',
    icon: 'solar:menu-dots-linear',
    items: [
      { icon: 'tabler:home', label: 'Gestion Employées', href: '/' },
      { icon: 'tabler:aperture', label: 'Affectation salaire', href: '/salaire' },
      { icon: 'tabler:chart-donut-3', label: 'Declaration CNSS', href: '/ImportExel' },
      {
        icon: 'tabler:layout-grid',
        label: 'Front Pages',
        subItems: ['Homepage', 'About Us', 'Blog', 'Blog Details', 'Contact Us', 'Portfolio', 'Pricing'],
      },
    ],
  },
  {
    title: 'Apps',
    icon: 'solar:menu-dots-linear',
    items: [
      {
        icon: 'tabler:basket',
        label: 'Ecommerce',
        subItems: ['Shop', 'Details', 'List', 'Checkout', 'Add Product', 'Edit Product'],
      },
      {
        icon: 'tabler:chart-donut-3',
        label: 'Blog',
        subItems: ['Blog Posts', 'Blog Details'],
      },
      { icon: 'tabler:user-circle', label: 'User Profile', href: '/user-profile' },
      { icon: 'tabler:mail', label: 'Email', href: '/email' },
      { icon: 'tabler:calendar', label: 'Calendar', href: '/calendar' },
      { icon: 'tabler:layout-kanban', label: 'Kanban', href: '/kanban' },
      { icon: 'tabler:message-dots', label: 'Chat', href: '/chat' },
      { icon: 'tabler:notes', label: 'Notes', href: '/notes' },
      { icon: 'tabler:phone', label: 'Contact Table', href: '/contact-table' },
      { icon: 'tabler:list-details', label: 'Contact List', href: '/contact-list' },
      { icon: 'tabler:file-text', label: 'Invoice', href: '/invoice' },
    ],
  },
  // Add other sections with valid `href` and `icon` values as needed
  // Example for 'Auth' section:
  {
    title: 'Auth',
    icon: 'solar:menu-dots-linear',
    items: [
      { icon: 'tabler:login', label: 'Login', href: '/authentication-login' },
      { icon: 'tabler:login', label: 'Side Login', href: '/authentication-side-login' },
      { icon: 'tabler:user-plus', label: 'Register', href: '/authentication-register' },
      { icon: 'tabler:user-plus', label: 'Side Register', href: '/authentication-side-register' },
      { icon: 'tabler:rotate', label: 'Side Forgot Pwd', href: '/authentication-side-forgot-password' },
      { icon: 'tabler:rotate', label: 'Boxed Forgot Pwd', href: '/authentication-boxed-forgot-password' },
      { icon: 'tabler:zoom-code', label: 'Side Two Steps', href: '/authentication-side-two-steps' },
      { icon: 'tabler:zoom-code', label: 'Boxed Two Steps', href: '/authentication-boxed-two-steps' },
      { icon: 'tabler:alert-circle', label: 'Error', href: '/error' },
      { icon: 'tabler:settings', label: 'Maintenance', href: '/maintenance' },
    ],
  },
  // ... add other sections similarly
];

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const [openSections, setOpenSections] = useState({});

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
          <img src={logo} alt="Logo" />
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
              {section.items.map((item) => (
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