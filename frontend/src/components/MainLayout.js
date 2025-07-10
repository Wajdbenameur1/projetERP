import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import Topstrip from './Topstrip';
import '../assets/css/styles.min.css';

const MainLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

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
        <Header toggleSidebar={toggleSidebar} />
        <div className="body-wrapper-inner">
          {children}
        </div>
      </div>
      
    </div>
  );
};

export default MainLayout;