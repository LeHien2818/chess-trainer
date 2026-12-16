import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clamp, dateKey, daysBetween, todayKey } from './format'

export const STORAGE_KEY = 'pawnpath_trainer_v1'

export const SKILL_KEYS = ['openings', 'tactics', 'calculation', 'endgame', 'middlegame', 'blunder']

export const SKILL_META = {
  openings: { label: 'Openings', short: 'Openings', color: '#5ee6a8', blurb: 'Knowing your repertoire lines and the plans behind them.' },
  tactics: { label: 'Tactics', short: 'Tactics', color: '#f6c453', blurb: 'Spotting forks, pins, mates and tactical motifs quickly.' },
  calculation: { label: 'Calculation', short: 'Calculation', color: '#60a5fa', blurb: 'Looking ahead accurately and checking the opponent’s best replies.' },
  endgame: { label: 'Endgame', short: 'Endgame', color: '#c084fc', blurb: 'Converting basic mates, pawn endings and technical positions.' },
  middlegame: { label: 'Middlegame', short: 'Middlegame', color: '#fb7185', blurb: 'Plans, pawn structures, weak squares and piece activity.' },
  blunder: { label: 'Blunder check', short: 'Blunder check', color: '#f97316', blurb: 'Stopping loose pieces, back-rank mates and one-move disasters.' },
}

export function dailyGoalXp(minutes) {
  const m = Number(minutes) || 30
  if (m <= 15) return 35
  if (m <= 30) return 60
  if (m <= 45) return 85
  return 110
}

export function dailyTargets(minutes) {
  const m = Number(minutes) || 30
  if (m <= 15) return { opening: 1, puzzles: 3, lessons: 1, endgame: 0, xp: 35 }
  if (m <= 30) return { opening: 1, puzzles: 5, lessons: 1, endgame: 1, xp: 60 }
  if (m <= 45) return { opening: 1, puzzles: 8, lessons: 1, endgame: 1, xp: 85 }
  return { opening: 1, puzzles: 10, lessons: 2, endgame: 2, xp: 110 }
}

const BASE_SKILLS = { openings: 30, tactics: 30, calculation: 30, endgame: 30, middlegame: 30, blunder: 30 }

function defaultState() {
  return {
    version: 1,
    profile: {
      name: 'Player', selfRating: 600, targetRating: 1600, dailyMinutes: 30, onboarded: false,
      createdAt: Date.now(), trainingRating: 600, xp: 0, diagnosticDone: false, diagnosticScore: null,
      skills: { ...BASE_SKILLS },
    },
    streak: { current: 0, longest: 0, lastGoalDate: null },
    daily: { date: todayKey(), xp: 0, openingDrills: 0, puzzles: 0, lessons: 0, endgameDrills: 0, goalMet: false },
    openings: {},
    tactics: {
      rating: 600, solved: 0, attempts: 0, failed: 0, hintSolved: 0, streak: 0, bestStreak: 0,
      themeStats: {}, history: [], recentIds: [],
    },
    endgames: {},
    lessons: {},
    activity: [],
  }
}

function hydrate(raw) {
  const base = defaultState()
  if (!raw || typeof raw !== 'object') return rollDaily(base)
  const s = {
    ...base,
    ...raw,
    profile: { ...base.profile, ...(raw.profile || {}), skills: { ...BASE_SKILLS, ...(raw.profile?.skills || {}) } },
    streak: { ...base.streak, ...(raw.streak || {}) },
    daily: { ...base.daily, ...(raw.daily || {}) },
    tactics: { ...base.tactics, ...(raw.tactics || {}), themeStats: { ...(raw.tactics?.themeStats || {}) } },
    openings: raw.openings || {},
    endgames: raw.endgames || {},
    lessons: raw.lessons || {},
    activity: Array.isArray(raw.activity) ? raw.activity : [],
  }
  return rollDaily(s)
}

export function rollDaily(state) {
  const today = todayKey()
  let next = state
  if (!next.daily || next.daily.date !== today) {
    next = {
      ...next,
      daily: { date: today, xp: 0, openingDrills: 0, puzzles: 0, lessons: 0, endgameDrills: 0, goalMet: false },
    }
  }
  if (next.streak?.lastGoalDate && daysBetween(next.streak.lastGoalDate, today) > 1 && (next.streak.current || 0) > 0) {
    next = { ...next, streak: { ...next.streak, current: 0 } }
  }
  return next
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return hydrate(JSON.parse(raw))
  } catch {
    return defaultState()
  }
}

