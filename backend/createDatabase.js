const mysql = require('mysql2');

// Connexion serveur MySQL (sans DB)
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
});

connection.connect((err) => {
  if (err) throw err;
  console.log('Connecté au serveur MySQL');

  // Création base avec nom !
  connection.query('CREATE DATABASE IF NOT EXISTS MaSuperDB', (err) => {
    if (err) throw err;
    console.log('Base créée ou déjà existante');

    // Sélection base
    connection.changeUser({ database: 'MaSuperDB' }, (err) => {
      if (err) throw err;
      console.log('Base sélectionnée');

      // Création table avec noms sans accents
      const createTable = `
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
      connection.query(createTable, (err) => {
        if (err) throw err;
        console.log('Table créée ou déjà existante');

        // Fermer la connexion (tu peux ajouter insertions ici si besoin)
        connection.end();
      });
    });
  });
});
