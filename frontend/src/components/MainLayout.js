import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Topstrip from './Topstrip';
import { routeTitles } from '../routesTitles'; // <= map
import '../assets/css/styles.min.css';

const MainLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Déduire le titre
  const currentPath = location.pathname;
  const pageTitle = routeTitles[currentPath] || 'Titre par défaut';

  return (
    <div
      className="page-wrapper"
      id="main-wrapper"
      data-layout="vertical"
      data-navbarbg="skin6"
      data-sidebartype="full"
      data-sidebar-position="fixed"
      data-header-position="fixed"
    >
      <Topstrip />
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      <div className="body-wrapper">
        <Header title={pageTitle} toggleSidebar={toggleSidebar} /> {/* Passe le titre ici */}
        <div className="body-wrapper-inner">
          {children}
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
