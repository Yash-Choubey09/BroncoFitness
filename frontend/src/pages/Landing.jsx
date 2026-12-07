import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowDown, ArrowRight, Check, ChevronDown, Dumbbell, Heart, MoveUpRight, Play, Sparkles, Timer, Zap } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import './Landing.css';
import './LandingShell.css';
import './LandingExtras.css';
import './LandingMobile.css';

const MEDIA = 'https://www.draftly.space/preset-sites/gallop/media/';
const WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function ViewportVideo({ className, poster, src, label }) {
  const videoRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 2;
    if (!video || reducedMotion.matches || navigator.connection?.saveData || lowMemory) return undefined;

    let inView = false;
    const syncPlayback = () => {
      if (!inView || document.visibilityState !== 'visible') {
        video.pause();
        return;
      }
      video.play().catch(() => {});
    };
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) video.load();
        syncPlayback();
      }, { rootMargin: '120px 0px', threshold: 0.1 })
      : null;
    if (observer) observer.observe(video);
    else { inView = true; video.load(); syncPlayback(); }

    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      video.pause();
    };
  }, [src]);

  return <video ref={videoRef} className={className} muted loop playsInline preload="none" poster={poster} aria-label={label}>
    <source src={src} type="video/mp4" />
  </video>;
}

function PlanBuilder() {
  const [goal, setGoal] = useState('Build strength');
  const [days, setDays] = useState(4);
  const [level, setLevel] = useState('Intermediate');
  const volumes = useMemo(() => Array.from({ length: 8 }, (_, i) => Math.round((days * (level === 'Beginner' ? 25 : level === 'Advanced' ? 48 : 36)) * (i < 6 ? .6 + i * .08 : 1.08 - (i - 6) * .18))), [days, level]);
  return <div className="fw-planner-card">
    <div className="fw-card-top"><span className="fw-live"><i /> YOUR STARTING POINT</span><span className="fw-mono">01 / 03</span></div>
    <h3>Make it yours.</h3>
    <p className="fw-card-copy">A few details in. A plan that fits your actual week out.</p>
    <label className="fw-field-label" htmlFor="fw-goal">YOUR FOCUS</label>
    <div className="fw-select-wrap"><select id="fw-goal" value={goal} onChange={e => setGoal(e.target.value)}><option>Build strength</option><option>Lose body fat</option><option>Improve endurance</option><option>Move more often</option></select><ChevronDown size={16}/></div>
    <div className="fw-setting"><div><span className="fw-field-label">DAYS YOU CAN TRAIN</span><b>{days} <small>days / week</small></b></div><input aria-label="Training days per week" type="range" min="2" max="6" value={days} onChange={e => setDays(+e.target.value)} /></div>
    <div className="fw-levels" role="group" aria-label="Training experience">{['Beginner', 'Intermediate', 'Advanced'].map(item => <button type="button" key={item} aria-pressed={level === item} onClick={() => setLevel(item)}>{item}</button>)}</div>
    <div className="fw-chart-head"><span>8-WEEK TRAINING RHYTHM</span><span>{goal.toUpperCase()}</span></div>
    <div className="fw-bars" aria-label="Illustrative eight week training progression">{volumes.map((v, i) => <div key={i} className="fw-bar-col"><span style={{ height: `${Math.max(18, v / Math.max(...volumes) * 100)}%` }} /><small>W{i + 1}</small></div>)}</div>
    <Link className="fw-button fw-button-dark fw-full" to="/signup">Build my plan <ArrowRight size={17}/></Link>
    <p className="fw-disclaimer">A starting template. Your coach adjusts as you go.</p>
  </div>;
}

function WorkoutPreview() {
  return <div className="fw-phone-wrap"><div className="fw-phone"><div className="fw-phone-notch"/><ViewportVideo className="fw-phone-video" src={`${MEDIA}gallop-close.mp4`} poster={`${MEDIA}poster-wide.jpg`} label="Training session preview"/><div className="fw-phone-overlay"><div className="fw-phone-date">WEDNESDAY · WEEK 04</div><div className="fw-session-pill"><span className="fw-session-icon"><Dumbbell size={16}/></span><span><small>TODAY'S SESSION</small><b>Full body · 42 min</b></span><ArrowRight size={16}/></div><div className="fw-coach-note"><span className="fw-coach-avatar">F</span><span><small>YOUR COACH</small><b>Keep it steady today.<br/>Good work stacks up.</b></span></div><button className="fw-start-button" type="button"><Play size={15} fill="currentColor"/> START SESSION</button></div></div><div className="fw-float-metric"><span className="fw-metric-icon"><Heart size={15}/></span><span><small>RECOVERY</small><b>Ready to go</b></span><span className="fw-ready-dot"/></div><div className="fw-float-week"><small>WEEKLY CONSISTENCY</small><b>4 <i>/ 5</i></b><div className="fw-week-dots">{WEEK.map((d,i)=><span key={d} className={i < 4 ? 'is-done' : ''} title={d}>{d[0]}</span>)}</div></div></div>;
}

