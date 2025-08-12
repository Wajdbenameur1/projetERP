import React, { useState } from 'react';
import axios from 'axios';
import { Container, Form, Button, Alert, ProgressBar } from 'react-bootstrap';
import * as XLSX from 'xlsx';

const Journal = () => {
  const [selectedSociety, setSelectedSociety] = useState('');
  const [file, setFile] = useState(null);
  const [affectationFile, setAffectationFile] = useState(null);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertVariant, setAlertVariant] = useState('success');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const societies = ['orient', 'cofem', 'victory', 'aviculture'];

  const handleSocietyChange = (e) => {
    setSelectedSociety(e.target.value);
    setFile(null);
    setAffectationFile(null);
    setAlertMessage('');
    setProgress(0);
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setAlertMessage('');
    setProgress(0);
  };

  const handleAffectationFileChange = (e) => {
    setAffectationFile(e.target.files[0]);
    setAlertMessage('');
    setProgress(0);
  };

  const parseExcelFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const workbook = XLSX.read(e.target.result, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          
          // Convert to array of arrays
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });
          
          if (jsonData.length < 2) {
            throw new Error("Le fichier ne contient pas de données");
          }

          // Auto-detect header row: Find the first row with 'code' and 'nom' (case-insensitive)
          const headerRowIndex = jsonData.findIndex(row => 
            row.some(cell => cell && String(cell).trim().toLowerCase() === 'code') &&
            row.some(cell => cell && String(cell).trim().toLowerCase() === 'nom')
          );

          if (headerRowIndex === -1) {
            throw new Error("En-têtes introuvables: Assurez-vous que le fichier contient les colonnes 'code' et 'nom'");
          }

          // Extract and normalize headers from the detected row
          const headers = jsonData[headerRowIndex].map(h => 
            String(h).trim().toLowerCase()
              .replace(/\s+/g, '_')
              .replace(/[^a-z0-9_]/g, '')
          );
          
          // Process data rows after the header row, skipping empty rows
          const rows = jsonData.slice(headerRowIndex + 1)
            .filter(row => row.length > 0 && row.some(cell => cell !== undefined && cell !== null && cell !== '')) // Skip empty rows
            .map((row, index) => {
              const obj = {};
              headers.forEach((header, i) => {
                if (header === '') return; // Skip empty headers
                
                // Normalize specific header names (handle accents if needed)
                let normalizedHeader = header
                  .replace('pret_aid', 'pret_aid') // Already handled, but robust
                  .replace('prêt_aid', 'pret_aid') // Handle accented version
                  .replace('régime', 'regime') // Handle accented regime
                  .replace('rgime', 'regime') // If cleaned incorrectly
                  .replace('j/t', 'j_t')
                  .replace('j_t', 'j_t')
                  .replace('net_à_payer', 'net')
                  .replace('règlement', 'regl');

                // Convert values
                const value = row[i];
                if (['j_t', 'cp', 'brut', 'cnss', 'net_impos', 'irpp', 'css', 'avance', 'pret_aid', 'prets_soc', 'prets_cnss', 'net'].includes(normalizedHeader)) {
                  obj[normalizedHeader] = isNaN(Number(value)) ? 0 : Number(value);
                } else {
                  obj[normalizedHeader] = value !== undefined && value !== null ? String(value) : '';
                }
              });
              
              // Required fields check
              if (!obj.code || !obj.nom) {
                console.warn(`Ligne ${index + headerRowIndex + 2} ignorée: code ou nom manquant`, obj);
                return null;
              }
              
              return obj;
            })
            .filter(Boolean); // Remove nulls

          console.log("En-tête détecté à la ligne:", headerRowIndex + 1);
          console.log("En-têtes normalisés:", headers);
          console.log("Données transformées:", rows.slice(0, 3));
          
          if (rows.length === 0) {
            throw new Error("Aucune ligne de données valide trouvée après les en-têtes");
          }
          
          resolve(rows);
        } catch (err) {
          console.error("Erreur de parsing:", err);
          reject(err);
        }
      };
      
      reader.onerror = (err) => {
        console.error("Erreur de lecture du fichier:", err);
        reject(err);
      };
      
      reader.readAsBinaryString(file);
    });
  };

  const parseAffectationFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const workbook = XLSX.read(e.target.result, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          
          // Convert to array of arrays
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });
          
          if (jsonData.length < 2) {
            throw new Error("Le fichier d'affectation ne contient pas de données");
          }

          // Auto-detect header row: Find the first row with 'code' and 'nom et prenom' (case-insensitive)
          const headerRowIndex = jsonData.findIndex(row => 
            row.some(cell => cell && String(cell).trim().toLowerCase() === 'code') &&
            row.some(cell => cell && String(cell).trim().toLowerCase().includes('nom'))
          );

          if (headerRowIndex === -1) {
            throw new Error("En-têtes introuvables: Assurez-vous que le fichier contient les colonnes 'CODE' et 'NOM ET PRENOM'");
          }

          // Extract and normalize headers
          const headers = jsonData[headerRowIndex].map(h => 
            String(h).trim().toLowerCase()
              .replace(/\s+/g, '_')
              .replace(/[^a-z0-9_]/g, '')
          );

          // Process data rows
          const rows = jsonData.slice(headerRowIndex + 1)
            .filter(row => row.length > 0 && row.some(cell => cell !== undefined && cell !== null && cell !== '')) 
            .map((row, index) => {
              const obj = {};
              headers.forEach((header, i) => {
                if (header === '') return;
                
                let normalizedHeader = header.replace('nom_et_prenom', 'nom');
                
                const value = row[i];
                obj[normalizedHeader] = value !== undefined && value !== null ? String(value) : '';
              });
              
              if (!obj.code || !obj.nom) {
                console.warn(`Ligne ${index + headerRowIndex + 2} ignorée: code ou nom manquant`, obj);
                return null;
              }
              
              return obj;
            })
            .filter(Boolean);

          console.log("En-tête affectation détecté à la ligne:", headerRowIndex + 1);
          console.log("En-têtes affectation normalisés:", headers);
          console.log("Données affectation transformées:", rows.slice(0, 3));
          
          if (rows.length === 0) {
            throw new Error("Aucune ligne de données valide trouvée dans le fichier d'affectation");
          }
          
          resolve(rows);
        } catch (err) {
          console.error("Erreur de parsing du fichier d'affectation:", err);
          reject(err);
        }
      };
      
      reader.onerror = (err) => {
        console.error("Erreur de lecture du fichier d'affectation:", err);
        reject(err);
      };
      
      reader.readAsBinaryString(file);
    });
  };

  const handleImport = async () => {
    if (!selectedSociety || !file) {
      setAlertMessage('Veuillez sélectionner une société et un fichier Excel.');
      setAlertVariant('danger');
      return;
    }

    if (selectedSociety === 'orient' && !affectationFile) {
      setAlertMessage('Veuillez sélectionner le fichier d\'affectation pour Orient.');
      setAlertVariant('danger');
      return;
    }

    setIsLoading(true);
    setAlertMessage('');
    setProgress(0);

    try {
      const journalData = await parseExcelFile(file);
      setProgress(30);
      
      if (!journalData || journalData.length === 0) {
        throw new Error("Aucune donnée valide à importer après traitement du journal");
      }

      let affectationData = null;
      if (selectedSociety === 'orient') {
        affectationData = await parseAffectationFile(affectationFile);
        if (!affectationData || affectationData.length === 0) {
          throw new Error("Aucune donnée valide à importer après traitement du fichier d'affectation");
        }
      }

      const token = localStorage.getItem('token'); // Retrieve JWT token
      const endpoint = `http://localhost:5000/api/employers/import/${selectedSociety}`;
      
      console.log("Envoi des données au backend (journal) :", journalData.slice(0, 3));
      if (affectationData) {
        console.log("Envoi des données au backend (affectation) :", affectationData.slice(0, 3));
      }

      const postData = { journal: journalData, affectation: affectationData };

      const response = await axios.post(endpoint, postData, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 70) / progressEvent.total
          ) + 30;
          setProgress(percentCompleted);
        }
      });
      
      setProgress(100);
      setAlertMessage(`Import réussi pour ${selectedSociety.toUpperCase()} : ${response.data.message}`);
      setAlertVariant('success');
      setFile(null);
      setAffectationFile(null);
      
      setTimeout(() => setProgress(0), 3000);
    } catch (error) {
      console.error("Erreur lors de l'importation :", error);
      setProgress(0);
      setAlertMessage(
        error.response?.data?.message || 
        error.message ||
        'Erreur lors de l\'importation. Vérifiez le format du fichier.'
      );
      setAlertVariant('danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!selectedSociety) {
      setAlertMessage('Veuillez sélectionner une société.');
      setAlertVariant('danger');
      return;
    }

    // Confirmation prompt
    if (!window.confirm(`Voulez-vous vraiment supprimer toutes les lignes pour ${selectedSociety.toUpperCase()} ? Cette action est irréversible.`)) {
      return;
    }

    setIsLoading(true);
    setAlertMessage('');
    setProgress(0);

    try {
      const token = localStorage.getItem('token'); // Retrieve JWT token
      const endpoint = `http://localhost:5000/api/employers/delete-all/${selectedSociety}`;
      
      const response = await axios.delete(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setAlertMessage(`Suppression réussie pour ${selectedSociety.toUpperCase()} : ${response.data.message}`);
      setAlertVariant('success');
    } catch (error) {
      console.error("Erreur lors de la suppression :", error);
      setAlertMessage(
        error.response?.data?.message || 
        error.message ||
        'Erreur lors de la suppression des données.'
      );
      setAlertVariant('danger');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="mt-5">
      <h2>Importation des Journaux Excel</h2>
      {alertMessage && (
        <Alert variant={alertVariant} onClose={() => setAlertMessage('')} dismissible>
          {alertMessage}
        </Alert>
      )}

      <Form.Group className="mb-3">
        <Form.Label>Sélectionnez la Société</Form.Label>
        <Form.Select 
          value={selectedSociety} 
          onChange={handleSocietyChange}
          disabled={isLoading}
        >
          <option value="">Choisissez une société</option>
          {societies.map((soc) => (
            <option key={soc} value={soc}>{soc.toUpperCase()}</option>
          ))}
        </Form.Select>
      </Form.Group>

      {selectedSociety && (
        <Form.Group className="mb-3">
          <Form.Label>Fichier Excel Journal pour {selectedSociety.toUpperCase()}</Form.Label>
          <Form.Control 
            type="file" 
            accept=".xlsx, .xls" 
            onChange={handleFileChange}
            disabled={isLoading}
          />
          <Form.Text muted>
            Format attendu: Colonnes code, nom, régime, J/T, CP, Brut, CNSS, etc.
            <br />Téléchargez <a href="/template_journal.xlsx" download>notre modèle</a> pour être sûr du format.
          </Form.Text>
        </Form.Group>
      )}

      {selectedSociety === 'orient' && (
        <Form.Group className="mb-3">
          <Form.Label>Fichier Excel Affectation pour Orient</Form.Label>
          <Form.Control 
            type="file" 
            accept=".xlsx, .xls" 
            onChange={handleAffectationFileChange}
            disabled={isLoading}
          />
          <Form.Text muted>
            Format attendu: Colonnes CODE, NOM ET PRENOM.
          </Form.Text>
        </Form.Group>
      )}

      {progress > 0 && (
        <ProgressBar 
          now={progress} 
          label={`${progress}%`} 
          striped 
          animated 
          className="mb-3" 
        />
      )}

      <Button 
        variant="primary" 
        onClick={handleImport} 
        disabled={!file || (selectedSociety === 'orient' && !affectationFile) || isLoading}
        className="me-2"
      >
        {isLoading ? 'Import en cours...' : 'Importer'}
      </Button>

      <Button 
        variant="danger" 
        onClick={handleDeleteAll} 
        disabled={!selectedSociety || isLoading}
        className="me-2"
      >
        {isLoading ? 'Suppression en cours...' : 'Supprimer Tout'}
      </Button>

      {file && (
        <div className="mt-3">
          <h5>Fichier Journal sélectionné :</h5>
          <p>{file.name} ({Math.round(file.size / 1024)} Ko)</p>
        </div>
      )}

      {affectationFile && (
        <div className="mt-3">
          <h5>Fichier Affectation sélectionné :</h5>
          <p>{affectationFile.name} ({Math.round(affectationFile.size / 1024)} Ko)</p>
        </div>
      )}
    </Container>
  );
};

export default Journal;