import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { Suspense, lazy } from 'react';
import { Landing } from './pages/Landing';
import { BackgroundEffects } from './components/layout/BackgroundEffects';
import { PageTransition } from './components/layout/PageTransition';
import { useLenis } from './hooks/useLenis';
import { CustomCursor } from './components/ui/CustomCursor';
import { AuthProvider, useAuth } from './context/AuthContext';
const Auth = lazy(() => import('./pages/Auth').then(m => ({ default: m.Auth })));

// Lazy loaded heavy sections
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Planner   = lazy(() => import('./pages/Planner').then(m => ({ default: m.Planner })));
const Diet      = lazy(() => import('./pages/Diet').then(m => ({ default: m.Diet })));
const Chatbot   = lazy(() => import('./pages/Chatbot').then(m => ({ default: m.Chatbot })));

// ── Scroll progress bar ────────────────────────────────────────────────────────
const ScrollProgress = () => {
  const progressRef = useRef(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return (
    <div ref={progressRef} className="scroll-progress-bar" aria-hidden="true" />
  );
};

// ── Branded page loader ────────────────────────────────────────────────────────
const PageLoader = () => (
  <div className="page-loader" role="status" aria-live="polite">
    <img className="page-loader-mark" src="/bronco-mark.svg" alt="" />
    <span>Preparing your space…</span>
  </div>
);

// ── Protected route ────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const ROUTE_METADATA = {
  '/': { title: 'BroncoFitness | Personal Fitness Coach', description: 'Build strength and healthier routines with personalized workout plans, practical nutrition guidance, progress tracking and an AI fitness coach.' },
  '/features': { title: 'Fitness Coaching Features | BroncoFitness', description: 'Explore personalized workout plans, nutrition guidance, progress tracking and AI coaching from BroncoFitness.', canonical: '/' },
  '/login': { title: 'Sign in | BroncoFitness', description: 'Sign in to your BroncoFitness account.' , private: true},
  '/signup': { title: 'Create your account | BroncoFitness', description: 'Create a BroncoFitness account to get started with personal fitness coaching.', private: true},
  '/dashboard': { title: 'Your fitness dashboard | BroncoFitness', description: 'Review your fitness activity, progress and training plan.', private: true},
  '/workouts': { title: 'Workout planner | BroncoFitness', description: 'Generate and manage workouts for your fitness goals.', private: true},
  '/diet': { title: 'Nutrition planner | BroncoFitness', description: 'Build and review practical nutrition plans for your fitness goals.', private: true},
  '/chat': { title: 'AI fitness coach | BroncoFitness', description: 'Chat with your BroncoFitness coach about workouts and nutrition.', private: true},
};

function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = ROUTE_METADATA[pathname] || ROUTE_METADATA['/'];
    document.title = page.title;
    document.documentElement.lang = 'en';
    const setMeta = (selector, attributes, content) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', { name: 'description' }, page.description);
    setMeta('meta[name="robots"]', { name: 'robots' }, page.private ? 'noindex, nofollow' : 'index, follow');
    setMeta('meta[property="og:title"]', { property: 'og:title' }, page.title);
    setMeta('meta[property="og:description"]', { property: 'og:description' }, page.description);
    const canonicalUrl = `${window.location.origin}${page.canonical || (pathname === '/' ? '/' : pathname)}`;
    setMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    setMeta('meta[property="og:image"]', { property: 'og:image' }, `${window.location.origin}/og-image.svg`);
    setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt' }, 'BroncoFitness — Train like you mean it');
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, page.title);
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, page.description);
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, `${window.location.origin}/og-image.svg`);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [pathname]);
  return null;
}

const AnimatedRoutes = () => {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
      <>
        <PageMetadata />
        <Suspense fallback={<PageLoader />}>
        <Routes location={location}>
          {/* Public Routes */}
          <Route path="/"        element={<PageTransition><Landing /></PageTransition>} />
          <Route path="/features" element={<PageTransition><Landing /></PageTransition>} />
          <Route path="/login"   element={<PageTransition><Auth /></PageTransition>} />
          <Route path="/signup"  element={<PageTransition><Auth /></PageTransition>} />

          {/* Protected Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><PageTransition><Dashboard /></PageTransition></ProtectedRoute>} />
          <Route path="/workouts"  element={<ProtectedRoute><PageTransition><Planner /></PageTransition></ProtectedRoute>} />
          <Route path="/diet"      element={<ProtectedRoute><PageTransition><Diet /></PageTransition></ProtectedRoute>} />
          <Route path="/chat"      element={<ProtectedRoute><PageTransition><Chatbot /></PageTransition></ProtectedRoute>} />
        </Routes>
      </Suspense>
      </>
  );
};

function AppInner() {
  useLenis();
  return (
    <Router>
      <div className="fitness-theme min-h-screen bg-black text-white font-sans selection:bg-neonCyan/30 font-light relative overflow-hidden">
        <ScrollProgress />
        <CustomCursor />
        <BackgroundEffects />
        <div className="relative z-10 flex flex-col min-h-screen w-full">
          <AnimatedRoutes />
        </div>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}

export default App;
