// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const employerController = require('../controllers/employerController');

router.post('/add', employerController.addEmployer);
router.get('/all', employerController.getAllEmployers);
router.delete('/:id', employerController.deleteEmployer);
router.get('/:id', employerController.getEmployerById);
router.put('/:id', employerController.updateEmployer);

module.exports = router;
