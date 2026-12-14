// Sunpetal Push Parade — pure game logic (no DOM, no rendering).
// The deciding rule: every hero attack SHOVES its target. Bandits telegraph
// red intent tiles; shove a bandit and its attack whiffs — or lands on its
// own friends. Terrain inside the board is mechanically real: ponds splash,
// rocks and crates hurt, flowerbeds cushion.

export const W = 8;
export const H = 5;

export const HERO_DEFS = {
  knight: { kind: 'knight', name: 'Seraphine', title: 'Knight Captain', sprite: 'knight',
    hp: 12, move: 3, dmg: 2, push: 1, range: 1, weapon: 'Shield Shove', icon: '🛡' },
  archer: { kind: 'archer', name: 'Pip', title: 'Parade Archer', sprite: 'archer',
    hp: 8, move: 4, dmg: 2, push: 1, range: 3, weapon: 'Thumping Arrow', icon: '🏹' },
  mage: { kind: 'mage', name: 'Liora', title: 'Star Mage', sprite: 'mage',
    hp: 7, move: 3, dmg: 1, push: 2, range: 2, weapon: 'Comet Gust', icon: '✦' },
};

export const ENEMY_DEFS = {
  goblin: { kind: 'goblin', role: 'Melee raider', sprite: 'goblin', icon: '⚔',
    names: ['Skrit', 'Nib', 'Grib'], hp: 6, move: 3, dmg: 2, range: 1, pattern: 'melee' },
  brute: { kind: 'brute', role: 'Heavy bruiser', sprite: 'brute', icon: '🔨',
    names: ['Bram', 'Odo', 'Hurk'], hp: 11, move: 2, dmg: 3, range: 1, pattern: 'melee', heavy: true },
  sorceress: { kind: 'sorceress', role: 'Hex caster', sprite: 'sorceress', icon: '✧',
    names: ['Vex', 'Mora', 'Syl'], hp: 7, move: 2, dmg: 2, range: 3, pattern: 'cross' },
  crossbow: { kind: 'crossbow', role: 'Bolt sniper', sprite: 'crossbow', icon: '➶',
    names: ['Tobin', 'Rook', 'Fen'], hp: 7, move: 3, dmg: 2, range: 4, pattern: 'line' },
};

// terrain: pond | rock | crate | flower | debris (broken crate)
export const TERRAIN_INFO = {
  pond:   { label: 'Pond',      icon: '💧', blurb: 'Shoved in: +3 splash, stops wet' },
  rock:   { label: 'Rock',      icon: '🪨', blurb: 'Solid: crash +2' },
  crate:  { label: 'Crate',     icon: '📦', blurb: 'Solid: crash +1, then it breaks' },
  flower: { label: 'Flowerbed', icon: '🌸', blurb: 'Cushion: stops a shove, no crash' },
  debris: { label: 'Debris',    icon: '🪵', blurb: 'Broken crate — walkable' },
};

const B = (name, sub, terrain, enemies, heroes) => ({ name, sub, terrain, enemies, heroes });
export const BATTLES = [
  B('Market Morning', 'Two raiders slip between the stalls',
    [[4, 1, 'crate'], [4, 3, 'crate'], [3, 2, 'flower']],
    [['goblin', 6, 2], ['crossbow', 7, 1]],
    [[1, 1], [1, 3], [0, 2]]),
  B('Pondside Ambush', 'The whole gang, and the village pond',
    [[5, 2, 'pond'], [5, 3, 'pond'], [4, 0, 'rock'], [4, 4, 'crate'], [3, 2, 'flower']],
    [['goblin', 6, 1], ['brute', 6, 3], ['sorceress', 7, 0], ['crossbow', 7, 4]],
    [[1, 1], [1, 3], [0, 2]]),
  B('Crate Yard', 'Bram has been stacking the parade crates',
    [[4, 1, 'crate'], [4, 2, 'crate'], [4, 3, 'crate'], [6, 2, 'rock'], [3, 4, 'flower']],
    [['brute', 6, 1], ['goblin', 5, 4], ['crossbow', 7, 3]],
    [[1, 1], [1, 3], [0, 2]]),
  B('Flowerbed Brawl', 'Mind the petunias. Or don\u2019t — they cushion',
    [[4, 2, 'flower'], [5, 1, 'flower'], [5, 3, 'flower'], [6, 2, 'pond'], [3, 0, 'rock']],
    [['sorceress', 7, 1], ['crossbow', 7, 3], ['goblin', 6, 4], ['brute', 6, 0]],
    [[1, 1], [1, 3], [0, 2]]),
  B('Parade Finale', 'Every bandit in Sunpetal, one last shove',
    [[5, 2, 'pond'], [4, 0, 'rock'], [4, 4, 'crate'], [3, 2, 'flower'], [6, 0, 'crate']],
    [['goblin', 6, 1], ['brute', 6, 3], ['sorceress', 7, 2], ['crossbow', 7, 4], ['goblin', 7, 0]],
    [[1, 1], [1, 3], [0, 2]]),
];

