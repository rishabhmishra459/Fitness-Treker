/**
 * FitPulse — Nutrition Controller (Enhanced)
 * Auto-calculates macros via nutritionCalc when values are missing.
 */

'use strict';

const Nutrition = require('../models/Nutrition');
const { calculateNutrition } = require('../utils/nutritionCalc');

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Fill in missing nutrition fields via auto-calculator */
function enrichItem(item) {
  // If calories already provided and > 0, use as-is (user set manually)
  if (item.calories && item.calories > 0) return item;

  // Auto-calculate from food name + amount
  const calc = calculateNutrition(
    item.name    || '',
    item.amount  || 100,
    item.unit    || 'g'
  );

  return {
    ...item,
    calories: item.calories  || calc.calories,
    protein:  item.protein   ?? calc.protein,
    carbs:    item.carbs     ?? calc.carbs,
    fats:     item.fats      ?? calc.fats,
    fiber:    item.fiber     ?? calc.fiber,
    sugar:    item.sugar     ?? calc.sugar,
    sodium:   item.sodium    ?? calc.sodium,
  };
}

function getDateRange(dateStr) {
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  targetDate.setHours(0, 0, 0, 0);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);
  return { targetDate, nextDay };
}

// ── Controllers ───────────────────────────────────────────────────────────────

/**
 * @desc    Get nutrition log for a specific date (defaults to today)
 * @route   GET /api/nutrition?date=YYYY-MM-DD
 * @access  Private
 */
