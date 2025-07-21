// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const employerController = require('../controllers/employerController');
const multer = require('multer');

const upload = multer({ dest: 'uploads/' });

router.get('/', employerController.getAllEmployers);
router.post('/import-excel', upload.single('file'), employerController.importExcel);
router.delete('/delete-all', employerController.deleteAllEmployers);

  router.post(
  '/import-excel-mois',
   upload.fields([{ name: 'file', maxCount: 1 }]),
  employerController.importSalaireBrutParMois
);
router.get('/salairebrut', employerController.getSalaireBrut);




module.exports = router;
