import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true },
  age: { type: Number },
  height: { type: Number }, // in cm
  weight: { type: Number }, // in kg
  targetWeight: { type: Number },
  dailyCalorieTarget: { type: Number, min: 1 },
  workoutDaysPerWeek: { type: Number, min: 1, max: 7 },
  fitnessGoal: { 
    type: String, 
    enum: ['fat loss', 'muscle gain', 'strength', 'stamina', 'general fitness', 'maintenance']
  },
  experienceLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced']
  },
  dietPreference: {
    type: String,
    enum: ['vegetarian', 'non vegetarian', 'vegan'],
  }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
