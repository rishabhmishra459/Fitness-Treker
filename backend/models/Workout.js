const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number },
  reps: { type: Number },
  weight: { type: Number }, // kg
  duration: { type: Number }, // minutes
  distance: { type: Number }, // km
  notes: { type: String },
});

const workoutSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Workout title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    type: {
      type: String,
      required: [true, 'Workout type is required'],
      enum: ['Cardio', 'Strength', 'Yoga', 'HIIT', 'Pilates', 'CrossFit', 'Swimming', 'Cycling', 'Running', 'Other'],
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
    }, // minutes
    caloriesBurned: {
      type: Number,
      required: [true, 'Calories burned is required'],
      min: [0, 'Calories cannot be negative'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    exercises: [exerciseSchema],
    intensity: {
      type: String,
      enum: ['low', 'moderate', 'high', 'very_high'],
      default: 'moderate',
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    mood: {
      type: String,
      enum: ['great', 'good', 'okay', 'tired', 'exhausted'],
    },
    isCompleted: { type: Boolean, default: true },
    isFavorite: { type: Boolean, default: false },
    heartRate: {
      avg: { type: Number },
      max: { type: Number },
    },
    progressPhoto: {
      url: { type: String },
      publicId: { type: String },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for efficient querying
workoutSchema.index({ user: 1, date: -1 });
workoutSchema.index({ user: 1, type: 1 });

// Virtual: calories per minute
workoutSchema.virtual('caloriesPerMinute').get(function () {
  return this.duration ? (this.caloriesBurned / this.duration).toFixed(1) : 0;
});

module.exports = mongoose.model('Workout', workoutSchema);
