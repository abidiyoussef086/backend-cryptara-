const { cloudinary } = require('../config/cloudinary');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// @GET /api/user/profile
const getProfile = async (req, res) => {
  res.status(200).json({
    status: 'success',
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      balance: req.user.balance,
      avatar: req.user.avatar,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

// @PATCH /api/user/profile
const updateProfile = async (req, res, next) => {
  try {
    const allowed = ['username', 'avatar'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      status: 'success',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        balance: user.balance,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @GET /api/user/transactions
const getTransactions = async (req, res, next) => {
  try {
    const { limit = 20, page = 1, type } = req.query;
    const filter = { user: req.user._id };
    if (type) filter.type = type;

    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .populate('order', 'symbol type side status');

    const total = await Transaction.countDocuments(filter);

    res.status(200).json({ status: 'success', total, page: Number(page), transactions });
  } catch (err) {
    next(err);
  }
};

// @PATCH /api/user/avatar
const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    if (req.user.avatar) {
      const publicId = req.user.avatar.split('/').pop().split('.')[0];
      await cloudinary.uploader.destroy(`cryptara/avatars/${publicId}`);
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path },
      { new: true }
    );

    res.status(200).json({
      status: 'success',
      avatarUrl: user.avatar,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, getTransactions, uploadAvatar };