import * as portal from '../portal.js';
import './ui/style.css';
import { Round, dist, clamp } from './game/sim.js';
import { View } from './game/view.js';
import { levels, worlds, daily } from './levels/maps.js';
import { Sound } from './audio/sound.js';
import { bind, read, reset } from './ui/input.js';
import { icon, logo, coin, button as btn } from './ui/art.js';
const $ = s => document.querySelector(s),
  ui = $('#ui'),
  canvas = $('#world'),
  view = new View(canvas),
  audio = new Sound();
let data = {
  coins: 0,
  stars: [],
  speed: 0,
  power: 0,
  magnet: 0,
  skins: ['Mint'],
  skin: 'Mint',
  volume: .55,
  muted: false,
  best: 0
};
try {
  Object.assign(data, JSON.parse(localStorage.getItem('gulp-v1')));
} catch {}
function save() {
  try {
    localStorage.setItem('gulp-v1', JSON.stringify(data));
  } catch {}
}
Object.assign(audio, {
  muted: data.muted,
  volume: data.volume
});
let g,
  mode,
  index = 0,
  wave = 0,
  date,
  earned,
  back,
  total = 0,
  last = 0,
  elapsed = 0;
const active = () => mode === 'run';
const wallet = () => '<span class="chip">' + coin + data.coins + '</span>';
const openLevel = () => Math.min(levels.length - 1, data.stars.length);
let ad = false,
  revived = false,
  doubled = false,
  failed = false,
  lastAd = -Infinity;
const adsAllowed = () => wave ? wave >= 3 : index >= 2;
const offer = () => adsAllowed() && !failed && portal.canReward();
function between(done) {
  if (adsAllowed() && performance.now() - lastAd > 90000 && !doubled && !revived) {
    lastAd = performance.now();
    portal.showInterstitial(done);
  } else done();
}
function show(state, html) {
  if (state === 'run') portal.gameplayStart();else portal.gameplayStop();
  reset();
  mode = state;
  audio.playing = active();
  ui.innerHTML = '<div class="screen">' + html + '</div>';
}
function modal(state, title, html) {
  show(state, '<div class="veil"><section class="panel"><h1>' + title + '</h1>' + html + '</section></div>');
}
function home() {
  wave = 0;
  g = new Round();
  g.home = true;
  g.skin = data.skin;
  g.targets = [];
  g.items = [];
  for (let s of [-1, 1]) {
    g.target(6.1 * s, s * 3.3, 'tower', 1, s === 1 ? '#ff517e' : '#b84bfe');
    for (let i = 0; i < 6; i++) {
      let [x, z, r] = [[3.7, -.75, .55], [4.3, 4.6, .6], [5.1, -4.8, .7], [8.6, 1, .95], [10.4, -5, .65], [8.4, 6, .52]][i];
      g.add(s * x, s * z, r, i === 3 ? 'tree' : 'sweet', worlds[0].colors[(i + s + 1) % 4]);
    }
    g.add(9.4 * s, -3.4 * s, 1.25, 'tree', '#ff4889');
  }
  show('home', '<div class="top">' + wallet() + '</div><div class="right">' + btn('sound', icon(data.muted ? 'mute' : 'sound'), 'round') + btn('options', icon('options'), 'round') + '</div>' + logo + '<div class="dock"><div class="row">' + btn('levels', icon('map') + 'Levels', 'side') + btn('play', icon('play') + 'PLAY', 'primary play') + btn('shop', icon('shop') + 'Shop', 'side') + '</div>' + btn('daily', icon('daily') + 'Daily Challenge', 'daily') + '</div>');
}
function levelsMenu() {
  let html = '';
  worlds.forEach((w, k) => {
    html += '<h2>' + w.name + '</h2><div class="grid">';
    for (let i = 0; i < levels.length; i++) if (levels[i].world === k) html += i > openLevel() ? '<button disabled>' + (i + 1) + '<small>Locked</small></button>' : btn('level' + i, i + 1 + '<small>' + (data.stars[i] ? '★'.repeat(data.stars[i]) : levels[i].boss ? 'Boss' : 'Play') + '</small>', i === openLevel() ? 'primary' : '');
    html += '</div>';
  });
  modal('levels', 'Levels', html + btn('home', 'Back'));
}
const upgrades = {
    speed: 'Speed',
    power: 'Spit power',
    magnet: 'Magnet range'
  },
  skins = ['Mint', 'Lava', 'Galaxy', 'Rainbow', 'Ghost'];
