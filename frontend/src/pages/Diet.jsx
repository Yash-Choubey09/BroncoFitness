import { useState, useEffect, useRef } from 'react';
import { Layout } from '../components/layout/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame, ChevronDown, RotateCcw, Zap,
  UtensilsCrossed, Leaf, Moon, Coffee,
  Salad, Cookie, Target, Dumbbell, Activity,
  ChevronRight, Plus, Minus, CheckCircle2,
  Save
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiUrl, readApiResponse } from '../lib/api';

// ─── Config ───────────────────────────────────────────────────────────────────

const GOAL_OPTIONS = [
  { value: 'strength', label: 'Strength', icon: <Dumbbell className="w-5 h-5" />, color: 'text-neonCyan', bg: 'bg-neonCyan/10', border: 'border-neonCyan/30', glow: 'rgba(198,255,46,0.3)' },
  { value: 'stamina', label: 'Stamina', icon: <Activity className="w-5 h-5" />, color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/30', glow: 'rgba(52,211,153,0.3)' },
  { value: 'general fitness', label: 'General Fitness', icon: <Activity className="w-5 h-5" />, color: 'text-neonGreen', bg: 'bg-neonGreen/10', border: 'border-neonGreen/30', glow: 'rgba(198,255,46,0.3)' },
  { value: 'fat loss',    label: 'Fat Loss',    icon: <Flame className="w-5 h-5" />,    color: 'text-orange-400',  bg: 'bg-orange-400/10',  border: 'border-orange-400/30',  glow: 'rgba(251,146,60,0.3)' },
  { value: 'muscle gain', label: 'Muscle Gain', icon: <Dumbbell className="w-5 h-5" />, color: 'text-neonCyan',    bg: 'bg-neonCyan/10',    border: 'border-neonCyan/30',    glow: 'rgba(198,255,46,0.3)' },
  { value: 'maintenance', label: 'Maintenance', icon: <Target className="w-5 h-5" />, color: 'text-neonGreen', bg: 'bg-neonGreen/10', border: 'border-neonGreen/30', glow: 'rgba(198,255,46,0.3)' },
];

const MEAL_CONFIG = {
  breakfast: { label: 'Breakfast', icon: <Coffee className="w-5 h-5" />,         color: 'text-orange-400',  bg: 'bg-orange-400/10',  border: 'border-orange-400/30',  gradient: 'from-orange-500/30 to-amber-600/10',  barProteins: 'bg-orange-400', barCarbs: 'bg-amber-400',  barFat: 'bg-yellow-500', glowColor: 'rgba(251,146,60,0.25)' },
  lunch:     { label: 'Lunch',     icon: <UtensilsCrossed className="w-5 h-5" />, color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/30', gradient: 'from-emerald-500/30 to-green-600/10', barProteins: 'bg-emerald-400', barCarbs: 'bg-teal-400',   barFat: 'bg-green-500', glowColor: 'rgba(52,211,153,0.25)' },
  dinner:    { label: 'Dinner',    icon: <Moon className="w-5 h-5" />,            color: 'text-purple-400',  bg: 'bg-purple-400/10',  border: 'border-purple-400/30',  gradient: 'from-purple-500/30 to-indigo-600/10', barProteins: 'bg-purple-400', barCarbs: 'bg-indigo-400', barFat: 'bg-violet-400', glowColor: 'rgba(167,139,250,0.25)' },
  snack1:    { label: 'Snack 1',   icon: <Cookie className="w-5 h-5" />,          color: 'text-sky-400',     bg: 'bg-sky-400/10',     border: 'border-sky-400/30',     gradient: 'from-sky-500/30 to-blue-600/10',     barProteins: 'bg-sky-400',    barCarbs: 'bg-blue-400',  barFat: 'bg-cyan-400', glowColor: 'rgba(56,189,248,0.25)' },
  snack2:    { label: 'Snack 2',   icon: <Leaf className="w-5 h-5" />,            color: 'text-lime-400',    bg: 'bg-lime-400/10',    border: 'border-lime-400/30',    gradient: 'from-lime-500/30 to-green-700/10',   barProteins: 'bg-lime-400',   barCarbs: 'bg-green-400', barFat: 'bg-emerald-500', glowColor: 'rgba(163,230,53,0.25)' },
};

const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2'];

const toNumber = (value, fallback = 0) => {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const match = value.match(/-?\d+(\.\d+)?/);
    if (match) {
      const parsed = Number(match[0]);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const normalizeMeal = (meal, fallbackName = 'Meal') => {
  if (!meal) return null;
  const calories = toNumber(meal.calories, null);
  const protein = toNumber(meal.protein, null);
  const carbs = toNumber(meal.carbs, null);
  const fat = toNumber(meal.fat, null);
  return {
    ...meal,
    name: meal.name || fallbackName,
    calories,
    protein,
    carbs,
    fat,
    items: Array.isArray(meal.items) ? meal.items : [],
  };
};

const normalizeDietPlan = (rawPlan, fallbackGoal = '') => {
  if (!rawPlan) return null;

  const plan = { ...rawPlan };
  const legacyMeals = Array.isArray(plan.meals) ? plan.meals : [];
  const fromIndex = (idx) => (legacyMeals[idx] ? legacyMeals[idx] : null);
  const mergeMealShape = (meal) => {
    if (!meal) return null;
    const macros = meal.macros || {};
    return {
      ...meal,
      name: meal.name || meal.title || meal.mealName,
      items: meal.items || meal.foods || meal.ingredients || [],
      calories: meal.calories ?? meal.kcal ?? meal.energy,
      protein: meal.protein ?? macros.protein,
      carbs: meal.carbs ?? macros.carbs,
      fat: meal.fat ?? macros.fat,
    };
  };
  const legacyByType = Object.fromEntries(
    legacyMeals
      .filter((m) => m && (m.type || m.mealType || m.slot))
      .map((m) => [String(m.type || m.mealType || m.slot).toLowerCase(), m])
  );

  const breakfast = normalizeMeal(mergeMealShape(plan.breakfast || legacyByType.breakfast || fromIndex(0)), 'Breakfast');
  const lunch = normalizeMeal(mergeMealShape(plan.lunch || legacyByType.lunch || fromIndex(1)), 'Lunch');
  const dinner = normalizeMeal(mergeMealShape(plan.dinner || legacyByType.dinner || fromIndex(2)), 'Dinner');
  const snack1 = normalizeMeal(mergeMealShape(plan.snack1 || plan.snacks || legacyByType.snack1 || legacyByType.snack || fromIndex(3)), 'Snack 1');
  const snack2 = normalizeMeal(mergeMealShape(plan.snack2 || legacyByType.snack2 || fromIndex(4)), 'Snack 2');

  const normalized = {
    ...plan,
    goal: (plan.goal || fallbackGoal || '').toLowerCase(),
    breakfast,
    lunch,
    dinner,
    snack1,
    snack2,
  };

  const sumMealValue = (key) => {
    const values = MEAL_SLOTS.map((slot) => normalized[slot]?.[key]).filter(Number.isFinite);
    return values.length ? values.reduce((sum, value) => sum + value, 0) : null;
  };
  const summary = plan.summary || plan.nutritionSummary || {};
  normalized.calories = sumMealValue('calories') ?? toNumber(plan.calories ?? summary.calories, null);
  normalized.protein = sumMealValue('protein') ?? toNumber(plan.protein ?? summary.protein, null);
  normalized.carbs = sumMealValue('carbs') ?? toNumber(plan.carbs ?? summary.carbs, null);
  normalized.fat = sumMealValue('fat') ?? toNumber(plan.fat ?? summary.fat, null);
  normalized.planName = plan.planName || `${normalized.goal} meal plan`;

  return normalized;
};



// ─── Macro Bar ────────────────────────────────────────────────────────────────

const MacroBar = ({ label, value, max, colorClass, unit = 'g' }) => {
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : null;
  const pct = numericValue === null ? 0 : Math.min((numericValue / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{label}</span>
        <span className="text-[10px] text-gray-400 font-bold">{numericValue === null ? '—' : `${numericValue}${unit}`}</span>
      </div>
      <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${colorClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.2, delay: 0.3, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
};

// ─── Button Spinner ───────────────────────────────────────────────────────────

const ButtonSpinner = () => (
  <motion.span
    className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full"
    animate={{ rotate: 360 }}
    transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
  />
);

// ─── Meal Card ────────────────────────────────────────────────────────────────

const MealCard = ({ type, data, index }) => {
  const [expanded, setExpanded] = useState(false);
  const cfg = MEAL_CONFIG[type];

  if (!data) return null;

  const protein  = data.protein;
  const carbs    = data.carbs;
  const fat      = data.fat;
  const maxMacro = Math.max(protein || 0, carbs || 0, fat || 0, 1);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.10, type: 'spring', stiffness: 280, damping: 26 }}
      className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 cursor-pointer ${cfg.border}`}
      style={{ background: 'rgba(10,10,10,0.9)', backdropFilter: 'blur(14px)', boxShadow: `0 20px 60px rgba(0,0,0,0.6),0 0 30px ${cfg.glowColor}` }}
      onClick={() => setExpanded((p) => !p)}
    >
      {/* Thumbnail */}
      <div className="relative h-40 overflow-hidden bg-black">
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent z-10 pointer-events-none" />
        <div className={`absolute inset-0 bg-gradient-to-br ${cfg.gradient} z-5 pointer-events-none opacity-60`} />

        <div className={`w-full h-full bg-gradient-to-br ${cfg.gradient} flex items-center justify-center`} aria-hidden="true">
          <span className="text-5xl opacity-30">{cfg.icon}</span>
        </div>

        {/* Meal label badge */}
        <div className="absolute top-3 left-3 z-20">
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${cfg.bg} ${cfg.color} border ${cfg.border} text-[10px] font-bold uppercase tracking-widest`}>
            {cfg.icon}
            {cfg.label}
          </span>
        </div>

        {/* Expand chevron */}
        <motion.div
          className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full bg-black/60 border border-white/20 flex items-center justify-center"
          animate={{ rotate: expanded ? 180 : 0 }}
        >
          <ChevronDown className="w-3.5 h-3.5 text-white" />
        </motion.div>

        {/* Meal name */}
        <div className="absolute bottom-3 left-3 right-3 z-20">
          <p className="text-white font-black text-base leading-tight font-heading">{data.name}</p>
        </div>
      </div>

      {/* Card body */}
      <div className="p-4 space-y-4">
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 ${cfg.bg} rounded-lg border ${cfg.border}`}>
          <Flame className={`w-4 h-4 ${cfg.color}`} />
          <span className={`font-black text-sm ${cfg.color}`}>{data.calories ?? '—'}</span>
          <span className="text-gray-600 text-xs uppercase tracking-widest font-bold">kcal</span>
        </div>

        <div className="space-y-2.5">
          <MacroBar label="Protein" value={protein} max={maxMacro} colorClass={cfg.barProteins} />
          <MacroBar label="Carbs"   value={carbs}   max={maxMacro} colorClass={cfg.barCarbs} />
          <MacroBar label="Fat"     value={fat}      max={maxMacro} colorClass={cfg.barFat} />
        </div>
      </div>

      {/* Expanded ingredients */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
              <p className={`text-[9px] font-bold uppercase tracking-widest ${cfg.color} mb-2`}>Ingredients</p>
              <ul className="space-y-2">
                {data.items?.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-gray-300 font-light">
                    <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${cfg.barProteins}`} />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {[
                  { label: 'Protein', value: `${protein}g` },
                  { label: 'Carbs',   value: `${carbs}g` },
                  { label: 'Fat',     value: `${fat}g` },
                ].map(({ label, value }) => (
                  <div key={label} className={`p-2 rounded-xl text-center border ${cfg.border} ${cfg.bg}`}>
                    <p className={`font-black text-sm font-heading ${cfg.color}`}>{value}</p>
                    <p className="text-gray-600 text-[9px] uppercase tracking-widest">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── Generating Overlay ───────────────────────────────────────────────────────

const GeneratingOverlay = () => (
  <motion.div
    key="gen"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center"
  >
    <div className="text-center px-8">
      <div className="relative w-28 h-28 mx-auto mb-8 flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }}  transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }} className="absolute inset-0 rounded-full border-t-2 border-r-2 border-neonGreen opacity-60" />
        <motion.div animate={{ rotate: -360 }} transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }} className="absolute inset-3 rounded-full border-b-2 border-l-2 border-neonCyan opacity-60" />
        <motion.div animate={{ rotate: 360 }}  transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} className="absolute inset-6 rounded-full border-t-2 border-orange-400 opacity-40" />
        <div className="w-10 h-10 rounded-full bg-neonGreen/20 flex items-center justify-center border border-neonGreen/40">
          <Salad className="w-5 h-5 text-neonGreen animate-pulse" />
        </div>
      </div>
      <motion.h3
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="text-xl font-black font-syncopate uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-neonGreen to-neonCyan mb-3"
      >
        Generating AI Nutrition Plan
      </motion.h3>
      <p className="text-gray-500 text-sm font-light mb-6">Calculating optimal macronutrient ratios…</p>
      <div className="flex justify-center gap-1.5">
        {[0, 0.2, 0.4].map((delay, i) => (
          <motion.div key={i} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity, delay }} className="w-2 h-2 rounded-full bg-neonGreen" />
        ))}
      </div>
    </div>
  </motion.div>
);

// ─── Diet Page ────────────────────────────────────────────────────────────────

export const Diet = () => {
  const { user, isAuthenticated } = useAuth();
  const [dietPlan, setDietPlan]         = useState(null);
  const [loading, setLoading]           = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [goal, setGoal]                 = useState(user?.fitnessGoal || '');
  const [saved, setSaved]               = useState(false);
  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState('');

  useEffect(() => {
    let active = true;
    const fetchPlan = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(apiUrl('/api/diet/user/current'), { headers: { Authorization: `Bearer ${token}` } });
        const data = await readApiResponse(res);
        if (!active) return;
        if (Array.isArray(data) && data.length) {
          const latest = normalizeDietPlan(data[0], goal);
          setDietPlan(latest);
          setSaved(true);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load your saved meal plans.');
      } finally {
        if (active) setFetchLoading(false);
      }
    };
    fetchPlan();
    return () => { active = false; };
  }, []);

  const generateDiet = async () => {
    if (!goal) { setError('Choose a fitness goal first.'); return; }
    setLoading(true);
    setSaved(false);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(apiUrl('/api/diet/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ goal }),
      });
      const data = await readApiResponse(res);
      setDietPlan(normalizeDietPlan(data, goal));
    } catch (err) { setError(err.message || 'Could not generate a meal plan.'); }
    finally { setLoading(false); }
  };

  const saveCurrentPlan = async () => {
    if (!isAuthenticated || !dietPlan) return;
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(apiUrl('/api/diet'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(dietPlan),
      });
      const data = await readApiResponse(res);
      setDietPlan(normalizeDietPlan(data, goal));
      setSaved(true);
    } catch (err) { setError(err.message || 'Could not save your meal plan.'); }
    finally { setSaving(false); }
  };

  const totalCalories = dietPlan?.calories ?? null;
  const totalProtein  = dietPlan?.protein ?? null;
  const totalCarbs    = dietPlan?.carbs ?? null;
  const totalFat      = dietPlan?.fat ?? null;

  const activeMeals         = MEAL_SLOTS.filter((slot) => dietPlan && dietPlan[slot]);

  return (
    <Layout>
      <AnimatePresence>
        {loading && <GeneratingOverlay key="overlay" />}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-4 py-8 mt-16 relative z-10">
        {/* Ambient glows */}
        <div className="absolute top-20 left-1/4 w-[600px] h-[500px] bg-neonGreen/4 rounded-full blur-[150px] pointer-events-none z-0" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[400px] bg-neonCyan/4 rounded-full blur-[150px] pointer-events-none z-0" />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 border-b border-white/8 pb-8 relative z-10 gap-6"
        >
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neonGreen/10 border border-neonGreen/30 text-neonGreen mb-4"
            >
              <Pizza className="w-3.5 h-3.5" />
              <span className="text-[11px] font-bold uppercase tracking-widest">Meal Planning</span>
            </motion.div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-2 tracking-tighter uppercase font-syncopate">
              Nutrition{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-neonGreen to-neonCyan">
                Intelligence
              </span>
            </h1>
            <p className="text-gray-400 font-light text-lg">
              Build and save meal ideas for your selected fitness goal.
            </p>
          </div>

          <div className="flex gap-3 flex-wrap">
            {isAuthenticated && dietPlan && !dietPlan?._id && !saved && (
              <motion.button
                onClick={saveCurrentPlan}
                disabled={saving || loading}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 px-7 py-3.5 rounded-xl font-heading uppercase tracking-widest text-sm font-bold border transition-all disabled:opacity-60 text-neonCyan border-neonCyan/30 bg-neonCyan/8 hover:bg-neonCyan/15 hover:border-neonCyan/50 hover:shadow-[0_0_20px_rgba(198,255,46,0.25)] shadow-[0_8px_32px_rgba(0,0,0,0.37)] backdrop-blur-md"
              >
                {saving ? <ButtonSpinner /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save Diet Plan'}
              </motion.button>
            )}

            {saved && (
              <div className="flex items-center gap-3 px-7 py-3.5 rounded-xl font-heading uppercase tracking-widest text-sm font-bold border border-neonGreen/30 bg-neonGreen/10 text-neonGreen">
                <CheckCircle2 className="w-4 h-4" />
                Plan Saved!
              </div>
            )}

            <motion.button
              onClick={generateDiet}
              disabled={loading || fetchLoading || !goal}
              whileHover={!loading ? { scale: 1.03, y: -2 } : {}}
              whileTap={!loading ? { scale: 0.97 } : {}}
              className="flex items-center gap-3 px-7 py-3.5 rounded-xl font-heading uppercase tracking-widest text-sm font-bold border transition-all disabled:opacity-60 text-white/70 border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/30 shadow-[0_8px_32px_rgba(0,0,0,0.37)] backdrop-blur-md"
            >
              {loading ? <ButtonSpinner /> : <RotateCcw className="w-4 h-4" />}
              {loading ? 'Generating…' : 'Generate meal plan'}
            </motion.button>
          </div>
        </motion.div>

        {error && <p role="alert" className="mb-6 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">{error}</p>}

        {/* ── Two-column layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">

          {/* ── Left config panel ── */}
          <div className="lg:col-span-3 space-y-5">
            <div
              className="rounded-2xl border border-white/8 p-6 sticky top-24"
              style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(16px)' }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-neonGreen/15 border border-neonGreen/30 flex items-center justify-center">
                  <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}>
                    <Zap className="w-4 h-4 text-neonGreen" />
                  </motion.div>
                </div>
                <h2 className="text-sm font-black text-white font-heading uppercase tracking-widest">Meal plan preferences</h2>
              </div>

              {/* Goal selector */}
              <div className="mb-6">
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mb-3">Fitness Goal</p>
                <div className="space-y-2">
                  {GOAL_OPTIONS.map((g) => (
                    <button
                      key={g.value}
                      onClick={() => setGoal(g.value)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all text-left ${
                        goal === g.value
                          ? `${g.bg} ${g.border} ${g.color} shadow-[0_0_15px_rgba(0,0,0,0.3)]`
                          : 'bg-white/3 border-white/8 text-gray-500 hover:text-gray-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={goal === g.value ? g.color : 'text-gray-600'}>{g.icon}</span>
                        <span className="text-xs font-bold uppercase tracking-wider">{g.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Calorie target */}

              {/* Generate CTA */}
              <motion.button
                onClick={generateDiet}
                disabled={loading || !goal}
                whileHover={!loading ? { scale: 1.02, y: -2 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
                className="w-full py-4 rounded-xl font-heading font-black uppercase tracking-widest text-black text-sm transition-all disabled:opacity-60 bg-gradient-to-r from-neonGreen to-neonCyan hover:shadow-[0_0_30px_rgba(198,255,46,0.35)] flex items-center justify-center gap-2"
              >
                {loading ? <ButtonSpinner /> : <Zap className="w-4 h-4" />}
                {loading ? 'Synthesizing…' : 'Generate Meal Plan'}
              </motion.button>
            </div>

            {/* Nutrition estimate notice */}
            <p className="mt-5 text-xs text-gray-500 leading-relaxed">Generated nutrition values are estimates. Check food labels and consult a qualified clinician for medical dietary needs.</p>
          </div>

          {/* ── Right output panel ── */}
          <div className="lg:col-span-9">
            <AnimatePresence mode="wait">

              {fetchLoading && (
                <motion.div key="fetching" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="flex items-center justify-center py-32">
                  <div className="w-10 h-10 border-2 border-white/10 border-t-neonGreen rounded-full animate-spin" />
                </motion.div>
              )}

              {!dietPlan && !fetchLoading && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center p-8 md:p-16 text-center border border-white/5 bg-black/40 rounded-[2.5rem] h-full shadow-2xl backdrop-blur-xl"
                >
                  <div className="w-24 h-24 mb-6 rounded-[2rem] bg-neonGreen/10 border border-neonGreen/30 flex items-center justify-center relative group">
                    <div className="absolute inset-0 bg-neonGreen/20 blur-xl rounded-full scale-150 opacity-50 group-hover:opacity-100 transition-opacity" />
                    <Salad className="w-10 h-10 text-neonGreen relative z-10" />
                  </div>
                  <h3 className="text-2xl md:text-3xl font-black text-white font-syncopate uppercase tracking-widest mb-4">No saved meal plan</h3>
                  <p className="text-gray-400 font-light text-base md:text-lg max-w-md mx-auto mb-10 leading-relaxed">
                    Generate a meal plan for your selected goal. This page only displays plans you generate or save.
                  </p>
                  <motion.button
                    onClick={generateDiet}
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-sm text-black bg-gradient-to-r from-neonGreen to-neonCyan shadow-[0_0_30px_rgba(198,255,46,0.3)] transition-all flex items-center gap-3"
                  >
                    <Zap className="w-4 h-4" /> Generate meal plan
                  </motion.button>
                </motion.div>
              )}

              {dietPlan && !fetchLoading && (
                <motion.div
                  key={dietPlan._id || `plan-${goal}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-8"
                >
                  {/* Plan active badge */}
                  <div
                    className="p-5 rounded-2xl border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    style={{ background: 'rgba(0,0,0,0.5)' }}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-2 h-2 rounded-full bg-neonGreen shadow-[0_0_8px_rgba(198,255,46,0.8)] animate-pulse" />
                        <h2 className="text-neonGreen text-xs font-black uppercase tracking-widest font-heading">AI Nutrition Plan Active</h2>
                      </div>
                      <p className="text-white font-bold text-lg capitalize font-heading">{dietPlan.planName || `${dietPlan.goal || goal} Protocol`}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{activeMeals.length} meals · {totalCalories ?? '—'} kcal estimated</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {[
                        { label: 'Protein', value: `${totalProtein}g`, color: 'text-orange-400',  bg: 'bg-orange-400/10',  border: 'border-orange-400/20' },
                        { label: 'Carbs',   value: `${totalCarbs}g`,   color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20' },
                        { label: 'Fat',     value: `${totalFat}g`,     color: 'text-purple-400',  bg: 'bg-purple-400/10',  border: 'border-purple-400/20' },
                      ].map(({ label, value, color, bg, border }) => (
                        <div key={label} className={`px-3 py-1.5 rounded-lg border ${bg} ${border} text-center`}>
                          <p className={`font-black text-sm font-heading ${color}`}>{value}</p>
                          <p className="text-gray-600 text-[9px] uppercase tracking-widest">{label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Meal cards grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {MEAL_SLOTS.map((slot, i) =>
                      dietPlan[slot] ? <MealCard key={slot} type={slot} data={dietPlan[slot]} index={i} /> : null
                    )}
                  </div>

                  {/* Daily macro summary */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="rounded-2xl border border-neonGreen/20 p-8 flex flex-col md:flex-row items-center justify-between gap-8"
                    style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(16px)' }}
                  >
                    <div className="flex-1 w-full">
                      <h3 className="text-xl font-black text-white font-syncopate uppercase tracking-widest mb-1">Daily Energetic Target</h3>
                      <p className="text-gray-400 font-light mb-6">
                        Generated for:{' '}
                        <span className="text-neonGreen font-bold capitalize">{dietPlan.goal || goal}</span>
                      </p>
                      <div className="space-y-3 max-w-sm">
                        <MacroBar label="Total Protein" value={totalProtein} max={250} colorClass="bg-orange-400" unit="g" />
                        <MacroBar label="Total Carbs"   value={totalCarbs}   max={400} colorClass="bg-emerald-400" unit="g" />
                        <MacroBar label="Total Fat"     value={totalFat}     max={120} colorClass="bg-purple-400" unit="g" />
                      </div>
                    </div>

                    <div className="text-center bg-black/80 backdrop-blur-xl px-12 py-8 rounded-2xl border border-neonGreen/30 shadow-[0_0_50px_rgba(198,255,46,0.12)] shrink-0">
                      <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-2">Daily Total</p>
                      <span className="text-6xl lg:text-7xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-neonGreen to-neonCyan block">
                        {totalCalories ?? '—'}
                      </span>
                      <span className="text-gray-400 font-bold uppercase tracking-widest text-sm">kcal</span>
                    </div>
                  </motion.div>

                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </div>
    </Layout>
  );
};
