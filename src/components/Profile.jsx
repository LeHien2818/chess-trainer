import React, { useEffect, useRef, useState } from 'react'
import {
  Activity, Award, BookOpen, Check, Clock, Crown, Download, Flame, GraduationCap, RotateCcw, Save, Shield,
  Sparkles, Target, Trophy, Upload, UserRound, Zap,
} from 'lucide-react'
import coursesData from '../data/courses.json'
import lessonsData from '../data/lessons.json'
import { useProgress, SKILL_KEYS, SKILL_META } from '../lib/store'
import { computeBadges, computeMetrics } from '../lib/coach'
import { formatDate, todayKey } from '../lib/format'
import { initials } from '../lib/uiHelpers'
import { Button, Card, Pill, ProgressBar, SkillBar, StatTile } from './UI'

const COURSES = coursesData.courses
const LESSONS = lessonsData.lessons
const TIME_OPTIONS = [15, 30, 45, 60]

export default function Profile({ state, onRetakeDiagnostic, go }) {
  const { updateProfile, resetProgress, exportData, importData } = useProgress()
  const profile = state.profile
  const metrics = computeMetrics(state, COURSES, LESSONS)
  const badges = computeBadges(state, COURSES, LESSONS)
  const earned = badges.filter((b) => b.earned).length
  const [name, setName] = useState(profile.name || '')
  const [selfRating, setSelfRating] = useState(profile.selfRating || 600)
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes || 30)
  const [savedTick, setSavedTick] = useState(false)
  const [dataMsg, setDataMsg] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => {
    setName(profile.name || '')
    setSelfRating(profile.selfRating || 600)
    setDailyMinutes(profile.dailyMinutes || 30)
  }, [profile.name, profile.selfRating, profile.dailyMinutes])

  const dirty = (name || 'Player') !== (profile.name || 'Player') || Number(selfRating) !== Number(profile.selfRating) || Number(dailyMinutes) !== Number(profile.dailyMinutes)

  function saveProfile(e) {
    e?.preventDefault()
    updateProfile({ name, selfRating, dailyMinutes })
    setSavedTick(true)
    setTimeout(() => setSavedTick(false), 2200)
  }

  function handleExport() {
    try {
      const blob = new Blob([exportData()], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pawnpath-backup-${todayKey()}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setDataMsg({ type: 'ok', text: 'Backup downloaded. Keep it somewhere safe — it contains your entire training history.' })
    } catch {
      setDataMsg({ type: 'err', text: 'Could not create the backup file in this browser.' })
    }
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const res = importData(text)
      if (res.ok) setDataMsg({ type: 'ok', text: 'Backup imported. Your plan, XP, mastery and history have been restored.' })
      else setDataMsg({ type: 'err', text: res.error })
    } catch {
      setDataMsg({ type: 'err', text: 'Could not read that file.' })
    }
  }

  function handleReset() {
    const ok = window.confirm('Reset ALL PawnPath progress on this device? This deletes your XP, streak, opening mastery, puzzle rating, lesson and endgame history. Export a backup first if you might want it back.')
    if (!ok) return
    resetProgress()
    setDataMsg({ type: 'ok', text: 'Progress reset. The welcome setup will guide you through building a new plan.' })
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Profile, plan &amp; progress</span>
          <h1>Your training, <em>your rules.</em></h1>
          <p className="lead">Change your daily rhythm, retake the placement diagnostic, review badges, and back up your progress. Everything is stored locally in this browser.</p>
        </div>
      </div>

      <Card className="profile-hero">
        <div className="profile-hero-left">
          <div className="profile-avatar">{initials(profile.name)}</div>
          <div>
            <span className="eyebrow">Player since {formatDate(profile.createdAt)}</span>
            <h2>{profile.name || 'Player'}</h2>
            <div className="profile-tags">
              <Pill tone="good">Training estimate {Math.round(metrics.trainingRating)}</Pill>
              <Pill tone="gold">Goal {profile.targetRating}</Pill>
              <Pill tone="default">Diagnostic {profile.diagnosticScore || 'not taken'}</Pill>
              <Pill tone="default">{profile.onboarded ? 'Plan active' : 'Setup pending'}</Pill>
            </div>
          </div>
        </div>
        <div className="profile-hero-stats">
          <div><strong>{profile.xp || 0}</strong><span>total XP</span></div>
          <div><strong>{metrics.currentStreak}</strong><span>day streak</span></div>
          <div><strong>{formatDate(profile.createdAt)}</strong><span>started</span></div>
        </div>
      </Card>

      <div className="stat-grid four">
        <StatTile icon={<Trophy size={20} />} label="Opening mastery" value={`${metrics.openingMastered}/${metrics.openingLines}`} hint={`${metrics.openingAvgMastery}% average · ${metrics.openingDrills} drills`} color="#5ee6a8" />
        <StatTile icon={<Target size={20} />} label="Tactics rating" value={metrics.tacticsRating} hint={`${metrics.puzzlesSolved} solved · ${metrics.puzzleAccuracy}% accuracy`} color="#f6c453" />
        <StatTile icon={<GraduationCap size={20} />} label="Lessons" value={`${metrics.lessonsCompleted}/${metrics.lessonsTotal}`} hint={`${metrics.endgameCompletions} endgame drill completions`} color="#c084fc" />
        <StatTile icon={<Flame size={20} />} label="Best streak" value={`${metrics.longestStreak} days`} hint={`best puzzle run: ${metrics.bestPuzzleStreak} in a row`} color="#fb7185" />
      </div>

      <div className="profile-grid">
        <Card className="profile-form-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Plan settings</span>
              <h2>Adjust your training</h2>
            </div>
            <UserRound size={20} className="muted-icon" />
          </div>
          <form onSubmit={saveProfile} className="profile-form">
            <label className="field">
              <span>Display name</span>
              <input type="text" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </label>
            <label className="field">
              <span>Current chess.com rating</span>
              <input type="number" min="300" max="2400" step="10" value={selfRating} onChange={(e) => setSelfRating(e.target.value)} />
              <small>Used as the start of your “road to 1600” bar. Changing it does not reset your training history.</small>
            </label>
            <div className="field">
              <span><Clock size={15} /> Daily training time</span>
              <div className="time-grid compact">
                {TIME_OPTIONS.map((min) => (
                  <button key={min} type="button" className={`time-card ${Number(dailyMinutes) === min ? 'selected' : ''}`} onClick={() => setDailyMinutes(min)}>
                    <strong>{min} min</strong>
                    <span>{min === 15 ? 'Quick habit' : min === 30 ? 'Recommended' : min === 45 ? 'Serious' : 'Accelerated'}</span>
                  </button>
                ))}
              </div>
              <small>Daily XP goal: {dailyGoalText(dailyMinutes)}. The daily mission task counts update automatically.</small>
            </div>
            <div className="profile-form-actions">
              <Button type="submit" icon={Save} disabled={!dirty}>{savedTick ? 'Saved!' : 'Save changes'}</Button>
              {dirty && <Button type="button" variant="ghost" onClick={() => { setName(profile.name || ''); setSelfRating(profile.selfRating || 600); setDailyMinutes(profile.dailyMinutes || 30) }}>Discard</Button>}
              {savedTick && <span className="saved-note"><Check size={15} /> Plan updated — today’s mission may have changed.</span>}
            </div>
          </form>
          <div className="diagnostic-row">
            <div>
              <strong><Sparkles size={16} /> Placement diagnostic</strong>
              <p>Retake the 10-question check to refresh your skill map and training estimate. Your XP, streak, mastery and history are kept.</p>
            </div>
            <Button variant="secondary" onClick={onRetakeDiagnostic}>Retake diagnostic</Button>
          </div>
        </Card>

        <Card className="skills-edit-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Skill profile</span>
              <h2>What your plan is balancing</h2>
            </div>
            <Zap size={20} className="muted-icon" />
          </div>
          <div className="skills-grid">
            {SKILL_KEYS.map((key) => <SkillBar key={key} skillKey={key} meta={SKILL_META[key]} value={profile.skills?.[key] ?? 30} compact />)}
          </div>
          <div className="data-box">
            <h3><Shield size={17} /> Your data stays local</h3>
            <p>PawnPath stores everything in this browser’s <code>localStorage</code>. There are no accounts, no tracking and no network calls at runtime. Clearing browser data or switching devices will lose progress unless you export a backup first.</p>
          </div>
        </Card>
      </div>

      <Card className="badges-card">
        <div className="card-head-row">
          <div>
            <span className="eyebrow">Achievements</span>
            <h2>{earned} of {badges.length} badges earned</h2>
          </div>
          <Award size={22} className="muted-icon" />
        </div>
        <div className="badge-grid">
          {badges.map((b) => (
            <div key={b.id} className={`badge-item ${b.earned ? 'earned' : 'locked'}`}>
              <div className="badge-icon">{b.earned ? b.icon : '🔒'}</div>
              <div><strong>{b.label}</strong><span>{b.description}</span></div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="data-card">
        <div className="card-head-row">
          <div>
            <span className="eyebrow">Backup &amp; reset</span>
            <h2>Manage your training data</h2>
          </div>
          <Activity size={20} className="muted-icon" />
        </div>
        <div className="data-actions">
          <Button variant="secondary" icon={Download} onClick={handleExport}>Export backup</Button>
          <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImportFile} style={{ display: 'none' }} />
          <Button variant="danger" icon={RotateCcw} onClick={handleReset}>Reset all progress</Button>
        </div>
        {dataMsg && <div className={`data-msg ${dataMsg.type}`}>{dataMsg.text}</div>}
        <div className="data-footer">
          <p><strong>Backup tip:</strong> export a JSON backup every week or before clearing browser data. Importing a backup replaces the current plan with the backup’s plan.</p>
          <Button variant="ghost" onClick={() => go('roadmap')} icon={Trophy}>Open the roadmap</Button>
        </div>
      </Card>
    </div>
  )
}

function dailyGoalText(minutes) {
  const m = Number(minutes) || 30
  if (m <= 15) return '35 XP'
  if (m <= 30) return '60 XP'
  if (m <= 45) return '85 XP'
  return '110 XP'
}
