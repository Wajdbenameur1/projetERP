// DeclarationCNSS.jsx - Professional CNSS Declaration System
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Button, Table, Form, Container, Row, Col, Spinner } from 'react-bootstrap';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import './DeclarationCNSS.css'; // Custom CSS file for styling

const DeclarationCNSS = () => {
  // Constants
  const rowsPerPage = 12;

  const trimestres = {
    '1': ['janvier', 'février', 'mars'],
    '2': ['avril', 'mai', 'juin'],
    '3': ['juillet', 'août', 'septembre'],
    '4': ['octobre', 'novembre', 'décembre'],
  };

  const allMonths = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
  ];

  // State Management
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [societes, setSocietes] = useState([]);
  const [regimes, setRegimes] = useState([]);
  const [selectedSociete, setSelectedSociete] = useState('Tous');
  const [selectedRegime, setSelectedRegime] = useState('Tous');
  const [selectedTrimestre, setSelectedTrimestre] = useState(null); // Track selected semester
  const [selectedMois, setSelectedMois] = useState(['brut1', 'brut2', 'brut3']); // Default to brut1, brut2, brut3

  // Data Fetching
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get('http://localhost:5000/api/employers');

        // Build unique filter lists & rows
        const rows = data.map((e, idx) => {
          const salaries = [
            parseFloat(e.brute1) || 0,
            parseFloat(e.brute2) || 0,
            parseFloat(e.brute3) || 0,
          ];
          const total = salaries.reduce((a, b) => a + b, 0);

          return {
            ligne: idx + 1,
            numcnss: e.numcnss,
            nomprenom: e.nom,
            me: e.matricule,
            societe: String(e.societe || '00').padStart(2, '0'),
            regime: e.regime || 'KARAMA',
            ...selectedMois.reduce((acc, mois, i) => {
              acc[`brut_${mois}`] = salaries[i].toFixed(2);
              return acc;
            }, {}),
            brut_trimestre: total.toFixed(2),
          };
        });

        setEmployees(rows);
        setSocietes(['Tous', ...new Set(rows.map(r => r.societe))]);
        setRegimes(['Tous', ...new Set(rows.map(r => r.regime))]);
      } catch (err) {
        console.error(err);
        alert('Erreur lors de la récupération des données.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedMois]);

  // Filtering
  useEffect(() => {
    let filtered = employees;
    if (selectedSociete !== 'Tous')
      filtered = filtered.filter(e => e.societe === selectedSociete);
    if (selectedRegime !== 'Tous') {
      filtered = filtered.filter(e => e.regime === selectedRegime);
      if (selectedRegime === 'KARAMA') {
        filtered = filtered.filter(e => parseFloat(e.brut_trimestre) > 600.0);
      }
    }
    setFilteredEmployees(filtered);
    setCurrentPage(1);
  }, [employees, selectedSociete, selectedRegime]);

  // Update selectedMois based on selectedTrimestre
  useEffect(() => {
    if (selectedTrimestre && trimestres[selectedTrimestre]) {
      setSelectedMois(trimestres[selectedTrimestre]);
    } else {
      setSelectedMois(['brut1', 'brut2', 'brut3']);
    }
  }, [selectedTrimestre]);

  // Pagination
  const totalPages = Math.ceil(filteredEmployees.length / rowsPerPage);
  const paginatedEmployees = useMemo(
    () => filteredEmployees.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage),
    [filteredEmployees, currentPage]
  );

  const handleMonthToggle = (m) =>
    setSelectedMois(prev =>
      prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]
    );

  // Export Helpers
  const generatePDF = () => {
    const doc = new jsPDF();
    const totalPdfPages = Math.ceil(filteredEmployees.length / rowsPerPage);

    for (let p = 1; p <= totalPdfPages; p++) {
      if (p > 1) doc.addPage();

      const start = (p - 1) * rowsPerPage;
      const pageRows = filteredEmployees.slice(start, start + rowsPerPage);
      const pageTotals = selectedMois.map(m =>
        pageRows.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)
      );
      const pageTotalTrim = pageRows
        .reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0)
        .toFixed(2);

      doc.setFontSize(14);
      doc.text('CAISSE NATIONALE DE SÉCURITÉ SOCIALE', 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text('RÉGIME KARAMA', 105, 28, { align: 'center' });
      doc.text('DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES', 105, 36, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Année: 2025 – Trimestre N°: ${selectedTrimestre || 'Non spécifié'} – Page ${p}/${totalPdfPages}`, 105, 44, { align: 'center' });

      autoTable(doc, {
        startY: 54,
        head: [
          [
            'N° Ligne',
            'N° CNSS',
            'Nom et prénoms',
            'M.E',
            ...selectedMois.map(m => `Brut ${m}`),
            'Brut Trimestre',
          ],
        ],
        body: pageRows.map(e => [
          e.ligne,
          e.numcnss,
          e.nomprenom,
          e.me,
          ...selectedMois.map(m => e[`brut_${m}`]),
          e.brut_trimestre,
        ]),
        foot: [['Total page', '', '', '', ...pageTotals, pageTotalTrim]],
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [30, 58, 138], textColor: 255 },
        footStyles: { fillColor: [209, 213, 219] },
      });

      if (p === totalPdfPages) {
        const globalTotals = selectedMois.map(m =>
          filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)
        );
        const globalTotalTrim = filteredEmployees
          .reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0)
          .toFixed(2);
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 5,
          body: [['Total général', '', '', '', ...globalTotals, globalTotalTrim]],
          theme: 'grid',
          styles: { fillColor: [209, 213, 219] },
        });
      }
    }

    const filename = `Declaration_CNSS_T${selectedTrimestre || 'Default'}${
      selectedSociete !== 'Tous' ? `_${selectedSociete}` : ''
    }${selectedRegime !== 'Tous' ? `_${selectedRegime}` : ''}.pdf`;
    doc.save(filename);
  };

  const generateExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Déclaration CNSS');

    ws.addRow(['CAISSE NATIONALE DE SÉCURITÉ SOCIALE']).font = { bold: true };
    ws.addRow(['RÉGIME KARAMA']).font = { bold: true };
    ws.addRow(['DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES']);
    ws.addRow([`Année: 2025 – Trimestre N°: ${selectedTrimestre || 'Non spécifié'}`]);
    ws.addRow(['N° CNSS Employeur: 50065a – Matricule Fiscal: 139341/DAM/000']);
    ws.addRow(['ACTIVITÉ ÉLECTROMÉNAGER ORIENT – LOT N°54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN']);
    if (selectedSociete !== 'Tous') ws.addRow([`Société: ${selectedSociete}`]);
    if (selectedRegime !== 'Tous') ws.addRow([`Régime: ${selectedRegime}`]);
    ws.addRow([]);

    const header = [
      'N° Ligne',
      'N° CNSS',
      'Nom et prénoms',
      'M.E',
      ...selectedMois.map(m => `Brut ${m}`),
      'Brut Trimestre',
    ];
    ws.addRow(header).font = { bold: true };

    filteredEmployees.forEach(e => {
      ws.addRow([
        e.ligne,
        e.numcnss,
        e.nomprenom,
        e.me,
        ...selectedMois.map(m => e[`brut_${m}`]),
        e.brut_trimestre,
      ]);
    });

    const totals = selectedMois.map(m =>
      filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)
    );
    const totalTrim = filteredEmployees
      .reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0)
      .toFixed(2);
    ws.addRow(['Total général', '', '', '', ...totals, totalTrim]).font = { bold: true };

    ws.columns = [
      { key: 'ligne', width: 10 },
      { key: 'numcnss', width: 15 },
      { key: 'nomprenom', width: 30 },
      { key: 'me', width: 15 },
      ...selectedMois.map(() => ({ width: 12 })),
      { key: 'brut_trimestre', width: 15 },
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Declaration_CNSS_T${selectedTrimestre || 'Default'}${
      selectedSociete !== 'Tous' ? `_${selectedSociete}` : ''
    }${selectedRegime !== 'Tous' ? `_${selectedRegime}` : ''}.xlsx`;
    saveAs(new Blob([buffer]), filename);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const html = `
      <html>
      <head>
        <title>Déclaration CNSS</title>
        <style>
          @media print {
            body { font-family: Arial; margin: 0; padding: 20px; }
            .hdr { text-align:center; margin-bottom: 15px; font-size: 12px; }
            table { width:100%; border-collapse: collapse; font-size: 10px; }
            th, td { border: 1px solid #000; padding: 4px; }
            th { background:#1E3A8A; color:#fff; }
            .tot { background:#E5E7EB; font-weight:bold; }
            .gTot { background:#D1D5DB; font-weight:bold; }
          }
        </style>
      </head>
      <body>
        ${Array.from({ length: totalPages }, (_, p) => {
          const start = p * rowsPerPage;
          const pageRows = filteredEmployees.slice(start, start + rowsPerPage);
          const pageTotals = selectedMois.map(m =>
            pageRows.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)
          );
          const pageTotalTrim = pageRows
            .reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0)
            .toFixed(2);

          return `
            <div class="hdr">
              <h4>CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h4>
              <h5>RÉGIME KARAMA</h5>
              <h6>DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES</h6>
              <p>Année: 2025 – Trimestre N°: ${selectedTrimestre || 'Non spécifié'} – Page ${p + 1}/${totalPages}</p>
              ${selectedSociete !== 'Tous' ? `<p>Société: ${selectedSociete}</p>` : ''}
              ${selectedRegime !== 'Tous' ? `<p>Régime: ${selectedRegime}</p>` : ''}
            </div>
            <table>
              <thead>
                <tr>
                  <th>N° Ligne</th><th>N° CNSS</th><th>Nom et prénoms</th><th>M.E</th>
                  ${selectedMois.map(m => `<th>Brut ${m}</th>`).join('')}
                  <th>Brut Trimestre</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows.map(e => `
                  <tr>
                    <td>${e.ligne}</td><td>${e.numcnss}</td><td>${e.nomprenom}</td><td>${e.me}</td>
                    ${selectedMois.map(m => `<td>${e[`brut_${m}`]}</td>`).join('')}
                    <td>${e.brut_trimestre}</td>
                  </tr>`).join('')}
                <tr class="tot">
                  <td colspan="3">Total page</td><td></td>
                  ${pageTotals.map(t => `<td>${t}</td>`).join('')}
                  <td>${pageTotalTrim}</td>
                </tr>
                ${p === totalPages - 1 ? `
                  <tr class="gTot">
                    <td colspan="3">Total général</td><td></td>
                    ${selectedMois.map(m =>
                      `<td>${filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)}</td>`
                    ).join('')}
                    <td>${filteredEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0).toFixed(2)}</td>
                  </tr>` : ''}
              </tbody>
            </table>
            ${p < totalPages - 1 ? '<div style="page-break-after:always"></div>' : ''}
          `;
        }).join('')}
      </body></html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  /* ---------- render ---------- */
  if (loading) return (
    <Container className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
      <Spinner animation="border" variant="primary" />
    </Container>
  );

  return (
    <Container className="py-4">
      <div className="card shadow-lg p-4 declaration-card">
        {/* Header */}
        <div className="header-section text-center py-3 mb-4">
          <h4 className="text-white fw-bold mb-2">CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h4>
          <h5 className="text-white fw-bold mb-2">RÉGIME KARAMA</h5>
          <h6 className="mb-2">DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES</h6>
          <p className="mb-0">Année: 2025 – Trimestre N°: {selectedTrimestre || 'Non spécifié'}</p>
          <p className="mb-0">N° CNSS Employeur: 50065a – Matricule Fiscal: 139341/DAM/000</p>
          <p className="mb-0">ACTIVITÉ ÉLECTROMÉNAGER ORIENT – ADRESSE LOT N° 54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN</p>
        </div>

        {/* Filters and Semester Selection */}
        <Row className="mb-4 filter-section">
          <Col md={3}>
            <Form.Label className="form-label">Société</Form.Label>
            <Form.Select size="sm" value={selectedSociete} onChange={e => setSelectedSociete(e.target.value)} className="custom-select">
              {societes.map(s => <option key={s} value={s}>{s}</option>)}
            </Form.Select>
          </Col>
          <Col md={3}>
            <Form.Label className="form-label">Régime</Form.Label>
            <Form.Select size="sm" value={selectedRegime} onChange={e => setSelectedRegime(e.target.value)} className="custom-select">
              {regimes.map(r => <option key={r} value={r}>{r}</option>)}
            </Form.Select>
          </Col>
          <Col md={6}>
            <Form.Label className="form-label">Sélectionner un trimestre</Form.Label>
            <div className="d-flex gap-3">
              {Object.keys(trimestres).map((t) => (
                <Form.Check
                  key={t}
                  type="checkbox"
                  id={`semester-${t}`}
                  label={`Trimestre ${t}`}
                  checked={selectedTrimestre === t}
                  onChange={(e) => setSelectedTrimestre(e.target.checked ? t : null)}
                />
              ))}
            </div>
          </Col>
        </Row>

        {/* Table */}
        <div className="table-responsive mb-4">
          <Table bordered hover className="custom-table">
            <thead>
              <tr>
                <th style={{ display: 'table-cell' }}>N° Ligne</th>
                <th style={{ display: 'table-cell' }}>N° CNSS</th>
                <th style={{ display: 'table-cell' }}>Nom et prénoms</th>
                <th style={{ display: 'table-cell' }}>M.E</th>
                {selectedMois.map(m => (
                  <th key={m} style={{ display: 'table-cell' }}>Brut {m}</th>
                ))}
                <th style={{ display: 'table-cell' }}>Brut Trimestre</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEmployees.length > 0 ? (
                paginatedEmployees.map(e => (
                  <tr key={e.ligne}>
                    <td style={{ display: 'table-cell' }}>{e.ligne}</td>
                    <td style={{ display: 'table-cell' }}>{e.numcnss}</td>
                    <td style={{ display: 'table-cell' }}>{e.nomprenom}</td>
                    <td style={{ display: 'table-cell' }}>{e.me}</td>
                    {selectedMois.map(m => (
                      <td key={m} style={{ display: 'table-cell' }}>{e[`brut_${m}`]}</td>
                    ))}
                    <td style={{ display: 'table-cell' }}>{e.brut_trimestre}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4 + selectedMois.length} style={{ display: 'table-cell', textAlign: 'center' }}>
                    Aucune donnée disponible
                  </td>
                </tr>
              )}
              {paginatedEmployees.length > 0 && (
                <tr className="table-total">
                  <td colSpan={3} style={{ display: 'table-cell' }}>Total page</td>
                  <td style={{ display: 'table-cell' }}></td>
                  {selectedMois.map(m => (
                    <td key={m} style={{ display: 'table-cell' }}>
                      {paginatedEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)}
                    </td>
                  ))}
                  <td style={{ display: 'table-cell' }}>
                    {paginatedEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0).toFixed(2)}
                  </td>
                </tr>
              )}
              {totalPages > 1 && filteredEmployees.length > 0 && (
                <tr className="table-grand-total">
                  <td colSpan={3} style={{ display: 'table-cell' }}>Total général</td>
                  <td style={{ display: 'table-cell' }}></td>
                  {selectedMois.map(m => (
                    <td key={m} style={{ display: 'table-cell' }}>
                      {filteredEmployees.reduce((sum, e) => sum + parseFloat(e[`brut_${m}`]), 0).toFixed(2)}
                    </td>
                  ))}
                  <td style={{ display: 'table-cell' }}>
                    {filteredEmployees.reduce((sum, e) => sum + parseFloat(e.brut_trimestre), 0).toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="d-flex justify-content-center align-items-center mb-4 pagination-section">
          <Button
            variant="outline-primary"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="pagination-btn prev-btn me-3"
          >
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="bi bi-chevron-left">
              <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
            </svg>
            Précédent
          </Button>
          <span className="page-info mx-3">Page {currentPage} sur {totalPages}</span>
          {[...Array(totalPages)].map((_, i) => (
            <Button
              key={i}
              variant={currentPage === i + 1 ? 'primary' : 'outline-primary'}
              size="sm"
              onClick={() => setCurrentPage(i + 1)}
              className="pagination-btn page-btn me-2"
            >
              {i + 1}
            </Button>
          ))}
          <Button
            variant="outline-primary"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="pagination-btn next-btn ms-3"
          >
            Suivant
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="bi bi-chevron-right">
              <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
            </svg>
          </Button>
        </div>

        {/* Export buttons */}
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
        </div>
      </div>
    </Container>
  );
};

export default DeclarationCNSS;