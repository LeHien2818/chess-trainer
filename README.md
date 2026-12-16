# PawnPath — Personal Chess Trainer

A React + Vite application built from the chess knowledge base in the repository root. It is a personal training plan for a **~600 chess.com player targeting 1600**, focused on the openings you chose:

- **White:** London System + Queen's Gambit
- **Black:** Caro-Kann + Classical Sicilian (plus practical anti-Sicilian answers)

The trainer is not a course catalogue. It is a daily loop: placement diagnostic → personal skill map → daily mission → opening drills, adaptive tactics, endgame technique, micro-lessons and review, with XP, streaks, mastery and spaced repetition.

---

## Run it

```bash
cd trainer
npm install
npm run dev
```

Open the local URL printed by Vite (default <http://localhost:5173>). To produce a production build:

```bash
npm run build
npm run preview
```

No backend, account or API key is required. Progress is saved to this browser’s `localStorage`; use **Profile → Export backup** before clearing browser data or switching devices.

### Deploy to GitHub Pages

The repository includes a ready-made workflow at `.github/workflows/deploy-pages.yml`.

1. Push this repository to GitHub.
2. Open **Settings → Pages** in the repository.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push to `main` (or `master`), or run **Actions → Deploy PawnPath to GitHub Pages → Run workflow**.

The app will be published at:

```text
https://<your-github-username>.github.io/<repository-name>/
```

The Vite build uses `base: './'`, so the same `trainer/dist/` output also works when uploaded manually to any subdirectory or static host. The app has no server-side routes, so no SPA rewrite rule is required. The build is fully static: HTML, CSS, JavaScript and the generated training JSON.

For a manual build:

```bash
cd trainer
npm ci
npm run build
# upload the contents of trainer/dist/
```

If you use a custom domain, Pages still serves the static `dist/` correctly. Make sure the Pages environment is set to deploy from GitHub Actions rather than from a branch.

---

## What is inside

### 1. Personalized onboarding and diagnostic
- Set your name, current chess.com rating, and daily time (15/30/45/60 minutes).
- Take a 10-question placement check across openings, tactics, calculation, middlegame, endgame and blunder habits — or skip it and start with a balanced 600 plan.
- The result builds a **skill map**, a **training estimate** (practice metric, not an official rating) and a three-phase roadmap to 1600.

### 2. Daily mission and dashboard
- **Next best move:** one recommendation based on your weakest skills, due opening lines and remaining daily tasks.
- **Today’s mission:** opening drill, adaptive tactics, a micro-lesson and endgame practice, sized to your daily minutes.
- **Roadmap progress:** current phase, milestones, XP, streak, weekly rhythm and a coach’s tip.
- Skill bars automatically steer recommendations toward your lowest area.

### 3. Opening lab — 39 fully annotated lines
Four courses, each curated and validated:

| Course | Side | Content |
|---|---|---|
| London System | White | Core triangle, Classical `...e6/...c5`, early `...c5`, `...Qb6`, `...g6`, `...Bf5`, Queen’s Indian, modern fianchetto, `...e6`, Benoni transposition, Dutch |
| Queen’s Gambit | White | QGD Exchange (Carlsbad/minority attack), Orthodox QGD, QGA, Slav, Semi-Slav Meran, Tarrasch, Albin |
| Caro-Kann | Black | Classical main line, `5.Nf3`, Advance, Exchange, Panov, Fantasy, Two Knights, `2.d3`, `2.Nf3`, `2.c4`, Hillbilly |
| Classical Sicilian | Black | Open Sicilian main line, Richter-Rauzer, `6.Be3`, `6.Nxc6`, `6.Bc4`, Alapin, Closed, Smith-Morra, Rossolimo, Bowdler, Grand Prix |

Every move — yours and the opponent’s — has a plain-English explanation and a theme. In a drill:
- the coach plays the opponent’s scripted moves;
- on your turn you can ask for a **piece hint**, then the **idea**, before seeing the answer;
- wrong moves give immediate feedback and keep you on the position;
- a correct move is explained, then the coach replies;
- **Study** mode lets you step through the whole line with annotations at your own pace;
- **Smart drill** picks the weakest/due line using mastery and spaced review;
- every completion updates line mastery, review schedule, skill bars and XP.

### 4. Tactics lab — adaptive Lichess puzzles
- **336 curated CC0 puzzles**, sampled from the Lichess puzzle database, rated 500–1900, validated with `python-chess`.
- Sessions are built around your **tactics training rating**, with a slight upward stretch and a bias toward weak themes/recent misses.
- Filter by theme: Forks, Pins & skewers, Mates, Back-rank, Discovered attacks, Hanging pieces, Sacrifices, Promotion, Endgames, Quiet moves and Defensive resources.
- Every puzzle has a theme hint, optional piece/square hint, and a full solution line with an explanation. The trainer updates an Elo-style tactics rating after every attempt.

### 5. Endgame dojo — real-board technique
Four interactive drills with a legal, sensible defender:
- King + Queen vs King
- King + Rook vs King
- King + Pawn vs King (key squares/opposition; promotion wins)
- King + Two Bishops vs King (advanced)

Each drill has a tip line that teaches the method, move counter, reset, completion history and best-move count. Stalemate and insufficient material end the attempt with an explanation, so you learn to avoid the classic drawing traps.

### 6. Micro-lessons — 16 short active lessons
Each lesson has 3–4 key ideas and three multiple-choice checks with detailed explanations. Topics include the blunder check, forks, pins/skewers, discovered attacks, back-rank mate, calculation, good/bad bishops, outposts, IQP/hanging pawns, the minority attack, prophylaxis, king-and-pawn endings, Lucena/Philidor, opposite-coloured bishops, opening plans and converting advantages. Lessons update relevant skill bars and XP.

### 7. Roadmap and profile
- Three phases: **600→900 Foundations**, **900→1200 Tactics & plans**, **1200→1600 Conversion & consistency**, with focus lists, habits and automatically tracked milestones.
- Retake the diagnostic any time; adjust your name, rating and daily minutes; review badge progress; export/import a full JSON backup or reset progress.

---

## Project structure

```
trainer/
├── index.html
├── package.json
├── vite.config.js
├── public/favicon.svg
└── src/
    ├── main.jsx                 # React entry point + ProgressProvider
    ├── App.jsx                  # shell, sidebar/mobile nav, routing
    ├── styles.css               # full design system and responsive layout
    ├── data/                    # generated JSON (courses, tactics, lessons, meta)
    ├── lib/
    │   ├── store.jsx            # localStorage progress state, XP, streaks, SRS, actions
    │   ├── coach.js             # recommendations, daily plan, smart line/puzzle selection
    │   ├── chessUtils.js        # chess.js helpers, small endgame defender bots
    │   ├── endgameDrills.js     # drill definitions and teaching tips
    │   ├── roadmap.js           # three phases, milestones, daily tips
    │   ├── format.js / uiHelpers.js
    ├── components/
    │   ├── Board.jsx            # accessible click-to-move chessboard + promotion
    │   ├── Onboarding.jsx       # welcome, setup, placement diagnostic, result
    │   ├── Dashboard.jsx
    │   ├── OpeningLab.jsx       # hub, course pages, drill/study session
    │   ├── Tactics.jsx          # hub, session, one-puzzle runner
    │   ├── EndgameLab.jsx       # hub + interactive endgame runner
    │   ├── Lessons.jsx          # lesson list/detail/quiz
    │   ├── Roadmap.jsx
    │   ├── Profile.jsx
    │   └── UI.jsx
```

The generated `src/data/*.json` comes from the repo’s root pipeline:

```bash
cd ..
python scripts/fetch_puzzles.py       # samples/validates CC0 Lichess puzzles (cached)
python scripts/build_trainer_data.py  # builds courses.json, tactics.json, lessons.json
```

Opening content is curated in `scripts/trainer_courses/` and `scripts/trainer_lessons.py`; every move is validated with `python-chess` by `build_trainer_data.py`.

---

## Sources and licences

- **Opening names/ECO/PGN base:** Lichess chess-openings (CC0), with curated repertoire explanations written for this trainer.
- **Puzzle data:** Lichess chess-puzzles via Hugging Face (CC0 1.0), sampled and validated locally. See `../SOURCES.md` and `../data/processed/manifest.json`.
- **Strategy/tactics/endgame concepts:** the repository’s crawled Wikipedia and Wikibooks corpus (CC BY-SA 4.0). See `../SOURCES.md` and `../LICENSE.md`.
- **App code and original explanations:** part of this compilation; released under CC BY-SA 4.0 with the rest of the project.

The trainer is a study tool, not an official rating service. “Training estimate” and “tactics rating” are practice metrics derived from your in-app performance; they are not chess.com or FIDE ratings. Play slow games and review them — the app prepares the patterns, but improvement comes from applying them.