function SignupForm() {
  const [email, setEmail] = useState(''); const [status, setStatus] = useState('');
  function submit(e) { e.preventDefault(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setStatus('That email address needs another look.'); return; } setStatus('You’re on the list. Your first week starts here.'); }
  return <form className="fw-signup" onSubmit={submit} noValidate><label className="sr-only" htmlFor="fw-email">Email address</label><input id="fw-email" type="email" placeholder="Your email address" value={email} onChange={e=>{setEmail(e.target.value);setStatus('');}} aria-describedby="fw-email-status"/><button className="fw-button fw-button-dark" type="submit">Get started <ArrowRight size={17}/></button><p id="fw-email-status" className="fw-form-status" aria-live="polite">{status || 'No card. No drama. Just a better routine.'}</p></form>;
}

const FAQS = [
  { question: 'What is BroncoFitness?', answer: 'BroncoFitness is a fitness coaching web app that brings personalized workout planning, nutrition guidance, progress tracking and an AI fitness coach together in one place.' },
  { question: 'Can BroncoFitness make a workout plan for my goals?', answer: 'Yes. Add your fitness goal, experience level and schedule to get a workout plan shaped around your starting point. You can update your profile as your goals change.' },
  { question: 'Does BroncoFitness also help with nutrition?', answer: 'Yes. The nutrition planner creates meal guidance based on your goal and diet preferences, alongside your training plan.' },
  { question: 'Is the AI fitness coach a replacement for medical advice?', answer: 'No. BroncoFitness provides general fitness and nutrition guidance. It is not a medical service and does not replace advice from a qualified health professional.' },
];

function FAQSection() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
  return <section className="fw-faq" id="fw-faq" aria-labelledby="fw-faq-title">
    <div className="fw-faq-heading"><span className="fw-section-index">GOOD TO KNOW</span><h2 id="fw-faq-title">A few things<br/><em>you might ask.</em></h2><p>Clear answers about how your fitness coach works.</p></div>
    <div className="fw-faq-list">{FAQS.map(({ question, answer }) => <details key={question}>
      <summary>{question}<span aria-hidden="true">+</span></summary>
      <p>{answer}</p>
    </details>)}</div>
    <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
  </section>;
}

