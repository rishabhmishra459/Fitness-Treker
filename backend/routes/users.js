/**
 * FitPulse — Users Route
 * Handles progress photo uploads and user stat queries.
 */

const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { uploadProgress } = require('../config/cloudinary');
const User    = require('../models/User');

// ── Progress Photo Upload ─────────────────────────────────────────────────────

/**
 * @desc    Upload a progress photo
 * @route   POST /api/users/progress-photo
 * @access  Private
 */
router.post(
  '/progress-photo',
  protect,
  uploadProgress.single('photo'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Please upload an image' });
      }

      const photoEntry = {
        url:      req.file.path,
        publicId: req.file.filename,
        note:     req.body.note || '',
        date:     new Date(),
      };

      // Push photo into user's progressPhotos array (add field to schema if needed)
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { $push: { progressPhotos: photoEntry } },
        { new: true, upsert: false }
      );

      res.status(201).json({ success: true, photo: photoEntry });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @desc    Get all progress photos for current user
 * @route   GET /api/users/progress-photos
 * @access  Private
 */
router.get('/progress-photos', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('progressPhotos');
    const photos = (user?.progressPhotos || []).sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
    res.json({ success: true, photos });
  } catch (error) {
    next(error);
  }
});

/**
 * @desc    Delete a progress photo
 * @route   DELETE /api/users/progress-photo/:photoId
 * @access  Private
 */
router.delete('/progress-photo/:photoId', protect, async (req, res, next) => {
  try {
    const { cloudinary } = require('../config/cloudinary');
    const user = await User.findById(req.user.id);
    const photo = user?.progressPhotos?.id(req.params.photoId);

    if (!photo) {
      return res.status(404).json({ success: false, message: 'Photo not found' });
    }

    // Delete from Cloudinary
    if (photo.publicId) {
      await cloudinary.uploader.destroy(photo.publicId);
    }

    user.progressPhotos.pull(req.params.photoId);
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Photo deleted' });
  } catch (error) {
    next(error);
  }
});

/**
 * @desc    Get leaderboard / user stats comparison (top users by workouts this week)
 * @route   GET /api/users/leaderboard
 * @access  Private
 */
router.get('/leaderboard', protect, async (req, res, next) => {
  try {
    const users = await User.find({ isActive: true })
      .select('name avatar stats profile.fitnessLevel')
      .sort('-stats.totalCaloriesBurned')
      .limit(10);

    const leaderboard = users.map((u, i) => ({
      rank:             i + 1,
      name:             u.name,
      avatar:           u.avatar,
      fitnessLevel:     u.profile?.fitnessLevel,
      totalWorkouts:    u.stats?.totalWorkouts   || 0,
      caloriesBurned:   u.stats?.totalCaloriesBurned || 0,
      streak:           u.stats?.streak          || 0,
    }));

    res.json({ success: true, leaderboard });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
