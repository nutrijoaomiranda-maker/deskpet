// ===== ESTAÇÕES E CLIMA (22/12 18:25, pedido dela). Estação pela data (hemisfério sul, Brasil):
// verão dez-fev (quase sempre sol, às vezes chuva forte), outono mar-mai (quase nunca chove, chuva fina; árvores laranja e folhas caindo),
// inverno jun-ago (chuvas finas), primavera set-nov (mais flores, um pouco mais de chuva que o verão, às vezes forte).
const EST = {
  oak_primavera: [0, 0, 240, 261],
  oak_verao: [242, 0, 240, 261],
  oak_outono: [484, 0, 240, 261],
  oak_inverno: [726, 0, 240, 261],
  pine_primavera: [968, 0, 180, 240],
  pine_verao: [1150, 0, 180, 240],
  pine_outono: [1332, 0, 180, 240],
  pine_inverno: [1514, 0, 180, 240],
  apple_primavera: [1696, 0, 216, 251],
  apple_verao: [1914, 0, 216, 251],
  apple_outono: [2132, 0, 216, 251],
  apple_inverno: [2350, 0, 216, 251],
};
const ESTN = { primavera: 'Primavera', verao: 'Verão', outono: 'Outono', inverno: 'Inverno' };
function season() {
  if (st.est) return st.est;
  const m = new Date().getMonth();
  return m === 11 || m <= 1 ? 'verao' : m <= 4 ? 'outono' : m <= 7 ? 'inverno' : 'primavera';
}
// sorteio fixo por bloco de tempo (3 h no tempo real; 1/8 do dia no rápido), igual para todo mundo no mesmo bloco
const CLIMA_P = {
  verao: [
    ['sol', 0.78],
    ['nublado', 0.08],
    ['forte', 0.14],
  ],
  primavera: [
    ['sol', 0.62],
    ['nublado', 0.1],
    ['fina', 0.13],
    ['forte', 0.15],
  ],
  outono: [
    ['sol', 0.9],
    ['nublado', 0.05],
    ['fina', 0.05],
  ],
  inverno: [
    ['sol', 0.45],
    ['nublado', 0.2],
    ['fina', 0.35],
  ],
};
function hash01(n) {
  let x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
function weather() {
  if (st.clima) return st.clima;
  const B = DAY() / 8,
    blk = Math.floor(Date.now() / 1000 / B),
    u = Date.now() / 1000 / B - blk;
  let r = hash01(blk),
    w = 'sol';
  for (const [k, p] of CLIMA_P[season()]) {
    if (r < p) {
      w = k;
      break;
    }
    r -= p;
  }
  if (w === 'forte' && u > 0.45) w = 'nublado'; // chuva forte é curta: só o começo do bloco
  return w;
}
function treeKind(o) {
  if (o.src || o.tag) return null;
  if (o.hx === 0 && o.hy === 0 && o.hw === 240) return 'oak';
  if (o.hx === 358 && o.hy === 0 && o.hw === 180) return 'pine';
  return null;
}
// árvore da estação: primavera florida, outono laranja; verão e inverno ficam com a árvore verde (no Brasil o inverno não tira as folhas nem neva)
function seasonTree(o) {
  if (!imgs.est) return null;
  const se = season();
  if (se !== 'primavera' && se !== 'outono') return null;
  if (o.fruit === 'apple')
    return se === 'outono' && fruitReady(o)
      ? EST.apple_outono
      : se === 'primavera' && fruitReady(o)
        ? EST.apple_primavera
        : null;
  const k = treeKind(o);
  return k ? EST[k + '_' + se] : null;
}
let giftT = 5,
  rainDrops = [],
  leafT = 0,
  lastW = '';
function updateClima(dt) {
  const w = weather(),
    se = season();
  if (w !== lastW) {
    if (lastW && (w === 'fina' || w === 'forte'))
      toast(
        w === 'forte'
          ? 'Começou uma chuva forte! A horta está sendo regada.'
          : 'Começou a chuviscar. A horta está sendo regada.',
      );
    lastW = w;
  }
  if (w === 'fina' || w === 'forte')
    for (const p of plots)
      if (p.crop && p.crop.stage < 4 && !p.wet) {
        p.wet = true;
        p.wetT = WET_T();
        hortaInfo();
      }
  // folhas caindo no outono e pétalas na primavera, saindo das árvores perto da câmera
  leafT -= dt;
  if ((se === 'outono' || se === 'primavera') && leafT <= 0) {
    leafT = se === 'outono' ? 0.18 : 0.35;
    const [, cx, cy] = view(),
      tr = objs.filter(
        (o) =>
          !o.hidden &&
          !o.inv &&
          (treeKind(o) === 'oak' || o.fruit === 'apple') &&
          Math.abs(o.x + o.w / 2 - cx) < 220 &&
          Math.abs(o.base - cy) < 160,
      );
    if (tr.length) {
      const o = tr[Math.floor(Math.random() * tr.length)];
      wfx.push({
        k: 'leaf',
        x: o.x + o.w * (0.2 + Math.random() * 0.6),
        y: o.y + o.h * (0.15 + Math.random() * 0.4),
        vx: 6 + Math.random() * 8,
        vy: 5 + Math.random() * 5,
        life: 3 + Math.random() * 2,
        delay: 0,
        ph: Math.random() * 7,
        c:
          se === 'outono'
            ? ['#e0682b', '#f0a03c', '#c8423a', '#e8b84a'][Math.floor(Math.random() * 4)]
            : ['#ffd6e6', '#ffffff', '#ffc2d8'][Math.floor(Math.random() * 3)],
      });
    }
  }
  if (AC && rainG) {
    rainG.gain.setTargetAtTime(w === 'forte' ? 0.5 : w === 'fina' ? 0.16 : 0, AC.currentTime, 1.5);
    if (w === 'forte' && Math.random() < dt / 14) thunder();
  }
}
// chuva: riscos na tela + escurecido; chuva forte mais densa e inclinada
function drawClima() {
  const w = weather();
  if (w === 'sol') return;
  const c = ctx;
  c.save();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = `rgba(40,55,75,${w === 'forte' ? 0.3 : w === 'fina' ? 0.16 : 0.1})`;
  c.fillRect(0, 0, W, H);
  if (w === 'fina' || w === 'forte') {
    const N = w === 'forte' ? 260 : 90,
      sl = w === 'forte' ? 0.35 : 0.15,
      len = w === 'forte' ? 16 : 9;
    while (rainDrops.length < N)
      rainDrops.push({ x: Math.random() * W, y: Math.random() * H, v: 0.8 + Math.random() * 0.5 });
    rainDrops.length = N;
    c.strokeStyle = w === 'forte' ? 'rgba(210,225,245,.55)' : 'rgba(220,232,248,.45)';
    c.lineWidth = w === 'forte' ? 1.3 : 1;
    c.beginPath();
    const sp = w === 'forte' ? 900 : 420,
      dtt = 1 / 60;
    for (const d of rainDrops) {
      d.y += sp * d.v * dtt;
      d.x += sp * d.v * dtt * sl;
      if (d.y > H) {
        d.y = -len;
        d.x = Math.random() * (W + 100) - 100;
      }
      if (d.x > W) d.x -= W;
      c.moveTo(d.x, d.y);
      c.lineTo(d.x - len * sl, d.y - len);
    }
    c.stroke();
  }
  c.restore();
}
let rainG = null;
function rainStart() {
  if (!AC || rainG) return;
  const n = AC.createBufferSource();
  n.buffer = noiseBuf;
  n.loop = true;
  const f = AC.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1200;
  const f2 = AC.createBiquadFilter();
  f2.type = 'lowpass';
  f2.frequency.value = 7000;
  rainG = AC.createGain();
  rainG.gain.value = 0;
  n.connect(f);
  f.connect(f2);
  f2.connect(rainG);
  rainG.connect(AG);
  n.start();
}
function thunder() {
  if (!AC || !SOM.on || !SOM.amb) return;
  const t = AC.currentTime + 0.05,
    n = AC.createBufferSource();
  n.buffer = noiseBuf;
  const f = AC.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 180;
  const g = AC.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.9, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
  n.connect(f);
  f.connect(g);
  g.connect(AG);
  n.start(t, Math.random());
  n.stop(t + 3.6);
  flashT = performance.now();
}
let flashT = 0;
