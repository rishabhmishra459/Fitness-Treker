const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'weight_loss', 'weight_gain', 'muscle_gain',
        'endurance', 'flexibility', 'custom',
        'calorie_deficit', 'calorie_surplus',
        'workout_frequency', 'steps',
      ],
    },
    target: {
      value: { type: Number, required: true },
      unit: { type: String, required: true }, // kg, reps, minutes, workouts/week, etc.
    },
    current: {
      value: { type: Number, default: 0 },
    },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['active', 'completed', 'failed', 'paused'],
      default: 'active',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    milestones: [
      {
        percentage: { type: Number }, // e.g., 25, 50, 75, 100
        achievedAt: { type: Date },
        notified: { type: Boolean, default: false },
      },
    ],
    notes: { type: String, maxlength: 500 },
    isPublic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: progress percentage
goalSchema.virtual('progressPercent').get(function () {
  if (this.target.value === 0) return 0;
  return Math.min(100, Math.round((this.current.value / this.target.value) * 100));
});

// Virtual: days remaining
goalSchema.virtual('daysRemaining').get(function () {
  if (!this.endDate) return null;
  const diff = new Date(this.endDate) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
});

// Virtual: is overdue
goalSchema.virtual('isOverdue').get(function () {
  return this.status === 'active' && new Date() > this.endDate;
});

module.exports = mongoose.model('Goal', goalSchema);
