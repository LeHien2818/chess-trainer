import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Clock, GraduationCap, Lightbulb,
  RefreshCw, Sparkles, Target, Trophy, X,
} from 'lucide-react'
import lessonsData from '../data/lessons.json'
import { useProgress } from '../lib/store'
import { nextLesson } from '../lib/coach'
import { Button, Card, Pill, ProgressBar } from './UI'

const LESSONS = lessonsData.lessons
const CATEGORIES = ['All', 'Habits', 'Openings', 'Tactics', 'Calculation', 'Middlegame', 'Endgame']
const CATEGORY_TONE = { Habits: 'gold', Openings: 'good', Tactics: 'bad', Calculation: 'blue', Middlegame: 'purple', Endgame: 'default' }

export default function Lessons({ route }) {
  const { state } = useProgress()
  const [selectedId, setSelectedId] = useState(null)
  const [category, setCategory] = useState('All')
  const lastNonce = useRef(null)

  useEffect(() => {
    const p = route.params || {}
    if (!p.nonce || p.nonce === lastNonce.current) return
    lastNonce.current = p.nonce
    if (p.lessonId && LESSONS.some((l) => l.id === p.lessonId)) setSelectedId(p.lessonId)
  }, [route.params?.nonce])

  // Clicking the sidebar “Lessons” while inside a lesson returns to the list.
  useEffect(() => {
    if (!route.params?.nonce) setSelectedId(null)
  }, [route])

  const completedCount = LESSONS.filter((l) => state.lessons?.[l.id]?.completed).length
  const recommended = nextLesson(LESSONS, state)
  const lesson = selectedId ? LESSONS.find((l) => l.id === selectedId) : null

  if (lesson) {
    const idx = LESSONS.findIndex((l) => l.id === lesson.id)
    const next = LESSONS.slice(idx + 1).find((l) => !state.lessons?.[l.id]?.completed) || LESSONS[idx + 1] || null
    return (
      <LessonDetail
        key={lesson.id}
        lesson={lesson}
        state={state}
        onBack={() => setSelectedId(null)}
        onNextLesson={next ? () => setSelectedId(next.id) : null}
        nextTitle={next?.title}
      />
    )
  }

  const filtered = category === 'All' ? LESSONS : LESSONS.filter((l) => l.category === category)
  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <span className="eyebrow">Micro-lessons · learn the “why” in 8 minutes</span>
          <h1>Chess ideas that <em>stick.</em></h1>
          <p className="lead">Short, focused lessons built from the crawled strategy, tactics and endgame chapters. Each one gives you the key ideas, then checks your understanding with three questions and feedback.</p>
        </div>
        <div className="hub-totals">
          <div><span className="hub-total-num">{completedCount}<small>/{LESSONS.length}</small></span><span>lessons completed</span></div>
          <div><span className="hub-total-num">{Math.round((completedCount / LESSONS.length) * 100)}%</span><span>course progress</span></div>
        </div>
      </div>

      <div className="lesson-recommend">
        <div className="lesson-recommend-icon"><Sparkles size={22} /></div>
        <div className="lesson-recommend-main">
          <span className="eyebrow">Recommended next</span>
          <h2>{recommended.title}</h2>
          <p>{recommended.summary}</p>
        </div>
        <Button onClick={() => setSelectedId(recommended.id)} iconRight={ArrowRight}>{state.lessons?.[recommended.id]?.completed ? 'Review lesson' : 'Start lesson'}</Button>
      </div>

      <div className="chip-wrap lesson-filters">
        {CATEGORIES.map((cat) => <button key={cat} className={`chip ${category === cat ? 'active' : ''}`} onClick={() => setCategory(cat)}>{cat}</button>)}
      </div>

      <div className="lesson-grid">
        {filtered.map((l) => {
          const rec = state.lessons?.[l.id]
          const done = Boolean(rec?.completed)
          const ratio = rec?.total ? Math.round((rec.bestCorrect / rec.total) * 100) : 0
          return (
            <Card key={l.id} className={`lesson-card ${done ? 'done' : ''}`}>
              <div className="lesson-card-top">
                <div className="lesson-icon">{l.icon}</div>
                <div className="course-card-badges">
                  <Pill tone={CATEGORY_TONE[l.category] || 'default'}>{l.category}</Pill>
                  <Pill tone="default">{l.level}</Pill>
                </div>
              </div>
              <h2>{l.title}</h2>
              <p className="course-desc">{l.summary}</p>
              <div className="lesson-meta">
                <span><Clock size={14} /> {l.minutes} min</span>
                <span><Target size={14} /> {l.quiz.length} quiz questions</span>
              </div>
              {done ? (
                <div className="lesson-done-box">
                  <div><CheckCircle2 size={16} /> Completed</div>
                  <span>Best quiz: {rec.bestCorrect}/{rec.total} · {ratio}%</span>
                </div>
              ) : (
                <div className="lesson-todo-box"><Lightbulb size={15} /> Not started yet</div>
              )}
              <Button variant={done ? 'secondary' : 'primary'} onClick={() => setSelectedId(l.id)} iconRight={ArrowRight}>{done ? 'Review lesson' : 'Open lesson'}</Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function LessonDetail({ lesson, state, onBack, onNextLesson, nextTitle }) {
  const { recordLesson } = useProgress()
  const prev = state.lessons?.[lesson.id]
  const [qIndex, setQIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [answers, setAnswers] = useState([]) // booleans per question
  const [finished, setFinished] = useState(false)
  const [saved, setSaved] = useState(false)
  const topRef = useRef(null)

  const q = lesson.quiz[qIndex]
  const correctCount = answers.filter(Boolean).length
  const total = lesson.quiz.length

  function submitAnswer() {
    if (selected == null || submitted) return
    setSubmitted(true)
    setAnswers((a) => { const next = [...a]; next[qIndex] = selected === q.answer; return next })
  }

  function nextQuestion() {
    if (qIndex + 1 < total) {
      setQIndex(qIndex + 1)
      setSelected(null)
      setSubmitted(false)
    } else {
      setFinished(true)
    }
  }

  function saveLesson() {
    if (saved) return
    setSaved(true)
    recordLesson({ lessonId: lesson.id, lessonTitle: lesson.title, correct: correctCount, total, skills: lesson.skills || [] })
  }

  function restartQuiz() {
    setQIndex(0); setSelected(null); setSubmitted(false); setAnswers([]); setFinished(false); setSaved(false)
  }

  return (
    <div className="page fade-in" ref={topRef}>
      <button className="text-back" onClick={onBack}><ArrowLeft size={16} /> All lessons</button>
      <div className="lesson-detail-hero">
        <div className="lesson-detail-icon">{lesson.icon}</div>
        <div className="lesson-detail-main">
          <div className="course-card-badges">
            <Pill tone={CATEGORY_TONE[lesson.category] || 'default'}>{lesson.category}</Pill>
            <Pill tone="default">{lesson.level}</Pill>
            <Pill tone="default">{lesson.minutes} min</Pill>
          </div>
          <h1>{lesson.title}</h1>
          <p className="lead">{lesson.summary}</p>
          <div className="lesson-based-on"><BookOpen size={14} /> Grounded in: {lesson.basedOn}</div>
        </div>
        <div className="lesson-detail-status">
          {prev?.completed ? (
            <div className="lesson-done-box"><div><CheckCircle2 size={16} /> Completed</div><span>Best quiz: {prev.bestCorrect}/{prev.total}</span></div>
          ) : <div className="lesson-todo-box"><Lightbulb size={15} /> New lesson</div>}
        </div>
      </div>

      <section className="lesson-key-section">
        <div className="section-head"><span className="section-num">01</span><h2>Key ideas</h2><span className="section-count">{lesson.keyIdeas.length} takeaways</span></div>
        <div className="keyidea-grid">
          {lesson.keyIdeas.map((idea, i) => (
            <Card key={i} className="keyidea-card">
              <div className="keyidea-num">{String(i + 1).padStart(2, '0')}</div>
              <h3>{idea.title}</h3>
              <p>{idea.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="lesson-quiz-section">
        <div className="section-head"><span className="section-num">02</span><h2>Check your understanding</h2><span className="section-count">{total} questions</span></div>
        {!finished ? (
          <Card className="quiz-card">
            <div className="quiz-top">
              <Pill tone="default">Question {qIndex + 1} of {total}</Pill>
              <div className="quiz-dots">{lesson.quiz.map((_, i) => <span key={i} className={`dot ${i === qIndex ? 'current' : i < qIndex ? (answers[i] ? 'done' : 'wrong') : ''}`} />)}</div>
            </div>
            <h3 className="quiz-question">{q.question}</h3>
            <div className="option-list">
              {q.options.map((opt, idx) => {
                let cls = 'option-btn'
                if (submitted) {
                  if (idx === q.answer) cls += ' correct'
                  else if (idx === selected) cls += ' wrong'
                } else if (selected === idx) cls += ' selected'
                return (
                  <button key={idx} type="button" className={cls} onClick={() => { if (!submitted) setSelected(idx) }} disabled={submitted}>
                    <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                    <span>{opt}</span>
                    {submitted && idx === q.answer && <Check size={18} className="option-check" />}
                    {submitted && idx === selected && idx !== q.answer && <X size={18} className="option-x" />}
                  </button>
                )
              })}
            </div>
            {submitted && (
              <div className={`quiz-feedback ${selected === q.answer ? 'correct' : 'wrong'}`}>
                <div className="feedback-icon">{selected === q.answer ? <Check size={18} /> : <Lightbulb size={18} />}</div>
                <div>
                  <strong>{selected === q.answer ? 'Correct!' : 'Not quite — here is the idea.'}</strong>
                  <p>{q.explanation}</p>
                </div>
              </div>
            )}
            <div className="quiz-actions">
              {!submitted ? (
                <Button onClick={submitAnswer} disabled={selected == null}>Check answer</Button>
              ) : (
                <Button onClick={nextQuestion} iconRight={ArrowRight}>{qIndex + 1 < total ? 'Next question' : 'See my quiz result'}</Button>
              )}
            </div>
          </Card>
        ) : (
          <Card className="quiz-result-card">
            <div className="summary-burst">{correctCount === total ? '🏆' : correctCount >= Math.ceil(total * 0.67) ? '🎯' : '📚'}</div>
            <span className="eyebrow">Lesson check complete</span>
            <h2>{correctCount} of {total} correct</h2>
            <p className="lead small">{correctCount === total ? 'Excellent — you understood every key idea. Save the lesson to lock in your XP and mark it complete.' : correctCount >= Math.ceil(total * 0.67) ? 'Nice work. Read the explanations for the ones you missed, then save the lesson.' : 'No problem — skim the key ideas once more, then save and revisit this lesson in a few days.'}</p>
            <div className="quiz-review">
              {lesson.quiz.map((item, i) => (
                <div key={i} className={`quiz-review-row ${answers[i] ? 'ok' : 'miss'}`}>
                  <span className="summary-mark">{answers[i] ? <Check size={15} /> : <X size={15} />}</span>
                  <div><strong>{item.question}</strong><p>{item.explanation}</p></div>
                </div>
              ))}
            </div>
            <div className="summary-actions">
              {!saved ? (
                <Button size="lg" icon={CheckCircle2} onClick={saveLesson}>Save lesson &amp; earn {8 + correctCount * 3} XP</Button>
              ) : (
                <>
                  {onNextLesson ? <Button size="lg" iconRight={ArrowRight} onClick={onNextLesson}>Next lesson{nextTitle ? `: ${nextTitle.length > 32 ? `${nextTitle.slice(0, 32)}…` : nextTitle}` : ''}</Button> : null}
                  <Button variant="secondary" onClick={onBack} icon={ArrowLeft}>Back to lessons</Button>
                </>
              )}
              {!saved && <Button variant="secondary" icon={RefreshCw} onClick={restartQuiz}>Retake quiz</Button>}
            </div>
          </Card>
        )}
      </section>
    </div>
  )
}
