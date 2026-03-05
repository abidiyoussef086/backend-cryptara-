const Portfolio = require('../models/Portfolio');
const { redisClient } = require('../config/redis');

// @GET /api/portfolio
const getPortfolio = async (req, res, next) => {
  try {
    const portfolio = await Portfolio.getOrCreate(req.user._id);

    // Enrich holdings with current prices from Redis
    const enriched = await Promise.all(
      portfolio.holdings.map(async (h) => {
        const cached = await redisClient.get(`ticker:${h.symbol.toLowerCase().replace('usdt', '') + 'usdt'}`);
        let currentPrice = null;
        let currentValue = null;
        let pnl = null;
        let pnlPercent = null;

        if (cached) {
          const ticker = JSON.parse(cached);
          currentPrice = parseFloat(ticker.price);
          currentValue = currentPrice * h.quantity;
          pnl = currentValue - h.totalInvested;
          pnlPercent = h.totalInvested > 0 ? (pnl / h.totalInvested) * 100 : 0;
        }

        return {
          symbol: h.symbol,
          quantity: h.quantity,
          avgBuyPrice: h.avgBuyPrice,
          totalInvested: h.totalInvested,
          currentPrice,
          currentValue,
          pnl,
          pnlPercent: pnlPercent ? parseFloat(pnlPercent.toFixed(2)) : null,
        };
      })
    );

    const totalInvested = enriched.reduce((sum, h) => sum + h.totalInvested, 0);
    const totalValue = enriched.reduce((sum, h) => sum + (h.currentValue || 0), 0);
    const totalPnl = totalValue - totalInvested;

    res.status(200).json({
      status: 'success',
      portfolio: {
        cashBalance: req.user.balance,
        totalInvested,
        totalValue,
        totalPnl: parseFloat(totalPnl.toFixed(2)),
        holdings: enriched,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPortfolio };
