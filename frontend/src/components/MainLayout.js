import React, { useState, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Topstrip from './Topstrip';
import { AuthContext } from './AuthContext'; // Importer AuthContext
import { routeTitles } from '../routesTitles';
import '../assets/css/styles.min.css';

const MainLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { isAdmin } = useContext(AuthContext); // Récupérer isAdmin depuis AuthContext

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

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
      style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', overflow: 'hidden' }}
    >
      <Topstrip />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} isAdmin={isAdmin} /> {/* Passer isAdmin */}
        <div
          className="body-wrapper"
          style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}
        >
          <Header title={pageTitle} toggleSidebar={toggleSidebar} />
          <div
            className="body-wrapper-inner"
            style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '20px' }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainLayout;