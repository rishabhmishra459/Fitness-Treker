const User = require('../models/User');
const Workout = require('../models/Workout');
const Nutrition = require('../models/Nutrition');
const Goal = require('../models/Goal');

exports.getStats = async (req, res, next) => {
  try {
    const [totalUsers, activeUsers, totalWorkouts, totalGoals] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Workout.countDocuments(),
      Goal.countDocuments(),
    ]);

    const recentUsers = await User.find().sort('-createdAt').limit(5).select('name email role createdAt isActive');

    const workoutsByType = await Workout.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const userGrowth = await User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]);

    res.json({
      success: true,
      stats: { totalUsers, activeUsers, totalWorkouts, totalGoals },
      recentUsers,
      workoutsByType,
      userGrowth,
    });
  } catch (error) { next(error); }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-password');

    res.json({ success: true, users, total, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot deactivate admin' });

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, isActive: user.isActive, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
  } catch (error) { next(error); }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot delete admin' });

    // Delete all user data
    await Promise.all([
      Workout.deleteMany({ user: req.params.id }),
      Nutrition.deleteMany({ user: req.params.id }),
      Goal.deleteMany({ user: req.params.id }),
      user.deleteOne(),
    ]);

    res.json({ success: true, message: 'User and all data deleted' });
  } catch (error) { next(error); }
};

exports.deleteWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findByIdAndDelete(req.params.id);
    if (!workout) return res.status(404).json({ success: false, message: 'Workout not found' });
    res.json({ success: true, message: 'Workout deleted by admin' });
  } catch (error) { next(error); }
};
