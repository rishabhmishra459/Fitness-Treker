/**
 * FitPulse — Nutrition Calculator Utility
 * ─────────────────────────────────────────
 * Auto-calculates calories + macros from food name + amount.
 * Shared between the seeder, nutrition controller, and AI controller.
 *
 * Usage:
 *   const { calculateNutrition, computeTDEE, computeBMI } = require('./nutritionCalc');
 *   const macros = calculateNutrition('chicken breast', 200, 'g');
 *   // → { calories: 330, protein: 62, carbs: 0, fats: 7.2, fiber: 0, sugar: 0, sodium: 148 }
 */

'use strict';

// ─── Food Database (per 100g or per piece) ────────────────────────────────────
// Fields: cal, pro, carb, fat, fiber, sugar, sodium (all grams unless noted)
// unit:'piece' → values are PER SINGLE PIECE, not per 100g
const FOOD_DB = {
  // ── Proteins ──────────────────────────────────────────────────────────────
  'chicken breast':           { cal: 165, pro: 31,   carb: 0,    fat: 3.6,  fiber: 0,    sugar: 0,    sodium: 74   },
  'grilled chicken breast':   { cal: 165, pro: 31,   carb: 0,    fat: 3.6,  fiber: 0,    sugar: 0,    sodium: 74   },
  'chicken thigh':            { cal: 209, pro: 26,   carb: 0,    fat: 11,   fiber: 0,    sugar: 0,    sodium: 88   },
  'chicken drumstick':        { cal: 172, pro: 28,   carb: 0,    fat: 5.7,  fiber: 0,    sugar: 0,    sodium: 93   },
  'salmon fillet':            { cal: 208, pro: 20,   carb: 0,    fat: 13,   fiber: 0,    sugar: 0,    sodium: 59   },
  'salmon (atlantic)':        { cal: 206, pro: 20.4, carb: 0,    fat: 13.4, fiber: 0,    sugar: 0,    sodium: 59   },
  'tuna (canned in water)':   { cal: 116, pro: 25.5, carb: 0,    fat: 0.8,  fiber: 0,    sugar: 0,    sodium: 396  },
  'tuna (canned)':            { cal: 116, pro: 25.5, carb: 0,    fat: 0.8,  fiber: 0,    sugar: 0,    sodium: 396  },
  'tilapia':                  { cal: 128, pro: 26,   carb: 0,    fat: 2.7,  fiber: 0,    sugar: 0,    sodium: 56   },
  'cod':                      { cal: 82,  pro: 17.8, carb: 0,    fat: 0.7,  fiber: 0,    sugar: 0,    sodium: 54   },
  'shrimp':                   { cal: 99,  pro: 23.7, carb: 0.2,  fat: 0.3,  fiber: 0,    sugar: 0,    sodium: 111  },
  'ground beef (90% lean)':   { cal: 218, pro: 26.9, carb: 0,    fat: 12,   fiber: 0,    sugar: 0,    sodium: 73   },
  'ground beef (lean)':       { cal: 218, pro: 26.9, carb: 0,    fat: 12,   fiber: 0,    sugar: 0,    sodium: 73   },
  'steak (sirloin)':          { cal: 207, pro: 26,   carb: 0,    fat: 11,   fiber: 0,    sugar: 0,    sodium: 61   },
  'beef steak':               { cal: 207, pro: 26,   carb: 0,    fat: 11,   fiber: 0,    sugar: 0,    sodium: 61   },
  'turkey breast':            { cal: 135, pro: 30,   carb: 0,    fat: 1,    fiber: 0,    sugar: 0,    sodium: 77   },
  'ground turkey':            { cal: 189, pro: 23,   carb: 0,    fat: 10,   fiber: 0,    sugar: 0,    sodium: 88   },
  'pork tenderloin':          { cal: 143, pro: 26,   carb: 0,    fat: 3.5,  fiber: 0,    sugar: 0,    sodium: 58   },
  'egg':                      { cal: 78,  pro: 6,    carb: 0.6,  fat: 5,    fiber: 0,    sugar: 0.6,  sodium: 62,  unit: 'piece' },
  'egg white':                { cal: 17,  pro: 3.6,  carb: 0.2,  fat: 0.1,  fiber: 0,    sugar: 0.2,  sodium: 55,  unit: 'piece' },
  'egg yolk':                 { cal: 55,  pro: 2.7,  carb: 0.6,  fat: 4.5,  fiber: 0,    sugar: 0.1,  sodium: 8,   unit: 'piece' },
  'cottage cheese':           { cal: 98,  pro: 11,   carb: 3.4,  fat: 4.5,  fiber: 0,    sugar: 2.7,  sodium: 364  },
  'greek yogurt':             { cal: 59,  pro: 10,   carb: 3.6,  fat: 0.4,  fiber: 0,    sugar: 3.2,  sodium: 36   },
  'low fat yogurt':           { cal: 63,  pro: 5.3,  carb: 7,    fat: 1.6,  fiber: 0,    sugar: 6.8,  sodium: 70   },
  'whey protein powder':      { cal: 382, pro: 75,   carb: 8,    fat: 5,    fiber: 0,    sugar: 4,    sodium: 150  },
  'casein protein':           { cal: 370, pro: 80,   carb: 4,    fat: 2,    fiber: 0,    sugar: 2,    sodium: 140  },
  'protein shake (mixed)':    { cal: 46,  pro: 8,    carb: 1.7,  fat: 0.9,  fiber: 0.3,  sugar: 0.9,  sodium: 40   },
  'tofu (firm)':              { cal: 76,  pro: 8,    carb: 1.9,  fat: 4.2,  fiber: 0.3,  sugar: 0.7,  sodium: 7    },
  'edamame':                  { cal: 121, pro: 11.9, carb: 8.6,  fat: 5.2,  fiber: 5.2,  sugar: 2.2,  sodium: 6    },
  'lentils (cooked)':         { cal: 116, pro: 9,    carb: 20,   fat: 0.4,  fiber: 7.9,  sugar: 1.8,  sodium: 2    },
  'black beans (cooked)':     { cal: 132, pro: 8.9,  carb: 23.7, fat: 0.5,  fiber: 8.7,  sugar: 0.3,  sodium: 1    },
  'chickpeas (cooked)':       { cal: 164, pro: 8.9,  carb: 27.4, fat: 2.6,  fiber: 7.6,  sugar: 4.8,  sodium: 7    },
  'kidney beans (cooked)':    { cal: 127, pro: 8.7,  carb: 22.8, fat: 0.5,  fiber: 6.4,  sugar: 0.3,  sodium: 2    },

  // ── Carbohydrates ─────────────────────────────────────────────────────────
  'white rice (cooked)':      { cal: 130, pro: 2.7,  carb: 28.2, fat: 0.3,  fiber: 0.4,  sugar: 0,    sodium: 1    },
  'brown rice (cooked)':      { cal: 111, pro: 2.6,  carb: 23,   fat: 0.9,  fiber: 1.8,  sugar: 0.4,  sodium: 5    },
  'jasmine rice (cooked)':    { cal: 130, pro: 2.7,  carb: 28,   fat: 0.3,  fiber: 0.4,  sugar: 0,    sodium: 1    },
  'oats (dry)':               { cal: 389, pro: 16.9, carb: 66.3, fat: 6.9,  fiber: 10.6, sugar: 0,    sodium: 2    },
  'oatmeal (cooked)':         { cal: 68,  pro: 2.4,  carb: 12,   fat: 1.4,  fiber: 1.7,  sugar: 0,    sodium: 49   },
  'overnight oats':           { cal: 140, pro: 6,    carb: 20,   fat: 4,    fiber: 3,    sugar: 6,    sodium: 55   },
  'whole wheat bread':        { cal: 247, pro: 13,   carb: 41.3, fat: 3.4,  fiber: 7,    sugar: 5,    sodium: 450  },
  'white bread':              { cal: 265, pro: 9,    carb: 49,   fat: 3.2,  fiber: 2.7,  sugar: 5,    sodium: 491  },
  'sourdough bread':          { cal: 267, pro: 9,    carb: 51,   fat: 1.2,  fiber: 2.4,  sugar: 3,    sodium: 517  },
  'pasta (cooked)':           { cal: 131, pro: 5,    carb: 25,   fat: 1.1,  fiber: 1.8,  sugar: 0.6,  sodium: 1    },
  'whole wheat pasta (cooked)':{ cal: 124, pro: 5.3, carb: 26.5, fat: 0.5,  fiber: 3.9,  sugar: 0.5,  sodium: 4    },
  'sweet potato (cooked)':    { cal: 90,  pro: 2,    carb: 20.7, fat: 0.1,  fiber: 3.3,  sugar: 6.5,  sodium: 36   },
  'potato (baked)':           { cal: 93,  pro: 2.5,  carb: 21.2, fat: 0.1,  fiber: 2.2,  sugar: 1,    sodium: 7    },
  'quinoa (cooked)':          { cal: 120, pro: 4.4,  carb: 21.3, fat: 1.9,  fiber: 2.8,  sugar: 0.9,  sodium: 7    },
  'couscous (cooked)':        { cal: 112, pro: 3.8,  carb: 23.2, fat: 0.2,  fiber: 1.4,  sugar: 0.1,  sodium: 5    },
  'tortilla (whole wheat)':   { cal: 294, pro: 8,    carb: 44,   fat: 8,    fiber: 4,    sugar: 2,    sodium: 485  },
  'corn tortilla':            { cal: 234, pro: 6,    carb: 49,   fat: 3,    fiber: 4,    sugar: 1,    sodium: 35   },
  'pita bread (whole wheat)': { cal: 265, pro: 9.1,  carb: 55.5, fat: 1.2,  fiber: 7.4,  sugar: 1.3,  sodium: 322  },
  'granola':                  { cal: 471, pro: 10,   carb: 64,   fat: 20,   fiber: 7,    sugar: 24,   sodium: 32   },
  'rice cake':                { cal: 387, pro: 7.5,  carb: 81,   fat: 2.8,  fiber: 1.2,  sugar: 0.4,  sodium: 14   },

  // ── Fruits ────────────────────────────────────────────────────────────────
  'banana':                   { cal: 89,  pro: 1.1,  carb: 22.8, fat: 0.3,  fiber: 2.6,  sugar: 12.2, sodium: 1,   unit: 'piece' },
  'apple':                    { cal: 95,  pro: 0.5,  carb: 25,   fat: 0.3,  fiber: 4.4,  sugar: 18.9, sodium: 2,   unit: 'piece' },
  'orange':                   { cal: 62,  pro: 1.2,  carb: 15.4, fat: 0.2,  fiber: 3.1,  sugar: 12.2, sodium: 0,   unit: 'piece' },
  'mango':                    { cal: 60,  pro: 0.8,  carb: 15,   fat: 0.4,  fiber: 1.6,  sugar: 13.7, sodium: 1    },
  'blueberries':              { cal: 57,  pro: 0.7,  carb: 14.5, fat: 0.3,  fiber: 2.4,  sugar: 9.9,  sodium: 1    },
  'strawberries':             { cal: 32,  pro: 0.7,  carb: 7.7,  fat: 0.3,  fiber: 2,    sugar: 4.9,  sodium: 1    },
  'raspberries':              { cal: 52,  pro: 1.2,  carb: 11.9, fat: 0.7,  fiber: 6.5,  sugar: 4.4,  sodium: 1    },
  'grapes':                   { cal: 67,  pro: 0.6,  carb: 17.1, fat: 0.4,  fiber: 0.9,  sugar: 16.3, sodium: 2    },
  'pineapple':                { cal: 50,  pro: 0.5,  carb: 13.1, fat: 0.1,  fiber: 1.4,  sugar: 9.9,  sodium: 1    },
  'watermelon':               { cal: 30,  pro: 0.6,  carb: 7.6,  fat: 0.2,  fiber: 0.4,  sugar: 6.2,  sodium: 1    },
  'kiwi':                     { cal: 61,  pro: 1.1,  carb: 14.7, fat: 0.5,  fiber: 3,    sugar: 9,    sodium: 3    },

  // ── Fats ──────────────────────────────────────────────────────────────────
  'avocado':                  { cal: 160, pro: 2,    carb: 8.5,  fat: 14.7, fiber: 6.7,  sugar: 0.7,  sodium: 7    },
  'almonds':                  { cal: 579, pro: 21.2, carb: 21.6, fat: 49.9, fiber: 12.5, sugar: 4.4,  sodium: 1    },
  'walnuts':                  { cal: 654, pro: 15.2, carb: 13.7, fat: 65.2, fiber: 6.7,  sugar: 2.6,  sodium: 2    },
  'cashews':                  { cal: 553, pro: 18.2, carb: 30.2, fat: 43.9, fiber: 3.3,  sugar: 5.9,  sodium: 12   },
  'pistachios':               { cal: 560, pro: 20,   carb: 28,   fat: 45,   fiber: 10.3, sugar: 7.7,  sodium: 1    },
  'peanut butter':            { cal: 588, pro: 25,   carb: 20,   fat: 50,   fiber: 6,    sugar: 9,    sodium: 459  },
  'almond butter':            { cal: 614, pro: 21,   carb: 18.8, fat: 55.5, fiber: 10.3, sugar: 4.4,  sodium: 2    },
  'olive oil':                { cal: 884, pro: 0,    carb: 0,    fat: 100,  fiber: 0,    sugar: 0,    sodium: 2    },
  'coconut oil':              { cal: 862, pro: 0,    carb: 0,    fat: 100,  fiber: 0,    sugar: 0,    sodium: 0    },
  'flaxseed':                 { cal: 534, pro: 18.3, carb: 28.9, fat: 42.2, fiber: 27.3, sugar: 1.6,  sodium: 30   },
  'chia seeds':               { cal: 486, pro: 16.5, carb: 42.1, fat: 30.7, fiber: 34.4, sugar: 0,    sodium: 16   },
  'cheddar cheese':           { cal: 402, pro: 24.9, carb: 1.3,  fat: 33.1, fiber: 0,    sugar: 0.5,  sodium: 621  },
  'mozzarella':               { cal: 280, pro: 28,   carb: 2.2,  fat: 17,   fiber: 0,    sugar: 1.2,  sodium: 627  },
  'whole milk':               { cal: 61,  pro: 3.2,  carb: 4.8,  fat: 3.3,  fiber: 0,    sugar: 5.1,  sodium: 43   },
  'skim milk':                { cal: 34,  pro: 3.4,  carb: 5,    fat: 0.1,  fiber: 0,    sugar: 5,    sodium: 44   },
  'dark chocolate (70%)':     { cal: 598, pro: 7.8,  carb: 45.9, fat: 42.6, fiber: 10.9, sugar: 24.1, sodium: 20   },
  'dark chocolate (85%)':     { cal: 620, pro: 10,   carb: 31,   fat: 49,   fiber: 13.3, sugar: 12.9, sodium: 17   },

  // ── Vegetables ────────────────────────────────────────────────────────────
  'broccoli':                 { cal: 34,  pro: 2.8,  carb: 6.6,  fat: 0.4,  fiber: 2.6,  sugar: 1.7,  sodium: 33   },
  'spinach':                  { cal: 23,  pro: 2.9,  carb: 3.6,  fat: 0.4,  fiber: 2.2,  sugar: 0.4,  sodium: 79   },
  'kale':                     { cal: 35,  pro: 2.9,  carb: 4.4,  fat: 0.7,  fiber: 4.1,  sugar: 0.6,  sodium: 38   },
  'bell pepper':              { cal: 31,  pro: 1,    carb: 6,    fat: 0.3,  fiber: 2.1,  sugar: 4.2,  sodium: 4    },
  'carrot':                   { cal: 41,  pro: 0.9,  carb: 9.6,  fat: 0.2,  fiber: 2.8,  sugar: 4.7,  sodium: 69   },
  'zucchini':                 { cal: 17,  pro: 1.2,  carb: 3.1,  fat: 0.3,  fiber: 1,    sugar: 2.5,  sodium: 8    },
  'tomato':                   { cal: 18,  pro: 0.9,  carb: 3.9,  fat: 0.2,  fiber: 1.2,  sugar: 2.6,  sodium: 5    },
  'cucumber':                 { cal: 16,  pro: 0.7,  carb: 3.6,  fat: 0.1,  fiber: 0.5,  sugar: 1.7,  sodium: 2    },
  'onion':                    { cal: 40,  pro: 1.1,  carb: 9.3,  fat: 0.1,  fiber: 1.7,  sugar: 4.2,  sodium: 4    },
  'garlic':                   { cal: 149, pro: 6.4,  carb: 33,   fat: 0.5,  fiber: 2.1,  sugar: 1,    sodium: 17   },
  'asparagus':                { cal: 20,  pro: 2.2,  carb: 3.9,  fat: 0.1,  fiber: 2.1,  sugar: 1.9,  sodium: 2    },
  'mushrooms':                { cal: 22,  pro: 3.1,  carb: 3.3,  fat: 0.3,  fiber: 1,    sugar: 2,    sodium: 5    },
  'cauliflower':              { cal: 25,  pro: 1.9,  carb: 5,    fat: 0.3,  fiber: 2,    sugar: 1.9,  sodium: 30   },
  'celery':                   { cal: 16,  pro: 0.7,  carb: 3,    fat: 0.2,  fiber: 1.6,  sugar: 1.3,  sodium: 80   },

  // ── Prepared / Snacks ─────────────────────────────────────────────────────
  'protein bar':              { cal: 200, pro: 20,   carb: 21,   fat: 7,    fiber: 4,    sugar: 7,    sodium: 150, unit: 'piece' },
  'protein shake':            { cal: 160, pro: 28,   carb: 6,    fat: 3,    fiber: 1,    sugar: 3,    sodium: 140, unit: 'piece' },
  'hummus':                   { cal: 177, pro: 8,    carb: 19.7, fat: 9.6,  fiber: 6,    sugar: 0.3,  sodium: 379  },
  'pita chips':               { cal: 469, pro: 9.4,  carb: 65,   fat: 19,   fiber: 3.8,  sugar: 4.7,  sodium: 586  },
  'greek yogurt parfait':     { cal: 150, pro: 9,    carb: 22,   fat: 3,    fiber: 1,    sugar: 16,   sodium: 70   },
};