export const Landing = () => <div className="fw-page-shell"><Navbar/><main className="fw-landing">
    <a className="fw-skip" href="#fw-main">Skip to content</a>
    <section className="fw-hero" id="fw-main">
      <div className="fw-hero-media"><ViewportVideo src={`${MEDIA}gallop-wide.mp4`} poster={`${MEDIA}poster-wide.jpg`} label="Athlete moving through a training session"/><div className="fw-media-shade"/><div className="fw-grain"/></div>
      <div className="fw-hero-copy"><p className="fw-eyebrow"><span className="fw-eyebrow-mark"><Activity size={13}/></span> BRONCOFITNESS <span className="fw-eyebrow-divider"/> COACHING THAT MOVES WITH YOU</p>
        <h1>Train like<br/><em>you mean it.</em></h1>
        <p className="fw-hero-description">A plan made for your body, your goals and the days that don’t go to plan.</p>
        <div className="fw-hero-actions"><Link className="fw-button fw-button-lime" to="/signup">Find your rhythm <ArrowRight size={17}/></Link><a className="fw-text-link" href="#fw-how">See how it works <ArrowDown size={15}/></a></div>
      </div>
      <div className="fw-hero-wordmark" aria-hidden="true">BRONCO</div>
      <div className="fw-hero-hud"><span className="fw-live"><i/> TRAINING / LIVE</span><span><small>EFFORT</small><b>YOUR PACE</b></span><span><small>RECOVERY</small><b>IN THE LOOP</b></span><span className="fw-hud-code">FW—001 / INDIA</span></div>
      <a href="#fw-proof" className="fw-scroll-cue"><span>SCROLL TO FIND YOUR FORM</span><ArrowDown size={14}/></a>
      <div className="fw-side-index">01 — 05</div>
    </section>

    <section className="fw-proof" id="fw-proof"><div className="fw-proof-intro"><span className="fw-section-index">01 / THE IDEA</span><p>Good training is<br/><strong>personal.</strong></p></div><p className="fw-proof-copy">No cookie-cutter routines. Just smart workouts, practical nutrition and a coach that helps you keep showing up.</p><div className="fw-proof-stat"><b>01</b><span>PLAN THAT FITS<br/>YOUR REAL LIFE</span></div><div className="fw-proof-stat"><b>↗</b><span>PROGRESS YOU<br/>CAN ACTUALLY FEEL</span></div></section>

    <section className="fw-builder" id="fw-plan"><div className="fw-builder-copy"><span className="fw-section-index">02 / YOUR PLAN</span><h2>A little structure.<br/><em>A lot more you.</em></h2><p>Start with what you want to do and how often you can do it. Your fitness coach helps shape the next step, then adapts as you get stronger.</p><ul className="fw-check-list"><li><Check size={15}/> Strength, conditioning and recovery</li><li><Check size={15}/> Built around your available days</li><li><Check size={15}/> Adjust as your goals change</li></ul><a href="#fw-how" className="fw-underlined-link">How your plan comes together <ArrowRight size={15}/></a></div><PlanBuilder/></section>

    <section className="fw-method" id="fw-how"><div className="fw-method-heading"><span className="fw-section-index">03 / THE METHOD</span><h2>Small steps.<br/><em>Strong habits.</em></h2><p>Fitness isn’t a 30-day challenge. It’s what you can keep doing after day 30.</p></div><div className="fw-steps"><article><span className="fw-step-number">01</span><div className="fw-step-icon"><Sparkles size={19}/></div><h3>Tell us what matters</h3><p>Your goals, your experience, your week. We start with the whole picture.</p><span className="fw-step-tag">YOUR STARTING POINT</span></article><article><span className="fw-step-number">02</span><div className="fw-step-icon"><Zap size={19}/></div><h3>Get a plan with purpose</h3><p>Training and nutrition guidance shaped to make progress feel doable.</p><span className="fw-step-tag">MADE AROUND YOU</span></article><article><span className="fw-step-number">03</span><div className="fw-step-icon"><Activity size={19}/></div><h3>Keep adapting</h3><p>Track the work, check in with your coach and adjust when life does.</p><span className="fw-step-tag">BETTER, WEEK BY WEEK</span></article></div></section>

    <section className="fw-app" id="fw-app"><div className="fw-app-copy"><span className="fw-section-index">04 / IN YOUR CORNER</span><h2>Your next workout.<br/><em>Already figured out.</em></h2><p>Open the app and know where to start. Your plan, your progress and your AI coach are all right there.</p><div className="fw-app-features"><div><span>01</span><b>Training plans</b><small>Made to match your goal</small></div><div><span>02</span><b>Food guidance</b><small>Useful, never fussy</small></div><div><span>03</span><b>AI coach</b><small>Answers when you need them</small></div></div><Link className="fw-underlined-link" to="/signup">Meet your coach <ArrowRight size={15}/></Link></div><WorkoutPreview/></section>

    <section className="fw-quote"><div className="fw-quote-mark">“</div><blockquote>Consistency doesn’t need to be perfect. It just needs to be yours.</blockquote><div className="fw-quote-credit"><span className="fw-quote-avatar">B</span><span><b>THE BRONCOFITNESS APPROACH</b><small>PROGRESS, WITHOUT THE PRESSURE</small></span></div><div className="fw-quote-lines" aria-hidden="true">YOU SHOW UP. WE HELP YOU KEEP GOING.</div></section>

    <FAQSection/>

    <section className="fw-cta" id="fw-start"><div className="fw-cta-image"><img src={`${MEDIA}poster-wide.jpg`} alt="Athlete training outdoors in warm afternoon light" loading="lazy"/><div className="fw-cta-image-overlay"/></div><div className="fw-cta-copy"><span className="fw-section-index">05 / START WHERE YOU ARE</span><h2>Ready when<br/><em>you are.</em></h2><p>Your first step doesn’t need a perfect Monday. Start with today.</p><SignupForm/><Link className="fw-login-link" to="/login">Already have an account? <span>Log in <MoveUpRight size={13}/></span></Link></div></section>
    <footer className="fw-footer"><Link to="/" className="fw-footer-brand"><img src="/bronco-mark.svg" alt=""/> BRONCOFITNESS<span>®</span></Link><p>Built for the long run. And the short ones.</p><a href="#fw-main">BACK TO TOP ↑</a></footer>
  </main></div>;
