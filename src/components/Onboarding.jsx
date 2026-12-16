import React, { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, Check, Clock, Crown, GraduationCap, ShieldCheck, Sparkles, Target, X } from 'lucide-react'
import lessonsData from '../data/lessons.json'
import { Button, ProgressBar, SkillBar } from './UI'
import { useProgress, SKILL_KEYS, SKILL_META } from '../lib/store'

function computeResult(answers) {
  const skillResults = {}
  for (const key of SKILL_KEYS) skillResults[key] = { correct: 0, total: 0 }
  let correct = 0
  for (const q of lessonsData.diagnostic) {
    const r = skillResults[q.skill]
    r.total += 1
    if (answers[q.id] === q.answer) { r.correct += 1; correct += 1 }
  }
  return { correct, total: lessonsData.diagnostic.length, skillResults, answers }
}

const TIME_OPTIONS = [
  { minutes: 15, label: '15 min', note: 'Quick habit: 1 drill, 3 puzzles, 1 lesson' },
  { minutes: 30, label: '30 min', note: 'Recommended: opening + 5 puzzles + lesson + endgame' },
  { minutes: 45, label: '45 min', note: 'Serious: 8 puzzles, full daily mission' },
  { minutes: 60, label: '60 min', note: 'Accelerated: 10 puzzles, 2 lessons, 2 endgames' },
]

