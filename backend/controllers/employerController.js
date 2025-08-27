const db = require('../db');
const xlsx = require('xlsx');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const fs = require('fs');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key'; // Store in .env in production
exports.getRecapAviculture = (req, res) => {
  const table = 'Aviculture';

  // Query to get sums grouped by regime
  const sqlRegime = `
    SELECT regime,
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    GROUP BY regime
  `;

  const sqlKaramaCount = `
    SELECT COUNT(*) AS count
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlSIVP = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'SIVP'
  `;

  const sqlKARAMA = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlGerant = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'PDG'
  `;

  const sqlAutre = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime NOT IN ('SIVP', 'KARAMA', 'PDG')
  `;

  db.query(sqlRegime, (err, regimeResults) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération du récap par régime:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du récap' });
    }

    const recap = {};
    const expectedCategories = ['SIVP', 'PDG', 'KARAMA', 'AUTRE'];
    const defaultValues = {
      j_t: 0,
      cp: 0,
      brut: 0,
      cnss_sal: 0,
      net_impos: 0,
      irpp: 0,
      css: 0,
      avance: 0,
      pret_aid: 0,
      prets_soc: 0,
      prets_cnss: 0,
      net: 0,
      salaire_net: 0,
      net_a_payer: 0,
      cnss_pat: 0,
      at: 0,
      total_declaration: 0,
      tfp: 0,
      foprolos: 0,
      remb_karama: 0,
      med_travail: 0,
      masse_salariale: 0,
      avance_pfa: 0
    };

    expectedCategories.forEach(cat => {
      recap[cat] = { ...defaultValues, regime: cat };
    });

    regimeResults.forEach((row) => {
      let cat = row.regime || 'AUTRE';
      if (!expectedCategories.includes(cat)) {
        cat = 'AUTRE';
      }
      if (!recap[cat]) {
        recap[cat] = { ...defaultValues, regime: cat };
      }
      recap[cat].j_t += parseFloat(row.j_t || 0);
      recap[cat].cp += parseFloat(row.cp || 0);
      recap[cat].brut += parseFloat(row.brut || 0);
      recap[cat].cnss_sal += parseFloat(row.cnss_sal || 0);
      recap[cat].net_impos += parseFloat(row.net_impos || 0);
      recap[cat].irpp += parseFloat(row.irpp || 0);
      recap[cat].css += parseFloat(row.css || 0);
      recap[cat].avance += parseFloat(row.avance || 0);
      recap[cat].pret_aid += parseFloat(row.pret_aid || 0);
      recap[cat].prets_soc += parseFloat(row.prets_soc || 0);
      recap[cat].prets_cnss += parseFloat(row.prets_cnss || 0);
      recap[cat].net += parseFloat(row.net || 0);
    });

    db.query(sqlKaramaCount, (err, karamaCountResult) => {
      if (err) {
        console.error('❌ Erreur lors de la récupération du compte KARAMA:', err);
        return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du compte KARAMA' });
      }

      const karamaCount = karamaCountResult[0].count || 0;

      if (karamaCount > 0 && recap.KARAMA.brut >= 600 * karamaCount) {
        const excess = parseFloat((recap.KARAMA.brut - 600 * karamaCount).toFixed(3));
        recap.KARAMA.brut = parseFloat((600 * karamaCount).toFixed(3));
        recap.AUTRE.irpp = parseFloat((parseFloat(recap.AUTRE.irpp || 0) + parseFloat(recap.KARAMA.irpp || 0)).toFixed(3));
        recap.AUTRE.css = parseFloat((parseFloat(recap.AUTRE.css || 0) + parseFloat(recap.KARAMA.css || 0)).toFixed(3));
        recap.AUTRE.avance = parseFloat((parseFloat(recap.AUTRE.avance || 0) + parseFloat(recap.KARAMA.avance || 0)).toFixed(3));
        recap.AUTRE.salaire_net = parseFloat((recap.AUTRE.net_impos - recap.AUTRE.irpp - recap.AUTRE.css).toFixed(3));

        recap.KARAMA.irpp = 0;
        recap.KARAMA.css = 0;
        recap.KARAMA.avance = 0;

        recap.AUTRE.brut = parseFloat((parseFloat(recap.AUTRE.brut) + excess).toFixed(3));
        recap.KARAMA.net_impos = parseFloat((200 * karamaCount).toFixed(3));

        recap.KARAMA.cnss_sal = parseFloat((recap.KARAMA.brut * 0.005).toFixed(3));
        recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal - recap.KARAMA.irpp - recap.KARAMA.css).toFixed(3));
        recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));

        recap.AUTRE.cnss_sal = parseFloat((recap.AUTRE.brut * 0.0968).toFixed(3));
        recap.AUTRE.net_impos = parseFloat((recap.AUTRE.brut - recap.AUTRE.cnss_sal).toFixed(3));
        recap.AUTRE.net_a_payer = parseFloat((recap.AUTRE.salaire_net - recap.AUTRE.avance - recap.AUTRE.pret_aid - recap.AUTRE.prets_soc - recap.AUTRE.prets_cnss + (recap.AUTRE.avance_pfa || 0)).toFixed(3));
      }

      ['SIVP', 'PDG'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = 0;
          recap[cat].net_impos = parseFloat((recap[cat].brut).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].brut - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      ['AUTRE'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = parseFloat((recap[cat].brut * 0.0699).toFixed(3));
          recap[cat].net_impos = parseFloat((recap[cat].brut - recap[cat].cnss_sal).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].net_impos - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      // Calculs spécifiques pour chaque catégorie
      expectedCategories.forEach(cat => {
        if (cat === 'SIVP') {
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = 0;
          recap[cat].foprolos = 0;
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat(recap[cat].brut.toFixed(3));
        } else if (cat === 'PDG') {
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.02).toFixed(3));
          recap[cat].foprolos = 0;
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        } else if (cat === 'KARAMA') {
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.013).toFixed(3));
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].total_declaration = parseFloat((parseFloat(recap[cat].cnss_sal || 0) + parseFloat(recap[cat].cnss_pat || 0) + parseFloat(recap[cat].at || 0)).toFixed(3));
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        } else {
          // Calculs normaux pour les autres catégories
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.1248).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.006).toFixed(3));
          recap[cat].total_declaration = parseFloat((recap[cat].cnss_sal + recap[cat].cnss_pat + recap[cat].at).toFixed(3));
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.02).toFixed(3));
          recap[cat].foprolos = 0;
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        }
      });

      const total = { ...defaultValues };
      expectedCategories.forEach(cat => {
        Object.keys(total).forEach(key => {
          total[key] += recap[cat][key] || 0;
        });
      });

      db.query(sqlSIVP, (err, sivpResults) => {
        if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
        db.query(sqlKARAMA, (err, karamaResults) => {
          if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
          db.query(sqlGerant, (err, gerantResults) => {
            if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
            db.query(sqlAutre, (err, autreResults) => {
              if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
              res.json({
                recap,
                total,
                lists: {
                  sivp: sivpResults,
                  pdg: gerantResults,
                  karama: karamaResults,
                  autre: autreResults
                }
              });
            });
          });
        });
      });
    });
  });
};
exports.getRecapVictory = (req, res) => {
  const table = 'Victory';

  // Query to get sums grouped by regime
  const sqlRegime = `
    SELECT regime,
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    GROUP BY regime
  `;

  const sqlKaramaCount = `
    SELECT COUNT(*) AS count
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlSIVP = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'SIVP'
  `;

  const sqlKARAMA = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlHEXO5 = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'HEXO5'
  `;

  const sqlGerant = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'PDG'
  `;

  const sqlNleKarama = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'NLEKARAMA'
  `;

  const sqlNORMAL = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'NORMAL'
  `;

  db.query(sqlRegime, (err, regimeResults) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération du récap par régime:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du récap' });
    }

    const recap = {};
    const expectedCategories = ['SIVP', 'HEXO5', 'PDG', 'KARAMA', 'NLEKARAMA', 'NORMAL'];
    const defaultValues = {
      j_t: 0,
      cp: 0,
      brut: 0,
      cnss_sal: 0,
      net_impos: 0,
      irpp: 0,
      css: 0,
      avance: 0,
      pret_aid: 0,
      prets_soc: 0,
      prets_cnss: 0,
      net: 0,
      salaire_net: 0,
      net_a_payer: 0,
      cnss_pat: 0,
      at: 0,
      total_declaration: 0,
      tfp: 0,
      foprolos: 0,
      remb_karama: 0,
      med_travail: 0,
      masse_salariale: 0,
      avance_pfa: 0
    };

    expectedCategories.forEach(cat => {
      recap[cat] = { ...defaultValues, regime: cat };
    });

    regimeResults.forEach((row) => {
      let cat = row.regime || 'NORMAL';
      if (!expectedCategories.includes(cat)) {
        cat = 'NORMAL';
      }
      if (!recap[cat]) {
        recap[cat] = { ...defaultValues, regime: cat };
      }
      recap[cat].j_t += parseFloat(row.j_t || 0);
      recap[cat].cp += parseFloat(row.cp || 0);
      recap[cat].brut += parseFloat(row.brut || 0);
      recap[cat].cnss_sal += parseFloat(row.cnss_sal || 0);
      recap[cat].net_impos += parseFloat(row.net_impos || 0);
      recap[cat].irpp += parseFloat(row.irpp || 0);
      recap[cat].css += parseFloat(row.css || 0);
      recap[cat].avance += parseFloat(row.avance || 0);
      recap[cat].pret_aid += parseFloat(row.pret_aid || 0);
      recap[cat].prets_soc += parseFloat(row.prets_soc || 0);
      recap[cat].prets_cnss += parseFloat(row.prets_cnss || 0);
      recap[cat].net += parseFloat(row.net || 0);
    });

    db.query(sqlKaramaCount, (err, karamaCountResult) => {
      if (err) {
        console.error('❌ Erreur lors de la récupération du compte KARAMA:', err);
        return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du compte KARAMA' });
      }

      const karamaCount = karamaCountResult[0].count || 0;

      if (karamaCount > 0 && recap.KARAMA.brut >= 600 * karamaCount) {
        const excess = parseFloat((recap.KARAMA.brut - 600 * karamaCount).toFixed(3));
        recap.KARAMA.brut = parseFloat((600 * karamaCount).toFixed(3));
        recap.NLEKARAMA.irpp = parseFloat((parseFloat(recap.NLEKARAMA.irpp || 0) + parseFloat(recap.KARAMA.irpp || 0)).toFixed(3));
        recap.NLEKARAMA.css = parseFloat((parseFloat(recap.NLEKARAMA.css || 0) + parseFloat(recap.KARAMA.css || 0)).toFixed(3));
        recap.NLEKARAMA.avance = parseFloat((parseFloat(recap.NLEKARAMA.avance || 0) + parseFloat(recap.KARAMA.avance || 0)).toFixed(3));
        recap.NLEKARAMA.salaire_net = parseFloat((recap.NLEKARAMA.net_impos - recap.NLEKARAMA.irpp - recap.NLEKARAMA.css).toFixed(3));

        recap.KARAMA.irpp = 0;
        recap.KARAMA.css = 0;
        recap.KARAMA.avance = 0;

        recap.NLEKARAMA.brut = parseFloat((parseFloat(recap.NLEKARAMA.brut) + excess).toFixed(3));
        recap.KARAMA.net_impos = parseFloat((200 * karamaCount).toFixed(3));

        recap.KARAMA.cnss_sal = parseFloat((recap.KARAMA.brut * 0.005).toFixed(3));
        recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal - recap.KARAMA.irpp - recap.KARAMA.css).toFixed(3));
        recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));

        recap.NLEKARAMA.cnss_sal = parseFloat((recap.NLEKARAMA.brut * 0.0968).toFixed(3));
        recap.NLEKARAMA.net_impos = parseFloat((recap.NLEKARAMA.brut - recap.NLEKARAMA.cnss_sal).toFixed(3));
        recap.NLEKARAMA.net_a_payer = parseFloat((recap.NLEKARAMA.salaire_net - recap.NLEKARAMA.avance - recap.NLEKARAMA.pret_aid - recap.NLEKARAMA.prets_soc - recap.NLEKARAMA.prets_cnss + (recap.NLEKARAMA.avance_pfa || 0)).toFixed(3));
      }

      ['SIVP', 'HEXO5', 'PDG'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = 0;
          recap[cat].net_impos = parseFloat((recap[cat].brut).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].brut - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      ['NLEKARAMA', 'NORMAL'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = parseFloat((recap[cat].brut * 0.0968).toFixed(3));
          recap[cat].net_impos = parseFloat((recap[cat].brut - recap[cat].cnss_sal).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].net_impos - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      // Calculs spécifiques pour chaque catégorie
      expectedCategories.forEach(cat => {
        if (cat === 'SIVP') {
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = 0;
          recap[cat].foprolos = 0;
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat(recap[cat].brut.toFixed(3));
        } else if (cat === 'PDG') {
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.02).toFixed(3));
          recap[cat].foprolos = parseFloat((recap[cat].brut * 0.01).toFixed(3)); // 0.5% pour FOPROLOS
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        } else if (cat === 'KARAMA') {
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.013).toFixed(3));
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].total_declaration = parseFloat((parseFloat(recap[cat].cnss_sal || 0) + parseFloat(recap[cat].cnss_pat || 0) + parseFloat(recap[cat].at || 0)).toFixed(3));
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        } else {
          // Calculs normaux pour les autres catégories
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.1707).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.005).toFixed(3));
          recap[cat].total_declaration = parseFloat((recap[cat].cnss_sal + recap[cat].cnss_pat + recap[cat].at).toFixed(3));
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.02).toFixed(3));
          recap[cat].foprolos = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        }
      });

      const total = { ...defaultValues };
      expectedCategories.forEach(cat => {
        Object.keys(total).forEach(key => {
          total[key] += recap[cat][key] || 0;
        });
      });

      db.query(sqlSIVP, (err, sivpResults) => {
        if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
        db.query(sqlKARAMA, (err, karamaResults) => {
          if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
          db.query(sqlHEXO5, (err, hexo5Results) => {
            if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
            db.query(sqlGerant, (err, gerantResults) => {
              if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
              db.query(sqlNleKarama, (err, nleKaramaResults) => {
                if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
                db.query(sqlNORMAL, (err, normalResults) => {
                  if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
                  res.json({
                    recap,
                    total,
                    lists: {
                      sivp: sivpResults,
                      hexo5: hexo5Results,
                      pdg: gerantResults,
                      karama: karamaResults,
                      nleKarama: nleKaramaResults,
                      normal: normalResults
                    }
                  });
                });
              });
            });
          });
        });
      });
    });
  });
};

