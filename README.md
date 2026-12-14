# PIP'S PUSH PARADE

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

**A sunny turn-based tactics game about shoving goblins into ponds.**

The goblins of Sunnybrook have one fatal flaw: they announce every attack.
Red tiles show exactly where each goblin will strike and for how much — no
hidden information, no dice. Pip the Shove Knight, Momo the Gust Archer and
Tilda the Parade Mage answer with the village's oldest martial art: shoving.
A push breaks a goblin's aim. Ponds drown, rocks bonk, friends collide, and
chains score big while the crowd goes mild-to-wild.

## How to play

- **Goal:** survive each lane's turns (or clear every goblin) across 6 battles
  while the cottage hearts hold. Lose every heart — or all three heroes — and
  the parade disperses.
- **Click a hero**, walk on the blue tiles, then click a glowing goblin to
  shove it. Pip shoves adjacent foes for 2; Momo's gust arrow pushes down a
  straight line at range 4; Tilda's confetti burst pushes every adjacent foe
  directly away from her.
- **Red tiles + arrows** are the goblins' telegraphed strikes. Move the
  target, block the line, or shove the goblin so its aim lands on grass —
  or on its best friend.
- Between battles, pick one village gift: a heavier shield, breezier boots,
  or a taller hat.
- Keys: **Space** end turn, **1/2/3** pick hero, **U** undo move. Undo,
  restart and sound toggles are on the panel.

## Run it

Open `game/index.html` in a desktop browser — no build step, no network.
`node main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` via the kit's `vendor/makefun-game.ts`.

## Design notes

Perfect-information 8×8 push tactics in the Into the Breach tradition —
telegraphed attacks, positioning over damage, survive-the-turns with a
village grid to protect — wearing a bright, chunky pixel-sprite village in
the Wargroove/Advance Wars spirit. All sprites are hand-authored pixel maps
on one integer grid (base 384×320, nearest-neighbour ×2). Removing pushing
(`?nopush`) collapses the design: telegraphs can no longer be broken by
repositioning and ponds, rocks and chains stop mattering — see the ablation
notes in `design/knowledge.json`.

MIT licensed. Built for the make.fun turn-based tactics bounty.
