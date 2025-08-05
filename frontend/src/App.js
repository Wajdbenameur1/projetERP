import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import Dashboard from './pages/ImportExcel';
import ImportExcel from './pages/ImportExcel';
import DeclarationCNSS from './components/DeclarationCNSS';
import Info from './pages/Info';
import Ajouter from './pages/AjouterSocieté';
import ModifierSociete from './pages/ModifierSociete';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  return (
    <Router>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/ImportExel" element={<ImportExcel />} />
          <Route path="/declaration-cnss" element={<DeclarationCNSS />} />
          <Route path="/info-societe" element={<Info />} />
          <Route path="/ajouter-soc" element={<Ajouter />} />
          <Route path="/modifier-soc/:id" element={<ModifierSociete />} />
        </Routes>
      </MainLayout>
    </Router>
  );
}

export default App;