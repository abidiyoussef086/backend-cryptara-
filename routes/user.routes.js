const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, getTransactions } = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect); 
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.get('/transactions', getTransactions);

module.exports = router;
