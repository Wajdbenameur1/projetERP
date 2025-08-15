// Modified Orient.js
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button, Container, Table, Alert } from 'react-bootstrap';
import './Ajouter.css';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const Orient = () => {
  const [recap, setRecap] = useState(null);
  const [personnel, setPersonnel] = useState({ SIVP: [], KARAMA: [] });
  const [error, setError] = useState(null);
  const [editableTotals, setEditableTotals] = useState({ virement: 0, espece: 0, stc: 0 });
  const [editableAvancePfa, setEditableAvancePfa] = useState({});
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

    // ... (rest of the Excel generation code remains the same)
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

  return (
    <Container className="ajouter-card">
      <h2 className="text-center mb-4">Récapitulatif Paie Orient - Juin 2025</h2>
      <div className="text-center mb-3">
        <Button variant="success" onClick={handleDownloadExcel}>
          Télécharger Excel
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

      {/* Personnel tables remain the same */}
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