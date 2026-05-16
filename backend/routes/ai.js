const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const {
  getWorkoutSuggestions, getDietTips,
  calculateFoodNutrition, calculateMealNutrition,
  searchFood, getNutritionProfile, calculateBMI,
} = require('../controllers/aiController');

router.use(protect);
router.get('/suggestions/workouts',      getWorkoutSuggestions);
router.get('/suggestions/diet',          getDietTips);
router.post('/nutrition/calculate',      calculateFoodNutrition);
router.post('/nutrition/calculate-bulk', calculateMealNutrition);
router.get('/nutrition/search',          searchFood);
router.get('/nutrition/profile',         getNutritionProfile);
router.post('/bmi',                      calculateBMI);

module.exports = router;
