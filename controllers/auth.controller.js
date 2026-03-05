const User = require('../models/User');
const Portfolio = require('../models/Portfolio');
const { signToken } = require('../config/jwt');
const { redisClient } = require('../config/redis');

// @POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email and password.' });
    }

    const user = await User.create({ username, email, password });

    // Create empty portfolio for new user
    await Portfolio.create({ user: user._id, holdings: [] });

    const token = signToken(user._id);

    // Cache session in Redis
    await redisClient.setEx(`session:${user._id}`, 60 * 60 * 24 * 7, token); // 7 days

    res.status(201).json({
      status: 'success',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        balance: user.balance,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password.' });
    }

    // select: false on password field, need to explicitly select it
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);

    // Cache session in Redis
    await redisClient.setEx(`session:${user._id}`, 60 * 60 * 24 * 7, token);

    res.status(200).json({
      status: 'success',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        balance: user.balance,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    // Blacklist the token in Redis until it naturally expires
    const token = req.token;
    const decoded = require('jsonwebtoken').decode(token);
    const ttl = decoded.exp - Math.floor(Date.now() / 1000);

    if (ttl > 0) {
      await redisClient.setEx(`blacklist:${token}`, ttl, '1');
    }

    // Remove session
    await redisClient.del(`session:${req.user._id}`);

    res.status(200).json({ status: 'success', message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

// @GET /api/auth/me
const getMe = async (req, res) => {
  res.status(200).json({
    status: 'success',
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      balance: req.user.balance,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

module.exports = { register, login, logout, getMe };
