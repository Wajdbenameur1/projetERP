const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const employerRoutes = require('./routes/employerRoutes');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/employers', authMiddleware, employerRoutes);

app.listen(5000, () => console.log('Server running on port 5000'));