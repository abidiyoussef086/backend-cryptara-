const { redisClient } = require('../config/redis');

const SUPPORTED_SYMBOLS = ['btcusdt', 'ethusdt', 'solusdt', 'bnbusdt', 'xrpusdt', 'adausdt'];

// @GET /api/market/tickers
const getTickers = async (req, res, next) => {
  try {
    const tickers = await Promise.all(
      SUPPORTED_SYMBOLS.map(async (symbol) => {
        const cached = await redisClient.get(`ticker:${symbol}`);
        return cached ? JSON.parse(cached) : { symbol: symbol.toUpperCase(), price: null };
      })
    );
    res.status(200).json({ status: 'success', tickers });
  } catch (err) {
    next(err);
  }
};

// @GET /api/market/ticker/:symbol
const getTicker = async (req, res, next) => {
  try {
    const symbol = req.params.symbol.toLowerCase();
    const cached = await redisClient.get(`ticker:${symbol}`);
    if (!cached) {
      return res.status(404).json({ message: `No ticker data found for ${symbol.toUpperCase()}` });
    }
    res.status(200).json({ status: 'success', ticker: JSON.parse(cached) });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTickers, getTicker };
