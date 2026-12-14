// Ablation: is the PUSH rule actually the deciding mechanic?
// Greedy autoplay plays every battle with hero attacks shoving (push ON)
// vs the same attacks dealing damage only (push OFF), 8 seeds per battle
// (seed jitter swaps enemy rows, so each seed is a genuinely different game).
import { simulate, simulateRun, BATTLES } from './game/logic.js';

const SEEDS = 8;
function run(push) {
  let wins = 0, turns = 0, heroHp = 0, hearts = 0, games = 0;
  const perBattle = [];
  for (let b = 0; b < BATTLES.length; b++) {
    let bw = 0, bt = 0;
    for (let seed = 0; seed < SEEDS; seed++) {
      const r = simulate(b, { push, seed });
      games++; wins += r.won ? 1 : 0; turns += r.turns;
      heroHp += r.heroHp; hearts += r.hearts;
      bw += r.won ? 1 : 0; bt += r.turns;
    }
    perBattle.push({ name: BATTLES[b].name, wins: bw, avgTurns: bt / SEEDS });
  }
  return { wins, games, avgTurns: turns / games, avgHeroHp: heroHp / games, avgHearts: hearts / games, perBattle };
}

const on = run(true);
const off = run(false);
console.log(`Sunpetal Push Parade — push ablation (${SEEDS} seeds x ${BATTLES.length} battles)`);
console.log('');
console.log('battle                 push ON          push OFF');
for (let i = 0; i < BATTLES.length; i++) {
  const a = on.perBattle[i], b = off.perBattle[i];
  console.log(
    a.name.padEnd(22),
    `${a.wins}/${SEEDS} wins ${a.avgTurns.toFixed(1)}t`.padEnd(17),
    `${b.wins}/${SEEDS} wins ${b.avgTurns.toFixed(1)}t`);
}
console.log('');
console.log(`TOTAL  push ON : ${on.wins}/${on.games} wins, ${on.avgTurns.toFixed(2)} avg turns, ${on.avgHeroHp.toFixed(1)} avg hero HP left, ${on.avgHearts.toFixed(2)} hearts`);
console.log(`TOTAL  push OFF: ${off.wins}/${off.games} wins, ${off.avgTurns.toFixed(2)} avg turns, ${off.avgHeroHp.toFixed(1)} avg hero HP left, ${off.avgHearts.toFixed(2)} hearts`);
console.log(`Push saves ${(off.avgTurns - on.avgTurns).toFixed(2)} turns per battle (${((1 - on.avgTurns / off.avgTurns) * 100).toFixed(0)}% faster) and ${on.wins - off.wins} extra wins.`);
const runOn = simulateRun({ push: true, seed: 0 });
const runOff = simulateRun({ push: false, seed: 0 });
console.log(`Full 5-battle run (seed 0): push ON wonAll=${runOn.wonAll} in ${runOn.results.reduce((a, r) => a + r.turns, 0)} turns; push OFF wonAll=${runOff.wonAll} in ${runOff.results.reduce((a, r) => a + r.turns, 0)} turns.`);
if (!runOn.wonAll || on.avgTurns >= off.avgTurns) {
  console.error('ABLATION FAILED: pushing must win the full run and clear battles faster.');
  process.exit(1);
}