// ── Unit conversion table (to grams / ml equivalent) ─────────────────────────
const UNIT_TO_GRAMS = {
  g: 1, ml: 1, oz: 28.35, lb: 453.6,
  cup: 240, tbsp: 15, tsp: 5,
  piece: null, // handled separately
};

/**
 * calculateNutrition(name, amount, unit)
 *
 * Returns full macro profile, auto-calculated from FOOD_DB.
 * Falls back to keyword-based estimation for unknown foods.
 *
 * @param {string} name   - food item name (case-insensitive)
 * @param {number} amount - quantity
 * @param {string} unit   - 'g'|'ml'|'oz'|'cup'|'tbsp'|'tsp'|'piece'
 * @returns {{ calories, protein, carbs, fats, fiber, sugar, sodium }}
 */
function calculateNutrition(name = '', amount = 100, unit = 'g') {
  const key   = name.toLowerCase().trim();
  const entry = FOOD_DB[key];
  const amt   = parseFloat(amount) || 0;

  if (!entry) {
    return _fallbackEstimate(name, amt, unit);
  }

  let factor;
  if (entry.unit === 'piece' || unit === 'piece') {
    // Values already per piece — multiply by count
    factor = amt;
  } else {
    const grams = amt * (UNIT_TO_GRAMS[unit] ?? 1);
    factor = grams / 100;
  }

  return _applyFactor(entry, factor);
}

