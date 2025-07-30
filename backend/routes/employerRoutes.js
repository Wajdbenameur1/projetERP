// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const employerController = require('../controllers/employerController');
const multer = require('multer');

const upload = multer({ dest: 'uploads/' });

router.get('/', employerController.getAll);
router.post('/import-excel', upload.single('file'), employerController.importExcel);
router.delete('/delete-all', employerController.deleteAll);
router.post('/add-soc', employerController.addSociete);
router.get('/get-soc', employerController.getAllSocietes);

  




module.exports = router;
