import User from '../models/User.js';
import Progress from '../models/Progress.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  fitnessGoal: user.fitnessGoal,
  experienceLevel: user.experienceLevel,
  weight: user.weight,
  targetWeight: user.targetWeight,
  height: user.height,
  age: user.age,
  dailyCalorieTarget: user.dailyCalorieTarget,
  workoutDaysPerWeek: user.workoutDaysPerWeek,
  dietPreference: user.dietPreference,
});

const validateCredentials = ({ name, email, password }, { requireName = false } = {}) => {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail || !isValidEmail(normalizedEmail)) return { error: 'Enter a valid email address.' };
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return { error: 'Password must be at least 8 characters and no more than 72 bytes.' };
  }
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  if (requireName && (!normalizedName || normalizedName.length > 80)) return { error: 'Enter your name (up to 80 characters).' };
  return { name: normalizedName, email: normalizedEmail, password };
};

const validateSignupProfile = ({ fitnessGoal, experienceLevel, dietPreference }) => {
  const goals = ['fat loss', 'muscle gain', 'strength', 'stamina', 'general fitness', 'maintenance'];
  const levels = ['beginner', 'intermediate', 'advanced'];
  const diets = ['vegetarian', 'non vegetarian', 'vegan'];
  if (!goals.includes(fitnessGoal)) return 'Select a valid fitness goal.';
  if (!levels.includes(experienceLevel)) return 'Select an experience level.';
  if (!diets.includes(dietPreference)) return 'Select a diet preference.';
  return null;
};

export const signup = async (req, res) => {
  try {
    const input = validateCredentials(req.body || {}, { requireName: true });
    if (input.error) return res.status(400).json({ message: input.error });
    const profileError = validateSignupProfile(req.body || {});
    if (profileError) return res.status(400).json({ message: profileError });
    const { name, email, password } = input;
    const { age, height, weight, fitnessGoal, experienceLevel, dietPreference } = req.body || {};

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      age,
      height,
      weight,
      fitnessGoal,
      experienceLevel,
      dietPreference
    });

    if (user) {
      res.status(201).json({
        ...publicUser(user),
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error(error);
    if (error?.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
    if (error?.name === 'ValidationError') return res.status(400).json({ message: error.message });
    console.error('Signup failed:', error);
    res.status(500).json({ message: 'Could not create your account. Please try again.' });
  }
};

export const login = async (req, res) => {
  try {
    const input = validateCredentials(req.body || {});
    if (input.error) return res.status(400).json({ message: input.error });
    const { email, password } = input;

    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        ...publicUser(user),
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ message: 'Could not sign in. Please try again.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const updates = req.body;

    const oldUser = await User.findById(userId);
    if (!oldUser) return res.status(404).json({ message: 'User not found' });

    // Sanitize updates
    const allowed = ['name', 'weight', 'targetWeight', 'height', 'age', 'dailyCalorieTarget', 'workoutDaysPerWeek', 'fitnessGoal', 'experienceLevel', 'dietPreference'];
    const filteredUpdates = {};
    allowed.forEach((key) => {
      if (updates[key] === undefined) return;
      filteredUpdates[key] = ['fitnessGoal', 'experienceLevel', 'dietPreference'].includes(key) && updates[key] === '' ? null : updates[key];
    });

    // Perform direct update
    const updatedUser = await User.findByIdAndUpdate(userId, filteredUpdates, { new: true, runValidators: true }).select('-password');

    // Handle weight log separately to keep it clean
    if (updates.weight !== undefined && Number(updates.weight) !== oldUser.weight) {
      const startOfDay = new Date(); startOfDay.setHours(0,0,0,0);
      const endOfDay = new Date(); endOfDay.setHours(23,59,59,999);
      
      const todayLog = await Progress.findOne({ userId, date: { $gte: startOfDay, $lte: endOfDay } });
      if (todayLog) {
        todayLog.weight = updates.weight;
        await todayLog.save();
      } else {
        const lastLog = await Progress.findOne({ userId }).sort({ date: -1 });
        await Progress.create({
          userId,
          weight: updates.weight,
          workoutStreak: lastLog ? lastLog.workoutStreak : 0,
          date: new Date()
        });
      }
    }

    return res.json(updatedUser);
  } catch (error) {
    console.error('[AUTH] Profile Update Failure:', error);
    return res.status(500).json({ message: error.message });
  }
};
