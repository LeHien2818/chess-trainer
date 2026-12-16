import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Clock, Eye, Lightbulb,
  Play, RotateCcw, Sparkles, Target, Trophy, X, Zap, GraduationCap, ListChecks,
} from 'lucide-react'
import coursesData from '../data/courses.json'
import { useProgress } from '../lib/store'
import { courseStats, pickSmartLine, openingTotals } from '../lib/coach'
import { tryMove, uciToMoveObj } from '../lib/chessUtils'
import { pillToneForResult, dueLabel } from '../lib/uiHelpers'
import Board from './Board'
import { Button, Card, Pill, ProgressBar } from './UI'

const COURSES = coursesData.courses
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

function findCourse(id) {
  return COURSES.find((c) => c.meta.id === id) || null
}

export default function OpeningLab({ route, go }) {
  const { state } = useProgress()
  const [selectedCourseId, setSelectedCourseId] = useState(route.params?.courseId || null)
  const [session, setSession] = useState(null)
  const lastNonce = useRef(null)

  useEffect(() => {
    const p = route.params || {}
    if (!p.nonce || p.nonce === lastNonce.current) return
    lastNonce.current = p.nonce
    const course = findCourse(p.courseId) || (selectedCourseId ? findCourse(selectedCourseId) : null)
    if (!course) return
    setSelectedCourseId(course.meta.id)
    if (p.start === 'smart') {
      const line = pickSmartLine(course, state)
      setSession({ course, line, mode: 'drill', key: `smart-${Date.now()}` })
    } else if (p.start === 'line' && p.lineId) {
      const line = course.lines.find((l) => l.id === p.lineId)
      if (line) setSession({ course, line, mode: p.mode === 'learn' ? 'learn' : 'drill', key: `line-${Date.now()}` })
    }
  }, [route.params?.nonce])

  // Clicking the sidebar “Opening Lab” while inside a course/session returns to the hub.
  useEffect(() => {
    if (!route.params?.courseId && !route.params?.nonce) {
      setSession(null)
      setSelectedCourseId(null)
    }
  }, [route])

  const selectedCourse = selectedCourseId ? findCourse(selectedCourseId) : null

  const startSmart = (course, mode = 'drill') => {
    const line = pickSmartLine(course, state)
    setSession({ course, line, mode, key: `smart-${Date.now()}` })
  }
  const startLine = (course, line, mode = 'drill') => {
    setSession({ course, line, mode, key: `${line.id}-${mode}-${Date.now()}` })
  }
  const exitSession = () => {
    setSession(null)
  }
  const nextSmart = (course) => {
    const line = pickSmartLine(course, state)
    setSession({ course, line, mode: 'drill', key: `smart-${Date.now()}` })
  }

  if (session) {
    return (
      <OpeningSession
        key={session.key}
        course={session.course}
        line={session.line}
        mode={session.mode}
        onChangeLine={(line, nextMode) => startLine(session.course, line, nextMode)}
        onExit={exitSession}
        onNextSmart={() => nextSmart(session.course)}
        onSmartDrill={() => startSmart(session.course, 'drill')}
      />
    )
  }

  if (selectedCourse) {
    return (
      <CourseDetail
        course={selectedCourse}
        state={state}
        onBack={() => setSelectedCourseId(null)}
        onSmart={(mode) => startSmart(selectedCourse, mode)}
        onLine={(line, mode) => startLine(selectedCourse, line, mode)}
      />
    )
  }

  return <OpeningHub state={state} onOpenCourse={(id) => setSelectedCourseId(id)} onSmartDrill={(course) => startSmart(course, 'drill')} />
}

