import test from 'node:test';
import assert from 'node:assert/strict';
import { Round, dist } from '../src/game/sim.js';
import { daily, levels } from '../src/levels/maps.js';
test('UTC date and wave seed reproduce layout', () => {
  const make = () => new Round(undefined, daily('2026-12-17', 4));
  assert.deepEqual(make().items, make().items);
  assert.notDeepEqual(make().map, daily('2026-12-18', 4));
});
test('gulp grows, spit costs size, fuel chains', () => {
  let g = new Round();
  for (let i = 0; i < 30; i++) g.step(1 / 60, {
    x: 0,
    z: -1
  });
  let r = g.r;
  assert(r > 1);
  g.fire();
  assert(g.r < r);
  g.target(3, 7, 'fuel', 1);
  g.hit(g.targets.find(a => a.kind === 'fuel'), {});
  assert.equal(g.broken, 1);
  assert.equal(g.targets.length, 1);
});
test('shield and boss protection', () => {
  let g = new Round(undefined, levels[4]),
    tower = g.targets[0];
  g.hit(tower, {});
  g.hit(tower, {});
  assert.equal(tower.hp, 1);
  let boss = new Round(undefined, levels[3]),
    bot = boss.targets.at(-1);
  boss.hit(bot, {
    kind: 'sweet'
  });
  assert.equal(bot.hp, 5);
  for (let i = 0; i < 5; i++) boss.hit(bot, {
    kind: 'heavy'
  });
  assert(boss.won);
});
// A basic player uses the movement and fire inputs only, with no upgrades.
for (let m of levels) test(m.name, () => {
  const g = new Round(undefined, m);
  for (let i = 0; i < 60 * m.time && !g.won && g.time > 0; i++) {
    let heavy = g.ammo.some(a => a.kind === 'heavy');
    let targets = g.targets.filter(a => a.kind === 'tower' || a.kind === 'bot');
    let attack = targets.length && (m.boss ? heavy : g.ammo.length);
    let choices = attack ? targets : g.items.filter(o => m.boss ? o.kind === 'heavy' : targets.length ? o.r < g.r : o.kind === 'chunk');
    let o = choices.sort((a, b) => dist(a, g) - dist(b, g))[0];
    let x = 0,
      z = 0,
      fire = false;
    if (o) {
      let d = dist(g, o) || 1;
      x = (o.x - g.x) / d;
      z = (o.z - g.z) / d;
      fire = !!attack && d < 9;
      if (fire && d < 5) {
        x *= .1;
        z *= .1;
      }
      if (i % 240 > 190) {
        let tmp = x;
        x = z;
        z = -tmp;
        fire = false;
      }
    }
    g.step(1 / 60, {
      x,
      z,
      fire
    });
  }
  assert(g.won, m.name + ' remaining ' + g.targets.length + ' chunks ' + g.chunks);
});