/**
 * calculateNutritionBulk(items)
 * Calculates and sums nutrition across multiple food items.
 *
 * @param {Array<{name, amount, unit}>} items
 * @returns {{ calories, protein, carbs, fats, fiber, sugar, sodium }}
 */
function calculateNutritionBulk(items = []) {
  const totals = { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0, sugar: 0, sodium: 0 };
  for (const item of items) {
    const n = calculateNutrition(item.name, item.amount, item.unit);
    totals.calories += n.calories;
    totals.protein  += n.protein;
    totals.carbs    += n.carbs;
    totals.fats     += n.fats;
    totals.fiber    += n.fiber;
    totals.sugar    += n.sugar;
    totals.sodium   += n.sodium;
  }
  // Round all values
  Object.keys(totals).forEach((k) => {
    totals[k] = k === 'calories' || k === 'sodium'
      ? Math.round(totals[k])
      : Math.round(totals[k] * 10) / 10;
  });
  return totals;
}

/**
 * computeTDEE(profile, activityMultiplier, goalOffset)
 *
 * Mifflin-St Jeor BMR → multiply by activity factor → apply goal offset.
 *
 * @param {{ weight, height, age, gender, fitnessLevel }} profile
 * @param {number} [activityMultiplier] - defaults to fitnessLevel-based
 * @param {number} [goalOffset]         - kcal adjustment (e.g. -400 for cut, +300 for bulk)
 * @returns {{ bmr, tdee, target } | null}
 */
