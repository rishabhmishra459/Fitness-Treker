const Workout = require('../models/Workout');
const Nutrition = require('../models/Nutrition');
const Goal = require('../models/Goal');
const User = require('../models/User');

/**
 * @desc    Get complete dashboard data
 * @route   GET /api/dashboard
 * @access  Private
 */
exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    // Parallel queries for speed
    const [
      user,
      todayWorkouts,
      weekWorkouts,
      monthWorkouts,
      todayNutrition,
      activeGoals,
      recentWorkouts,
      weeklyChartData,
    ] = await Promise.all([
      User.findById(userId),
      Workout.find({ user: userId, date: { $gte: todayStart, $lt: todayEnd } }),
      Workout.find({ user: userId, date: { $gte: weekStart } }),
      Workout.find({ user: userId, date: { $gte: monthStart } }),
      Nutrition.findOne({ user: userId, date: { $gte: todayStart, $lt: todayEnd } }),
      Goal.find({ user: userId, status: 'active' }).limit(3),
      Workout.find({ user: userId }).sort('-date').limit(5),
      // Weekly chart: last 7 days workout data
      Workout.aggregate([
        { $match: { user: userId, date: { $gte: weekStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            calories: { $sum: '$caloriesBurned' },
            duration: { $sum: '$duration' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Compute totals
    const weekCaloriesBurned = weekWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
    const monthCaloriesBurned = monthWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
    const todayCaloriesBurned = todayWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
    const todayCaloriesConsumed = todayNutrition ? todayNutrition.totals.calories : 0;

    // Type breakdown for pie chart
    const typeBreakdown = weekWorkouts.reduce((acc, w) => {
      acc[w.type] = (acc[w.type] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      dashboard: {
        overview: {
          totalWorkouts: user.stats.totalWorkouts,
          totalCaloriesBurned: user.stats.totalCaloriesBurned,
          totalDuration: user.stats.totalDuration,
          streak: user.stats.streak,
          bmi: user.bmi,
          bmiCategory: user.bmiCategory,
        },
        today: {
          calorieBurned: todayCaloriesBurned,
          calorieConsumed: todayCaloriesConsumed,
          netCalories: todayCaloriesConsumed - todayCaloriesBurned,
          workoutsCount: todayWorkouts.length,
          waterIntake: user.waterIntake,
          nutrition: todayNutrition ? todayNutrition.totals : null,
        },
        week: {
          calorieBurned: weekCaloriesBurned,
          workoutsCount: weekWorkouts.length,
          avgDuration: weekWorkouts.length
            ? Math.round(weekWorkouts.reduce((s, w) => s + w.duration, 0) / weekWorkouts.length)
            : 0,
        },
        month: {
          calorieBurned: monthCaloriesBurned,
          workoutsCount: monthWorkouts.length,
        },
        goals: activeGoals,
        recentWorkouts,
        charts: {
          weekly: weeklyChartData,
          typeBreakdown: Object.entries(typeBreakdown).map(([type, count]) => ({ type, count })),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