function shop() {
  if (mode !== 'shop') back = mode;
  let html = wallet();
  for (let [key, name] of Object.entries(upgrades)) {
    let n = data[key],
      cost = 40 * (1 + n);
    html += '<div class="buy">' + name + ' ' + n + '/3' + btn(key, n === 3 ? 'MAX' : coin + cost, data.coins >= cost ? 'primary' : '') + '</div>';
  }
  html += '<h2>Hole skins</h2>';
  for (let s of skins) html += btn(s, s + ' ' + (data.skin === s ? '✓' : data.skins.includes(s) ? '' : coin + 90), data.skin === s ? 'primary' : '');
  modal('shop', 'Shop', html + '<br>' + btn('back', 'Back'));
}
function options() {
  modal('options', 'Sound', '<p>Master volume</p><input aria-label="Master volume" type="range" min="0" max="1" step=".01" value="' + audio.volume + '"><br>' + btn('sound', data.muted ? 'Unmute' : 'Mute') + btn('home', 'Done', 'primary'));
  $('input').oninput = e => {
    audio.volume = data.volume = +e.target.value;
    audio.sync(true);
    save();
  };
}
function effect(name, n, o) {
  audio.fx(name, n);
  if (!o || !active()) return;
  let el = document.createElement('span'),
    [x, y] = view.screen(o, 1);
  el.className = 'points';
  el.textContent = name === 'boom' ? '+100' : name === 'gulp' ? '+10' : '−2s';
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  ui.append(el);
  setTimeout(() => el.remove(), 900);
}
function start(i, w = 0) {
  index = i;
  wave = w;
  revived = doubled = failed = false;
  g = new Round(effect, w ? daily(date, w) : levels[i]);
  for (let key in upgrades) g[key] = data[key];
  g.skin = data.skin;
  elapsed = 0;
  resume();
}
function resume() {
  last = performance.now();
  if (document.hidden || !document.hasFocus()) {
    mode = 'run';
    pause();
    return;
  }
  show('run', '<div class="top"><span id="score" class="chip"></span></div><div class="right">' + btn('pause', icon('pause'), 'round') + '</div><div class="hud"><div class="chip"><span id="clock"></span><span id="task"></span></div><div id="combo"></div></div><div class="label">' + (wave ? 'Daily · ' : index + 1 + ' · ') + g.map.name + '</div><span id="target"></span><span class="hint">☝</span><button id="fire">SPIT<span id="ammo"></span></button>');
}
function pause() {
  if (active()) modal('pause', 'Paused', btn('resume', 'Resume', 'primary') + '<br>' + btn('retry', 'Retry') + btn('sound', data.muted ? 'Unmute' : 'Mute') + btn('home', 'Home'));
}
function finish() {
  if (!g.won) {
    modal('lost', 'Time’s up', '<p>' + g.score + ' points · Best combo ×' + g.best + '</p>' + (offer() && !revived ? btn('revive', 'Ad · +20 seconds') + '<br>' : '') + (failed ? '<p>Ad unavailable</p>' : '') + btn('retry', 'Try again', 'primary') + btn('home', 'Home'));
    return;
  }
  portal.happyTime();
  earned = 20 + g.stars * 10;
  data.coins += earned;
  if (!wave) data.stars[index] = Math.max(data.stars[index] || 0, g.stars);else {
    total += g.score;
    data.best = Math.max(data.best, total);
  }
  save();
  results();
}
function results() {
  let stars = '<div class="stars">' + '<b>★</b>'.repeat(g.stars) + '★'.repeat(3 - g.stars) + '</div>';
  modal('won', wave ? 'Wave ' + wave + ' clear!' : index === levels.length - 1 ? 'Worlds cleared!' : 'Level clear!', stars + '<p>' + Math.ceil(g.time) + 's left · Best combo ×' + g.best + '</p><p>' + (wave ? 'Run ' + total + ' · Best ' + data.best + ' · ' : '') + '+' + earned + ' coins</p>' + (offer() && !doubled ? btn('double', 'Ad · Double coins') + '<br>' : '') + (failed ? '<p>Ad unavailable</p>' : '') + btn('next', wave ? 'Next wave' : index === levels.length - 1 ? 'Levels' : 'Next level', 'primary') + '<br>' + btn('shop', 'Shop') + btn('home', 'Home'));
}
ui.onclick = e => {
  let a = e.target.closest('[data-go]')?.dataset.go;
  if (!a || ad) return;
  audio.start();
  audio.fx('click');
  if (a === 'play') start(openLevel());else if (a === 'daily') {
    date = new Date().toISOString().slice(0, 10);
    total = 0;
    start(0, 1);
  } else if (a === 'levels') levelsMenu();else if (a.startsWith('level')) start(+a.slice(5));else if (a === 'next') between(() => wave ? start(0, wave + 1) : index === levels.length - 1 ? levelsMenu() : start(index + 1));else if (a === 'double' || a === 'revive') {
    lastAd = performance.now();
    portal.showRewarded(() => {
      if (a === 'double') {
        data.coins += earned;
        earned *= 2;
        doubled = true;
        save();
        results();
      } else {
        revived = true;
        g.time = 20;
        resume();
      }
    }, () => {
      failed = true;
      a === 'double' ? results() : finish();
    });
  } else if (a === 'retry') {
    if (wave) total = 0;
    between(() => start(index, wave ? 1 : 0));
  } else if (a === 'sound') {
    data.muted = audio.muted = !audio.muted;
    save();
    audio.sync(true);
    if (mode === 'pause') e.target.closest('button').textContent = data.muted ? 'Unmute' : 'Mute';else mode === 'options' ? options() : home();
  } else if (a === 'back') back === 'won' ? results() : home();else if (a in upgrades || skins.includes(a)) {
    let cost = a in upgrades ? 40 * (1 + data[a]) : data.skins.includes(a) ? 0 : 90;
    if (data.coins < cost || data[a] === 3) {
      e.target.closest('button').animate([{
        translate: '-5px'
      }, {
        translate: '5px'
      }], {
        duration: 90,
        iterations: 3
      });
      return;
    }
    data.coins -= cost;
    if (a in upgrades) data[a]++;else {
      if (cost) data.skins.push(a);
      data.skin = a;
    }
    save();
    shop();
  } else ({
    home,
    pause,
    resume,
    shop,
    options
  })[a]?.();
};
function update(id, text) {
  let el = $(id);
  if (el.textContent !== text) el.textContent = text;
}
function hud() {
  let t = Math.ceil(g.time),
    bot = g.targets.find(a => a.kind === 'bot'),
    left = g.map.towers.length - g.broken,
    heavy = g.ammo.filter(a => a.kind === 'heavy').length;
  update('#clock', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
  update('#score', '★ ' + g.score);
  update('#task', g.map.boss ? '◎ Heavy hits ' + (5 - (bot?.hp || 0)) + '/5' : '♜ ' + g.broken + '/' + g.map.towers.length + '   ◆ ' + Math.min(g.chunks, g.map.goal) + '/' + g.map.goal);
  update('#ammo', heavy ? '◆ ' + heavy : String(g.ammo.length));
  update('#combo', g.combo >= 3 ? '×' + g.combo + ' COMBO' : '');
  let need = g.map.boss ? !heavy : !g.ammo.length || !left;
  let list = need ? g.items : g.targets,
    near = Infinity,
    target;
  for (let o of list) {
    if (need ? g.map.boss ? o.kind !== 'heavy' : !left ? o.kind !== 'chunk' : o.r >= g.r : !['bot', 'tower'].includes(o.kind)) continue;
    let d = dist(g, o);
    if (d < near) {
      near = d;
      target = o;
    }
  }
  let el = $('#target'),
    hint = $('.hint');
  $('#fire').classList.toggle('ready', !need && !g.broken && elapsed < 8);
  el.hidden = !target;
  hint.hidden = index !== 0 || wave || elapsed > 8 || g.broken > 0;
  if (target) {
    let [x, y] = view.screen(target, need ? 1.45 : target.kind === 'bot' ? 2.6 : 4.3);
    let X = clamp(x, 24, innerWidth - 24),
      Y = clamp(y, 89, innerHeight - 36);
    el.style.left = X + 'px';
    el.style.top = Y + 4 * Math.cos(elapsed * 6) + 'px';
    el.textContent = '➤';
    el.style.rotate = 'none';
    el.style.transform = 'translate(-50%,-50%) rotate(' + (X === x && Y === y ? 1.57 : Math.atan2(y - innerHeight / 2, x - innerWidth / 2)) + 'rad)';
  }
  hint.style.left = need ? '53%' : innerWidth - 70 + 'px';
  hint.style.top = need ? '58%' : innerHeight - 74 + 'px';
}
function frame(ms) {
  if (ad || document.hidden) {
    last = ms;
    requestAnimationFrame(frame);
    return;
  }
  if (active()) view.quality(ms - last);
  let raw = (ms - last) / 1000,
    dt = Math.min(.1, raw);
  last = ms;
  if (active()) {
    g.time -= raw - dt;
    elapsed += dt;
    let input = read(),
      n = Math.ceil(dt * 60) || 1;
    for (let i = 0; i < n; i++) g.step(dt / n, input);
  }
  view.draw(g, ms / 1000);
  if (active()) {
    hud();
    if (g.won || g.time <= 0) finish();
  }
  requestAnimationFrame(frame);
}
bind(canvas, active, pause);
window.onresize = () => view.resize();
function focus() {
  audio.sync(!document.hidden && !ad && document.hasFocus());
}
window.onblur = () => {
  pause();
  audio.sync(false);
};
window.onfocus = focus;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
  focus();
};
portal.onAd(value => {
  ad = value;
  focus();
  ui.inert = value;
});
home();
view.draw(g, 0);
portal.init();
requestAnimationFrame(() => {
  $('#boot').remove();
  frame(performance.now());
});