exports.getRecapCofem = (req, res) => {
  const table = 'Cofem';

  // Query to get sums grouped by regime
  const sqlRegime = `
    SELECT regime,
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    GROUP BY regime
  `;

  const sqlKaramaCount = `
    SELECT COUNT(*) AS count
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlSIVP = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'SIVP'
  `;

  const sqlKARAMA = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  const sqlReg5Ans = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'REG5ANS'
  `;

  const sqlGerant = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'PDG'
  `;

  const sqlNleKarama = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'NLEKARAMA'
  `;

  db.query(sqlRegime, (err, regimeResults) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération du récap par régime:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du récap' });
    }

    const recap = {};
    const expectedCategories = ['SIVP', 'REG5ANS', 'PDG', 'KARAMA', 'NLEKARAMA', 'AUTRE'];
    const defaultValues = {
      j_t: 0,
      cp: 0,
      brut: 0,
      cnss_sal: 0,
      net_impos: 0,
      irpp: 0,
      css: 0,
      avance: 0,
      pret_aid: 0,
      prets_soc: 0,
      prets_cnss: 0,
      net: 0,
      salaire_net: 0,
      net_a_payer: 0,
      cnss_pat: 0,
      at: 0,
      total_declaration: 0,
      tfp: 0,
      foprolos: 0,
      remb_karama: 0,
      med_travail: 0,
      masse_salariale: 0,
      avance_pfa: 0
    };

    expectedCategories.forEach(cat => {
      recap[cat] = { ...defaultValues, regime: cat };
    });

    regimeResults.forEach((row) => {
      let cat = row.regime || 'AUTRE';
      if (!expectedCategories.includes(cat)) {
        cat = 'AUTRE';
      }
      if (!recap[cat]) {
        recap[cat] = { ...defaultValues, regime: cat };
      }
      recap[cat].j_t += parseFloat(row.j_t || 0);
      recap[cat].cp += parseFloat(row.cp || 0);
      recap[cat].brut += parseFloat(row.brut || 0);
      recap[cat].cnss_sal += parseFloat(row.cnss_sal || 0);
      recap[cat].net_impos += parseFloat(row.net_impos || 0);
      recap[cat].irpp += parseFloat(row.irpp || 0);
      recap[cat].css += parseFloat(row.css || 0);
      recap[cat].avance += parseFloat(row.avance || 0);
      recap[cat].pret_aid += parseFloat(row.pret_aid || 0);
      recap[cat].prets_soc += parseFloat(row.prets_soc || 0);
      recap[cat].prets_cnss += parseFloat(row.prets_cnss || 0);
      recap[cat].net += parseFloat(row.net || 0);
    });

    db.query(sqlKaramaCount, (err, karamaCountResult) => {
      if (err) {
        console.error('❌ Erreur lors de la récupération du compte KARAMA:', err);
        return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du compte KARAMA' });
      }

      const karamaCount = karamaCountResult[0].count || 0;

      if (karamaCount > 0 && recap.KARAMA.brut >= 600 * karamaCount) {
          const excess = parseFloat((recap.KARAMA.brut - 600 * karamaCount).toFixed(3));
          recap.KARAMA.brut = parseFloat((600 * karamaCount).toFixed(3));
          recap.NLEKARAMA.irpp = parseFloat((parseFloat(recap.NLEKARAMA.irpp || 0) + parseFloat(recap.KARAMA.irpp || 0)).toFixed(3));
          recap.NLEKARAMA.css = parseFloat((parseFloat(recap.NLEKARAMA.css || 0) + parseFloat(recap.KARAMA.css || 0)).toFixed(3));
          recap.NLEKARAMA.avance = parseFloat((parseFloat(recap.NLEKARAMA.avance || 0) + parseFloat(recap.KARAMA.avance || 0)).toFixed(3));
          recap.NLEKARAMA.salaire_net = parseFloat((recap.NLEKARAMA.net_impos - recap.NLEKARAMA.irpp - recap.NLEKARAMA.css).toFixed(3));

          recap.KARAMA.irpp = 0;
          recap.KARAMA.css = 0;
          recap.KARAMA.avance = 0;

          // Fixed: Changed 'nleKarama' to 'NLEKARAMA'
          recap.NLEKARAMA.brut = parseFloat((parseFloat(recap.NLEKARAMA.brut) + excess).toFixed(3));
          recap.KARAMA.net_impos = parseFloat((200 * karamaCount).toFixed(3));


          recap.KARAMA.cnss_sal = parseFloat((recap.KARAMA.brut * 0.005).toFixed(3));
          recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal - recap.KARAMA.irpp - recap.KARAMA.css).toFixed(3));
          recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));

          // Fixed: Changed 'nleKarama' to 'NLEKARAMA'
          recap.NLEKARAMA.cnss_sal = parseFloat((recap.NLEKARAMA.brut * 0.0968).toFixed(3));
          // Fixed: Changed 'nleKarama' to 'NLEKARAMA'
          recap.NLEKARAMA.net_impos = parseFloat((recap.NLEKARAMA.brut - recap.NLEKARAMA.cnss_sal).toFixed(3));
          // Fixed: Changed 'nleKarama' to 'NLEKARAMA'
          // Fixed: Changed 'nleKarama' to 'NLEKARAMA'
          recap.NLEKARAMA.net_a_payer = parseFloat((recap.NLEKARAMA.salaire_net - recap.NLEKARAMA.avance - recap.NLEKARAMA.pret_aid - recap.NLEKARAMA.prets_soc - recap.NLEKARAMA.prets_cnss + (recap.NLEKARAMA.avance_pfa || 0)).toFixed(3));
        
        }

      ['SIVP', 'REG5ANS', 'PDG'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = 0;
          recap[cat].net_impos = parseFloat((recap[cat].brut).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].brut - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      ['NLEKARAMA', 'AUTRE'].forEach(cat => {
        if (recap[cat].brut > 0) {
          recap[cat].cnss_sal = parseFloat((recap[cat].brut * 0.0968).toFixed(3));
          recap[cat].net_impos = parseFloat((recap[cat].brut - recap[cat].cnss_sal).toFixed(3));
          recap[cat].salaire_net = parseFloat((recap[cat].net_impos - recap[cat].irpp - recap[cat].css).toFixed(3));
          recap[cat].net_a_payer = parseFloat((recap[cat].salaire_net - recap[cat].avance - recap[cat].pret_aid - recap[cat].prets_soc - recap[cat].prets_cnss - recap[cat].avance_pfa).toFixed(3));
        }
      });

      

      // Calculs spécifiques pour chaque catégorie
      expectedCategories.forEach(cat => {
        if (cat === 'SIVP') {
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = 0;
          recap[cat].foprolos = 0;
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat(recap[cat].brut.toFixed(3));
        } else if (cat === 'PDG') {
          // Spécifique pour PDG - tous ces champs à 0
          recap[cat].cnss_pat = 0;
          recap[cat].at = 0;
          recap[cat].total_declaration = 0;
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].foprolos = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
          
        } else if (cat==='KARAMA')
        {
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.013).toFixed(3));
          recap[cat].remb_karama = 0;
          recap[cat].med_travail = 0;
          recap[cat].total_declaration = parseFloat((parseFloat(recap[cat].cnss_sal || 0) + parseFloat(recap[cat].cnss_pat || 0) + parseFloat(recap[cat].at || 0)).toFixed(3));
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));


        }
        else
        {
          // Calculs normaux pour les autres catégories
          recap[cat].cnss_pat = parseFloat((recap[cat].brut * 0.1707).toFixed(3));
          recap[cat].at = parseFloat((recap[cat].brut * 0.024).toFixed(3));
          recap[cat].total_declaration = parseFloat((recap[cat].cnss_sal + recap[cat].cnss_pat + recap[cat].at).toFixed(3));
          recap[cat].tfp = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].foprolos = parseFloat((recap[cat].brut * 0.01).toFixed(3));
          recap[cat].remb_karama = cat === 'KARAMA' ? parseFloat((200 * karamaCount).toFixed(3)) : 0;
          recap[cat].med_travail = parseFloat((recap[cat].brut * 0.005).toFixed(3));
          recap[cat].masse_salariale = parseFloat((recap[cat].brut + recap[cat].cnss_pat + recap[cat].at + recap[cat].tfp + recap[cat].foprolos + recap[cat].med_travail).toFixed(3));
        }
      });

      const total = { ...defaultValues };
      expectedCategories.forEach(cat => {
        Object.keys(total).forEach(key => {
          total[key] += recap[cat][key] || 0;
        });
      });

      db.query(sqlSIVP, (err, sivpResults) => {
        if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
        db.query(sqlKARAMA, (err, karamaResults) => {
          if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
          db.query(sqlReg5Ans, (err, reg5ansResults) => {
            if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
            db.query(sqlGerant, (err, gerantResults) => {
              if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
              db.query(sqlNleKarama, (err, nleKaramaResults) => {
                if (err) return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des listes' });
                res.json({
                  recap,
                  total,
                  lists: {
                    sivp: sivpResults,
                    reg5ans: reg5ansResults,
                    pdg: gerantResults,
                    karama: karamaResults,
                    nleKarama: nleKaramaResults,
                  }
                });
              });
            });
          });
        });
      });
    });
  });
};

exports.getRecapOrient = (req, res) => {
  const table = 'Orient';

  // Query to get sums grouped by regime
  const sqlRegime = `
    SELECT regime,
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    GROUP BY regime
  `;

  // Query to count employees in KARAMA for per-person calculations
  const sqlKaramaCount = `
    SELECT COUNT(*) AS count
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  // Query for SIVP personnel
  const sqlSIVP = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'SIVP'
  `;

  // Query for KARAMA personnel
  const sqlKARAMA = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'KARAMA'
  `;

  // Query for REG 5 ANS personnel
  const sqlReg5Ans = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'REG5ANS'
  `;

  // Query for CADREM personnel
  const sqlCadrem = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'cadrem'
  `;

  // Query for PDG personnel
  const sqlPDG = `
    SELECT code, nom AS name
    FROM ${table}
    WHERE regime = 'PDG'
  `;

  // Query for affectation sum
  const sqlAffect = `
    SELECT
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    WHERE code IN (SELECT code FROM Affectation)
  `;

  // Query for CADREM sum in database
  const sqlCadremTotal = `
    SELECT 
      SUM(j_t) AS j_t,
      SUM(cp) AS cp,
      SUM(brut) AS brut,
      SUM(cnss) AS cnss_sal,
      SUM(net_impos) AS net_impos,
      SUM(irpp) AS irpp,
      SUM(css) AS css,
      SUM(avance) AS avance,
      SUM(pret_aid) AS pret_aid,
      SUM(prets_soc) AS prets_soc,
      SUM(prets_cnss) AS prets_cnss,
      SUM(net) AS net
    FROM ${table}
    WHERE regime = 'cadrem'
  `;

  db.query(sqlRegime, (err, regimeResults) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération du récap par régime:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du récap' });
    }

    const recap = {};
    const expectedCategories = ['KARAMA', 'REG5ANS', 'CADREM', 'PDG'];
    const defaultValues = {
      j_t: 0,
      cp: 0,
      brut: 0,
      cnss_sal: 0,
      net_impos: 0,
      irpp: 0,
      css: 0,
      avance: 0,
      pret_aid: 0,
      prets_soc: 0,
      prets_cnss: 0,
      net: 0,
      salaire_net: 0,
      net_a_payer: 0,
      cnss_pat: 0,
      at: 0,
      total_declaration: 0,
      tfp: 0,
      foprolos: 0,
      remb_karama: 0,
      med_travail: 0,
      masse_salariale: 0,
      avance_pfa: 0,
      virement: 0,
      espece: 0,
      stc: 0
    };

    expectedCategories.forEach(cat => {
      recap[cat] = { ...defaultValues, regime: cat };
    });

    regimeResults.forEach((row) => {
      const cat = row.regime || 'AUTRE';
      recap[cat] = { ...defaultValues, ...row };
    });

    db.query(sqlKaramaCount, (err, karamaCountResult) => {
      if (err) {
        console.error('❌ Erreur lors de la récupération du compte KARAMA:', err);
        return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du compte KARAMA' });
      }

      const karamaCount = karamaCountResult[0].count || 0;

      if (karamaCount > 0) {
        recap.KARAMA.cnss_sal = parseFloat((recap.KARAMA.brut * 0.005).toFixed(3));
        recap.KARAMA.net_impos = parseFloat((200 * karamaCount).toFixed(3));
        recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal).toFixed(3));
        recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));
      }

      db.query(sqlAffect, (err, affectResults) => {
        if (err) {
          console.error('❌ Erreur lors de la récupération de l\'affectation:', err);
          return res.status(500).json({ success: false, message: 'Erreur lors de la récupération de l\'affectation' });
        }

        const affect = affectResults[0] || { ...defaultValues };
        

        affect.cnss_sal = parseFloat((affect.brut * 0.0968).toFixed(3));
        affect.net_impos = parseFloat((affect.brut - affect.cnss_sal).toFixed(3));
        affect.salaire_net = parseFloat((affect.net_impos - affect.irpp - affect.css).toFixed(3));
        affect.net_a_payer = parseFloat((affect.salaire_net - affect.avance - affect.pret_aid - affect.prets_soc - affect.prets_cnss + (affect.avance_pfa || 0)).toFixed(3));
        recap.AFFECTATION = affect;

        

        db.query(sqlCadremTotal, (err, cadremTotalResults) => {
          if (err) {
            console.error('❌ Erreur lors de la récupération du total CADREM:', err);
            return res.status(500).json({ success: false, message: 'Erreur lors de la récupération du total CADREM' });
          }

          const cadremTotal = cadremTotalResults[0] || { ...defaultValues };
          const fieldsToAdjust = ['j_t', 'cp', 'brut', 'cnss_sal', 'net_impos', 'irpp', 'css', 'avance', 'pret_aid', 'prets_soc', 'prets_cnss', 'net'];
          
          // Partie cruciale pour CADREM: soustraction de l'affectation avant ajustement KARAMA
          fieldsToAdjust.forEach(field => {
            recap.CADREM[field] = parseFloat((parseFloat(cadremTotal[field] || 0) - parseFloat(recap.AFFECTATION[field] || 0)).toFixed(3));
          });

          if (karamaCount > 0 && recap.KARAMA.brut >= 600 * karamaCount) {
          const excess = parseFloat((recap.KARAMA.brut - 600 * karamaCount).toFixed(3));
          recap.KARAMA.brut = parseFloat((600 * karamaCount).toFixed(3));
          recap.AFFECTATION.brut = parseFloat((parseFloat(recap.AFFECTATION.brut) + excess).toFixed(3));

          recap.KARAMA.cnss_sal = parseFloat((recap.KARAMA.brut * 0.005).toFixed(3));
          recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal - recap.KARAMA.irpp - recap.KARAMA.css).toFixed(3));
          recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));

          recap.AFFECTATION.cnss_sal = parseFloat((recap.AFFECTATION.brut * 0.0968).toFixed(3));
          recap.AFFECTATION.net_impos = parseFloat((recap.AFFECTATION.brut - affect.cnss_sal).toFixed(3));
          recap.AFFECTATION.salaire_net = parseFloat((recap.AFFECTATION.net_impos - recap.AFFECTATION.irpp - recap.AFFECTATION.css).toFixed(3));
          recap.AFFECTATION.net_a_payer = parseFloat((recap.AFFECTATION.salaire_net - recap.AFFECTATION.avance - recap.AFFECTATION.pret_aid - recap.AFFECTATION.prets_soc - recap.AFFECTATION.prets_cnss + (recap.AFFECTATION.avance_pfa || 0)).toFixed(3));
        }

          // Calculs basés sur le brut CADREM ajusté
          recap.CADREM.cnss_sal = parseFloat((recap.CADREM.brut * 0.0968).toFixed(3));
          recap.CADREM.net_impos = parseFloat((recap.CADREM.brut - recap.CADREM.cnss_sal).toFixed(3));
          recap.CADREM.salaire_net = parseFloat((recap.CADREM.net_impos - recap.CADREM.irpp - recap.CADREM.css).toFixed(3));
          recap.CADREM.net_a_payer = parseFloat((recap.CADREM.salaire_net - recap.CADREM.avance - recap.CADREM.pret_aid - recap.CADREM.prets_soc - recap.CADREM.prets_cnss + (recap.CADREM.avance_pfa || 0)).toFixed(3));

          if (recap.PDG.brut > 0) {
            recap.PDG.cnss_sal = 0;
            recap.PDG.net_impos = parseFloat((recap.PDG.brut - recap.PDG.cnss_sal).toFixed(3));
            recap.PDG.salaire_net = parseFloat((recap.PDG.net_impos - recap.PDG.irpp - recap.PDG.cnss_sal-recap.PDG.css).toFixed(3));
            recap.PDG.net_a_payer = parseFloat((recap.PDG.salaire_net - recap.PDG.avance - recap.PDG.pret_aid - recap.PDG.prets_soc - recap.PDG.prets_cnss + (recap.PDG.avance_pfa || 0)).toFixed(3));
          }

          recap.AFFECTATION.irpp = parseFloat((parseFloat(recap.AFFECTATION.irpp || 0) + parseFloat(recap.KARAMA.irpp || 0)).toFixed(3));
          recap.AFFECTATION.css = parseFloat((parseFloat(recap.AFFECTATION.css || 0) + parseFloat(recap.KARAMA.css || 0)).toFixed(3));
          recap.AFFECTATION.avance = parseFloat((parseFloat(recap.AFFECTATION.avance || 0) + parseFloat(recap.KARAMA.avance || 0)).toFixed(3));
          recap.KARAMA.irpp = 0;
          recap.KARAMA.css = 0;
          recap.KARAMA.avance = 0;

          recap.KARAMA.salaire_net = parseFloat((recap.KARAMA.brut - recap.KARAMA.cnss_sal - recap.KARAMA.irpp - recap.KARAMA.css).toFixed(3));
          recap.KARAMA.net_a_payer = parseFloat((recap.KARAMA.salaire_net - recap.KARAMA.avance - recap.KARAMA.pret_aid - recap.KARAMA.prets_soc - recap.KARAMA.prets_cnss + (recap.KARAMA.avance_pfa || 0)).toFixed(3));

          recap.AFFECTATION.salaire_net = parseFloat((recap.AFFECTATION.net_impos - recap.AFFECTATION.irpp - recap.AFFECTATION.css).toFixed(3));
          recap.AFFECTATION.net_a_payer = parseFloat((recap.AFFECTATION.salaire_net - recap.AFFECTATION.avance - recap.AFFECTATION.pret_aid - recap.AFFECTATION.prets_soc - recap.AFFECTATION.prets_cnss + (recap.AFFECTATION.avance_pfa || 0)).toFixed(3));
          recap.SIVP.salaire_net = parseFloat((recap.SIVP.brut - recap.SIVP.cnss_sal - recap.SIVP.irpp - recap.SIVP.css).toFixed(3));
          recap.SIVP.net_a_payer = parseFloat((recap.SIVP.salaire_net - recap.SIVP.avance - recap.SIVP.pret_aid - recap.SIVP.prets_soc - recap.SIVP.prets_cnss + (recap.SIVP.avance_pfa || 0)).toFixed(3));

          const total = { ...defaultValues };
          for (const cat in recap) {
            if (cat === 'TOTAL') continue;
            for (const key in defaultValues) {
              if (key !== 'salaire_net' && key !== 'net_a_payer' && key !== 'cnss_pat' && key !== 'at' && key !== 'total_declaration' && key !== 'tfp' && key !== 'foprolos' && key !== 'remb_karama' && key !== 'med_travail' && key !== 'masse_salariale') {
                total[key] += parseFloat(recap[cat][key]) || 0;
              }
            }
            total.salaire_net += parseFloat(recap[cat].salaire_net) || 0;
            total.net_a_payer += parseFloat(recap[cat].net_a_payer) || 0;
          }
          recap.TOTAL = total;

          for (const cat in recap) {
            const brut = parseFloat(recap[cat].brut) || 0;
            if (cat === 'KARAMA') {
              recap[cat].cnss_pat = parseFloat((brut * 0.01).toFixed(3));
              recap[cat].at = parseFloat((brut * 0.013).toFixed(3));
              recap[cat].remb_karama = 0;
              recap[cat].med_travail = 0;
            } else if (cat === 'REG5ANS') {
              recap[cat].cnss_pat = parseFloat((brut * 0.005).toFixed(3));
              recap[cat].at = parseFloat((brut * 0.024).toFixed(3));
              recap[cat].remb_karama = 0;
              recap[cat].med_travail = parseFloat((brut * 0.005).toFixed(3));
            } else if (cat === 'CADREM') {
              recap[cat].cnss_pat = parseFloat((brut * 0.11446).toFixed(3));
              recap[cat].at = parseFloat((brut * 0.013).toFixed(3));
              recap[cat].remb_karama = 0;
              recap[cat].med_travail = parseFloat((brut * 0.005).toFixed(3));
            } else if (cat === 'PDG') {
              recap[cat].cnss_pat = 0;
              recap[cat].at = 0;
              recap[cat].remb_karama = 0;
              recap[cat].med_travail = 0;
            } else if (cat === 'AFFECTATION') {
              recap[cat].cnss_pat = parseFloat((brut * 0.1707).toFixed(3));
              recap[cat].at = parseFloat((brut * 0.013).toFixed(3));
              recap[cat].remb_karama = 0;
              recap[cat].med_travail = parseFloat((brut * 0.005).toFixed(3));
            } else if (cat === 'TOTAL') {
              recap[cat].cnss_pat = parseFloat((brut * 0.01).toFixed(3));
              recap[cat].at = parseFloat((brut * 0.013).toFixed(3));
              recap[cat].remb_karama = 3.655;
              recap[cat].med_travail = 1452.826;
            }

            recap[cat].total_declaration = parseFloat((parseFloat(recap[cat].cnss_sal || 0) + parseFloat(recap[cat].cnss_pat || 0) + parseFloat(recap[cat].at || 0)).toFixed(3));
            recap[cat].tfp = (cat === 'TOTAL') ? parseFloat((brut * 0.01).toFixed(3)) : 0;
            recap[cat].foprolos = recap[cat].tfp;
            recap[cat].masse_salariale = parseFloat((brut + parseFloat(recap[cat].cnss_pat || 0) + parseFloat(recap[cat].at || 0) + parseFloat(recap[cat].tfp || 0) + parseFloat(recap[cat].foprolos || 0) + parseFloat(recap[cat].med_travail || 0)).toFixed(3));
            if (cat === 'TOTAL') {
              recap[cat].masse_salariale = parseFloat((recap[cat].masse_salariale + recap[cat].med_travail).toFixed(3));
            }
          }

          db.query(sqlPDG, (err, pdgResults) => {
            if (err) {
              console.error('❌ Erreur lors de la récupération des personnels PDG:', err);
              return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des personnels PDG' });
            }

            db.query(sqlSIVP, (err, sivpResults) => {
              if (err) {
                console.error('❌ Erreur lors de la récupération des personnels SIVP:', err);
                return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des personnels SIVP' });
              }

              db.query(sqlKARAMA, (err, karamaResults) => {
                if (err) {
                  console.error('❌ Erreur lors de la récupération des personnels KARAMA:', err);
                  return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des personnels KARAMA' });
                }

                db.query(sqlReg5Ans, (err, reg5AnsResults) => {
                  if (err) {
                    console.error('❌ Erreur lors de la récupération des personnels REG 5 ANS:', err);
                    return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des personnels REG 5 ANS' });
                  }

                  db.query(sqlCadrem, (err, cadremResults) => {
                    if (err) {
                      console.error('❌ Erreur lors de la récupération des personnels cadrem:', err);
                      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des personnels cadrem' });
                    }

                    res.json({
                      success: true,
                      data: {
                        recap,
                        personnel: {
                          SIVP: sivpResults,
                          KARAMA: karamaResults,
                          REG5ANS: reg5AnsResults,
                          CADREM: cadremResults,
                          PDG: pdgResults
                        }
                      }
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
  });
};

// ... (les autres fonctions exports restent inchangées)

exports.importExcel = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Aucun fichier envoyé.' });
  }
  try {
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
    if (worksheet.length === 0) {
      return res.status(400).json({ message: 'Fichier vide.' });
    }
    worksheet.forEach((row) => {
      const { nom, numcnss, matricule, societe, cin, regime, brute1, brute2, brute3 } = row;
      if (!nom) {
        console.log('Ligne ignorée : nom ou prénom manquant.');
        return;
      }
      const brute1Num = parseFloat(brute1) || 0;
      const brute2Num = parseFloat(brute2) || 0;
      const brute3Num = parseFloat(brute3) || 0;
      const sql = `
        INSERT INTO Employes (nom, numcnss, matricule, societe, cin, regime, brute1, brute2, brute3)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      db.query(sql, [nom || '', numcnss || '', matricule || '', societe || '', cin || '', regime || '', brute1Num, brute2Num, brute3Num], (err) => {
        if (err) console.error('❌ Erreur insertion :', err);
      });
    });
    fs.unlinkSync(req.file.path); // Clean up uploaded file
    res.json({ message: '✅ Import terminé avec succès !' });
  } catch (err) {
    console.error(err);
    fs.unlinkSync(req.file.path); // Clean up on error
    res.status(500).json({ message: '❌ Erreur lors de l\'import' });
  }
};

exports.deleteAll = async (req, res) => {
  try {
    const society = req.params.society?.toLowerCase();
    
    // Mapping des tables
    const tableMap = {
      'orient': 'Orient',
      'cofem': 'Cofem',
      'victory': 'Victory',
      'aviculture': 'Aviculture'
    };

    const table = tableMap[society];
    if (!table) {
      console.error(`Société non reconnue: ${society}`);
      return res.status(400).json({ 
        success: false,
        message: `Société non reconnue: ${society}` 
      });
    }

    console.log(`Tentative de suppression de toutes les lignes de la table: ${table}`);

    // Verify table exists
    const [tableExists] = await new Promise((resolve, reject) => {
      db.query("SHOW TABLES LIKE ?", [table], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    if (!tableExists) {
      console.error(`La table ${table} n'existe pas`);
      return res.status(400).json({
        success: false,
        message: `La table ${table} n'existe pas dans la base de données`
      });
    }

    // Execute DELETE query
    await new Promise((resolve, reject) => {
      db.query(`DELETE FROM ${table}`, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (society === 'orient') {
      // Also delete from Affectation table for orient
      await new Promise((resolve, reject) => {
        db.query(`DELETE FROM Affectation`, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });
    }

    console.log(`Suppression réussie pour la table ${table}`);
    res.json({ 
      success: true, 
      message: `✅ Toutes les lignes de ${table} ont été supprimées.` 
    });
  } catch (err) {
    console.error('❌ Erreur lors de la suppression:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur lors de la suppression des données', 
      error: err.message 
    });
  }
};

exports.getAll = (req, res) => {
  const sql = 'SELECT * FROM Employes';
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: '❌ Erreur lors de la récupération' });
    }
    res.json(results);
  });
};

exports.addSociete = (req, res) => {
  const { nom, matriculeFiscal, adresse, numCnss, activite } = req.body;
  if (!nom || !matriculeFiscal || !adresse || !numCnss || !activite) {
    return res.status(400).json({ message: 'Tous les champs sont requis.' });
  }
  const sql = `
    INSERT INTO Societes (nom, matriculeFiscal, adresse, numCnss, activite)
    VALUES (?, ?, ?, ?, ?)
  `;
  db.query(sql, [nom, matriculeFiscal, adresse, numCnss, activite], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de l’ajout de la société:', err);
      return res.status(500).json({ message: 'Erreur lors de l’ajout de la société', error: err.message });
    }
    res.status(201).json({ message: 'Société ajoutée avec succès !', id: result.insertId });
  });
};

exports.getAllSocietes = (req, res) => {
  const sql = 'SELECT id, nom, adresse, matriculeFiscal, numCnss, activite FROM Societes';
  db.query(sql, (err, results) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération des sociétés:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des sociétés', error: err.message });
    }
    const formattedResults = results.map(societe => ({
      id: societe.id,
      nom: societe.nom || 'Non spécifié',
      adresse: societe.adresse || 'Non spécifié',
      matriculeFiscal: societe.matriculeFiscal || 'Non spécifié',
      numCnss: societe.numCnss || 'Non spécifié',
      activite: societe.activite || 'Non spécifié'
    }));
    res.json({ success: true, data: formattedResults });
  });
};

exports.deleteSociete = (req, res) => {
  console.log(`Received DELETE request for society ID: ${req.params.id}`);
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  const sql = 'DELETE FROM Societes WHERE id = ?';
  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de la suppression de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la suppression de la société', error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    res.status(204).json({ success: true, message: 'Société supprimée avec succès' });
  });
};

