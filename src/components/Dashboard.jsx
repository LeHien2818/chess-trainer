import React from 'react'
import {
  ArrowRight, BarChart3, BookOpen, Check, CheckCircle2, ChevronRight, Clock, Crown, Flame, GraduationCap,
  Lightbulb, Map, Play, Sparkles, Target, Trophy, Zap,
} from 'lucide-react'
import coursesData from '../data/courses.json'
import lessonsData from '../data/lessons.json'
import tacticsData from '../data/tactics.json'
import { useProgress, SKILL_KEYS, SKILL_META } from '../lib/store'
import {
  buildDailyPlan, computeMetrics, courseStats, nextLesson, pickEndgameDrill, pickSmartLine, recommendNext,
  weakestCourse, weakestSkill,
} from '../lib/coach'
import { DAILY_TIPS, PHASES } from '../lib/roadmap'
import { formatDate, greeting, ratingToPhase, todayKey } from '../lib/format'
import { initials } from '../lib/uiHelpers'
import { Button, Card, Pill, ProgressBar, SkillBar, StatTile } from './UI'

const COURSES = coursesData.courses
const LESSONS = lessonsData.lessons
const PUZZLES = tacticsData.puzzles
const ACTIVITY_ICON = {
  opening: <BookOpen size={16} />, tactics: <Target size={16} />, puzzles: <Target size={16} />,
  lesson: <GraduationCap size={16} />, lessons: <GraduationCap size={16} />,
  endgame: <Crown size={16} />, onboarding: <Sparkles size={16} />,
}

