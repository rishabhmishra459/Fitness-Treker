/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║          FitPulse — Advanced Database Seeder v2.0            ║
 * ║                                                               ║
 * ║  Usage:                                                       ║
 * ║    node utils/seeder.js            → seed (wipes first)      ║
 * ║    node utils/seeder.js --destroy  → wipe only               ║
 * ║    node utils/seeder.js --append   → add without wiping      ║
 * ║                                                               ║
 * ║  Creates:                                                     ║
 * ║    • 1 admin + 5 rich user profiles                          ║
 * ║    • 50–80 workouts (30-day history per user)                ║
 * ║    • Auto-calculated nutrition logs (21 days each)           ║
 * ║    • AI suggestion data per user goal                        ║
 * ║    • Goals with milestone history                             ║
 * ║    • Full macro breakdown via built-in nutrition database     ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

'use strict';

const mongoose = require('mongoose');
const dotenv   = require('dotenv');
const bcrypt   = require('bcryptjs');

dotenv.config();

// ─── Models ───────────────────────────────────────────────────────────────────
const User      = require('../models/User');
const Workout   = require('../models/Workout');
const Nutrition = require('../models/Nutrition');
const Goal      = require('../models/Goal');

// ─── Terminal colours (no extra deps) ────────────────────────────────────────
const C = {
  reset: '\x1b[0m', bold: '\x1b[1m',
  green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m',
  red: '\x1b[31m', grey: '\x1b[90m', blue: '\x1b[34m', magenta: '\x1b[35m',
};
const log = {
  info:    (m) => console.log(`${C.cyan}  ℹ${C.reset}  ${m}`),
  success: (m) => console.log(`${C.green}  ✓${C.reset}  ${m}`),
  warn:    (m) => console.log(`${C.yellow}  ⚠${C.reset}  ${m}`),
  error:   (m) => console.log(`${C.red}  ✗${C.reset}  ${m}`),
  section: (m) => console.log(`\n${C.bold}${C.blue}── ${m} ${'─'.repeat(Math.max(0, 52 - m.length))}${C.reset}`),
};

// ─── Utility helpers ──────────────────────────────────────────────────────────
const rand  = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick  = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickN = (arr, n) => [...arr].sort(() => 0.5 - Math.random()).slice(0, n);

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(rand(6, 21), rand(0, 59), 0, 0);
  return d;
};
const midnight = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
};

// ═══════════════════════════════════════════════════════════════════════════════
//  🧮  AUTO NUTRITION CALCULATOR
//  Calculates full macro profile from food name + amount using a built-in
//  reference table — no external API needed.
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Nutrition reference table — values per 100g (or per piece when unit:'piece').
 * Fields: cal, pro (protein), carb, fat, fiber, sugar, sodium
 */
