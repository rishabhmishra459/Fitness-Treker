# FitPulse 💪 — Full Stack AI Fitness Tracker

> A production-ready MERN stack fitness application with AI-powered coaching, automatic nutrition calculation, real-time updates, PWA support, and a modern glassmorphism UI.

---

## 🚀 Quick Start

```bash
# 1. Install all dependencies
cd backend  && npm install
cd ../frontend && npm install

# 2. Configure environment
cd ../backend && cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, Cloudinary keys

# 3. Seed the database (optional but recommended)
cd backend && node utils/seeder.js

# 4. Start both servers
cd backend  && npm run dev    # → http://localhost:5000
cd frontend && npm run dev    # → http://localhost:5173
```

### Demo Accounts (after seeding)

| Email | Password | Role |
|-------|----------|------|
| `admin@fitpulse.com` | `admin123` | 👑 Admin |
| `demo@fitpulse.com`  | `demo123`  | User |
| `alex@fitpulse.com`  | `demo123`  | User |
| `sarah@fitpulse.com` | `demo123`  | User |
| `marcus@fitpulse.com`| `demo123`  | User |
| `priya@fitpulse.com` | `demo123`  | User |

---

## ✨ Feature Overview

### 🔐 Authentication
- JWT with HTTP-only cookies + localStorage fallback
- Register / Login / Logout with rate limiting
- Bcrypt password hashing (12 rounds)
- Admin role with secret-key registration
- Profile photo upload via Cloudinary

### 🏋️ Workout Tracker
- Full CRUD with pagination and filters
- 10 workout categories (Cardio, Strength, Yoga, HIIT, CrossFit, etc.)
- Fields: title, type, duration, calories, date, intensity, mood, notes
- Exercise breakdown per workout (sets/reps/weight/duration)
- Favorite/bookmark workouts
- Real-time stat updates via Socket.io

### 🍎 Nutrition Tracker — Auto-Calculator
- **Auto-calculates macros from food name** using 100+ food database
- Supports: g, ml, oz, cup, tbsp, tsp, piece units
- Fallback keyword estimator for unknown foods
- 4 meal slots: Breakfast, Lunch, Dinner, Snacks
- Tracks: calories, protein, carbs, fats, fiber, sugar, sodium
- Daily calorie ring + macro pie chart
- 7-day analytics area chart
- Date navigation — view any past day

### 🤖 AI Coach (Enhanced)
- Personalized workout suggestions per goal + fitness level
- Intensity scaled: beginner (70%) / intermediate (100%) / advanced (130%)
- AI reasoning shown for each suggestion
- One-click "Log This Workout" from suggestion card
- **Food nutrition calculator** with live search
- **TDEE + BMR calculation** (Mifflin-St Jeor formula)
- **Macro targets in grams** from percentage splits
- Personalized diet tips per goal (5 tips, shuffled each request)
- Goal-specific calorie offsets (e.g. -450 for weight loss, +350 for muscle gain)
- 3 tabs: Workouts / Diet & Macros / Calculator

### 📊 BMI Calculator
- Animated gauge visualization with colour zones
- 7 BMI categories with health risk levels
- Healthy weight range (BMI 18.5–24.9)
- Devine formula ideal weight
- Personalised recommendations per category
- Fallback client-side calculation

### 💧 Water Tracker
- Quick-add buttons: 50ml / 250ml / 500ml / 750ml
- Custom amount input
- Animated circular progress ring
- Daily goal management
- Undo and reset controls
- Hydration tips

### 🎯 Goals System
- 9 goal types (weight loss, muscle gain, endurance, steps, etc.)
- Priority levels: high / medium / low
- Visual progress bar with percentage
- Real-time milestone notifications at 25% / 50% / 75% / 100%
- Days remaining countdown
- Completed goals archive

### 📈 Dashboard
- Today's metrics: calories burned/consumed, workouts, water
- Weekly activity area chart (Recharts)
- Workout type pie chart breakdown
- BMI widget
- Active goals with progress bars
- Recent workouts feed
- All data fetched in parallel (fast)

### 📸 Progress Photos
- Cloudinary upload with Multer
- Image preview before upload
- Notes per photo
- Lightbox viewer
- Chronological grid layout

### 🔔 Real-Time (Socket.io)
- Workout logged notification
- Goal milestone alerts (25%, 50%, 75%, 100%)
- Water goal achievement
- Daily reminder cron (8 AM)
- Admin broadcast messages
- Notifications bell with unread count

### 🧑‍💼 Admin Panel
- Platform statistics overview
- User growth line chart (monthly)
- Workout type distribution bar chart
- Full user management table with search
- Activate / deactivate / delete users
- Recent signups feed

