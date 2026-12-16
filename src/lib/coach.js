import { ENDGAME_DRILLS } from './endgameDrills'
import { dailyTargets, SKILL_KEYS, SKILL_META } from './store'
import { clamp } from './format'

const DAY = 86400000

export function courseStats(course, state) {
  const recs = state.openings?.[course.meta.id] || {}
  const now = Date.now()
  let attempted = 0, mastered = 0, sumMastery = 0, due = 0, perfectRuns = 0, attempts = 0
  let weakLine = null, weakScore = Infinity
  for (const line of course.lines) {
    const r = recs[line.id]
    const mastery = r?.mastery || 0
    sumMastery += mastery
    if (r) {
      attempted += 1
      attempts += r.attempts || 0
      perfectRuns += r.perfectRuns || 0
      if (mastery >= 80) mastered += 1
      if (r.dueAt && r.dueAt <= now) due += 1
    }
    const score = (r ? 0 : 30) + (100 - mastery) + (r?.lastResult === 'needs-review' ? 20 : 0)
    if (score < weakScore) { weakScore = score; weakLine = line }
  }
  const total = course.lines.length || 1
  return {
    course, lines: course.lines.length, attempted, mastered, due, perfectRuns, attempts,
    avgMastery: Math.round(sumMastery / total),
    weakLine, totalUserMoves: course.lines.reduce((s, l) => s + l.userMoves, 0),
  }
}

export function pickSmartLine(course, state) {
  const recs = state.openings?.[course.meta.id] || {}
  const now = Date.now()
  let best = course.lines[0], bestScore = -Infinity
  for (const line of course.lines) {
    const r = recs[line.id]
    const mastery = r?.mastery || 0
    const due = r?.dueAt && r.dueAt <= now
    const justSeen = r?.lastSeen && now - r.lastSeen < 10 * 60000
    let score = (100 - mastery) * 0.85
    if (due) score += 60
    if (!r) score += 22
    if (r?.lastResult === 'needs-review') score += 16
    if (r?.lastResult === 'with-hints') score += 6
    if (justSeen) score -= 55
    score += Math.random() * 9
    if (score > bestScore) { bestScore = score; best = line }
  }
  return best
}

export function openingTotals(state, courses) {
  const stats = courses.map((c) => courseStats(c, state))
  const lines = stats.reduce((s, x) => s + x.lines, 0)
  const mastered = stats.reduce((s, x) => s + x.mastered, 0)
  const attempts = stats.reduce((s, x) => s + x.attempts, 0)
  const avgMastery = lines ? Math.round(stats.reduce((s, x) => s + x.avgMastery * x.lines, 0) / lines) : 0
  const attempted = stats.reduce((s, x) => s + x.attempted, 0)
  return { stats, lines, mastered, attempts, avgMastery, attempted }
}

export function weakestSkill(state) {
  const skills = state.profile.skills || {}
  let weak = SKILL_KEYS[0]
  for (const key of SKILL_KEYS) {
    if ((skills[key] ?? 0) < (skills[weak] ?? 0)) weak = key
  }
  return weak
}

export function weakestCourse(state, courses) {
  const stats = courses.map((c) => courseStats(c, state))
  stats.sort((a, b) => a.avgMastery - b.avgMastery || a.attempts - b.attempts)
  return stats[0]
}

export function nextLesson(lessons, state) {
  const un = lessons.filter((l) => !state.lessons?.[l.id]?.completed)
  if (un.length) {
    const weak = weakestSkill(state)
    return un.find((l) => (l.skills || []).includes(weak)) || un[0]
  }
  let best = lessons[0], worst = 2
  for (const l of lessons) {
    const r = state.lessons?.[l.id]
    const ratio = r && r.total ? r.bestCorrect / r.total : 0
    if (ratio < worst) { worst = ratio; best = l }
  }
  return best
}

export function pickEndgameDrill(state, drills = ENDGAME_DRILLS) {
  const sorted = [...drills].sort((a, b) => {
    const ra = state.endgames?.[a.id] || { completions: 0, attempts: 0 }
    const rb = state.endgames?.[b.id] || { completions: 0, attempts: 0 }
    return (ra.completions - rb.completions) || (ra.attempts - rb.attempts)
  })
  return sorted[0]
}

