// Ablation for GRAVITY KNIGHTS: does the deciding rule decide games?
//
// Headless re-implementation of the board rules (same numbers as
// game/index.html): 3 heroes vs the 3 waves, greedy hero policy that
// uses intent information, foe policy identical to the game's planFoe.
// Variant A: full game (gravity pulse rotates S->W->N->E, knight push,
// spike damage). Variant B: gravity pulse removed (push/spikes remain
// but nothing ever slides). Variant C: gravity kept, push removed.
//
// Run: node ablation.mjs   (seeded, deterministic)
const COLS = 8, ROWS = 7;
const KINDS = {
  knight: { side: "hero", hp: 11, dmg: 3, move: 3, range: 1, push: true },
  archer: { side: "hero", hp: 7, dmg: 2, move: 4, range: 3 },
  mage: { side: "hero", hp: 7, dmg: 2, move: 3, range: 2, splash: true },
  husk: { side: "foe", hp: 5, dmg: 2, move: 3, range: 1 },
  spitter: { side: "foe", hp: 4, dmg: 2, move: 2, range: 2 },
  brute: { side: "foe", hp: 11, dmg: 3, move: 2, range: 1, heavy: true },
};
const WAVES = [
  { walls: [[3,2],[4,4],[6,1]], spikes: [[5,3],[2,5]],
    foes: [["husk",6,2],["husk",6,5],["husk",7,3]] },
  { walls: [[2,2],[5,2],[3,5],[6,5]], spikes: [[4,3],[1,4],[6,3]],
    foes: [["husk",7,1],["husk",7,5],["spitter",6,0],["spitter",6,6]] },
  { walls: [[3,1],[3,5],[5,3]], spikes: [[4,2],[4,4],[2,3],[6,3]],
    foes: [["brute",6,3],["husk",7,1],["husk",7,5],["spitter",7,3]] },
];
const DIRS = [[0,1],[-1,0],[0,-1],[1,0]];
const key = (x, y) => x + "," + y;
const inB = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const manh = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function runGame(seed, opts) {
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  let units = [], walls = new Set(), spikes = new Set(), rounds = 0, spikeDmg = 0;
  const at = (x, y) => units.find(u => u.hp > 0 && u.x === x && u.y === y);
  const blocked = (x, y, self) => !inB(x, y) || walls.has(key(x, y)) || (!!at(x, y) && at(x, y) !== self);
  function reachable(u) {
    const dist = new Map([[key(u.x, u.y), 0]]), q = [[u.x, u.y]];
    while (q.length) {
      const [x, y] = q.shift(), d = dist.get(key(x, y));
      if (d >= u.move) continue;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy;
        if (blocked(nx, ny, u) || dist.has(key(nx, ny))) continue;
        dist.set(key(nx, ny), d + 1); q.push([nx, ny]);
      }
    }
    return dist;
  }
  function hurt(u, dmg, spike) {
    if (u.hp <= 0) return;
    u.hp -= dmg; if (spike) spikeDmg += dmg;
  }
  function spikeCheck(u) { if (u.hp > 0 && spikes.has(key(u.x, u.y))) hurt(u, 2, true); }
  function slideDest(u, dir) {
    let cx = u.x, cy = u.y, steps = 0;
    const cap = KINDS[u.kind].heavy ? 1 : 99;
    while (steps < cap && !blocked(cx + dir[0], cy + dir[1], u)) { cx += dir[0]; cy += dir[1]; steps++; }
    return { x: cx, y: cy, steps };
  }
  for (let w = 0; w < 3; w++) {
    const wave = WAVES[w];
    walls = new Set(wave.walls.map(p => key(p[0], p[1])));
    spikes = new Set(wave.spikes.map(p => key(p[0], p[1])));
    const heroes = w === 0
      ? [["knight",1,3],["archer",0,1],["mage",0,5]].map(([k,x,y]) =>
          ({ kind: k, ...KINDS[k], x, y, hp: KINDS[k].hp }))
      : units.filter(u => u.side === "hero" && u.hp > 0);
    heroes.forEach((h, i) => {
      h.x = [1,0,0][i]; h.y = [3,1,5][i];
      if (w > 0) h.hp = Math.min(KINDS[h.kind].hp, h.hp + 3);
    });
    units = [...heroes, ...wave.foes.map(([k,x,y]) =>
      ({ kind: k, ...KINDS[k], x, y, hp: KINDS[k].hp }))];
    let grav = 0, guard = 0;
    while (units.some(u => u.side === "foe" && u.hp > 0) &&
           units.some(u => u.side === "hero" && u.hp > 0) && guard++ < 60) {
      rounds++;
      const dir = DIRS[grav];
      // heroes: greedy — attack best target in range after a move that
      // (with gravity on) avoids spike landings and lines up pushes.
      for (const h of units.filter(u => u.side === "hero" && u.hp > 0)) {
        const foes = units.filter(u => u.side === "foe" && u.hp > 0);
        if (!foes.length) break;
        let best = null;
        for (const k of reachable(h).keys()) {
          const [x, y] = k.split(",").map(Number);
          for (const f of foes) {
            if (Math.abs(x - f.x) + Math.abs(y - f.y) > h.range) continue;
            let score = h.dmg * 10 + (f.hp <= h.dmg ? 50 : 0);
            if (KINDS[h.kind].push && opts.push) {
              const nx = f.x + Math.sign(f.x - x), ny = f.y + Math.sign(f.y - y);
              if (spikes.has(key(nx, ny))) score += 25;
              else if (blocked(nx, ny, f)) score += 10;
            }
            if (opts.gravity) {
              const probe = { ...h, x, y };
              const dest = slideDest(probe, dir);
              if (spikes.has(key(dest.x, dest.y))) score -= 30;
            }
            if (spikes.has(k)) score -= 20;
            score += rnd() * 2;
            if (!best || score > best.score) best = { x, y, foe: f, score };
          }
        }
        if (best) {
          h.x = best.x; h.y = best.y; spikeCheck(h);
          const f = best.foe;
          hurt(f, h.dmg);
          if (KINDS[h.kind].splash)
            for (const o of units.filter(u => u.side === "foe" && u.hp > 0 && u !== f && manh(u, f) === 1)) hurt(o, 1);
          if (KINDS[h.kind].push && opts.push && f.hp > 0) {
            const nx = f.x + Math.sign(f.x - h.x), ny = f.y + Math.sign(f.y - h.y);
            if (!blocked(nx, ny, f)) { f.x = nx; f.y = ny; spikeCheck(f); }
            else hurt(f, 1);
          }
        } else {
          // advance toward nearest foe, gravity-aware
          const f = foes.sort((a, b) => manh(h, a) - manh(h, b))[0];
          let bd = 1e9, bp = null;
          for (const k of reachable(h).keys()) {
            const [x, y] = k.split(",").map(Number);
            let d = Math.abs(x - f.x) + Math.abs(y - f.y);
            if (opts.gravity && spikes.has(key(slideDest({ ...h, x, y }, dir).x,
                                              slideDest({ ...h, x, y }, dir).y))) d += 5;
            if (spikes.has(k)) d += 3;
            if (d < bd) { bd = d; bp = [x, y]; }
          }
          if (bp) { h.x = bp[0]; h.y = bp[1]; spikeCheck(h); }
        }
      }
      if (!units.some(u => u.side === "foe" && u.hp > 0)) break;
      // foes: same plan as the game
      for (const f of units.filter(u => u.side === "foe" && u.hp > 0)) {
        const heroesAlive = units.filter(u => u.side === "hero" && u.hp > 0);
        if (!heroesAlive.length) break;
        const target = heroesAlive.sort((a, b) => manh(f, a) - manh(f, b))[0];
        let bd = 1e9, bp = [f.x, f.y];
        for (const k of reachable(f).keys()) {
          const [x, y] = k.split(",").map(Number);
          const d = Math.abs(x - target.x) + Math.abs(y - target.y);
          const want = f.range > 1 ? Math.abs(d - f.range) : d;
          const sc = want * 10 + (spikes.has(k) ? 25 : 0);
          if (sc < bd) { bd = sc; bp = [x, y]; }
        }
        f.x = bp[0]; f.y = bp[1]; spikeCheck(f);
        if (f.hp > 0 && target.hp > 0 && manh(f, target) <= f.range && manh(f, target) > 0)
          hurt(target, f.dmg);
      }
      if (opts.gravity) {
        const order = units.filter(u => u.hp > 0)
          .sort((a, b) => (b.x * dir[0] + b.y * dir[1]) - (a.x * dir[0] + a.y * dir[1]));
        for (const u of order) {
          if (u.hp <= 0) continue;
          const dest = slideDest(u, dir);
          u.x = dest.x; u.y = dest.y; spikeCheck(u);
        }
        grav = (grav + 1) % 4;
      }
    }
    if (!units.some(u => u.side === "hero" && u.hp > 0))
      return { won: false, rounds, spikeDmg, hpLeft: 0 };
  }
  return { won: true, rounds, spikeDmg,
           hpLeft: units.filter(u => u.side === "hero").reduce((s, u) => s + Math.max(0, u.hp), 0) };
}
const N = 400;
for (const [label, opts] of [
  ["A full game (gravity + push) ", { gravity: true, push: true }],
  ["B gravity pulse REMOVED      ", { gravity: false, push: true }],
  ["C knight push REMOVED        ", { gravity: true, push: false }],
]) {
  let wins = 0, rounds = 0, hp = 0, spike = 0;
  for (let i = 0; i < N; i++) {
    const r = runGame(1000 + i * 37, opts);
    wins += r.won ? 1 : 0; rounds += r.rounds; hp += r.hpLeft; spike += r.spikeDmg;
  }
  console.log(label + " win " + (100 * wins / N).toFixed(1) + "%" +
    " · avg rounds " + (rounds / N).toFixed(1) +
    " · avg hero HP left " + (hp / N).toFixed(1) +
    " · avg spike damage dealt " + (spike / N).toFixed(1));
}
