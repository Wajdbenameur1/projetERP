import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import Dashboard from './pages/Dashboard';
import CarsDash from './pages/CarsDash';

function App() {
  return (
    <Router>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/carsDash" element={<CarsDash />} />
          {/* Ajouter d'autres routes ici si nécessaire */}
        </Routes>
      </MainLayout>
    </Router>
  );
}

export default App;