export function buildDailyPlan(state, courses, lessons) {
  const targets = dailyTargets(state.profile.dailyMinutes)
  const daily = state.daily || {}
  const tasks = []
  const weakCourse = weakestCourse(state, courses)
  const nextLine = pickSmartLine(weakCourse.course, state)
  tasks.push({
    id: 'opening', type: 'opening', label: 'Opening drill', icon: 'BookOpen',
    current: daily.openingDrills || 0, target: targets.opening, done: (daily.openingDrills || 0) >= targets.opening,
    minutes: 4, detail: `${weakCourse.course.meta.name} · ${nextLine.title}`,
    cta: 'Start drill',
  })
  tasks.push({
    id: 'puzzles', type: 'puzzles', label: 'Tactics puzzles', icon: 'Target',
    current: daily.puzzles || 0, target: targets.puzzles, done: (daily.puzzles || 0) >= targets.puzzles,
    minutes: Math.max(3, Math.round(targets.puzzles * 1.1)), detail: `Adaptive set around your tactics rating ${Math.round(state.tactics.rating || 600)}`,
    cta: 'Start tactics',
  })
  tasks.push({
    id: 'lessons', type: 'lessons', label: 'Micro-lesson', icon: 'GraduationCap',
    current: daily.lessons || 0, target: targets.lessons, done: (daily.lessons || 0) >= targets.lessons,
    minutes: 6, detail: nextLesson(lessons, state)?.title || 'Review a lesson',
    cta: 'Open lesson',
  })
  if (targets.endgame > 0) {
    const drill = pickEndgameDrill(state)
    tasks.push({
      id: 'endgame', type: 'endgame', label: 'Endgame lab', icon: 'Crown',
      current: daily.endgameDrills || 0, target: targets.endgame, done: (daily.endgameDrills || 0) >= targets.endgame,
      minutes: 4, detail: drill.title, cta: 'Start drill',
    })
  }
  const doneCount = tasks.filter((t) => t.done).length
  return { tasks, targets, doneCount, total: tasks.length, goalXp: targets.xp }
}

export function pickPuzzle(puzzles, state, { filterTag = 'All', excludeIds = [], sessionIndex = 0, stretch = 18 } = {}) {
  if (!puzzles.length) return null
  const exclude = new Set(excludeIds)
  const recent = new Set(state.tactics?.recentIds || [])
  const solvedBefore = new Set((state.tactics?.history || []).filter((h) => h.result !== 'failed').map((h) => h.puzzleId))
  const historyCount = {}
  for (const h of state.tactics?.history || []) historyCount[h.puzzleId] = (historyCount[h.puzzleId] || 0) + 1
  const userRating = state.tactics?.rating || 600
  const target = userRating + stretch + sessionIndex * 12
  let pool = filterTag && filterTag !== 'All' ? puzzles.filter((p) => (p.filterTags || []).includes(filterTag)) : puzzles
  if (pool.length < 4) pool = puzzles
  let available = pool.filter((p) => !exclude.has(p.id))
  if (!available.length) available = puzzles.filter((p) => !exclude.has(p.id))
  if (!available.length) available = pool
  let best = available[0], bestScore = -Infinity
  for (const p of available) {
    let score = -Math.abs(p.rating - target) * 0.085
    if (exclude.has(p.id)) score -= 1000
    if (recent.has(p.id)) score -= 5.5
    if (solvedBefore.has(p.id)) score -= 6
    score -= Math.min(4, historyCount[p.id] || 0) * 1.5
    if (p.rating < userRating - 260) score -= 2.5
    if (p.rating > userRating + 320) score -= 2.5
    if ((p.popularity || 0) >= 90) score += 0.5
    if ((p.nbPlays || 0) >= 1000) score += 0.4
    // Slight boost for themes the player has struggled with recently.
    const stats = filterTag && filterTag !== 'All' ? state.tactics?.themeStats?.[filterTag] : null
    if (stats && stats.attempts >= 3 && stats.solved / stats.attempts < 0.55) score += 1.2
    score += Math.random() * 2.4
    if (score > bestScore) { bestScore = score; best = p }
  }
  return best
}

