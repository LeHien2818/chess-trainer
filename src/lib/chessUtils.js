import { Chess } from 'chess.js'

export const PIECE_GLYPHS = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
}

export const PIECE_NAMES = {
  p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King',
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

/** Build a FEN by playing a list of UCI moves from a starting FEN. */
export function fenAfterUciMoves(startFen, uciMoves) {
  const game = new Chess(startFen)
  for (const uci of uciMoves) {
    try {
      game.move(uciToMoveObj(uci))
    } catch {
      break
    }
  }
  return game.fen()
}

export function uciToMoveObj(uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci.slice(4, 5) : undefined,
  }
}

export function legalMovesFrom(fen, square) {
  try {
    const game = new Chess(fen)
    return game.moves({ square, verbose: true })
  } catch {
    return []
  }
}

/** Return { ok, fen, san, captured } after attempting a legal move from/to. */
export function tryMove(fen, from, to, promotion = 'q') {
  try {
    const game = new Chess(fen)
    const mv = game.move({ from, to, promotion })
    if (!mv) return { ok: false }
    return { ok: true, fen: game.fen(), san: mv.san, captured: mv.captured, color: mv.color, flags: mv.flags }
  } catch {
    return { ok: false }
  }
}

/** Apply one UCI move to a FEN. Returns { ok, fen, san }. */
export function applyUci(fen, uci) {
  try {
    const game = new Chess(fen)
    const mv = game.move(uciToMoveObj(uci))
    return { ok: true, fen: game.fen(), san: mv.san }
  } catch {
    return { ok: false }
  }
}

/** Position summary for teaching text. */
export function positionInfo(fen) {
  try {
    const game = new Chess(fen)
    const inCheck = game.inCheck()
    return {
      turn: game.turn() === 'w' ? 'white' : 'black',
      inCheck,
      isCheckmate: game.isCheckmate(),
      isStalemate: game.isStalemate(),
      isDraw: game.isDraw(),
      isGameOver: game.isGameOver(),
      moveNumber: game.moveNumber(),
    }
  } catch {
    return { turn: 'white', inCheck: false, isCheckmate: false, isStalemate: false, isDraw: false, isGameOver: false, moveNumber: 1 }
  }
}

/** All legal moves (verbose) for a FEN. */
export function legalMoves(fen) {
  try {
    return new Chess(fen).moves({ verbose: true })
  } catch {
    return []
  }
}

/** Return a simple deterministic legal move, preferring captures/checks for a tiny bot. */
export function pickBotMove(fen, rng = Math.random, options = {}) {
  const moves = legalMoves(fen)
  if (!moves.length) return null
  const { avoidDraw = false } = options
  const scored = moves.map((m) => {
    let score = 0
    // Prefer checks (if that doesn't immediately stalemate) and central moves.
    let replyFen = null
    try {
      const g = new Chess(fen)
      g.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' })
      replyFen = g.fen()
      if (g.isCheckmate()) score += 1000
      else if (g.inCheck()) score += 8
      if (g.isStalemate() || g.isInsufficientMaterial()) score -= 500
      // Opponent checkmating us next? approximate by leaving opponent with no immediate mate
      const opp = new Chess(replyFen)
      for (const om of opp.moves({ verbose: true })) {
        try {
          const g2 = new Chess(replyFen)
          g2.move({ from: om.from, to: om.to, promotion: om.promotion || 'q' })
          if (g2.isCheckmate()) score -= 900
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
    // Prefer moves toward the centre: kings and pieces mobile; for KQ/KR mates,
    // checks and driving to edge already help. Use small randomness.
    const file = m.to.charCodeAt(0) - 97
    const rank = Number(m.to[1]) - 1
    const centre = 3.5 - Math.abs(file - 3.5) + (3.5 - Math.abs(rank - 3.5)) * 0.4
    score += centre * 0.3 + (m.captured ? 4 : 0) + rng() * 2.5
    return { m, score }
  })
  scored.sort((a, b) => b.score - a.score)
  // Add variety: pick randomly among the top few when not a forced mate.
  const top = scored.filter((x) => x.score >= scored[0].score - 3).slice(0, 3)
  return top[Math.floor(rng() * top.length)].m
}

/** Bot for K+P vs K practice: defender tries to stop/capture the pawn. */
export function pickPawnDefenderMove(fen, rng = Math.random) {
  try {
    const game = new Chess(fen)
    const moves = game.moves({ verbose: true })
    if (!moves.length) return null
    // Locate the only pawn and the promotion square (White pawn in our drill).
    const board = game.board()
    let pawnSq = null
    for (const row of board) for (const sq of row) {
      if (sq && sq.type === 'p' && sq.color === 'w') pawnSq = sq.square
    }
    const pawnFile = pawnSq ? pawnSq.charCodeAt(0) - 97 : 4
    const pawnRank = pawnSq ? Number(pawnSq[1]) : 5
    const promo = [pawnFile, 7] // white promotes on rank 8 (index 7)
    const scored = moves.map((m) => {
      let score = 0
      if (m.captured === 'p') score += 1000
      const file = m.to.charCodeAt(0) - 97
      const rank = Number(m.to[1]) - 1
      // Distance to pawn / promotion square: closer is better for the defender.
      score -= Math.abs(file - pawnFile) + Math.abs(rank - Math.max(pawnRank, 5)) * 0.8
      score -= (Math.abs(file - promo[0]) + Math.abs(rank - promo[1])) * 0.25
      // Stay in front of the pawn if possible.
      if (rank > pawnRank && file === pawnFile) score += 3
      return { m, score }
    })
    scored.sort((a, b) => b.score - a.score)
    const top = scored.filter((x) => x.score >= scored[0].score - 1.5).slice(0, 2)
    return top[Math.floor(rng() * top.length)].m
  } catch {
    return null
  }
}