const FOOD_DB = {
  // ── Proteins ──────────────────────────────────────────────────
  'chicken breast':          { cal: 165, pro: 31,   carb: 0,    fat: 3.6,  fiber: 0,    sugar: 0,   sodium: 74  },
  'grilled chicken breast':  { cal: 165, pro: 31,   carb: 0,    fat: 3.6,  fiber: 0,    sugar: 0,   sodium: 74  },
  'chicken thigh':           { cal: 209, pro: 26,   carb: 0,    fat: 11,   fiber: 0,    sugar: 0,   sodium: 88  },
  'salmon fillet':           { cal: 208, pro: 20,   carb: 0,    fat: 13,   fiber: 0,    sugar: 0,   sodium: 59  },
  'tuna (canned)':           { cal: 116, pro: 26,   carb: 0,    fat: 1,    fiber: 0,    sugar: 0,   sodium: 396 },
  'tilapia':                 { cal: 128, pro: 26,   carb: 0,    fat: 2.7,  fiber: 0,    sugar: 0,   sodium: 56  },
  'shrimp':                  { cal: 99,  pro: 24,   carb: 0.2,  fat: 0.3,  fiber: 0,    sugar: 0,   sodium: 111 },
  'ground beef (90% lean)':  { cal: 218, pro: 27,   carb: 0,    fat: 12,   fiber: 0,    sugar: 0,   sodium: 73  },
  'steak (sirloin)':         { cal: 207, pro: 26,   carb: 0,    fat: 11,   fiber: 0,    sugar: 0,   sodium: 61  },
  'turkey breast':           { cal: 135, pro: 30,   carb: 0,    fat: 1,    fiber: 0,    sugar: 0,   sodium: 77  },
  'egg':                     { cal: 78,  pro: 6,    carb: 0.6,  fat: 5,    fiber: 0,    sugar: 0.6, sodium: 62,  unit: 'piece' },
  'egg white':               { cal: 17,  pro: 3.6,  carb: 0.2,  fat: 0.1,  fiber: 0,    sugar: 0.2, sodium: 55,  unit: 'piece' },
  'cottage cheese':          { cal: 98,  pro: 11,   carb: 3.4,  fat: 4.5,  fiber: 0,    sugar: 2.7, sodium: 364 },
  'greek yogurt':            { cal: 59,  pro: 10,   carb: 3.6,  fat: 0.4,  fiber: 0,    sugar: 3.2, sodium: 36  },
  'whey protein powder':     { cal: 382, pro: 75,   carb: 8,    fat: 5,    fiber: 0,    sugar: 4,   sodium: 150 },
  'protein shake (mixed)':   { cal: 46,  pro: 8,    carb: 1.7,  fat: 0.9,  fiber: 0.3,  sugar: 0.9, sodium: 40  },
  'tofu (firm)':             { cal: 76,  pro: 8,    carb: 1.9,  fat: 4.2,  fiber: 0.3,  sugar: 0.7, sodium: 7   },
  'lentils (cooked)':        { cal: 116, pro: 9,    carb: 20,   fat: 0.4,  fiber: 7.9,  sugar: 1.8, sodium: 2   },
  'black beans (cooked)':    { cal: 132, pro: 8.9,  carb: 24,   fat: 0.5,  fiber: 8.7,  sugar: 0.3, sodium: 1   },
  'chickpeas (cooked)':      { cal: 164, pro: 8.9,  carb: 27,   fat: 2.6,  fiber: 7.6,  sugar: 4.8, sodium: 7   },
  // ── Carbohydrates ─────────────────────────────────────────────
  'white rice (cooked)':     { cal: 130, pro: 2.7,  carb: 28,   fat: 0.3,  fiber: 0.4,  sugar: 0,   sodium: 1   },
  'brown rice (cooked)':     { cal: 111, pro: 2.6,  carb: 23,   fat: 0.9,  fiber: 1.8,  sugar: 0.4, sodium: 5   },
  'oats (dry)':              { cal: 389, pro: 17,   carb: 66,   fat: 7,    fiber: 11,   sugar: 0,   sodium: 2   },
  'oatmeal (cooked)':        { cal: 68,  pro: 2.4,  carb: 12,   fat: 1.4,  fiber: 1.7,  sugar: 0,   sodium: 49  },
  'whole wheat bread':       { cal: 247, pro: 13,   carb: 41,   fat: 3.4,  fiber: 7,    sugar: 5,   sodium: 450 },
  'white bread':             { cal: 265, pro: 9,    carb: 49,   fat: 3.2,  fiber: 2.7,  sugar: 5,   sodium: 491 },
  'pasta (cooked)':          { cal: 131, pro: 5,    carb: 25,   fat: 1.1,  fiber: 1.8,  sugar: 0.6, sodium: 1   },
  'sweet potato (cooked)':   { cal: 90,  pro: 2,    carb: 21,   fat: 0.1,  fiber: 3.3,  sugar: 6.5, sodium: 36  },
  'potato (baked)':          { cal: 93,  pro: 2.5,  carb: 21,   fat: 0.1,  fiber: 2.2,  sugar: 1,   sodium: 7   },
  'quinoa (cooked)':         { cal: 120, pro: 4.4,  carb: 21,   fat: 1.9,  fiber: 2.8,  sugar: 0.9, sodium: 7   },
  'banana':                  { cal: 89,  pro: 1.1,  carb: 23,   fat: 0.3,  fiber: 2.6,  sugar: 12,  sodium: 1,   unit: 'piece' },
  'apple':                   { cal: 95,  pro: 0.5,  carb: 25,   fat: 0.3,  fiber: 4.4,  sugar: 19,  sodium: 2,   unit: 'piece' },
  'orange':                  { cal: 62,  pro: 1.2,  carb: 15,   fat: 0.2,  fiber: 3.1,  sugar: 12,  sodium: 0,   unit: 'piece' },
  'blueberries':             { cal: 57,  pro: 0.7,  carb: 14,   fat: 0.3,  fiber: 2.4,  sugar: 10,  sodium: 1   },
  'strawberries':            { cal: 32,  pro: 0.7,  carb: 7.7,  fat: 0.3,  fiber: 2,    sugar: 4.9, sodium: 1   },
  'mango':                   { cal: 60,  pro: 0.8,  carb: 15,   fat: 0.4,  fiber: 1.6,  sugar: 14,  sodium: 1   },
  'granola':                 { cal: 471, pro: 10,   carb: 64,   fat: 20,   fiber: 7,    sugar: 24,  sodium: 32  },
  'rice cake':               { cal: 387, pro: 7.5,  carb: 81,   fat: 2.8,  fiber: 1.2,  sugar: 0.4, sodium: 14  },
  'tortilla (whole wheat)':  { cal: 294, pro: 8,    carb: 44,   fat: 8,    fiber: 4,    sugar: 2,   sodium: 485 },
  // ── Fats ──────────────────────────────────────────────────────
  'avocado':                 { cal: 160, pro: 2,    carb: 9,    fat: 15,   fiber: 6.7,  sugar: 0.7, sodium: 7   },
  'almonds':                 { cal: 579, pro: 21,   carb: 22,   fat: 50,   fiber: 12.5, sugar: 4.4, sodium: 1   },
  'walnuts':                 { cal: 654, pro: 15,   carb: 14,   fat: 65,   fiber: 6.7,  sugar: 2.6, sodium: 2   },
  'cashews':                 { cal: 553, pro: 18,   carb: 30,   fat: 44,   fiber: 3.3,  sugar: 5.9, sodium: 12  },
  'peanut butter':           { cal: 588, pro: 25,   carb: 20,   fat: 50,   fiber: 6,    sugar: 9,   sodium: 459 },
  'olive oil':               { cal: 884, pro: 0,    carb: 0,    fat: 100,  fiber: 0,    sugar: 0,   sodium: 2   },
  'coconut oil':             { cal: 862, pro: 0,    carb: 0,    fat: 100,  fiber: 0,    sugar: 0,   sodium: 0   },
  'cheddar cheese':          { cal: 402, pro: 25,   carb: 1.3,  fat: 33,   fiber: 0,    sugar: 0.5, sodium: 621 },
  'whole milk':              { cal: 61,  pro: 3.2,  carb: 4.8,  fat: 3.3,  fiber: 0,    sugar: 5.1, sodium: 43  },
  'dark chocolate (70%)':    { cal: 598, pro: 7.8,  carb: 46,   fat: 43,   fiber: 10.9, sugar: 24,  sodium: 20  },
  // ── Vegetables ────────────────────────────────────────────────
  'broccoli':                { cal: 34,  pro: 2.8,  carb: 7,    fat: 0.4,  fiber: 2.6,  sugar: 1.7, sodium: 33  },
  'spinach':                 { cal: 23,  pro: 2.9,  carb: 3.6,  fat: 0.4,  fiber: 2.2,  sugar: 0.4, sodium: 79  },
  'kale':                    { cal: 35,  pro: 2.9,  carb: 4.4,  fat: 0.7,  fiber: 4.1,  sugar: 0.6, sodium: 38  },
  'bell pepper':             { cal: 31,  pro: 1,    carb: 6,    fat: 0.3,  fiber: 2.1,  sugar: 4.2, sodium: 4   },
  'carrot':                  { cal: 41,  pro: 0.9,  carb: 10,   fat: 0.2,  fiber: 2.8,  sugar: 4.7, sodium: 69  },
  'zucchini':                { cal: 17,  pro: 1.2,  carb: 3.1,  fat: 0.3,  fiber: 1,    sugar: 2.5, sodium: 8   },
  'tomato':                  { cal: 18,  pro: 0.9,  carb: 3.9,  fat: 0.2,  fiber: 1.2,  sugar: 2.6, sodium: 5   },
  // ── Prepared / Misc ───────────────────────────────────────────
  'protein bar':             { cal: 350, pro: 30,   carb: 35,   fat: 10,   fiber: 4,    sugar: 8,   sodium: 200, unit: 'piece' },
  'hummus':                  { cal: 177, pro: 8,    carb: 20,   fat: 9.6,  fiber: 6,    sugar: 0.3, sodium: 379 },
  'greek yogurt parfait':    { cal: 150, pro: 9,    carb: 22,   fat: 3,    fiber: 1,    sugar: 16,  sodium: 70  },
};

/**
 * calculateNutrition(name, amount, unit)
 *
 * Auto-calculates { calories, protein, carbs, fats, fiber, sugar, sodium }
 * from the FOOD_DB lookup table.  Falls back to keyword-based estimation
 * for unknown foods so it never returns zeros.
 *
 * @param {string} name   food name (case-insensitive)
 * @param {number} amount quantity
 * @param {string} unit   'g' | 'ml' | 'oz' | 'cup' | 'tbsp' | 'tsp' | 'piece'
 * @returns {object}
 */