function Ring({ value, size = 76, stroke = 7, color = 'var(--accent)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, value))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  )
}

export default function Dashboard({ state, go }) {
  const { daily } = state
  const profile = state.profile
  const metrics = computeMetrics(state, COURSES, LESSONS)
  const plan = buildDailyPlan(state, COURSES, LESSONS)
  const rec = recommendNext(state, COURSES, LESSONS, PUZZLES)
  const weak = weakestSkill(state)
  const phaseIdx = ratingToPhase(metrics.trainingRating)
  const phase = PHASES[phaseIdx]
  const dailyGoal = plan.goalXp
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000)
  const tip = DAILY_TIPS[dayOfYear % DAILY_TIPS.length]
  const courseStatsList = COURSES.map((c) => courseStats(c, state))
  const startRating = profile.selfRating || 600
  const roadPct = Math.max(0, Math.min(100, ((metrics.trainingRating - startRating) / Math.max(1, profile.targetRating - startRating)) * 100))
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    const key = todayKey(d)
    const active = (state.activity || []).some((a) => a.date === key)
    return { key, label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), active, today: key === todayKey() }
  })
  const firstName = (profile.name || 'Player').split(' ')[0]

  const runRec = () => go(rec.view, rec.params)

  const startTask = (task) => {
    const nonce = Date.now()
    if (task.type === 'opening') {
      const ws = weakestCourse(state, COURSES)
      go('openings', { courseId: ws.course.meta.id, start: 'smart', nonce })
    } else if (task.type === 'puzzles') {
      go('tactics', { autostart: true, filterTag: 'All', size: task.target, nonce })
    } else if (task.type === 'lessons') {
      go('lessons', { lessonId: nextLesson(LESSONS, state).id, nonce })
    } else if (task.type === 'endgame') {
      go('endgame', { drillId: pickEndgameDrill(state).id, nonce })
    }
  }

  return (
    <div className="page fade-in">
      <div className="dash-greeting">
        <div>
          <span className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · Phase {phaseIdx + 1}: {phase.title}</span>
          <h1>{greeting()}, {firstName}. <span className="dash-wave">♞</span></h1>
          <p className="lead">Your daily mission is built from your weakest skills, your due opening lines and your {profile.dailyMinutes}-minute rhythm. One focused session at a time — that is how 600 becomes 1600.</p>
        </div>
        <div className="greeting-actions">
          <button className="profile-chip" onClick={() => go('profile')} aria-label="Open profile">
            <span className="avatar">{initials(profile.name)}</span>
            <span><strong>{profile.name}</strong><small>{Math.round(metrics.trainingRating)} training estimate</small></span>
          </button>
        </div>
      </div>

      <div className="dash-main-grid">
        <Card className="next-card" style={{ '--next-color': rec.color || 'var(--accent)' }}>
          <div className="next-card-glow" aria-hidden="true" />
          <div className="next-card-head">
            <span className="eyebrow"><Sparkles size={14} /> {rec.eyebrow}</span>
            <Pill tone="default">{rec.reason}</Pill>
          </div>
          <h2>{rec.title}</h2>
          <p>{rec.description}</p>
          <div className="next-card-actions">
            <Button size="lg" icon={Play} onClick={runRec}>{rec.cta}</Button>
            <Button variant="ghost" icon={Map} onClick={() => go('roadmap')}>See the roadmap</Button>
          </div>
          <div className="next-card-foot">
            <div className="next-foot-item"><span>Training estimate</span><strong>{Math.round(metrics.trainingRating)}</strong></div>
            <div className="next-foot-item"><span>Goal</span><strong>{profile.targetRating}</strong></div>
            <div className="next-foot-item"><span>Phase</span><strong>{phase.range}</strong></div>
            <div className="next-foot-item"><span>Streak</span><strong>{metrics.currentStreak} day{metrics.currentStreak === 1 ? '' : 's'}</strong></div>
          </div>
        </Card>

        <Card className="daily-card">
          <div className="daily-card-head">
            <div>
              <span className="eyebrow">Today’s mission</span>
              <h2>{plan.doneCount} of {plan.total} tasks done</h2>
            </div>
            <Ring value={Math.min(1, (daily.xp || 0) / dailyGoal)} color={daily.goalMet ? 'var(--accent)' : 'var(--gold)'}>
              <strong>{daily.xp || 0}</strong><small>/{dailyGoal} XP</small>
            </Ring>
          </div>
          <div className="daily-task-list">
            {plan.tasks.map((task) => (
              <div key={task.id} className={`daily-task ${task.done ? 'done' : ''}`}>
                <div className="daily-task-icon">{task.done ? <Check size={17} /> : ACTIVITY_ICON[task.type]}</div>
                <div className="daily-task-main">
                  <div className="daily-task-top"><strong>{task.label}</strong><span>{Math.min(task.current, task.target)}/{task.target}</span></div>
                  <p>{task.detail}</p>
                  <ProgressBar value={Math.min(task.current, task.target)} max={task.target} height={5} color={task.done ? 'var(--accent)' : 'var(--gold)'} />
                </div>
                <Button size="sm" variant={task.done ? 'ghost' : 'secondary'} onClick={() => startTask(task)}>{task.done ? 'More' : task.cta}</Button>
              </div>
            ))}
          </div>
          <div className="daily-foot">
            <span>{daily.goalMet ? '🎉 Daily XP goal reached — streak secured for today.' : `Earn ${Math.max(0, dailyGoal - (daily.xp || 0))} more XP to secure today’s streak.`}</span>
          </div>
        </Card>
      </div>

      <div className="stat-grid four">
        <StatTile icon={<Trophy size={20} />} label="Training estimate" value={Math.round(metrics.trainingRating)} hint={`${Math.round(roadPct)}% of the way from ${startRating} to ${profile.targetRating}`} color="#5ee6a8" />
        <StatTile icon={<Target size={20} />} label="Tactics" value={`${metrics.tacticsRating}`} hint={`${metrics.puzzlesSolved} solved · ${metrics.puzzleAccuracy}% accuracy`} color="#f6c453" />
        <StatTile icon={<BookOpen size={20} />} label="Opening mastery" value={`${metrics.openingMastered}/${metrics.openingLines}`} hint={`${metrics.openingDrills} drills · ${metrics.openingAvgMastery}% average`} color="#60a5fa" />
        <StatTile icon={<Crown size={20} />} label="Endgame drills" value={metrics.endgameCompletions} hint={`${metrics.lessonsCompleted}/${metrics.lessonsTotal} lessons finished`} color="#c084fc" />
      </div>

      <div className="dash-two-col">
        <Card className="skills-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Your skill map</span>
              <h2>Where to focus next</h2>
            </div>
            <Pill tone="gold"><Lightbulb size={13} /> Focus: {SKILL_META[weak].label}</Pill>
          </div>
          <div className="skills-grid">
            {SKILL_KEYS.map((key) => (
              <SkillBar key={key} skillKey={key} value={profile.skills?.[key] ?? 30} meta={SKILL_META[key]} isWeak={key === weak} />
            ))}
          </div>
          <p className="card-footnote">Skill bars move as you finish drills, solve puzzles and complete lessons. The daily mission and recommendations automatically favour your lowest bars — retake the diagnostic in Profile any time.</p>
        </Card>

        <Card className="repertoire-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Your repertoire</span>
              <h2>Four openings, ready to drill</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => go('openings')} iconRight={ArrowRight}>Opening lab</Button>
          </div>
          <div className="repertoire-list">
            {courseStatsList.map((cs) => (
              <div key={cs.course.meta.id} className="repertoire-row" style={{ '--row-color': cs.course.meta.color }}>
                <div className="repertoire-icon" style={{ color: cs.course.meta.color, background: `color-mix(in srgb, ${cs.course.meta.color} 16%, transparent)` }}>{cs.course.meta.icon}</div>
                <div className="repertoire-main">
                  <div className="repertoire-top"><strong>{cs.course.meta.name}</strong><span>{cs.mastered}/{cs.lines} mastered · {cs.avgMastery}%</span></div>
                  <ProgressBar value={cs.avgMastery} color={cs.course.meta.color} height={6} />
                  <span className="repertoire-side">{cs.course.meta.side === 'white' ? 'White' : 'Black'} · {cs.due > 0 ? `${cs.due} due for review` : 'on track'}</span>
                </div>
                <Button size="sm" variant="secondary" onClick={() => go('openings', { courseId: cs.course.meta.id, start: 'smart', nonce: Date.now() })} icon={Play}>Drill</Button>
              </div>
            ))}
          </div>
          <div className="card-footnote">Every move in all 39 lines comes with an idea hint and an explanation — no bare move lists.</div>
        </Card>
      </div>

      <div className="dash-two-col even">
        <Card className="activity-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Recent activity</span>
              <h2>Your training log</h2>
            </div>
            <Pill tone="default">{profile.xp || 0} XP total</Pill>
          </div>
          {(state.activity || []).length === 0 ? (
            <div className="empty-state compact">
              <div className="empty-icon">♟️</div>
              <h3>Your first session starts here</h3>
              <p>Complete the recommended task above and it will show up in this log, along with the XP and skill progress it earned.</p>
            </div>
          ) : (
            <div className="activity-list">
              {(state.activity || []).slice(0, 8).map((a) => (
                <div key={a.id} className="activity-row">
                  <div className={`activity-icon type-${a.type}`}>{ACTIVITY_ICON[a.type] || <Zap size={16} />}</div>
                  <div className="activity-main"><strong>{a.title}</strong><span>{a.detail}</span></div>
                  <div className="activity-side">+{a.xp} XP<span>{formatDate(a.ts)}</span></div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="dash-side-stack">
          <Card className="rhythm-card">
            <div className="card-head-row">
              <div>
                <span className="eyebrow">Study rhythm</span>
                <h2>{metrics.currentStreak > 0 ? `${metrics.currentStreak}-day streak` : 'Start a streak today'}</h2>
              </div>
              <Flame size={22} className="flame-icon" />
            </div>
            <div className="week-dots">
              {weekDays.map((d) => (
                <div key={d.key} className={`week-day ${d.active ? 'active' : ''} ${d.today ? 'today' : ''}`}>
                  <span>{d.label}</span><div>{d.active ? <Check size={14} /> : null}</div>
                </div>
              ))}
            </div>
            <div className="rhythm-stats">
              <div><strong>{metrics.longestStreak}</strong><span>best streak</span></div>
              <div><strong>{metrics.lessonsCompleted}/{metrics.lessonsTotal}</strong><span>lessons done</span></div>
              <div><strong>{Math.round(roadPct)}%</strong><span>road to 1600</span></div>
            </div>
          </Card>
          <Card className="tip-card">
            <div className="tip-card-icon"><Lightbulb size={20} /></div>
            <div>
              <span className="eyebrow">Coach’s tip for today</span>
              <p>{tip}</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
