const mongoose = require('mongoose');

const holdingSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true },
    quantity: { type: Number, required: true, default: 0 },
    avgBuyPrice: { type: Number, required: true, default: 0 },
    totalInvested: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const portfolioSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    holdings: [holdingSchema],
  },
  { timestamps: true }
);

// Helper: get or create portfolio for a user
portfolioSchema.statics.getOrCreate = async function (userId) {
  let portfolio = await this.findOne({ user: userId });
  if (!portfolio) {
    portfolio = await this.create({ user: userId, holdings: [] });
  }
  return portfolio;
};

module.exports = mongoose.model('Portfolio', portfolioSchema);
