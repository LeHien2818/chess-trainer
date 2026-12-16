import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import {
  ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock, Crown, Eye, Lightbulb, Play, RotateCcw,
  ShieldCheck, Sparkles, Target, Trophy, X, Zap,
} from 'lucide-react'
import { ENDGAME_DRILLS } from '../lib/endgameDrills'
import { useProgress } from '../lib/store'
import { pickEndgameDrill } from '../lib/coach'
import { pickBotMove, pickPawnDefenderMove, positionInfo, tryMove } from '../lib/chessUtils'
import Board from './Board'
import { Button, Card, Pill, ProgressBar, StatTile } from './UI'

const DRILLS = ENDGAME_DRILLS

export default function EndgameLab({ route }) {
  const { state } = useProgress()
  const [active, setActive] = useState(null) // { drill, nonce }
  const lastNonce = useRef(null)

  const startDrill = (drill) => setActive({ drill, nonce: Date.now() })
  const nextRecommended = () => {
    const d = pickEndgameDrill(state, DRILLS)
    const alternative = DRILLS.find((x) => x.id !== active?.drill.id) || DRILLS[0]
    setActive({ drill: d.id === active?.drill.id ? alternative : d, nonce: Date.now() })
  }

  useEffect(() => {
    const p = route.params || {}
    if (!p.nonce || p.nonce === lastNonce.current) return
    lastNonce.current = p.nonce
    const drill = DRILLS.find((d) => d.id === p.drillId) || pickEndgameDrill(state, DRILLS)
    setActive({ drill, nonce: Date.now() })
  }, [route.params?.nonce])

  // Clicking the sidebar “Endgame Dojo” while in a drill returns to the hub.
  useEffect(() => {
    if (!route.params?.nonce) setActive(null)
  }, [route])

  if (active) {
    return (
      <EndgameRunner
        key={`${active.drill.id}-${active.nonce}`}
        drill={active.drill}
        onExit={() => setActive(null)}
        onRestart={() => setActive({ drill: active.drill, nonce: Date.now() })}
        onNext={nextRecommended}
      />
    )
  }
  return <EndgameHub state={state} onStart={startDrill} />
}

function EndgameHub({ state, onStart }) {
  const eg = state.endgames || {}
  const completions = Object.values(eg).reduce((s, e) => s + (e.completions || 0), 0)
  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Endgame dojo · technique on a real board</span>
          <h1>Learn the endings that <em>decide games.</em></h1>
          <p className="lead">Reading about endgames is not enough — you have to move the pieces. Play these drills against the coach’s defender, follow the tip line, and reset whenever you want. The positions come straight from the endgame chapters of your chess knowledge base.</p>
        </div>
        <div className="hub-totals">
          <div><span className="hub-total-num">{completions}</span><span>drill runs completed</span></div>
          <div><span className="hub-total-num">{DRILLS.filter((d) => (eg[d.id]?.completions || 0) > 0).length}<small>/{DRILLS.length}</small></span><span>drill types completed</span></div>
        </div>
      </div>

      <div className="drill-grid">
        {DRILLS.map((drill, idx) => {
          const rec = eg[drill.id] || { attempts: 0, completions: 0, bestMoves: null }
          const completed = rec.completions > 0
          return (
            <Card key={drill.id} className="drill-card" style={{ '--drill-color': drill.accent }}>
              <div className="drill-card-top">
                <div className="course-icon" style={{ background: `color-mix(in srgb, ${drill.accent} 18%, transparent)`, color: drill.accent }}>{drill.icon}</div>
                <div className="course-card-badges">
                  <Pill tone="default">{drill.level}</Pill>
                  <Pill tone={completed ? 'good' : 'default'}>{completed ? 'Completed' : idx === 0 ? 'Start here' : 'Open'}</Pill>
                </div>
              </div>
              <h2>{drill.title}</h2>
              <p className="course-tagline">{drill.subtitle}</p>
              <p className="course-desc">{drill.intro}</p>
              <div className="drill-meta">
                <span><Clock size={14} /> about {drill.minutes} min</span>
                <span><Target size={14} /> {drill.objective}</span>
              </div>
              <div className="drill-progress">
                <div><span>Completed</span><strong>{rec.completions} run{rec.completions === 1 ? '' : 's'}</strong></div>
                <div><span>Best</span><strong>{rec.bestMoves ? `${Math.ceil(rec.bestMoves / 2)} moves` : '—'}</strong></div>
                <div><span>Attempts</span><strong>{rec.attempts}</strong></div>
              </div>
              <Button onClick={() => onStart(drill)} icon={Play} size="lg">{completed ? 'Practise again' : 'Start drill'}</Button>
            </Card>
          )
        })}
      </div>

      <div className="how-grid">
        <Card className="how-card">
          <div className="how-icon"><ShieldCheck size={20} /></div>
          <h3>No engine required</h3>
          <p>The defender plays legal, sensible moves: it tries to stay away from the edge and avoid immediate mate, and in the pawn drill it tries to stop or capture your pawn. That is enough to practise the technique with your own eyes.</p>
        </Card>
        <Card className="how-card">
          <div className="how-icon"><Lightbulb size={20} /></div>
          <h3>Tips that teach the method</h3>
          <p>Each drill has a tip line that walks through the winning method — boxing the king, bringing your king up, avoiding stalemate, taking the key squares. Cycle through the tips while you play.</p>
        </Card>
        <Card className="how-card">
          <div className="how-icon"><Crown size={20} /></div>
          <h3>Linked to your lessons</h3>
          <p>The Endgame lessons explain the ideas behind these drills and the famous Lucena and Philidor positions. Finish a lesson, then come here and make the technique automatic.</p>
        </Card>
      </div>
    </div>
  )
}