exports.getNutrition = async (req, res, next) => {
  try {
    const { targetDate, nextDay } = getDateRange(req.query.date);

    let log = await Nutrition.findOne({
      user: req.user.id,
      date: { $gte: targetDate, $lt: nextDay },
    });

    if (!log) {
      // Return empty structure — don't create until first meal
      return res.json({
        success: true,
        nutrition: {
          meals:      { breakfast: [], lunch: [], dinner: [], snacks: [] },
          totals:     { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 },
          waterIntake: 0,
          date:       targetDate,
        },
      });
    }

    res.json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get nutrition logs for the past N days
 * @route   GET /api/nutrition/history?days=7
 * @access  Private
 */
exports.getNutritionHistory = async (req, res, next) => {
  try {
    const days      = parseInt(req.query.days) || 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const logs = await Nutrition.find({
      user: req.user.id,
      date: { $gte: startDate },
    }).sort({ date: -1 });

    res.json({ success: true, count: logs.length, logs });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a meal item to today's (or specified date's) log
 *          Auto-calculates macros from food name if calories === 0 / missing
 * @route   POST /api/nutrition/meal
 * @access  Private
 */
exports.addMealItem = async (req, res, next) => {
  try {
    const { mealType, item: rawItem, date } = req.body;

    if (!['breakfast', 'lunch', 'dinner', 'snacks'].includes(mealType)) {
      return res.status(400).json({ success: false, message: 'Invalid meal type' });
    }
    if (!rawItem?.name) {
      return res.status(400).json({ success: false, message: 'Food name is required' });
    }

    // Auto-calculate macros
    const item = enrichItem(rawItem);

    const { targetDate, nextDay } = getDateRange(date);

    let log = await Nutrition.findOne({
      user: req.user.id,
      date: { $gte: targetDate, $lt: nextDay },
    });

    if (!log) {
      log = await Nutrition.create({
        user:  req.user.id,
        date:  targetDate,
        meals: { breakfast: [], lunch: [], dinner: [], snacks: [] },
      });
    }

    log.meals[mealType].push(item);
    await log.save();

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(req.user.id.toString()).emit('nutritionUpdated', {
        date:   targetDate,
        totals: log.totals,
      });
    }

    res.status(201).json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a meal item (e.g. change amount)
 *          Re-calculates macros if food name / amount changed
 * @route   PUT /api/nutrition/meal/:logId/:mealType/:itemId
 * @access  Private
 */
exports.updateMealItem = async (req, res, next) => {
  try {
    const { logId, mealType, itemId } = req.params;
    const updates = req.body;

    const log = await Nutrition.findOne({ _id: logId, user: req.user.id });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    const idx = log.meals[mealType]?.findIndex((i) => i._id.toString() === itemId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found' });

    // Merge and recalculate
    const merged  = { ...log.meals[mealType][idx].toObject(), ...updates };
    const enriched = enrichItem(merged);
    log.meals[mealType][idx] = enriched;

    await log.save();
    res.json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a meal item from a log
 * @route   DELETE /api/nutrition/meal/:logId/:mealType/:itemId
 * @access  Private
 */
exports.deleteMealItem = async (req, res, next) => {
  try {
    const { logId, mealType, itemId } = req.params;

    const log = await Nutrition.findOne({ _id: logId, user: req.user.id });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    log.meals[mealType] = log.meals[mealType].filter(
      (i) => i._id.toString() !== itemId
    );

    await log.save();
    res.json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear all meals for a specific meal type on a date
 * @route   DELETE /api/nutrition/meal-type/:mealType?date=YYYY-MM-DD
 * @access  Private
 */
exports.clearMealType = async (req, res, next) => {
  try {
    const { mealType }               = req.params;
    const { targetDate, nextDay }    = getDateRange(req.query.date);

    const log = await Nutrition.findOne({
      user: req.user.id,
      date: { $gte: targetDate, $lt: nextDay },
    });

    if (!log) return res.status(404).json({ success: false, message: 'No log for this date' });

    log.meals[mealType] = [];
    await log.save();
    res.json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get nutrition analytics (daily totals for the past N days)
 * @route   GET /api/nutrition/analytics?days=7
 * @access  Private
 */
exports.getAnalytics = async (req, res, next) => {
  try {
    const days      = parseInt(req.query.days) || 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const logs = await Nutrition.find({
      user: req.user.id,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    // Compute daily totals using the virtual
    const dailyData = logs.map((log) => ({
      date:    log.date,
      ...log.totals,
    }));

    // Compute averages
    const avg = dailyData.reduce(
      (acc, day) => {
        acc.calories += day.calories || 0;
        acc.protein  += day.protein  || 0;
        acc.carbs    += day.carbs    || 0;
        acc.fats     += day.fats     || 0;
        acc.fiber    += day.fiber    || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 }
    );

    if (dailyData.length > 0) {
      Object.keys(avg).forEach((k) => {
        avg[k] = Math.round(avg[k] / dailyData.length);
      });
    }

    // Best / worst day
    const best  = dailyData.reduce((a, b) => (b.calories > a.calories ? b : a), dailyData[0] || {});
    const worst = dailyData.reduce((a, b) => (b.calories < a.calories ? b : a), dailyData[0] || {});

    res.json({
      success: true,
      dailyData,
      averages: avg,
      best,
      worst,
      daysTracked: dailyData.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update water intake for today
 * @route   PATCH /api/nutrition/water?date=YYYY-MM-DD
 * @access  Private
 */
exports.updateWater = async (req, res, next) => {
  try {
    const { amount }                 = req.body; // ml to add/subtract
    const { targetDate, nextDay }    = getDateRange(req.query.date);

    let log = await Nutrition.findOne({
      user: req.user.id,
      date: { $gte: targetDate, $lt: nextDay },
    });

    if (!log) {
      log = await Nutrition.create({
        user:  req.user.id,
        date:  targetDate,
        meals: { breakfast: [], lunch: [], dinner: [], snacks: [] },
      });
    }

    log.waterIntake = Math.max(0, (log.waterIntake || 0) + parseInt(amount));
    await log.save();

    res.json({ success: true, waterIntake: log.waterIntake });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk import a day's meals (e.g. from a meal plan template)
 * @route   POST /api/nutrition/import
 * @access  Private
 */
exports.importMeals = async (req, res, next) => {
  try {
    const { meals, date } = req.body;
    if (!meals) return res.status(400).json({ success: false, message: 'meals object required' });

    const { targetDate, nextDay } = getDateRange(date);

    // Auto-enrich all items
    const enrichedMeals = {};
    for (const [mealType, items] of Object.entries(meals)) {
      enrichedMeals[mealType] = (items || []).map(enrichItem);
    }

    // Upsert log
    let log = await Nutrition.findOne({
      user: req.user.id,
      date: { $gte: targetDate, $lt: nextDay },
    });

    if (log) {
      // Merge with existing
      for (const [mealType, items] of Object.entries(enrichedMeals)) {
        log.meals[mealType].push(...items);
      }
    } else {
      log = await Nutrition.create({
        user:  req.user.id,
        date:  targetDate,
        meals: {
          breakfast: enrichedMeals.breakfast || [],
          lunch:     enrichedMeals.lunch     || [],
          dinner:    enrichedMeals.dinner    || [],
          snacks:    enrichedMeals.snacks    || [],
        },
      });
    }

    await log.save();
    res.status(201).json({ success: true, nutrition: log });
  } catch (error) {
    next(error);
  }
};
