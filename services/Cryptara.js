const WebSocket = require('ws');
const { redisClient } = require('../config/redis');

class CryptaraService {
  constructor(io) {
    this.io = io;
    this.ws = null;
    this.symbols = [];
    this.reconnectDelay = 5000;
  }

  subscribeToMarkets(symbols) {
    this.symbols = symbols;

    const streams = symbols
      .flatMap((s) => [`${s}@ticker`, `${s}@depth20@100ms`, `${s}@trade`])
      .join('/');

    const url = `wss://stream.binance.com/stream?streams=${streams}`;
    this._connect(url);
  }

  _connect(url) {
    this.ws = new WebSocket(url, { rejectUnauthorized: false });

    this.ws.on('open', () => {
      console.log(' Cryptara WebSocket connected');
    });

    this.ws.on('message', async (data) => {
      try {
        const parsed = JSON.parse(data.toString());
        const streamName = parsed.stream;
        const [symbol, ...typeParts] = streamName.split('@');
        const type = typeParts.join('@');

        if (type === 'ticker') {
          await this._handleTicker(symbol, parsed.data);
        } else if (type === 'depth20@100ms') {
          this._handleOrderBook(symbol, parsed.data);
        } else if (type === 'trade') {
          this._handleTrade(symbol, parsed.data);
        }
      } catch (err) {
        console.error(' Cryptara message parse error:', err.message);
      }
    });

    this.ws.on('error', (err) => {
      console.error(' Cryptara WebSocket error:', err.message);
    });

    this.ws.on('close', () => {
      console.warn(` Cryptara WebSocket closed. Reconnecting in ${this.reconnectDelay / 1000}s...`);
      setTimeout(() => this._connect(url), this.reconnectDelay);
    });
  }

  async _handleTicker(symbol, data) {
    const ticker = {
      symbol: symbol.toUpperCase(),
      price: data.c,
      priceChange: data.p,
      priceChangePercent: data.P,
      high: data.h,
      low: data.l,
      volume: data.v,
      quoteVolume: data.q,
      openPrice: data.o,
    };

    await redisClient.setEx(`ticker:${symbol}`, 10, JSON.stringify(ticker));
    this.io.to(symbol).emit('ticker', ticker);
  }

  _handleOrderBook(symbol, data) {
    const orderBook = {
      symbol: symbol.toUpperCase(),
      bids: data.bids.slice(0, 15).map(([price, qty]) => ({ price, qty })),
      asks: data.asks.slice(0, 15).map(([price, qty]) => ({ price, qty })),
      timestamp: Date.now(),
    };

    this.io.to(symbol).emit('orderbook', orderBook);
  }

  _handleTrade(symbol, data) {
    const trade = {
      symbol: symbol.toUpperCase(),
      price: data.p,
      qty: data.q,
      side: data.m ? 'sell' : 'buy',
      time: data.T,
      tradeId: data.t,
    };

    this.io.to(symbol).emit('trade', trade);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

module.exports = { CryptaraService };