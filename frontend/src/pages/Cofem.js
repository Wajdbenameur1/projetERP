// Cofem.js
// Cofem.js complet avec Avance PFA editable et Net à payer calculé

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Table, Alert, Form } from 'react-bootstrap';
import './Ajouter.css';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';

const Cofem = () => {
  const [recap, setRecap] = useState(null);
  const [total, setTotal] = useState(null);
  const [lists, setLists] = useState(null);
  const [error, setError] = useState(null);
  const [editableTotals, setEditableTotals] = useState({ cheque: 0, virement: 0, especes: 0, stc: 0 });
  const [editableAvancePfa, setEditableAvancePfa] = useState({});
  const [month, setMonth] = useState('Juin');
  const [year, setYear] = useState(2025);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecap = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/employers/cofem');
        setRecap(response.data.recap);
        setTotal(response.data.total);
        setLists(response.data.lists);

        // Initialize editableAvancePfa with 0 for each category
        const categories = Object.keys(response.data.recap);
        const initialAvancePfa = {};
        categories.forEach(cat => {
          initialAvancePfa[cat] = 0;
        });
        setEditableAvancePfa(initialAvancePfa);
      } catch (err) {
        setError('Erreur lors de la récupération du récapitulatif.');
        console.error(err);
      }
    };
    fetchRecap();
  }, []);

  // fonction pour afficher valeurs au format 3 décimales
  const getValue = (obj, key) => {
    const value = obj[key];
    return typeof value === 'number' ? value.toFixed(3) : '0.000';
  };

  const handleDownloadExcel = async () => {
    if (!recap) {
      alert('Aucune donnée à exporter');
      return;
    }

    const categories = Object.keys(recap);
    const displayCategories = ['SIVP', 'REG5ANS', 'PDG', 'KARAMA', 'NLEKARAMA', 'AUTRE'];
    const displayLabels = ['SIVP', 'REG 5 ANS', 'Gérant', 'KARAMA', 'NLE KARAMA', 'AUTRE'];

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
      { key: 'cheque', label: 'Chèque', isNumeric: true, isEditable: true },
      { key: 'virement', label: 'Virement', isNumeric: true, isEditable: true },
      { key: 'especes', label: 'Espèces', isNumeric: true, isEditable: true },
      { key: 'stc', label: 'STC', isNumeric: true, isEditable: true },
      { key: 'cnss_pat', label: 'C.N.S.S Patronale', isNumeric: true },
      { key: 'at', label: 'A.T', isNumeric: true },
      { key: 'total_declaration', label: 'Total Déclaration', isNumeric: true },
      { key: 'tfp', label: 'TFP', isNumeric: true },
      { key: 'foprolos', label: 'FOPROLOS', isNumeric: true },
      { key: 'remb_karama', label: 'REMB KARAMA', isNumeric: true },
      { key: 'med_travail', label: 'Med. de Travail', isNumeric: true },
      { key: 'masse_salariale', label: 'Masse Salariale', isNumeric: true },
    ];

    const getExcelValue = (cat, fieldKey) => {
      if (cat === 'TOTAL') {
        if (['cheque', 'virement', 'especes', 'stc'].includes(fieldKey)) {
          return parseFloat(editableTotals[fieldKey]) || 0;
        } else {
          let sum = 0;
          displayCategories.forEach(c => {
            const value = getExcelValue(c, fieldKey);
            sum += typeof value === 'number' ? value : parseFloat(value) || 0;
          });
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
    worksheet.addRow([`Récapitulatif Paie COFEM - ${month} ${year}`]);
    worksheet.mergeCells(`A1:${String.fromCharCode(65 + displayCategories.length + 1)}1`);
    worksheet.getCell('A1').font = { bold: true, size: 16 };
    worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.addRow([]); // Espace

    // En-têtes du tableau principal
    const headerRow = worksheet.addRow(['Description', ...displayLabels, 'TOTAL']);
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
      displayCategories.forEach(cat => {
        const value = getExcelValue(cat, field.key);
        rowData.push(field.isNumeric ? value : value || '');
      });
      rowData.push(getExcelValue('TOTAL', field.key));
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
    const totalColIndex = displayCategories.length + 2;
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

    // Personnel lists
    const personnelSections = [
      { title: 'Liste Personnel SIVP', data: lists?.sivp || [], key: 'sivp' },
      { title: 'Liste Personnel REG 5 ANS', data: lists?.reg5ans || [], key: 'reg5ans' },
      { title: 'Liste Personnel Gérant', data: lists?.pdg || [], key: 'pdg' },
      { title: 'Liste Personnel KARAMA', data: lists?.karama || [], key: 'karama' },
      { title: 'Liste Personnel NLE KARAMA', data: lists?.nleKarama || [], key: 'nleKarama' },
      { title: 'Liste Personnel AUTRE', data: lists?.autre || [], key: 'autre' },
    ];

    personnelSections.forEach(section => {
      const titleRow = worksheet.addRow([section.title]);
      titleRow.getCell(1).font = { bold: true, size: 12 };
      worksheet.mergeCells(`A${titleRow.number}:B${titleRow.number}`);
      titleRow.getCell(1).alignment = { horizontal: 'left' };

      const header = worksheet.addRow(['Code', 'Nom']);
      header.font = { bold: true };
      header.alignment = { horizontal: 'center' };
      header.eachCell(cell => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      if (section.data.length > 0) {
        section.data.forEach((person, index) => {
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
        const row = worksheet.addRow(['Aucun personnel']);
        worksheet.mergeCells(`A${row.number}:B${row.number}`);
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(1).border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      }

      worksheet.addRow([]); // Espace entre sections
    });

    // Génération et téléchargement du fichier
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Recapitulatif_Paie_COFEM_${month}_${year}.xlsx`);
  };

  const handleDownloadPDF = () => {
    if (!recap) {
      alert('Aucune donnée à exporter');
      return;
    }

    applyPlugin(jsPDF);

    const doc = new jsPDF({ orientation: 'landscape' });

    doc.setFontSize(16);
    doc.text(`Récapitulatif Paie COFEM - ${month} ${year}`, 14, 15);

    const displayCategories = ['SIVP', 'REG5ANS', 'PDG', 'KARAMA', 'NLEKARAMA', 'AUTRE'];
    const displayLabels = ['SIVP', 'REG 5 ANS', 'Gérant', 'KARAMA', 'NLE KARAMA', 'AUTRE'];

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
      { key: 'cheque', label: 'Chèque' },
      { key: 'virement', label: 'Virement' },
      { key: 'especes', label: 'Espèces' },
      { key: 'stc', label: 'STC' },
      { key: 'cnss_pat', label: 'C.N.S.S Patronale' },
      { key: 'at', label: 'A.T' },
      { key: 'total_declaration', label: 'Total Déclaration' },
      { key: 'tfp', label: 'TFP' },
      { key: 'foprolos', label: 'FOPROLOS' },
      { key: 'remb_karama', label: 'REMB KARAMA' },
      { key: 'med_travail', label: 'Med. de Travail' },
      { key: 'masse_salariale', label: 'Masse Salariale' },
    ];

    const tableData = fields.map(field => {
      const row = [field.label];
      displayCategories.forEach(cat => {
        let value;
        if (field.key === 'avance_pfa') {
          value = (parseFloat(editableAvancePfa[cat]) || 0).toFixed(3);
        } else if (field.key === 'net_a_payer') {
          const baseValue = parseFloat(recap[cat]?.[field.key]) || 0;
          const avancePfaValue = parseFloat(editableAvancePfa[cat]) || 0;
          value = (baseValue - avancePfaValue).toFixed(3);
        } else {
          value = getValue(recap[cat] || {}, field.key);
        }
        row.push(value);
      });
      // TOTAL
      let totalValue;
      if (['cheque', 'virement', 'especes', 'stc'].includes(field.key)) {
        totalValue = (parseFloat(editableTotals[field.key]) || 0).toFixed(3);
      } else if (field.key === 'avance_pfa') {
        totalValue = (total.avance_pfa || 0).toFixed(3);
      } else if (field.key === 'net_a_payer') {
        totalValue = calculateTotalNetAPayer().toFixed(3);
      } else {
        totalValue = getValue(total, field.key);
      }
      row.push(totalValue);
      return row;
    });

    doc.autoTable({
      head: [['Description', ...displayLabels, 'TOTAL']],
      body: tableData,
      startY: 20,
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 30 } },
      alternateRowStyles: { fillColor: [239, 239, 239] },
    });

    let yPos = doc.lastAutoTable.finalY + 10;

    const personnelSections = [
      { title: 'Liste Personnel SIVP', data: lists?.sivp || [] },
      { title: 'Liste Personnel REG 5 ANS', data: lists?.reg5ans || [] },
      { title: 'Liste Personnel Gérant', data: lists?.pdg || [] },
      { title: 'Liste Personnel KARAMA', data: lists?.karama || [] },
      { title: 'Liste Personnel NLE KARAMA', data: lists?.nleKarama || [] },
      { title: 'Liste Personnel AUTRE', data: lists?.autre || [] },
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

    doc.save(`Recapitulatif_Paie_COFEM_${month}_${year}.pdf`);
  };

  // mettre à jour Avance PFA
  const handleAvancePFAChange = (groupKey, value) => {
    const newValue = parseFloat(value) || 0;
    setEditableAvancePfa(prev => {
      const updated = { ...prev, [groupKey]: newValue };
      
      // Calculate TOTAL as sum of all categories
      let sum = 0;
      Object.keys(updated).forEach(c => {
        sum += updated[c];
      });
      setTotal(prevTotal => ({ ...prevTotal, avance_pfa: sum }));

      return updated;
    });
  };

  // mettre à jour les totaux modifiables (cheque, virement, etc.)
  const handleTotalChange = (key, value) => {
    const floatVal = parseFloat(value) || 0;
    setEditableTotals(prev => ({ ...prev, [key]: floatVal }));
  };

  // calcul total Net à payer
  const calculateTotalNetAPayer = () => {
    const totalSalaireNet = total.salaire_net || 0;
    const totalAvance = total.avance || 0;
    const totalAvancePFA = total.avance_pfa || 0;
    const totalPretCNSS = total.prets_cnss || 0;
    const totalPretAID = total.pret_aid || 0;
    const totalPretPersonnel = total.prets_soc || 0;

    return (
      totalSalaireNet -
      totalAvance -
      totalAvancePFA -
      totalPretCNSS -
      totalPretAID -
      totalPretPersonnel
    );
  };

  const calculateNetAPayer = (cat) => {
    const baseValue = parseFloat(recap[cat]?.net_a_payer) || 0;
    const avancePfaValue = parseFloat(editableAvancePfa[cat]) || 0;
    return (baseValue - avancePfaValue).toFixed(3);
  };

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!recap || !total || !lists) return <div>Chargement...</div>;

  const categories = ['SIVP', 'REG5ANS', 'PDG', 'KARAMA', 'NLEKARAMA', 'AUTRE'];
  const displayLabels = ['SIVP', 'REG 5 ANS', 'Gérant', 'KARAMA', 'NLE KARAMA', 'AUTRE'];

  const fields = [
    { label: 'Brut', key: 'brut', isNumeric: true },
    { label: 'C.N.S.S Salarié', key: 'cnss_sal', isNumeric: true },
    { label: 'Net imposable', key: 'net_impos', isNumeric: true },
    { label: 'I.R.P.P.', key: 'irpp', isNumeric: true },
    { label: 'Contribution CSS', key: 'css', isNumeric: true },
    { label: 'SALAIRE NET', key: 'salaire_net', isNumeric: true },
    { label: 'Avance', key: 'avance', isNumeric: true },
    { label: 'Avance PFA', key: 'avance_pfa', isNumeric: true, isEditable: true },
    { label: 'Prêt CNSS', key: 'prets_cnss', isNumeric: true },
    { label: 'Prêt personnel', key: 'prets_soc', isNumeric: true },
    { label: 'Prêt AID', key: 'pret_aid', isNumeric: true },
    { label: 'Net à payer', key: 'net_a_payer', isNumeric: true },
    { label: 'Chèque', key: 'cheque', isNumeric: true, isEditable: true },
    { label: 'Virement', key: 'virement', isNumeric: true, isEditable: true },
    { label: 'Espèces', key: 'especes', isNumeric: true, isEditable: true },
    { label: 'STC', key: 'stc', isNumeric: true, isEditable: true },
    { label: 'C.N.S.S Patronale', key: 'cnss_pat', isNumeric: true },
    { label: 'A.T', key: 'at', isNumeric: true },
    { label: 'Total Déclaration', key: 'total_declaration', isNumeric: true },
    { label: 'TFP', key: 'tfp', isNumeric: true },
    { label: 'FOPROLOS', key: 'foprolos', isNumeric: true },
    { label: 'REMB KARAMA', key: 'remb_karama', isNumeric: true },
    { label: 'Med. de Travail', key: 'med_travail', isNumeric: true },
    { label: 'Masse Salariale', key: 'masse_salariale', isNumeric: true },
  ];

  const paymentMethods = ['cheque', 'virement', 'especes', 'stc'];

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
      <h2 className="text-center mb-4">Récapitulatif Paie COFEM - {month} {year}</h2>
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
            {displayLabels.map((label, index) => (
              <th key={categories[index]} className="category-column">{label}</th>
            ))}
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
                      onChange={(e) => handleAvancePFAChange(cat, e.target.value)}
                      style={{ width: '100%', textAlign: 'right' }}
                    />
                  );
                } else if (field.key === 'net_a_payer') {
                  displayValue = calculateNetAPayer(cat);
                } else {
                  displayValue = getValue(recap[cat], field.key);
                }
                return <td key={cat} className="text-right">{displayValue}</td>;
              })}
              <td className="text-right total-column">
                {field.isEditable && paymentMethods.includes(field.key) ? (
                  <input
                    type="number"
                    step="0.001"
                    value={editableTotals[field.key] || 0}
                    onChange={(e) => handleTotalChange(field.key, e.target.value)}
                    style={{ width: '100%', textAlign: 'right' }}
                  />
                ) : field.key === 'net_a_payer' ? (
                  calculateTotalNetAPayer().toFixed(3)
                ) : field.key === 'avance_pfa' ? (
                  total.avance_pfa?.toFixed(3) || '0.000'
                ) : (
                  getValue(total, field.key)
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
            {(lists?.sivp || []).length > 0 ? (
              (lists?.sivp || []).map((person, index) => (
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
        <h4>Liste Personnel REG 5 ANS</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {(lists?.reg5ans || []).length > 0 ? (
              (lists?.reg5ans || []).map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel REG 5 ANS</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      <div className="mt-4">
        <h4>Liste Personnel Gérant</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {(lists?.pdg || []).length > 0 ? (
              (lists?.pdg || []).map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel Gérant</td>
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
            {(lists?.karama || []).length > 0 ? (
              (lists?.karama || []).map((person, index) => (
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

      <div className="mt-4">
        <h4>Liste Personnel NLE KARAMA</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {(lists?.nleKarama || []).length > 0 ? (
              (lists?.nleKarama || []).map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel NLE KARAMA</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      <div className="mt-4">
        <h4>Liste Personnel AUTRE</h4>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
            </tr>
          </thead>
          <tbody>
            {(lists?.autre || []).length > 0 ? (
              (lists?.autre || []).map((person, index) => (
                <tr key={index}>
                  <td>{person.code}</td>
                  <td>{person.name}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="2">Aucun personnel AUTRE</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

    </Container>
  );
};

export default Cofem;