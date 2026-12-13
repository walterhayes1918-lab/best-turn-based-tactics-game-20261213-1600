# GRAVITY KNIGHTS

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/walterhayes1918-lab/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game where **the battlefield itself takes a turn**.

Three heroes — a shield-knight who shoves foes, an archer, a splash mage —
face three waves of husks, spitters, and one very heavy Anchor. Every round
ends with a **gravity pulse**: gravity rotates clockwise (south → west →
north → east) and *every* unit slides until something stops it. Walls are
anchors. Spikes are weapons. Positioning is damage.

Nothing is hidden:

- **Enemy intent is telegraphed exactly** — red dashed tile, damage badge,
  and the foe's planned destination on hover.
- **Hovering a move previews the future** — path, then an orange ghost
  showing where gravity will carry that hero, spikes included.
- **Attacks preview consequences** — push direction, crush bonus, splash ring.

Clear all three waves. Heroes mend +3 HP between waves.

## Play

Open `game/index.html` in any browser — fully offline, no build step.

- Click a hero (or press 1–3), click a blue dot to move, click a red-ringed
  foe to attack, or press WAIT.
- SPACE / END TURN ends the round: foes act on their telegraphed intent,
  then gravity pulses.
- R restarts.

## Screenshots

`screenshots/` — title, hover/gravity preview, the gravity pulse itself,
and the Wave III Anchor fight with splash preview.

## Ablation

`ablation.mjs` simulates seeded battles with and without the gravity pulse
(and push-onto-spikes) to verify the deciding rule actually decides games:
`node ablation.mjs`.

MIT licensed. Built for the make.fun bounty
[best-turn-based-tactics-game-20261213-1600](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
