const express = require('express');
const router = express.Router();
const { getOrders, placeOrder, cancelOrder } = require('../controllers/order.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/', getOrders);
router.post('/', placeOrder);
router.delete('/:id', cancelOrder);

module.exports = router;
