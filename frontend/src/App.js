import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';
import Dashboard from './pages/ImportExcel';
import ImportExcel from './pages/ImportExcel';
import DeclarationCNSS from './components/DeclarationCNSS';
import Info from './pages/Info';
import Cofem from './pages/Cofem';
import Orient from './pages/Orient';
import Journal from './pages/Journal';
import Ajouter from './pages/AjouterSocieté';
import ModifierSociete from './pages/ModifierSociete';
import BookFlip from './components/BookFlip';
import UserManagement from './components/UserManagement';
import 'bootstrap/dist/css/bootstrap.min.css';
import Victory from './pages/Victory';
import Aviculture from './pages/Aviculture';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<BookFlip />} />
          <Route path="/login" element={<Navigate to="/auth" />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Dashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <UserManagement />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/ImportExel"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <ImportExcel />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/declaration-cnss"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <DeclarationCNSS />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/info-societe"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Info />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/ajouter-soc"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Ajouter />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/modifier-soc/:id"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <ModifierSociete />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/journal"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Journal />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/cofem"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Cofem />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orient"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Orient />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/victory"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Victory />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/aviculture"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <Aviculture />
                </MainLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;