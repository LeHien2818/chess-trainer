import React from 'react'
import { ArrowRight, Check, CheckCircle2, Circle, Compass, Flag, Lightbulb, Map, Rocket, Target, Trophy } from 'lucide-react'
import coursesData from '../data/courses.json'
import lessonsData from '../data/lessons.json'
import { PHASES } from '../lib/roadmap'
import { computeMetrics, recommendNext } from '../lib/coach'
import { ratingToPhase } from '../lib/format'
import { useProgress } from '../lib/store'
import { Button, Card, Pill, ProgressBar } from './UI'

const COURSES = coursesData.courses
const LESSONS = lessonsData.lessons

export default function Roadmap({ state, go }) {
  const metrics = computeMetrics(state, COURSES, LESSONS)
  const phaseIdx = ratingToPhase(metrics.trainingRating)
  const profile = state.profile
  const start = profile.selfRating || 600
  const target = profile.targetRating || 1600
  const overall = Math.max(0, Math.min(100, ((metrics.trainingRating - start) / Math.max(1, target - start)) * 100))
  const rec = recommendNext(state, COURSES, LESSONS, [])

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Your roadmap · from 600 to 1600</span>
          <h1>Three phases. <em>One step at a time.</em></h1>
          <p className="lead">Rating gains come from fixing one leak at a time and playing real games between training sessions. This roadmap turns the climb into a sequence: first stop losing, then see more tactics and understand plans, then convert advantages consistently.</p>
        </div>
      </div>

      <Card className="roadmap-hero">
        <div className="roadmap-hero-top">
          <div>
            <span className="eyebrow">Current phase · Phase {phaseIdx + 1}</span>
            <h2>{PHASES[phaseIdx].title} <span className="range-pill">{PHASES[phaseIdx].range}</span></h2>
            <p className="lead small">{PHASES[phaseIdx].tagline}</p>
          </div>
          <div className="roadmap-rating">
            <span>Training estimate</span>
            <strong>{Math.round(metrics.trainingRating)}<small> / {target}</small></strong>
            <span className="start-note">started at {start}</span>
          </div>
        </div>
        <div className="roadmap-bar">
          <div className="roadmap-bar-fill" style={{ width: `${overall}%` }} />
          <div className="roadmap-marker" style={{ left: '0%' }}><span>{start}</span></div>
          <div className="roadmap-marker" style={{ left: `${Math.max(0, Math.min(100, ((900 - start) / Math.max(1, target - start)) * 100))}%` }}><span>900</span></div>
          <div className="roadmap-marker" style={{ left: `${Math.max(0, Math.min(100, ((1200 - start) / Math.max(1, target - start)) * 100))}%` }}><span>1200</span></div>
          <div className="roadmap-marker" style={{ left: '100%' }}><span>1600</span></div>
        </div>
        <div className="roadmap-note">
          <Lightbulb size={16} />
          <span>Your <strong>training estimate</strong> is a practice metric based on your diagnostic, puzzles, lessons and drills — not your official chess.com rating. If your online rating jumps ahead, update your starting rating in Profile. <strong>Play slow games regularly:</strong> the trainer prepares you, but the rating comes from applying these ideas in real games.</span>
        </div>
        <div className="roadmap-hero-actions">
          <Button iconRight={ArrowRight} onClick={() => go(rec.view, rec.params)}>{rec.cta} · {rec.title.length > 38 ? `${rec.title.slice(0, 38)}…` : rec.title}</Button>
          <span className="road-hint">{rec.reason}</span>
        </div>
      </Card>

      <div className="phase-stack">
        {PHASES.map((phase, idx) => {
          const passed = idx < phaseIdx
          const current = idx === phaseIdx
          const doneMilestones = phase.milestones.filter((m) => (metrics[m.metric] || 0) >= m.target).length
          return (
            <Card key={phase.id} className={`phase-card ${current ? 'current' : ''} ${passed ? 'passed' : ''}`}>
              <div className="phase-head">
                <div className={`phase-number ${current ? 'current' : ''} ${passed ? 'passed' : ''}`}>{passed ? <Check size={20} /> : idx + 1}</div>
                <div className="phase-title">
                  <div className="phase-title-row">
                    <h2>{phase.title}</h2>
                    <Pill tone={current ? 'gold' : passed ? 'good' : 'default'}>{current ? 'You are here' : passed ? 'Completed focus' : phase.range}</Pill>
                  </div>
                  <p className="phase-tagline">{phase.tagline}</p>
                </div>
                <div className="phase-milestone-count"><strong>{doneMilestones}<small>/{phase.milestones.length}</small></strong><span>milestones</span></div>
              </div>
              <div className="phase-body">
                <p className="phase-desc">{phase.description}</p>
                <div className="phase-grid">
                  <div className="phase-focus">
                    <h3><Target size={16} /> Focus for this phase</h3>
                    <ul>
                      {phase.focus.map((item, i) => <li key={i}><span className="bullet-dot" />{item}</li>)}
                    </ul>
                  </div>
                  <div className="phase-habits">
                    <h3><Compass size={16} /> Habits to build</h3>
                    <ul>
                      {phase.habits.map((item, i) => <li key={i}><CheckCircle2 size={15} />{item}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="milestone-list">
                  <h3><Flag size={16} /> Milestones <span>— counted across your whole training history</span></h3>
                  {phase.milestones.map((m) => {
                    const value = metrics[m.metric] || 0
                    const done = value >= m.target
                    const shown = m.metric === 'tacticsRating' ? Math.round(value) : value
                    return (
                      <div key={m.id} className={`milestone-row ${done ? 'done' : ''}`}>
                        <div className="milestone-check">{done ? <Check size={14} /> : <Circle size={14} />}</div>
                        <div className="milestone-main">
                          <div><strong>{m.label}</strong><span>{Math.min(shown, m.target)}{m.target > 1 ? ` / ${m.target}` : ''}</span></div>
                          <ProgressBar value={Math.min(value, m.target)} max={m.target} height={5} color={done ? 'var(--accent)' : current ? 'var(--gold)' : 'var(--muted)'} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="roadmap-footer-card">
        <div className="how-icon"><Rocket size={20} /></div>
        <div>
          <h3>The 1600 checklist outside the app</h3>
          <p>Train here for 15–45 focused minutes most days, but also <strong>play slow games</strong> (10–15 minutes or longer) and <strong>review every loss</strong>: find the first move where your plan disappeared, the first missed check/capture/threat, and any opening position where you left your repertoire. Bring those positions back to the Opening Lab, Tactics lab or Endgame dojo. Rating follows from fixing real mistakes — the trainer just makes sure you practise the right ones.</p>
        </div>
      </Card>
    </div>
  )
}
