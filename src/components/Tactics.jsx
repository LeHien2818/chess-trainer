import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, BarChart3, Check, CheckCircle2, ChevronRight, Clock, Eye, Flame, Lightbulb,
  Play, RotateCcw, Sparkles, Target, TrendingUp, Trophy, X, Zap,
} from 'lucide-react'
import tacticsData from '../data/tactics.json'
import { useProgress } from '../lib/store'
import { pickPuzzle } from '../lib/coach'
import { applyUci, positionInfo, tryMove } from '../lib/chessUtils'
import { pillToneForResult } from '../lib/uiHelpers'
import { formatDate } from '../lib/format'
import Board from './Board'
import { Button, Card, Pill, ProgressBar, StatTile } from './UI'

const PUZZLES = tacticsData.puzzles
const FILTER_THEMES = tacticsData.filterThemes
const SIZE_OPTIONS = [3, 5, 10]

function buildSession(state, filterTag, size) {
  const list = []
  const exclude = []
  for (let i = 0; i < size; i += 1) {
    const p = pickPuzzle(PUZZLES, state, { filterTag, excludeIds: exclude, sessionIndex: i, stretch: 18 })
    if (!p) break
    list.push(p)
    exclude.push(p.id)
  }
  return list
}

export default function Tactics({ route }) {
  const { state } = useProgress()
  const [session, setSession] = useState(null)
  const [filterTag, setFilterTag] = useState('All')
  const [size, setSize] = useState(5)
  const lastNonce = useRef(null)

  const startWorkout = (tag = filterTag, count = size) => {
    const puzzles = buildSession(state, tag, count)
    setSession({ puzzles, filterTag: tag, size: count, key: `${Date.now()}`, startRating: Math.round(state.tactics.rating || 600) })
  }

  useEffect(() => {
    const p = route.params || {}
    if (!p.nonce || p.nonce === lastNonce.current) return
    lastNonce.current = p.nonce
    const tag = p.filterTag || 'All'
    const count = Number(p.size) || 5
    setFilterTag(tag)
    setSize(count)
    const puzzles = buildSession(state, tag, count)
    setSession({ puzzles, filterTag: tag, size: count, key: `${Date.now()}`, startRating: Math.round(state.tactics.rating || 600) })
  }, [route.params?.nonce])

  // Clicking the sidebar “Tactics Lab” while in a workout returns to the hub.
  useEffect(() => {
    if (!route.params?.nonce) setSession(null)
  }, [route])

  if (session) {
    return (
      <TacticsSession
        key={session.key}
        session={session}
        state={state}
        onExit={() => setSession(null)}
        onNewWorkout={() => startWorkout(session.filterTag, session.size)}
      />
    )
  }
  return <TacticsHub state={state} filterTag={filterTag} setFilterTag={setFilterTag} size={size} setSize={setSize} onStart={startWorkout} />
}