function computeTDEE(profile, activityMultiplier = null, goalOffset = 0) {
  const { weight, height, age, gender, fitnessLevel } = profile || {};
  if (!weight || !height || !age || !gender) return null;

  // Mifflin-St Jeor
  const bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;

  // Activity multiplier
  const multipliers = { beginner: 1.375, intermediate: 1.55, advanced: 1.725 };
  const mult = activityMultiplier ?? multipliers[fitnessLevel] ?? 1.55;

  const tdee   = Math.round(bmr * mult);
  const target = Math.round(tdee + goalOffset);

  return { bmr: Math.round(bmr), tdee, target };
}

/**
 * computeBMI(weightKg, heightCm)
 * @returns {{ bmi, category, risk }}
 */
function computeBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  const bmi     = parseFloat((weightKg / (heightM * heightM)).toFixed(1));

  let category, risk;
  if      (bmi < 16.0) { category = 'Severely Underweight'; risk = 'Very High'; }
  else if (bmi < 18.5) { category = 'Underweight';          risk = 'High';      }
  else if (bmi < 25.0) { category = 'Normal Weight';        risk = 'Low';       }
  else if (bmi < 30.0) { category = 'Overweight';           risk = 'Increased'; }
  else if (bmi < 35.0) { category = 'Obese Class I';        risk = 'High';      }
  else if (bmi < 40.0) { category = 'Obese Class II';       risk = 'Very High'; }
  else                  { category = 'Obese Class III';      risk = 'Extremely High'; }

  return { bmi, category, risk };
}