### 🎨 UI/UX
- Dark mode (default) + Light mode toggle
- Glassmorphism cards with blur
- Gradient text and glow effects
- Framer Motion page transitions + list animations
- Fully responsive (mobile-first, works on all screen sizes)
- Collapsible sidebar with water tracker built-in
- Animated progress bars and circular rings
- Notification dropdown
- Loading splash screen

### 📱 PWA Support
- `manifest.json` with icons and shortcuts
- Service worker with offline caching
- Network-first for API, cache-first for static assets
- Push notification support
- Background sync capability

---

## 📁 Project Structure

```
fitness-tracker/
├── backend/
│   ├── config/
│   │   ├── db.js                  MongoDB connection
│   │   └── cloudinary.js          Cloudinary + Multer setup
│   ├── controllers/
│   │   ├── authController.js      Register, login, profile, water
│   │   ├── workoutController.js   CRUD, favorites, stats
│   │   ├── nutritionController.js Meals, auto-calc, analytics, water
│   │   ├── goalController.js      CRUD, milestones, Socket events
│   │   ├── dashboardController.js Parallel dashboard queries
│   │   ├── aiController.js        Suggestions, TDEE, BMI, food search
│   │   └── adminController.js     Stats, user management
│   ├── middleware/
│   │   └── auth.js                JWT protect, adminOnly, sendTokenResponse
│   ├── models/
│   │   ├── User.js                Schema + BMI virtual + progressPhotos
│   │   ├── Workout.js             Schema + exercises array
│   │   ├── Nutrition.js           Daily log + totals virtual
│   │   └── Goal.js                Schema + progressPercent virtual
│   ├── routes/
│   │   ├── auth.js, workouts.js, nutrition.js
│   │   ├── goals.js, dashboard.js, admin.js
│   │   ├── ai.js                  7 AI/nutrition endpoints
│   │   └── users.js               Progress photos, leaderboard
│   ├── socket/
│   │   └── socketHandler.js       All Socket.io events
│   ├── utils/
│   │   ├── nutritionCalc.js       100+ food DB + TDEE + BMI utilities
│   │   └── seeder.js              Rich seeder with AI data + auto-calc
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── public/
    │   ├── favicon.svg
    │   ├── manifest.json          PWA manifest
    │   └── sw.js                  Service worker
    ├── src/
    │   ├── components/
    │   │   └── layout/
    │   │       └── DashboardLayout.jsx  Sidebar + header + water widget
    │   ├── hooks/
    │   │   └── useSocket.js       Socket.io connection + event handlers
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── WorkoutsPage.jsx
    │   │   ├── NutritionPage.jsx  With auto-calculate food search
    │   │   ├── GoalsPage.jsx
    │   │   ├── AISuggestionsPage.jsx  3-tab: workouts/diet/calculator
    │   │   ├── BMICalculatorPage.jsx  Animated gauge + recommendations
    │   │   ├── WaterTrackerPage.jsx   Ring + quick-add + tips
    │   │   ├── ProgressPhotosPage.jsx Cloudinary upload + lightbox
    │   │   ├── ProfilePage.jsx    4 tabs: profile/security/water/stats
    │   │   └── AdminPage.jsx      Charts + user management table
    │   ├── services/
    │   │   └── api.js             Axios + all endpoint functions
    │   ├── store/
    │   │   ├── authStore.js       Zustand auth + water update
    │   │   └── appStore.js        Sidebar, theme, notifications
    │   ├── App.jsx                All routes
    │   ├── index.css              Tailwind + glassmorphism utilities
    │   └── main.jsx
    ├── index.html                 PWA meta + splash screen
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 📡 API Reference

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register (add `adminSecret` for admin) |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout (clear cookie) |
| GET  | `/api/auth/me` | Get current user |
| PUT  | `/api/auth/update-profile` | Update name, profile, preferences |
| PUT  | `/api/auth/update-password` | Change password |
| POST | `/api/auth/upload-avatar` | Upload avatar (multipart) |
| POST | `/api/auth/water` | Add/subtract water intake |

### Workouts
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/workouts?type=&page=&limit=` | List with filters |
| POST | `/api/workouts` | Create workout |
| PUT | `/api/workouts/:id` | Update |
| DELETE | `/api/workouts/:id` | Delete |
| PATCH | `/api/workouts/:id/favorite` | Toggle favorite |
| GET | `/api/workouts/stats?period=week` | Weekly analytics |