function TacticsHub({ state, filterTag, setFilterTag, size, setSize, onStart }) {
  const t = state.tactics
  const accuracy = t.attempts ? Math.round(((t.solved || 0) / t.attempts) * 100) : 0
  const themeRows = FILTER_THEMES.map((tag) => {
    const s = t.themeStats?.[tag] || { attempts: 0, solved: 0 }
    return { tag, attempts: s.attempts, solved: s.solved, accuracy: s.attempts ? Math.round((s.solved / s.attempts) * 100) : null }
  })
  const weakest = [...themeRows].filter((r) => r.attempts >= 2).sort((a, b) => (a.accuracy - b.accuracy) || (b.attempts - a.attempts))[0]
  const history = (t.history || []).slice(0, 8)
  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Tactics lab · adaptive puzzle training</span>
          <h1>See the tactic. <em>Find the forcing move.</em></h1>
          <p className="lead">Puzzles are picked around your current tactics training rating and the themes you have struggled with. Before you move, check <strong>checks, captures and threats</strong> — and after every puzzle, read the solution line and the key idea.</p>
        </div>
      </div>

      <div className="stat-grid four">
        <StatTile icon={<Target size={20} />} label="Tactics rating" value={Math.round(t.rating || 600)} hint={`started around ${state.profile.selfRating || 600}`} color="#f6c453" />
        <StatTile icon={<CheckCircle2 size={20} />} label="Puzzles solved" value={t.solved || 0} hint={`${t.attempts || 0} attempts · ${accuracy}% accuracy`} color="#5ee6a8" />
        <StatTile icon={<Flame size={20} />} label="Current streak" value={t.streak || 0} hint={`best run: ${t.bestStreak || 0} in a row`} color="#fb7185" />
        <StatTile icon={<Zap size={20} />} label="With a hint" value={t.hintSolved || 0} hint={`${t.failed || 0} not solved yet`} color="#60a5fa" />
      </div>

      <div className="tactics-top-grid">
        <Card className="workout-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Build a workout</span>
              <h2>Adaptive puzzle session</h2>
            </div>
            <div className="workout-icon"><Target size={22} /></div>
          </div>
          <p className="muted">The trainer chooses a mix near your rating (slightly stretching on later puzzles), skipping recent puzzles and favouring themes you have found harder.</p>
          <div className="field-block">
            <span className="field-label">Theme filter</span>
            <div className="chip-wrap">
              {['All', ...FILTER_THEMES].map((tag) => (
                <button key={tag} className={`chip ${filterTag === tag ? 'active' : ''}`} onClick={() => setFilterTag(tag)}>{tag}</button>
              ))}
            </div>
          </div>
          <div className="field-block">
            <span className="field-label">Session length</span>
            <div className="segmented">
              {SIZE_OPTIONS.map((n) => (
                <button key={n} className={size === n ? 'active' : ''} onClick={() => setSize(n)}>{n} puzzles</button>
              ))}
            </div>
          </div>
          <div className="workout-explainer">
            <Sparkles size={17} />
            <p>{filterTag === 'All'
              ? 'A mixed set across all tactical themes — the best default for daily improvement.'
              : `Only puzzles tagged “${filterTag}”. Great for fixing a specific weakness; answer accuracy for this theme appears on the right.`}</p>
          </div>
          <Button size="lg" icon={Play} onClick={() => onStart(filterTag, size)}>Start {size}-puzzle workout</Button>
        </Card>

        <Card className="theme-perf-card">
          <div className="card-head-row">
            <div>
              <span className="eyebrow">Performance by theme</span>
              <h2>Where points are leaking</h2>
            </div>
            <BarChart3 size={20} className="muted-icon" />
          </div>
          {weakest && (
            <div className="weak-theme-callout">
              <span className="weak-theme-icon">🎯</span>
              <div><strong>Focus suggestion: {weakest.tag}</strong><p>{weakest.accuracy}% accuracy across {weakest.attempts} attempts. Try a themed workout, then review each wrong answer’s motif.</p></div>
            </div>
          )}
          <div className="theme-perf-list">
            {themeRows.map((row) => (
              <div key={row.tag} className="theme-perf-row">
                <div className="theme-perf-top"><span>{row.tag}</span><strong>{row.attempts ? `${row.accuracy}%` : '—'}<small>{row.attempts ? ` · ${row.solved}/${row.attempts}` : ''}</small></strong></div>
                <ProgressBar value={row.accuracy || 0} height={6} color={row.accuracy !== null && row.accuracy < 50 ? 'var(--danger)' : row.accuracy !== null && row.accuracy < 70 ? 'var(--gold)' : 'var(--accent)'} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="history-card">
        <div className="card-head-row">
          <div>
            <span className="eyebrow">Recent puzzles</span>
            <h2>Your last attempts</h2>
          </div>
          <Pill tone="default">{(t.attempts || 0)} lifetime attempts</Pill>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">♟️</div>
            <h3>No puzzles yet</h3>
            <p>Start with a 5-puzzle adaptive workout. At 600, the fastest gain comes from mates in 1–2, forks and simply noticing loose pieces.</p>
            <Button onClick={() => onStart('All', 5)} icon={Play}>Start my first workout</Button>
          </div>
        ) : (
          <div className="history-list">
            {history.map((h) => (
              <div key={h.id} className="history-row">
                <div className="history-main">
                  <strong>{h.title}</strong>
                  <span>Puzzle {h.rating} · {h.primaryTheme}{h.ratingDelta != null ? ` · rating ${h.ratingDelta >= 0 ? '+' : ''}${h.ratingDelta}` : ''}</span>
                </div>
                <div className="history-side">
                  <Pill tone={pillToneForResult(h.result)}>{h.result === 'solved' ? 'Solved' : h.result === 'hint' ? 'Solved with hint' : 'Not solved'}</Pill>
                  <span className="history-date">{formatDate(h.ts)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

// ===========================================================================
// Session wrapper
// ===========================================================================
function TacticsSession({ session, state, onExit, onNewWorkout }) {
  const { recordPuzzle } = useProgress()
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState([])
  const [roundDone, setRoundDone] = useState(false)
  const resultsRef = useRef([])
  const puzzles = session.puzzles

  const handleResolved = (outcome) => {
    if (resultsRef.current[index]) return
    const puzzle = puzzles[index]
    resultsRef.current[index] = { outcome, usedHint: outcome.usedHint, puzzle }
    setResults([...resultsRef.current].filter(Boolean))
    recordPuzzle({ puzzle, outcome: outcome.outcome, usedHint: outcome.usedHint })
  }

  const handleNext = () => {
    if (index + 1 < puzzles.length) setIndex(index + 1)
    else setRoundDone(true)
  }

  if (!puzzles.length) {
    return (
      <div className="page fade-in">
        <Card className="empty-state"><h2>No puzzles found</h2><p>Try another theme filter.</p><Button onClick={onExit}>Back to tactics</Button></Card>
      </div>
    )
  }

  if (roundDone) {
    const solved = results.filter((r) => r.outcome === 'solved').length
    const hints = results.filter((r) => r.outcome === 'solved' && r.usedHint).length
    const ratingNow = Math.round(state.tactics.rating || 600)
    const delta = ratingNow - session.startRating
    return (
      <div className="page fade-in">
        <div className="session-top">
          <button className="text-back" onClick={onExit}><ArrowLeft size={16} /> Back to tactics lab</button>
          <div className="session-crumbs"><span>Tactics workout</span><ChevronRight size={14} /><span>{session.filterTag === 'All' ? 'All themes' : session.filterTag}</span></div>
          <div />
        </div>
        <Card className="summary-card">
          <div className="summary-burst">{solved === puzzles.length ? '🏆' : solved >= Math.ceil(puzzles.length / 2) ? '🎯' : '📈'}</div>
          <span className="eyebrow">Workout complete</span>
          <h1>{solved} of {puzzles.length} solved</h1>
          <p className="lead small">Every puzzle you reviewed — solved or not — adds a pattern to your tactical library. The next workout adapts to this result.</p>
          <div className="summary-stats">
            <div><strong>{solved}</strong><span>Solved</span></div>
            <div><strong>{hints}</strong><span>With a hint</span></div>
            <div><strong>{delta >= 0 ? '+' : ''}{delta}</strong><span>Training rating</span></div>
            <div><strong>{ratingNow}</strong><span>New tactics rating</span></div>
          </div>
          <div className="summary-list">
            {puzzles.map((p, i) => {
              const r = results.find((x) => x?.puzzle.id === p.id) || results[i]
              return (
                <div key={p.id} className="summary-row">
                  <span className={`summary-mark ${r?.outcome === 'solved' ? 'good' : 'bad'}`}>{r?.outcome === 'solved' ? <Check size={15} /> : <X size={15} />}</span>
                  <div className="summary-row-main"><strong>{p.title}</strong><span>Puzzle {p.rating} · {p.primaryTheme}</span></div>
                  <Pill tone={r?.outcome === 'solved' ? (r.usedHint ? 'gold' : 'good') : 'bad'}>{r?.outcome === 'solved' ? (r.usedHint ? 'Solved with hint' : 'Solved') : 'Not solved'}</Pill>
                </div>
              )
            })}
          </div>
          <div className="summary-actions">
            <Button size="lg" icon={Play} onClick={onNewWorkout}>New adaptive workout</Button>
            <Button variant="secondary" onClick={onExit} icon={ArrowLeft}>Back to tactics lab</Button>
          </div>
        </Card>
      </div>
    )
  }

  const puzzle = puzzles[index]
  return (
    <TacticsRunner
      key={`${session.key}-${index}-${puzzle.id}`}
      puzzle={puzzle}
      index={index}
      total={puzzles.length}
      filterTag={session.filterTag}
      onResolved={handleResolved}
      onNext={handleNext}
      onExit={onExit}
    />
  )
}

// ===========================================================================
// One puzzle runner
// ===========================================================================
function TacticsRunner({ puzzle, index, total, filterTag, onResolved, onNext, onExit }) {
  const [fen, setFen] = useState(puzzle.fenStart)
  const [step, setStep] = useState(0) // solution plies applied
  const [status, setStatus] = useState('solving') // solving | solved | failed
  const [hintLevel, setHintLevel] = useState(0)
  const [usedHint, setUsedHint] = useState(false)
  const [wrongTries, setWrongTries] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [lastMove, setLastMove] = useState(null)
  const resolvedRef = useRef(false)
  const solution = puzzle.solutionUci
  const n = solution.length
  const userTurn = status === 'solving' && step % 2 === 0
  const info = positionInfo(fen)

  // Auto-play opponent replies.
  useEffect(() => {
    if (status !== 'solving') return undefined
    if (step >= n) return undefined
    if (step % 2 === 0) return undefined // solver's turn
    const timer = setTimeout(() => {
      const res = applyUci(fen, solution[step])
      if (res.ok) {
        setFen(res.fen)
        setLastMove({ from: solution[step].slice(0, 2), to: solution[step].slice(2, 4) })
        setStep((s) => (s === step ? s + 1 : s))
        setHintLevel(0)
        setFeedback(null)
      } else {
        // Should never happen: puzzle data validated at build time.
        setStep((s) => s + 1)
      }
    }, 700)
    return () => clearTimeout(timer)
  }, [step, status, n, solution])

  function resolveSolved(hinted) {
    if (resolvedRef.current) return
    resolvedRef.current = true
    setStatus('solved')
    onResolved({ outcome: 'solved', usedHint: hinted })
  }

  function handleMove(from, to, promotion) {
    if (!userTurn || resolvedRef.current) return
    const userUci = `${from}${to}${promotion || ''}`
    const expected = solution[step]
    if (userUci === expected) {
      const res = applyUci(fen, expected)
      if (!res.ok) return
      const nextStep = step + 1
      setFen(res.fen)
      setLastMove({ from: from, to: to })
      setStep(nextStep)
      setHintLevel(0)
      setFeedback(null)
      if (nextStep >= n) resolveSolved(usedHint)
    } else {
      const legal = tryMove(fen, from, to, promotion || 'q')
      setWrongTries((w) => w + 1)
      setFeedback({
        type: 'wrong',
        text: legal.ok
          ? `${legal.san} is legal, but not the best move here. ${wrongTries >= 1 ? 'Use the Hint button if you are stuck — look for a check, capture or threat.' : 'Ask: what forcing move does the position allow?'}`
          : 'That move is not legal. Try again.',
      })
    }
  }

  function handleShowSolution() {
    if (status !== 'solving' || resolvedRef.current) return
    resolvedRef.current = true
    setUsedHint(true)
    setStatus('failed')
    setFeedback(null)
    onResolved({ outcome: 'failed', usedHint: true })
  }

  const hintFrom = userTurn && hintLevel >= 1 ? solution[step].slice(0, 2) : null
  const hintTo = userTurn && hintLevel >= 2 ? solution[step].slice(2, 4) : null
  const finalResult = status === 'solved' ? 'solved' : status === 'failed' ? 'failed' : null
  const solverLabel = puzzle.solverColor === 'white' ? 'White' : 'Black'
  const boardStatus = status === 'solved' ? 'Solved!' : status === 'failed' ? 'Solution revealed' : step % 2 === 1 ? 'Opponent is replying…' : 'Your move — find the best move'

  return (
    <div className="page session-page fade-in">
      <div className="session-top">
        <button className="text-back" onClick={onExit}><ArrowLeft size={16} /> Exit workout</button>
        <div className="session-crumbs">
          <span>Tactics workout</span><ChevronRight size={14} /><span>{filterTag === 'All' ? 'All themes' : filterTag}</span><ChevronRight size={14} /><span>Puzzle {index + 1} of {total}</span>
        </div>
        <div className="session-step-dots">
          {Array.from({ length: total }).map((_, i) => <span key={i} className={`dot ${i === index ? 'current' : i < index ? 'done' : ''}`} />)}
        </div>
      </div>

      <div className="session-grid">
        <div className="session-board-col">
          <div className="board-card">
            <div className="board-card-head">
              <div>
                <span className="mini-label">{solverLabel} to move · puzzle {puzzle.rating}</span>
                <h2>{puzzle.title}</h2>
              </div>
              <div className={`turn-chip ${userTurn ? 'your-turn' : ''} ${finalResult ? 'done' : ''}`}>
                {userTurn && <span className="turn-dot" />}
                {boardStatus}
              </div>
            </div>
            <Board
              fen={fen}
              orientation={puzzle.solverColor}
              interactive={userTurn}
              onMove={handleMove}
              lastMove={lastMove}
              hintFrom={hintFrom}
              hintTo={hintTo}
            />
            <div className="board-foot">
              <span>Tap a piece, then its destination. The solution starts after the opponent’s last move below.</span>
              <span className="ply-count">User moves {puzzle.playerMoves}</span>
            </div>
          </div>
          <Card className="idea-card">
            <div className="idea-head"><Lightbulb size={18} /><span>Opponent’s last move</span></div>
            <p><strong>{puzzle.setupSan}</strong> — the opponent just played this. It created the tactical chance. {puzzle.solverColor === 'white' ? 'White' : 'Black'} to move and find the best continuation. Themes: {(puzzle.themes || []).join(', ')}.</p>
          </Card>
        </div>

        <div className="session-panel-col">
          {status === 'solving' && (
            <Card className="coach-panel">
              <div className="coach-panel-head">
                <div>
                  <span className="eyebrow">Live coaching</span>
                  <h3>{userTurn ? 'Find the forcing move' : 'Watch the opponent’s reply'}</h3>
                </div>
                <Pill tone="default">Puzzle {puzzle.rating}</Pill>
              </div>
              {feedback?.type === 'wrong' && (
                <div className="feedback-box wrong" role="alert">
                  <div className="feedback-icon"><X size={18} /></div>
                  <div><strong>Not the best move.</strong><p>{feedback.text}</p></div>
                </div>
              )}
              {userTurn && hintLevel === 0 && feedback?.type !== 'wrong' && (
                <div className="your-task">
                  <div className="your-task-icon">?</div>
                  <div>
                    <strong>Your turn — find the best move for {solverLabel}.</strong>
                    <p>Look for checks, captures and threats first. What is the opponent’s king or loose piece vulnerable to? You can ask for a hint if you are stuck.</p>
                  </div>
                </div>
              )}
              {userTurn && hintLevel >= 1 && (
                <div className="feedback-box hint">
                  <div className="feedback-icon"><Lightbulb size={18} /></div>
                  <div>
                    <strong>Hint — {puzzle.primaryTheme}</strong>
                    <p>{puzzle.hint}</p>
                    {hintLevel >= 2 && <p className="hint-extra">Look at the highlighted piece on <strong>{solution[step].slice(0, 2)}</strong> and the highlighted destination square.</p>}
                  </div>
                </div>
              )}
              {userTurn && (
                <div className="hint-area">
                  {hintLevel === 0 && (
                    <Button variant="secondary" icon={Lightbulb} onClick={() => { setHintLevel(1); setUsedHint(true); setFeedback(null) }}>Hint</Button>
                  )}
                  {hintLevel === 1 && (
                    <Button variant="gold" icon={Eye} onClick={() => { setHintLevel(2); setUsedHint(true); setFeedback(null) }}>Show the piece &amp; square</Button>
                  )}
                  {hintLevel >= 1 && (
                    <Button variant="ghost" size="sm" onClick={handleShowSolution}>Show solution</Button>
                  )}
                  {hintLevel === 0 && (
                    <Button variant="ghost" size="sm" onClick={handleShowSolution}>I’m stuck — show solution</Button>
                  )}
                  {hintLevel > 0 && <span className="hint-note">Using hints reduces the rating gain for this puzzle but you still earn XP.</span>}
                </div>
              )}
              {!userTurn && (
                <div className="move-explain intro">
                  <div className="move-explain-head"><span className="move-badge">Opponent’s reply</span><Pill tone="info">forced line</Pill></div>
                  <p>The opponent played their best defence. Watch the move on the board, then find your next forcing move.</p>
                </div>
              )}
              <div className="session-progress">
                <div className="session-progress-head"><span>Puzzle progress</span><strong>Move {Math.floor(step / 2) + 1} of {puzzle.playerMoves}</strong></div>
                <ProgressBar value={step} max={n} color="var(--gold)" height={6} />
                <div className="mistake-note">{wrongTries > 0 ? `Wrong tries: ${wrongTries}` : 'Take your time — accuracy builds pattern memory faster than guessing.'}</div>
              </div>
              {userTurn && (
                <div className="theme-pills">
                  {(puzzle.themes || []).slice(0, 4).map((th) => <Pill key={th} tone="default">{th}</Pill>)}
                </div>
              )}
            </Card>
          )}

          {finalResult && (
            <Card className={`puzzle-result-card ${finalResult}`}>
              <div className="result-banner">
                <span className="result-burst">{finalResult === 'solved' ? (usedHint ? '🎯' : '🏆') : '📖'}</span>
                <div>
                  <span className="eyebrow">{finalResult === 'solved' ? (usedHint ? 'Solved with a hint' : 'Solved!') : 'Solution revealed'}</span>
                  <h2>{finalResult === 'solved' ? `Well done — ${puzzle.title}` : 'Study the idea and try the next one'}</h2>
                </div>
              </div>
              <div className="explain-block">
                <h3>Why this works</h3>
                <p>{puzzle.explanation}</p>
              </div>
              <div className="solution-line-box">
                <span className="mini-label">Main line ({(puzzle.solverColor === 'white' ? 'White' : 'Black')} to move)</span>
                <strong>{puzzle.solutionLine}</strong>
              </div>
              {puzzle.secondaryHint && (
                <div className="explain-block subtle">
                  <h3>Also notice</h3>
                  <p>{puzzle.secondaryHint}</p>
                </div>
              )}
              <div className="theme-pills">
                {(puzzle.themes || []).map((th) => <Pill key={th} tone="info">{th}</Pill>)}
              </div>
              <div className="result-actions">
                <Button size="lg" iconRight={ArrowRight} onClick={onNext}>{index + 1 < total ? 'Next puzzle' : 'See workout summary'}</Button>
                <Button variant="secondary" onClick={onExit} icon={ArrowLeft}>Exit workout</Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
