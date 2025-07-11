// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const employerController = require('../controllers/employerController');

router.post('/add', employerController.addEmployer);

module.exports = router;
