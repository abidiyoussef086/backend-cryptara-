const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    symbol: {
      type: String,
      required: true,
      uppercase: true, // e.g. BTCUSDT
    },
    type: {
      type: String,
      enum: ['market', 'limit'],
      required: true,
    },
    side: {
      type: String,
      enum: ['buy', 'sell'],
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'filled', 'cancelled', 'partial'],
      default: 'open',
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    filledQty: {
      type: Number,
      default: 0,
    },
    price: {
      type: Number,
      default: null, // null for market orders
    },
    avgFillPrice: {
      type: Number,
      default: null,
    },
    total: {
      type: Number,
      default: 0, // quantity * avgFillPrice
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, status: 1 });
orderSchema.index({ symbol: 1, status: 1 });

module.exports = mongoose.model('Order', orderSchema);