export const UPGRADES = [
  { id: 'dmg', icon: '⚔', name: 'Sharper Parade', text: 'All heroes +1 damage on every hit.' },
  { id: 'heal', icon: '♥', name: 'Village Picnic', text: 'Heal everyone fully, +3 max HP.' },
  { id: 'push', icon: '💨', name: 'Bigger Shoves', text: 'All heroes +1 push and +1 move.' },
];

let uid = 1;
function makeUnit(def, side, x, y, name) {
  return {
    id: uid++, kind: def.kind, side, name: name || def.name, title: def.title || def.role,
    sprite: def.sprite, icon: def.icon, x, y,
    hp: def.hp, maxHp: def.hp, move: def.move, dmg: def.dmg,
    push: def.push || 0, range: def.range, heavy: !!def.heavy,
    pattern: def.pattern || null, weapon: def.weapon || def.role,
    moved: false, acted: false, intent: null, wet: false,
  };
}

export function createBattle(index, carry) {
  uid = 1;
  const spec = BATTLES[index];
  const terrain = {};
  for (const [x, y, t] of spec.terrain) terrain[x + ',' + y] = t;
  const heroKinds = ['knight', 'archer', 'mage'];
  const units = [];
  heroKinds.forEach((k, i) => {
    const u = makeUnit(HERO_DEFS[k], 'hero', spec.heroes[i][0], spec.heroes[i][1]);
    if (carry && carry[k]) {
      u.maxHp = carry[k].maxHp; u.hp = Math.min(carry[k].hp, u.maxHp);
      u.dmg = carry[k].dmg; u.push = carry[k].push; u.move = carry[k].move;
    }
    units.push(u);
  });
  const nameCount = {};
  for (const [kind, x, y] of spec.enemies) {
    const def = ENEMY_DEFS[kind];
    const n = nameCount[kind] = (nameCount[kind] || 0) + 1;
    units.push(makeUnit(def, 'enemy', x, y, def.names[(n - 1) % def.names.length]));
  }
  const state = {
    battleIndex: index, name: spec.name, sub: spec.sub, terrain, units,
    turn: 1, hearts: carry && carry.hearts != null ? carry.hearts : 3,
    score: carry && carry.score ? carry.score : 0,
    phase: 'player', over: null, // 'won' | 'lost'
  };
  telegraphAll(state);
  return state;
}

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
export const terrainAt = (s, x, y) => s.terrain[key(x, y)] || null;
export const isSolid = (t) => t === 'rock' || t === 'crate';
export const unitAt = (s, x, y) => s.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
export const alive = (s, side) => s.units.filter(u => u.hp > 0 && (!side || u.side === side));
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function cloneState(s) { return JSON.parse(JSON.stringify(s)); }

// ---- movement (BFS, solids and bodies block) ----
export function reachable(s, unit) {
  const seen = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cost >= unit.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y) || seen.has(key(x, y))) continue;
      if (isSolid(terrainAt(s, x, y))) continue;
      const occ = unitAt(s, x, y);
      if (occ && occ.id !== unit.id) continue;
      const node = { x, y, cost: cur.cost + 1, path: [...cur.path, { x, y }] };
      seen.set(key(x, y), node);
      queue.push(node);
    }
  }
  return seen;
}

