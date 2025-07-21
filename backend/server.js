const express = require('express');
const cors = require('cors');
const employerRoutes = require('./routes/employerRoutes');

const app = express();
const PORT = 5000;
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(cors());
app.use(express.json()); // Obligatoire pour `req.body`

app.use('/api/employers', employerRoutes);

app.listen(PORT, () => {
  console.log(`✅ Serveur lancé sur http://localhost:${PORT}`);
});
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception :', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});
