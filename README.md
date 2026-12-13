# 🌙 Moonmoth Cove

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/longlong520dandan-eng/moonmoth-cove/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/longlong520dandan-eng/moonmoth-cove/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A dusk fishing game for the desktop browser. Cast from a lantern-lit dock,
watch fish shadows circle your bobber, hook on the “!”, then win the
tension fight — hold to reel, release to ease off, and keep the needle in
the green sweet spot while the fish surges. The cove slides from dawn to
full night; the rarest fins only feed after dark.

Zero network, zero assets: every pixel is drawn with Canvas/CSS and every
sound is synthesized with WebAudio. Open `game/index.html` and play.

## How to play

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Aim the cast | Move mouse | Arrow keys |
| Charge & cast | Hold, then release | Hold Space, then release |
| Hook the bite | Click on “!” | Space on “!” |
| Reel / ease off | Hold / release | Hold / release Space |
| Tackle shop | 🛒 button | B |
| Species log | 📖 button | L |
| Help | ❓ button | H |
| Pause / mute / restart | — | P / M / R |

- Land the bobber on the golden ring (≈72% power) for a **PERFECT CAST**:
  fish gather faster and the catch pays +20%.
- Hook within a blink of the “!” for a **PERFECT HOOK** and build your
  combo multiplier; snapped lines and slack escapes reset it.
- Keep tension in the green **SWEET SPOT**. Red snaps the line, slack
  shakes the hook free — and when the fish **surges**, ease off!
- Each day runs 06:00 → 22:00 with a goal (fish caught or coins earned).
  Meet it for a village bonus, then start the next, harder day.

## What's in the cove

- **12 original species** across 5 rarities — from the Reedling Minnow to
  the legendary Moonmoth Leviathan and Starfall Eel — each with its own
  depth, nocturnal habits, fight strength, weight range and value.
- **Living water**: fish shadows cruise and turn curious around your
  bobber, ripples, splashes, lily pads, reeds, moths orbiting the lantern,
  and a sun/moon light path shimmering on the lake.
- **Tackle shop**: upgrade Rod, Line, Bait and Lantern (5 levels each);
  upgrades persist across days.
- **Angler's log**: species collection with counts and personal-best
  weights, plus a day-end tally of catches, coins and best fish.
- **Synthesized audio**: casts, splashes, nibbles, bite alarms, reel
  clicks, surges, snaps and catch fanfares — no audio files.
- **Reproducible days**: add `?seed=123` to the address; the same seed
  replays the same cove.

## Build / hand in

Requires Node 22 (standard library only, nothing to install):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/fishing-out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the vendored make.fun library. To just play,
serve the folder statically or open `game/index.html` directly.

## Layout

```
game/
  index.html        page, HUD, catch card / log / shop / day panels
  src/
    main.js         game state machine: aim → cast → bite → reel → catch
    render.js       Canvas scene: sky, hills, water, dock, angler, gauge
    world.js        fish shadows, species roll, particles, moths
    data.js         species, shop items, daily quests
    input.js        unified mouse + keyboard actions
    audio.js        WebAudio-synthesized sound effects
    random.js       seeded PRNG (?seed=)
main.ts             copies game/ + screenshots/, writes dossier.json
vendor/
  makefun-game.ts   vendored make.fun dossier library (unchanged)
screenshots/        1-reel.jpg (cover), 2-cast.jpg, 3-log.jpg, 4-shop.jpg
```

## License

MIT — see [LICENSE](LICENSE).