/**
 * computeIdealWeight(heightCm, gender)
 * Uses Devine formula (widely used in clinical settings).
 * @returns {{ devine, bmiLow, bmiHigh }}
 */
function computeIdealWeight(heightCm, gender) {
  if (!heightCm || !gender) return null;
  const inchesOver5Ft = Math.max(0, (heightCm / 2.54) - 60);
  const devine = gender === 'male'
    ? 50  + 2.3 * inchesOver5Ft
    : 45.5 + 2.3 * inchesOver5Ft;

  // BMI-based healthy range (18.5–24.9)
  const hM     = heightCm / 100;
  const bmiLow  = Math.round(18.5 * hM * hM * 10) / 10;
  const bmiHigh = Math.round(24.9 * hM * hM * 10) / 10;

  return { devine: Math.round(devine * 10) / 10, bmiLow, bmiHigh };
}

/**
 * getMacroGrams(calorieTarget, macroSplit)
 * Converts a percentage-based macro split into grams.
 * @param {number} calorieTarget
 * @param {{ protein, carbs, fats }} macroSplit  (percentages summing to 100)
 * @returns {{ proteinG, carbsG, fatsG }}
 */
function getMacroGrams(calorieTarget, macroSplit) {
  return {
    proteinG: Math.round((calorieTarget * macroSplit.protein / 100) / 4),
    carbsG:   Math.round((calorieTarget * macroSplit.carbs   / 100) / 4),
    fatsG:    Math.round((calorieTarget * macroSplit.fats    / 100) / 9),
  };
}

