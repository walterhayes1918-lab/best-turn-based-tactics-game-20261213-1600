// Ablation: greedy hero policy plays all 6 battles using the shipped game code.
// Run: node ablation.mjs          (pushing on)
//      node ablation.mjs '?nopush' (pushing removed)
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./game/index.html', import.meta.url).pathname, 'utf8');
let js = html.match(/<script>([\s\S]*)<\/script>/)[1];
// test-only hook appended in memory, never shipped
js += `\n;globalThis.__T = { get G(){return G}, heroes, foes, attackTargets, reachable, heroAttack, endTurn,
  select, heartsLeft, startBattle, get busy(){return busy}, get campaign(){return campaign} };`;
const ctxStub = new Proxy({}, { get: (t, p) => p === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
function el() { return { style: {}, classList: { add() {}, remove() {} }, addEventListener() {},
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 768, height: 640 }),
  width: 384, height: 320, textContent: '', innerHTML: '', disabled: false, onclick: null }; }
const els = {};
globalThis.document = { getElementById: id => els[id] ??= el() };
globalThis.window = globalThis;
globalThis.location = { search: process.argv[2] || '' };
globalThis.performance = { now: () => Date.now() };
globalThis.requestAnimationFrame = () => {};
globalThis.addEventListener = () => {};
const _st=setTimeout; globalThis.setTimeout=(f,ms,...a)=>_st(f,Math.max(1,(ms||0)*0.04),...a);
eval(js);
const T = globalThis.__T;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitIdle() { for (let i = 0; i < 200 && (T.busy || T.G.phase !== 'player'); i++) await sleep(50); }
// greedy hero policy: move+attack whatever maximises foe hp lost / pond kills; else approach nearest foe
function hazard(h, f) {
  const dx = Math.sign(f.x - h.x), dy = Math.sign(f.y - h.y);
  const nx = f.x + dx, ny = f.y + dy;
  const terr = T.G.terrain[ny]?.[nx];
  let s = 0;
  if (terr === '~') s += 10; if (terr === 'R' || terr === 'T' || terr === 'H') s += 4;
  if (T.foes().some(o => o !== f && o.x === nx && o.y === ny)) s += 6;
  if (f.intent && f.intent.tx !== null) s += 3; // breaking a telegraph
  return s;
}
async function playBattle() {
  for (let turn = 0; turn < 12 && !T.G.over; turn++) {
    for (const h of T.heroes()) {
      if (T.G.over) break;
      T.select(h);
      let targets = T.attackTargets(h);
      if (!targets.length && !h.moved) {
        const reach = [...T.reachable(h).keys()].map(k => k.split(',').map(Number));
        let best = null;
        for (const [x, y] of reach) {
          const ox = h.x, oy = h.y; h.x = x; h.y = y;
          const ts = T.attackTargets(h);
          const near = Math.min(...T.foes().map(f => Math.abs(f.x - x) + Math.abs(f.y - y)), 99);
          const score = ts.length * 100 + ts.reduce((a,t)=>a+hazard(h,t)*8,0) - near;
          h.x = ox; h.y = oy;
          if (!best || score > best.score) best = { x, y, score };
        }
        if (best) { h.x = best.x; h.y = best.y; h.px = best.x; h.py = best.y; h.moved = true; }
        targets = T.attackTargets(h);
      }
      if (targets.length && !h.acted) {
        // prefer target whose push line hits pond/rock/friend
        const t = targets.sort((a, b) => hazard(h,b)-hazard(h,a) || a.hp-b.hp)[0];
        T.heroAttack(h, t); await waitIdle();
      }
    }
    if (T.G.over) break;
    T.endTurn(); await waitIdle();
  }
  return { won: T.G.won, hearts: T.heartsLeft(), turn: T.G.turn, foesLeft: T.foes().length,
           heroesAlive: T.heroes().length };
}
let wins = 0; const rows = [];
for (let b = 0; b < 6; b++) {
  T.startBattle(b, false);
  const r = await playBattle();
  rows.push(`battle ${b + 1}: ${r.won ? 'WON' : 'lost'} hearts=${r.hearts} turn=${r.turn} foesLeft=${r.foesLeft} heroes=${r.heroesAlive}`);
  if (r.won) wins++;
}
console.log(rows.join('\n'));
console.log(`RESULT wins=${wins}/6 score=${T.campaign.score} chains=${T.campaign.chains}`);
