const express = require('express');
const router = express.Router();
const { getTickers, getTicker } = require('../controllers/market.controller');
router.get('/tickers', getTickers);
router.get('/ticker/:symbol', getTicker);

module.exports = router;
