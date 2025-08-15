const mysql = require('mysql2');

// Connexion serveur MySQL (sans DB)
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
});

connection.connect((err) => {
  if (err) throw err;
  console.log('✅ Connecté au serveur MySQL');

  // Création base
  connection.query('CREATE DATABASE IF NOT EXISTS MaSuperDB', (err) => {
    if (err) throw err;
    console.log('✅ Base MaSuperDB créée ou déjà existante');

    // Sélection de la base
    connection.changeUser({ database: 'MaSuperDB' }, (err) => {
      if (err) throw err;
      console.log('✅ Base MaSuperDB sélectionnée');

      // Tables
      const tables = [
        `CREATE TABLE IF NOT EXISTS Employes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nom VARCHAR(100),
          numcnss VARCHAR(100),
          matricule VARCHAR(100),
          societe VARCHAR(100),
          cin VARCHAR(100),
          regime VARCHAR(100),
          brute1 DECIMAL(10,3),
          brute2 DECIMAL(10,3),
          brute3 DECIMAL(10,3)
        )`,

        `CREATE TABLE IF NOT EXISTS Societes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nom VARCHAR(100) NOT NULL,
          matriculeFiscal VARCHAR(50) NOT NULL,
          numCnss VARCHAR(50) NOT NULL,
          adresse VARCHAR(255) NOT NULL,
          activite VARCHAR(255) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          email VARCHAR(100) NOT NULL,
          password VARCHAR(100) NOT NULL,
          role VARCHAR(50) NOT NULL,
          created_at DATE NOT NULL,
          nom VARCHAR(50) NOT NULL,
          prenom VARCHAR(50) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Orient (
          id INT AUTO_INCREMENT PRIMARY KEY,
          code VARCHAR(100) NOT NULL,
          nom VARCHAR(100) NOT NULL,
          regime VARCHAR(100) NOT NULL,
          j_t DECIMAL(10,3) NOT NULL,
          cp DECIMAL(10,3) NOT NULL,
          brut DECIMAL(10,3) NOT NULL,
          cnss DECIMAL(10,3) NOT NULL,
          net_impos DECIMAL(10,3) NOT NULL,
          irpp DECIMAL(10,3) NOT NULL,
          css DECIMAL(10,3) NOT NULL,
          avance DECIMAL(10,3) NOT NULL,
          pret_aid DECIMAL(10,3) NOT NULL,
          prets_soc DECIMAL(10,3) NOT NULL,
          prets_cnss DECIMAL(10,3) NOT NULL,
          net DECIMAL(10,3) NOT NULL,
          regl VARCHAR(100) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Cofem (
          id INT AUTO_INCREMENT PRIMARY KEY,
          code VARCHAR(100) NOT NULL,
          nom VARCHAR(100) NOT NULL,
          regime VARCHAR(100) NOT NULL,
          j_t DECIMAL(10,3) NOT NULL,
          cp DECIMAL(10,3) NOT NULL,
          brut DECIMAL(10,3) NOT NULL,
          cnss DECIMAL(10,3) NOT NULL,
          net_impos DECIMAL(10,3) NOT NULL,
          irpp DECIMAL(10,3) NOT NULL,
          css DECIMAL(10,3) NOT NULL,
          avance DECIMAL(10,3) NOT NULL,
          pret_aid DECIMAL(10,3) NOT NULL,
          prets_soc DECIMAL(10,3) NOT NULL,
          prets_cnss DECIMAL(10,3) NOT NULL,
          net DECIMAL(10,3) NOT NULL,
          regl VARCHAR(100) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Victory (
          id INT AUTO_INCREMENT PRIMARY KEY,
          code VARCHAR(100) NOT NULL,
          nom VARCHAR(100) NOT NULL,
          regime VARCHAR(100) NOT NULL,
          j_t DECIMAL(10,3) NOT NULL,
          cp DECIMAL(10,3) NOT NULL,
          brut DECIMAL(10,3) NOT NULL,
          cnss DECIMAL(10,3) NOT NULL,
          net_impos DECIMAL(10,3) NOT NULL,
          irpp DECIMAL(10,3) NOT NULL,
          css DECIMAL(10,3) NOT NULL,
          avance DECIMAL(10,3) NOT NULL,
          pret_aid DECIMAL(10,3) NOT NULL,
          prets_soc DECIMAL(10,3) NOT NULL,
          prets_cnss DECIMAL(10,3) NOT NULL,
          net DECIMAL(10,3) NOT NULL,
          regl VARCHAR(100) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Aviculture (
          id INT AUTO_INCREMENT PRIMARY KEY,
          code VARCHAR(100) NOT NULL,
          nom VARCHAR(100) NOT NULL,
          regime VARCHAR(100) NOT NULL,
          j_t DECIMAL(10,3) NOT NULL,
          cp DECIMAL(10,3) NOT NULL,
          brut DECIMAL(10,3) NOT NULL,
          cnss DECIMAL(10,3) NOT NULL,
          net_impos DECIMAL(10,3) NOT NULL,
          irpp DECIMAL(10,3) NOT NULL,
          css DECIMAL(10,3) NOT NULL,
          avance DECIMAL(10,3) NOT NULL,
          pret_aid DECIMAL(10,3) NOT NULL,
          prets_soc DECIMAL(10,3) NOT NULL,
          prets_cnss DECIMAL(10,3) NOT NULL,
          net DECIMAL(10,3) NOT NULL,
          regl VARCHAR(100) NOT NULL
        )`,

        `CREATE TABLE IF NOT EXISTS Affectation (
          id INT AUTO_INCREMENT PRIMARY KEY,
          code VARCHAR(100) NOT NULL ,
          nom VARCHAR(100) NOT NULL
        )`
      ];

      // Exécution séquentielle
      (function createNextTable(i) {
        if (i >= tables.length) {
          console.log('✅ Toutes les tables ont été créées');
          return connection.end();
        }
        connection.query(tables[i], (err) => {
          if (err) throw err;
          console.log(`✅ Table ${i+1}/${tables.length} créée ou déjà existante`);
          createNextTable(i+1);
        });
      })(0);
    });
  });
});