function calculateNutrition(name, amount, unit = 'g') {
  const key   = (name || '').toLowerCase().trim();
  const entry = FOOD_DB[key];

  // Unit → grams conversion table
  const unitToGrams = { g: 1, ml: 1, oz: 28.35, cup: 240, tbsp: 15, tsp: 5, piece: 1 };

  if (!entry) {
    // ── Fallback keyword estimator ──────────────────────────────────────────
    const grams = (unit === 'piece') ? amount * 90 : amount * (unitToGrams[unit] || 1);
    let c = 1.5, p = 0.10, cb = 0.15, f = 0.04;

    if (/chicken|turkey|fish|tuna|shrimp|beef|steak|salmon|meat|protein/i.test(name)) {
      c = 1.7; p = 0.28; cb = 0;    f = 0.07;
    } else if (/rice|pasta|bread|oat|potato|noodle|cereal|wrap/i.test(name)) {
      c = 1.3; p = 0.04; cb = 0.26; f = 0.01;
    } else if (/avocado|nut|almond|walnut|oil|butter|cheese|cream/i.test(name)) {
      c = 5.5; p = 0.10; cb = 0.05; f = 0.50;
    } else if (/salad|vegetable|veg|broccoli|spinach|kale|carrot/i.test(name)) {
      c = 0.25; p = 0.02; cb = 0.04; f = 0.003;
    } else if (/fruit|banana|apple|berry|orange|mango/i.test(name)) {
      c = 0.55; p = 0.007; cb = 0.13; f = 0.003;
    } else if (/milk|yogurt|dairy/i.test(name)) {
      c = 0.6; p = 0.032; cb = 0.048; f = 0.033;
    } else if (/shake|smoothie|drink|juice/i.test(name)) {
      c = 0.5; p = 0.020; cb = 0.10; f = 0.005;
    } else if (/bar|snack|biscuit|cookie|cake/i.test(name)) {
      c = 4.0; p = 0.070; cb = 0.45; f = 0.18;
    }

    return {
      calories: Math.round(grams * c),
      protein:  +(grams * p).toFixed(1),
      carbs:    +(grams * cb).toFixed(1),
      fats:     +(grams * f).toFixed(1),
      fiber:    +(grams * 0.02).toFixed(1),
      sugar:    +(grams * 0.05).toFixed(1),
      sodium:   Math.round(grams * 0.5),
    };
  }

  // ── Known food ────────────────────────────────────────────────────────────
  let factor;
  if (entry.unit === 'piece' || unit === 'piece') {
    // Entry values are per piece — multiply by count
    factor = amount;
  } else {
    const grams = amount * (unitToGrams[unit] || 1);
    factor = grams / 100;
  }

  return {
    calories: Math.round(entry.cal   * factor),
    protein:  +((entry.pro   || 0) * factor).toFixed(1),
    carbs:    +((entry.carb  || 0) * factor).toFixed(1),
    fats:     +((entry.fat   || 0) * factor).toFixed(1),
    fiber:    +((entry.fiber || 0) * factor).toFixed(1),
    sugar:    +((entry.sugar || 0) * factor).toFixed(1),
    sodium:   Math.round((entry.sodium || 0) * factor),
  };
}

