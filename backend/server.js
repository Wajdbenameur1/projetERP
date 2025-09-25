require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const employerRoutes = require('./routes/employerRoutes');
const authMiddleware = require('./middleware/authMiddleware');
const userRoutes = require('./routes/userRoutes');
const app = express();

app.use(cors({ origin: 'http://localhost:8080',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/employers', authMiddleware, employerRoutes);
app.use('/api/users', userRoutes);
app.listen(5000,() => console.log('Server running on port 5000'));