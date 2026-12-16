export class Sound {
  volume = .55;
  muted = false;
  playing = false;
  start() {
    if (!this.ctx) {
      let c = this.ctx = new AudioContext();
      this.master = c.createGain();
      this.master.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      let a = this.noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      let tick = 0;
      setInterval(() => {
        if (!this.playing || c.state !== 'running') return;
        let notes = [0, 7, 12, 16, 9, 12, 7, 4, 5, 9, 14, 12, 7, 11, 14, 19],
          i = tick++ % 16;
        if (i % 4 === 0) this.tone(130.81 * 2 ** ([0, -3, 5, -5][i / 4] / 12), 0, .36, .11, 'triangle');
        if (i !== 6 && i !== 13) this.tone(261.63 * 2 ** (notes[i] / 12), 0, .23, .05);
      }, 205);
    }
    this.sync(true);
  }
  sync(active) {
    if (!this.ctx) return;
    this.master.gain.value = this.muted ? 0 : this.volume;
    if (active) this.ctx.resume().catch(() => {});else this.ctx.suspend().catch(() => {});
  }
  tone(hz, end, len, vol, type = 'sine') {
    let c = this.ctx;
    if (!c || this.muted || c.state === 'suspended') return;
    let a = c.currentTime,
      g = c.createGain(),
      s;
    if (type === 'noise') {
      s = c.createBufferSource();
      s.buffer = this.noise;
      let filter = c.createBiquadFilter();
      filter.frequency.value = hz;
      filter.frequency.exponentialRampToValueAtTime(end, a + len);
      s.connect(filter).connect(g);
    } else {
      s = c.createOscillator();
      s.type = type;
      s.frequency.value = hz;
      if (end) s.frequency.exponentialRampToValueAtTime(end, a + len);
      s.connect(g);
    }
    g.gain.setValueAtTime(.001, a);
    g.gain.linearRampToValueAtTime(vol, a + .012);
    g.gain.exponentialRampToValueAtTime(.001, a + len);
    g.connect(this.master);
    s.start();
    s.stop(a + len);
  }
  fx(name, n = 0) {
    if (name === 'gulp') this.tone(240 + n * 21, 660 + n * 48, .16, .24);else if (name === 'spit') {
      this.tone(2300, 220, .21, .35, 'noise');
      this.tone(550, 85, .12, .13);
    } else if (name === 'boom') {
      this.tone(950, 55, .58, .64, 'noise');
      this.tone(145, 36, .45, .28, 'triangle');
    } else if (name === 'hit') this.tone(340, 96, .19, .17, 'triangle');else this.tone(580 + n * 110, 900 + n * 135, .12, .1);
  }
}
