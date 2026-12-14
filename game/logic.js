// Sunpetal Push Parade — pure tactics logic, shared by the game and the ablation sim.
// The deciding rule: every attack PUSHES. A shoved unit that hits another unit,
// a fence, a cottage or the pond takes collision damage and shoves the next one,
// so one good push can chain across the whole sunny board.
export const W = 8, H = 6;
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];

export function unitAt(units, x, y) {
  return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Resolve one push of `unit` in direction (dx,dy). Mutates units, returns events.
// opts.push=false is the ablation: attacks deal damage but nothing ever moves.
export function resolvePush(units, blocked, unit, dx, dy, opts = {}) {
  const events = [];
  if (opts.push === false) return events;
  const shove = (cur, depth) => {
    if (!cur || cur.hp <= 0 || depth > 10) return;
    const nx = cur.x + dx, ny = cur.y + dy;
    if (!inBoard(nx, ny)) {
      cur.hp -= 2; events.push({ t:'crash', id:cur.id, dmg:2, what:'edge', x:cur.x, y:cur.y });
      return;
    }
    const other = unitAt(units, nx, ny);
    if (other) {
      cur.hp -= 1; other.hp -= 1;
      events.push({ t:'crash', id:cur.id, dmg:1, what:'unit', x:nx, y:ny, other:other.id });
      events.push({ t:'hurt', id:other.id, dmg:1, x:nx, y:ny });
      shove(other, depth + 1); // the chain continues onward
      if (cur.hp > 0 && !unitAt(units, nx, ny) && !blocked.has(key(nx, ny))) {
        cur.x = nx; cur.y = ny;
        events.push({ t:'shove', id:cur.id, x:nx, y:ny });
      }
      return;
    }
    const kind = blocked.get(key(nx, ny));
    if (kind) {
      const dmg = kind === 'pond' ? 3 : 2;
      cur.hp -= dmg;
      events.push({ t:'crash', id:cur.id, dmg, what:kind, x:nx, y:ny });
      if (kind === 'pond' && cur.hp > 0) { cur.x = nx; cur.y = ny; events.push({ t:'splash', id:cur.id, x:nx, y:ny }); }
      return;
    }
    cur.x = nx; cur.y = ny;
    events.push({ t:'shove', id:cur.id, x:nx, y:ny });
  };
  shove(unit, 0);
  return events;
}

// One hero attack: direct damage, then the push (the deciding rule).
export function heroAttack(units, blocked, hero, target, opts = {}) {
  const events = [];
  target.hp -= hero.dmg;
  events.push({ t:'hurt', id:target.id, dmg:hero.dmg, x:target.x, y:target.y });
  const dx = Math.sign(target.x - hero.x), dy = Math.sign(target.y - hero.y);
  const step = Math.abs(target.x - hero.x) >= Math.abs(target.y - hero.y) ? [dx, 0] : [0, dy];
  if (target.hp > 0) events.push(...resolvePush(units, blocked, target, step[0], step[1], opts));
  return events;
}

export function reachable(units, blocked, unit) {
  const seen = new Map([[key(unit.x, unit.y), 0]]);
  const q = [[unit.x, unit.y, 0]];
  while (q.length) {
    const [x, y, d] = q.shift();
    if (d >= unit.move) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny) || seen.has(key(nx, ny))) continue;
      if (blocked.has(key(nx, ny)) || unitAt(units, nx, ny)) continue;
      seen.set(key(nx, ny), d + 1); q.push([nx, ny, d + 1]);
    }
  }
  seen.delete(key(unit.x, unit.y));
  return seen;
}

export const BATTLES = [
  { name:'Battle 1 · Market Morning', blocked:{'0,0':'cottage','1,0':'cottage','6,5':'pond','7,5':'pond','7,4':'pond','3,2':'fence'},
    heroes:[[1,4],[2,5],[0,3]], foes:[['brute',5,2],['goblin',6,3],['goblin',5,4]] },
  { name:'Battle 2 · Pondside Ambush', blocked:{'0,0':'cottage','1,0':'cottage','6,5':'pond','7,5':'pond','7,4':'pond','6,4':'pond','4,1':'fence','4,4':'fence'},
    heroes:[[1,3],[2,5],[0,2]], foes:[['brute',5,1],['sorceress',7,2],['goblin',5,3],['goblin',6,2]] },
  { name:'Battle 3 · The Grand Parade', blocked:{'0,0':'cottage','1,0':'cottage','6,5':'pond','7,5':'pond','7,4':'pond','3,0':'fence','3,5':'fence','5,2':'fence'},
    heroes:[[1,4],[2,5],[0,3]], foes:[['brute',5,2],['sorceress',7,1],['goblin',6,3],['brute',4,4],['goblin',5,5]] },
];
export const HERO_DEFS = [
  { id:'knight', name:'Seraphine', title:'Knight Captain', hp:12, dmg:2, move:3, range:1, skill:'Shield Shove — melee, pushes 1 (chains)' },
  { id:'archer', name:'Pip', title:'Parade Archer', hp:8, dmg:2, move:4, range:3, skill:'Thumping Arrow — range 3, pushes 1' },
  { id:'mage', name:'Liora', title:'Star Mage', hp:7, dmg:1, move:3, range:2, skill:'Gale Star — range 2, pushes 1, +1 collision' },
];
export const FOE_DEFS = {
  brute:{ name:'Bram', title:'Bandit Brute', hp:11, dmg:3, move:2, range:1 },
  goblin:{ name:'Skrit', title:'Trinket Goblin', hp:6, dmg:2, move:3, range:1 },
  sorceress:{ name:'Vespera', title:'Dusk Sorceress', hp:9, dmg:3, move:2, range:2 },
};

