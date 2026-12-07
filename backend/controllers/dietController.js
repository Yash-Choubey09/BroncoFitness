import { GoogleGenerativeAI } from '@google/generative-ai';
import { HfInference } from '@huggingface/inference';
import DietPlan from '../models/DietPlan.js';
import User from '../models/User.js';

const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2'];
const NUTRITION_DISCLAIMER = 'AI-generated nutrition values are estimates. Verify portions and food labels; consult a qualified clinician for medical dietary needs.';

function readPlanJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Nutrition provider returned an invalid plan. Please try again.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

function validateMealPlan(plan, goal) {
  const meals = {};
  for (const slot of MEAL_SLOTS) {
    const meal = plan?.[slot];
    if (!meal || typeof meal.name !== 'string' || !meal.name.trim() || !Array.isArray(meal.items) || meal.items.length === 0) {
      if (slot === 'snack2') { meals[slot] = undefined; continue; }
      throw new Error(`Nutrition provider omitted the ${slot} meal. Please try again.`);
    }
    const numeric = ['calories', 'protein', 'carbs', 'fat'];
    const cleanMeal = { name: meal.name.trim(), items: meal.items.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean) };
    for (const key of numeric) {
      const value = Number(meal[key]);
      if (!Number.isFinite(value) || value < 0) throw new Error(`Nutrition provider returned an invalid ${key} estimate. Please try again.`);
      cleanMeal[key] = Math.round(value);
    }
    meals[slot] = cleanMeal;
  }
  return { goal, ...meals, nutritionDisclaimer: NUTRITION_DISCLAIMER, planName: `${goal} meal plan` };
}

function getConfiguredProviderKeys() {
  const hfKey = process.env.HF_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  return {
    hfKey: hfKey && !/^YOUR_|^mocked_/i.test(hfKey) ? hfKey : null,
    geminiKey: geminiKey && !/^YOUR_|^mocked_/i.test(geminiKey) ? geminiKey : null,
  };
}

async function requestGeneratedPlan(prompt) {
  const { hfKey, geminiKey } = getConfiguredProviderKeys();
  if (!hfKey && !geminiKey) {
    const error = new Error('Meal plan generation is unavailable until an AI provider is configured.');
    error.status = 503;
    throw error;
  }

  let providerError;
  if (hfKey) {
    try {
      const hf = new HfInference(hfKey);
      const result = await hf.chatCompletion({
        model: 'Qwen/Qwen2.5-72B-Instruct',
        messages: [
          { role: 'system', content: 'Create practical meal plans. Return only valid JSON with breakfast, lunch, dinner, snack1, snack2. Each meal must contain name, items (string array), calories, protein, carbs, fat. Nutrition numbers are estimates, never claim medical precision.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 1200,
        temperature: 0.3,
      });
      const content = result.choices?.[0]?.message?.content;
      if (content) return readPlanJson(content);
      throw new Error('The nutrition provider returned an empty response.');
    } catch (error) {
      providerError = error;
      console.error('Nutrition provider request failed.');
    }
  }

  if (geminiKey) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
      });
      const result = await model.generateContent(prompt);
      return readPlanJson(result.response.text());
    } catch (error) {
      providerError = error;
      console.error('Nutrition provider request failed.');
    }
  }

  const error = new Error('The nutrition service could not generate a plan right now. Please try again shortly.');
  error.status = 502;
  error.cause = providerError;
  throw error;
}

const serializeDietPlan = (plan) => {
  const value = plan?.toObject ? plan.toObject() : { ...plan };
  return {
    ...value,
    snack1: value.snack1 || value.snacks || null,
    snack2: value.snack2 || null,
    planName: value.planName || `${value.goal || 'Fitness'} meal plan`,
    nutritionDisclaimer: value.nutritionDisclaimer || NUTRITION_DISCLAIMER,
  };
};

export const getMyDietPlan = async (req, res) => {
  try {
    const plans = await DietPlan.find({ userId: req.user._id }).sort({ date: -1 }).limit(100);
    return res.json(plans.map(serializeDietPlan));
  } catch (error) {
    console.error('Could not load meal plans:', error.message);
    return res.status(500).json({ message: 'Could not load your saved meal plans.' });
  }
};

export const generateDietPlan = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('fitnessGoal dietPreference');
    if (!user) return res.status(404).json({ message: 'Account not found.' });

    const goal = String(req.body?.goal || user.fitnessGoal || '').trim().toLowerCase();
    const allowedGoals = ['fat loss', 'muscle gain', 'strength', 'stamina', 'general fitness', 'maintenance'];
    if (!allowedGoals.includes(goal)) return res.status(400).json({ message: 'Choose a valid fitness goal before generating a meal plan.' });
    const dietPreference = user.dietPreference || 'No dietary preference provided';
    const prompt = `Create a practical one-day meal plan for a fitness app user. Goal: ${goal}. Dietary preference: ${dietPreference}. Do not invent personal health data. Estimate nutrition from the listed ingredients and ordinary portions, and return only JSON with keys goal, breakfast, lunch, dinner, snack1, snack2. Each meal must include name, items (string array with portions), calories, protein, carbs, fat. All nutrition figures are estimates, not clinical advice. If a second snack is unnecessary, set snack2 to null.`;
    const rawPlan = await requestGeneratedPlan(prompt);
    const plan = validateMealPlan(rawPlan, goal);
    const numericMeals = MEAL_SLOTS.map((slot) => plan[slot]).filter(Boolean);
    plan.calories = numericMeals.reduce((sum, meal) => sum + meal.calories, 0);
    plan.protein = numericMeals.reduce((sum, meal) => sum + meal.protein, 0);
    plan.carbs = numericMeals.reduce((sum, meal) => sum + meal.carbs, 0);
    plan.fat = numericMeals.reduce((sum, meal) => sum + meal.fat, 0);
    return res.json(serializeDietPlan(plan));
  } catch (error) {
    console.error('Meal plan generation failed:', error.message);
    return res.status(error.status || 502).json({ message: error.message || 'Meal plan generation failed. Please try again.' });
  }
};

export const saveDietPlan = async (req, res) => {
  try {
    const { userId, _id, __v, ...input } = req.body || {};
    const savedPlan = await DietPlan.create({ ...input, userId: req.user._id, date: new Date() });
    return res.status(201).json(serializeDietPlan(savedPlan));
  } catch (error) {
    console.error('Could not save meal plan:', error.message);
    return res.status(400).json({ message: 'Could not save the meal plan. Please review it and try again.' });
  }
};
