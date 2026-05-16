/**
 * FitPulse — AI Controller (Enhanced v2)
 * Workout suggestions, diet tips, TDEE, macro targets,
 * food auto-calculation, BMI, food search
 */

'use strict';

const User    = require('../models/User');
const Workout = require('../models/Workout');
const {
  calculateNutrition,
  calculateNutritionBulk,
  computeTDEE,
  computeBMI,
  computeIdealWeight,
  getMacroGrams,
  searchFoodDB,
} = require('../utils/nutritionCalc');

// ─── AI Content Library ────────────────────────────────────────────────────────
const AI_LIBRARY = {
  weight_loss: {
    workouts: [
      {
        title: 'HIIT Fat Burner', type: 'HIIT', duration: 25, caloriesBurned: 340, intensity: 'very_high',
        description: '20s work / 10s rest — burpees, jump squats, mountain climbers. Maximum afterburn.',
        aiReason: 'HIIT produces 28% more fat loss than steady-state cardio per minute of exercise.',
        exercises: [
          { name: 'Burpees', sets: 4, reps: 10 },
          { name: 'Jump Squats', sets: 4, reps: 15 },
          { name: 'Mountain Climbers', sets: 4, duration: 30 },
          { name: 'High Knees', sets: 4, duration: 30 },
        ],
      },
      {
        title: 'Zone 2 Cardio Run', type: 'Running', duration: 45, caloriesBurned: 420, intensity: 'moderate',
        description: 'Keep HR at 60–70% max — the fat-oxidation sweet spot.',
        aiReason: 'Zone 2 maximizes fat utilization per minute and builds mitochondrial density.',
        exercises: [{ name: 'Steady-State Run', duration: 45, distance: 5 }],
      },
      {
        title: 'Metabolic Strength Circuit', type: 'CrossFit', duration: 35, caloriesBurned: 390, intensity: 'high',
        description: 'Compound moves, minimal rest — elevates metabolism 24–48h post-workout.',
        aiReason: 'Strength training raises resting metabolic rate by up to 7% for 72 hours.',
        exercises: [
          { name: 'Goblet Squat', sets: 3, reps: 15, weight: 16 },
          { name: 'Push-Ups', sets: 3, reps: 20 },
          { name: 'Dumbbell Row', sets: 3, reps: 12, weight: 12 },
          { name: 'Plank', sets: 3, duration: 45 },
        ],
      },
      {
        title: 'Cycling Fat Burn', type: 'Cycling', duration: 60, caloriesBurned: 500, intensity: 'moderate',
        description: 'Low-impact steady cardio — easy on joints, great for sustained fat burn.',
        aiReason: 'Moderate cycling burns fat efficiently while preserving lean muscle.',
        exercises: [{ name: 'Steady Cycling', duration: 60, distance: 20 }],
      },
    ],
    dietTips: [
      { tip: 'Aim for a 400–500 kcal deficit. Larger deficits risk muscle loss and metabolic adaptation.', category: 'calories' },
      { tip: '1.6g protein per kg bodyweight preserves lean mass while losing fat.', category: 'protein' },
      { tip: 'Eat slowly — satiety signals take 20 min to reach the brain.', category: 'habits' },
      { tip: 'Front-load calories: 40% of intake before 1 PM accelerates weight loss 2.5×.', category: 'timing' },
      { tip: '500ml water 30 min before meals reduces calorie intake by ~13%.', category: 'hydration' },
      { tip: 'Sleep 7–9h: deprivation raises ghrelin (hunger hormone) by 28%.', category: 'recovery' },
      { tip: '30g+ fibre daily reduces hunger, improves gut health, lowers cardiovascular risk.', category: 'fiber' },
    ],
    macroSplit: { protein: 35, carbs: 35, fats: 30 },
    calorieOffset: -450,
  },
  muscle_gain: {
    workouts: [
      {
        title: 'Progressive Overload Upper', type: 'Strength', duration: 65, caloriesBurned: 380, intensity: 'high',
        description: 'Bench press, OHP, rows — add 2.5kg each session. The #1 muscle driver.',
        aiReason: 'Compound pressing movements recruit 70%+ of upper body musculature at once.',
        exercises: [
          { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80 },
          { name: 'Overhead Press', sets: 3, reps: 8, weight: 50 },
          { name: 'Barbell Row', sets: 4, reps: 8, weight: 70 },
          { name: 'Pull-Ups', sets: 3, reps: 8 },
          { name: 'Dumbbell Curl', sets: 3, reps: 12, weight: 14 },
        ],
      },
      {
        title: 'Squat & Deadlift Day', type: 'Strength', duration: 70, caloriesBurned: 450, intensity: 'very_high',
        description: 'The big two — release the most testosterone and GH of any exercise.',
        aiReason: 'Lower body training triggers full-body hypertrophy via hormonal cascade.',
        exercises: [
          { name: 'Barbell Squat', sets: 5, reps: 5, weight: 100 },
          { name: 'Romanian Deadlift', sets: 4, reps: 8, weight: 80 },
          { name: 'Leg Press', sets: 3, reps: 12, weight: 150 },
          { name: 'Calf Raise', sets: 4, reps: 20, weight: 60 },
        ],
      },
      {
        title: 'Hypertrophy Pull Day', type: 'Strength', duration: 60, caloriesBurned: 340, intensity: 'high',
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
      { tip: '250–350 kcal surplus for lean muscle gain — enough to build without excessive fat.', category: 'calories' },
      { tip: '2.0–2.2g protein per kg bodyweight spread across 4+ meals.', category: 'protein' },
      { tip: 'Post-workout: 40g fast protein + 60g simple carbs within 30 min.', category: 'timing' },
      { tip: '40g casein before sleep raises overnight muscle protein synthesis by 22%.', category: 'timing' },
      { tip: 'Creatine monohydrate 5g/day — most evidence-backed supplement for strength + size.', category: 'supplements' },
      { tip: 'Never skip carbs on training days — glycogen fuels the heavy lifting.', category: 'carbs' },
      { tip: '8+ hours sleep: 70% of growth hormone is released during deep sleep.', category: 'recovery' },
    ],
    macroSplit: { protein: 30, carbs: 45, fats: 25 },
    calorieOffset: 350,
  },
  endurance: {
    workouts: [
      {
        title: 'Long Slow Distance Run', type: 'Running', duration: 90, caloriesBurned: 780, intensity: 'low',
        description: 'Easy conversational pace for 12–15km. Builds aerobic base + fat oxidation.',
        aiReason: 'LSD training is the foundation of every elite endurance programme.',
        exercises: [{ name: 'LSD Run', duration: 90, distance: 13 }],
      },
      {
        title: 'Tempo Run', type: 'Running', duration: 40, caloriesBurned: 430, intensity: 'high',
        description: '10-min warm-up → 20-min tempo → 10-min cool-down.',
        aiReason: 'Tempo runs raise lactate threshold — the #1 predictor of endurance performance.',
        exercises: [
          { name: 'Warm-up Jog', duration: 10, distance: 2 },
          { name: 'Tempo Run', duration: 20, distance: 4 },
          { name: 'Cool-down', duration: 10, distance: 1.5 },
        ],
      },
      {
        title: '800m Interval Session', type: 'Running', duration: 50, caloriesBurned: 520, intensity: 'very_high',
        description: '6×800m at 5K race pace with 2-min recovery jogs. Best VO₂ max builder.',
        aiReason: 'VO₂ max intervals increase aerobic capacity 3× faster than easy running.',
        exercises: [
          { name: '800m Interval', sets: 6, distance: 0.8 },
          { name: 'Recovery Jog', sets: 5, duration: 2 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Carb-load 48h before events: 8–10g carbs/kg fills glycogen stores to maximum.', category: 'carbs' },
      { tip: 'During runs >60 min consume 30–60g carbs/hour via gels or sports drink.', category: 'fueling' },
      { tip: 'Replace electrolytes: lose up to 1g sodium/hour sweating.', category: 'hydration' },
      { tip: 'Recovery meal within 30 min: 3:1 carb:protein ratio restores glycogen fastest.', category: 'recovery' },
      { tip: 'Beetroot juice 2–3h pre-run reduces oxygen cost by 3%.', category: 'supplements' },
      { tip: 'Tart cherry juice daily reduces muscle soreness by 33% in endurance athletes.', category: 'recovery' },
      { tip: 'Never undereat — RED-S crushes performance and hormonal health.', category: 'calories' },
    ],
    macroSplit: { protein: 20, carbs: 55, fats: 25 },
    calorieOffset: 100,
  },
  flexibility: {
    workouts: [
      {
        title: 'Full Body Yin Yoga', type: 'Yoga', duration: 60, caloriesBurned: 130, intensity: 'low',
        description: 'Passive poses held 3–5 min targeting deep connective tissue.',
        aiReason: 'Yin yoga increases range of motion 40% more than dynamic stretching.',
        exercises: [
          { name: 'Pigeon Pose', duration: 5 },
          { name: 'Butterfly Stretch', duration: 4 },
          { name: 'Dragon Pose', duration: 5 },
          { name: 'Supine Twist', duration: 3 },
        ],
      },
      {
        title: 'Mobility Flow (CARs)', type: 'Pilates', duration: 40, caloriesBurned: 150, intensity: 'moderate',
        description: 'Controlled articular rotations for hip, thoracic, and shoulder joints.',
        aiReason: 'CARs improve joint health and reduce injury risk by up to 50%.',
        exercises: [
          { name: 'Hip 90/90s', sets: 2, duration: 3 },
          { name: 'Thoracic Rotations', sets: 2, reps: 10 },
          { name: 'Shoulder CARs', sets: 2, reps: 10 },
        ],
      },
      {
        title: 'Vinyasa Flow Yoga', type: 'Yoga', duration: 50, caloriesBurned: 210, intensity: 'moderate',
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
      { tip: 'Omega-3s (salmon, walnuts, flaxseed) reduce joint inflammation by 30%.', category: 'antiInflammatory' },
      { tip: 'Turmeric + black pepper reduces DOMS by 22% and aids connective tissue repair.', category: 'supplements' },
      { tip: 'Collagen peptides 15g + vitamin C pre-workout increases tendon collagen synthesis.', category: 'supplements' },
      { tip: '2% dehydration reduces tissue pliability — stay consistently hydrated.', category: 'hydration' },
      { tip: 'Magnesium glycinate before bed reduces cramping and promotes recovery sleep.', category: 'supplements' },
      { tip: 'Anti-inflammatory foods: berries, leafy greens, ginger, fatty fish — daily.', category: 'foods' },
    ],
    macroSplit: { protein: 25, carbs: 45, fats: 30 },
    calorieOffset: -100,
  },
  general_fitness: {
    workouts: [
      {
        title: 'Full Body Functional', type: 'Strength', duration: 45, caloriesBurned: 300, intensity: 'moderate',
        description: 'Compound movements targeting all major muscle groups.',
        aiReason: 'Full-body training 3×/week equals split routines with better recovery.',
        exercises: [
          { name: 'Goblet Squat', sets: 3, reps: 12, weight: 20 },
          { name: 'Push-Ups', sets: 3, reps: 15 },
          { name: 'Dumbbell Row', sets: 3, reps: 12, weight: 15 },
          { name: 'Romanian DL', sets: 3, reps: 10, weight: 40 },
          { name: 'Plank', sets: 3, duration: 40 },
        ],
      },
      {
        title: 'Cardio + Core Combo', type: 'Cardio', duration: 35, caloriesBurned: 320, intensity: 'moderate',
        description: '20 min moderate cardio + 15 min core work.',
        aiReason: 'Combining cardio with core improves posture, reduces back pain, boosts energy.',
        exercises: [
          { name: 'Rowing Machine', duration: 20 },
          { name: 'Plank Hold', sets: 3, duration: 45 },
          { name: 'Dead Bug', sets: 3, reps: 10 },
          { name: 'Bird Dog', sets: 3, reps: 12 },
        ],
      },
      {
        title: 'Active Recovery Walk', type: 'Cardio', duration: 30, caloriesBurned: 120, intensity: 'low',
        description: '20-min brisk walk + 10-min full-body stretch.',
        aiReason: 'Active recovery removes metabolic waste 2× faster than complete rest.',
        exercises: [
          { name: 'Brisk Walk', duration: 20, distance: 2.5 },
          { name: 'Hip Flexor Stretch', sets: 2, duration: 2 },
          { name: 'Hamstring Stretch', sets: 2, duration: 2 },
        ],
      },
    ],
    dietTips: [
      { tip: 'Eat the rainbow — 5 different coloured veg daily covers your micronutrient spectrum.', category: 'nutrition' },
      { tip: 'The 80/20 rule: eat clean 80% of the time and don\'t stress the other 20%.', category: 'habits' },
      { tip: 'Meal prep Sunday: 3–4 protein sources + 2–3 grain bases to mix and match.', category: 'habits' },
      { tip: 'Balanced plate: ½ vegetables, ¼ lean protein, ¼ complex carbs.', category: 'portioning' },
      { tip: 'Track food for 2 weeks — most people discover 400–600 hidden calories.', category: 'awareness' },
      { tip: '30g+ fibre daily reduces cardiovascular risk by 35%.', category: 'fiber' },
      { tip: 'Avoid ultra-processed foods — linked to 58% higher obesity risk.', category: 'habits' },
    ],
    macroSplit: { protein: 25, carbs: 45, fats: 30 },
    calorieOffset: 0,
  },
};

// ─── Controllers ───────────────────────────────────────────────────────────────

/** GET /api/ai/suggestions/workouts */
exports.getWorkoutSuggestions = async (req, res, next) => {
  try {
    const user         = await User.findById(req.user.id);
    const goal         = user.profile.goal || 'general_fitness';
    const fitnessLevel = user.profile.fitnessLevel || 'beginner';
    const recent       = await Workout.find({ user: req.user.id }).sort('-date').limit(4).select('type');
    const recentTypes  = recent.map((w) => w.type);

    const lib   = AI_LIBRARY[goal] || AI_LIBRARY.general_fitness;
    let sugg    = [...lib.workouts];
    const fresh = sugg.filter((s) => !recentTypes.includes(s.type));
    if (fresh.length >= 2) sugg = fresh;

    const scale = { beginner: 0.70, intermediate: 1.0, advanced: 1.30 };
    const s     = scale[fitnessLevel] || 1.0;

    sugg = sugg.slice(0, 3).map((w) => ({
      ...w,
      duration:       Math.round(w.duration * s),
      caloriesBurned: Math.round(w.caloriesBurned * s),
      fitnessNote:
        fitnessLevel === 'beginner' ? '🌱 Scaled for beginners — rest as needed!' :
        fitnessLevel === 'advanced' ? '🔥 Advanced — push your limits safely!'    : undefined,
    }));

    res.json({ success: true, goal, fitnessLevel, suggestions: sugg, message: `Based on your ${goal.replace(/_/g, ' ')} goal` });
  } catch (err) { next(err); }
};

/** GET /api/ai/suggestions/diet */
exports.getDietTips = async (req, res, next) => {
  try {
    const user     = await User.findById(req.user.id);
    const goal     = user.profile.goal || 'general_fitness';
    const lib      = AI_LIBRARY[goal] || AI_LIBRARY.general_fitness;
    const tips     = [...lib.dietTips].sort(() => 0.5 - Math.random()).slice(0, 5);
    const tdeeData = computeTDEE(user.profile, null, lib.calorieOffset);
    const macroG   = tdeeData ? getMacroGrams(tdeeData.target, lib.macroSplit) : null;
    const bmiData  = computeBMI(user.profile.weight, user.profile.height);
    const idealW   = computeIdealWeight(user.profile.height, user.profile.gender);

    res.json({
      success: true, goal, tips,
      nutrition: {
        calorieTarget: tdeeData?.target ?? null,
        bmr:           tdeeData?.bmr    ?? null,
        tdee:          tdeeData?.tdee   ?? null,
        calorieOffset: lib.calorieOffset,
        macroSplit:    lib.macroSplit,
        macroGrams:    macroG,
        bmi:           bmiData,
        idealWeight:   idealW,
      },
    });
  } catch (err) { next(err); }
};

/** POST /api/ai/nutrition/calculate */
exports.calculateFoodNutrition = async (req, res, next) => {
  try {
    const { name, amount, unit = 'g' } = req.body;
    if (!name || !amount) return res.status(400).json({ success: false, message: 'name and amount required' });
    const result = calculateNutrition(name, amount, unit);
    res.json({ success: true, food: { name, amount, unit }, nutrition: result });
  } catch (err) { next(err); }
};

/** POST /api/ai/nutrition/calculate-bulk */
exports.calculateMealNutrition = async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ success: false, message: 'items array required' });
    const itemsWithNutrition = items.map((item) => ({ ...item, nutrition: calculateNutrition(item.name, item.amount, item.unit || 'g') }));
    const totals = calculateNutritionBulk(items);
    res.json({ success: true, items: itemsWithNutrition, totals });
  } catch (err) { next(err); }
};

/** GET /api/ai/nutrition/search?q=chicken */
exports.searchFood = async (req, res, next) => {
  try {
    const { q = '', limit = 10 } = req.query;
    res.json({ success: true, query: q, results: searchFoodDB(q, parseInt(limit)) });
  } catch (err) { next(err); }
};

/** GET /api/ai/nutrition/profile */
exports.getNutritionProfile = async (req, res, next) => {
  try {
    const user     = await User.findById(req.user.id);
    const goal     = user.profile.goal || 'general_fitness';
    const lib      = AI_LIBRARY[goal] || AI_LIBRARY.general_fitness;
    const tdeeData = computeTDEE(user.profile, null, lib.calorieOffset);
    const bmiData  = computeBMI(user.profile.weight, user.profile.height);
    const idealW   = computeIdealWeight(user.profile.height, user.profile.gender);
    const macroG   = tdeeData ? getMacroGrams(tdeeData.target, lib.macroSplit) : null;
    const waterMl  = user.profile.weight ? Math.round(user.profile.weight * 35) : 2000;

    res.json({
      success: true,
      profile: { goal, fitnessLevel: user.profile.fitnessLevel, tdee: tdeeData, bmi: bmiData, idealWeight: idealW, macroSplit: lib.macroSplit, macroGrams: macroG, waterGoalMl: waterMl, calorieOffset: lib.calorieOffset },
    });
  } catch (err) { next(err); }
};

/** POST /api/ai/bmi */
exports.calculateBMI = async (req, res, next) => {
  try {
    const { weight, height, gender } = req.body;
    const bmiData = computeBMI(parseFloat(weight), parseFloat(height));
    if (!bmiData) return res.status(400).json({ success: false, message: 'weight and height required' });
    res.json({ success: true, bmi: bmiData, idealWeight: computeIdealWeight(parseFloat(height), gender) });
  } catch (err) { next(err); }
};