export function computeMetrics(state, courses, lessons) {
  const ot = openingTotals(state, courses)
  const t = state.tactics || {}
  const lessonsCompleted = lessons.filter((l) => state.lessons?.[l.id]?.completed).length
  const endgames = Object.values(state.endgames || {})
  const endgameCompletions = endgames.reduce((s, e) => s + (e.completions || 0), 0)
  const endgameAttempts = endgames.reduce((s, e) => s + (e.attempts || 0), 0)
  return {
    openingDrills: ot.attempts,
    openingMastered: ot.mastered,
    openingAttempted: ot.attempted,
    openingAvgMastery: ot.avgMastery,
    openingLines: ot.lines,
    openingStats: ot.stats,
    puzzlesSolved: t.solved || 0,
    puzzlesAttempted: t.attempts || 0,
    puzzleAccuracy: t.attempts ? Math.round(((t.solved || 0) / t.attempts) * 100) : 0,
    lessonsCompleted,
    lessonsTotal: lessons.length,
    endgameCompletions,
    endgameAttempts,
    longestStreak: state.streak?.longest || 0,
    currentStreak: state.streak?.current || 0,
    tacticsRating: Math.round(t.rating || 600),
    trainingRating: Math.round(state.profile.trainingRating || state.profile.selfRating || 600),
    bestPuzzleStreak: t.bestStreak || 0,
    xp: state.profile.xp || 0,
  }
}

export function computeBadges(state, courses, lessons) {
  const m = computeMetrics(state, courses, lessons)
  const lessonDone = (id) => Boolean(state.lessons?.[id]?.completed)
  const endgameDone = (id) => (state.endgames?.[id]?.completions || 0) > 0
  const allCourses = m.openingStats || []
  return [
    { id: 'first-steps', label: 'First steps', description: 'Complete your first training activity', icon: '🌱', earned: (state.activity || []).length > 0 },
    { id: 'opening-rookie', label: 'Repertoire rookie', description: 'Complete 5 opening drills', icon: '📖', earned: m.openingDrills >= 5 },
    { id: 'repertoire-builder', label: 'Repertoire builder', description: 'Master 10 opening lines (80%+ mastery)', icon: '♟️', earned: m.openingMastered >= 10 },
    { id: 'course-champion', label: 'Course champion', description: 'Reach 80% average mastery in one course', icon: '🏆', earned: allCourses.some((c) => c.avgMastery >= 80) },
    { id: 'tactics-starter', label: 'Tactics starter', description: 'Solve 10 puzzles', icon: '🎯', earned: m.puzzlesSolved >= 10 },
    { id: 'combo-hunter', label: 'Combo hunter', description: 'Get 5 correct puzzles in a row', icon: '🔥', earned: m.bestPuzzleStreak >= 5 },
    { id: 'tactics-machine', label: 'Tactics machine', description: 'Solve 50 puzzles', icon: '⚡', earned: m.puzzlesSolved >= 50 },
    { id: 'scholar', label: 'Growing scholar', description: 'Finish 5 lessons', icon: '🎓', earned: m.lessonsCompleted >= 5 },
    { id: 'student', label: 'Student of the game', description: 'Finish all 16 lessons', icon: '📚', earned: m.lessonsCompleted >= lessons.length },
    { id: 'mate-master', label: 'Mate master', description: 'Complete the queen-mate and rook-mate drills', icon: '👑', earned: endgameDone('queen-mate') && endgameDone('rook-mate') },
    { id: 'pawn-king', label: 'Pawn endgame solver', description: 'Promote the pawn in the king-and-pawn drill', icon: '♙', earned: endgameDone('pawn-promotion') },
    { id: 'endgame-explorer', label: 'Endgame explorer', description: 'Complete 5 endgame drill runs', icon: '♔', earned: m.endgameCompletions >= 5 },
    { id: 'streak-3', label: 'Three in a row', description: 'Hit your daily XP goal 3 days in a row', icon: '📅', earned: m.longestStreak >= 3 },
    { id: 'streak-7', label: 'Week of focus', description: 'Hit your daily XP goal 7 days in a row', icon: '🗓️', earned: m.longestStreak >= 7 },
    { id: 'blunder-proof', label: 'Blunder-proof habit', description: 'Finish the blunder-check and back-rank lessons', icon: '🛡️', earned: lessonDone('habits-blunder-check') && lessonDone('tactics-back-rank') },
  ]
}

