// app.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const employerRoutes = require('./routes/employerRoutes');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Définir les routes
app.use('/api/employers', employerRoutes);

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Serveur lancé sur http://localhost:${PORT}`);
});
