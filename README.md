[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# 🌻 Sunpetal Push Parade

Bandits are raiding the village fête — and in Sunpetal, **every hero attack shoves**.
This is a sunny, painterly turn-based tactics game in the *Into the Breach* mould:
bandits telegraph exactly which red tiles they will strike, and your job is not
just to damage them, but to **shove them out of position** — into each other, into
the pond, into rocks and crates — so their attacks whiff, or land on their own friends.

## The deciding rule

- 🔴 **Red tiles are intents.** Each bandit marks the tiles it will hit after your
  turn, with a role icon + damage badge (⚔ melee, 🔨 heavy, ✧ hex cross, ➶ bolt line).
  Whoever stands there takes the hit — hero, bandit, anyone.
- 💨 **Every hit pushes.** Seraphine's shield shove, Pip's thumping arrows and
  Liora's comet gust (push 2!) slide the target away from the attacker. Pushed
  bandits chain into whoever is behind them: collision damage to both, and the
  chain keeps rolling.
- 🏠 **Guard the village.** A bandit that ends its move on the west edge steals a
  village heart. Lose all three hearts — or all three heroes — and the fête is ruined.

## Terrain is a weapon

The board is melted into the painted field, and everything inside it is mechanically real:

| Terrain | What a shove does |
|---|---|
| 💧 Pond | +3 splash damage, the bandit stops there, dripping wet |
| 🪨 Rock | Solid — crash for +2 |
| 📦 Crate | Solid — crash for +1, then it breaks into walkable debris |
| 🌸 Flowerbed | A cushion — the shove stops, no crash damage, chain ends |
| 🧱 Parade fence (board edge) | Crash for +2 |

Hover any bandit and the game previews the **whole chain** — arrows, predicted
damage numbers, and a plain-English summary ("Hit Skrit for 1 and shove 2 →
crashes into Tobin (+1 each), then Tobin slams the parade fence. Total 5 damage!").

## Five battles, four bandit types

1. **Market Morning** — crates and a flowerbed between the stalls.
2. **Pondside Ambush** — the whole gang, and the village pond.
3. **Crate Yard** — Bram has been stacking the parade crates. Break them with bandits.
4. **Flowerbed Brawl** — mind the petunias. Or don't; they cushion.
5. **Parade Finale** — every bandit in Sunpetal, one last shove.

Between battles, pick one of three parade upgrades: **Sharper Parade** (+1 damage),
**Village Picnic** (heal + max HP), or **Bigger Shoves** (+1 push and move).

The bandits each fight differently: **Skrit** the goblin raider (melee), **Bram**
the heavy bruiser (🔨 3 damage, shrugs off 1 collision damage — see his HEAVY tag),
**Vex** the hex caster (telegraphs a plus-shaped curse), and **Tobin** the crossbow
bandit (a 4-tile straight bolt line). Your heroes: **Seraphine** the knight captain,
**Pip** the parade archer (move 4, range 3), and **Liora** the star mage (push 2).

## How to play

Click a hero, click a glowing tile to move, click a bandit in range to attack.
**Tab** cycles heroes, **U** undoes, **Space** ends the turn. Units breathe, lunge,
tilt and splash with dust, petals and spark particles; damage numbers and chain
arrows show exactly what your shove did. Sound is synthesized WebAudio — no audio files.

## Ablation: does pushing actually decide games?

`node ablation.mjs` — greedy autoplay, 8 seeds × 5 battles, hero attacks with
push ON vs the same attacks dealing damage only (push OFF):

```
battle                 push ON          push OFF
Market Morning         8/8 wins 3.6t    8/8 wins 4.8t
Pondside Ambush        8/8 wins 5.9t    8/8 wins 8.5t
Crate Yard             8/8 wins 6.3t    8/8 wins 7.9t
Flowerbed Brawl        8/8 wins 6.1t    8/8 wins 7.9t
Parade Finale          8/8 wins 7.5t    8/8 wins 9.5t

TOTAL  push ON : 40/40 wins, 5.88 avg turns, 20.0 avg hero HP left
TOTAL  push OFF: 40/40 wins, 7.70 avg turns, 19.5 avg hero HP left
```

Pushing clears every battle **24% faster** (1.83 turns saved per battle), and a
full five-battle run takes 21 turns with shoves vs 29 without. The shove is not
decoration — it is the fastest way through every fight, and the only way to make
bandits hurt each other.

## Tech

Pure logic in `game/logic.js` (battle data, BFS movement, full chain preview,
enemy intents, greedy autoplay), canvas + DOM HUD in `game/index.html`, no
dependencies. Deterministic screenshot states via `?shot=title|battle|chain|upgrade`;
`?auto=1` autoplays a full run and reports into the document title.

## Screenshots

- `screenshots/01-title.jpg` — the parade assembles
- `screenshots/02-battle.jpg` — Pondside Ambush, chain preview live
- `screenshots/03-chain.jpg` — mid-chain: Skrit slams Tobin into the fence
- `screenshots/04-upgrade.jpg` — choose a parade upgrade

MIT — see `LICENSE`.
