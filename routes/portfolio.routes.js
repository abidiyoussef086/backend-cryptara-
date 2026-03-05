const express = require('express');
const router = express.Router();
const { getPortfolio } = require('../controllers/portfolio.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/', getPortfolio);

module.exports = router;
