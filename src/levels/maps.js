// Coordinates are [x,z]. Negative z is up.
export const worlds = [{
  name: 'Candy Town',
  floor: '#74e5bd',
  tile: '#91efc4',
  road: '#ffa8c7',
  edge: '#fff4dd',
  colors: ['#ff4278', '#ac5bff', '#ff9a22', '#00bbed']
}, {
  name: 'Desert Ruins',
  floor: '#ffbc60',
  tile: '#ffd478',
  road: '#ff995a',
  edge: '#ffe5a2',
  colors: ['#00bba9', '#ff6235', '#7353ec', '#e43474']
}, {
  name: 'Space Station',
  floor: '#81baff',
  tile: '#a0cdff',
  road: '#9078ff',
  edge: '#ddffff',
  colors: ['#ff596a', '#8043f8', '#ffc319', '#00dba0']
}];
function map(name, time, goal, towers, fuel = [], lanes = [], zones = [], boss = false) {
  return {
    name,
    time,
    goal,
    towers,
    fuel,
    lanes,
    zones,
    boss
  };
}
export const levels = [
  map('First Bite', 60, 4, [[0, -6], [6, 3]], [[3, 3]]),
  map('Taffy Traffic', 70, 8, [[-5, -4], [5, -4], [0, 7]], [[2, -4]], [2]),
  map('Sugar Rush', 80, 12, [[0, -9], [9, 0], [0, 9], [-9, 0]], [[0, -5], [0, 5], [5, 0]], [-3, 3]),
  map('Chef Chomp', 90, 0, [], [], [4], [], true),
  map('Sun Gate', 75, 6, [[-4, -5], [4, -5]], [[0, -5]]),
  map('Gold Trail', 85, 10, [[-8, 0], [0, -8], [8, 0]], [[4, 0], [0, -4], [-4, 0]], [5]),
  map('Mirage Maze', 105, 14, [[-6, -6], [6, -6], [-6, 6], [6, 6]], [[2, 6], [-2, 6], [6, -2], [6, 2]], [-2]),
  map('Pharaoh Byte', 100, 0, [], [], [2, 8], [], true),
  map('Lunar Lift', 80, 10, [[0, -7], [7, 4], [-7, 4]], [[3, -7]], [], [[0, -4], [5, 2]]),
  map('Orbital Loop', 95, 14, [[-8, -5], [8, -5], [8, 5], [-8, 5]], [[8, -1], [8, 2]], [-2], [[-6, -3], [6, 3]]),
  map('Nova Chain', 110, 20, [[-9, -8], [0, -8], [9, -8], [-6, 7], [6, 7]], [[4, -8], [-4, -8], [2, 7], [-2, 7]], [-3, 3], [[0, 6], [0, -6]]),
  map('Mega Munch', 120, 0, [], [], [3, -2], [[-5, 0], [5, 0]], true)
].map((m, i) => ({
  ...m,
  world: m.world ?? Math.min(worlds.length - 1, Math.floor(i / 4)),
  seed: 351 + i
}));
export function random(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
}
export function daily(date, wave) {
  let seed = Number(date.replaceAll('-', '')) + wave * 4091,
    r = random(seed),
    world = seed % 3;
  let n = 3 + Math.min(5, wave - 1),
    offset = r() * 6;
  let towers = Array.from({
    length: n
  }, (_, i) => {
    let a = offset + i * 2 * Math.PI / n,
      d = 6 + r() * 5;
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  return {
    ...map('Wave ' + wave, Math.max(60, 95 - wave * 3), n * 3, towers, [[4, 0], [-4, 0]], [2], world === 2 ? [[0, 0]] : []),
    seed,
    world
  };
}
export function populate(g, m) {
  let w = worlds[m.world],
    rng = random(m.seed);
  m.towers.forEach(([x, z], i) => g.target(x, z, 'tower', m.world === 1 ? 3 : m.world === 2 ? 2 : 1, w.colors[i % 4]));
  for (let [x, z] of m.fuel) g.target(x, z, 'fuel', 1, '#ff4333');
  for (let z of m.lanes) g.target(-11, z, 'cart', 1, '#ff6541');
  if (m.boss) {
    g.target(0, -8, 'bot', 5, w.colors[0]);
    for (let i = 0; i < 9; i++) {
      let a = i * 2 * Math.PI / 9;
      g.add(Math.sin(a) * 7, Math.cos(a) * 6 + 2, .77, 'heavy', '#ffc723');
    }
  }
  for (let z of [-2, -3.35, -4.45]) if (!m.boss) g.add(0, z, .35, 'sweet', w.colors[(-z * 3 | 0) % 4]);
  for (let i = 0; i < 77; i++) {
    let x = rng() * 27 - 13.5,
      z = rng() * 27 - 13.5,
      r = i % 8 === 0 ? 1.06 : .29 + rng() * .18;
    if (Math.hypot(x, z) < 2 || g.targets.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + .45) || g.items.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + .25)) continue;
    g.add(x, z, r, r > 1 ? 'tree' : 'sweet', w.colors[i % 4]);
  }
}
