const mongoose = require('mongoose');

const mealItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  amount: { type: Number, required: true }, // grams or ml
  unit: { type: String, default: 'g', enum: ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece'] },
  calories: { type: Number, required: true, min: 0 },
  protein: { type: Number, default: 0, min: 0 },   // grams
  carbs: { type: Number, default: 0, min: 0 },     // grams
  fats: { type: Number, default: 0, min: 0 },      // grams
  fiber: { type: Number, default: 0, min: 0 },     // grams
  sugar: { type: Number, default: 0, min: 0 },     // grams
});

const nutritionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      default: () => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
      },
    },
    meals: {
      breakfast: [mealItemSchema],
      lunch: [mealItemSchema],
      dinner: [mealItemSchema],
      snacks: [mealItemSchema],
    },
    waterIntake: { type: Number, default: 0 }, // ml
    notes: { type: String, maxlength: 500 },
    mood: { type: String, enum: ['great', 'good', 'okay', 'bad'] },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for user + date (unique per day)
nutritionSchema.index({ user: 1, date: 1 }, { unique: true });

// Helper to sum meal items
const sumMeals = (meals) => {
  const all = [...meals.breakfast, ...meals.lunch, ...meals.dinner, ...meals.snacks];
  return all.reduce(
    (acc, item) => {
      acc.calories += item.calories || 0;
      acc.protein += item.protein || 0;
      acc.carbs += item.carbs || 0;
      acc.fats += item.fats || 0;
      acc.fiber += item.fiber || 0;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 }
  );
};

// Virtual: daily totals
nutritionSchema.virtual('totals').get(function () {
  return sumMeals(this.meals);
});

// Virtual: meal counts
nutritionSchema.virtual('mealCounts').get(function () {
  return {
    breakfast: this.meals.breakfast.length,
    lunch: this.meals.lunch.length,
    dinner: this.meals.dinner.length,
    snacks: this.meals.snacks.length,
  };
});

module.exports = mongoose.model('Nutrition', nutritionSchema);
