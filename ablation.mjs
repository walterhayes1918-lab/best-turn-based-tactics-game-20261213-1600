// Ablation: is PUSH the deciding rule? Greedy auto-player clears all 3 battles
// with push on vs push off (attacks deal damage but nothing ever moves).
import { simulate } from './game/logic.js';
for (const push of [true, false]) {
  let wins = 0, turns = 0, score = 0;
  for (let i = 0; i < 3; i++) {
    const r = simulate(i, { push });
    wins += r.win ? 1 : 0; turns += r.turns; score += r.score;
    console.log(`push=${push} battle${i + 1}: win=${r.win} turns=${r.turns} score=${r.score}`);
  }
  console.log(`TOTAL push=${push}: ${wins}/3 battles in ${turns} turns, score ${score}`);
}