// ---- damage / push resolution (mutates the state it is given) ----
function hurt(s, unit, dmg, events, cause) {
  if (unit.hp <= 0 || dmg <= 0) return;
  unit.hp -= dmg;
  events.push({ type: 'hurt', id: unit.id, name: unit.name, side: unit.side, dmg, cause, x: unit.x, y: unit.y, hpAfter: Math.max(0, unit.hp) });
  if (unit.side === 'enemy') s.score += dmg * 10;
  if (unit.hp <= 0) {
    events.push({ type: 'death', id: unit.id, name: unit.name, side: unit.side, x: unit.x, y: unit.y });
    if (unit.side === 'enemy') s.score += 100;
    unit.intent = null;
  }
}
function collisionDmg(unit, base) { return unit.heavy ? Math.max(0, base - 1) : base; }

// Slide `unit` up to `steps` tiles along dir. Returns true if it moved at all.
function slide(s, unit, dir, steps, events, depth) {
  let moved = false;
  for (let i = 0; i < steps && unit.hp > 0; i++) {
    const nx = unit.x + dir.x, ny = unit.y + dir.y;
    if (!inBoard(nx, ny)) {
      events.push({ type: 'crash', id: unit.id, name: unit.name, what: 'the parade fence', x: unit.x, y: unit.y, dir });
      hurt(s, unit, collisionDmg(unit, 2), events, 'wall');
      break;
    }
    const t = terrainAt(s, nx, ny);
    if (t === 'rock') {
      events.push({ type: 'crash', id: unit.id, name: unit.name, what: 'a rock', x: nx, y: ny, dir });
      hurt(s, unit, collisionDmg(unit, 2), events, 'rock');
      break;
    }
    if (t === 'crate') {
      events.push({ type: 'crash', id: unit.id, name: unit.name, what: 'a crate', x: nx, y: ny, dir });
      hurt(s, unit, collisionDmg(unit, 1), events, 'crate');
      s.terrain[key(nx, ny)] = 'debris';
      events.push({ type: 'break', x: nx, y: ny });
      s.score += 15;
      break;
    }
    const other = unitAt(s, nx, ny);
    if (other) {
      events.push({ type: 'bump', a: unit.id, b: other.id, aName: unit.name, bName: other.name, x: nx, y: ny, dir, depth });
      hurt(s, unit, collisionDmg(unit, 1), events, 'collision');
      hurt(s, other, collisionDmg(other, 1), events, 'collision');
      if (other.hp > 0 && depth < 6) slide(s, other, dir, 1, events, depth + 1);
      if (unit.hp > 0 && !unitAt(s, nx, ny)) {
        events.push({ type: 'slide', id: unit.id, from: { x: unit.x, y: unit.y }, to: { x: nx, y: ny }, dir, depth });
        unit.x = nx; unit.y = ny; moved = true;
        unit.wet = terrainAt(s, nx, ny) === 'pond';
        if (unit.wet) { events.push({ type: 'splash', id: unit.id, name: unit.name, x: nx, y: ny }); hurt(s, unit, 3, events, 'pond'); break; }
        if (terrainAt(s, nx, ny) === 'flower') { events.push({ type: 'cushion', id: unit.id, name: unit.name, x: nx, y: ny }); break; }
      } else break;
      continue;
    }
    events.push({ type: 'slide', id: unit.id, from: { x: unit.x, y: unit.y }, to: { x: nx, y: ny }, dir, depth });
    unit.x = nx; unit.y = ny; moved = true;
    if (t === 'pond') {
      unit.wet = true;
      events.push({ type: 'splash', id: unit.id, name: unit.name, x: nx, y: ny });
      hurt(s, unit, 3, events, 'pond');
      break;
    }
    unit.wet = false;
    if (t === 'flower') {
      events.push({ type: 'cushion', id: unit.id, name: unit.name, x: nx, y: ny });
      break;
    }
  }
  return moved;
}

export function pushDir(attacker, target) {
  const dx = target.x - attacker.x, dy = target.y - attacker.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: Math.sign(dx) || 1, y: 0 };
  return { x: 0, y: Math.sign(dy) || 1 };
}

export function canAttack(s, attacker, target) {
  if (attacker.hp <= 0 || target.hp <= 0 || attacker.side === target.side) return false;
  const d = dist(attacker, target);
  if (d < 1 || d > attacker.range) return false;
  if (attacker.kind === 'crossbow') return attacker.x === target.x || attacker.y === target.y;
  return true;
}

