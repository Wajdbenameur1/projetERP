// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const employerController = require('../controllers/employerController');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const upload = multer({ dest: 'uploads/' });
const importLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requêtes max par fenêtre
  message: "Trop de tentatives d'import, veuillez réessayer plus tard"
});

router.get('/', employerController.getAll);
router.post('/import-excel', upload.single('file'), employerController.importExcel);
router.delete('/delete-allEmployees', employerController.deleteAllEmployees);
router.post('/add-soc', employerController.addSociete);
router.get('/get-soc', employerController.getAllSocietes);
router.delete('/delete-soc/:id',employerController.deleteSociete);
router.get('/get-soc/:id', employerController.getSocieteById);
router.put('/update-soc/:id', employerController.updateSociete);
router.post('/import/:society', importLimiter,employerController.importJournal);
router.delete('/delete-all/:society', importLimiter, employerController.deleteAll);
router.get('/recap', employerController.getRecapOrient);
router.get('/cofem', employerController.getRecapCofem);
router.get('/victory', employerController.getRecapVictory);
router.get('/aviculture', employerController.getRecapAviculture);
module.exports = router;
