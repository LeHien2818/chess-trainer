export function dueLabel(rec) {
  if (!rec) return { label: 'New', tone: 'default' }
  const now = Date.now()
  if (rec.lastResult === 'needs-review') return { label: 'Needs review', tone: 'warn' }
  if (rec.dueAt && rec.dueAt <= now) return { label: 'Due now', tone: 'gold' }
  if ((rec.mastery || 0) >= 80) return { label: 'Mastered', tone: 'good' }
  if (rec.lastResult === 'with-hints') return { label: 'Practising', tone: 'blue' }
  const days = rec.dueAt ? Math.max(1, Math.ceil((rec.dueAt - now) / 86400000)) : 0
  return { label: days ? `Review in ${days}d` : 'Scheduled', tone: 'default' }
}

export function pillToneForResult(result) {
  if (result === 'solved') return 'good'
  if (result === 'hint') return 'gold'
  if (result === 'failed') return 'bad'
  return 'default'
}

export function puzzleResultLabel(result, usedHint) {
  if (result === 'failed') return 'Not solved'
  return usedHint ? 'Solved with a hint' : 'Solved'
}

export function truncate(text, max = 130) {
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

export function initials(name) {
  const parts = String(name || 'Player').trim().split(/\s+/)
  return (parts[0]?.[0] || 'P').toUpperCase() + (parts[1]?.[0]?.toUpperCase() || '')
}
