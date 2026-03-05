require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const { connectDB } = require('./config/db');
const { connectRedis } = require('./config/redis');
const { CryptaraService } = require('./services/Cryptara');
const errorHandler = require('./middleware/error.middleware');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const orderRoutes = require('./routes/order.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const marketRoutes = require('./routes/market.routes');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:4200',
    credentials: true,
  },
});

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.on('subscribe', (symbols) => {
    if (Array.isArray(symbols)) {
      symbols.forEach((s) => socket.join(s.toLowerCase()));
      console.log(`📡 ${socket.id} subscribed to: ${symbols}`);
    }
  });

  socket.on('unsubscribe', (symbols) => {
    if (Array.isArray(symbols)) {
      symbols.forEach((s) => socket.leave(s.toLowerCase()));
    }
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Disconnected: ${socket.id}`);
  });
});

module.exports = { io };

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:4200',
  credentials: true,
}));
app.use(express.json());

app.get('/', (req, res) => res.json({ status: 'success', message: '🚀 Cryptara API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/market', marketRoutes);

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: `Route ${req.originalUrl} not found.` });
});

app.use(errorHandler);

const SYMBOLS = ['btcusdt', 'ethusdt', 'solusdt', 'bnbusdt', 'xrpusdt', 'adausdt'];

const start = async () => {
  await connectDB();
  await connectRedis();

  const Cryptara = new CryptaraService(io);
  Cryptara.subscribeToMarkets(SYMBOLS);

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Cryptara server running on http://localhost:${PORT}`);
    console.log(`📡 Streaming: ${SYMBOLS.join(', ')}`);
  });
};

start();