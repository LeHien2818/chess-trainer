export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function pct(value, total) {
  if (!total) return 0
  return Math.round((value / total) * 100)
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function dateKey(ts) {
  return todayKey(new Date(ts))
}

export function daysBetween(a, b) {
  if (!a || !b) return Infinity
  const da = new Date(`${a}T00:00:00`)
  const db = new Date(`${b}T00:00:00`)
  return Math.round((db - da) / 86400000)
}

export function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000 && d.getDate() === now.getDate()) {
    return `${Math.floor(diff / 3600000)}h ago`
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function pluralize(n, word, plural = `${word}s`) {
  return `${n} ${n === 1 ? word : plural}`
}

export function ratingToPhase(rating) {
  if (rating < 900) return 0
  if (rating < 1200) return 1
  return 2
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}