/**
 * searchFoodDB(query)
 * Returns matching food names for autocomplete / suggestions.
 * @param {string} query
 * @param {number} [limit=10]
 * @returns {Array<{ name, per100g: {cal, pro, carb, fat} }>}
 */
function searchFoodDB(query = '', limit = 10) {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return Object.entries(FOOD_DB)
    .filter(([k]) => k.includes(q))
    .slice(0, limit)
    .map(([name, entry]) => ({
      name,
      per100g: {
        calories: entry.cal,
        protein:  entry.pro,
        carbs:    entry.carb,
        fats:     entry.fat,
        fiber:    entry.fiber || 0,
        isPerPiece: entry.unit === 'piece',
      },
    }));
}

// ─── Internal helpers ─────────────────────────────────────────────────────────
function _applyFactor(entry, factor) {
  return {
    calories: Math.round(entry.cal              * factor),
    protein:  Math.round((entry.pro   || 0)     * factor * 10) / 10,
    carbs:    Math.round((entry.carb  || 0)     * factor * 10) / 10,
    fats:     Math.round((entry.fat   || 0)     * factor * 10) / 10,
    fiber:    Math.round((entry.fiber || 0)     * factor * 10) / 10,
    sugar:    Math.round((entry.sugar || 0)     * factor * 10) / 10,
    sodium:   Math.round((entry.sodium || 0)    * factor),
  };
}