exports.getSocieteById = (req, res) => {
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  const sql = 'SELECT id, nom, matriculeFiscal, adresse, numCnss, activite, lat, lng FROM Societes WHERE id = ?';
  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error('❌ Erreur lors de la récupération de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la récupération de la société', error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    const societe = results[0];
    res.json({
      success: true,
      nom: societe.nom || '',
      matriculeFiscal: societe.matriculeFiscal || '',
      adresse: societe.adresse || '',
      numCnss: societe.numCnss || '',
      activite: societe.activite || '',
      lat: societe.lat || 36.8065,
      lng: societe.lng || 10.1815
    });
  });
};

exports.updateSociete = (req, res) => {
  const { id } = req.params;
  const { nom, matriculeFiscal, adresse, numCnss, activite, coordinates } = req.body;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  if (!nom || !matriculeFiscal || !adresse || !numCnss || !activite) {
    return res.status(400).json({ success: false, message: 'Tous les champs obligatoires sont requis.' });
  }
  const sql = `
    UPDATE Societes
    SET nom = ?, matriculeFiscal = ?, adresse = ?, numCnss = ?, activite = ?, lat = ?, lng = ?
    WHERE id = ?
  `;
  db.query(sql, [nom, matriculeFiscal, adresse, numCnss, activite, coordinates?.lat || 36.8065, coordinates?.lng || 10.1815, id], (err, result) => {
    if (err) {
      console.error('❌ Erreur lors de la modification de la société:', err);
      return res.status(500).json({ success: false, message: 'Erreur lors de la modification de la société', error: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Société non trouvée' });
    }
    res.json({ success: true, message: 'Société modifiée avec succès' });
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email et mot de passe sont requis.' });
  }
  try {
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.query(sql, [email], async (err, results) => {
      if (err) {
        console.error('❌ Erreur lors de la recherche de l’utilisateur:', err);
        return res.status(500).json({ success: false, message: 'Erreur serveur' });
      }
      if (results.length === 0) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }
      const user = results[0];
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role || 'user' }, JWT_SECRET, { expiresIn: '1h' });
      res.json({ success: true, token, message: 'Connexion réussie.' });
    });
  } catch (err) {
    console.error('❌ Erreur lors de la connexion:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

exports.verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Aucun token fourni.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('❌ Token invalide:', err);
    res.status(401).json({ success: false, message: 'Token invalide ou expiré.' });
  }
};

exports.importJournal = async (req, res) => {
  const society = req.params.society.toLowerCase();
  const { journal, affectation } = req.body;

  console.log(`Données reçues pour ${society} (${journal.length} lignes journal) :`, JSON.stringify(journal.slice(0, 3), null, 2));
  if (affectation) {
    console.log(`Données affectation pour orient (${affectation.length} lignes) :`, JSON.stringify(affectation.slice(0, 3), null, 2));
  }

  // Validation des données journal
  if (!journal || !Array.isArray(journal)) {
    return res.status(400).json({ 
      success: false,
      message: 'Données journal invalides: doit être un tableau' 
    });
  }

  // Vérification des données minimales pour journal
  const requiredFieldsJournal = ['code', 'nom', 'regime', 'brut', 'net'];
  const invalidRowsJournal = journal.filter(row => 
    !requiredFieldsJournal.every(field => row[field] !== undefined && row[field] !== null)
  );

  if (invalidRowsJournal.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${invalidRowsJournal.length} lignes journal invalides (manque des champs obligatoires)`,
      invalidRows: invalidRowsJournal.slice(0, 3)
    });
  }

  // Mapping des tables
  const tableMap = {
    'orient': 'Orient',
    'cofem': 'Cofem',
    'victory': 'Victory',
    'aviculture': 'Aviculture'
  };

  const table = tableMap[society];
  if (!table) {
    return res.status(400).json({ 
      success: false,
      message: 'Société non reconnue' 
    });
  }

  try {
    // Démarrer une transaction
    await new Promise((resolve, reject) => {
      db.query('START TRANSACTION', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Supprimer les anciennes données journal
    await new Promise((resolve, reject) => {
      db.query(`DELETE FROM ${table}`, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Insérer les nouvelles données journal
    const resultsJournal = await Promise.all(journal.map(row => {
      return new Promise((resolve) => {
        const sql = `
          INSERT INTO ${table} (
            code, nom, regime, j_t, cp, brut, 
            cnss, net_impos, irpp, css, avance, 
            pret_aid, prets_soc, prets_cnss, net, regl
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(sql, [
          row.code || '',
          row.nom || '',
          row.regime || '',
          parseFloat(row.j_t) || 0,
          parseFloat(row.cp) || 0,
          parseFloat(row.brut) || 0,
          parseFloat(row.cnss) || 0,
          parseFloat(row.net_impos) || 0,
          parseFloat(row.irpp) || 0,
          parseFloat(row.css) || 0,
          parseFloat(row.avance) || 0,
          parseFloat(row.pret_aid) || 0,
          parseFloat(row.prets_soc) || 0,
          parseFloat(row.prets_cnss) || 0,
          parseFloat(row.net) || 0,
          row.regl || ''
        ], (err) => {
          if (err) {
            console.error(`Erreur sur la ligne journal ${JSON.stringify(row)}:`, err);
            resolve({ success: false, error: err.message });
          } else {
            resolve({ success: true });
          }
        });
      });
    }));

    let successCountAffectation = 0;
    let errorCountAffectation = 0;

    if (society === 'orient' && affectation && Array.isArray(affectation)) {
      // Validation affectation
      const requiredFieldsAffectation = ['code', 'nom'];
      const invalidRowsAffectation = affectation.filter(row => 
        !requiredFieldsAffectation.every(field => row[field] !== undefined && row[field] !== null)
      );

      if (invalidRowsAffectation.length > 0) {
        throw new Error(`${invalidRowsAffectation.length} lignes affectation invalides (manque des champs obligatoires)`);
      }

      // Supprimer les anciennes données affectation
      await new Promise((resolve, reject) => {
        db.query(`DELETE FROM Affectation`, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Insérer les nouvelles données affectation
      const resultsAffectation = await Promise.all(affectation.map(row => {
        return new Promise((resolve) => {
          const sql = `
            INSERT INTO Affectation (
              code, nom
            ) VALUES (?, ?)
          `;

          db.query(sql, [
            row.code || '',
            row.nom || ''
          ], (err) => {
            if (err) {
              console.error(`Erreur sur la ligne affectation ${JSON.stringify(row)}:`, err);
              resolve({ success: false, error: err.message });
            } else {
              resolve({ success: true });
            }
          });
        });
      }));

      successCountAffectation = resultsAffectation.filter(r => r.success).length;
      errorCountAffectation = affectation.length - successCountAffectation;
    }

    // Valider la transaction
    await new Promise((resolve, reject) => {
      db.query('COMMIT', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const successCountJournal = resultsJournal.filter(r => r.success).length;
    const errorCountJournal = journal.length - successCountJournal;

    if (errorCountJournal > 0 || errorCountAffectation > 0) {
      console.warn(`Import partiel: Journal - ${successCountJournal} réussites, ${errorCountJournal} erreurs; Affectation - ${successCountAffectation} réussites, ${errorCountAffectation} erreurs`);
    }

    let message = `Import terminé pour ${table}. ${successCountJournal} lignes journal insérées, ${errorCountJournal} erreurs.`;
    if (society === 'orient') {
      message += ` Affectation: ${successCountAffectation} lignes insérées, ${errorCountAffectation} erreurs.`;
    }

    res.json({ 
      success: true,
      message,
      detailsJournal: errorCountJournal > 0 ? resultsJournal.filter(r => !r.success).map(r => r.error) : undefined,
      detailsAffectation: errorCountAffectation > 0 ? resultsAffectation.filter(r => !r.success).map(r => r.error) : undefined
    });

  } catch (err) {
    // Annuler la transaction en cas d'erreur
    await new Promise((resolve) => {
      db.query('ROLLBACK', () => resolve());
    });

    console.error("Erreur globale:", err);
    res.status(500).json({ 
      success: false,
      message: "Erreur serveur lors de l'import",
      error: err.message 
    });
  }
};
exports.deleteAllEmployees = (req, res) => {
  const sql = "DELETE FROM Employes";
  db.query(sql, (err, result) => {
    if (err) {
      console.error("❌ Erreur suppression employés:", err);
      return res.status(500).json({ error: "Erreur lors de la suppression des employés" });
    }
    res.json({ message: "✅ Tous les employés ont été supprimés." });
  });
};
