# Clatter

Pass-and-play games for people sharing one phone. Plain HTML, CSS and JavaScript, no build step.
Live at https://bernsblack.github.io/clatter/

## How it's laid out

| Folder | What's in it | May use |
| --- | --- | --- |
| `shared/` | Players, screen flip, leaderboard and selfies, saving, undo, sound, confetti, private hands, rounds, computer players | nothing else |
| `kits/` | Reusable pieces: `dice` (rolling and throwing), `dominoes` (tiles, sets, longest line), `cards` (deck, faces, sounds) | `shared` |
| `games/` | One folder per game: its rules, screen and wording | `shared` and `kits`, never another game |

Two domino games share `kits/dominoes`, two dice games share `kits/dice`, two card games share `kits/cards`.
`shared/hand.js` handles any private hand, tiles or cards: the "Pass to Sam" screen, sizing, tapping and dragging.

## Add a game

1. Make `games/my-game/my-game.js` and call `addGame({...})`. The fields are listed at the top of `shared/core.js`.
   The menu entry, setup, leaderboard, undo and saving then come for free.
2. Add its script and stylesheet to `index.html`, before `shared/boot.js`, with `?v=0` on the end.
3. To let computers play it, add `bot(level)`, which makes one move. See `shared/bots.js`.
4. Add a run for it in `tests/play.py`.

Each kit explains its own functions in a comment at the top of its file.
Give each game its own `id` and `key`, and don't change them later: saved games and scores depend on them.

## Before pushing

    python3 tests/play.py        # plays full games through the real buttons
    python3 tests/league.py trains 100 123   # are easy, medium and hard in the right order?
    python3 tests/update.py      # an installed older version picks this one up, and works offline
    python3 tools/stamp.py       # next version number, and the offline file list

## Run it locally

    python3 -m http.server 8000

Scores, players and selfies stay in the browser on the device. Nothing is uploaded.