export function recommendNext(state, courses, lessons, puzzles) {
  const plan = buildDailyPlan(state, courses, lessons)
  const remaining = plan.tasks.filter((t) => !t.done)
  const nonce = Date.now()
  const makeOpening = (bonus = false) => {
    const ws = weakestCourse(state, courses)
    const line = pickSmartLine(ws.course, state)
    return {
      view: 'openings', params: { courseId: ws.course.meta.id, start: 'smart', nonce },
      eyebrow: bonus ? 'Daily mission complete · Bonus' : 'Today’s mission · Opening',
      title: `${ws.course.meta.name}: ${line.title}`,
      description: line.ideas,
      cta: 'Start opening drill', icon: 'BookOpen', color: ws.course.meta.color,
      reason: `${ws.course.meta.side === 'white' ? 'White' : 'Black'} repertoire · ${ws.lines} lines in course`,
    }
  }
  const makeTactics = (size, bonus = false) => ({
    view: 'tactics', params: { autostart: true, filterTag: 'All', size, nonce },
    eyebrow: bonus ? 'Daily mission complete · Bonus' : 'Today’s mission · Tactics',
    title: `Adaptive tactics workout · ${size} puzzles`,
    description: `Puzzles chosen around your current tactics training rating (${Math.round(state.tactics.rating || 600)}). Look for forcing moves first — checks, captures and threats — and check the opponent’s best reply.`,
    cta: 'Start tactics workout', icon: 'Target', color: '#f6c453',
    reason: `Tactics rating ${Math.round(state.tactics.rating || 600)} · ${state.tactics.attempts ? `${Math.round((state.tactics.solved / state.tactics.attempts) * 100)}% accuracy` : 'new workout'}`,
  })
  const makeLesson = (lesson, bonus = false) => ({
    view: 'lessons', params: { lessonId: lesson.id, nonce },
    eyebrow: bonus ? 'Daily mission complete · Bonus' : 'Today’s mission · Lesson',
    title: lesson.title, description: lesson.summary, cta: 'Open lesson', icon: 'GraduationCap', color: '#c084fc',
    reason: `${lesson.category} · ${lesson.level} · ${lesson.minutes} min`,
  })
  const makeEndgame = (drill, bonus = false) => ({
    view: 'endgame', params: { drillId: drill.id, nonce },
    eyebrow: bonus ? 'Daily mission complete · Bonus' : 'Today’s mission · Endgame',
    title: `Endgame drill: ${drill.title}`, description: drill.intro, cta: 'Start endgame drill', icon: 'Crown', color: drill.accent,
    reason: `${drill.subtitle} · ${drill.level}`,
  })
  const nextTask = remaining[0]
  if (nextTask) {
    if (nextTask.type === 'opening') return makeOpening(false)
    if (nextTask.type === 'puzzles') return makeTactics(nextTask.target, false)
    if (nextTask.type === 'lessons') return makeLesson(nextLesson(lessons, state), false)
    if (nextTask.type === 'endgame') return makeEndgame(pickEndgameDrill(state), false)
  }
  // Daily plan complete: recommend a bonus based on weakest skill.
  const weak = weakestSkill(state)
  if (weak === 'openings') return makeOpening(true)
  if (weak === 'endgame') return makeEndgame(pickEndgameDrill(state), true)
  if (weak === 'middlegame' || weak === 'blunder') return makeLesson(nextLesson(lessons, state), true)
  return makeTactics(5, true)
}

export function averageAccuracy(state) {
  const attempts = state.tactics?.attempts || 0
  return attempts ? Math.round(((state.tactics.solved || 0) / attempts) * 100) : 0
}
