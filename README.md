# Sunpetal Push Parade

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A sunny, painterly turn-based tactics game. Bandits crashed the village parade —
and every attack **pushes**. Shove bandits into each other, the fences and the
pond; chain collisions for bonus damage; and because enemy intents are fully
telegraphed (red tiles show exactly where they will strike), a good push makes
their attack whiff on empty grass.

- 3 named heroes (Seraphine the knight, Pip the archer, Liora the star mage)
  with readable faces, clothing and weapons, on a hand-painted village battlefield
- Perfect-information enemy intents, push-chain preview arrows, undo, upgrades
  between 3 battles, village hearts, score, synthesized sound
- Pure logic in `game/logic.js`, shared with `ablation.mjs`: with push enabled a
  greedy auto-player clears all 3 battles in 15 turns; with push disabled it
  needs 24 — pushing is the deciding rule

Play: serve `game/` statically and open `index.html`. Mouse to play;
Tab = next hero, U = undo, Space = end turn. Fully offline, no dependencies.

MIT licensed.
