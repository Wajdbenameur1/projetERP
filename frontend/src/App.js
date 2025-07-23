import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import Dashboard from './pages/Dashboard';
import ImportExcel from './pages/ImportExcel';
import DeclarationCNSS from './components/DeclarationCNSS';
function App() {
  return (
    <Router>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/ImportExel" element={<ImportExcel />} />
<Route path="/declaration-cnss" element={<DeclarationCNSS />} />




          {/* Ajouter d'autres routes ici si nécessaire */}
        </Routes>
      </MainLayout>
    </Router>
  );
}

export default App;