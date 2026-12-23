// ===== SOM (22/12 18:15): tudo sintetizado no navegador (WebAudio), sem arquivos. Ambiente: água perto do rio/lago, passarinhos de dia, grilos à noite.
// Ações: colher, moedinha, minerar, água, pronto. Musiquinha calma opcional. Liga no 1º clique (o navegador exige).
const SOM = Object.assign(
  { vol: 0.6, amb: true, mus: true, on: true },
  JSON.parse(localStorage.getItem('bichinho_som') || '{}'),
);
const somSave = () =>
  localStorage.setItem('bichinho_som', JSON.stringify({ vol: SOM.vol, amb: SOM.amb, mus: SOM.mus, on: SOM.on }));
let AC = null,
  MG,
  AG,
  FXG,
  MUG,
  waterG,
  noiseBuf;
function somStart() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  MG = AC.createGain();
  MG.connect(AC.destination);
  AG = AC.createGain();
  AG.connect(MG);
  FXG = AC.createGain();
  FXG.connect(MG);
  MUG = AC.createGain();
  MUG.connect(MG);
  somApply();
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < d.length; i++) {
    b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = b * 3.5 + (Math.random() * 2 - 1) * 0.15;
  }
  // água: ruído filtrado em loop; o volume segue a distância da câmera até a água
  const n = AC.createBufferSource();
  n.buffer = noiseBuf;
  n.loop = true;
  const f = AC.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 900;
  const f2 = AC.createBiquadFilter();
  f2.type = 'highpass';
  f2.frequency.value = 180;
  waterG = AC.createGain();
  waterG.gain.value = 0;
  n.connect(f);
  f.connect(f2);
  f2.connect(waterG);
  waterG.connect(AG);
  n.start();
  birdLoop();
  musLoop();
  rainStart();
}
function somApply() {
  if (!AC) return;
  const v = SOM.on ? SOM.vol : 0;
  MG.gain.setTargetAtTime(v, AC.currentTime, 0.1);
  AG.gain.setTargetAtTime(SOM.amb ? 1 : 0, AC.currentTime, 0.2);
  MUG.gain.setTargetAtTime(SOM.mus ? 0.55 : 0, AC.currentTime, 0.3);
}
function tone(freq, t0, dur, { type = 'sine', vol = 0.2, to = null, out = FXG, attack = 0.005 } = {}) {
  if (!AC) return;
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function noiseHit(t0, dur, freq, vol, q = 1, out = FXG) {
  if (!AC) return;
  const n = AC.createBufferSource();
  n.buffer = noiseBuf;
  const f = AC.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(f);
  f.connect(g);
  g.connect(out);
  n.start(t0, Math.random());
  n.stop(t0 + dur + 0.05);
}
function sfx(k) {
  if (!AC || !SOM.on) return;
  const t = AC.currentTime + 0.01;
  if (k === 'plim') {
    tone(1047, t, 0.35, { vol: 0.13 });
    tone(1568, t + 0.07, 0.45, { vol: 0.11 });
  } else if (k === 'coin') {
    tone(1319, t, 0.12, { type: 'triangle', vol: 0.12 });
    tone(1976, t + 0.06, 0.3, { type: 'triangle', vol: 0.1 });
  } else if (k === 'hit') {
    noiseHit(t, 0.12, 1800, 0.5, 2);
    tone(140, t, 0.15, { vol: 0.18, to: 70 });
  } else if (k === 'break') {
    noiseHit(t, 0.35, 900, 0.7, 1);
    tone(110, t, 0.3, { vol: 0.2, to: 50 });
    noiseHit(t + 0.05, 0.25, 2500, 0.3, 3);
  } else if (k === 'splash') {
    noiseHit(t, 0.35, 700, 0.45, 0.8);
    noiseHit(t + 0.04, 0.25, 1600, 0.25, 1.5);
  } else if (k === 'done') {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.08, 0.4, { vol: 0.09 }));
  } else if (k === 'water') {
    for (let i = 0; i < 5; i++) noiseHit(t + i * 0.07, 0.08, 2200 + Math.random() * 900, 0.12, 6);
  }
}
function birdLoop() {
  if (!AC) return;
  const wet = ['fina', 'forte'].includes(weather()),
    day = !nightNow(),
    t = AC.currentTime + 0.05;
  if (SOM.amb && SOM.on && !wet) {
    if (day) {
      const base = 2400 + Math.random() * 1400,
        n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++)
        tone(base * (1 + Math.random() * 0.15), t + i * 0.13, 0.11, {
          vol: 0.035,
          to: base * (1.25 + Math.random() * 0.3),
          out: AG,
        });
    } else {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++) tone(4300, t + j * 0.35 + i * 0.05, 0.035, { vol: 0.018, out: AG });
    }
  }
  setTimeout(birdLoop, day ? 2500 + Math.random() * 6000 : 900 + Math.random() * 2200);
}
// musiquinha: notas da escala pentatônica, bem espaçadas, com um acorde suave de fundo
const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
let musStep = 0;
function musLoop() {
  if (!AC) return;
  const t = AC.currentTime + 0.05;
  if (SOM.mus && SOM.on) {
    if (musStep % 16 === 0) {
      const root = [261.6, 220, 174.6, 196][((musStep / 16) | 0) % 4];
      for (const m of [1, 1.25, 1.5]) tone((root * m) / 2, t, 5.5, { type: 'sine', vol: 0.025, out: MUG, attack: 1.2 });
    }
    if (Math.random() < 0.55)
      tone(PENTA[Math.floor(Math.random() * PENTA.length)], t, 1.4, {
        type: 'triangle',
        vol: 0.05,
        out: MUG,
        attack: 0.01,
      });
  }
  musStep++;
  setTimeout(musLoop, 380);
}
function somTick() {
  if (!AC || !waterG || !data) return;
  const [, cx, cy] = view(),
    L = data.map.lake;
  let d = Math.hypot(cx - (L.x + L.w / 2), cy - (L.y + L.h / 2)) - 90;
  d = Math.min(d, Math.abs(cx - 632) + Math.max(0, cy - 140) - 20);
  waterG.gain.setTargetAtTime(0.32 * Math.max(0.12, Math.min(1, 1 - d / 260)), AC.currentTime, 0.4);
}
addEventListener('pointerdown', somStart);
addEventListener('keydown', somStart);
