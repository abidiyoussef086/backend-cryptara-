const Order = require('../models/Order');
const Portfolio = require('../models/Portfolio');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { redisClient } = require('../config/redis');

// @GET /api/orders
const getOrders = async (req, res, next) => {
  try {
    const { status, symbol, limit = 50, page = 1 } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (symbol) filter.symbol = symbol.toUpperCase();

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Order.countDocuments(filter);

    res.status(200).json({ status: 'success', total, page: Number(page), orders });
  } catch (err) {
    next(err);
  }
};

// @POST /api/orders
const placeOrder = async (req, res, next) => {
  try {
    const { symbol, type, side, quantity, price } = req.body;

    if (!symbol || !type || !side || !quantity) {
      return res.status(400).json({ message: 'symbol, type, side and quantity are required.' });
    }
    if (type === 'limit' && !price) {
      return res.status(400).json({ message: 'Price is required for limit orders.' });
    }

    // Get current price from Redis cache
    const cached = await redisClient.get(`ticker:${symbol.toLowerCase()}`);
    if (!cached) {
      return res.status(400).json({ message: 'Could not fetch current price. Try again.' });
    }
    const ticker = JSON.parse(cached);
    const execPrice = type === 'market' ? parseFloat(ticker.price) : parseFloat(price);
    const total = execPrice * parseFloat(quantity);

    const user = await User.findById(req.user._id);

    // --- BUY: check balance ---
    if (side === 'buy') {
      if (user.balance < total) {
        return res.status(400).json({ message: `Insufficient balance. Need $${total.toFixed(2)}, have $${user.balance.toFixed(2)}.` });
      }
      user.balance -= total;
      await user.save();
    }

    // --- SELL: check holdings ---
    if (side === 'sell') {
      const portfolio = await Portfolio.getOrCreate(user._id);
      const holding = portfolio.holdings.find((h) => h.symbol === symbol.toUpperCase());
      if (!holding || holding.quantity < parseFloat(quantity)) {
        return res.status(400).json({ message: 'Insufficient holdings to sell.' });
      }
    }

    // Create order (market orders fill immediately)
    const order = await Order.create({
      user: req.user._id,
      symbol: symbol.toUpperCase(),
      type,
      side,
      quantity: parseFloat(quantity),
      price: type === 'limit' ? parseFloat(price) : null,
      status: type === 'market' ? 'filled' : 'open',
      filledQty: type === 'market' ? parseFloat(quantity) : 0,
      avgFillPrice: type === 'market' ? execPrice : null,
      total: type === 'market' ? total : 0,
    });

    // For market orders: update portfolio and record transaction immediately
    if (type === 'market') {
      await _processFilledOrder(order, user);
    }

    res.status(201).json({ status: 'success', order });
  } catch (err) {
    next(err);
  }
};

// @DELETE /api/orders/:id
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.status !== 'open') {
      return res.status(400).json({ message: `Cannot cancel an order with status: ${order.status}.` });
    }

    order.status = 'cancelled';
    await order.save();

    // Refund balance for buy limit orders
    if (order.side === 'buy' && order.type === 'limit') {
      const refund = order.price * order.quantity;
      await User.findByIdAndUpdate(req.user._id, { $inc: { balance: refund } });
    }

    res.status(200).json({ status: 'success', message: 'Order cancelled.', order });
  } catch (err) {
    next(err);
  }
};

// Internal helper: update portfolio + log transaction after fill
async function _processFilledOrder(order, user) {
  const portfolio = await Portfolio.getOrCreate(user._id);
  const holdingIdx = portfolio.holdings.findIndex((h) => h.symbol === order.symbol);

  if (order.side === 'buy') {
    if (holdingIdx >= 0) {
      const h = portfolio.holdings[holdingIdx];
      const newQty = h.quantity + order.filledQty;
      const newInvested = h.totalInvested + order.total;
      portfolio.holdings[holdingIdx].quantity = newQty;
      portfolio.holdings[holdingIdx].totalInvested = newInvested;
      portfolio.holdings[holdingIdx].avgBuyPrice = newInvested / newQty;
    } else {
      portfolio.holdings.push({
        symbol: order.symbol,
        quantity: order.filledQty,
        avgBuyPrice: order.avgFillPrice,
        totalInvested: order.total,
      });
    }
  } else if (order.side === 'sell') {
    if (holdingIdx >= 0) {
      portfolio.holdings[holdingIdx].quantity -= order.filledQty;
      portfolio.holdings[holdingIdx].totalInvested -= order.filledQty * portfolio.holdings[holdingIdx].avgBuyPrice;
      if (portfolio.holdings[holdingIdx].quantity <= 0) {
        portfolio.holdings.splice(holdingIdx, 1);
      }
      // Credit balance
      await User.findByIdAndUpdate(user._id, { $inc: { balance: order.total } });
    }
  }

  await portfolio.save();

  await Transaction.create({
    user: user._id,
    order: order._id,
    type: order.side,
    symbol: order.symbol,
    quantity: order.filledQty,
    price: order.avgFillPrice,
    total: order.total,
    balanceBefore: order.side === 'buy' ? user.balance + order.total : user.balance,
    balanceAfter: order.side === 'buy' ? user.balance : user.balance + order.total,
  });
}

module.exports = { getOrders, placeOrder, cancelOrder };