// Dry-run an attack on a clone: full chain outcome, no mutation of `s`.
export function previewAttack(s, attackerId, targetId, opts = {}) {
  const sim = cloneState(s);
  const atk = sim.units.find(u => u.id === attackerId);
  const tgt = sim.units.find(u => u.id === targetId);
  const events = [];
  const dir = pushDir(atk, tgt);
  const push = opts.push === false ? 0 : atk.push;
  events.push({ type: 'strike', id: atk.id, targetId: tgt.id, dir, x: tgt.x, y: tgt.y });
  hurt(sim, tgt, atk.dmg, events, 'attack');
  if (push > 0 && tgt.hp > 0) slide(sim, tgt, dir, push, events, 0);
  return { events, sim, dir };
}

// Apply an attack for real; returns the event list for animation.
export function applyAttack(s, attackerId, targetId, opts = {}) {
  const { events, sim } = previewAttack(s, attackerId, targetId, opts);
  s.units = sim.units; s.terrain = sim.terrain; s.score = sim.score;
  const atk = s.units.find(u => u.id === attackerId);
  if (atk) atk.acted = true;
  const chain = events.filter(e => e.type === 'bump' || e.type === 'splash' || e.type === 'crash').length;
  if (chain >= 2) s.score += 40 * (chain - 1);
  checkOver(s);
  return events;
}

export function previewText(s, attackerId, targetId) {
  const atk = s.units.find(u => u.id === attackerId);
  const tgt = s.units.find(u => u.id === targetId);
  const { events } = previewAttack(s, attackerId, targetId);
  const bits = [];
  for (const e of events) {
    if (e.type === 'bump') bits.push(`crashes into ${e.bName} (+1 each)`);
    if (e.type === 'splash') bits.push(`${e.name} lands in the pond (+3)`);
    if (e.type === 'crash') bits.push(`${e.name} slams ${e.what}`);
    if (e.type === 'cushion') bits.push(`${e.name} flops into the flowerbed — cushioned`);
    if (e.type === 'death' && e.side === 'enemy') bits.push(`${e.name} is out!`);
  }
  const total = events.filter(e => e.type === 'hurt' && e.side === 'enemy').reduce((a, e) => a + e.dmg, 0);
  const head = `Hit ${tgt.name} for ${atk.dmg} and shove ${atk.push}`;
  return bits.length ? `${head} → ${bits.join(', then ')}. Total ${total} damage!`
                     : `${head}. Hover a bandit to preview the whole chain.`;
}

// ---- enemy intents: telegraphed tiles, resolved after the player turn ----
function nearestHero(s, from) {
  const heroes = alive(s, 'hero');
  if (!heroes.length) return null;
  return heroes.reduce((best, h) => (dist(from, h) < dist(from, best) ? h : best), heroes[0]);
}

export function telegraph(s, enemy) {
  const hero = nearestHero(s, enemy);
  if (!hero || enemy.hp <= 0) { enemy.intent = null; return; }
  let tiles = [];
  if (enemy.pattern === 'melee') {
    // the adjacent tile closest to the nearest hero
    let best = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = enemy.x + dx, y = enemy.y + dy;
      if (!inBoard(x, y)) continue;
      const d = Math.abs(x - hero.x) + Math.abs(y - hero.y);
      if (!best || d < best.d) best = { x, y, d };
    }
    if (best) tiles = [{ x: best.x, y: best.y }];
  } else if (enemy.pattern === 'cross') {
    // a plus centred on the nearest hero (clamped into range of the caster)
    let cx = hero.x, cy = hero.y;
    while (Math.abs(cx - enemy.x) + Math.abs(cy - enemy.y) > enemy.range) {
      if (cx !== enemy.x) cx += Math.sign(enemy.x - cx);
      else cy += Math.sign(enemy.y - cy);
    }
    tiles = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }))
      .filter(t => inBoard(t.x, t.y));
  } else if (enemy.pattern === 'line') {
    // a straight bolt line along the dominant axis toward the nearest hero
    const dx = hero.x - enemy.x, dy = hero.y - enemy.y;
    const dir = Math.abs(dx) >= Math.abs(dy)
      ? { x: Math.sign(dx) || -1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    for (let i = 1; i <= enemy.range; i++) {
      const x = enemy.x + dir.x * i, y = enemy.y + dir.y * i;
      if (!inBoard(x, y)) break;
      tiles.push({ x, y });
    }
  }
  enemy.intent = { tiles, dmg: enemy.dmg, icon: enemy.icon };
}
export function telegraphAll(s) { for (const e of alive(s, 'enemy')) telegraph(s, e); }

