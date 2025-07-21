import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button, Table, Form } from 'react-bootstrap';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const DeclarationCNSS = () => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [societes, setSocietes] = useState([]);
  const [selectedSociete, setSelectedSociete] = useState('Tous');
  const [selectedTrimestre, setSelectedTrimestre] = useState('2');
  const [selectedMois, setSelectedMois] = useState(['avril', 'mai', 'juin']);
  const rowsPerPage = 12;

  const trimestres = {
    '1': ['janvier', 'fevrier', 'mars'],
    '2': ['avril', 'mai', 'juin'],
    '3': ['juillet', 'aout', 'septembre'],
    '4': ['octobre', 'novembre', 'decembre']
  };

  const allMonths = [
    'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'december'
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const empResponse = await axios.get('http://localhost:5000/api/employers');
        const salaryResponse = await axios.get('http://localhost:5000/api/employers/salairebrut');

        const employeesData = empResponse.data;
        const salaireBrutData = salaryResponse.data;

        // Extraire les sociétés uniques
        const uniqueSocietes = [...new Set(employeesData.map(emp => emp.societe))];
        setSocietes(['Tous', ...uniqueSocietes]);

        const salariesData = [];
        salaireBrutData.forEach(row => {
          selectedMois.forEach(mois => {
            if (row[mois] && parseFloat(row[mois]) > 0) {
              salariesData.push({
                matricule: row.matricule,
                mois: mois.toLowerCase(),
                salaire: parseFloat(row[mois])
              });
            }
          });
        });

        const combinedData = employeesData.map((emp, index) => {
          const monthSalaries = selectedMois.map(mois => 
            salariesData.find(s => s.matricule === emp.matricule && s.mois === mois)?.salaire || 0
          );
          
          const totalTrimestre = monthSalaries.reduce((sum, salary) => sum + salary, 0);

          return {
            ligne: index + 1,
            numcnss: emp.numcnss,
            nomprenom: `${emp.nom} ${emp.prenom}`,
            me: emp.matricule, // Utilisation du matricule de l'employé au lieu de 'E' pour Karama
            ...selectedMois.reduce((acc, mois, i) => {
              acc[`brut_${mois}`] = monthSalaries[i].toFixed(2);
              return acc;
            }, {}),
            brut_trimestre: totalTrimestre.toFixed(2),
            societe: emp.societe || 'Non spécifié'
          };
        });

        setEmployees(combinedData);
        setFilteredEmployees(combinedData);
      } catch (error) {
        console.error('Erreur:', error.message);
        alert('Erreur lors de la récupération des données.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedMois]);

  useEffect(() => {
    if (selectedSociete === 'Tous') {
      setFilteredEmployees(employees);
    } else {
      const filtered = employees.filter(emp => emp.societe === selectedSociete);
      setFilteredEmployees(filtered);
    }
    setCurrentPage(1);
  }, [selectedSociete, employees]);

  useEffect(() => {
    setSelectedMois(trimestres[selectedTrimestre]);
  }, [selectedTrimestre]);

  const handleMonthToggle = (month) => {
    setSelectedMois(prev => 
      prev.includes(month) 
        ? prev.filter(m => m !== month) 
        : [...prev, month]
    );
  };

  const totalPages = Math.ceil(filteredEmployees.length / rowsPerPage);
  const paginatedEmployees = filteredEmployees.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleSocieteChange = (e) => {
    setSelectedSociete(e.target.value);
  };

  const handleTrimestreChange = (e) => {
    setSelectedTrimestre(e.target.value);
  };

  const handlePrint = () => {
    const printContent = `
      <html>
        <head>
          <title>Déclaration CNSS</title>
          <style>
            @media print {
              body { font-family: Arial; margin: 0; padding: 20px; }
              .print-header { text-align: center; margin-bottom: 20px; }
              .print-header h4 { font-size: 14px; font-weight: bold; margin: 0; }
              .print-header h5 { font-size: 12px; font-weight: bold; margin: 5px 0; }
              .print-header h6 { font-size: 10px; margin: 5px 0; }
              .print-header p { font-size: 10px; margin: 5px 0; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              th, td { border: 1px solid #000; padding: 5px; text-align: left; font-size: 10px; }
              th { background-color: #000; color: #fff; }
              .total-row { background-color: #e0e0e0; font-weight: bold; }
              .grand-total-row { background-color: #f0f0f0; font-weight: bold; }
              .print-footer { text-align: right; font-size: 10px; margin-top: 20px; }
              .page-break { page-break-after: always; }
            }
          </style>
        </head>
        <body>
          ${Array.from({ length: totalPages }, (_, pageIndex) => {
            const startIdx = pageIndex * rowsPerPage;
            const endIdx = Math.min((pageIndex + 1) * rowsPerPage, filteredEmployees.length);
            const pageEmployees = filteredEmployees.slice(startIdx, endIdx);
            
            const pageTotals = selectedMois.map(mois => 
              pageEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)
            );
            const pageTotalTrimestre = pageEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2);
            
            return `
              <div class="print-header">
                <h4>CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h4>
                <h5>RÉGIME KARAMA</h5>
                <h6>DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES</h6>
                <p>Année: 2025  Trimestre N°: ${selectedTrimestre} - Page ${pageIndex + 1}/${totalPages}</p>
                <p>N° CNSS Employeur: 50065a  Matricule Fiscal Employeur: 139341/DAM/000</p>
                <p>ACTIVITÉ ÉLECTROMÉNAGER ORIENT - LOT N° 54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN</p>
                ${selectedSociete !== 'Tous' ? `<p>Société: ${selectedSociete}</p>` : ''}
              </div>
              
              <table>
                <thead>
                  <tr>
                    <th>N° Ligne</th>
                    <th>N° CNSS</th>
                    <th>Nom et prénoms</th>
                    <th>M.E</th>
                    ${selectedMois.map(mois => `<th>Brut ${mois.charAt(0).toUpperCase() + mois.slice(1)}</th>`).join('')}
                    <th>Brut Trimestre</th>
                  </tr>
                </thead>
                <tbody>
                  ${pageEmployees.map(emp => `
                    <tr>
                      <td>${emp.ligne}</td>
                      <td>${emp.numcnss}</td>
                      <td>${emp.nomprenom}</td>
                      <td>${emp.me}</td>
                      ${selectedMois.map(mois => `<td>${emp[`brut_${mois}`]}</td>`).join('')}
                      <td>${emp.brut_trimestre}</td>
                    </tr>
                  `).join('')}
                  <tr class="total-row">
                    <td colspan="3">Total page</td>
                    <td></td>
                    ${pageTotals.map(total => `<td>${total}</td>`).join('')}
                    <td>${pageTotalTrimestre}</td>
                  </tr>
                  ${pageIndex === totalPages - 1 ? `
                    <tr class="grand-total-row">
                      <td colspan="3">Total général</td>
                      <td></td>
                      ${selectedMois.map(mois => 
                        `<td>${filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)}</td>`
                      ).join('')}
                      <td>${filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2)}</td>
                    </tr>
                  ` : ''}
                </tbody>
              </table>
              
              <div class="print-footer">
                <p>Déclaration sur l'honneur</p>
                <p>Page N° ${pageIndex + 1} - ${pageIndex + 1 === totalPages ? 'DERNIÈRE PAGE' : ''}</p>
                ${pageIndex + 1 === totalPages ? '<p>Cachet et signature de l\'Entreprise</p>' : ''}
              </div>
              
              ${pageIndex < totalPages - 1 ? '<div class="page-break"></div>' : ''}
            `;
          }).join('')}
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const totalPdfPages = Math.ceil(filteredEmployees.length / rowsPerPage);
    
    for (let page = 1; page <= totalPdfPages; page++) {
      if (page > 1) {
        doc.addPage();
      }
      
      const startIdx = (page - 1) * rowsPerPage;
      const endIdx = Math.min(page * rowsPerPage, filteredEmployees.length);
      const pageEmployees = filteredEmployees.slice(startIdx, endIdx);
      
      const pageTotals = selectedMois.map(mois => 
        pageEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)
      );
      const pageTotalTrimestre = pageEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(14);
      doc.text('CAISSE NATIONALE DE SÉCURITÉ SOCIALE', 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text('RÉGIME KARAMA', 105, 28, { align: 'center' });
      doc.text('DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES', 105, 36, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Année: 2025  Trimestre N°: ${selectedTrimestre} - Page ${page}/${totalPdfPages}`, 105, 44, { align: 'center' });
      doc.text('N° CNSS Employeur: 50065a', 20, 54);
      doc.text('Matricule Fiscal Employeur: 139341/DAM/000', 20, 58);
      doc.text('ACTIVITÉ ÉLECTROMÉNAGER ORIENT', 150, 54);
      doc.text('LOT N° 54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN', 150, 58);

      if (selectedSociete !== 'Tous') {
        doc.text(`Société: ${selectedSociete}`, 20, 62);
      }

      const headers = ['N° Ligne', 'N° CNSS', 'Nom et prénoms', 'M.E', 
        ...selectedMois.map(m => `Brut ${m.charAt(0).toUpperCase() + m.slice(1)}`), 
        'Brut Trimestre'
      ];

      autoTable(doc, {
        startY: selectedSociete !== 'Tous' ? 74 : 70,
        head: [headers],
        body: pageEmployees.map(emp => [
          emp.ligne,
          emp.numcnss,
          emp.nomprenom,
          emp.me,
          ...selectedMois.map(mois => emp[`brut_${mois}`]),
          emp.brut_trimestre,
        ]),
        foot: [
          ['Total page', '', '', '', ...pageTotals, pageTotalTrimestre],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: [0, 0, 0] },
        headStyles: { fillColor: [0, 0, 0], textColor: [255, 255, 255], fontSize: 8 },
        footStyles: { fillColor: [200, 200, 200], textColor: [0, 0, 0], fontSize: 8 },
      });

      if (page === totalPdfPages) {
        const globalTotals = selectedMois.map(mois => 
          filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)
        );
        const globalTotalTrimestre = filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2);
        
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 5,
          body: [
            ['Total général', '', '', '', ...globalTotals, globalTotalTrimestre]
          ],
          theme: 'grid',
          styles: { fillColor: [200, 200, 200], textColor: [0, 0, 0], fontSize: 8, cellPadding: 2 },
        });
      }

      doc.text('Déclaration sur l\'honneur', 20, doc.lastAutoTable.finalY + 10);
      doc.text(`Page N° ${page} - ${page === totalPdfPages ? 'DERNIÈRE PAGE' : ''}`, 150, doc.lastAutoTable.finalY + 10);
      
      if (page === totalPdfPages) {
        doc.text('Cachet et signature de l\'Entreprise', 150, doc.lastAutoTable.finalY + 15);
      }
    }

    const filename = selectedSociete !== 'Tous' 
      ? `Declaration_CNSS_Trimestre${selectedTrimestre}_${selectedSociete}.pdf` 
      : `Declaration_CNSS_Trimestre${selectedTrimestre}.pdf`;
    doc.save(filename);
  };

  const generateExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Déclaration CNSS');

    worksheet.addRow(['CAISSE NATIONALE DE SÉCURITÉ SOCIALE']).font = { bold: true };
    worksheet.addRow(['RÉGIME KARAMA']).font = { bold: true };
    worksheet.addRow(['DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES']);
    worksheet.addRow([`Année: 2025  Trimestre N°: ${selectedTrimestre}`]);
    worksheet.addRow(['N° CNSS Employeur: 50065a  Matricule Fiscal Employeur: 139341/DAM/000']);
    worksheet.addRow(['ACTIVITÉ ÉLECTROMÉNAGER ORIENT - LOT N° 54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN']);
    
    if (selectedSociete !== 'Tous') {
      worksheet.addRow([`Société: ${selectedSociete}`]);
    }
    
    worksheet.addRow([]);

    const totalExcelPages = Math.ceil(filteredEmployees.length / rowsPerPage);
    
    for (let page = 1; page <= totalExcelPages; page++) {
      const startIdx = (page - 1) * rowsPerPage;
      const endIdx = Math.min(page * rowsPerPage, filteredEmployees.length);
      const pageEmployees = filteredEmployees.slice(startIdx, endIdx);
      
      if (totalExcelPages > 1) {
        worksheet.addRow([`Page ${page}/${totalExcelPages}`]).font = { bold: true };
      }
      
      worksheet.addRow([
        'N° Ligne',
        'N° CNSS',
        'Nom et prénoms',
        'M.E',
        ...selectedMois.map(m => `Brut ${m.charAt(0).toUpperCase() + m.slice(1)}`),
        'Brut Trimestre',
      ]).font = { bold: true };

      pageEmployees.forEach(emp => {
        worksheet.addRow([
          emp.ligne,
          emp.numcnss,
          emp.nomprenom,
          emp.me,
          ...selectedMois.map(mois => emp[`brut_${mois}`]),
          emp.brut_trimestre,
        ]);
      });

      const pageTotals = selectedMois.map(mois => 
        pageEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)
      );
      const pageTotalTrimestre = pageEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2);
      
      worksheet.addRow(['Total page', '', '', '', ...pageTotals, pageTotalTrimestre])
        .font = { bold: true };
      
      if (page < totalExcelPages) {
        worksheet.addRow([]);
      }
    }

    if (totalExcelPages > 1) {
      const globalTotals = selectedMois.map(mois => 
        filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)
      );
      const globalTotalTrimestre = filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2);
      
      worksheet.addRow(['Total général', '', '', '', ...globalTotals, globalTotalTrimestre])
        .font = { bold: true };
    }

    const columns = [
      { key: 'ligne', width: 10 },
      { key: 'numcnss', width: 15 },
      { key: 'nomprenom', width: 30 },
      { key: 'me', width: 15 }, // Largeur augmentée pour le matricule
      ...selectedMois.map(m => ({ key: `brut_${m}`, width: 12 })),
      { key: 'brut_trimestre', width: 15 }
    ];

    worksheet.columns = columns;

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = selectedSociete !== 'Tous' 
      ? `Declaration_CNSS_Trimestre${selectedTrimestre}_${selectedSociete}.xlsx` 
      : `Declaration_CNSS_Trimestre${selectedTrimestre}.xlsx`;
    saveAs(new Blob([buffer]), filename);
  };

  return (
    <div className="container py-5" style={{ maxWidth: '1200px' }}>
      {loading ? (
        <p>Chargement des données...</p>
      ) : (
        <div className="card shadow p-3" style={{ border: '1px solid #000' }}>
          <div style={{ textAlign: 'center', padding: '10px', borderBottom: '1px solid #000' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 'bold', margin: '0' }}>CAISSE NATIONALE DE SÉCURITÉ SOCIALE</h4>
            <h5 style={{ fontSize: '12px', fontWeight: 'bold', margin: '5px 0' }}>RÉGIME KARAMA</h5>
            <h6 style={{ fontSize: '10px', margin: '5px 0' }}>DÉCLARATION TRIMESTRIELLE DES SALARIÉS ET DES SALAIRES</h6>
            <p style={{ fontSize: '10px', margin: '5px 0' }}>Année: 2025  Trimestre N°: {selectedTrimestre}</p>
            <p style={{ fontSize: '10px', margin: '5px 0' }}>N° CNSS Employeur: 50065a  Matricule Fiscal Employeur: 139341/DAM/000</p>
            <p style={{ fontSize: '10px', margin: '5px 0' }}>ACTIVITÉ ÉLECTROMÉNAGER ORIENT - LOT N° 54 ZI HAMMAM ZRIBA 4 1152 ZAGHOUAN</p>
          </div>

          <div className="mt-3 mb-3">
            <div className="row">
              <div className="col-md-4">
                <Form.Group controlId="societeFilter" className="d-flex align-items-center">
                  <Form.Label className="me-2 mb-0" style={{ minWidth: '80px' }}>Société:</Form.Label>
                  <Form.Select 
                    value={selectedSociete}
                    onChange={handleSocieteChange}
                    size="sm"
                    style={{ width: '200px' }}
                  >
                    {societes.map((societe, index) => (
                      <option key={index} value={societe}>{societe}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </div>
              <div className="col-md-4">
                <Form.Group controlId="trimestreFilter" className="d-flex align-items-center">
                  <Form.Label className="me-2 mb-0" style={{ minWidth: '80px' }}>Trimestre:</Form.Label>
                  <Form.Select 
                    value={selectedTrimestre}
                    onChange={handleTrimestreChange}
                    size="sm"
                    style={{ width: '100px' }}
                  >
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                  </Form.Select>
                </Form.Group>
              </div>
              <div className="col-md-4">
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {filteredEmployees.length} employé(s) trouvé(s)
                </span>
              </div>
            </div>

            <div className="mt-2">
              <Form.Label className="me-2">Mois à afficher:</Form.Label>
              {allMonths.map(month => (
                <Form.Check
                  inline
                  type="checkbox"
                  id={`month-${month}`}
                  label={month.charAt(0).toUpperCase() + month.slice(1)}
                  checked={selectedMois.includes(month)}
                  onChange={() => handleMonthToggle(month)}
                  key={month}
                />
              ))}
            </div>
          </div>

          <div className="table-responsive">
            <Table bordered style={{ border: '1px solid #000', margin: '0' }}>
              <thead style={{ backgroundColor: '#000', color: '#fff' }}>
                <tr>
                  <th>N° Ligne</th>
                  <th>N° CNSS</th>
                  <th>Nom et prénoms</th>
                  <th>M.E</th>
                  {selectedMois.map(mois => (
                    <th key={mois}>Brut {mois.charAt(0).toUpperCase() + mois.slice(1)}</th>
                  ))}
                  <th>Brut Trimestre</th>
                </tr>
              </thead>
              <tbody>
                {paginatedEmployees.length > 0 ? (
                  paginatedEmployees.map(emp => (
                    <tr key={emp.ligne}>
                      <td>{emp.ligne}</td>
                      <td>{emp.numcnss}</td>
                      <td>{emp.nomprenom}</td>
                      <td>{emp.me}</td>
                      {selectedMois.map(mois => (
                        <td key={mois}>{emp[`brut_${mois}`]}</td>
                      ))}
                      <td>{emp.brut_trimestre}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4 + selectedMois.length + 1} className="text-center">Aucun employé trouvé.</td>
                  </tr>
                )}
                <tr style={{ backgroundColor: '#e0e0e0' }}>
                  <td colSpan="3"><strong>Total page</strong></td>
                  <td></td>
                  {selectedMois.map(mois => (
                    <td key={mois}>
                      <strong>
                        {paginatedEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)}
                      </strong>
                    </td>
                  ))}
                  <td>
                    <strong>
                      {paginatedEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2)}
                    </strong>
                  </td>
                </tr>
                {totalPages > 1 && (
                  <tr style={{ backgroundColor: '#f0f0f0' }}>
                    <td colSpan="3"><strong>Total général</strong></td>
                    <td></td>
                    {selectedMois.map(mois => (
                      <td key={mois}>
                        <strong>
                          {filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp[`brut_${mois}`]), 0).toFixed(2)}
                        </strong>
                      </td>
                    ))}
                    <td>
                      <strong>
                        {filteredEmployees.reduce((sum, emp) => sum + parseFloat(emp.brut_trimestre), 0).toFixed(2)}
                      </strong>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>

          <div className="d-flex justify-content-center mt-3 gap-2 flex-wrap">
            <Button
              variant="outline-dark"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              ◀ Précédent
            </Button>

            {[...Array(totalPages)].map((_, index) => (
              <Button
                key={index}
                variant={currentPage === index + 1 ? 'primary' : 'outline-secondary'}
                size="sm"
                onClick={() => handlePageChange(index + 1)}
              >
                {index + 1}
              </Button>
            ))}

            <Button
              variant="outline-dark"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Suivant ▶
            </Button>
          </div>

          <div className="d-flex justify-content-end mt-4 gap-2">
            <Button variant="secondary" onClick={handlePrint}>
              Imprimer
            </Button>
            <Button variant="success" onClick={generateExcel}>
              Télécharger Excel
            </Button>
            <Button variant="primary" onClick={generatePDF}>
              Télécharger PDF
            </Button>
          </div>

          <div style={{ textAlign: 'right', marginTop: '10px', fontSize: '10px' }}>
            <p>Déclaration sur l'honneur</p>
            <p>Page N° {currentPage} - {currentPage === totalPages ? 'DERNIÈRE PAGE' : ''}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeclarationCNSS;