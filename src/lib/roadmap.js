export const PHASES = [
  {
    id: 0,
    title: 'Foundations',
    range: '600 → 900',
    tagline: 'Stop losing; learn your repertoire.',
    description:
      'At 600 the fastest rating gain is not a brilliant opening novelty — it is cutting out one-move blunders, learning a few opening setups you can repeat every game, and finishing basic mates. Build the habits that make every later lesson stick.',
    focus: [
      'Use the 5-second blunder check before every move.',
      'Play slow games (10–15 minutes or longer) and use your repertoire: London / Queen’s Gambit as White, Caro-Kann / Classical Sicilian as Black.',
      'Learn the opening trunks and the idea behind every move — not long memorised lines.',
      'Finish king + queen, king + rook and king + pawn basics.',
      'Solve short tactics (mate in 1–2, forks, hanging pieces) slowly and accurately.',
    ],
    habits: [
      'Before moving: scan opponent checks, captures and threats.',
      'After the game: mark the first move where you did not know your plan.',
      'Do not play blitz while learning a new opening — use longer games.',
    ],
    milestones: [
      { id: 'p1-drills', label: 'Complete 8 opening drills', metric: 'openingDrills', target: 8 },
      { id: 'p1-puzzles', label: 'Solve 20 tactics puzzles', metric: 'puzzlesSolved', target: 20 },
      { id: 'p1-lessons', label: 'Finish 4 lessons', metric: 'lessonsCompleted', target: 4 },
      { id: 'p1-endgames', label: 'Complete 3 endgame drills', metric: 'endgameCompletions', target: 3 },
      { id: 'p1-streak', label: 'Reach a 3-day training streak', metric: 'longestStreak', target: 3 },
    ],
  },
  {
    id: 1,
    title: 'Tactics & plans',
    range: '900 → 1200',
    tagline: 'See more, calculate better, understand typical middlegames.',
    description:
      'Once you stop hanging pieces, opponents at 900–1200 test your tactics and your plans. This phase builds a tactical pattern library, teaches you to calculate forcing moves first, and connects each opening line to the pawn structures and piece placements it creates.',
    focus: [
      'Solve 5–10 tactics puzzles most days; review every wrong answer and name the motif.',
      'Learn the plans behind your openings: London triangle + Ne5, Exchange QGD minority attack, Caro-Kann light-squared bishop, Classical Sicilian ...e5/...Be7.',
      'Study good bishop vs bad bishop, outposts, weak squares and the blunder check.',
      'Master Lucena and Philidor, king-and-pawn key squares, and opposite-coloured bishops.',
      'Start calculating two or three candidate moves in forcing positions instead of playing the first idea.',
    ],
    habits: [
      'When you see a good move, look for a better one.',
      'After each opening game, write down the first position where you left your repertoire.',
      'Play at least one slow game per week and annotate your own mistakes.',
    ],
    milestones: [
      { id: 'p2-lines', label: 'Master 8 opening lines (80%+ mastery)', metric: 'openingMastered', target: 8 },
      { id: 'p2-puzzles', label: 'Solve 70 tactics puzzles in total', metric: 'puzzlesSolved', target: 70 },
      { id: 'p2-lessons', label: 'Finish 10 lessons', metric: 'lessonsCompleted', target: 10 },
      { id: 'p2-endgames', label: 'Complete 8 endgame drills', metric: 'endgameCompletions', target: 8 },
      { id: 'p2-streak', label: 'Reach a 7-day training streak', metric: 'longestStreak', target: 7 },
    ],
  },
  {
    id: 2,
    title: 'Conversion & consistency',
    range: '1200 → 1600',
    tagline: 'Turn good positions into wins and play every phase with a plan.',
    description:
      'The jump to 1600 is mostly about consistency: converting winning positions, avoiding unnecessary risks when ahead, defending stubbornly when behind, and knowing your openings deeply enough that you reach favourable middlegames even when the opponent deviates.',
    focus: [
      'Deepen your repertoire: know the typical plans, pawn breaks and tactical traps in every line you play.',
      'Study IQP positions, hanging pawns, minority attack plans, prophylaxis and the two-weaknesses principle.',
      'Master technical endings: Lucena, Philidor, Vancura ideas, rook endings, opposite-coloured bishops, queen endings.',
      'Calculate forcing sequences further, and check every line for the opponent’s best defence.',
      'Review your losses for patterns: opening deviations, missed tactics, bad piece trades, endgame technique.',
    ],
    habits: [
      'Do not raid while winning — simplify safely and watch for stalemate and perpetual check.',
      'Before a trade, ask which pieces belong in the resulting structure and endgame.',
      'Test your opening knowledge against the trainer’s smart review, not just passive reading.',
    ],
    milestones: [
      { id: 'p3-lines', label: 'Master 20 opening lines', metric: 'openingMastered', target: 20 },
      { id: 'p3-puzzles', label: 'Solve 160 tactics puzzles in total', metric: 'puzzlesSolved', target: 160 },
      { id: 'p3-lessons', label: 'Finish all 16 lessons', metric: 'lessonsCompleted', target: 16 },
      { id: 'p3-endgames', label: 'Complete 16 endgame drills', metric: 'endgameCompletions', target: 16 },
      { id: 'p3-tactics', label: 'Reach a 1400 tactics training rating', metric: 'tacticsRating', target: 1400 },
      { id: 'p3-streak', label: 'Reach a 14-day training streak', metric: 'longestStreak', target: 14 },
    ],
  },
]

export const DAILY_TIPS = [
  'Before you calculate your own plan, look at the opponent’s checks, captures and threats. Five seconds saves games.',
  'When you see a good move, look for a better one.',
  'In the opening, every move should develop a piece, improve king safety, or fight for the centre.',
  'A lead in development is a temporary loan. Spend it before your opponent catches up.',
  'In rook endings, an active rook is often worth a pawn.',
  'The threat is stronger than the execution — when attacking, keep adding pieces.',
  'Do not trade pieces just to simplify; trade when the resulting position is better for you.',
  'If you are winning, give your king luft and stay alert for stalemate and perpetual check.',
]