function OpeningHub({ state, onOpenCourse, onSmartDrill }) {
  const totals = openingTotals(state, COURSES)
  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Opening lab · your personal repertoire</span>
          <h1>Four openings. One <em>clear plan.</em></h1>
          <p className="lead">Every line is annotated move by move, with an idea hint before you play and a plain-English explanation after. Drill the weakest or due line each day — the trainer schedules the review for you.</p>
        </div>
        <div className="hub-totals">
          <div><span className="hub-total-num">{totals.mastered}<small>/{totals.lines}</small></span><span>lines mastered</span></div>
          <div><span className="hub-total-num">{totals.attempts}</span><span>opening drills done</span></div>
        </div>
      </div>

      <div className="coach-banner">
        <span className="coach-avatar">♞</span>
        <div>
          <strong>Why this repertoire?</strong>
          <p>As White you get two different kinds of positions: the repeatable London setup and the classical Queen’s Gambit, where you learn real pawn-structure plans. As Black you have a rock-solid Caro-Kann for quiet days and the sharper Classical Sicilian when you want open, tactical play. Together they cover 1.e4 and 1.d4 with ideas you can understand at 600 — and still use at 1600.</p>
        </div>
      </div>

      <div className="course-grid">
        {totals.stats.map((stats) => {
          const course = stats.course
          const nextLine = stats.weakLine || course.lines[0]
          return (
            <Card key={course.meta.id} className="course-card" style={{ '--course-color': course.meta.color }}>
              <div className="course-card-top">
                <div className="course-icon" style={{ background: `color-mix(in srgb, ${course.meta.color} 18%, transparent)`, color: course.meta.color }}>{course.meta.icon}</div>
                <div className="course-card-badges">
                  <Pill tone={course.meta.side === 'white' ? 'light' : 'dark'}>{course.meta.side === 'white' ? 'As White' : 'As Black'}</Pill>
                  <Pill tone="default">{course.meta.level}</Pill>
                </div>
              </div>
              <h2>{course.meta.name}</h2>
              <p className="course-tagline">{course.meta.tagline}</p>
              <p className="course-desc">{course.meta.description}</p>
              <div className="course-progress-head">
                <span>Repertoire mastery</span><strong>{stats.avgMastery}%</strong>
              </div>
              <ProgressBar value={stats.avgMastery} color={course.meta.color} height={9} />
              <div className="course-mini-stats">
                <span><CheckCircle2 size={14} /> {stats.mastered}/{stats.lines} lines mastered</span>
                {stats.due > 0 && <span className="due-text"><Clock size={14} /> {stats.due} due for review</span>}
              </div>
              <div className="course-next">
                <span className="mini-label">Smart next line</span>
                <strong>{nextLine.title}</strong>
                <span>{nextLine.userMoves} moves for you · {nextLine.moves.length} plies total</span>
              </div>
              <div className="course-actions">
                <Button onClick={() => onSmartDrill(course)} icon={Play}>Smart drill</Button>
                <Button variant="secondary" onClick={() => onOpenCourse(course.meta.id)} iconRight={ArrowRight}>Open course</Button>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="how-grid">
        <Card className="how-card">
          <div className="how-icon"><Target size={20} /></div>
          <h3>How a drill works</h3>
          <p>The coach plays the opponent’s moves. On your turn, find the repertoire move on the board. Before you move you can reveal a piece hint and then the idea; after every move — yours or the coach’s — you get a plain-English explanation of why it was played.</p>
        </Card>
        <Card className="how-card">
          <div className="how-icon"><Lightbulb size={20} /></div>
          <h3>Understand, don’t memorise</h3>
          <p>Each line opens with a strategic plan and every move has a comment and a theme (centre, development, king safety, pawn structure…). Use <strong>Study</strong> to step through at your own pace, then <strong>Drill</strong> to test yourself without spoilers.</p>
        </Card>
        <Card className="how-card">
          <div className="how-icon"><RotateCcw size={20} /></div>
          <h3>Spaced review built in</h3>
          <p>A perfect run raises the line’s mastery and schedules it further into the future. Mistakes or hints lower the mastery and bring the line back sooner. <strong>Smart drill</strong> always picks the most useful next line for you.</p>
        </Card>
      </div>
    </div>
  )
}

function CourseDetail({ course, state, onBack, onSmart, onLine }) {
  const stats = courseStats(course, state)
  const recs = state.openings?.[course.meta.id] || {}
  const sections = course.meta.sections
  return (
    <div className="page fade-in">
      <button className="text-back" onClick={onBack}><ArrowLeft size={16} /> All opening courses</button>
      <div className="course-hero" style={{ '--course-color': course.meta.color }}>
        <div className="course-hero-icon" style={{ background: `color-mix(in srgb, ${course.meta.color} 18%, transparent)`, color: course.meta.color }}>{course.meta.icon}</div>
        <div className="course-hero-main">
          <div className="course-card-badges">
            <Pill tone={course.meta.side === 'white' ? 'light' : 'dark'}>{course.meta.side === 'white' ? 'As White' : 'As Black'}</Pill>
            <Pill tone="default">{course.meta.lines ?? course.lines.length} lines</Pill>
            <Pill tone="default">{course.meta.level}</Pill>
          </div>
          <h1>{course.meta.name}</h1>
          <p className="lead">{course.meta.description}</p>
          <div className="coach-note"><strong>Coach’s note:</strong> {course.meta.coachNote}</div>
        </div>
        <div className="course-hero-side">
          <div className="hero-mastery">
            <span>Mastery</span>
            <strong>{stats.avgMastery}%</strong>
            <ProgressBar value={stats.avgMastery} color={course.meta.color} height={9} />
            <small>{stats.mastered} of {stats.lines} lines mastered · {stats.due} due</small>
          </div>
          <Button onClick={() => onSmart('drill')} icon={Play} size="lg">Smart drill</Button>
          <Button variant="secondary" onClick={() => onSmart('learn')} icon={BookOpen}>Study next line</Button>
        </div>
      </div>

      <div className="course-sections">
        {sections.map((section, si) => {
          const lines = course.lines.filter((l) => l.section === section)
          return (
            <section key={section} className="line-section">
              <div className="section-head">
                <span className="section-num">{String(si + 1).padStart(2, '0')}</span>
                <h2>{section}</h2>
                <span className="section-count">{lines.length} line{lines.length === 1 ? '' : 's'}</span>
              </div>
              <div className="line-list">
                {lines.map((line) => {
                  const r = recs[line.id]
                  const mastery = r?.mastery || 0
                  const status = dueLabel(r)
                  return (
                    <Card key={line.id} className="line-card">
                      <div className="line-card-main">
                        <div className="line-title-row">
                          <h3>{line.title}</h3>
                          <Pill tone={status.tone}>{status.label}</Pill>
                          {mastery >= 80 && <Pill tone="good">Mastered</Pill>}
                        </div>
                        <p className="line-ideas">{line.ideas}</p>
                        <div className="line-meta-row">
                          <span><ListChecks size={14} /> {line.userMoves} moves for you</span>
                          <span><Clock size={14} /> {Math.round(line.plies / 2)} full moves</span>
                          {r ? <span><Zap size={14} /> {r.perfectRuns || 0} perfect run{r.perfectRuns === 1 ? '' : 's'}</span> : <span><Sparkles size={14} /> Not tried yet</span>}
                        </div>
                      </div>
                      <div className="line-card-side">
                        <div className="line-mastery">
                          <div><span>Mastery</span><strong>{mastery}%</strong></div>
                          <ProgressBar value={mastery} color={course.meta.color} height={7} />
                        </div>
                        <div className="line-actions">
                          <Button size="sm" variant="secondary" onClick={() => onLine(line, 'learn')} icon={BookOpen}>Study</Button>
                          <Button size="sm" onClick={() => onLine(line, 'drill')} icon={Play}>Drill</Button>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

// ===========================================================================
// Session (drill + study mode)
// ===========================================================================
function pieceHint(piece) {
  if (piece.startsWith('Castle')) return `${piece} to tuck your king away safely.`
  return `Look for a move with your ${piece.toLowerCase()}.`
}

function fensForLine(line) {
  const fens = [START_FEN]
  const game = new Chess()
  for (const mv of line.moves) {
    try {
      game.move(uciToMoveObj(mv.uci))
    } catch { /* leave position as is */ }
    fens.push(game.fen())
  }
  return fens
}

function OpeningSession({ course, line, mode: initialMode, onChangeLine, onExit, onNextSmart, onSmartDrill }) {
  const { state, recordOpeningDrill } = useProgress()
  const [mode, setMode] = useState(initialMode)
  const [fens, setFens] = useState(() => fensForLine(line))
  const [moveIndex, setMoveIndex] = useState(0) // drill: applied moves; learn: moves shown
  const [phase, setPhase] = useState('playing') // drill: playing | complete
  const [ephemeral, setEphemeral] = useState(null) // wrong / correct user feedback
  const [hintLevel, setHintLevel] = useState(0)
  const [usedHint, setUsedHint] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [attemptsThisTurn, setAttemptsThisTurn] = useState(0)
  const [result, setResult] = useState(null)
  const completedRef = useRef(false)
  const userColor = course.meta.side
  const n = line.moves.length

  // Reset when line or mode changes (component is remounted by parent keys for line switches;
  // for switching learn -> drill inside the same line, reset manually).
  useEffect(() => {
    if (mode === 'learn') {
      setPhase('playing')
      setMoveIndex(0)
      setEphemeral(null)
      setHintLevel(0)
      setUsedHint(false)
      setMistakes(0)
      setAttemptsThisTurn(0)
      setResult(null)
      completedRef.current = false
    }
  }, [mode])

  const currentFen = fens[Math.min(moveIndex, n)]
  const expected = phase === 'playing' && moveIndex < n && line.moves[moveIndex].by === 'user' ? line.moves[moveIndex] : null
  const nextMove = moveIndex < n ? line.moves[moveIndex] : null
  const lastApplied = moveIndex > 0 ? line.moves[moveIndex - 1] : null
  const lastAppliedUci = lastApplied?.uci || null
  const lastMove = lastAppliedUci ? { from: lastAppliedUci.slice(0, 2), to: lastAppliedUci.slice(2, 4) } : null

  // Auto-play opponent's scripted moves after a short pause.
  useEffect(() => {
    if (mode !== 'drill' || phase !== 'playing') return undefined
    if (moveIndex >= n) return undefined
    const mv = line.moves[moveIndex]
    if (mv.by !== 'opp') return undefined
    const delay = moveIndex === 0 ? 650 : 850
    const timer = setTimeout(() => {
      setMoveIndex((i) => (i === moveIndex ? i + 1 : i))
      setHintLevel(0)
      setEphemeral(null)
      setAttemptsThisTurn(0)
    }, delay)
    return () => clearTimeout(timer)
  }, [mode, phase, moveIndex, n, line])

  function finishDrill(finalCorrect, opts = {}) {
    if (completedRef.current) return
    completedRef.current = true
    const hintUsed = opts.hintUsed ?? (usedHint || hintLevel > 0)
    const perfect = finalCorrect && mistakes === 0 && !hintUsed
    const finalMistakes = mistakes
    setResult({ perfect, mistakes: finalMistakes, hintUsed })
    setPhase('complete')
    recordOpeningDrill({
      courseId: course.meta.id, lineId: line.id, title: line.title, courseName: course.meta.name,
      perfect, hintsUsed: hintUsed ? 1 : 0, mistakes: finalMistakes, xp: perfect ? 15 : 10,
    })
  }

  function handleBoardMove(from, to, promotion) {
    if (mode !== 'drill' || phase !== 'playing' || !expected) return
    const userUci = `${from}${to}${promotion || ''}`
    if (userUci === expected.uci) {
      const nextIndex = moveIndex + 1
      setMoveIndex(nextIndex)
      setHintLevel(0)
      setAttemptsThisTurn(0)
      setEphemeral({ type: 'correct', san: expected.san, ts: Date.now() })
      if (nextIndex >= n) finishDrill(true)
    } else {
      const legal = tryMove(currentFen, from, to, promotion || 'q')
      setMistakes((m) => m + 1)
      setAttemptsThisTurn((a) => a + 1)
      setEphemeral({
        type: 'wrong',
        san: legal.ok ? legal.san : null,
        ts: Date.now(),
        text: legal.ok
          ? `${legal.san} is a legal move, but it is not the repertoire move in this position. ${attemptsThisTurn >= 1 ? 'Use the Hint button if you are stuck — the idea box above is your guide.' : 'Ask yourself: what is White/Black trying to achieve here?'.replace('White/Black', userColor === 'white' ? 'White' : 'Black')}`
          : 'That move is not legal — try again.',
      })
    }
  }

  function handleShowAnswer() {
    if (!expected) return
    const nextIndex = moveIndex + 1
    setUsedHint(true)
    setHintLevel(2)
    setMoveIndex(nextIndex)
    setEphemeral({ type: 'answer', san: expected.san, ts: Date.now() })
    setAttemptsThisTurn(0)
    if (nextIndex >= n) finishDrill(false, { hintUsed: true })
  }

  // Study mode navigation
  const learnGo = (idx) => {
    setMoveIndex(Math.max(0, Math.min(n, idx)))
    setEphemeral(null)
  }

  const studyNext = () => {
    if (moveIndex < n) { setMoveIndex(moveIndex + 1); setEphemeral(null) }
  }
  const studyPrev = () => { if (moveIndex > 0) { setMoveIndex(moveIndex - 1); setEphemeral(null) } }

  const startDrillFromStudy = () => {
    completedRef.current = false
    setPhase('playing')
    setMode('drill')
    setMoveIndex(0)
    setEphemeral(null)
    setHintLevel(0)
    setUsedHint(false)
    setMistakes(0)
    setAttemptsThisTurn(0)
    setResult(null)
  }

  const hintFrom = mode === 'drill' && hintLevel >= 1 && expected ? expected.uci.slice(0, 2) : null
  const hintTo = mode === 'drill' && hintLevel >= 2 && expected ? expected.uci.slice(2, 4) : null
  const orientation = userColor
  const rec = state.openings?.[course.meta.id]?.[line.id]
  const masteryNow = rec?.mastery || 0
  const turnIsUser = expected != null
  const boardStatus = mode === 'learn'
    ? (moveIndex === 0 ? 'Study mode · starting position' : moveIndex === n ? 'End of line' : `Move ${Math.ceil(moveIndex / 2)} of ${Math.ceil(n / 2)}`)
    : phase === 'complete' ? 'Line complete'
      : moveIndex === 0 && nextMove?.by === 'opp' ? 'Coach is making the first move…'
        : turnIsUser ? 'Your move' : 'Coach is replying…'

  return (
    <div className="page session-page fade-in">
      <div className="session-top">
        <button className="text-back" onClick={onExit}><ArrowLeft size={16} /> Exit {mode === 'drill' ? 'drill' : 'study'}</button>
        <div className="session-crumbs">
          <span>{course.meta.name}</span><ChevronRight size={14} /><span>{line.section}</span>
        </div>
        <div className="session-modes">
          <button className={mode === 'learn' ? 'active' : ''} onClick={() => { if (mode !== 'learn') { setMode('learn'); } }}><BookOpen size={15} /> Study</button>
          <button className={mode === 'drill' ? 'active' : ''} onClick={() => { if (mode !== 'drill') startDrillFromStudy() }}><Play size={15} /> Drill</button>
        </div>
      </div>

      <div className="session-grid">
        <div className="session-board-col">
          <div className="board-card">
            <div className="board-card-head">
              <div>
                <span className="mini-label">{course.meta.side === 'white' ? 'You are White' : 'You are Black'}</span>
                <h2>{line.title}</h2>
              </div>
              <div className={`turn-chip ${turnIsUser && mode === 'drill' ? 'your-turn' : ''} ${phase === 'complete' ? 'done' : ''}`}>
                {mode === 'drill' && turnIsUser && phase === 'playing' && <span className="turn-dot" />}
                {boardStatus}
              </div>
            </div>
            <Board
              fen={currentFen}
              orientation={orientation}
              interactive={mode === 'drill' && phase === 'playing' && turnIsUser}
              onMove={handleBoardMove}
              lastMove={lastMove}
              hintFrom={hintFrom}
              hintTo={hintTo}
            />
            <div className="board-foot">
              <span>{mode === 'drill' ? 'Tap a piece, then tap its destination square.' : 'Use Next move / Previous to step through the line.'}</span>
              <span className="ply-count">Ply {Math.min(moveIndex, n)} / {n}</span>
            </div>
          </div>
          <Card className="idea-card">
            <div className="idea-head"><Lightbulb size={18} /><span>The big idea for this line</span></div>
            <p>{line.ideas}</p>
          </Card>
        </div>

        <div className="session-panel-col">
          {mode === 'learn' && <StudyPanel course={course} line={line} moveIndex={moveIndex} n={n} lastApplied={lastApplied} nextMove={nextMove} onPrev={studyPrev} onNext={studyNext} onJump={(idx) => learnGo(idx + 1)} onStartDrill={startDrillFromStudy} onExit={onExit} />}
          {mode === 'drill' && phase === 'playing' && (
            <Card className="coach-panel">
              <div className="coach-panel-head">
                <div>
                  <span className="eyebrow">Live coaching</span>
                  <h3>{turnIsUser ? 'Find the repertoire move' : 'Coach is replying…'}</h3>
                </div>
                <Pill tone="default">{masteryNow}% mastery</Pill>
              </div>

              {ephemeral?.type === 'wrong' && (
                <div className="feedback-box wrong" role="alert">
                  <div className="feedback-icon"><X size={18} /></div>
                  <div><strong>Not the repertoire move.</strong><p>{ephemeral.text}</p></div>
                </div>
              )}
              {ephemeral?.type === 'correct' && ephemeral.san && (
                <div className="feedback-box correct">
                  <div className="feedback-icon"><Check size={18} /></div>
                  <div><strong>Correct — {ephemeral.san}</strong><p>That is the move. Read why below, then the coach will reply.</p></div>
                </div>
              )}
              {ephemeral?.type === 'answer' && ephemeral.san && (
                <div className="feedback-box answer">
                  <div className="feedback-icon"><Eye size={18} /></div>
                  <div><strong>Answer: {ephemeral.san}</strong><p>This run will count as practice; try to recall the idea next time.</p></div>
                </div>
              )}

              {expected && (
                <div className="your-task">
                  <div className="your-task-icon">?</div>
                  <div>
                    <strong>Your turn — what is the idea?</strong>
                    <p>{hintLevel === 0 ? `Think about the line’s big idea and the theme “${expected.theme}”. Tap a piece and move it when you are ready.` : hintLevel === 1 ? pieceHint(expected.piece) : expected.comment}</p>
                  </div>
                </div>
              )}

              {expected && (
                <div className="hint-area">
                  {hintLevel === 0 && (
                    <Button variant="secondary" icon={Lightbulb} onClick={() => { setHintLevel(1); setUsedHint(true); setEphemeral(null) }}>
                      Hint · which piece?
                    </Button>
                  )}
                  {hintLevel === 1 && (
                    <>
                      <Button variant="gold" icon={Eye} onClick={() => { setHintLevel(2); setUsedHint(true); setEphemeral(null) }}>Show the idea</Button>
                      <Button variant="ghost" size="sm" onClick={handleShowAnswer}>Show answer</Button>
                    </>
                  )}
                  {hintLevel >= 2 && (
                    <Button variant="primary" icon={Play} onClick={handleShowAnswer}>Play the correct move</Button>
                  )}
                  {hintLevel > 0 && <span className="hint-note">Using hints marks this run as practice — the line will return sooner.</span>}
                </div>
              )}

              {lastApplied && (
                <div className={`move-explain ${lastApplied.by === 'user' ? 'user' : 'opp'}`}>
                  <div className="move-explain-head">
                    <span className="move-badge">{lastApplied.by === 'user' ? 'Your move' : 'Coach’s reply'}</span>
                    <strong>{lastApplied.moveNo}{lastApplied.by === 'user' ? '.' : '…'} {lastApplied.san}</strong>
                    <Pill tone="info">{lastApplied.theme}</Pill>
                  </div>
                  <p>{lastApplied.comment}</p>
                </div>
              )}
              {!lastApplied && (
                <div className="move-explain intro">
                  <div className="move-explain-head"><span className="move-badge">Starting position</span><Pill tone="info">{course.meta.side === 'white' ? 'White to move' : 'Black to move'}</Pill></div>
                  <p>{course.meta.side === 'white' ? 'You have the first move. The coach’s replies are fixed to this line — focus on finding your move and understanding the plan.' : 'The coach plays White’s moves. Watch the first move, read its explanation, then find your reply.'}</p>
                </div>
              )}

              <div className="session-progress">
                <div className="session-progress-head"><span>Line progress</span><strong>{moveIndex}/{n} plies</strong></div>
                <ProgressBar value={moveIndex} max={n} color="var(--accent)" height={6} />
                <div className="mistake-note">{mistakes > 0 ? `Mistakes this run: ${mistakes}` : 'No mistakes so far — a perfect run boosts mastery fastest.'}</div>
              </div>
            </Card>
          )}

          {mode === 'drill' && phase === 'complete' && (
            <Card className="complete-card">
              <div className="complete-burst">{result?.perfect ? '🏆' : '✅'}</div>
              <span className="eyebrow">Line complete</span>
              <h2>{result?.perfect ? 'Perfect drill!' : 'Line completed'}</h2>
              <p className="lead small">{line.title}</p>
              <div className="complete-stats">
                <div><strong>{result?.perfect ? 'Perfect' : result?.hintUsed ? 'With hints' : 'With mistakes'}</strong><span>Run quality</span></div>
                <div><strong>{result?.mistakes ?? 0}</strong><span>Wrong tries</span></div>
                <div><strong>{masteryNow}%</strong><span>Mastery now</span></div>
              </div>
              <div className="complete-ideas">
                <strong>Remember the idea</strong>
                <p>{line.ideas}</p>
              </div>
              <div className="complete-actions">
                <Button onClick={onNextSmart} iconRight={ArrowRight}>Next recommended line</Button>
                <Button variant="secondary" onClick={onExit} icon={ArrowLeft}>Back to course</Button>
              </div>
              <div className="complete-links">
                <button className="link-btn" onClick={() => startDrillFromStudy()}><RotateCcw size={14} /> Drill this line again</button>
                <button className="link-btn" onClick={() => setMode('learn')}><BookOpen size={14} /> Study this line</button>
              </div>
            </Card>
          )}

          {mode === 'drill' && (
            <Card className="moves-card">
              <div className="moves-card-head"><span>Line moves</span><small>{line.moves.filter((m) => m.by === 'user').length} for you · {line.moves.filter((m) => m.by === 'opp').length} for the coach</small></div>
              <div className="moves-scroll">
                {line.moves.map((mv, idx) => {
                  const done = idx < moveIndex
                  const isCurrent = idx === moveIndex && phase === 'playing'
                  const cls = ['move-row', mv.by, done ? 'done' : 'todo', isCurrent ? 'current' : ''].join(' ')
                  return (
                    <div key={idx} className={cls}>
                      <span className="move-num">{mv.moveNo}{mv.by === 'user' ? '.' : '…'}</span>
                      <span className="move-san">{done || (mode === 'learn') ? mv.san : isCurrent && mv.by === 'user' ? '?' : '···'}</span>
                      <span className="move-owner">{mv.by === 'user' ? 'You' : 'Coach'}</span>
                      {done && <Check size={14} className="move-check" />}
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function StudyPanel({ course, line, moveIndex, n, lastApplied, nextMove, onPrev, onNext, onJump, onStartDrill, onExit }) {
  return (
    <>
      <Card className="coach-panel study-panel">
        <div className="coach-panel-head">
          <div>
            <span className="eyebrow">Study mode · no pressure</span>
            <h3>Read the idea behind every move</h3>
          </div>
          <Pill tone="default">{moveIndex}/{n} plies</Pill>
        </div>
        {lastApplied ? (
          <div className={`move-explain ${lastApplied.by === 'user' ? 'user' : 'opp'}`}>
            <div className="move-explain-head">
              <span className="move-badge">{lastApplied.by === 'user' ? 'Your move' : 'Opponent’s move'}</span>
              <strong>{lastApplied.moveNo}{lastApplied.by === 'user' ? '.' : '…'} {lastApplied.san}</strong>
              <Pill tone="info">{lastApplied.theme}</Pill>
            </div>
            <p>{lastApplied.comment}</p>
          </div>
        ) : (
          <div className="move-explain intro">
            <div className="move-explain-head"><span className="move-badge">Starting position</span><Pill tone="info">{course.meta.side === 'white' ? 'White to move' : 'Black to move'}</Pill></div>
            <p>Step through the line with <strong>Next move</strong>. Each move reveals its explanation and theme so you can connect the moves to the plan.</p>
          </div>
        )}
        {nextMove && (
          <div className="next-move-preview">
            <span className="mini-label">Coming up</span>
            <div><strong>{nextMove.moveNo}{nextMove.by === 'user' ? '.' : '…'} {nextMove.san}</strong><Pill tone="info">{nextMove.by === 'user' ? 'Your move' : 'Coach'}</Pill></div>
            <p>{nextMove.comment}</p>
          </div>
        )}
        <div className="study-controls">
          <Button variant="secondary" icon={ArrowLeft} onClick={onPrev} disabled={moveIndex === 0}>Previous</Button>
          {moveIndex < n ? (
            <Button iconRight={ArrowRight} onClick={onNext}>Next move</Button>
          ) : (
            <Button variant="gold" icon={Play} onClick={onStartDrill}>Test me on this line</Button>
          )}
        </div>
        <div className="study-foot">
          <span>{moveIndex === n ? 'You reached the end of the line. Ready to recall it without spoilers?' : 'Take your time — studying does not affect mastery.'}</span>
          <button className="link-btn" onClick={onExit}>Back to course</button>
        </div>
      </Card>
      <Card className="moves-card">
        <div className="moves-card-head"><span>Annotated move list</span><small>Click a move to jump</small></div>
        <div className="moves-scroll study-moves">
          {line.moves.map((mv, idx) => (
            <button key={idx} className={`study-move ${idx < moveIndex ? 'done' : ''} ${idx === moveIndex - 1 ? 'active' : ''} ${mv.by}`} onClick={() => onJump(idx)}>
              <span className="move-num">{mv.moveNo}{mv.by === 'user' ? '.' : '…'}</span>
              <span className="move-san">{mv.san}</span>
              <span className="study-move-comment">{mv.comment}</span>
            </button>
          ))}
        </div>
      </Card>
    </>
  )
}
