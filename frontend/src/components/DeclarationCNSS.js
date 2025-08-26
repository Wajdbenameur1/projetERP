
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Button, Table, Form, Container, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import './DeclarationCNSS.css';

const DeclarationCNSS = () => {
  const rowsPerPage = 12;
  const MAX_RETRIES = 3;
  const RETRY_DELAY = 1000; // 1 second delay between retries

  const trimestres = {
    '1': ['janvier', 'février', 'mars'],
    '2': ['avril', 'mai', 'juin'],
    '3': ['juillet', 'août', 'septembre'],
    '4': ['octobre', 'novembre', 'décembre'],
  };

  const regimes = [
    { label: 'Normale', code: '0000' },
    { label: 'Karama', code: '0334' },
    { label: 'Avantage1', code: '0248' },
    { label: 'Avantage2', code: '0249' },
  ];

  const annees = Array.from({ length: 6 }, (_, i) => (2020 + i).toString());

  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [societes, setSocietes] = useState([{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }]);
  const [selectedSocieteData, setSelectedSocieteData] = useState({
    nom: 'Tous',
    adresse: '',
    matriculeFiscal: '',
    numCnss: ''
  });
  const [selectedAnnee, setSelectedAnnee] = useState('2025');
  const [selectedTrimestre, setSelectedTrimestre] = useState('1');
  const [selectedMois, setSelectedMois] = useState(trimestres['1']);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedRegime, setSelectedRegime] = useState('Karama');

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / rowsPerPage));
  const paginatedEmployees = useMemo(
    () => filteredEmployees.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage),
    [filteredEmployees, currentPage]
  );

  useEffect(() => {
    const fetchData = async (retryCount = 0) => {
      try {
        setLoading(true);
        const source = axios.CancelToken.source();
        const timeout = setTimeout(() => {
          source.cancel('Request timed out');
        }, 5000); // 5-second timeout

        const [employeesResponse, societesResponse] = await Promise.all([
          axios.get('http://localhost:5000/api/employers', {
            cancelToken: source.token,
            timeout: 5000
          }),
          axios.get('http://localhost:5000/api/employers/get-soc', {
            cancelToken: source.token,
            timeout: 5000
          })
        ]);

        clearTimeout(timeout);

        const employeesData = employeesResponse.data;
        const societesData = societesResponse.data.data; // Accéder à la propriété 'data' du réponse

        console.log('Employees API Response:', employeesData);
        console.log('Societes API Response:', societesResponse.data);
        console.log('Societes Data (extracted):', societesData);

        // Validation des données des sociétés
        if (!Array.isArray(societesData) || societesData.length === 0) {
          console.warn('Aucune société reçue ou format invalide:', societesData);
          setErrorMessage('Aucune société disponible. Vérifiez la base de données.');
          setSocietes([{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }]);
        } else {
          // Filtrer les sociétés avec un champ 'nom' valide
          const validSocietes = societesData.filter(s => s.nom && typeof s.nom === 'string');
          if (validSocietes.length === 0) {
            console.warn('Aucune société avec un champ "nom" valide:', societesData);
            setErrorMessage('Les données des sociétés sont invalides (champ "nom" manquant).');
            setSocietes([{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }]);
          } else {
            // Ajouter l'option "Tous" en tête de liste
            setSocietes([{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }, ...validSocietes]);
            console.log('Societes state updated:', [{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }, ...validSocietes]);
          }
        }

        if (!Array.isArray(employeesData) || employeesData.length === 0) {
          setErrorMessage('Aucune donnée d’employés reçue de l’API. Vérifiez les données disponibles sur le serveur.');
          setEmployees([]);
          return;
        }

        const rows = employeesData.map((e, idx) => {
          const salaries = [
            isNaN(parseFloat(e.brute1)) ? 0 : parseFloat(e.brute1),
            isNaN(parseFloat(e.brute2)) ? 0 : parseFloat(e.brute2),
            isNaN(parseFloat(e.brute3)) ? 0 : parseFloat(e.brute3),
          ];

          const monthSalaries = trimestres[selectedTrimestre].reduce((acc, mois, i) => {
            acc[`brut_${mois}`] = salaries[i].toFixed(2);
            return acc;
          }, {});
          const total = salaries.reduce((sum, salary) => sum + salary, 0);

          return {
            ligne: idx + 1,
            numcnss: e.numcnss || 'N/A',
            nomprenom: e.nom || 'N/A',
            me: e.matricule || 'N/A',
            cin: e.cin || 'N/A',
            societe: e.societe || 'N/A',
            regime: e.regime || 'Karama',
            brute1: salaries[0].toFixed(2),
            brute2: salaries[1].toFixed(2),
            brute3: salaries[2].toFixed(2),
            ...monthSalaries,
            brut_trimestre: total.toFixed(2),
          };
        });

        console.log('Processed Employees:', rows);
        setEmployees(rows);
        setErrorMessage('');
      } catch (err) {
        if (axios.isCancel(err)) {
          console.error('Request canceled:', err.message);
          setErrorMessage('La requête a expiré. Vérifiez la connexion au serveur.');
        } else {
          console.error('Erreur de récupération des données:', {
            message: err.message,
            response: err.response ? {
              status: err.response.status,
              data: err.response.data,
              headers: err.response.headers
            } : null,
            retryCount
          });
          if (retryCount < MAX_RETRIES) {
            console.log(`Retrying request... Attempt ${retryCount + 1}/${MAX_RETRIES}`);
            setTimeout(() => fetchData(retryCount + 1), RETRY_DELAY);
            return;
          }
          setErrorMessage(`Erreur lors de la récupération des données: ${err.message}. Vérifiez que le serveur est en cours d’exécution.`);
          setEmployees([]);
          setSocietes([{ nom: 'Tous', adresse: '', matriculeFiscal: '', numCnss: '' }]);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const filtered = employees
      .filter(e => parseFloat(e.brut_trimestre) > 600.0)
      .filter(e => selectedRegime === 'Tous' || e.regime === selectedRegime)
      .map((e, idx) => ({ ...e, ligne: idx + 1 }));
    console.log('Filtered Employees:', filtered);
    setFilteredEmployees(filtered);
    const newTotalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
    if (currentPage > newTotalPages) {
      setCurrentPage(newTotalPages || 1);
    }
    setErrorMessage(
      filtered.length === 0
        ? employees.length > 0
          ? 'Aucune donnée correspondante aux filtres sélectionnés.'
          : 'Aucune donnée disponible. Vérifiez la connexion au serveur.'
        : ''
    );
  }, [employees, selectedRegime]);

  useEffect(() => {
    setSelectedMois(trimestres[selectedTrimestre]);
    const updatedEmployees = employees.map(e => {
      const salaries = [
        parseFloat(e.brute1) || 0,
        parseFloat(e.brute2) || 0,
        parseFloat(e.brute3) || 0,
      ];
      const monthSalaries = trimestres[selectedTrimestre].reduce((acc, mois, i) => {
        acc[`brut_${mois}`] = salaries[i].toFixed(2);
        return acc;
      }, {});
      const total = salaries.reduce((sum, salary) => sum + salary, 0);
      return {
        ...e,
        ...monthSalaries,
        brut_trimestre: total.toFixed(2),
      };
    });
    console.log('Updated Employees:', updatedEmployees);
    setEmployees(updatedEmployees);
    setFilteredEmployees(prev => prev.map(e => ({
      ...e,
      ...updatedEmployees.find(emp => emp.ligne === e.ligne),
    })));
  }, [selectedTrimestre]);

  const handleTrimestreChange = (t) => {
    if (trimestres[t]) {
      setSelectedTrimestre(t);
    }
  };

  const handleSocieteChange = (nom) => {
    console.log('Selected societe nom:', nom);
    const societe = societes.find(s => s.nom === nom) || {
      nom: 'Tous',
      adresse: '',
      matriculeFiscal: '',
      numCnss: ''
    };
    setSelectedSocieteData(societe);
  };

  const handleRegimeChange = (regime) => {
    setSelectedRegime(regime);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    const newTotalPages = Math.max(1, Math.ceil(filteredEmployees.length / rowsPerPage));
    if (newPage >= 1 && newPage <= newTotalPages) {
      setCurrentPage(newPage);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const displayMonths = selectedMois;
    for (let p = 1; p <= totalPages; p++) {
      if (p > 1) doc.addPage();

      const start = (p - 1) * rowsPerPage;
      const pageRows = filteredEmployees.slice(start, start + rowsPerPage);
      const pageTotals = displayMonths.map(m =>
        pageRows.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)
      );
      const pageTotalTrim = pageRows
        .reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0)
        .toFixed(2);

      doc.setFontSize(14);
      doc.text('CAISSE NATIONALE DE SÉCURITÉ SOCIALE', 148, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text(`RÉGIME ${selectedRegime.toUpperCase()}`, 148, 28, { align: 'center' });
      doc.setFontSize(10);
      doc.text('DÉCLARATION TRIMESTRIELLE DES SALAIRES ET DES SALAIRES', 148, 36, { align: 'center' });
      let yPos = 44;
      doc.text(
        `Année: ${selectedAnnee} – Trimestre N°: ${selectedTrimestre || 'Non spécifié'} – Page ${p}/${totalPages}`,
        148,
        yPos,
        { align: 'center' }
      );
      yPos += 8;
      if (selectedSocieteData.nom !== 'Tous') {
        doc.text(`Société: ${selectedSocieteData.nom}`, 148, yPos, { align: 'center' });
        yPos += 8;
        doc.text(`N° CNSS Employeur: ${selectedSocieteData.numCnss || 'N/A'} – Matricule Fiscal: ${selectedSocieteData.matriculeFiscal || 'N/A'}`, 148, yPos, { align: 'center' });
        yPos += 8;
        doc.text(selectedSocieteData.adresse || 'N/A', 148, yPos, { align: 'center' });
      }

      autoTable(doc, {
        startY: yPos + 10,
        head: [
          [
            'N° Ligne',
            'N° CNSS',
            'Nom et prénoms',
            'M.E',
            ...displayMonths.map(m => `Brut ${m.charAt(0).toUpperCase() + m.slice(1)}`),
            'Brut Trimestre',
          ],
        ],
        body: pageRows.map(e => [
          e.ligne,
          e.numcnss,
          e.nomprenom,
          e.me,
          ...displayMonths.map(m => e[`brut_${m}`] || '0.00'),
          e.brut_trimestre || '0.00',
        ]),
        foot: [['Total page', '', '', '', ...pageTotals, pageTotalTrim]],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [30, 58, 138], textColor: 255 },
        footStyles: { fillColor: [209, 213, 219] },
      });

      if (p === totalPages) {
        const globalTotals = displayMonths.map(m =>
          filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)
        );
        const globalTotalTrim = filteredEmployees
          .reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0)
          .toFixed(2);
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 5,
          body: [['Total général', '', '', '', ...globalTotals, globalTotalTrim]],
          theme: 'grid',
          styles: { fontSize: 8, fillColor: [209, 213, 219] },
        });
      }
    }

    const filename = `Declaration_CNSS_${selectedAnnee}_T${selectedTrimestre}_${selectedRegime}${
      selectedSocieteData.nom !== 'Tous' ? `_${selectedSocieteData.nom}` : ''
    }.pdf`;
    doc.save(filename);
  };

  const generateExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Déclaration CNSS');
    const displayMonths = selectedMois;

    ws.addRow(['CAISSE NATIONALE DE SÉCURITÉ SOCIALE']).font = { bold: true };
    ws.addRow([`RÉGIME ${selectedRegime.toUpperCase()}`]).font = { bold: true };
    ws.addRow(['DÉCLARATION TRIMESTRIELLE DES SALAIRES ET DES SALAIRES']);
    ws.addRow([`Année: ${selectedAnnee} – Trimestre N°: ${selectedTrimestre || 'Non spécifié'}`]);
    if (selectedSocieteData.nom !== 'Tous') {
      ws.addRow([`Société: ${selectedSocieteData.nom}`]);
      ws.addRow([`N° CNSS Employeur: ${selectedSocieteData.numCnss || 'N/A'} – Matricule Fiscal: ${selectedSocieteData.matriculeFiscal || 'N/A'}`]);
      ws.addRow([selectedSocieteData.adresse || 'N/A']);
    }
    ws.addRow([]);

    const header = [
      'N° Ligne',
      'N° CNSS',
      'Nom et prénoms',
      'M.E',
      ...displayMonths.map(m => `Brut ${m.charAt(0).toUpperCase() + m.slice(1)}`),
      'Brut Trimestre',
    ];
    ws.addRow(header).font = { bold: true };

    filteredEmployees.forEach(e => {
      ws.addRow([
        e.ligne,
        e.numcnss,
        e.nomprenom,
        e.me,
        ...displayMonths.map(m => e[`brut_${m}`] || '0.00'),
        e.brut_trimestre || '0.00',
      ]);
    });

    const totals = displayMonths.map(m =>
      filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)
    );
    const totalTrim = filteredEmployees
      .reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0)
      .toFixed(2);
    ws.addRow(['Total général', '', '', '', ...totals, totalTrim]).font = { bold: true };

    ws.columns = [
      { key: 'ligne', width: 10 },
      { key: 'numcnss', width: 15 },
      { key: 'nomprenom', width: 30 },
      { key: 'me', width: 15 },
      ...displayMonths.map(() => ({ width: 12 })),
      { key: 'brut_trimestre', width: 15 },
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Declaration_CNSS_${selectedAnnee}_T${selectedTrimestre}_${selectedRegime}${
      selectedSocieteData.nom !== 'Tous' ? `_${selectedSocieteData.nom}` : ''
    }.xlsx`;
    saveAs(new Blob([buffer]), filename);
  };

  const generateTextFile = () => {
    const companyCnss = selectedSocieteData.numCnss || '0016391683';
    const regimeCode = regimes.find(r => r.label === selectedRegime)?.code || '0000';
    let textContent = '';

    for (let p = 1; p <= totalPages; p++) {
      const start = (p - 1) * rowsPerPage;
      const pageRows = filteredEmployees.slice(start, start + rowsPerPage);

      pageRows.forEach((e, index) => {
        const lineNum = (index + 1).toString().padStart(2, '0');
        const pageNum = p.toString().padStart(3, '0');
        const nameParts = e.nomprenom.trim().split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ');
        const nameFormatted = lastName ? `${lastName} ${firstName}` : firstName;
        const namePadded = nameFormatted.padEnd(60, ' ');
        const brutTrimestre = (parseFloat(e.brut_trimestre || 0) * 1000).toFixed(0).padStart(10, '0');
        const matricule = e.me.replace(/P4/g, '00').padStart(10, '0');
        const cin = e.cin || 'N/A';
        const soc=e.societe;

        const line = `${companyCnss}${regimeCode}${selectedTrimestre}${selectedAnnee}${pageNum}${lineNum}${e.numcnss}${soc}${namePadded}${cin}${brutTrimestre}${matricule}\n`;
        textContent += line;
      });
    }

    const filename = `Declaration_CNSS_${selectedAnnee}_T${selectedTrimestre}_${selectedRegime}${
      selectedSocieteData.nom !== 'Tous' ? `_${selectedSocieteData.nom}` : ''
    }.txt`;
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, filename);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const displayMonths = selectedMois;
    const html = `
      <html>
      <head>
        <title>Déclaration CNSS</title>
        <style>
          @media print {
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; }
            .hdr { text-align: center; margin-bottom: 15px; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th, td { border: 1px solid #E5E7EB; padding: 12px; text-align: center; }
            th { background: linear-gradient(to bottom, #1E3A8A, #3B82F6); color: #fff; }
            .tot { background: #F1F5F9; font-weight: 600; }
            .gTot { background: #DBEAFE; font-weight: 700; }
          }
        </style>
      </head>
      <body>
        ${Array.from({ length: totalPages }, (_, p) => {
          const start = p * rowsPerPage;
          const pageRows = filteredEmployees.slice(start, start + rowsPerPage);
          const pageTotals = displayMonths.map(m =>
            pageRows.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)
          );
          const pageTotalTrim = pageRows
            .reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0)
            .toFixed(2);

          return `
            <div class="hdr">
              <h4>CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h4>
              <h5>RÉGIME ${selectedRegime.toUpperCase()}</h5>
              <h6>DÉCLARATION TRIMESTRIELLE DES SALAIRES ET DES SALAIRES</h6>
              <p>Année: ${selectedAnnee} – Trimestre N°: ${selectedTrimestre || 'Non spécifié'} – Page ${p + 1}/${totalPages}</p>
              ${selectedSocieteData.nom !== 'Tous' ? `
                <p>Société: ${selectedSocieteData.nom}</p>
                <p>N° CNSS Employeur: ${selectedSocieteData.numCnss || 'N/A'} – Matricule Fiscal: ${selectedSocieteData.matriculeFiscal || 'N/A'}</p>
                <p>${selectedSocieteData.adresse || 'N/A'}</p>
              ` : ''}
            </div>
            <table>
              <thead>
                <tr>
                  <th>N° Ligne</th><th>N° CNSS</th><th>Nom et prénoms</th><th>M.E</th>
                  ${displayMonths.map(m => `<th>Brut ${m.charAt(0).toUpperCase() + m.slice(1)}</th>`).join('')}
                  <th>Brut Trimestre</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows.map(e => `
                  <tr>
                    <td>${e.ligne}</td><td>${e.numcnss}</td><td>${e.nomprenom}</td><td>${e.me}</td>
                    ${displayMonths.map(m => `<td>${e[`brut_${m}`] || '0.00'}</td>`).join('')}
                    <td>${e.brut_trimestre || '0.00'}</td>
                  </tr>`).join('')}
                <tr class="tot">
                  <td colspan="3">Total page</td><td></td>
                  ${pageTotals.map(t => `<td>${t}</td>`).join('')}
                  <td>${pageTotalTrim}</td>
                </tr>
                ${p === totalPages - 1 ? `
                  <tr class="gTot">
                    <td colspan="3">Total général</td><td></td>
                    ${displayMonths.map(m =>
                      `<td>${filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)}</td>`
                    ).join('')}
                    <td>${filteredEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0).toFixed(2)}</td>
                  </tr>` : ''}
              </tbody>
            </table>
            ${p < totalPages - 1 ? '<div style="page-break-after: always"></div>' : ''}
          `;
        }).join('')}
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  if (loading) {
    return (
      <Container className="loading-container">
        <Spinner animation="border" variant="primary" className="spinner-border" />
        <p className="loading-text">Chargement des données...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-5 declaration-container">
      <div className="declaration-card shadow-sm">
        <div className="header-section text-center mb-4">
          <h1 className="header-title">CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h1>
          <h2 className="header-subtitle">RÉGIME {selectedRegime.toUpperCase()}</h2>
          <h3 className="header-description">DÉCLARATION TRIMESTRIELLE DES SALAIRES</h3>
          <p className="header-info">
            Année: {selectedAnnee} – Trimestre N°: {selectedTrimestre || 'Non spécifié'}
          </p>
          {selectedSocieteData.nom !== 'Tous' && (
            <>
              <p className="header-info">Société: {selectedSocieteData.nom}</p>
              <p className="header-info">N° CNSS Employeur: {selectedSocieteData.numCnss || 'N/A'} – Matricule Fiscal: {selectedSocieteData.matriculeFiscal || 'N/A'}</p>
              <p className="header-info">{selectedSocieteData.adresse || 'N/A'}</p>
            </>
          )}
        </div>

        <Row className="filter-section mb-4">
          <Col xs={12} md={3} className="mb-3">
            <Form.Label className="form-label fw-bold">Société</Form.Label>
            <Form.Select
              size="sm"
              value={selectedSocieteData.nom}
              onChange={e => handleSocieteChange(e.target.value)}
              className="custom-select"
            >
              {societes.map(s => (
                <option key={s.nom} value={s.nom}>
                  {s.nom}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={3} className="mb-3">
            <Form.Label className="form-label fw-bold">Régime</Form.Label>
            <Form.Select
              size="sm"
              value={selectedRegime}
              onChange={e => handleRegimeChange(e.target.value)}
              className="custom-select"
            >
              <option value="Tous">Tous</option>
              {regimes.map(r => (
                <option key={r.label} value={r.label}>
                  {r.label}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={3} className="mb-3">
            <Form.Label className="form-label fw-bold">Année</Form.Label>
            <Form.Select
              size="sm"
              value={selectedAnnee}
              onChange={e => setSelectedAnnee(e.target.value)}
              className="custom-select"
            >
              {annees.map(a => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={3} className="mb-3">
            <Form.Label className="form-label fw-bold">Trimestre</Form.Label>
            <div className="d-flex flex-wrap gap-3">
              {Object.keys(trimestres).map(t => (
                <Form.Check
                  key={t}
                  type="radio"
                  id={`trimestre-${t}`}
                  name="trimestre"
                  label={`Trimestre ${t}`}
                  checked={selectedTrimestre === t}
                  onChange={() => handleTrimestreChange(t)}
                  className="form-check"
                />
              ))}
            </div>
          </Col>
        </Row>

        {errorMessage && (
          <Alert variant="warning" className="text-center">
            {errorMessage}
          </Alert>
        )}

        <div className="table-responsive mb-4">
          <Table bordered hover className="custom-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>N° Ligne</th>
                <th style={{ width: '120px' }}>N° CNSS</th>
                <th style={{ width: '200px' }}>Nom et prénoms</th>
                <th style={{ width: '100px' }}>M.E</th>
                {selectedMois.map(m => (
                  <th key={m} style={{ width: '120px' }}>
                    Brut {m.charAt(0).toUpperCase() + m.slice(1)}
                  </th>
                ))}
                <th style={{ width: '120px' }}>Brut Trimestre</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEmployees.length > 0 ? (
                paginatedEmployees.map(e => (
                  <tr key={e.ligne}>
                    <td>{e.ligne}</td>
                    <td>{e.numcnss}</td>
                    <td>{e.nomprenom}</td>
                    <td>{e.me}</td>
                    {selectedMois.map(m => (
                      <td key={m}>{e[`brut_${m}`] || '0.00'}</td>
                    ))}
                    <td>{e.brut_trimestre || '0.00'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4 + selectedMois.length} className="text-center py-4">
                    {errorMessage || 'Aucune donnée disponible. Vérifiez les filtres ou la connexion au serveur.'}
                  </td>
                </tr>
              )}
              {paginatedEmployees.length > 0 && (
                <tr className="table-total">
                  <td colSpan={3}>Total page</td>
                  <td></td>
                  {selectedMois.map(m => (
                    <td key={m}>
                      {paginatedEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)}
                    </td>
                  ))}
                  <td>
                    {paginatedEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0).toFixed(2)}
                  </td>
                </tr>
              )}
              {totalPages > 1 && filteredEmployees.length > 0 && (
                <tr className="table-grand-total">
                  <td colSpan={3}>Total général</td>
                  <td></td>
                  {selectedMois.map(m => (
                    <td key={m}>
                      {filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`] || 0), 0).toFixed(2)}
                    </td>
                  ))}
                  <td>
                    {filteredEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre || 0), 0).toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>

        <div className="pagination-section d-flex justify-content-center align-items-center mb-4">
          <Button
            variant="outline-primary"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className="pagination-btn prev-btn"
          >
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="bi bi-chevron-left">
              <path
                fillRule="evenodd"
                d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
              />
            </svg>
            Précédent
          </Button>
          <span className="page-info mx-3">
            Page {currentPage} sur {totalPages}
          </span>
          {[...Array(totalPages)].map((_, i) => (
            <Button
              key={i}
              variant={currentPage === i + 1 ? 'primary' : 'outline-primary'}
              size="sm"
              onClick={() => handlePageChange(i + 1)}
              className={`pagination-btn page-btn ${currentPage === i + 1 ? 'active' : ''}`}
            >
              {i + 1}
            </Button>
          ))}
          <Button
            variant="outline-primary"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            className="pagination-btn next-btn"
          >
            Suivant
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="bi bi-chevron-right">
              <path
                fillRule="evenodd"
                d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
              />
            </svg>
          </Button>
        </div>

        <div className="d-flex justify-content-end gap-2">
          <Button variant="secondary" onClick={handlePrint} className="export-btn">
            Imprimer
          </Button>
          <Button variant="success" onClick={generateExcel} className="export-btn">
            Excel
          </Button>
          <Button variant="primary" onClick={generatePDF} className="export-btn">
            PDF
          </Button>
          <Button variant="info" onClick={generateTextFile} className="export-btn">
            Texte
          </Button>
        </div>
      </div>
    </Container>
  );
};

export default DeclarationCNSS;