// Predicted intent damage landing on a tile (for previews / greedy play).
export function intentDamageAt(s, x, y, exceptId) {
  let total = 0;
  for (const e of alive(s, 'enemy')) {
    if (!e.intent || e.id === exceptId) continue;
    if (e.intent.tiles.some(t => t.x === x && t.y === y)) total += e.intent.dmg;
  }
  return total;
}

function checkOver(s) {
  if (s.over) return;
  if (!alive(s, 'enemy').length) { s.over = 'won'; s.score += 250 + s.hearts * 50; }
  else if (!alive(s, 'hero').length || s.hearts <= 0) s.over = 'lost';
}

// Enemy phase: intents resolve (friendly fire counts), survivors advance
// toward the heroes, raiders who reach the village edge cost a heart,
// then everyone telegraphs anew. Returns animation events.
export function enemyPhase(s) {
  const events = [];
  for (const e of alive(s, 'enemy')) {
    if (!e.intent) continue;
    events.push({ type: 'intentFire', id: e.id, name: e.name, icon: e.icon, tiles: e.intent.tiles, dmg: e.intent.dmg });
    for (const t of e.intent.tiles) {
      const victim = unitAt(s, t.x, t.y);
      if (victim && victim.id !== e.id) hurt(s, victim, e.intent.dmg, events, 'intent');
    }
    e.intent = null;
    checkOver(s);
    if (s.over) return events;
  }
  for (const e of alive(s, 'enemy')) {
    const hero = nearestHero(s, e);
    if (!hero) break;
    const want = e.pattern === 'melee' ? 1 : e.pattern === 'cross' ? 3 : 3;
    const reach = reachable(s, e);
    let best = { x: e.x, y: e.y, path: [] };
    let bestScore = Math.abs(dist(e, hero) - want) * 2 + (e.x === 0 ? -3 : 0);
    for (const node of reach.values()) {
      let sc = Math.abs(Math.abs(node.x - hero.x) + Math.abs(node.y - hero.y) - want) * 2;
      if (e.pattern === 'line' && (node.x === hero.x || node.y === hero.y)) sc -= 1.5;
      if (node.x === 0) sc -= 3; // raiders love the village edge
      sc += node.cost * 0.01;
      if (sc < bestScore) { bestScore = sc; best = node; }
    }
    if (best.x !== e.x || best.y !== e.y) {
      events.push({ type: 'move', id: e.id, from: { x: e.x, y: e.y }, path: best.path, to: { x: best.x, y: best.y } });
      e.x = best.x; e.y = best.y;
      e.wet = terrainAt(s, e.x, e.y) === 'pond';
    }
    if (e.x === 0) {
      s.hearts -= 1;
      events.push({ type: 'raid', id: e.id, name: e.name, hearts: s.hearts, x: e.x, y: e.y });
      // the raider grabs a pie and scampers back to the east edge
      for (let x = W - 1; x >= 0; x--) {
        if (!unitAt(s, x, e.y) && !isSolid(terrainAt(s, x, e.y))) {
          events.push({ type: 'move', id: e.id, from: { x: e.x, y: e.y }, path: [{ x, y: e.y }], to: { x, y: e.y } });
          e.x = x; break;
        }
      }
      checkOver(s);
      if (s.over) return events;
    }
  }
  for (const h of alive(s, 'hero')) { h.moved = false; h.acted = false; }
  s.turn += 1;
  telegraphAll(s);
  checkOver(s);
  return events;
}

export function applyUpgrade(carry, id) {
  const next = JSON.parse(JSON.stringify(carry));
  for (const k of Object.keys(next)) {
    if (k === 'hearts' || k === 'score') continue;
    if (id === 'dmg') next[k].dmg += 1;
    if (id === 'heal') { next[k].maxHp += 3; next[k].hp = next[k].maxHp; }
    if (id === 'push') { next[k].push += 1; next[k].move += 1; }
  }
  return next;
}

export function carryFrom(s) {
  const carry = { hearts: s.hearts, score: s.score };
  for (const h of s.units.filter(u => u.side === 'hero')) {
    carry[h.kind] = { hp: Math.max(1, h.hp), maxHp: h.maxHp, dmg: h.dmg, push: h.push, move: h.move };
  }
  return carry;
}

