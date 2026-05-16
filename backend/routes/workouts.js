// routes/workouts.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getWorkouts, getWorkout, createWorkout, updateWorkout,
  deleteWorkout, toggleFavorite, getStats,
} = require('../controllers/workoutController');

router.use(protect);
router.get('/stats', getStats);
router.route('/').get(getWorkouts).post(createWorkout);
router.route('/:id').get(getWorkout).put(updateWorkout).delete(deleteWorkout);
router.patch('/:id/favorite', toggleFavorite);

module.exports = router;
