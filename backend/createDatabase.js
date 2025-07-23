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

  // Création de la base de données
  connection.query('CREATE DATABASE IF NOT EXISTS MaSuperDB', (err) => {
    if (err) throw err;
    console.log('✅ Base MaSuperDB créée ou déjà existante');

    // Sélection de la base
    connection.changeUser({ database: 'MaSuperDB' }, (err) => {
      if (err) throw err;
      console.log('✅ Base MaSuperDB sélectionnée');

      // Table Employes
      const createEmployesTable = `
        CREATE TABLE IF NOT EXISTS Employes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nom VARCHAR(100),
          numcnss VARCHAR(100),
          matricule VARCHAR(100),
          societe VARCHAR(100),
          cin VARCHAR(100),
          regime VARCHAR(100),
          brute1 DECIMAL(10,2),
          brute2 DECIMAL(10,2),
          brute3 DECIMAL(10,2)
        )
      `;
      connection.query(createEmployesTable, (err) => {
        if (err) throw err;
        console.log('✅ Table Employes créée ou déjà existante');

        connection.end();
      });
    });
  });
});
