const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const isAdminMiddleware = require('../middleware/isAdminMiddleware');

router.get('/', authMiddleware, isAdminMiddleware, userController.getAllUsers);
router.post('/', authMiddleware, isAdminMiddleware, userController.createUser);
router.put('/:id', authMiddleware, isAdminMiddleware, userController.updateUser);
router.delete('/:id', authMiddleware, isAdminMiddleware, userController.deleteUser);
router.put('/:id/block', authMiddleware, isAdminMiddleware, userController.blockUser);
router.put('/:id/unblock', authMiddleware, isAdminMiddleware, userController.unblockUser);

module.exports = router;