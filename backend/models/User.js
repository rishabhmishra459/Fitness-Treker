const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const progressPhotoSchema = new mongoose.Schema({
  url:      { type: String, required: true },
  publicId: { type: String, default: '' },
  note:     { type: String, default: '' },
  date:     { type: Date,   default: Date.now },
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String, required: [true, 'Name is required'],
      trim: true, maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String, required: [true, 'Email is required'], unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Invalid email'],
    },
    password: {
      type: String, required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'], select: false,
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    avatar: {
      url:      { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    profile: {
      age:          { type: Number, min: 13, max: 120 },
      gender:       { type: String, enum: ['male', 'female', 'other', ''] },
      height:       { type: Number, min: 50, max: 300 },
      weight:       { type: Number, min: 20, max: 500 },
      fitnessLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
      goal: {
        type: String,
        enum: ['weight_loss', 'muscle_gain', 'endurance', 'flexibility', 'general_fitness', ''],
        default: '',
      },
    },
    stats: {
      totalWorkouts:       { type: Number, default: 0 },
      totalCaloriesBurned: { type: Number, default: 0 },
      totalDuration:       { type: Number, default: 0 },
      streak:              { type: Number, default: 0 },
      lastWorkoutDate:     { type: Date },
    },
    preferences: {
      theme:         { type: String, enum: ['dark', 'light'], default: 'dark' },
      notifications: { type: Boolean, default: true },
      units:         { type: String, enum: ['metric', 'imperial'], default: 'metric' },
    },
    waterIntake: {
      daily:     { type: Number, default: 0 },
      goal:      { type: Number, default: 2000 },
      lastReset: { type: Date, default: Date.now },
    },
    favorites: {
      workouts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Workout' }],
    },
    progressPhotos: [progressPhotoSchema],
    isActive:            { type: Boolean, default: true },
    resetPasswordToken:  String,
    resetPasswordExpire: Date,
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Virtuals
userSchema.virtual('bmi').get(function () {
  if (this.profile?.height && this.profile?.weight) {
    const hM = this.profile.height / 100;
    return (this.profile.weight / (hM * hM)).toFixed(1);
  }
  return null;
});

userSchema.virtual('bmiCategory').get(function () {
  const bmi = parseFloat(this.bmi);
  if (!bmi)       return null;
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25.0) return 'Normal Weight';
  if (bmi < 30.0) return 'Overweight';
  if (bmi < 35.0) return 'Obese Class I';
  if (bmi < 40.0) return 'Obese Class II';
  return 'Obese Class III';
});

// Hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

userSchema.methods.generateToken = function () {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

userSchema.methods.checkWaterReset = function () {
  const now       = new Date();
  const lastReset = new Date(this.waterIntake.lastReset);
  if (now.toDateString() !== lastReset.toDateString()) {
    this.waterIntake.daily     = 0;
    this.waterIntake.lastReset = now;
  }
};

module.exports = mongoose.model('User', userSchema);
