import React, { useEffect, useState } from 'react'
import {
  BookOpen, Crown, Flame, GraduationCap, LayoutDashboard, Map, Target, UserRound, Zap,
} from 'lucide-react'
import { useProgress, dailyGoalXp } from './lib/store'
import { computeMetrics, weakestSkill } from './lib/coach'
import { ratingToPhase, todayKey } from './lib/format'
import { PHASES } from './lib/roadmap'
import { initials } from './lib/uiHelpers'
import coursesData from './data/courses.json'
import lessonsData from './data/lessons.json'
import Dashboard from './components/Dashboard'
import OpeningLab from './components/OpeningLab'
import Tactics from './components/Tactics'
import EndgameLab from './components/EndgameLab'
import Lessons from './components/Lessons'
import Roadmap from './components/Roadmap'
import Profile from './components/Profile'
import Onboarding from './components/Onboarding'

const NAV = [
  { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Train' },
  { view: 'openings', label: 'Opening Lab', icon: BookOpen, group: 'Improve' },
  { view: 'tactics', label: 'Tactics Lab', icon: Target, group: 'Improve' },
  { view: 'endgame', label: 'Endgame Dojo', icon: Crown, group: 'Improve' },
  { view: 'lessons', label: 'Lessons', icon: GraduationCap, group: 'Improve' },
  { view: 'roadmap', label: 'Roadmap', icon: Map, group: 'Plan' },
  { view: 'profile', label: 'Profile', icon: UserRound, group: 'Plan' },
]

const GROUPS = ['Train', 'Improve', 'Plan']

export default function App() {
  const { state } = useProgress()
  const [route, setRoute] = useState({ view: 'dashboard', params: {} })
  const [retakeOpen, setRetakeOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const go = (view, params = {}) => {
    setRoute({ view, params })
    setMobileNavOpen(false)
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [route.view, route.params?.nonce])

  // If a user resets progress, return to the dashboard behind the onboarding overlay.
  useEffect(() => {
    if (!state.profile.onboarded && route.view !== 'dashboard') setRoute({ view: 'dashboard', params: {} })
  }, [state.profile.onboarded])

  const metrics = computeMetrics(state, coursesData.courses, lessonsData.lessons)
  const profile = state.profile
  const goalXp = dailyGoalXp(profile.dailyMinutes)
  const dailyXp = state.daily?.xp || 0
  const phase = PHASES[ratingToPhase(metrics.trainingRating)]
  const weak = weakestSkill(state)
  const activeNav = NAV.find((n) => n.view === route.view)

  const page = (() => {
    switch (route.view) {
      case 'openings': return <OpeningLab route={route} go={go} />
      case 'tactics': return <Tactics route={route} go={go} />
      case 'endgame': return <EndgameLab route={route} go={go} />
      case 'lessons': return <Lessons route={route} go={go} />
      case 'roadmap': return <Roadmap state={state} go={go} />
      case 'profile': return <Profile state={state} go={go} onRetakeDiagnostic={() => setRetakeOpen(true)} />
      case 'dashboard':
      default:
        return <Dashboard state={state} go={go} />
    }
  })()

  return (
    <div className="app-shell">
      <div className="app-bg" aria-hidden="true" />
      <aside className="sidebar">
        <button className="brand" onClick={() => go('dashboard')} aria-label="PawnPath home">
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span className="brand-text">PawnPath<span>Personal Chess Trainer</span></span>
        </button>

        <button className="side-profile" onClick={() => go('profile')}>
          <span className="avatar">{initials(profile.name)}</span>
          <span className="side-profile-text">
            <strong>{profile.name || 'Player'}</strong>
            <small>{phase.title} · {profile.dailyMinutes} min/day</small>
          </span>
          <span className="side-profile-rating">{Math.round(metrics.trainingRating)}</span>
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          {GROUPS.map((group) => (
            <div key={group} className="side-nav-group">
              <span className="side-nav-label">{group}</span>
              {NAV.filter((n) => n.group === group).map((item) => {
                const Icon = item.icon
                const active = route.view === item.view
                return (
                  <button key={item.view} className={`side-nav-item ${active ? 'active' : ''}`} onClick={() => go(item.view)} aria-current={active ? 'page' : undefined}>
                    <Icon size={18} strokeWidth={2.1} aria-hidden="true" />
                    <span>{item.label}</span>
                    {active && <span className="side-nav-active-dot" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="side-foot">
          <div className="side-goal-card">
            <div className="side-goal-top"><span><Zap size={14} /> Today’s goal</span><strong>{dailyXp}/{goalXp} XP</strong></div>
            <div className="progress" style={{ height: 7 }}><div className="progress-fill" style={{ width: `${Math.min(100, (dailyXp / goalXp) * 100)}%`, background: dailyXp >= goalXp ? 'var(--accent)' : 'var(--gold)' }} /></div>
            <div className="side-goal-bottom"><span><Flame size={13} /> {metrics.currentStreak}-day streak</span><span>{dailyXp >= goalXp ? 'Goal reached ✓' : `${Math.max(0, goalXp - dailyXp)} XP left`}</span></div>
          </div>
          <button className="side-focus" onClick={() => go('roadmap')}>
            <span className="side-focus-kicker">Road to 1600</span>
            <strong>{phase.range} · {phase.title}</strong>
            <span>Focus skill: {weak} <span aria-hidden="true">→</span></span>
          </button>
          <p className="side-version">PawnPath v1.0 · offline-first · data stays in this browser</p>
        </div>
      </aside>

      <header className="mobile-topbar">
        <button className="brand brand-mobile" onClick={() => go('dashboard')}>
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span className="brand-text">PawnPath<span>Personal Chess Trainer</span></span>
        </button>
        <div className="mobile-top-right">
          <span className="mobile-xp"><Zap size={14} /> {dailyXp}/{goalXp}</span>
          <button className="avatar avatar-sm" onClick={() => go('profile')} aria-label="Open profile">{initials(profile.name)}</button>
        </div>
      </header>

      <main className="main-content">
        {page}
        <footer className="app-footer">
          <span>PawnPath · built from an openly licensed chess knowledge base (Lichess CC0, Wikipedia/Wikibooks CC BY-SA 4.0).</span>
          <span>Today: {todayKey()} · Your progress is stored only in this browser.</span>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = route.view === item.view
          return (
            <button key={item.view} className={`mobile-nav-item ${active ? 'active' : ''}`} onClick={() => go(item.view)} aria-current={active ? 'page' : undefined}>
              <Icon size={19} strokeWidth={2.1} aria-hidden="true" />
              <span>{item.label.replace(' Lab', '').replace(' Dojo', '')}</span>
            </button>
          )
        })}
      </nav>

      <Onboarding open={!profile.onboarded} mode="onboarding" onFinish={() => go('dashboard')} />
      <Onboarding open={retakeOpen && profile.onboarded} mode="retake" onClose={() => setRetakeOpen(false)} onFinish={() => setRetakeOpen(false)} />
    </div>
  )
}