function bumpSkill(draft, key, amount) {
  if (!key || !draft.profile.skills[key] && draft.profile.skills[key] !== 0) return
  draft.profile.skills[key] = clamp(Math.round(draft.profile.skills[key] + amount), 0, 100)
}

function adjustTraining(draft, delta) {
  draft.profile.trainingRating = clamp(Math.round((draft.profile.trainingRating || draft.profile.selfRating || 600) + delta), 400, 2400)
}

function addXp(draft, amount) {
  if (!amount) return
  draft.profile.xp = (draft.profile.xp || 0) + amount
  draft.daily.xp = (draft.daily.xp || 0) + amount
  const goal = dailyGoalXp(draft.profile.dailyMinutes)
  if (draft.daily.xp >= goal && !draft.daily.goalMet) {
    draft.daily.goalMet = true
    const today = todayKey()
    if (draft.streak.lastGoalDate !== today) {
      const diff = draft.streak.lastGoalDate ? daysBetween(draft.streak.lastGoalDate, today) : null
      draft.streak.current = diff === 1 ? (draft.streak.current || 0) + 1 : 1
      draft.streak.longest = Math.max(draft.streak.longest || 0, draft.streak.current)
      draft.streak.lastGoalDate = today
    }
  }
}

function pushActivity(draft, type, title, detail, xp = 0) {
  draft.activity = draft.activity || []
  draft.activity.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type, title, detail, xp, ts: Date.now(), date: dateKey(Date.now()),
  })
  if (draft.activity.length > 40) draft.activity = draft.activity.slice(0, 40)
}

