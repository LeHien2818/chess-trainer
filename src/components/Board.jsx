import React, { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { PIECE_GLYPHS } from '../lib/chessUtils'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const PROMO_PIECES = [
  { p: 'q', label: 'Queen' }, { p: 'r', label: 'Rook' }, { p: 'b', label: 'Bishop' }, { p: 'n', label: 'Knight' },
]

/**
 * Accessible click-to-move chessboard built on chess.js.
 * Props: fen, orientation, onMove(from, to, promotion), interactive,
 * lastMove, hintFrom, hintTo, boardTheme.
 */
export default function Board({
  fen,
  orientation = 'white',
  onMove,
  interactive = true,
  lastMove = null,
  hintFrom = null,
  hintTo = null,
}) {
  const [selected, setSelected] = useState(null)
  const [targets, setTargets] = useState([])
  const [promotion, setPromotion] = useState(null)

  const game = useMemo(() => {
    try { return new Chess(fen) } catch { return new Chess() }
  }, [fen])

  const pieces = useMemo(() => {
    const map = {}
    for (const row of game.board()) {
      for (const sq of row) if (sq) map[sq.square] = sq
    }
    return map
  }, [game])

  useEffect(() => {
    setSelected(null)
    setTargets([])
    setPromotion(null)
  }, [fen])

  const turn = game.turn() === 'w' ? 'white' : 'black'
  const inCheck = game.inCheck()
  let checkSquare = null
  if (inCheck) {
    for (const [sq, piece] of Object.entries(pieces)) {
      if (piece.type === 'k' && piece.color === game.turn()) { checkSquare = sq; break }
    }
  }

  const targetMap = useMemo(() => {
    const map = {}
    for (const m of targets) map[m.to] = m
    return map
  }, [targets])

  function handleSquare(square) {
    if (!interactive || !onMove) return
    if (promotion) return
    const piece = pieces[square]
    if (selected) {
      if (square === selected) {
        setSelected(null)
        setTargets([])
        return
      }
      const target = targetMap[square]
      if (target) {
        if (target.promotion) {
          setPromotion({ from: selected, to: square })
          return
        }
        const from = selected
        setSelected(null)
        setTargets([])
        onMove(from, square, undefined)
        return
      }
      // Selecting another own piece switches selection.
      if (piece && piece.color === game.turn()) {
        setSelected(square)
        setTargets(game.moves({ square, verbose: true }))
        return
      }
      setSelected(null)
      setTargets([])
      return
    }
    if (piece && piece.color === game.turn()) {
      const moves = game.moves({ square, verbose: true })
      if (moves.length) {
        setSelected(square)
        setTargets(moves)
      }
    }
  }

  function choosePromotion(p) {
    if (!promotion) return
    const { from, to } = promotion
    setPromotion(null)
    setSelected(null)
    setTargets([])
    onMove(from, to, p)
  }

  const ranks = orientation === 'white' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'white' ? FILES : [...FILES].reverse()
  const promoColor = promotion ? (pieces[promotion.from]?.color === 'w' ? 'w' : 'b') : 'w'

  return (
    <div className={`board-wrap ${interactive ? 'interactive' : ''}`} aria-label="Chess board">
      <div className="chessboard" role="grid" aria-label={`Chess position, ${turn} to move`} data-fen={fen} data-turn={turn}>
        {ranks.map((rank, ri) => files.map((file, fi) => {
          const square = `${file}${rank}`
          const piece = pieces[square]
          const isLight = (ri + fi) % 2 === 0
          const classes = ['square', isLight ? 'light' : 'dark']
          if (selected === square) classes.push('selected')
          if (lastMove && (lastMove.from === square || lastMove.to === square)) classes.push('last-move')
          if (hintFrom === square) classes.push('hint-from')
          if (hintTo === square) classes.push('hint-to')
          if (checkSquare === square) classes.push('in-check')
          if (targetMap[square]) classes.push(piece ? 'capture-target' : 'move-target')
          const label = `${square}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}${selected === square ? ', selected' : ''}`
          return (
            <button
              key={square}
              type="button"
              className={classes.join(' ')}
              onClick={() => handleSquare(square)}
              aria-label={label}
              tabIndex={interactive ? 0 : -1}
            >
              {fi === 0 && <span className="coord coord-rank">{rank}</span>}
              {ri === 7 && <span className="coord coord-file">{file}</span>}
              {piece && (
                <span className={`piece ${piece.color === 'w' ? 'white' : 'black'}`} aria-hidden="true">
                  {PIECE_GLYPHS[piece.type]}
                </span>
              )}
            </button>
          )
        }))}
      </div>
      {promotion && (
        <div className="promotion-overlay" role="dialog" aria-label="Choose promotion piece">
          <div className="promotion-card">
            <div className="promotion-title">Promote to…</div>
            <div className="promotion-options">
              {PROMO_PIECES.map(({ p, label }) => (
                <button key={p} type="button" className="promotion-btn" onClick={() => choosePromotion(p)} aria-label={label}>
                  <span className={`piece ${promoColor === 'w' ? 'white' : 'black'}`} aria-hidden="true">{PIECE_GLYPHS[p]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
