// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const salaireController = require('../controllers/salaireController');

router.post('/add', salaireController.addSalaire);

module.exports = router;