export default function Onboarding({ open, mode = 'onboarding', onClose, onFinish }) {
  const { state, completeOnboarding, applyDiagnostic } = useProgress()
  const [step, setStep] = useState(mode === 'retake' ? 'diagnostic' : 'welcome')
  const [name, setName] = useState(state.profile.name === 'Player' ? '' : state.profile.name || '')
  const [selfRating, setSelfRating] = useState(state.profile.selfRating || 600)
  const [dailyMinutes, setDailyMinutes] = useState(state.profile.dailyMinutes || 30)
  const [qIndex, setQIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const diag = lessonsData.diagnostic
  const result = useMemo(() => computeResult(answers), [answers])
  const answeredCount = Object.keys(answers).length

  if (!open) return null

  const finishWithDiagnostic = () => {
    const diagResult = computeResult(answers)
    if (mode === 'retake') applyDiagnostic(diagResult)
    else completeOnboarding({ name, selfRating, dailyMinutes, diagnostic: diagResult })
    onFinish?.()
  }

  const skipDiagnostic = () => {
    if (mode === 'retake') { onClose?.(); return }
    completeOnboarding({ name, selfRating, dailyMinutes, diagnostic: null })
    onFinish?.()
  }

  const startDiagnostic = () => { setAnswers({}); setQIndex(0); setStep('diagnostic') }

  return (
    <div className="onboarding-screen" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="onboarding-container">
        <div className="onboarding-top">
          <div className="brand brand-lg">
            <span className="brand-mark" aria-hidden="true">♞</span>
            <span className="brand-text">PawnPath<span>Personal Chess Trainer</span></span>
          </div>
          {mode === 'retake' && <button className="icon-btn" onClick={onClose} aria-label="Close diagnostic"><X size={20} /></button>}
        </div>

        {step === 'welcome' && (
          <div className="onboarding-body fade-in">
            <div className="onboarding-hero">
              <span className="eyebrow">Your goal · 600 → 1600</span>
              <h1 id="onboarding-title">Train like a player with a plan,<br /><em>not a puzzle addict.</em></h1>
              <p className="lead">
                A personalized chess gym built around your repertoire — <strong>London System</strong> and <strong>Queen’s Gambit</strong> as White, <strong>Caro-Kann</strong> and <strong>Classical Sicilian</strong> as Black — with adaptive tactics, endgame drills, micro-lessons and a daily mission that changes as you improve.
              </p>
            </div>
            <div className="onboarding-features">
              <div className="onboarding-feature"><span className="feature-icon"><BookOpen size={20} /></span><div><strong>Opening lab with ideas</strong><p>39 annotated lines. Every move explained, with a hint before and feedback after.</p></div></div>
              <div className="onboarding-feature"><span className="feature-icon"><Target size={20} /></span><div><strong>Adaptive tactics</strong><p>336 curated puzzles rated 500–1900 that follow your tactics rating and weakest themes.</p></div></div>
              <div className="onboarding-feature"><span className="feature-icon"><Crown size={20} /></span><div><strong>Endgame dojo</strong><p>Practise queen mate, rook mate, key-square promotion and two-bishop mate on a real board.</p></div></div>
              <div className="onboarding-feature"><span className="feature-icon"><BarChart3 size={20} /></span><div><strong>Personal roadmap</strong><p>A daily mission, skill map and three phases from 600 to 1600 — adjusted to your results.</p></div></div>
            </div>
            <div className="onboarding-actions">
              <Button size="lg" iconRight={ArrowRight} onClick={() => setStep('setup')}>Build my training plan</Button>
            </div>
            <p className="fine-print">Your progress is stored only in this browser. This trainer does not connect to chess.com and its training estimate is a practice metric, not an official rating.</p>
          </div>
        )}

        {step === 'setup' && (
          <div className="onboarding-body fade-in">
            <button className="text-back" onClick={() => setStep('welcome')}><ArrowLeft size={16} /> Back</button>
            <span className="eyebrow">Step 1 of 2 · About you</span>
            <h2 id="onboarding-title">Let’s shape your plan</h2>
            <p className="lead small">Two quick questions so the daily mission fits your schedule and starting point.</p>
            <div className="form-grid">
              <label className="field">
                <span>What should I call you?</span>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" maxLength={24} />
              </label>
              <label className="field">
                <span>Your current chess.com rating</span>
                <input type="number" min="300" max="2400" step="10" value={selfRating} onChange={(e) => setSelfRating(e.target.value)} />
                <small>You said about 600 — adjust it if it changes. Goal: 1600.</small>
              </label>
            </div>
            <div className="field">
              <span><Clock size={15} /> How much time can you train per day?</span>
              <div className="time-grid">
                {TIME_OPTIONS.map((opt) => (
                  <button key={opt.minutes} type="button" className={`time-card ${Number(dailyMinutes) === opt.minutes ? 'selected' : ''}`} onClick={() => setDailyMinutes(opt.minutes)}>
                    <strong>{opt.label}</strong><span>{opt.note}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="focus-box">
              <Sparkles size={18} />
              <div><strong>Your personalized repertoire is already set</strong><p>White: London System + Queen’s Gambit. Black: Caro-Kann + Classical Sicilian (with anti-Sicilian answers).</p></div>
            </div>
            <div className="onboarding-actions between">
              <Button variant="ghost" onClick={skipDiagnostic}>Skip check · start at {selfRating}</Button>
              <Button size="lg" iconRight={ArrowRight} onClick={() => setStep('diagnostic')}>Continue to diagnostic</Button>
            </div>
          </div>
        )}

        {step === 'diagnostic' && (
          <div className="onboarding-body fade-in">
            {mode !== 'retake' ? (
              <button className="text-back" onClick={() => setStep('setup')}><ArrowLeft size={16} /> Back</button>
            ) : null}
            <div className="diag-head">
              <div>
                <span className="eyebrow">Step 2 of 2 · Placement check</span>
                <h2 id="onboarding-title">Where are you strong right now?</h2>
                <p className="lead small">10 questions across openings, tactics, calculation, middlegame, endgame and blunder habits. Don’t look anything up — honest answers give you a better plan.</p>
              </div>
              <div className="diag-counter"><strong>{qIndex + 1}</strong><span>/ {diag.length}</span></div>
            </div>
            <ProgressBar value={qIndex} max={diag.length} height={6} />
            <div className="diag-card">
              <span className="pill pill-default">{SKILL_META[diag[qIndex].skill]?.label}</span>
              <h3>{diag[qIndex].question}</h3>
              <div className="option-list">
                {diag[qIndex].options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`option-btn ${answers[diag[qIndex].id] === idx ? 'selected' : ''}`}
                    onClick={() => setAnswers((prev) => ({ ...prev, [diag[qIndex].id]: idx }))}
                  >
                    <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="onboarding-actions between">
              {qIndex > 0 ? <Button variant="ghost" icon={ArrowLeft} onClick={() => setQIndex((i) => i - 1)}>Previous</Button> : <span />}
              <div className="diag-nav">
                <Button variant="ghost" size="sm" onClick={skipDiagnostic}>Skip &amp; use balanced 600 plan</Button>
                {qIndex < diag.length - 1 ? (
                  <Button iconRight={ArrowRight} disabled={answers[diag[qIndex].id] === undefined} onClick={() => setQIndex((i) => i + 1)}>Next question</Button>
                ) : (
                  <Button iconRight={ArrowRight} disabled={answers[diag[qIndex].id] === undefined} onClick={() => setStep('result')}>See my plan</Button>
                )}
              </div>
            </div>
            <p className="fine-print">Answered {answeredCount} of {diag.length}. You can change any answer by going back.</p>
          </div>
        )}

        {step === 'result' && (
          <div className="onboarding-body fade-in">
            <span className="eyebrow">Your starting profile</span>
            <h2 id="onboarding-title">Plan ready, { (name || state.profile.name || 'Player').trim() }.</h2>
            <div className="result-top">
              <div className="result-score">
                <span>Diagnostic</span>
                <strong>{result.correct}<small>/{result.total}</small></strong>
                <p>{result.correct >= 7 ? 'Strong instincts — we will sharpen them and fill gaps.' : result.correct >= 4 ? 'A typical 600-level foundation. Plenty of quick wins ahead.' : 'Perfect starting point: the fundamentals will lift your rating fast.'}</p>
              </div>
              <div className="result-plan-note">
                <ShieldCheck size={22} />
                <div>
                  <strong>Your daily mission</strong>
                  <p>At {dailyMinutes} minutes per day: 1 opening drill, {dailyMinutes <= 15 ? 3 : dailyMinutes <= 30 ? 5 : dailyMinutes <= 45 ? 8 : 10} tactics puzzles, {dailyMinutes <= 15 ? 1 : 1} micro-lesson{dailyMinutes >= 60 ? 's' : ''}{dailyMinutes >= 30 ? ' and endgame practice' : ''}.</p>
                </div>
              </div>
            </div>
            <div className="result-skills">
              <h3>Your starting skill map</h3>
              <div className="result-skill-grid">
                {SKILL_KEYS.map((key) => (
                  <SkillBar key={key} skillKey={key} meta={SKILL_META[key]} value={result.skillResults[key].total ? 28 + Math.round((result.skillResults[key].correct / result.skillResults[key].total) * 16) : 30} compact />
                ))}
              </div>
              <p className="fine-print">Each correct answer in a skill raises its starting bar. The daily plan, lesson order and practice mix automatically focus more on your lowest bars.</p>
            </div>
            <div className="onboarding-actions">
              <Button size="lg" iconRight={ArrowRight} onClick={finishWithDiagnostic}>{mode === 'retake' ? 'Update my training plan' : 'Start training'}</Button>
            </div>
            {mode === 'retake' && <p className="fine-print">Your existing XP, streak and history are kept; only the skill map and training estimate are refreshed.</p>}
          </div>
        )}
      </div>
    </div>
  )
}
