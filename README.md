# BRONCOFITNESS

A production-ready full stack web application for an AI-powered fitness platform with stunning animations, interactive components, and a futuristic aesthetic. Built with React (Vite), Node.js (Express), MongoDB, TailwindCSS, Framer Motion, and Three.js.

## Tech Stack
- **Frontend**: React (Vite), TailwindCSS, Framer Motion, Three.js, React Router
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT Auth
- **UI/UX**: Custom Glassmorphism, Neon Highlights, Dark Mode UI

## Installation Guide

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally or a MongoDB Atlas URI

### Step 1: Clone the Repository
Ensure you are in the project root directory (`c:\Users\LENOVO\Desktop\AGAutonomous AI Based Fitness Coach - Project`).

### Step 2: Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set your Environment Variables:
   Copy `backend/.env.example` to `backend/.env`, then set `MONGODB_URI` and a long random `JWT_SECRET`. Add `CLIENT_URL` for the frontend origin. Meal and chat generation require a configured provider key (`GEMINI_API_KEY` or `HF_API_KEY`); those features return a clear error when no provider is configured.
   
4. Start the backend server:
   ```bash
   npm run dev
   ```

### Step 3: Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `frontend/.env.example` to `frontend/.env` for local development (`VITE_API_URL=http://localhost:5000`). Production Vercel builds call `/api/*` through `frontend/vercel.json`, so they do not need a `VITE_API_URL` setting.
4. Start the Vite development server:
   ```bash
   npm run dev
   ```

### Step 4: Access the Application
Open the frontend at the local Vite URL printed by `npm run dev` (usually `http://localhost:5173`).

---
*Created by Antigravity (Advanced Agentic AI).*