// Export so the rest of the app can use it too
if (typeof module !== 'undefined') {
  module.exports.calculateNutrition = calculateNutrition;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  🤖  AI SUGGESTION LIBRARY  (per goal type)
// ═══════════════════════════════════════════════════════════════════════════════

const AI_LIBRARY = {
  weight_loss: {
    workouts: [
      {
        title: 'HIIT Fat Burner',
        type: 'HIIT', duration: 25, caloriesBurned: 340, intensity: 'very_high',
        description: '20s work / 10s rest — burpees, jump squats, mountain climbers. Maximum afterburn.',
        aiReason: 'HIIT produces 28% more fat loss than steady-state cardio (meta-analysis, 2022).',
        exercises: [
          { name: 'Burpees', sets: 4, reps: 10 },
          { name: 'Jump Squats', sets: 4, reps: 15 },
          { name: 'Mountain Climbers', sets: 4, duration: 30 },
          { name: 'High Knees', sets: 4, duration: 30 },
        ],
      },
      {
        title: 'Zone 2 Cardio Run',
        type: 'Running', duration: 45, caloriesBurned: 420, intensity: 'moderate',
        description: '60–70% max HR — the fat-oxidation sweet spot. Easy conversational pace.',
        aiReason: 'Zone 2 maximizes fat utilization per minute and builds mitochondrial density.',
        exercises: [{ name: 'Steady-State Run', duration: 45, distance: 5 }],
      },
      {
        title: 'Metabolic Strength Circuit',
        type: 'CrossFit', duration: 35, caloriesBurned: 390, intensity: 'high',
        description: 'Compound moves with minimal rest — keeps metabolic rate elevated 24–48h post-workout.',
        aiReason: 'Strength training increases resting metabolism by up to 7% for 72 hours.',
        exercises: [
          { name: 'Goblet Squat', sets: 3, reps: 15, weight: 16 },
          { name: 'Push-Ups', sets: 3, reps: 20 },
          { name: 'Dumbbell Row', sets: 3, reps: 12, weight: 12 },
          { name: 'Plank', sets: 3, duration: 45 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Aim for a 400–500 kcal deficit. Larger deficits risk muscle loss and metabolic adaptation.', category: 'calories' },
      { tip: 'Protein at 1.6g/kg bodyweight preserves lean mass while losing fat.', category: 'protein' },
      { tip: 'Eat slowly — satiety signals take 20 min to reach the brain. Put your fork down between bites.', category: 'habits' },
      { tip: 'Front-load calories: 40% of intake before 1 PM. Shown to accelerate weight loss 2.5×.', category: 'timing' },
      { tip: '500ml water 30 min before meals reduces calorie intake at that meal by ~13%.', category: 'hydration' },
      { tip: 'Sleep 7–9h: sleep deprivation raises ghrelin (hunger hormone) by 28%.', category: 'recovery' },
      { tip: 'Fibre goal: 30g/day. Reduces hunger, improves gut health, and lowers cardiovascular risk.', category: 'fiber' },
    ],
    macroSplit: { protein: 35, carbs: 35, fats: 30 },
    calorieOffset: -450,
  },

  muscle_gain: {
    workouts: [
      {
        title: 'Progressive Overload Upper Body',
        type: 'Strength', duration: 65, caloriesBurned: 380, intensity: 'high',
        description: 'Bench press, OHP, rows — add 2.5kg each session. Progressive overload is the #1 muscle driver.',
        aiReason: 'Compound pressing movements recruit 70%+ of upper body musculature simultaneously.',
        exercises: [
          { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80 },
          { name: 'Overhead Press', sets: 3, reps: 8, weight: 50 },
          { name: 'Barbell Row', sets: 4, reps: 8, weight: 70 },
          { name: 'Pull-Ups', sets: 3, reps: 8 },
          { name: 'Dumbbell Curl', sets: 3, reps: 12, weight: 14 },
        ],
      },
      {
        title: 'Squat & Deadlift Day',
        type: 'Strength', duration: 70, caloriesBurned: 450, intensity: 'very_high',
        description: 'The big two. Release the most testosterone and growth hormone of any movements.',
        aiReason: 'Lower body training spills over into full-body hypertrophy via hormonal response.',
        exercises: [
          { name: 'Barbell Squat', sets: 5, reps: 5, weight: 100 },
          { name: 'Romanian Deadlift', sets: 4, reps: 8, weight: 80 },
          { name: 'Leg Press', sets: 3, reps: 12, weight: 150 },
          { name: 'Calf Raise', sets: 4, reps: 20, weight: 60 },
        ],
      },
      {
        title: 'Hypertrophy Pull Day',
        type: 'Strength', duration: 60, caloriesBurned: 340, intensity: 'high',
        description: 'Volume-focused back + biceps in the 8–12 rep hypertrophy zone.',
        aiReason: '8–12 reps at 70–80% 1RM produces the highest muscle protein synthesis response.',
        exercises: [
          { name: 'Lat Pulldown', sets: 4, reps: 10, weight: 60 },
          { name: 'Seated Cable Row', sets: 4, reps: 10, weight: 55 },
          { name: 'Face Pulls', sets: 3, reps: 15, weight: 20 },
          { name: 'Hammer Curl', sets: 3, reps: 12, weight: 16 },
        ],
      },
    ],
    dietTips: [
      { tip: '250–350 kcal surplus for lean muscle gain — enough to build without excessive fat gain.', category: 'calories' },
      { tip: '2.0–2.2g protein per kg bodyweight. Spread across 4 meals for maximum synthesis.', category: 'protein' },
      { tip: 'Post-workout: 40g fast protein + 60g simple carbs within 30 min of training.', category: 'timing' },
      { tip: 'Pre-sleep: 40g casein (cottage cheese) raises overnight muscle protein synthesis by 22%.', category: 'timing' },
      { tip: 'Creatine monohydrate 5g/day — the most evidence-backed supplement for strength and size.', category: 'supplements' },
      { tip: 'Never skip carbs on training days — glycogen fuels the heavy work that builds muscle.', category: 'carbs' },
      { tip: '8+ hours sleep: 70% of growth hormone is released during deep sleep phases.', category: 'recovery' },
    ],
    macroSplit: { protein: 30, carbs: 45, fats: 25 },
    calorieOffset: +350,
  },

  endurance: {
    workouts: [
      {
        title: 'Long Slow Distance Run',
        type: 'Running', duration: 90, caloriesBurned: 780, intensity: 'low',
        description: 'Easy conversational pace for 12–15km. Builds aerobic base and fat oxidation.',
        aiReason: 'LSD training is the foundation of every elite endurance programme.',
        exercises: [{ name: 'LSD Run', duration: 90, distance: 13 }],
      },
      {
        title: 'Tempo Run',
        type: 'Running', duration: 40, caloriesBurned: 430, intensity: 'high',
        description: '10-min warm-up → 20-min tempo (lactate threshold pace) → 10-min cool-down.',
        aiReason: 'Tempo runs raise lactate threshold — the #1 predictor of endurance performance.',
        exercises: [
          { name: 'Warm-up Jog', duration: 10, distance: 2 },
          { name: 'Tempo Run', duration: 20, distance: 4 },
          { name: 'Cool-down', duration: 10, distance: 1.5 },
        ],
      },
      {
        title: '800m Interval Session',
        type: 'Running', duration: 50, caloriesBurned: 520, intensity: 'very_high',
        description: '6×800m at 5K race pace with 2-min recovery jogs. Best VO₂ max builder.',
        aiReason: 'Intervals at VO₂ max pace increase aerobic capacity 3× faster than easy running alone.',
        exercises: [
          { name: '800m Interval', sets: 6, distance: 0.8 },
          { name: 'Recovery Jog', sets: 5, duration: 2 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Carb-load 48h before events: 8–10g carbs/kg fills glycogen stores to maximum.', category: 'carbs' },
      { tip: 'During runs >60 min consume 30–60g carbs/hour via gels, dates, or sports drink.', category: 'fueling' },
      { tip: 'Electrolytes: lose up to 1g sodium/hour sweating — replace with salt tabs.', category: 'hydration' },
      { tip: 'Recovery meal within 30 min: 3:1 carb:protein ratio restores glycogen fastest.', category: 'recovery' },
      { tip: 'Beetroot juice 2–3h pre-run increases nitric oxide and reduces oxygen cost by 3%.', category: 'supplements' },
      { tip: 'Tart cherry juice daily reduces muscle soreness by 33% in endurance athletes.', category: 'recovery' },
      { tip: 'Never undereat — chronic energy deficiency (RED-S) crushes performance and hormonal health.', category: 'calories' },
    ],
    macroSplit: { protein: 20, carbs: 55, fats: 25 },
    calorieOffset: +100,
  },

  flexibility: {
    workouts: [
      {
        title: 'Full Body Yin Yoga',
        type: 'Yoga', duration: 60, caloriesBurned: 130, intensity: 'low',
        description: 'Passive poses held 3–5 min to target deep connective tissue (fascia, ligaments, tendons).',
        aiReason: 'Yin yoga increases range of motion 40% more than dynamic stretching alone.',
        exercises: [
          { name: 'Pigeon Pose', duration: 5 },
          { name: 'Butterfly Stretch', duration: 4 },
          { name: 'Dragon Pose', duration: 5 },
          { name: 'Supine Twist', duration: 3 },
        ],
      },
      {
        title: 'Mobility Flow (CARs)',
        type: 'Pilates', duration: 40, caloriesBurned: 150, intensity: 'moderate',
        description: 'Hip circles, thoracic rotations, shoulder CARs — controlled articular rotations.',
        aiReason: 'Controlled articular rotations improve joint health and reduce injury risk by 50%.',
        exercises: [
          { name: 'Hip 90/90s', sets: 2, duration: 3 },
          { name: 'Thoracic Rotations', sets: 2, reps: 10 },
          { name: 'Shoulder CARs', sets: 2, reps: 10 },
          { name: 'Ankle Circles', sets: 2, reps: 15 },
        ],
      },
      {
        title: 'Vinyasa Flow Yoga',
        type: 'Yoga', duration: 50, caloriesBurned: 210, intensity: 'moderate',
        description: 'Dynamic sequences linking breath to movement — strength meets flexibility.',
        aiReason: 'Vinyasa practitioners show 35% better balance and 25% greater hamstring flexibility.',
        exercises: [
          { name: 'Sun Salutation A', sets: 5 },
          { name: 'Warrior Sequence', sets: 3 },
          { name: 'Balance Poses', duration: 10 },
          { name: 'Savasana', duration: 5 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Omega-3s (salmon, walnuts, flaxseed) reduce joint inflammation markers by 30%.', category: 'antiInflammatory' },
      { tip: 'Turmeric + black pepper (curcumin) reduces DOMS by 22% and aids connective tissue repair.', category: 'supplements' },
      { tip: 'Collagen peptides 15g + vitamin C pre-workout increases tendon collagen synthesis.', category: 'supplements' },
      { tip: 'Even 2% dehydration reduces tissue pliability — stay consistently hydrated.', category: 'hydration' },
      { tip: 'Magnesium glycinate before bed reduces cramping and promotes deeper recovery sleep.', category: 'supplements' },
      { tip: 'Bone broth provides glycine, proline, hydroxyproline — key for joint cartilage health.', category: 'foods' },
      { tip: 'Anti-inflammatory foods: berries, leafy greens, ginger, fatty fish — eat them daily.', category: 'foods' },
    ],
    macroSplit: { protein: 25, carbs: 45, fats: 30 },
    calorieOffset: -100,
  },

  general_fitness: {
    workouts: [
      {
        title: 'Full Body Functional',
        type: 'Strength', duration: 45, caloriesBurned: 300, intensity: 'moderate',
        description: 'Compound movements targeting all major muscle groups — the most efficient training style.',
        aiReason: 'Full-body training 3×/week produces equal hypertrophy to splits with better hormonal response.',
        exercises: [
          { name: 'Goblet Squat', sets: 3, reps: 12, weight: 20 },
          { name: 'Push-Ups', sets: 3, reps: 15 },
          { name: 'Dumbbell Row', sets: 3, reps: 12, weight: 15 },
          { name: 'Romanian DL', sets: 3, reps: 10, weight: 40 },
          { name: 'Plank', sets: 3, duration: 40 },
        ],
      },
      {
        title: 'Cardio + Core Combo',
        type: 'Cardio', duration: 35, caloriesBurned: 320, intensity: 'moderate',
        description: '20 min moderate cardio + 15 min core work — balanced cardiovascular and strength stimulus.',
        aiReason: 'Combining cardio with core work improves posture, reduces back pain, and boosts energy.',
        exercises: [
          { name: 'Rowing Machine', duration: 20 },
          { name: 'Plank Hold', sets: 3, duration: 45 },
          { name: 'Dead Bug', sets: 3, reps: 10 },
          { name: 'Bird Dog', sets: 3, reps: 12 },
        ],
      },
      {
        title: 'Active Recovery Walk',
        type: 'Cardio', duration: 30, caloriesBurned: 120, intensity: 'low',
        description: '20-min brisk walk + 10-min full-body stretch. Perfect for rest-day recovery.',
        aiReason: 'Active recovery increases blood flow and removes metabolic waste 2× faster than complete rest.',
        exercises: [
          { name: 'Brisk Walk', duration: 20, distance: 2.5 },
          { name: 'Hip Flexor Stretch', sets: 2, duration: 2 },
          { name: 'Hamstring Stretch', sets: 2, duration: 2 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Eat the rainbow — 5 different coloured vegetables daily covers your full micronutrient spectrum.', category: 'nutrition' },
      { tip: 'The 80/20 rule: eat clean 80% of the time and don\'t stress about the other 20%.', category: 'habits' },
      { tip: 'Meal prep Sunday: 3–4 protein sources + 2–3 grain bases to mix and match all week.', category: 'habits' },
      { tip: 'Balanced plate: ½ vegetables, ¼ lean protein, ¼ complex carbs at every main meal.', category: 'portioning' },
      { tip: 'Track food for 2 weeks — most people discover 500+ hidden calories they never noticed.', category: 'awareness' },
      { tip: '30g+ fibre daily reduces cardiovascular risk by 35% and improves satiety significantly.', category: 'fiber' },
      { tip: 'Avoid ultra-processed foods (>5 unrecognisable ingredients) — linked to 58% higher obesity risk.', category: 'habits' },
    ],
    macroSplit: { protein: 25, carbs: 45, fats: 30 },
    calorieOffset: 0,
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
//  👤  USERS
// ═══════════════════════════════════════════════════════════════════════════════

const USERS = [
  {
    name: 'Admin User',      email: 'admin@fitpulse.com', password: 'admin123', role: 'admin',
    profile: { age: 30, gender: 'male',   height: 180, weight: 80,  fitnessLevel: 'advanced',     goal: 'muscle_gain'    }, waterGoal: 2500,
  },
  {
    name: 'Alex Johnson',    email: 'alex@fitpulse.com',  password: 'demo123',  role: 'user',
    profile: { age: 28, gender: 'male',   height: 178, weight: 85,  fitnessLevel: 'intermediate', goal: 'weight_loss'    }, waterGoal: 2200,
  },
  {
    name: 'Sarah Chen',      email: 'sarah@fitpulse.com', password: 'demo123',  role: 'user',
    profile: { age: 25, gender: 'female', height: 165, weight: 60,  fitnessLevel: 'beginner',     goal: 'general_fitness'}, waterGoal: 2000,
  },
  {
    name: 'Marcus Williams', email: 'marcus@fitpulse.com',password: 'demo123',  role: 'user',
    profile: { age: 34, gender: 'male',   height: 185, weight: 92,  fitnessLevel: 'advanced',     goal: 'muscle_gain'    }, waterGoal: 3000,
  },
  {
    name: 'Demo User',       email: 'demo@fitpulse.com',  password: 'demo123',  role: 'user',
    profile: { age: 27, gender: 'female', height: 170, weight: 65,  fitnessLevel: 'intermediate', goal: 'endurance'      }, waterGoal: 2200,
  },
  {
    name: 'Priya Sharma',    email: 'priya@fitpulse.com', password: 'demo123',  role: 'user',
    profile: { age: 29, gender: 'female', height: 162, weight: 56,  fitnessLevel: 'beginner',     goal: 'flexibility'    }, waterGoal: 1800,
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  🍽️  MEAL PLANS  (raw food items — macros auto-calculated)
// ═══════════════════════════════════════════════════════════════════════════════

const MEAL_PLANS = {
  weight_loss: [
    {
      breakfast: [
        { name: 'oatmeal (cooked)',       amount: 200, unit: 'g' },
        { name: 'blueberries',            amount: 80,  unit: 'g' },
        { name: 'greek yogurt',           amount: 150, unit: 'g' },
      ],
      lunch: [
        { name: 'grilled chicken breast', amount: 180, unit: 'g' },
        { name: 'brown rice (cooked)',    amount: 120, unit: 'g' },
        { name: 'broccoli',              amount: 150, unit: 'g' },
      ],
      dinner: [
        { name: 'salmon fillet',          amount: 180, unit: 'g' },
        { name: 'sweet potato (cooked)',  amount: 180, unit: 'g' },
        { name: 'spinach',               amount: 100, unit: 'g' },
      ],
      snacks: [
        { name: 'almonds',               amount: 25,  unit: 'g' },
        { name: 'apple',                 amount: 1,   unit: 'piece' },
      ],
    },
    {
      breakfast: [
        { name: 'egg',                   amount: 3,   unit: 'piece' },
        { name: 'whole wheat bread',     amount: 60,  unit: 'g' },
        { name: 'avocado',              amount: 60,  unit: 'g' },
      ],
      lunch: [
        { name: 'turkey breast',         amount: 150, unit: 'g' },
        { name: 'quinoa (cooked)',       amount: 150, unit: 'g' },
        { name: 'kale',                  amount: 80,  unit: 'g' },
      ],
      dinner: [
        { name: 'tilapia',              amount: 200, unit: 'g' },
        { name: 'zucchini',             amount: 150, unit: 'g' },
        { name: 'bell pepper',          amount: 100, unit: 'g' },
      ],
      snacks: [
        { name: 'cottage cheese',       amount: 150, unit: 'g' },
        { name: 'strawberries',         amount: 100, unit: 'g' },
      ],
    },
  ],

  muscle_gain: [
    {
      breakfast: [
        { name: 'oats (dry)',            amount: 100, unit: 'g' },
        { name: 'whey protein powder',   amount: 30,  unit: 'g' },
        { name: 'banana',               amount: 1,   unit: 'piece' },
        { name: 'whole milk',           amount: 300, unit: 'ml' },
      ],
      lunch: [
        { name: 'chicken breast',        amount: 250, unit: 'g' },
        { name: 'white rice (cooked)',   amount: 250, unit: 'g' },
        { name: 'broccoli',             amount: 150, unit: 'g' },
        { name: 'olive oil',            amount: 10,  unit: 'ml' },
      ],
      dinner: [
        { name: 'ground beef (90% lean)', amount: 200, unit: 'g' },
        { name: 'pasta (cooked)',        amount: 250, unit: 'g' },
        { name: 'tomato',               amount: 150, unit: 'g' },
        { name: 'cheddar cheese',       amount: 30,  unit: 'g' },
      ],
      snacks: [
        { name: 'protein bar',          amount: 1,   unit: 'piece' },
        { name: 'cottage cheese',       amount: 200, unit: 'g' },
        { name: 'walnuts',             amount: 30,  unit: 'g' },
      ],
    },
    {
      breakfast: [
        { name: 'egg',                  amount: 5,   unit: 'piece' },
        { name: 'whole wheat bread',    amount: 90,  unit: 'g' },
        { name: 'avocado',             amount: 80,  unit: 'g' },
        { name: 'orange',              amount: 1,   unit: 'piece' },
      ],
      lunch: [
        { name: 'steak (sirloin)',      amount: 220, unit: 'g' },
        { name: 'brown rice (cooked)', amount: 200, unit: 'g' },
        { name: 'sweet potato (cooked)', amount: 150, unit: 'g' },
      ],
      dinner: [
        { name: 'salmon fillet',        amount: 220, unit: 'g' },
        { name: 'quinoa (cooked)',      amount: 200, unit: 'g' },
        { name: 'spinach',             amount: 120, unit: 'g' },
      ],
      snacks: [
        { name: 'greek yogurt',        amount: 200, unit: 'g' },
        { name: 'granola',             amount: 40,  unit: 'g' },
        { name: 'protein shake (mixed)', amount: 350, unit: 'ml' },
      ],
    },
  ],

  endurance: [
    {
      breakfast: [
        { name: 'oats (dry)',           amount: 80,  unit: 'g' },
        { name: 'banana',              amount: 1,   unit: 'piece' },
        { name: 'blueberries',         amount: 80,  unit: 'g' },
        { name: 'whole milk',          amount: 200, unit: 'ml' },
      ],
      lunch: [
        { name: 'pasta (cooked)',       amount: 300, unit: 'g' },
        { name: 'chicken breast',       amount: 150, unit: 'g' },
        { name: 'tomato',              amount: 100, unit: 'g' },
        { name: 'olive oil',           amount: 15,  unit: 'ml' },
      ],
      dinner: [
        { name: 'salmon fillet',        amount: 180, unit: 'g' },
        { name: 'sweet potato (cooked)', amount: 200, unit: 'g' },
        { name: 'broccoli',            amount: 150, unit: 'g' },
      ],
      snacks: [
        { name: 'rice cake',           amount: 30,  unit: 'g' },
        { name: 'peanut butter',       amount: 20,  unit: 'g' },
        { name: 'orange',             amount: 1,   unit: 'piece' },
      ],
    },
  ],

  flexibility: [
    {
      breakfast: [
        { name: 'greek yogurt',         amount: 200, unit: 'g' },
        { name: 'blueberries',         amount: 100, unit: 'g' },
        { name: 'granola',             amount: 30,  unit: 'g' },
      ],
      lunch: [
        { name: 'chickpeas (cooked)',   amount: 200, unit: 'g' },
        { name: 'quinoa (cooked)',      amount: 150, unit: 'g' },
        { name: 'kale',                amount: 100, unit: 'g' },
        { name: 'avocado',            amount: 60,  unit: 'g' },
      ],
      dinner: [
        { name: 'salmon fillet',        amount: 180, unit: 'g' },
        { name: 'brown rice (cooked)', amount: 150, unit: 'g' },
        { name: 'spinach',             amount: 120, unit: 'g' },
      ],
      snacks: [
        { name: 'almonds',             amount: 30,  unit: 'g' },
        { name: 'apple',              amount: 1,   unit: 'piece' },
        { name: 'dark chocolate (70%)', amount: 20, unit: 'g' },
      ],
    },
  ],

  general_fitness: [
    {
      breakfast: [
        { name: 'egg',                  amount: 3,   unit: 'piece' },
        { name: 'whole wheat bread',    amount: 60,  unit: 'g' },
        { name: 'avocado',             amount: 70,  unit: 'g' },
        { name: 'orange',             amount: 1,   unit: 'piece' },
      ],
      lunch: [
        { name: 'chicken breast',       amount: 180, unit: 'g' },
        { name: 'brown rice (cooked)', amount: 150, unit: 'g' },
        { name: 'bell pepper',         amount: 100, unit: 'g' },
        { name: 'broccoli',           amount: 100, unit: 'g' },
      ],
      dinner: [
        { name: 'salmon fillet',        amount: 180, unit: 'g' },
        { name: 'sweet potato (cooked)', amount: 180, unit: 'g' },
        { name: 'spinach',             amount: 100, unit: 'g' },
      ],
      snacks: [
        { name: 'greek yogurt',        amount: 150, unit: 'g' },
        { name: 'almonds',            amount: 20,  unit: 'g' },
        { name: 'banana',             amount: 1,   unit: 'piece' },
      ],
    },
  ],
};

// ═══════════════════════════════════════════════════════════════════════════════
//  🏋️  WORKOUT TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════════

const WORKOUT_TEMPLATES = [
  { title: 'Morning Jog',          type: 'Running',  duration: 30, cal: 280, intensity: 'moderate' },
  { title: '5K Run',               type: 'Running',  duration: 25, cal: 310, intensity: 'high' },
  { title: 'Long Distance Run',    type: 'Running',  duration: 60, cal: 580, intensity: 'moderate' },
  { title: 'Cycling Endurance',    type: 'Cycling',  duration: 75, cal: 600, intensity: 'moderate' },
  { title: 'Spin Class',           type: 'Cycling',  duration: 45, cal: 520, intensity: 'high' },
  { title: 'Swim Laps',            type: 'Swimming', duration: 45, cal: 390, intensity: 'moderate' },
  { title: 'HIIT Fat Burner',      type: 'HIIT',     duration: 25, cal: 340, intensity: 'very_high' },
  { title: 'Tabata Training',      type: 'HIIT',     duration: 20, cal: 290, intensity: 'very_high' },
  { title: 'Chest & Triceps',      type: 'Strength', duration: 60, cal: 330, intensity: 'high' },
  { title: 'Back & Biceps',        type: 'Strength', duration: 65, cal: 340, intensity: 'high' },
  { title: 'Leg Day',              type: 'Strength', duration: 70, cal: 440, intensity: 'very_high' },
  { title: 'Shoulder & Traps',     type: 'Strength', duration: 55, cal: 280, intensity: 'high' },
  { title: 'Full Body Strength',   type: 'Strength', duration: 60, cal: 360, intensity: 'high' },
  { title: 'Core & Abs',           type: 'Strength', duration: 30, cal: 180, intensity: 'moderate' },
  { title: 'Morning Yoga Flow',    type: 'Yoga',     duration: 45, cal: 130, intensity: 'low' },
  { title: 'Yin Yoga',             type: 'Yoga',     duration: 60, cal: 100, intensity: 'low' },
  { title: 'Power Yoga',           type: 'Yoga',     duration: 50, cal: 210, intensity: 'moderate' },
  { title: 'Pilates Mat Work',     type: 'Pilates',  duration: 45, cal: 160, intensity: 'moderate' },
  { title: 'CrossFit WOD',         type: 'CrossFit', duration: 35, cal: 410, intensity: 'very_high' },
  { title: 'Jump Rope Circuit',    type: 'Cardio',   duration: 20, cal: 260, intensity: 'high' },
  { title: 'Active Recovery Walk', type: 'Cardio',   duration: 30, cal: 120, intensity: 'low' },
];

const MOODS = ['great', 'good', 'okay', 'tired', 'exhausted'];

// ═══════════════════════════════════════════════════════════════════════════════
//  🎯  GOAL TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════════

const GOAL_TEMPLATES = [
  { title: 'Lose 8kg Body Fat',        type: 'weight_loss',       target: { value: 8,     unit: 'kg' },           current: { value: 3.2  }, priority: 'high',   days: 90,  notes: 'Targeting 0.5–1kg/week' },
  { title: 'Bench Press 100kg',        type: 'muscle_gain',       target: { value: 100,   unit: 'kg' },           current: { value: 80   }, priority: 'high',   days: 120, notes: 'Progressive overload +2.5kg every 2 weeks' },
  { title: 'Run a 10K',               type: 'endurance',          target: { value: 10,    unit: 'km' },           current: { value: 6    }, priority: 'medium', days: 60,  notes: 'Following Couch to 10K plan' },
  { title: 'Work Out 4× Per Week',    type: 'workout_frequency',  target: { value: 4,     unit: 'workouts/week' }, current: { value: 2    }, priority: 'medium', days: 30,  notes: 'Building a consistent routine' },
  { title: 'Daily Yoga Practice',     type: 'flexibility',        target: { value: 30,    unit: 'sessions' },     current: { value: 12   }, priority: 'low',    days: 60,  notes: 'Daily stretching and yoga' },
  { title: '10,000 Steps Daily',      type: 'steps',              target: { value: 10000, unit: 'steps' },        current: { value: 7800 }, priority: 'low',    days: 30,  notes: 'Using a pedometer to track' },
  { title: 'Calorie Deficit 30 Days', type: 'calorie_deficit',    target: { value: 500,   unit: 'cal/day' },      current: { value: 400  }, priority: 'medium', days: 30,  notes: 'Staying in a consistent deficit' },
  // Completed
  { title: '30-Day Plank Challenge',  type: 'custom',             target: { value: 30,    unit: 'days' },         current: { value: 30   }, priority: 'low',    days: 30,  notes: 'Started 20s → ended 3 min! 🏆', status: 'completed' },
  { title: 'Drink 2L Water Daily',   type: 'custom',              target: { value: 30,    unit: 'days completed' }, current: { value: 30 }, priority: 'medium', days: 30,  notes: 'Crushed it! 💧', status: 'completed' },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  🌱  SEED FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function seedUsers() {
  log.section('Seeding Users');
  const created = [];
  for (const u of USERS) {
    const hashed = await bcrypt.hash(u.password, 12);
    const user   = await User.create({
      name: u.name, email: u.email, password: hashed, role: u.role,
      profile:      u.profile,
      waterIntake:  { daily: rand(400, 1600), goal: u.waterGoal, lastReset: new Date() },
      preferences:  { theme: 'dark', notifications: true, units: 'metric' },
      isActive:     true,
    });
    created.push(user);
    log.success(`${u.name.padEnd(18)} ${C.grey}${u.email}${C.reset}  pass: ${C.cyan}${u.password}${C.reset}${u.role === 'admin' ? `  ${C.magenta}[ADMIN]${C.reset}` : ''}`);
  }
  return created;
}

async function seedWorkouts(users) {
  log.section('Seeding Workouts  (with AI exercise data)');
  let total = 0;
  for (const user of users) {
    const count   = rand(10, 14);
    let totalCal  = 0, totalDur = 0;
    for (let i = 0; i < count; i++) {
      const tpl     = pick(WORKOUT_TEMPLATES);
      const goal    = user.profile.goal || 'general_fitness';
      const aiData  = AI_LIBRARY[goal];
      const aiMatch = aiData?.workouts?.find((w) => w.type === tpl.type);

      const w = await Workout.create({
        user:          user._id,
        title:         tpl.title,
        type:          tpl.type,
        duration:      Math.max(10, tpl.duration + rand(-8, 8)),
        caloriesBurned: Math.max(50, tpl.cal + rand(-60, 60)),
        date:          daysAgo(rand(0, 29)),
        intensity:     tpl.intensity,
        mood:          pick(MOODS),
        exercises:     aiMatch?.exercises || [],
        isCompleted:   true,
        isFavorite:    Math.random() > 0.8,
        notes:         aiMatch ? `AI: ${aiMatch.aiReason.slice(0, 80)}` : '',
      });
      totalCal += w.caloriesBurned;
      totalDur += w.duration;
    }
    await User.findByIdAndUpdate(user._id, {
      'stats.totalWorkouts':       count,
      'stats.totalCaloriesBurned': totalCal,
      'stats.totalDuration':       totalDur,
      'stats.streak':              rand(1, 14),
      'stats.lastWorkoutDate':     daysAgo(rand(0, 2)),
    });
    total += count;
    log.success(`${count} workouts  →  ${user.name}`);
  }
  log.info(`Total workouts: ${total}`);
}

async function seedNutrition(users) {
  log.section('Seeding Nutrition  (auto-calculated macros)');

  for (const user of users) {
    const goal  = user.profile.goal || 'general_fitness';
    const plans = MEAL_PLANS[goal] || MEAL_PLANS.general_fitness;
    let daysDone = 0;

    for (let day = 0; day < 21; day++) {
      const date    = midnight(day);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const exists = await Nutrition.findOne({
        user: user._id,
        date: { $gte: date, $lt: nextDay },
      });
      if (exists) { continue; }

      const plan = pick(plans);

      // ── AUTO-CALCULATE every item's nutrition ──────────────────────────────
      const buildItems = (rawList) =>
        (rawList || []).map(({ name, amount, unit }) => {
          const n = calculateNutrition(name, amount, unit);
          return { name, amount, unit, ...n };
        });

      await Nutrition.create({
        user: user._id,
        date,
        meals: {
          breakfast: buildItems(plan.breakfast),
          lunch:     buildItems(plan.lunch),
          dinner:    buildItems(plan.dinner),
          snacks:    buildItems(plan.snacks),
        },
        waterIntake: rand(1200, 2800),
        mood:        pick(['great', 'good', 'okay', 'bad']),
        notes: day === 0 ? 'Auto-calculated by FitPulse nutrition engine' : '',
      });
      daysDone++;
    }

    // Show today's totals
    const todayLog = await Nutrition.findOne({
      user: user._id,
      date: { $gte: midnight(0) },
    });
    const t = todayLog?.totals || {};
    log.success(
      `${user.name.padEnd(18)} 21-day log  ${C.grey}today ≈ ${t.calories || 0}kcal | ` +
      `P:${t.protein || 0}g C:${t.carbs || 0}g F:${t.fats || 0}g${C.reset}`
    );
  }
}

async function seedGoals(users) {
  log.section('Seeding Goals');
  for (const user of users) {
    const active    = GOAL_TEMPLATES.filter((g) => !g.status);
    const completed = GOAL_TEMPLATES.filter((g) => g.status === 'completed');
    const chosen    = [...pickN(active, 3), pick(completed)];

    for (const tmpl of chosen) {
      const startDate = daysAgo(rand(5, 20));
      const endDate   = new Date(startDate);
      endDate.setDate(endDate.getDate() + tmpl.days);
      await Goal.create({
        user:      user._id,
        title:     tmpl.title,
        type:      tmpl.type,
        target:    tmpl.target,
        current:   tmpl.current,
        startDate,
        endDate,
        status:    tmpl.status || 'active',
        priority:  tmpl.priority,
        notes:     tmpl.notes,
      });
    }
    log.success(`4 goals  →  ${user.name}`);
  }
}

// ─── TDEE helper ──────────────────────────────────────────────────────────────
function computeTDEE(profile, calorieOffset = 0) {
  const { weight, height, age, gender } = profile;
  if (!weight || !height || !age) return null;
  const bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  return Math.round(bmr * 1.55) + calorieOffset;
}

// ─── Pretty AI preview ────────────────────────────────────────────────────────
function printAIPreview(users) {
  log.section('AI Suggestion Preview  (per-user goal)');
  for (const user of users) {
    const goal = user.profile?.goal || 'general_fitness';
    const ai   = AI_LIBRARY[goal];
    if (!ai) continue;
    const w    = ai.workouts[0];
    const tdee = computeTDEE(user.profile, ai.calorieOffset);
    const m    = ai.macroSplit;
    log.info(`${C.bold}${user.name}${C.reset} ${C.grey}(${goal})${C.reset}`);
    console.log(`         Workout  : ${C.cyan}${w.title}${C.reset}  ${w.duration}min · ~${w.caloriesBurned}kcal`);
    console.log(`         Reason   : ${C.grey}${w.aiReason.slice(0, 70)}…${C.reset}`);
    console.log(`         Calories : ${C.green}${tdee ?? '—'} kcal/day${C.reset}`);
    console.log(`         Macros   : ${C.yellow}P:${m.protein}%  C:${m.carbs}%  F:${m.fats}%${C.reset}`);
    console.log(`         Tips     : ${ai.dietTips.length} personalised tips seeded`);
  }
}

// ─── calculateNutrition demo table ───────────────────────────────────────────
function printNutritionDemo() {
  console.log(`\n${C.bold}🧮  AUTO NUTRITION CALCULATOR DEMO${C.reset}`);
  console.log('─'.repeat(70));
  console.log(`  ${'Food'.padEnd(26)} ${'Amt'.padStart(4)} ${'Unit'.padEnd(7)} ${'Cal'.padStart(5)}  ${'Prot'.padStart(6)}  ${'Carb'.padStart(6)}  ${'Fat'.padStart(5)}`);
  console.log('─'.repeat(70));
  const demos = [
    ['chicken breast',      200, 'g'],
    ['oats (dry)',          80,  'g'],
    ['almonds',             30,  'g'],
    ['egg',                 3,   'piece'],
    ['avocado',             100, 'g'],
    ['salmon fillet',       180, 'g'],
    ['banana',              1,   'piece'],
    ['protein shake (mixed)', 350, 'ml'],
    ['peanut butter',       20,  'g'],
    ['mystery_superfood_x', 150, 'g'],  // tests fallback estimator
  ];
  for (const [name, amt, unit] of demos) {
    const n = calculateNutrition(name, amt, unit);
    const known = !!FOOD_DB[name.toLowerCase()];
    console.log(
      `  ${name.padEnd(26)} ${String(amt).padStart(4)} ${unit.padEnd(7)} ` +
      `${C.yellow}${String(n.calories).padStart(5)}kcal${C.reset}` +
      `  ${C.green}${String(n.protein).padStart(5)}g P${C.reset}` +
      `  ${C.cyan}${String(n.carbs).padStart(5)}g C${C.reset}` +
      `  ${String(n.fats).padStart(4)}g F` +
      `  ${known ? '' : C.grey + '(estimated)' + C.reset}`
    );
  }
  console.log('─'.repeat(70));
}

// ═══════════════════════════════════════════════════════════════════════════════
//  🚀  MAIN
// ═══════════════════════════════════════════════════════════════════════════════

async function destroyData() {
  log.section('Destroying Existing Data');
  const [u, w, n, g] = await Promise.all([
    User.deleteMany({}), Workout.deleteMany({}),
    Nutrition.deleteMany({}), Goal.deleteMany({}),
  ]);
  log.warn(`Deleted  ${u.deletedCount} users · ${w.deletedCount} workouts · ${n.deletedCount} nutrition logs · ${g.deletedCount} goals`);
}

async function main() {
  const args    = process.argv.slice(2);
  const destroy = args.includes('--destroy');
  const append  = args.includes('--append');
  const start   = Date.now();

  console.log(`\n${C.bold}${C.green}╔══════════════════════════════════════════════╗
║   FitPulse Advanced Seeder  v2.0  🌱       ║
╚══════════════════════════════════════════════╝${C.reset}`);

  try {
    log.info('Connecting to MongoDB…');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    log.success('MongoDB connected\n');

    if (destroy) {
      await destroyData();
    } else {
      if (!append) await destroyData();
      const users = await seedUsers();
      await seedWorkouts(users);
      await seedNutrition(users);
      await seedGoals(users);
      printAIPreview(users);
      printNutritionDemo();

      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`\n${C.bold}${C.green}✅  Seed complete in ${elapsed}s${C.reset}`);

      console.log(`\n${C.bold}📋  LOGIN CREDENTIALS${C.reset}`);
      console.log('─'.repeat(56));
      for (const u of USERS) {
        const tag = u.role === 'admin' ? `  ${C.magenta}👑 ADMIN${C.reset}` : '';
        console.log(`  ${C.cyan}${u.email.padEnd(26)}${C.reset}  ${C.yellow}${u.password}${C.reset}${tag}`);
      }
      console.log('─'.repeat(56) + '\n');
    }
  } catch (err) {
    log.error(`Seeder failed: ${err.message}`);
    console.error(err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    log.info('Disconnected from MongoDB');
    process.exit(0);
  }
}

main();