### Nutrition
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/nutrition?date=` | Today's log (auto-empties if none) |
| GET | `/api/nutrition/history?days=7` | History |
| GET | `/api/nutrition/analytics?days=7` | Daily totals + averages |
| POST | `/api/nutrition/meal` | Add meal item (**auto-calculates macros**) |
| PUT | `/api/nutrition/meal/:logId/:type/:itemId` | Update item |
| DELETE | `/api/nutrition/meal/:logId/:type/:itemId` | Remove item |
| PATCH | `/api/nutrition/water` | Log water |
| POST | `/api/nutrition/import` | Bulk import meal plan |

### AI & Nutrition Calculator
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/ai/suggestions/workouts` | Personalized workout suggestions |
| GET | `/api/ai/suggestions/diet` | Diet tips + TDEE + macro targets |
| POST | `/api/ai/nutrition/calculate` | Auto-calculate single food macros |
| POST | `/api/ai/nutrition/calculate-bulk` | Calculate + sum multiple foods |
| GET | `/api/ai/nutrition/search?q=` | Food database autocomplete |
| GET | `/api/ai/nutrition/profile` | Full TDEE + BMI + macro profile |
| POST | `/api/ai/bmi` | BMI + ideal weight calculator |

### Goals
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/goals` | All goals |
| POST | `/api/goals` | Create goal |
| PUT | `/api/goals/:id` | Update |
| DELETE | `/api/goals/:id` | Delete |
| PATCH | `/api/goals/:id/progress` | Update current value |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/users/progress-photo` | Upload progress photo |
| GET | `/api/users/progress-photos` | Get all progress photos |
| DELETE | `/api/users/progress-photo/:id` | Delete photo |
| GET | `/api/users/leaderboard` | Top users by calories burned |

### Admin (admin only)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/admin/stats` | Platform statistics |
| GET | `/api/admin/users?search=&page=` | All users |
| PATCH | `/api/admin/users/:id/toggle` | Activate/deactivate |
| DELETE | `/api/admin/users/:id` | Delete user + all data |

---

## 🧮 Nutrition Auto-Calculator

The `nutritionCalc.js` utility powers automatic macro calculation across the app:

```js
const { calculateNutrition, computeTDEE, computeBMI } = require('./utils/nutritionCalc');

// Single food
const macros = calculateNutrition('chicken breast', 200, 'g');
// → { calories: 330, protein: 62, carbs: 0, fats: 7.2, fiber: 0, sugar: 0, sodium: 148 }

// TDEE (calories to eat per day)
const tdee = computeTDEE({ weight: 80, height: 178, age: 28, gender: 'male', fitnessLevel: 'intermediate' }, null, -450);
// → { bmr: 1873, tdee: 2903, target: 2453 }

// BMI
const bmi = computeBMI(80, 178);
// → { bmi: 25.2, category: 'Overweight', risk: 'Increased' }
```

**100+ foods in database** including proteins, carbs, fats, fruits, vegetables, dairy, and prepared foods. Unknown foods use a keyword-based fallback estimator.

---

## 🌐 Deployment

### Backend → Render

1. Create a **Web Service** pointing to the `backend/` directory
2. Build command: `npm install`
3. Start command: `node server.js`
4. Add all environment variables from `.env.example`

### Frontend → Vercel

1. Import repo to Vercel, set root to `frontend/`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Add env var: `VITE_API_URL=https://your-backend.onrender.com`
5. Update `vite.config.js` proxy to use `VITE_API_URL` in production

### Environment Variables

```env
PORT=5000
NODE_ENV=production
MONGO_URI=mongodb+srv://...
JWT_SECRET=<64-char random string>
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLIENT_URL=https://your-frontend.vercel.app
ADMIN_SECRET=<secret for admin registration>
```

---

## 🔒 Security

| Layer | Implementation |
|-------|---------------|
| Passwords | bcrypt 12 rounds |
| Auth tokens | JWT in HTTP-only cookies + Authorization header |
| Rate limiting | 100 req/15min (global), 10 req/15min (auth) |
| Headers | Helmet.js security headers |
| CORS | Whitelisted origin only |
| Input validation | express-validator on all auth routes |
| Admin routes | Double-protected (JWT + role check) |
| File uploads | Type + size validation (Multer) |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS |
| Animations | Framer Motion |
| Charts | Recharts |
| State | Zustand |
| HTTP | Axios with interceptors |
| Backend | Node.js 20, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT, bcryptjs, HTTP-only cookies |
| Real-time | Socket.io |
| Media | Cloudinary, Multer |
| Scheduling | node-cron |
| Validation | express-validator |
| Security | Helmet, express-rate-limit |
| PWA | Service Worker, Web Manifest |

---

## 🌱 Seeder Commands

```bash
# Seed database (wipes first, then seeds 6 users + full data)
node utils/seeder.js

# Append data without wiping
node utils/seeder.js --append

# Wipe all data only
node utils/seeder.js --destroy
```

The seeder creates:
- 1 admin + 5 regular users with complete profiles
- 10–14 workouts per user (last 30 days, with AI exercise data)
- 21 days of nutrition logs per user (auto-calculated macros)
- 4 goals per user (3 active + 1 completed)
- Prints AI suggestion preview and nutrition calculator demo table

---

## 📄 License

MIT — build, extend, and ship it. 🚀
