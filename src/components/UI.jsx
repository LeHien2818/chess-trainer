import React from 'react'

export function Card({ className = '', children, ...props }) {
  return <div className={`card ${className}`} {...props}>{children}</div>
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, children, className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} btn-${size} ${className}`} {...props}>
      {Icon && <Icon size={size === 'sm' ? 15 : 17} strokeWidth={2.2} aria-hidden="true" />}
      {children != null && <span>{children}</span>}
      {IconRight && <IconRight size={size === 'sm' ? 15 : 17} strokeWidth={2.2} aria-hidden="true" />}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return (
    <button className={`icon-btn ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={18} strokeWidth={2.1} aria-hidden="true" />
    </button>
  )
}

export function ProgressBar({ value = 0, max = 100, color = 'var(--accent)', height = 8, className = '', label }) {
  const p = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={`progress ${className}`} style={{ height }} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={max}>
      <div className="progress-fill" style={{ width: `${p}%`, background: color }} />
    </div>
  )
}

export function Pill({ children, tone = 'default', className = '', style }) {
  return <span className={`pill pill-${tone} ${className}`} style={style}>{children}</span>
}

export function StatTile({ icon, label, value, hint, color = 'var(--accent)' }) {
  return (
    <div className="stat-tile">
      <div className="stat-icon" style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}>{icon}</div>
      <div className="stat-tile-body">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  )
}

export function Modal({ open, onClose, children, size = 'md', labelledBy }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose() }}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {onClose && (
          <button className="modal-close" onClick={onClose} aria-label="Close dialog">×</button>
        )}
        {children}
      </div>
    </div>
  )
}

export function SkillBar({ skillKey, value, meta, compact = false, isWeak = false }) {
  return (
    <div className={`skill-row ${compact ? 'compact' : ''}`}>
      <div className="skill-top">
        <span className="skill-name">
          <span className="skill-dot" style={{ background: meta.color }} />
          {meta.label}
          {isWeak && <span className="skill-focus">Focus</span>}
        </span>
        <span className="skill-value">{Math.round(value)}</span>
      </div>
      <ProgressBar value={value} color={meta.color} height={compact ? 6 : 8} label={`${meta.label} skill`} />
      {!compact && <div className="skill-blurb">{meta.blurb}</div>}
    </div>
  )
}