export function makeBattle(i, heroState) {
  const b = BATTLES[i];
  const blocked = new Map(Object.entries(b.blocked));
  const units = [];
  HERO_DEFS.forEach((d, j) => {
    const s = heroState?.[d.id] || {};
    units.push({ ...d, side:'hero', x:b.heroes[j][0], y:b.heroes[j][1],
      maxhp:d.hp + (s.bonusHp || 0), hp:d.hp + (s.bonusHp || 0),
      dmg:d.dmg + (s.bonusDmg || 0), move:d.move + (s.bonusMove || 0), acted:false, moved:false });
  });
  b.foes.forEach(([kind, x, y], j) => {
    const d = FOE_DEFS[kind];
    units.push({ ...d, id:kind + j, kind, side:'foe', x, y, maxhp:d.hp, acted:false, moved:false, intent:null });
  });
  return { units, blocked, name:b.name };
}

// Enemy intent: telegraphed at turn start, fixed tile+direction (perfect information).
export function planIntents(units, blocked) {
  for (const f of units.filter(u => u.side === 'foe' && u.hp > 0)) {
    const heroes = units.filter(u => u.side === 'hero' && u.hp > 0);
    heroes.sort((a, b) => (Math.abs(a.x-f.x)+Math.abs(a.y-f.y)) - (Math.abs(b.x-f.x)+Math.abs(b.y-f.y)));
    const t = heroes[0]; if (!t) { f.intent = null; continue; }
    const dx = Math.sign(t.x - f.x), dy = Math.sign(t.y - f.y);
    const step = Math.abs(t.x-f.x) >= Math.abs(t.y-f.y) ? [dx,0] : [0,dy];
    // walk up to `move` toward the hero, then strike the next tile
    let x = f.x, y = f.y;
    for (let s = 0; s < f.move; s++) {
      const nx = x + step[0], ny = y + step[1];
      if (!inBoard(nx,ny) || blocked.has(key(nx,ny)) || unitAt(units,nx,ny)) break;
      if (nx === t.x && ny === t.y) break;
      x = nx; y = ny;
    }
    f.intent = { moveTo:[x,y], tx:x + step[0]*f.range, ty:y + step[1]*f.range, dmg:f.dmg, dir:step };
  }
}

// Greedy auto-player for the ablation: heroes attack the foe whose push-chain
// hurts most; foes execute intents. Returns {win, turns, score}.
export function simulate(battleIdx, opts = {}) {
  const { units, blocked } = makeBattle(battleIdx);
  let turns = 0, score = 0;
  while (turns++ < 14) {
    planIntents(units, blocked);
    for (const h of units.filter(u => u.side === 'hero' && u.hp > 0)) {
      // try every reachable tile + every foe in range, pick best foe-hp removed
      let best = null;
      const spots = [[h.x,h.y], ...[...reachable(units, blocked, h).keys()].map(k => k.split(',').map(Number))];
      for (const [sx,sy] of spots) {
        for (const f of units.filter(u => u.side==='foe' && u.hp>0)) {
          const dist = Math.abs(f.x-sx)+Math.abs(f.y-sy);
          if (dist === 0 || dist > h.range) continue;
          const clone = units.map(u => ({...u}));
          const ch = clone.find(u => u.id===h.id); ch.x=sx; ch.y=sy;
          const cf = clone.find(u => u.id===f.id);
          const before = clone.filter(u=>u.side==='foe').reduce((s,u)=>s+Math.max(0,u.hp),0)
                       - clone.filter(u=>u.side==='hero').reduce((s,u)=>s+Math.max(0,u.hp),0);
          heroAttack(clone, blocked, ch, cf, opts);
          const after = clone.filter(u=>u.side==='foe').reduce((s,u)=>s+Math.max(0,u.hp),0)
                      - clone.filter(u=>u.side==='hero').reduce((s,u)=>s+Math.max(0,u.hp),0);
          const gain = before - after;
          if (!best || gain > best.gain) best = { gain, sx, sy, fid:f.id };
        }
      }
      if (best) {
        h.x = best.sx; h.y = best.sy;
        const f = units.find(u => u.id === best.fid);
        if (f && f.hp > 0) { heroAttack(units, blocked, h, f, opts); score += best.gain * 10; }
      }
    }
    if (units.every(u => u.side !== 'foe' || u.hp <= 0)) return { win:true, turns, score:score + 500 };
    for (const f of units.filter(u => u.side==='foe' && u.hp>0)) {
      if (!f.intent) continue;
      const [mx,my] = f.intent.moveTo;
      if (!unitAt(units,mx,my) && !blocked.has(key(mx,my))) { f.x=mx; f.y=my; }
      const victim = unitAt(units, f.intent.tx, f.intent.ty);
      if (victim && victim.side==='hero') victim.hp -= f.intent.dmg;
    }
    if (units.every(u => u.side !== 'hero' || u.hp <= 0)) return { win:false, turns, score };
  }
  return { win: units.every(u => u.side!=='foe' || u.hp<=0), turns, score };
}
