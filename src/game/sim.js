import { populate, levels } from '../levels/maps.js';
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (v, n, m) => Math.max(n, Math.min(m, v));
// The robot's exposed core sits on the front of its shell.
const aim = a => a.kind === 'bot' ? {
  x: a.x,
  z: a.z + 1.45
} : a;
export class Round {
  constructor(fx = () => {}, map = levels[0]) {
    this.fx = fx;
    this.combo = this.best = this.chain = this.shake = this.slow = this.pulse = 0;
    this.particles = Array.from({
      length: 112
    }, () => ({
      life: 0
    }));
    this.cursor = 0;
    Object.assign(this, {
      x: 0,
      z: 0,
      dx: 0,
      dz: -1,
      r: 1,
      zoom: 1,
      score: 0,
      items: [],
      ammo: [],
      speed: 0,
      magnet: 0,
      power: 0
    });
    this.targets = [];
    this.shots = [];
    this.cool = 0;
    this.broken = 0;
    this.map = map;
    this.time = map.time;
    this.chunks = 0;
    this.stun = 0;
    populate(this, map);
  }
  get won() {
    return !this.targets.some(a => ['tower', 'bot'].includes(a.kind)) && this.chunks >= this.map.goal;
  }
  get stars() {
    return 1 + Number(this.time > this.map.time * .4) + Number(this.best >= 6);
  }
  low(o) {
    return this.map.zones.some(([x, z]) => Math.hypot(o.x - x, o.z - z) < 3.6);
  }
  add(x, z, r, kind, color = '#ff4581') {
    let o = {
      x,
      z,
      r,
      kind,
      color,
      y: 0,
      fall: 0
    };
    this.items.push(o);
    return o;
  }
  burst(o, count) {
    for (let i = 0; i < count; i++) {
      let a = i * 2.4,
        p = this.particles[this.cursor++ % this.particles.length];
      Object.assign(p, {
        x: o.x,
        z: o.z,
        y: .3,
        vx: Math.cos(a) * 4,
        vz: Math.sin(a) * 4,
        vy: 2 + Math.random() * 6,
        color: [o.color, '#ffffff', '#ffe128'][i % 3],
        life: .35 + Math.random() * .35
      });
    }
  }
  gulp(o) {
    this.combo = this.chain > 0 ? this.combo + 1 : 1;
    this.chain = 2;
    this.best = Math.max(this.best, this.combo);
    this.pulse = 1;
    this.fx('gulp', Math.min(this.combo, 12), o);
    this.burst(o, 6);
    if (o.kind === 'chunk') this.chunks++;
    this.r = Math.min(2.8, this.r + .105 * o.r / this.r);
    this.score += 10;
    if (o.kind === 'heavy') this.ammo.push(o);else this.ammo.unshift(o);
  }
  target(x, z, kind, hp, color = '#ff5585') {
    this.targets.push({
      x,
      z,
      kind,
      hp,
      max: hp,
      color,
      r: kind === 'bot' ? 2 : kind === 'tower' ? 1.2 : .68,
      hit: 0
    });
  }
  fire() {
    if (!this.ammo.length || this.cool > 0) return;
    let o = this.ammo.pop(),
      dx = this.dx,
      dz = this.dz,
      best = .87;
    // Keep the shot in the movement cone, snapping to a nearby target.
    for (let a of this.targets) {
      if (a.kind === 'bot' && o.kind !== 'heavy') continue;
      let point = aim(a),
        d = dist(this, point) || .001,
        dot = ((a.x - this.x) * this.dx + (point.z - this.z) * this.dz) / d - .006 * d;
      if (dot > best && d < 13) {
        dx = (a.x - this.x) / d;
        dz = (point.z - this.z) / d;
        best = dot;
      }
    }
    this.fx('spit');
    this.shots.push({
      ...o,
      fall: 0,
      x: this.x,
      z: this.z,
      dx,
      dz,
      life: 0
    });
    this.r = Math.max(.8, this.r - .065);
    this.cool = .29;
  }
  hit(a, s) {
    if (!this.targets.includes(a)) return;
    if (a.kind === 'bot' && s.kind !== 'heavy') {
      this.fx('hit');
      return;
    }
    a.hit = .22;
    if (--a.hp > 0) {
      this.fx('hit');
      this.burst(a, 8);
      return;
    }
    this.burst(a, 29);
    this.shake = .29;
    this.slow = .19;
    this.fx('boom', 0, a);
    this.targets.splice(this.targets.indexOf(a), 1);
    this.score += 100;
    if (a.kind === 'tower') this.broken++;
    for (let i = 0; i < 9 && this.items.length < 154; i++) {
      let o = this.add(a.x, a.z, .32, 'chunk', i % 2 ? a.color : '#fff1ba'),
        angle = i * 2.4;
      Object.assign(o, {
        y: 1 + i * .23,
        vx: Math.cos(angle) * (2 + i % 3),
        vz: Math.sin(angle) * (2 + i % 3),
        vy: 2 + i % 4
      });
    }
    if (a.kind === 'fuel') for (let b of [...this.targets]) if (dist(a, b) < 4.6) this.hit(b, a);
  }
  physics(dt) {
    this.cool -= dt;
    this.stun -= dt;
    for (let a of this.targets) {
      a.hit = Math.max(0, a.hit - dt);
      if (a.kind === 'cart') {
        a.x += dt * 5;
        if (a.x > 15) a.x = -15;
        if (this.stun <= 0 && dist(a, this) < this.r + .43) {
          this.stun = 1.25;
          this.shake = .21;
          this.time -= 2;
          this.fx('hit', 0, a);
        }
      }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      let s = this.shots[i],
        d = dt * (17 + this.power * 3);
      s.life += d;
      s.x += d * s.dx;
      s.z += d * s.dz;
      s.y = .65 + Math.sin(s.life * .22) * .8;
      if (s.kind === 'heavy') s.y = Math.min(.95, s.life * .85);
      let a = this.targets.find(b => dist(aim(b), s) < (b.kind === 'bot' ? .82 : b.r + .29 + this.power * .12));
      if (a) this.hit(a, s);
      if (a || s.life > 14 + this.power * 2) {
        if (s.kind === 'heavy' && a?.kind !== 'bot') this.add(clamp(s.x, -13, 13), clamp(s.z, -13, 13), .77, 'heavy', s.color);
        this.shots.splice(i, 1);
      }
    }
    for (let o of this.items) if (o.y > 0) {
      o.vy -= dt * (this.low(o) ? 7 : 18);
      o.y = Math.max(0, o.y + dt * o.vy);
      o.x = clamp(o.x + dt * o.vx, -14, 14);
      o.z = clamp(o.z + dt * o.vz, -14, 14);
    }
  }
  step(dt, input) {
    this.time = Math.max(0, this.time - dt);
    this.slow -= dt;
    this.shake = Math.max(0, this.shake - dt);
    this.pulse = Math.max(0, this.pulse - dt * 4);
    this.chain -= dt;
    if (this.chain <= 0) this.combo = 0;
    if (this.slow > 0) dt *= .38;
    for (let p of this.particles) if (p.life > 0) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      p.vy -= dt * 16;
    }
    this.physics(dt);
    let {
        x,
        z
      } = input,
      n = Math.hypot(x, z);
    if (n) {
      this.dx = x / n;
      this.dz = z / n;
    }
    let d = dt * (6 + this.speed * .6) * (this.low(this) ? 1.35 : 1) * (this.stun > .95 ? .28 : 1) / Math.max(1, n);
    this.x = clamp(this.x + x * d, -14, 14);
    this.z = clamp(this.z + z * d, -14, 14);
    for (let a of this.targets) if (a.kind !== 'cart') {
      let gap = dist(this, a) || .001,
        limit = a.r + this.r * .84;
      if (gap < limit) {
        this.x += (this.x - a.x) * (limit / gap - 1);
        this.z += (this.z - a.z) * (limit / gap - 1);
      }
    }
    if (input.fire) this.fire();
    if (!this.ammo.length && !this.shots.length && !this.items.some(o => o.r < this.r)) {
      for (let i = 0; i < 8; i++) this.add(Math.sin(i * .785) * 6, Math.cos(i * .785) * 6, .36, 'sweet');
    }
    this.zoom += (this.r - this.zoom) * (1 - Math.exp(-dt * 3));
    for (let i = this.items.length - 1; i >= 0; i--) {
      let o = this.items[i],
        gap = dist(this, o);
      if (!o.fall && o.r >= this.r || o.y > .1) continue;
      if (!o.fall && gap < this.r + .35 + this.magnet * .32) o.fall = .001;
      if (!o.fall) continue;
      o.fall += dt * 3.8;
      o.x += (this.x - o.x) * Math.min(1, dt * 17);
      o.z += (this.z - o.z) * Math.min(1, dt * 17);
      if (o.fall >= 1) {
        this.items.splice(i, 1);
        this.gulp(o);
      }
    }
  }
}
