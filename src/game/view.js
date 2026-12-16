import { worlds, random } from '../levels/maps.js';
import * as T from 'three';
export class View {
  constructor(canvas) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false
    });
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 130);
    this.camera.position.set(0, 36, 26);
    this.camera.lookAt(0, 0, 0);
    let sun = new T.DirectionalLight(0xfff4dd, 2.05);
    sun.position.set(-7, 14, 4);
    this.scene.add(sun, new T.HemisphereLight(0xfffbff, 0xffd1f4, 1.91));
    this.scene.background = new T.Color('#60ddc9');
    this.batches = {};
    const shapes = {
      ball: new T.SphereGeometry(1, 16, 12),
      box: new T.BoxGeometry(),
      ring: new T.TorusGeometry(1, .11, 10, 52).rotateX(Math.PI / 2),
      disc: new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
      tube: new T.CylinderGeometry(1, 1, 1, 12)
    };
    let c = document.createElement('canvas');
    c.width = c.height = 96;
    let ctx = c.getContext('2d'),
      grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, '#fff9');
    grad.addColorStop(.6, '#fff5');
    grad.addColorStop(1, '#fff0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
    let shade = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      opacity: .55
    }), 800);
    shade.frustumCulled = false;
    this.batches.shade = shade;
    this.scene.add(shade);
    for (let [k, g] of Object.entries(shapes)) {
      let mat = k === 'disc' ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({
        roughness: .56
      });
      let m = new T.InstancedMesh(g, mat, 800);
      m.count = 0;
      m.frustumCulled = false;
      this.scene.add(m);
      this.batches[k] = m;
    }
    this.tmp = new T.Object3D();
    this.color = new T.Color();
    this.resize();
  }
  quality(ms) {
    this.frames = (this.frames || 0) + 1;
    this.sum = (this.sum || 0) + ms;
    if (this.frames < 60) return;
    const avg = this.sum / this.frames;
    this.frames = this.sum = 0;
    let q = this.q ?? 2;
    if (avg > 20) q = Math.max(0, q - 1);
    if (avg < 17 && q < 2) q++;
    if (q !== (this.q ?? 2)) {
      this.q = q;
      this.resize();
    }
  }
  resize() {
    this.gl.setPixelRatio(Math.min(devicePixelRatio, [.8, 1.25, 2][this.q ?? 2]));
    this.gl.setSize(innerWidth, innerHeight);
  }
  put(k, c, x, y, z, w, h = w, d = w, a = 0, b = 0, f = 0) {
    const m = this.batches[k],
      t = this.tmp;
    if (m.count >= 800) return;
    t.position.set(x, y, z);
    t.rotation.set(a, b, f);
    t.scale.set(w, h, d);
    t.updateMatrix();
    m.setMatrixAt(m.count, t.matrix);
    m.setColorAt(m.count++, this.color.set(c));
  }
  shadow(x, z, r) {
    if (this.q === 0 && r < 1) return;
    this.put('shade', '#32305a', x + r * .16, .017, z - r * .08, r * 1.45, 1, r * 1.2);
  }
  mouth(g, t) {
    let x = g.x,
      z = g.z,
      r = g.r * (1 + .09 * g.pulse + .024 * Math.sin(5 * t)),
      rim = g.combo >= 4 ? '#fff641' : '#10faff';
    if (g.skin === 'Rainbow') rim = new T.Color().setHSL(t * .4 % 1, 1, .55);else if (g.skin !== 'Mint') rim = {
      Lava: '#ff6421',
      Galaxy: '#ee54ff',
      Ghost: '#ffffff'
    }[g.skin] || rim;
    this.shadow(x, z, r * 1.16);
    this.put('shade', rim, x, .025, z, r * 1.72, 1, r * 1.72);
    this.put('disc', {
      Lava: '#761737',
      Galaxy: '#3421a3',
      Ghost: '#66a0da'
    }[g.skin] || '#211448', x, .04, z, r, 1, r);
    this.put('ring', '#5426bb', x, .07, z, r * 1.06, r * 1.5, r * 1.06);
    this.put('ring', rim, x, .15 * r, z, r);
    this.put('ring', '#ffffff', x, .17 * r, z, r * .916, r * .48, r * .916);
    this.put('ball', '#fd3778', x, .069 * r, z + r * .5, .53 * r, .054 * r, .31 * r);
    for (let side of [-1, 1]) {
      let e = x + side * r * .335,
        y = r * (.39 + .04 * Math.sin(t * 4 + side)),
        q = z - .64 * r;
      this.put('ball', '#ffffff', e, y, q, .325 * r, .4 * r, .31 * r);
      this.put('ball', '#211444', e + r * (g.dx * .095 - side * .035), y + .174 * r, q + r * (.198 + g.dz * .066), .168 * r);
      this.put('ball', '#ffffff', e - .05 * r + r * (g.dx * .095 - side * .035), y + .299 * r, q + r * (.275 + g.dz * .066), .058 * r);
    }
  }
  board(map) {
    this.map = map;
    this.world = map.world;
    const theme = worlds[map.world],
      rng = random(210);
    this.scene.background.set(theme.road);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1536;
    let c = canvas.getContext('2d');
    c.scale(48, 48);
    c.translate(16, 16);
    c.fillStyle = theme.floor;
    c.fillRect(-16, -16, 32, 32);
    for (let i = -16; i < 16; i += 2) for (let j = -16; j < 16; j += 2) {
      c.fillStyle = theme.tile;
      c.globalAlpha = (i + j) % 4 ? .44 : .14;
      c.beginPath();
      c.roundRect(i + .03, j + .03, 1.94, 1.94, .18);
      c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 3 ? '#ffffff4d' : '#00887122';
      c.fillRect(rng() * 32 - 16, rng() * 32 - 16, .09, .08);
    }
    function path(draw) {
      for (let [width, col, dash] of [[2.45, theme.edge, []], [2.2, theme.road, []], [.095, '#fffde6', [.5, .38]]]) {
        c.beginPath();
        draw();
        c.setLineDash(dash);
        c.lineWidth = width;
        c.strokeStyle = col;
        c.stroke();
      }
    }
    path(() => {
      c.moveTo(-7, -16);
      c.bezierCurveTo(-10, 2, 7, -1, 7, 16);
    });
    for (let z of map.lanes) path(() => {
      c.moveTo(-16, z);
      c.lineTo(16, z);
    });
    c.strokeStyle = theme.edge;
    c.lineWidth = .25;
    c.strokeRect(-14.8, -14.8, 29.6, 29.6);
    for (let [x, z] of map.zones) {
      c.beginPath();
      c.arc(x, z, 3.6, 0, 7);
      c.fillStyle = '#1ffaff99';
      c.fill();
      c.stroke();
    }
    let tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    if (this.floor) {
      this.floor.material.map.dispose();
      this.floor.material.map = tex;
    } else {
      this.floor = new T.Mesh(new T.PlaneGeometry(32, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
        map: tex
      }));
      this.scene.add(this.floor);
    }
  }
  tower(a, t) {
    let X = a.x,
      Z = a.z,
      C = a.color,
      P = (k, c, x, y, z, ...s) => this.put(k, c, X + x, y, Z + z, ...s);
    if (a.kind === 'bot') {
      let h = Math.sin(t * 3) * .11;
      this.shadow(X, Z, 2.8);
      P('box', C, 0, 2 + h, 0, 3.6, 3.3, 2.3);
      P('box', '#31245f', 0, 3 + h, .98, 3.15, 1.12, .6);
      P('tube', '#ffcd36', 0, 4.18 + h, 0, .1, 1, .1);
      P('ball', '#f6377e', 0, 4.74 + h, 0, .34);
      for (let s of [-1, 1]) {
        P('ball', '#47ffff', s * .69, 3 + h, 1.29, .22, .32, .18);
        P('box', '#554ab0', s * 2.14, 2 + h * s, 0, .75, 1.8, 1.1, 0, 0, .18 * s);
        P('ball', '#ffbf24', s * 2.33, 1 + h * s, 0, .66);
        P('box', '#483187', s, .42, 0, 1.26, .85, 1.8);
      }
      for (let i = 0; i < 3; i++) P('ball', i === 1 ? '#ff3158' : a.hit ? '#ffe641' : '#ffffff', 0, 1.6 + h, 1.28 + i * .16, .85 - i * .29, .85 - i * .29, .21);
      return;
    }
    if (a.kind === 'cart') {
      this.shadow(X, Z, 1);
      P('box', C, 0, .58, 0, 1.88, .69, 1);
      P('box', '#50dfff', -.17, 1, 0, .92, .54, .86);
      for (let s of [-1, 1]) P('ball', '#453876', s * .57, .3, .48, .31);
      return;
    }
    if (a.kind === 'fuel') {
      this.shadow(X, Z, .79);
      P('tube', C, 0, .68, 0, .61, 1.36, .61);
      for (let y of [.17, 1.18]) P('tube', '#ffdb37', 0, y, 0, .65, .16, .65);
      P('box', '#ffffff', 0, .67, .61, .42, .42, .08, 0, 0, .78);
      P('ball', '#ffb500', 0, 1.56, 0, .16, .22, .16);
      return;
    }
    if (this.world) {
      this.shadow(X, Z, 1.85);
      for (let i = 0; i < 5; i++) {
        let d = 2.7 - i * .36,
          space = this.world === 2;
        P(space ? 'tube' : 'box', i % 2 ? C : space ? '#f7ffff' : '#ffe195', Math.sin(a.hit * 28) * .13 * i, .35 + i * .66, 0, space ? d * .5 : d, .68, space ? d * .5 : d);
      }
      for (let j = 0; j < a.hp; j++) P('ball', '#fff144', (j - (a.hp - 1) / 2) * .56, 3.66 + .08 * Math.sin(t * 4), 0, .23);
      return;
    }
    let {
        x,
        z,
        color: c
      } = a,
      y = Math.sin(a.hit * 28) * .12;
    this.shadow(x, z, 1.68);
    for (let i = 0; i < 3; i++) {
      let h = .54 + i * .92,
        w = 1.21 - i * .22,
        q = x + y * i;
      this.put('tube', i === 1 ? '#ffb349' : c, q, h, z, w, .94, w);
      this.put('tube', '#fff2cf', q, h + .38, z, w * 1.045, .26, w * 1.045);
      for (let j = 0; j < 7; j++) {
        let b = j * .52;
        this.put('ball', '#fff2cf', q + Math.cos(b) * w, h + .26, z + Math.sin(b) * w, .14, .17 + j % 2 * .15, .14);
      }
    }
    this.put('ball', '#ff2148', x + y * 3, 3.16, z, .44);
    this.put('tube', '#138768', x + y * 3 + .1, 3.71, z, .05, .55, .05, 0, 0, -.43);
  }
  object(o, t) {
    let {
        x,
        z,
        color: c,
        fall: f
      } = o,
      r = o.r * (1 - f * .88),
      y = r + o.y + Math.sin(f * 4) * .21;
    let spin = o.y && !o.hover ? t * 6 : Math.sin(f * 15) * .46;
    this.shadow(x, z, r);
    if (o.kind === 'tree') {
      this.put('tube', '#fffadc', x, y * .78, z, r * .17, r * 1.6, r * .17);
      this.put('ball', this.world === 1 ? '#12c481' : c, x, y * 1.94, z, r * .83, r * .96, r * .82);
      this.put('ring', '#fff6cb', x, y * 1.98, z, r * .83, r * .8, r * .83, .35);
    } else if (o.kind === 'heavy') {
      this.put('box', '#544391', x, y, z, 1.56 * r, 1.56 * r, 1.56 * r, spin, .26);
      this.put('box', c, x, y, z, .49 * r, 1.64 * r, 1.64 * r, spin, .26);
      this.put('box', c, x, y, z, 1.64 * r, 1.64 * r, .49 * r, spin, .26);
    } else if (o.kind === 'chunk' || this.world === 1) this.put('box', c, x, y, z, r * 1.65, r * 1.65, r * 1.65, spin, .4, spin);else if (this.world === 2) {
      this.put('ball', c, x, y, z, r * .86);
      this.put('ring', '#fff093', x, y, z, r * 1.18, r, r * 1.18, .4, 0, spin);
    } else {
      this.put('ball', c, x, y, z, r, r * (1 + f), r, 0, 0, spin);
      for (let s of [-1, 1]) this.put('box', c, x + s * r * 1.12, y, z, r * .58, r * .9, r * .96, .6, 0, spin + s * .4);
      this.put('tube', '#fff8eb', x, y, z, r * 1.055, r * .34, r * 1.055, 0, 0, 1.21 + spin);
    }
  }
  screen(o, y = 0) {
    let v = new T.Vector3(o.x, y, o.z).project(this.camera);
    return [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2];
  }
  draw(g, t) {
    let cam = this.camera,
      aspect = innerWidth / innerHeight,
      H = (7 + 2 * (g.zoom - 1)) / Math.min(1, aspect * 1.45);
    if (g.home) H = 6.4 / Math.min(1, aspect * 1.65);
    cam.left = -H * aspect;
    cam.right = H * aspect;
    cam.top = H;
    cam.bottom = -H;
    cam.position.set(g.x + g.shake * Math.sin(90 * t), 36, 26 + (g.home ? 0 : g.z) + g.shake * Math.sin(70 * t));
    cam.updateProjectionMatrix();
    for (let m of Object.values(this.batches)) m.count = 0;
    if (this.map !== g.map) this.board(g.map);
    if (g.home) {
      g.r = H * Math.min(.31, aspect * .44, innerHeight < 500 ? .25 : .31);
      g.z = H * (innerHeight < 500 ? -.03 : .12);
    } else {
      for (let i = 1; i <= 5; i++) {
        let d = g.r + .55 * i;
        this.put('ball', g.ammo.length ? '#fff434' : '#ffffff', g.x + g.dx * d, .17, g.z + g.dz * d, .105);
      }
    }
    this.mouth(g, t);
    if (g.home) {
      for (let i = 0; i < 9; i++) {
        let a = i * 2.4 + t * .22,
          x = Math.cos(a) * g.r * 1.36,
          z = Math.sin(a) * g.r * 1.29 + g.z,
          r = g.r * .065 * (1 + Math.sin(i + t * 4) * .62);
        this.put('ball', '#fffd95', x, .15, z, r, r * .32, r * .29);
        this.put('ball', '#fffbd8', x, .15, z, r * .29, r * .32, r * 1.18);
      }
    }
    for (let a of g.targets) {
      if (g.home) {
        a.x = Math.sign(a.x) * Math.min(6.1, H * aspect * .92);
        a.z = aspect < .75 ? (a.x < 0 ? -2.05 : 4.6) : Math.sign(a.x) * 3.3;
      }
      this.tower(a, t);
    }
    for (let o of g.items) {
      if (Math.abs(o.x - g.x) > cam.right + 2 || Math.abs(o.z - g.z) > H * 1.24 + 5) continue;
      if (g.home) {
        o.hover = true;
        o.y = .22 + .2 * Math.sin(t * 2 + o.x);
      }
      this.object(o, t);
    }
    for (let o of g.shots) this.object(o, t);
    for (let p of g.particles) if (p.life > 0 && p.y > 0) this.put('box', p.color, p.x, p.y, p.z, .27 * p.life, .42 * p.life, .23 * p.life, t * 6, 0, p.x);
    for (let m of Object.values(this.batches)) if (m.count) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
    this.gl.render(this.scene, cam);
  }
}