function _fallbackEstimate(name, amt, unit) {
  // Convert to grams first
  const grams = unit === 'piece'
    ? amt * 90
    : amt * (UNIT_TO_GRAMS[unit] ?? 1);

  // Keyword-based macro density (per gram)
  let c = 1.5, p = 0.10, cb = 0.15, f = 0.04, fb = 0.02, s = 0.05;

  const n = name.toLowerCase();
  if      (/chicken|turkey|fish|tuna|shrimp|beef|steak|salmon|meat|protein|cod|tilapia/i.test(n))
    { c = 1.7; p = 0.28; cb = 0;    f = 0.07; fb = 0;    s = 0; }
  else if (/rice|pasta|bread|oat|potato|noodle|cereal|wrap|tortilla|couscous|quinoa/i.test(n))
    { c = 1.3; p = 0.04; cb = 0.26; f = 0.01; fb = 0.02; s = 0.01; }
  else if (/avocado|nut|almond|walnut|seed|oil|butter|cheese|cream|tahini/i.test(n))
    { c = 5.5; p = 0.10; cb = 0.05; f = 0.50; fb = 0.04; s = 0.02; }
  else if (/salad|vegetable|veg|broccoli|spinach|kale|carrot|pepper|zucchini|asparagus/i.test(n))
    { c = 0.25; p = 0.02; cb = 0.04; f = 0.003; fb = 0.02; s = 0.02; }
  else if (/fruit|banana|apple|berry|orange|mango|grape|melon|kiwi|pear/i.test(n))
    { c = 0.55; p = 0.007; cb = 0.13; f = 0.003; fb = 0.02; s = 0.10; }
  else if (/milk|yogurt|dairy|whey|casein/i.test(n))
    { c = 0.6; p = 0.032; cb = 0.048; f = 0.033; fb = 0; s = 0.05; }
  else if (/shake|smoothie|drink|juice/i.test(n))
    { c = 0.5; p = 0.020; cb = 0.10; f = 0.005; fb = 0.01; s = 0.07; }
  else if (/bar|snack|biscuit|cookie|cake|brownie/i.test(n))
    { c = 4.0; p = 0.07; cb = 0.45; f = 0.18; fb = 0.03; s = 0.20; }
  else if (/egg/i.test(n))
    { c = 1.55; p = 0.12; cb = 0.01; f = 0.10; fb = 0; s = 0.006; }
  else if (/lentil|bean|legume|chickpea/i.test(n))
    { c = 1.20; p = 0.08; cb = 0.22; f = 0.006; fb = 0.08; s = 0.02; }

  return {
    calories: Math.round(grams * c),
    protein:  Math.round(grams * p  * 10) / 10,
    carbs:    Math.round(grams * cb * 10) / 10,
    fats:     Math.round(grams * f  * 10) / 10,
    fiber:    Math.round(grams * fb * 10) / 10,
    sugar:    Math.round(grams * s  * 10) / 10,
    sodium:   Math.round(grams * 0.5),
  };
}

module.exports = {
  calculateNutrition,
  calculateNutritionBulk,
  computeTDEE,
  computeBMI,
  computeIdealWeight,
  getMacroGrams,
  searchFoodDB,
  FOOD_DB,
};
