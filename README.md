# Cryptara Backend

Backend API and realtime market stream for the Cryptara trading platform. It serves REST endpoints, streams market data over Socket.IO, and keeps live tickers in Redis.

## What’s Included
- Express API with auth, users, orders, portfolio, and market endpoints
- MongoDB for persistence (users, orders, portfolios, transactions)
- Redis cache for fast ticker reads
- Socket.IO for realtime updates
- Binance market data stream (tickers, orderbook, trades)
- Cloudinary uploads for avatars

## Tech Stack
- Node.js + Express
- MongoDB + Mongoose
- Redis
- Socket.IO
- Cloudinary + Multer

## Quick Start
1. Install dependencies
```bash
npm install
```
2. Create a `.env` file (see below)
3. Start the server
```bash
npm run dev
```

## Environment Variables
Create a `.env` file in the project root:
```bash
PORT=3000
CLIENT_URL=http://localhost:4200

MONGODB_URI=mongodb://localhost:27017/cryptara

JWT_SECRET=replace_this_with_a_long_random_string
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Services Required
- MongoDB running locally or reachable via `MONGODB_URI`
- Redis running on `redis://localhost:6379` (change in `config/redis.js` if needed)

## Scripts
- `npm run dev` starts the server with nodemon
- `npm start` runs the server directly

## API Routes
Base URL: `http://localhost:3000`

Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout` (protected)
- `GET /api/auth/me` (protected)

User (protected)
- `GET /api/user/profile`
- `PATCH /api/user/profile`
- `GET /api/user/transactions`

Orders (protected)
- `GET /api/orders`
- `POST /api/orders`
- `DELETE /api/orders/:id`

Portfolio (protected)
- `GET /api/portfolio`

Market
- `GET /api/market/tickers`
- `GET /api/market/ticker/:symbol`

## Realtime (Socket.IO)
The server emits live market data to rooms named by symbol.

Client flow:
- Connect to the Socket.IO server
- Emit `subscribe` with an array of symbols (e.g. `["btcusdt", "ethusdt"]`)
- Listen for events: `ticker`, `orderbook`, `trade`

Supported symbols (default):
`btcusdt`, `ethusdt`, `solusdt`, `bnbusdt`, `xrpusdt`, `adausdt`

## Notes
- Market data is sourced from Binance’s websocket stream.
- Ticker snapshots are cached in Redis with a short TTL.
- The root endpoint (`/`) returns a basic health check.