function EndgameRunner({ drill, onExit, onRestart, onNext }) {
  const { state, recordEndgame } = useProgress()
  const [fen, setFen] = useState(drill.fen)
  const [status, setStatus] = useState('playing') // playing | won | lost
  const [result, setResult] = useState(null)
  const [moves, setMoves] = useState(0)
  const [lastMove, setLastMove] = useState(null)
  const [tipIndex, setTipIndex] = useState(0)
  const [showTips, setShowTips] = useState(true)
  const resolvedRef = useRef(false)
  const info = positionInfo(fen)
  const playerTurn = status === 'playing' && info.turn === drill.playerColor
  const rec = state.endgames?.[drill.id] || { attempts: 0, completions: 0, bestMoves: null }

  function finishRun(success, finalMoves, reason) {
    if (resolvedRef.current) return
    resolvedRef.current = true
    setStatus(success ? 'won' : 'lost')
    setResult({ success, reason })
    recordEndgame({ drillId: drill.id, drillTitle: drill.title, success, moves: finalMoves, xp: success ? 15 : 3 })
  }

  function checkEnd(nextFen, promoted) {
    if (drill.winOnPromotion && promoted) return { win: true, reason: 'Pawn promoted! You used the key squares and opposition to create a new queen.' }
    try {
      const g = new Chess(nextFen)
      const nextTurn = g.turn() === 'w' ? 'white' : 'black'
      if (g.isCheckmate()) {
        if (nextTurn !== drill.playerColor) return { win: true, reason: 'Checkmate delivered! Your king and pieces coordinated perfectly.' }
        return { win: false, reason: 'You were checkmated — reset and try a safer plan.' }
      }
      if (g.isStalemate()) return { win: false, reason: 'Stalemate! The defending king has no legal move and is not in check. Before the final move, always check for stalemate.' }
      if (g.isInsufficientMaterial()) return { win: false, reason: 'Draw — there is not enough material left to force mate. In the pawn drill, keep your pawn protected and your king in front of it.' }
      if (g.isDraw()) return { win: false, reason: 'Draw — the game has ended without a winner (repetition or fifty-move rule). Restart and finish more decisively.' }
    } catch { /* ignore */ }
    return null
  }

  function handleMove(from, to, promotion) {
    if (!playerTurn) return
    const res = tryMove(fen, from, to, promotion || 'q')
    if (!res.ok) return
    const finalMoves = moves + 1
    setFen(res.fen)
    setLastMove({ from, to })
    setMoves(finalMoves)
    const end = checkEnd(res.fen, Boolean(promotion))
    if (end) finishRun(end.win, finalMoves, end.reason)
  }

  // Coach/defender replies automatically.
  useEffect(() => {
    if (status !== 'playing') return undefined
    let turn
    try { turn = new Chess(fen).turn() === 'w' ? 'white' : 'black' } catch { return undefined }
    if (turn === drill.playerColor) return undefined
    // If the game is already over at the start of the defender's turn, settle it.
    const preEnd = checkEnd(fen, false)
    if (preEnd) {
      const wins = preEnd.win
      const timer = setTimeout(() => finishRun(wins, moves, preEnd.reason), 350)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => {
      const mv = drill.bot === 'pawn' ? pickPawnDefenderMove(fen) : pickBotMove(fen)
      if (!mv) {
        const end = checkEnd(fen, false)
        if (end) finishRun(end.win, moves, end.reason)
        return
      }
      try {
        const g = new Chess(fen)
        const made = g.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' })
        const nextFen = g.fen()
        const finalMoves = moves + 1
        setFen(nextFen)
        setLastMove({ from: mv.from, to: mv.to })
        setMoves(finalMoves)
        const end = checkEnd(nextFen, false)
        if (end) finishRun(end.win, finalMoves, end.reason)
        if (drill.bot === 'pawn' && !end && made) {
          // If the defender captured the pawn, the game is drawn; checkEnd catches insufficient material next.
        }
      } catch { /* ignore */ }
    }, 650)
    return () => clearTimeout(timer)
  }, [fen, status])

  function resetDrill() {
    resolvedRef.current = false
    setFen(drill.fen)
    setStatus('playing')
    setResult(null)
    setMoves(0)
    setLastMove(null)
    setTipIndex(0)
  }

  const boardStatus = status === 'won' ? 'Drill complete' : status === 'lost' ? 'Draw — try again' : playerTurn ? 'Your move' : 'Coach is defending…'
  return (
    <div className="page session-page fade-in">
      <div className="session-top">
        <button className="text-back" onClick={onExit}><ArrowLeft size={16} /> Exit endgame lab</button>
        <div className="session-crumbs"><span>Endgame lab</span><ChevronRight size={14} /><span>{drill.subtitle}</span></div>
        <div className="session-modes"><span className="pill pill-default">{drill.level}</span></div>
      </div>

      <div className="session-grid">
        <div className="session-board-col">
          <div className="board-card">
            <div className="board-card-head">
              <div>
                <span className="mini-label">You are {drill.playerColor === 'white' ? 'White' : 'Black'} · {drill.subtitle}</span>
                <h2>{drill.title}</h2>
              </div>
              <div className={`turn-chip ${playerTurn ? 'your-turn' : ''} ${status !== 'playing' ? 'done' : ''}`}>
                {playerTurn && <span className="turn-dot" />}
                {boardStatus}
              </div>
            </div>
            <Board
              fen={fen}
              orientation={drill.playerColor}
              interactive={playerTurn}
              onMove={handleMove}
              lastMove={lastMove}
            />
            <div className="board-foot">
              <span>Tap a piece, then its destination square. Plies played: {moves}.</span>
              <span className="ply-count">{info.inCheck && status === 'playing' ? 'Check!' : 'Practice mode'}</span>
            </div>
          </div>
          <Card className="idea-card">
            <div className="idea-head"><Target size={18} /><span>Your objective</span></div>
            <p><strong>{drill.objective}</strong> {drill.intro}</p>
          </Card>
        </div>

        <div className="session-panel-col">
          <Card className="coach-panel">
            <div className="coach-panel-head">
              <div>
                <span className="eyebrow">Coach corner</span>
                <h3>{status === 'playing' ? (playerTurn ? 'Your turn — apply the method' : 'The defender is moving…') : 'Drill review'}</h3>
              </div>
              <Pill tone="default">Ply {moves}</Pill>
            </div>

            {status === 'playing' && (
              <>
                <div className="tips-box">
                  <div className="tips-head">
                    <span><Lightbulb size={16} /> Coach tips</span>
                    <button className="link-btn" onClick={() => setShowTips((s) => !s)}>{showTips ? 'Hide' : 'Show'}</button>
                  </div>
                  {showTips && (
                    <>
                      <div className="tip-line"><span className="tip-num">{tipIndex + 1}</span><p>{drill.tips[tipIndex]}</p></div>
                      <div className="tips-actions">
                        <Button variant="secondary" size="sm" icon={Lightbulb} onClick={() => setTipIndex((i) => Math.min(drill.tips.length - 1, i + 1))} disabled={tipIndex >= drill.tips.length - 1}>Next tip</Button>
                        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setTipIndex((i) => Math.max(0, i - 1))} disabled={tipIndex === 0}>Previous</Button>
                        <span className="tip-count">{tipIndex + 1} / {drill.tips.length}</span>
                      </div>
                    </>
                  )}
                </div>
                <div className="move-explain intro">
                  <div className="move-explain-head"><span className="move-badge">How it works</span><Pill tone="info">{drill.goal === 'promotion' ? 'Promote = win' : 'Checkmate = win'}</Pill></div>
                  <p>{drill.goal === 'promotion'
                    ? 'White wins as soon as the pawn promotes. If Black captures the pawn or the position becomes a draw, the attempt ends — reset and use the tip line.'
                    : 'Deliver checkmate to complete the drill. A stalemate or draw ends the attempt, so always check the defending king’s legal moves before closing the net.'}</p>
                </div>
                <div className="session-progress">
                  <div className="session-progress-head"><span>Your record on this drill</span><strong>{rec.completions} completed · {rec.attempts} attempts</strong></div>
                  <ProgressBar value={tipIndex + 1} max={drill.tips.length} color={drill.accent} height={6} />
                  <div className="mistake-note">{rec.bestMoves ? `Personal best: ${Math.ceil(rec.bestMoves / 2)} moves.` : 'No completed run yet — take your time and follow the method.'}</div>
                </div>
                <div className="hint-area">
                  <Button variant="secondary" icon={RotateCcw} onClick={resetDrill}>Reset position</Button>
                  <Button variant="ghost" onClick={onExit} icon={ArrowLeft}>Back to endgame lab</Button>
                </div>
              </>
            )}

            {status !== 'playing' && result && (
              <div className={`complete-inline ${result.success ? 'win' : 'loss'}`}>
                <div className="complete-burst">{result.success ? '🏆' : '📖'}</div>
                <h2>{result.success ? (drill.winOnPromotion ? 'Pawn promoted — well done!' : 'Checkmate delivered!') : 'Not quite — reset and try again.'}</h2>
                <p className="lead small">{result.reason}</p>
                <div className="complete-stats">
                  <div><strong>{Math.ceil(moves / 2)}</strong><span>Moves played</span></div>
                  <div><strong>{rec.completions}</strong><span>Completed runs</span></div>
                  <div><strong>{rec.bestMoves ? `${Math.ceil(rec.bestMoves / 2)}` : '—'}</strong><span>Best moves</span></div>
                </div>
                <div className="complete-ideas"><strong>Remember the method</strong><p>{drill.tips.join(' ')}</p></div>
                <div className="complete-actions">
                  <Button icon={RotateCcw} onClick={resetDrill}>Try again</Button>
                  <Button variant="secondary" iconRight={ArrowRight} onClick={onNext}>Next drill</Button>
                  <Button variant="ghost" onClick={onExit} icon={ArrowLeft}>Endgame lab</Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
