const Workout = require('../models/Workout');
const User = require('../models/User');

/**
 * @desc    Get all workouts for user
 * @route   GET /api/workouts
 * @access  Private
 */
exports.getWorkouts = async (req, res, next) => {
  try {
    const { type, startDate, endDate, page = 1, limit = 10, sort = '-date' } = req.query;

    const query = { user: req.user.id };

    if (type) query.type = type;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Workout.countDocuments(query);

    const workouts = await Workout.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: workouts.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      workouts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single workout
 * @route   GET /api/workouts/:id
 * @access  Private
 */
exports.getWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({ _id: req.params.id, user: req.user.id });
    if (!workout) {
      return res.status(404).json({ success: false, message: 'Workout not found' });
    }
    res.json({ success: true, workout });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create workout
 * @route   POST /api/workouts
 * @access  Private
 */
exports.createWorkout = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    const workout = await Workout.create(req.body);

    // Update user stats
    await User.findByIdAndUpdate(req.user.id, {
      $inc: {
        'stats.totalWorkouts': 1,
        'stats.totalCaloriesBurned': workout.caloriesBurned,
        'stats.totalDuration': workout.duration,
      },
      $set: { 'stats.lastWorkoutDate': workout.date },
    });

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.to(req.user.id.toString()).emit('workoutAdded', {
        workout,
        message: `💪 Workout "${workout.title}" logged!`,
      });
    }

    res.status(201).json({ success: true, workout });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update workout
 * @route   PUT /api/workouts/:id
 * @access  Private
 */
exports.updateWorkout = async (req, res, next) => {
  try {
    let workout = await Workout.findOne({ _id: req.params.id, user: req.user.id });
    if (!workout) {
      return res.status(404).json({ success: false, message: 'Workout not found' });
    }

    // Update user stats (reverse old, add new)
    const calDiff = (req.body.caloriesBurned || workout.caloriesBurned) - workout.caloriesBurned;
    const durDiff = (req.body.duration || workout.duration) - workout.duration;

    if (calDiff !== 0 || durDiff !== 0) {
      await User.findByIdAndUpdate(req.user.id, {
        $inc: {
          'stats.totalCaloriesBurned': calDiff,
          'stats.totalDuration': durDiff,
        },
      });
    }

    workout = await Workout.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, workout });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete workout
 * @route   DELETE /api/workouts/:id
 * @access  Private
 */
exports.deleteWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({ _id: req.params.id, user: req.user.id });
    if (!workout) {
      return res.status(404).json({ success: false, message: 'Workout not found' });
    }

    await workout.deleteOne();

    // Reverse stats
    await User.findByIdAndUpdate(req.user.id, {
      $inc: {
        'stats.totalWorkouts': -1,
        'stats.totalCaloriesBurned': -workout.caloriesBurned,
        'stats.totalDuration': -workout.duration,
      },
    });

    res.json({ success: true, message: 'Workout deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle favorite
 * @route   PATCH /api/workouts/:id/favorite
 * @access  Private
 */
exports.toggleFavorite = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({ _id: req.params.id, user: req.user.id });
    if (!workout) {
      return res.status(404).json({ success: false, message: 'Workout not found' });
    }

    workout.isFavorite = !workout.isFavorite;
    await workout.save();

    // Update user favorites array
    const user = await User.findById(req.user.id);
    if (workout.isFavorite) {
      user.favorites.workouts.addToSet(workout._id);
    } else {
      user.favorites.workouts.pull(workout._id);
    }
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, isFavorite: workout.isFavorite });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get workout stats/analytics
 * @route   GET /api/workouts/stats
 * @access  Private
 */
exports.getStats = async (req, res, next) => {
  try {
    const { period = 'week' } = req.query;
    const now = new Date();
    let startDate;

    if (period === 'week') startDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
    else if (period === 'month') startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    else if (period === 'year') startDate = new Date(now.getFullYear(), 0, 1);
    else startDate = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const stats = await Workout.aggregate([
      { $match: { user: req.user._id, date: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalCalories: { $sum: '$caloriesBurned' },
          totalDuration: { $sum: '$duration' },
          count: { $sum: 1 },
          types: { $addToSet: '$type' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const typeBreakdown = await Workout.aggregate([
      { $match: { user: req.user._id, date: { $gte: startDate } } },
      { $group: { _id: '$type', count: { $sum: 1 }, calories: { $sum: '$caloriesBurned' } } },
      { $sort: { count: -1 } },
    ]);

    res.json({ success: true, stats, typeBreakdown, period });
  } catch (error) {
    next(error);
  }
};
