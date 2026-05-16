const { validationResult } = require('express-validator');
const User = require('../models/User');
const { sendTokenResponse } = require('../middleware/auth');

/**
 * @desc    Register user
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, adminSecret } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Determine role
    const role = adminSecret && adminSecret === process.env.ADMIN_SECRET ? 'admin' : 'user';

    const user = await User.create({ name, email, password, role });

    // Emit new user event via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('newUserRegistered', {
        userId: user._id,
        name: user.name,
        timestamp: new Date(),
      });
    }

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout user (clear cookie)
 * @route   POST /api/auth/logout
 * @access  Private
 */
exports.logout = async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.json({ success: true, message: 'Logged out successfully' });
};

/**
 * @desc    Get current user
 * @route   GET /api/auth/me
 * @access  Private
 */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('favorites.workouts', 'title type duration');
    user.checkWaterReset();
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update profile
 * @route   PUT /api/auth/update-profile
 * @access  Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'profile', 'preferences'];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Handle nested profile update
    if (req.body.profile) {
      const user = await User.findById(req.user.id);
      updates.profile = { ...user.profile.toObject(), ...req.body.profile };
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update password
 * @route   PUT /api/auth/update-password
 * @access  Private
 */
exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload avatar
 * @route   POST /api/auth/upload-avatar
 * @access  Private
 */
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        avatar: {
          url: req.file.path,
          publicId: req.file.filename,
        },
      },
      { new: true }
    );

    res.json({ success: true, avatar: user.avatar });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update water intake
 * @route   POST /api/auth/water
 * @access  Private
 */
exports.updateWater = async (req, res, next) => {
  try {
    const { amount } = req.body; // ml to add
    const user = await User.findById(req.user.id);

    user.checkWaterReset();
    user.waterIntake.daily = Math.max(0, user.waterIntake.daily + amount);
    await user.save({ validateBeforeSave: false });

    // Check if goal achieved
    if (user.waterIntake.daily >= user.waterIntake.goal) {
      const io = req.app.get('io');
      if (io) {
        io.to(req.user.id.toString()).emit('goalAchieved', {
          type: 'water',
          message: '💧 Daily water intake goal achieved!',
        });
      }
    }

    res.json({
      success: true,
      waterIntake: user.waterIntake,
    });
  } catch (error) {
    next(error);
  }
};
