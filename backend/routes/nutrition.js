const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const {
  getNutrition,
  getNutritionHistory,
  addMealItem,
  updateMealItem,
  deleteMealItem,
  clearMealType,
  getAnalytics,
  updateWater,
  importMeals,
} = require('../controllers/nutritionController');

router.use(protect);

router.get('/',                                  getNutrition);
router.get('/history',                           getNutritionHistory);
router.get('/analytics',                         getAnalytics);

router.post('/meal',                             addMealItem);
router.put('/meal/:logId/:mealType/:itemId',     updateMealItem);
router.delete('/meal/:logId/:mealType/:itemId',  deleteMealItem);
router.delete('/meal-type/:mealType',            clearMealType);

router.patch('/water',                           updateWater);
router.post('/import',                           importMeals);

module.exports = router;
