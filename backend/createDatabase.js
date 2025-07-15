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
          prenom VARCHAR(100),
          numcnss VARCHAR(100),
          matricule VARCHAR(100),
          societe VARCHAR(100),
          cin VARCHAR(100),
          num_securite_sociale VARCHAR(100),
          regime VARCHAR(100)
        )
      `;
      connection.query(createEmployesTable, (err) => {
        if (err) throw err;
        console.log('✅ Table Employes créée ou déjà existante');

        // Table SalaireBrut
        const createSalaireBrutTable = `
          CREATE TABLE IF NOT EXISTS SalaireBrut (
            id INT AUTO_INCREMENT PRIMARY KEY,
            juin DECIMAL(10,2),
            juillet DECIMAL(10,2),
            aout DECIMAL(10,2),
            septembre DECIMAL(10,2),
            octobre DECIMAL(10,2),
            novembre DECIMAL(10,2),
            decembre DECIMAL(10,2),
            janvier DECIMAL(10,2),
            fevrier DECIMAL(10,2),
            mars DECIMAL(10,2),
            avril DECIMAL(10,2),
            mai DECIMAL(10,2),
            matricule VARCHAR(100),
            FOREIGN KEY (matricule) REFERENCES Employes(matricule) ON DELETE CASCADE
          )
        `;
        connection.query(createSalaireBrutTable, (err) => {
          if (err) throw err;
          console.log('✅ Table SalaireBrut créée ou déjà existante');

          // Fermer connexion
          connection.end();
        });
      });
    });
  });
});