function skillResultToValue(correct, total) {
  if (!total) return 30
  return clamp(28 + Math.round((correct / total) * 16), 0, 100)
}

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const [state, setState] = useState(loadState)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
  }, [state])

  // Keep daily counters fresh if the app stays open across midnight.
  useEffect(() => {
    const timer = setInterval(() => setState((prev) => rollDaily(prev)), 60000)
    return () => clearInterval(timer)
  }, [])

  const mutate = useCallback((fn) => {
    setState((prev) => {
      const rolled = rollDaily(prev)
      const draft = structuredClone(rolled)
      fn(draft)
      return rollDaily(draft)
    })
  }, [])

  const completeOnboarding = useCallback((payload) => {
    mutate((d) => {
      const self = clamp(Number(payload.selfRating) || 600, 300, 2400)
      d.profile.name = (payload.name || '').trim() || 'Player'
      d.profile.selfRating = self
      d.profile.dailyMinutes = Number(payload.dailyMinutes) || 30
      d.profile.targetRating = 1600
      d.profile.onboarded = true
      const diag = payload.diagnostic
      if (diag) {
        const placement = clamp(self + Math.round(((diag.correct / Math.max(1, diag.total)) - 0.4) * 100), 400, 2200)
        const skills = {}
        for (const key of SKILL_KEYS) {
          const r = diag.skillResults[key] || { correct: 0, total: 0 }
          skills[key] = skillResultToValue(r.correct, r.total)
        }
        d.profile.skills = skills
        d.profile.trainingRating = placement
        d.profile.diagnosticDone = true
        d.profile.diagnosticScore = `${diag.correct}/${diag.total}`
        const tr = diag.skillResults.tactics || { correct: 0, total: 0 }
        const ratio = tr.total ? tr.correct / tr.total : 0.5
        d.tactics.rating = clamp(placement + Math.round((ratio - 0.5) * 120), 400, 1600)
        pushActivity(d, 'onboarding', 'Training plan created', `Diagnostic ${diag.correct}/${diag.total}; starting training estimate ${placement}`, 0)
      } else {
        d.profile.trainingRating = self
        d.profile.diagnosticDone = false
        d.profile.diagnosticScore = null
        d.profile.skills = { ...BASE_SKILLS }
        d.tactics.rating = self
        pushActivity(d, 'onboarding', 'Training plan created', `Starting from ${self}; taking the diagnostic later will fine-tune your plan`, 0)
      }
    })
  }, [mutate])

  const applyDiagnostic = useCallback((diag) => {
    mutate((d) => {
      const self = d.profile.selfRating || 600
      const placement = clamp(self + Math.round(((diag.correct / Math.max(1, diag.total)) - 0.4) * 100), 400, 2200)
      const skills = {}
      for (const key of SKILL_KEYS) {
        const r = diag.skillResults[key] || { correct: 0, total: 0 }
        skills[key] = skillResultToValue(r.correct, r.total)
      }
      d.profile.skills = skills
      d.profile.trainingRating = placement
      d.profile.diagnosticDone = true
      d.profile.diagnosticScore = `${diag.correct}/${diag.total}`
      const tr = diag.skillResults.tactics || { correct: 0, total: 0 }
      const ratio = tr.total ? tr.correct / tr.total : 0.5
      d.tactics.rating = clamp(placement + Math.round((ratio - 0.5) * 120), 400, 1600)
      pushActivity(d, 'onboarding', 'Diagnostic retaken', `Score ${diag.correct}/${diag.total}; new training estimate ${placement}`, 0)
    })
  }, [mutate])

  const updateProfile = useCallback((patch) => {
    mutate((d) => {
      if (patch.name !== undefined) d.profile.name = patch.name || 'Player'
      if (patch.dailyMinutes !== undefined) d.profile.dailyMinutes = Number(patch.dailyMinutes) || 30
      if (patch.selfRating !== undefined) d.profile.selfRating = clamp(Number(patch.selfRating) || 600, 300, 2400)
    })
  }, [mutate])

  const recordOpeningDrill = useCallback(({ courseId, lineId, title, courseName, perfect, hintsUsed = 0, mistakes = 0, xp }) => {
    mutate((d) => {
      const course = (d.openings[courseId] ||= {})
      const old = course[lineId] || { attempts: 0, perfectRuns: 0, box: 0, mastery: 0, lastSeen: null, dueAt: null, lastResult: null }
      const quality = perfect ? 1 : mistakes === 0 ? 0.65 : 0.35
      let box = old.box || 0
      if (perfect) box = Math.min(5, box + 1)
      else if (mistakes > 0) box = Math.max(0, box - 1)
      const mastery = clamp(Math.round(old.mastery + quality * (100 - old.mastery) * 0.42 + 5), 0, 100)
      const intervals = [1, 2, 4, 7, 14, 30]
      const dueAt = Date.now() + intervals[box] * 86400000
      course[lineId] = {
        attempts: old.attempts + 1,
        perfectRuns: old.perfectRuns + (perfect ? 1 : 0),
        box, mastery, lastSeen: Date.now(), dueAt,
        lastResult: perfect ? 'perfect' : mistakes > 0 ? 'needs-review' : 'with-hints',
        hintsUsed: (old.hintsUsed || 0) + hintsUsed,
        mistakes: (old.mistakes || 0) + mistakes,
      }
      d.daily.openingDrills = (d.daily.openingDrills || 0) + 1
      bumpSkill(d, 'openings', perfect ? 2.4 : 1.2)
      if (perfect && mistakes === 0) bumpSkill(d, 'blunder', 0.6)
      const gained = xp ?? (perfect ? 15 : 10)
      addXp(d, gained)
      if (perfect) adjustTraining(d, 1)
      pushActivity(d, 'opening', title, `${courseName} · ${perfect ? 'Perfect drill' : mistakes > 0 ? 'Completed with mistakes' : 'Completed with hints'} · ${old.mastery}% → ${mastery}% mastery`, gained)
    })
  }, [mutate])

  const recordPuzzle = useCallback(({ puzzle, outcome, usedHint }) => {
    mutate((d) => {
      const t = d.tactics
      const oldRating = t.rating || 600
      const expected = 1 / (1 + 10 ** ((puzzle.rating - oldRating) / 400))
      const score = outcome === 'solved' ? (usedHint ? 0.65 : 1) : 0
      const K = 28
      const newRating = clamp(Math.round(oldRating + K * (score - expected)), 400, 2300)
      t.rating = newRating
      t.attempts = (t.attempts || 0) + 1
      if (outcome === 'solved') {
        t.solved = (t.solved || 0) + 1
        t.streak = (t.streak || 0) + 1
        t.bestStreak = Math.max(t.bestStreak || 0, t.streak)
        if (usedHint) t.hintSolved = (t.hintSolved || 0) + 1
      } else {
        t.failed = (t.failed || 0) + 1
        t.streak = 0
      }
      for (const tag of puzzle.filterTags || ['Tactics']) {
        const s = (t.themeStats[tag] ||= { attempts: 0, solved: 0 })
        s.attempts += 1
        if (outcome === 'solved') s.solved += 1
      }
      t.history = [{ id: `${Date.now()}-${puzzle.id}`, puzzleId: puzzle.id, rating: puzzle.rating, primaryTheme: puzzle.primaryTheme, title: puzzle.title, result: outcome === 'solved' ? (usedHint ? 'hint' : 'solved') : 'failed', ratingDelta: newRating - oldRating, ts: Date.now() }, ...(t.history || [])].slice(0, 200)
      t.recentIds = [...new Set([puzzle.id, ...(t.recentIds || [])])].slice(0, 60)
      d.daily.puzzles = (d.daily.puzzles || 0) + 1
      bumpSkill(d, 'tactics', outcome === 'solved' ? (usedHint ? 1.2 : 2.4) : 0.7)
      if (outcome === 'solved' && !usedHint) bumpSkill(d, 'calculation', 1.3)
      if (outcome === 'solved' && (puzzle.filterTags || []).includes('Endgame')) bumpSkill(d, 'endgame', 1.0)
      const gained = outcome === 'failed' ? 2 : usedHint ? 7 : 12
      addXp(d, gained)
      if (outcome === 'solved') adjustTraining(d, Math.round((score - expected) * 9))
      pushActivity(d, 'tactics', `${puzzle.title} · puzzle ${puzzle.rating}`, outcome === 'solved' ? (usedHint ? 'Solved with a hint' : 'Solved') : 'Not solved — review the solution', gained)
    })
  }, [mutate])

  const recordEndgame = useCallback(({ drillId, drillTitle, success, moves, xp }) => {
    mutate((d) => {
      const old = d.endgames[drillId] || { attempts: 0, completions: 0, bestMoves: null, lastPlayed: null }
      d.endgames[drillId] = {
        attempts: old.attempts + 1,
        completions: old.completions + (success ? 1 : 0),
        bestMoves: success ? (old.bestMoves ? Math.min(old.bestMoves, moves) : moves) : old.bestMoves,
        lastPlayed: Date.now(),
      }
      if (success) d.daily.endgameDrills = (d.daily.endgameDrills || 0) + 1
      bumpSkill(d, 'endgame', success ? 4 : 1.2)
      const gained = xp ?? (success ? 15 : 3)
      addXp(d, gained)
      if (success) adjustTraining(d, old.completions === 0 ? 2 : 1)
      const fullMoves = Math.max(1, Math.ceil(moves / 2))
      pushActivity(d, 'endgame', drillTitle, success ? `Checkmate / promotion achieved in ${fullMoves} move${fullMoves === 1 ? '' : 's'}` : 'Attempt ended in a draw or stalemate — try again', gained)
    })
  }, [mutate])

  const recordLesson = useCallback(({ lessonId, lessonTitle, correct, total, skills = [] }) => {
    mutate((d) => {
      const old = d.lessons[lessonId] || { attempts: 0, completed: false, bestCorrect: 0, total: 0, lastAttempt: null }
      d.lessons[lessonId] = {
        attempts: old.attempts + 1, completed: true, bestCorrect: Math.max(old.bestCorrect || 0, correct), total,
        lastAttempt: Date.now(),
      }
      d.daily.lessons = (d.daily.lessons || 0) + 1
      const ratio = total ? correct / total : 0
      for (const key of skills) bumpSkill(d, key, 2 + ratio * 4)
      if (ratio >= 0.67) bumpSkill(d, 'blunder', 0.8)
      const gained = 8 + correct * 3
      addXp(d, gained)
      adjustTraining(d, Math.round((ratio - 0.5) * 6))
      pushActivity(d, 'lesson', lessonTitle, `Lesson complete · quiz ${correct}/${total}`, gained)
    })
  }, [mutate])

  const resetProgress = useCallback(() => {
    const fresh = defaultState()
    setState(fresh)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)) } catch { /* ignore */ }
  }, [])

  const exportData = useCallback(() => JSON.stringify(state, null, 2), [state])

  const importData = useCallback((jsonText) => {
    try {
      const parsed = JSON.parse(jsonText)
      if (!parsed || typeof parsed !== 'object' || !parsed.profile) return { ok: false, error: 'That file does not look like a PawnPath backup.' }
      setState(hydrate(parsed))
      return { ok: true }
    } catch {
      return { ok: false, error: 'Could not read that JSON file.' }
    }
  }, [])

  const value = useMemo(() => ({
    state, completeOnboarding, applyDiagnostic, updateProfile, recordOpeningDrill, recordPuzzle, recordEndgame,
    recordLesson, resetProgress, exportData, importData,
  }), [state, completeOnboarding, applyDiagnostic, updateProfile, recordOpeningDrill, recordPuzzle, recordEndgame, recordLesson, resetProgress, exportData, importData])

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider')
  return ctx
}
