// Orient.js

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Table, Alert, Form } from 'react-bootstrap';
import './Ajouter.css';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';

const Orient = () => {
  const [recap, setRecap] = useState(null);
  const [personnel, setPersonnel] = useState({ SIVP: [], KARAMA: [] });
  const [error, setError] = useState(null);
  const [editableTotals, setEditableTotals] = useState({ virement: 0, espece: 0, stc: 0 });
  const [editableAvancePfa, setEditableAvancePfa] = useState({});
  const [month, setMonth] = useState('Juin');
  const [year, setYear] = useState(2025);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecap = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/employers/recap');
        console.log('Recap data:', response.data.data);
        setRecap(response.data.data.recap);
        setPersonnel(response.data.data.personnel);

        // Initialize editableAvancePfa with 0 for each category and TOTAL
        const categories = Object.keys(response.data.data.recap);
        const initialAvancePfa = {};
        categories.forEach(cat => {
          initialAvancePfa[cat] = 0;
        });
        initialAvancePfa.TOTAL = 0;
        setEditableAvancePfa(initialAvancePfa);
      } catch (err) {
        setError('Erreur lors du chargement du récapitulatif');
        console.error(err);
      }
    };
    fetchRecap();
  }, []);

  const handleDownloadExcel = async () => {
    if (!recap) {
      alert('Aucune donnée à exporter');
      return;
    }

    const categories = Object.keys(recap).filter(cat => cat !== 'TOTAL' && cat !== 'AFFECTATION');
    const allCategories = [...categories, 'AFFECTATION', 'TOTAL'];

    const fields = [
      { key: 'brut', label: 'Brut', isNumeric: true },
      { key: 'cnss_sal', label: 'C.N.S.S Salarié', isNumeric: true },
      { key: 'net_impos', label: 'Net imposable', isNumeric: true },
      { key: 'irpp', label: 'I.R.P.P.', isNumeric: true },
      { key: 'css', label: 'Contribution CSS', isNumeric: true },
      { key: 'salaire_net', label: 'SALAIRE NET', isNumeric: true },
      { key: 'avance', label: 'Avance', isNumeric: true },
      { key: 'prets_cnss', label: 'Prêt CNSS', isNumeric: true },
      { key: 'prets_soc', label: 'Prêt personnel', isNumeric: true },
      { key: 'pret_aid', label: 'Prêt AID', isNumeric: true },
      { key: 'avance_pfa', label: 'Avance PFA', isNumeric: true, isEditable: true },
      { key: 'net_a_payer', label: 'Net à payer', isNumeric: true },
      { key: 'cnss_pat', label: 'C.N.S.S Patronale', isNumeric: true },
      { key: 'at', label: 'A.T', isNumeric: true },
      { key: 'total_declaration', label: 'Total Déclaration', isNumeric: true },
      { key: 'tfp', label: 'TFP', isNumeric: true },
      { key: 'foprolos', label: 'FOPROLOS', isNumeric: true },
      { key: 'remb_karama', label: 'REMB KARAMA', isNumeric: true },
      { key: 'med_travail', label: 'Med. de Travail', isNumeric: true },
      { key: 'masse_salariale', label: 'Masse Salariale', isNumeric: true },
      { key: 'virement', label: 'Virement', isNumeric: true, isEditable: true },
      { key: 'espece', label: 'Espèce', isNumeric: true, isEditable: true },
      { key: 'stc', label: 'STC', isNumeric: true, isEditable: true },
    ];

    const getValue = (cat, fieldKey) => {
      if (cat === 'TOTAL') {
        if (['virement', 'espece', 'stc'].includes(fieldKey)) {
          return parseFloat(editableTotals[fieldKey]) || 0;
        } else {
          let sum = 0;
          categories.forEach(c => {
            const value = getValue(c, fieldKey);
            sum += typeof value === 'number' ? value : parseFloat(value) || 0;
          });
          // Add AFFECTATION value if it exists
          if (recap['AFFECTATION']) {
            const affectationValue = fieldKey === 'avance_pfa' 
              ? parseFloat(editableAvancePfa['AFFECTATION']) || 0
              : parseFloat(recap['AFFECTATION']?.[fieldKey]) || 0;
            sum += affectationValue;
          }
          return sum;
        }
      } else {
        if (fieldKey === 'avance_pfa') {
          return parseFloat(editableAvancePfa[cat]) || 0;
        } else if (fieldKey === 'net_a_payer') {
          const baseValue = parseFloat(recap[cat]?.[fieldKey]) || 0;
          const avancePfaValue = parseFloat(editableAvancePfa[cat]) || 0;
          return baseValue - avancePfaValue;
        } else {
          return parseFloat(recap[cat]?.[fieldKey]) || 0;
        }
      }
    };

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Récapitulatif Paie');

    // Titre principal centré
    worksheet.addRow([`Récapitulatif Paie Orient - ${month} ${year}`]);
    worksheet.mergeCells(`A1:${String.fromCharCode(65 + allCategories.length)}1`);
    worksheet.getCell('A1').font = { bold: true, size: 16 };
    worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.addRow([]); // Espace

    // En-têtes du tableau principal
    const headerRow = worksheet.addRow(['Description', ...categories, 'AFFECTATION', 'TOTAL']);
    headerRow.font = { bold: true };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow.eachCell(cell => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // Lignes de données
    fields.forEach((field, index) => {
      const rowData = [field.label];
      allCategories.forEach(cat => {
        const value = getValue(cat, field.key);
        rowData.push(field.isNumeric ? value : value || '');
      });
      const row = worksheet.addRow(rowData);
      row.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
      for (let i = 2; i <= row.cellCount; i++) {
        const cell = row.getCell(i);
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        if (field.isNumeric) {
          cell.numFmt = '0.000';
        }
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      }
      // Fond alterné pour simuler "striped"
      if (index % 2 === 0) {
        row.eachCell(cell => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEFEFEF' } // Gris clair
          };
        });
      }
    });

    // Colonne TOTAL en gras
    const totalColIndex = allCategories.length + 1;
    worksheet.getColumn(totalColIndex).eachCell({ includeEmpty: true }, cell => {
      cell.font = { bold: true };
    });

    // Ajustement automatique des largeurs de colonnes
    worksheet.columns.forEach(column => {
      let maxLength = 0;
      column.eachCell({ includeEmpty: true }, cell => {
        const length = cell.value ? cell.value.toString().length : 10;
        if (length > maxLength) maxLength = length;
      });
      column.width = maxLength < 10 ? 10 : maxLength + 2;
    });

    // Espace après le tableau principal
    worksheet.addRow([]);
    worksheet.addRow([]);

    // Tableau Personnel SIVP
    const sivpTitleRow = worksheet.addRow(['Liste Personnel SIVP']);
    sivpTitleRow.getCell(1).font = { bold: true, size: 12 };
    worksheet.mergeCells(`A${sivpTitleRow.number}:B${sivpTitleRow.number}`);
    sivpTitleRow.getCell(1).alignment = { horizontal: 'left' };

    const sivpHeader = worksheet.addRow(['Code', 'Nom']);
    sivpHeader.font = { bold: true };
    sivpHeader.alignment = { horizontal: 'center' };
    sivpHeader.eachCell(cell => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    if (personnel.SIVP.length > 0) {
      personnel.SIVP.forEach((person, index) => {
        const row = worksheet.addRow([person.code, person.name]);
        row.eachCell(cell => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          cell.alignment = { horizontal: 'left' };
        });
        if (index % 2 === 0) {
          row.eachCell(cell => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFEFEFEF' }
            };
          });
        }
      });
    } else {
      const row = worksheet.addRow(['Aucun personnel SIVP']);
      worksheet.mergeCells(`A${row.number}:B${row.number}`);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(1).border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    }

    // Espace
    worksheet.addRow([]);
    worksheet.addRow([]);

    // Tableau Personnel KARAMA
    const karamaTitleRow = worksheet.addRow(['Liste Personnel KARAMA']);
    karamaTitleRow.getCell(1).font = { bold: true, size: 12 };
    worksheet.mergeCells(`A${karamaTitleRow.number}:B${karamaTitleRow.number}`);
    karamaTitleRow.getCell(1).alignment = { horizontal: 'left' };

    const karamaHeader = worksheet.addRow(['Code', 'Nom']);
    karamaHeader.font = { bold: true };
    karamaHeader.alignment = { horizontal: 'center' };
    karamaHeader.eachCell(cell => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    if (personnel.KARAMA.length > 0) {
      personnel.KARAMA.forEach((person, index) => {
        const row = worksheet.addRow([person.code, person.name]);
        row.eachCell(cell => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          cell.alignment = { horizontal: 'left' };
        });
        if (index % 2 === 0) {
          row.eachCell(cell => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFEFEFEF' }
            };
          });
        }
      });
    } else {
      const row = worksheet.addRow(['Aucun personnel KARAMA']);
      worksheet.mergeCells(`A${row.number}:B${row.number}`);
      row.getCell(1).alignment = { horizontal: 'center' };
      row.getCell(1).border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    }

    // Génération et téléchargement du fichier
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Recapitulatif_Paie_Orient_${month}_${year}.xlsx`);
  };

  const handleDownloadPDF = () => {
    if (!recap) {
      alert('Aucune donnée à exporter');
      return;
    }

    applyPlugin(jsPDF);

    const doc = new jsPDF({ orientation: 'landscape' });

    doc.setFontSize(16);
    doc.text(`Récapitulatif Paie Orient - ${month} ${year}`, 14, 15);

    const categories = Object.keys(recap).filter(cat => cat !== 'TOTAL' && cat !== 'AFFECTATION');
    const allCategories = [...categories, 'AFFECTATION'];

    const fields = [
      { key: 'brut', label: 'Brut' },
      { key: 'cnss_sal', label: 'C.N.S.S Salarié' },
      { key: 'net_impos', label: 'Net imposable' },
      { key: 'irpp', label: 'I.R.P.P.' },
      { key: 'css', label: 'Contribution CSS' },
      { key: 'salaire_net', label: 'SALAIRE NET' },
      { key: 'avance', label: 'Avance' },
      { key: 'prets_cnss', label: 'Prêt CNSS' },
      { key: 'prets_soc', label: 'Prêt personnel' },
      { key: 'pret_aid', label: 'Prêt AID' },
      { key: 'avance_pfa', label: 'Avance PFA' },
      { key: 'net_a_payer', label: 'Net à payer' },
      { key: 'cnss_pat', label: 'C.N.S.S Patronale' },
      { key: 'at', label: 'A.T' },
      { key: 'total_declaration', label: 'Total Déclaration' },
      { key: 'tfp', label: 'TFP' },
      { key: 'foprolos', label: 'FOPROLOS' },
      { key: 'remb_karama', label: 'REMB KARAMA' },
      { key: 'med_travail', label: 'Med. de Travail' },
      { key: 'masse_salariale', label: 'Masse Salariale' },
      { key: 'virement', label: 'Virement' },
      { key: 'espece', label: 'Espèce' },
      { key: 'stc', label: 'STC' },
    ];

    const tableData = fields.map(field => {
      const row = [field.label];
      allCategories.forEach(cat => {
        let value;
        if (field.key === 'avance_pfa') {
          value = (parseFloat(editableAvancePfa[cat]) || 0).toFixed(3);
        } else if (field.key === 'net_a_payer') {
          const baseValue = parseFloat(recap[cat]?.[field.key]) || 0;
          const avancePfaValue = parseFloat(editableAvancePfa[cat]) || 0;
          value = (baseValue - avancePfaValue).toFixed(3);
        } else {
          value = (parseFloat(recap[cat]?.[field.key]) || 0).toFixed(3);
        }
        row.push(value);
      });
      // TOTAL
      let totalValue;
      if (['virement', 'espece', 'stc'].includes(field.key)) {
        totalValue = (parseFloat(editableTotals[field.key]) || 0).toFixed(3);
      } else if (field.key === 'avance_pfa') {
        totalValue = (editableAvancePfa.TOTAL || 0).toFixed(3);
      } else if (field.key === 'net_a_payer') {
        totalValue = calculateTotalNetAPayer().toFixed(3);
      } else {
        totalValue = getValue('TOTAL', field.key).toFixed(3);
      }
      row.push(totalValue);
      return row;
    });

    doc.autoTable({
      head: [['Description', ...allCategories, 'TOTAL']],
      body: tableData,
      startY: 20,
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 30 } },
      alternateRowStyles: { fillColor: [239, 239, 239] },
    });

    let yPos = doc.lastAutoTable.finalY + 10;

    const personnelSections = [
      { title: 'Liste Personnel SIVP', data: personnel.SIVP },
      { title: 'Liste Personnel KARAMA', data: personnel.KARAMA },
    ];

    personnelSections.forEach(section => {
      doc.setFontSize(12);
      doc.text(section.title, 14, yPos);
      yPos += 10;

      let sectionData = section.data.map(person => [person.code, person.name]);
      if (sectionData.length === 0) {
        sectionData = [['Aucun personnel']];
      }

      doc.autoTable({
        head: [['Code', 'Nom']],
        body: sectionData,
        startY: yPos,
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 'auto' } },
        alternateRowStyles: { fillColor: [239, 239, 239] },
      });

      yPos = doc.lastAutoTable.finalY + 10;

      if (yPos > 180) { // Add new page if needed
        doc.addPage();
        yPos = 20;
      }
    });

    doc.save(`Recapitulatif_Paie_Orient_${month}_${year}.pdf`);
  };

  const handleTotalChange = (key, value) => {
    setEditableTotals(prev => ({
      ...prev,
      [key]: parseFloat(value) || 0,
    }));
  };

  const handleAvancePfaChange = (cat, value) => {
    const newValue = parseFloat(value) || 0;
    setEditableAvancePfa(prev => {
      const updated = { ...prev, [cat]: newValue };
      
      // Calculate TOTAL as sum of all categories (including AFFECTATION)
      let total = 0;
      Object.keys(updated).forEach(c => {
        if (c !== 'TOTAL') total += updated[c];
      });
      updated.TOTAL = total;
      
      return updated;
    });
  };

  const calculateTotalNetAPayer = () => {
    const totalSalaireNet = getValue('TOTAL', 'salaire_net');
    const totalAvance = getValue('TOTAL', 'avance');
    const totalAvancePFA = editableAvancePfa.TOTAL || 0;
    const totalPretCNSS = getValue('TOTAL', 'prets_cnss');
    const totalPretAID = getValue('TOTAL', 'pret_aid');
    const totalPretPersonnel = getValue('TOTAL', 'prets_soc');

    return (
      totalSalaireNet -
      totalAvance -
      totalAvancePFA -
      totalPretCNSS -
      totalPretAID -
      totalPretPersonnel
    );
  };

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  if (!recap) {
    return <div>Chargement...</div>;
  }

  const categories = Object.keys(recap).filter(cat => cat !== 'TOTAL' && cat !== 'AFFECTATION');
  const allCategories = [...categories, 'AFFECTATION', 'TOTAL'];

  const fields = [
    { key: 'brut', label: 'Brut', isNumeric: true },
    { key: 'cnss_sal', label: 'C.N.S.S Salarié', isNumeric: true },
    { key: 'net_impos', label: 'Net imposable', isNumeric: true },
    { key: 'irpp', label: 'I.R.P.P.', isNumeric: true },
    { key: 'css', label: 'Contribution CSS', isNumeric: true },
    { key: 'salaire_net', label: 'SALAIRE NET', isNumeric: true },
    { key: 'avance', label: 'Avance', isNumeric: true },
    { key: 'prets_cnss', label: 'Prêt CNSS', isNumeric: true },
    { key: 'prets_soc', label: 'Prêt personnel', isNumeric: true },
    { key: 'pret_aid', label: 'Prêt AID', isNumeric: true },
    { key: 'avance_pfa', label: 'Avance PFA', isNumeric: true, isEditable: true },
    { key: 'net_a_payer', label: 'Net à payer', isNumeric: true },
    { key: 'cnss_pat', label: 'C.N.S.S Patronale', isNumeric: true },
    { key: 'at', label: 'A.T', isNumeric: true },
    { key: 'total_declaration', label: 'Total Déclaration', isNumeric: true },
    { key: 'tfp', label: 'TFP', isNumeric: true },
    { key: 'foprolos', label: 'FOPROLOS', isNumeric: true },
    { key: 'remb_karama', label: 'REMB KARAMA', isNumeric: true },
    { key: 'med_travail', label: 'Med. de Travail', isNumeric: true },
    { key: 'masse_salariale', label: 'Masse Salariale', isNumeric: true },
    { key: 'virement', label: 'Virement', isNumeric: true, isEditable: true },
    { key: 'espece', label: 'Espèce', isNumeric: true, isEditable: true },
    { key: 'stc', label: 'STC', isNumeric: true, isEditable: true },
  ];

  const getValue = (cat, fieldKey) => {
    if (cat === 'TOTAL') {
      if (['virement', 'espece', 'stc'].includes(fieldKey)) {
        return parseFloat(editableTotals[fieldKey]) || 0;
      } else {
        let sum = 0;
        categories.forEach(c => {
          const value = getValue(c, fieldKey);
          sum += typeof value === 'number' ? value : parseFloat(value) || 0;
        });
        // Add AFFECTATION value if it exists
        if (recap['AFFECTATION']) {
          const affectationValue = fieldKey === 'avance_pfa' 
            ? parseFloat(editableAvancePfa['AFFECTATION']) || 0
            : parseFloat(recap['AFFECTATION']?.[fieldKey]) || 0;
          sum += affectationValue;
        }
        return sum;
      }
    } else {
      if (fieldKey === 'avance_pfa') {
        return parseFloat(editableAvancePfa[cat]) || 0;
      } else if (fieldKey === 'net_a_payer') {
        const baseValue = parseFloat(recap[cat]?.[fieldKey]) || 0;
        const avancePfaValue = parseFloat(editableAvancePfa[cat]) || 0;
        return baseValue - avancePfaValue;
      } else {
        return parseFloat(recap[cat]?.[fieldKey]) || 0;
      }
    }
  };

  const formatValue = (value, isNumeric) => {
    if (isNumeric && typeof value === 'number' && !isNaN(value)) {
      return value.toFixed(3);
    }
    return value || '';
  };

  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  return (
    <Container className="ajouter-card">
      <h2 className="text-center mb-4">Récapitulatif Paie Orient - {month} {year}</h2>
      <Form className="mb-4 d-flex justify-content-center">
        <Form.Group className="me-3">
          <Form.Label>Mois</Form.Label>
          <Form.Select value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </Form.Select>
        </Form.Group>
        <Form.Group>
          <Form.Label>Année</Form.Label>
          <Form.Control type="number" value={year} onChange={(e) => setYear(e.target.value)} min="2000" max="2100" />
        </Form.Group>
      </Form>
      <div className="text-center mb-3">
        <Button variant="success" onClick={handleDownloadExcel}>
          Télécharger Excel
        </Button>
        <Button variant="danger" className="ms-2" onClick={handleDownloadPDF}>
          Télécharger PDF
        </Button>
        <Button variant="primary" className="ms-2" onClick={() => navigate('/some-path')}>
          Retour
        </Button>
      </div>
      <Table striped bordered hover responsive className="recap-table">
        <thead>
          <tr>
            <th className="label-column">Description</th>
            {categories.map(cat => (
              <th key={cat} className="category-column">{cat}</th>
            ))}
            <th className="category-column">AFFECTATION</th>
            <th className="total-column">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {fields.map(field => (
            <tr key={field.key}>
              <td className="label-column">{field.label}</td>
              {categories.map(cat => {
                let displayValue;
                if (field.key === 'avance_pfa') {
                  displayValue = (
                    <input
                      type="number"
                      step="0.001"
                      value={editableAvancePfa[cat] || 0}
                      onChange={(e) => handleAvancePfaChange(cat, e.target.value)}
                      style={{ width: '100%', textAlign: 'right' }}
                    />
                  );
                } else {
                  displayValue = formatValue(getValue(cat, field.key), field.isNumeric);
                }
                return <td key={cat} className="text-right">{displayValue}</td>;
              })}
              <td className="text-right">
                {field.key === 'avance_pfa' ? (
                  <input
                    type="number"
                    step="0.001"
                    value={editableAvancePfa['AFFECTATION'] || 0}
                    onChange={(e) => handleAvancePfaChange('AFFECTATION', e.target.value)}
                    style={{ width: '100%', textAlign: 'right' }}
                  />
                ) : (
                  formatValue(getValue('AFFECTATION', field.key), field.isNumeric)
                )}
              </td>
              <td className="text-right total-column">
                {field.isEditable && ['virement', 'espece', 'stc'].includes(field.key) ? (
                  <input
                    type="number"
                    step="0.001"
                    value={editableTotals[field.key] || 0}
                    onChange={(e) => handleTotalChange(field.key, e.target.value)}
                    style={{ width: '100%', textAlign: 'right' }}
                  />
                ) : (
                  formatValue(getValue('TOTAL', field.key), field.isNumeric)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <div className="mt-4">
        <h4>Liste Personnel SIVP</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {personnel.SIVP.length > 0 ? (
              personnel.SIVP.map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel SIVP</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      <div className="mt-4">
        <h4>Liste Personnel KARAMA</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {personnel.KARAMA.length > 0 ? (
              personnel.KARAMA.map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel KARAMA</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>
    </Container>
  );
};

export default Orient;