// ---- greedy autoplay (ablation + headless verification) ----
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// One hero's best move+attack under the greedy policy. Mutates state.
function greedyHeroTurn(s, hero, push, rand) {
  if (hero.hp <= 0 || s.over) return;
  const reach = reachable(s, hero);
  let best = null;
  for (const node of reach.values()) {
    // evaluate from a clone where the hero stands on `node`
    const base = cloneState(s);
    const bh = base.units.find(u => u.id === hero.id);
    bh.x = node.x; bh.y = node.y;
    const danger = intentDamageAt(base, node.x, node.y);
    const options = [null, ...alive(base, 'enemy').filter(e => canAttack(base, bh, e))];
    for (const target of options) {
      let score = -danger * 3 + rand() * 0.4;
      // drift toward the action so idle heroes still close in
      const foes = alive(base, 'enemy');
      if (foes.length) score -= Math.min(...foes.map(e => Math.abs(e.x - node.x) + Math.abs(e.y - node.y))) * 0.35;
      if (target) {
        const { events } = previewAttack(base, bh.id, target.id, { push });
        for (const e of events) {
          if (e.type === 'hurt' && e.side === 'enemy') score += e.dmg * 3;
          if (e.type === 'hurt' && e.side === 'hero') score -= e.dmg * 4;
          if (e.type === 'death' && e.side === 'enemy') score += 25;
          if (e.type === 'bump' || e.type === 'splash' || e.type === 'crash') score += 4;
        }
      }
      if (!best || score > best.score) best = { score, node, targetId: target ? target.id : null };
    }
  }
  if (!best) return;
  hero.x = best.node.x; hero.y = best.node.y; hero.moved = true;
  hero.wet = terrainAt(s, hero.x, hero.y) === 'pond';
  if (best.targetId != null) {
    const target = s.units.find(u => u.id === best.targetId);
    if (target && target.hp > 0 && canAttack(s, hero, target)) applyAttack(s, hero.id, target.id, { push });
  }
  hero.acted = true;
}

export function simulate(battleIndex, opts = {}) {
  const push = opts.push !== false;
  const rand = mulberry((opts.seed || 0) * 7919 + battleIndex * 131 + 17);
  const s = createBattle(battleIndex, opts.carry || null);
  // small seed jitter: swap enemy rows so seeds are genuinely different games
  if (opts.seed) {
    const foes = alive(s, 'enemy');
    for (let i = foes.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      if (!isSolid(terrainAt(s, foes[i].x, foes[j].y)) && !isSolid(terrainAt(s, foes[j].x, foes[i].y))) {
        [foes[i].y, foes[j].y] = [foes[j].y, foes[i].y];
      }
    }
    // resolve any accidental overlaps by nudging down
    for (const e of foes) {
      let guard = 0;
      while (s.units.some(u => u !== e && u.hp > 0 && u.x === e.x && u.y === e.y) && guard++ < H) e.y = (e.y + 1) % H;
    }
    telegraphAll(s);
  }
  let guard = 0;
  while (!s.over && guard++ < 40) {
    for (const hero of alive(s, 'hero')) {
      greedyHeroTurn(s, hero, push, rand);
      if (s.over) break;
    }
    if (s.over) break;
    enemyPhase(s);
  }
  return {
    battle: s.name, won: s.over === 'won', turns: s.turn, hearts: s.hearts,
    heroesAlive: alive(s, 'hero').length, heroHp: alive(s, 'hero').reduce((a, h) => a + h.hp, 0),
    enemiesLeft: alive(s, 'enemy').length, score: s.score, state: s,
  };
}

// Full 5-battle run with a fixed upgrade path (for ?auto=1 verification).
export function simulateRun(opts = {}) {
  const push = opts.push !== false;
  let carry = null;
  const results = [];
  const path = ['push', 'dmg', 'heal', 'dmg'];
  for (let i = 0; i < BATTLES.length; i++) {
    const r = simulate(i, { push, seed: opts.seed || 0, carry });
    results.push({ battle: r.battle, won: r.won, turns: r.turns, hearts: r.hearts, heroHp: r.heroHp });
    if (!r.won) break;
    carry = carryFrom(r.state);
    if (i < path.length) carry = applyUpgrade(carry, path[i]);
  }
  return { results, wonAll: results.length === BATTLES.length && results.every(r => r.won) };
}
