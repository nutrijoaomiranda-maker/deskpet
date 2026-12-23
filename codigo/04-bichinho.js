// ---- avisos gentis: balão em cima dele e um pontinho no título da aba quando ela está escondida
const BASE_TITLE = document.title;
let lastNote = {};
function notify(key, text, every = 90) {
  const now = Date.now();
  if (lastNote[key] && now - lastNote[key] < every * 1000) return;
  lastNote[key] = now;
  if (typeof NV !== 'undefined' && NV) {
    if (!WISH && !wishPaused()) {
      const run = {
        pronta: () => careStart(['colher']),
        sede: () => careStart(['regar']),
        pote: () => careStart(['comer']),
        semcomida: () => openSheet('loja'),
        sementes: () => openSheet('loja'),
      }[key];
      showWish({ k: key, text: text.charAt(0).toUpperCase() + text.slice(1), run });
    }
  } else pet.bubble = { text, t: 5 };
  if (document.hidden) document.title = '(!) ' + text + ' · ' + BASE_TITLE;
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) document.title = BASE_TITLE;
});
function drawWork() {
  const w = pet.work;
  if (!w || pet.state !== 'act' || pet.anim !== w.anim) return;
  const sc = SC(),
    top = pet.y - pet.arc - A('parado').ay * sc - 4,
    u = Math.min(1, pet.t / pet.dur),
    x = pet.x,
    y = top - 9,
    bob = Math.sin(performance.now() / 300) * 0.6;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#3d2a18';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.roundRect(x - 7, y - 7 + bob, 14, 13, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 6 + bob);
  ctx.lineTo(x, y + 8.5 + bob);
  ctx.lineTo(x + 2, y + 6 + bob);
  ctx.fill();
  const im = ICONIMG[w.icon];
  if (im && im.complete) ctx.drawImage(im, x - 5, y - 6.5 + bob, 10, 10);
  ctx.fillStyle = '#e3d6b8';
  ctx.fillRect(x - 5.5, y + 3.6 + bob, 11, 1.4);
  ctx.fillStyle = '#7fb54a';
  ctx.fillRect(x - 5.5, y + 3.6 + bob, 11 * u, 1.4);
  ctx.restore();
}
function drawBubble() {
  const b = pet.bubble;
  if (!b) return;
  const sc = SC(),
    top = pet.y - pet.arc - A('parado').ay * sc - 6;
  ctx.save();
  ctx.font = '600 5px Inter,sans-serif';
  const w = ctx.measureText(b.text).width + 6,
    x = pet.x - w / 2,
    y = top - 8;
  ctx.globalAlpha = Math.min(1, b.t);
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#3d2a18';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, 8, 3) : ctx.rect(x, y, w, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pet.x - 2, y + 8);
  ctx.lineTo(pet.x, y + 10.5);
  ctx.lineTo(pet.x + 2, y + 8);
  ctx.fill();
  ctx.fillStyle = '#2a2414';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.text, x + 3, y + 4.3);
  ctx.restore();
}
function addNeed(k, v) {
  needs[k] = Math.max(0, Math.min(100, needs[k] + v));
}
const FACE = {
  feliz: ['#7bd16b', 'M7 13q3 3 6 0'],
  tranquilo: ['#e8d36b', 'M7.5 13.5h5'],
  cansado: ['#79b6e8', 'M7.5 13.5q2.5-1 5 0'],
  fome: ['#f0a03c', 'M8 14q2-2 4 0'],
  carente: ['#ec6f95', 'M7 14q3-3 6 0'],
  dormindo: ['#9aa7e8', 'M8 13.5h4'],
};
function mood() {
  if (pet.anim === 'dormindo' && pet.state === 'act') return ['dormindo', 'Dormindo'];
  if (needs.energy < 30) return ['cansado', 'Cansado'];
  if (needs.food <= FOME_SO) return ['fome', 'Com fome'];
  if (needs.love < 30) return ['carente', 'Carente'];
  if (['feliz', 'carinho', 'bola'].includes(pet.anim) || (needs.food > 60 && needs.energy > 60 && needs.love > 60))
    return ['feliz', 'Feliz'];
  return ['tranquilo', 'Tranquilo'];
}
function moodSvg(k) {
  const [c, m] = FACE[k],
    sl = k === 'dormindo' || k === 'cansado';
  return `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="${c}" stroke="#2a2414" stroke-width="1.2"/>${sl ? '<path d="M5.5 8.5h3M11.5 8.5h3" stroke="#2a2414" stroke-width="1.3" stroke-linecap="round"/>' : '<circle cx="7" cy="8.3" r="1.2" fill="#2a2414"/><circle cx="13" cy="8.3" r="1.2" fill="#2a2414"/>'}<path d="${m}" fill="none" stroke="#2a2414" stroke-width="1.3" stroke-linecap="round"/></svg>`;
}
function needsUI() {
  const [mk, ml] = mood();
  const bar = ([k, n, c]) =>
    `<div class="need"><span>${k === 'food' ? IC('comer', 14) : k === 'love' ? IC('carinho', 14) : k === 'energy' ? IC2('energia', 14) : ''}${n}</span><s><b style="width:${Math.round(needs[k])}%;background:${c}"></b></s></div>`;
  document.getElementById('needsHud').innerHTML =
    `<div class="mood">${moodSvg(mk)}${petName ? petName + ' · ' : ''}${ml}</div>` + NEED_INFO.map(bar).join('');
  document.getElementById('needsBars').innerHTML = NEED_INFO.map(bar).join('');
}
// 23/12 ícones do GPT (icones.webp, células 128x128) no lugar dos emojis
const ICO = {
  comer: [0, 0],
  dormir: [1, 0],
  carinho: [2, 0],
  bola: [3, 0],
  treinar: [4, 0],
  horta: [5, 0],
  frutas: [0, 1],
  pescar: [1, 1],
  minerar: [2, 1],
  fundir: [3, 1],
  cozinhar: [4, 1],
  bau: [5, 1],
  loja: [0, 2],
  encomendas: [1, 2],
  decorar: [2, 2],
  centralizar: [3, 2],
  som: [4, 2],
  ajustes: [5, 2],
};
const IC = (k, s) => {
  const c = ICO[k];
  return c
    ? `<i class="ic" aria-hidden="true" style="--s:${s}px;background-position:calc(var(--s)*-${c[0]}) calc(var(--s)*-${c[1]})"></i>`
    : '';
};
const ICO2 = {
  moeda: [0, 0],
  moedas: [1, 0],
  saco_moedas: [2, 0],
  gema: [3, 0],
  presente: [4, 0],
  cadeado: [5, 0],
  doce: [0, 1],
  agridoce: [1, 1],
  sopa: [2, 1],
  sopacog: [3, 1],
  ensopado: [4, 1],
  cadeado_aberto: [5, 1],
  energia: [0, 2],
  sol: [1, 2],
  nublado: [2, 2],
  chuva: [3, 2],
  tempestade: [4, 2],
  regador: [5, 2],
};
const IC2 = (k, sz) => {
  const c = ICO2[k];
  return c
    ? `<i class="ic ic2" aria-hidden="true" style="--s:${sz}px;background-position:calc(var(--s)*-${c[0]}) calc(var(--s)*-${c[1]})"></i>`
    : '';
};
const ACTS = [
  ['Comer', 'comer', '🍽️'],
  ['Dormir', 'dormir', '💤'],
  ['Carinho', 'carinho', '💗'],
  ['Brincar', 'bola', '⚽'],
  ['Treinar', 'treinar', '🎯'],
  ['Horta', 'horta', '🌱'],
  ['Colher frutas', 'frutas', '🍎'],
  ['Pescar', 'pescar', '🎣'],
  ['Minerar', 'minerar', '⛏️'],
  ['Fundir', 'fundir', '🔥'],
  ['Cozinhar', 'cozinhar', '🍲'],
  ['Recolher ovos e leite', 'recolher', '🥚'],
];
let data,
  G,
  imgs = {},
  st = { forma: 'forma1', zoom: 3.5, whole: false, hora: 'agora', seed: 'carrot', speed: 'real' },
  objs = [];
const pet = {
  x: 190,
  y: 212,
  face: 1,
  anim: 'parado',
  t: 0,
  state: 'idle',
  timer: 2,
  path: [],
  fx: [],
  arc: 0,
  over: null,
  label: '',
};
const cam = { x: 190, y: 205 };
const O = (tag) => objs.find((o) => o.tag === tag);
const cxo = (o) => o.x + o.w / 2;

function load(src) {
  return new Promise((r, j) => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = j;
    i.src = 'arte/' + src;
  });
}
// 23/12 AGUA: mapa fixo do que e agua (lago + tudo que esta dentro dele: vitorias-regias, pedras, juncos + riacho), com folga dos lados.
// Vale por cima de G.walk em qualquer busca de caminho. No pier so existe o corredor central (linha 52, y=210).
let AGUA = null;
const PIER_LIN = 52,
  PIER_C0 = 104,
  PIER_C1 = 121;
const seco = (r, c) => !AGUA || !AGUA[r] || !AGUA[r][c],
  andavel = (r, c) => r >= 0 && c >= 0 && r < G.rows && c < G.cols && G.walk[r][c] === '1' && seco(r, c);
const molhado = (x, y) => !seco(Math.floor(y / G.cell), Math.floor(x / G.cell));
function initAgua() {
  const L = data.map.lake;
  if (!L || !LAKED) return;
  AGUA = null;
  const R = G.rows,
    C = G.cols,
    cell = G.cell,
    w = Array.from({ length: R }, () => new Uint8Array(C));
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (wetCell(r, c)) w[r][c] = 1;
  if (imgs.rio) {
    const k = document.createElement('canvas');
    k.width = RIO.fw;
    k.height = RIO.fh;
    const x = k.getContext('2d');
    x.drawImage(imgs.rio, 0, 0);
    const d = x.getImageData(0, 0, RIO.fw, RIO.fh).data;
    for (let r = 0; r * cell < RIO.cut; r++)
      for (let c = 0; c < C; c++) {
        let n = 0;
        for (let j = 0.5; j < 4; j++)
          for (let i = 0.5; i < 4; i++) {
            const px = Math.floor((c * cell + i - RIO.x) / RIO.k),
              py = Math.floor((r * cell + j - RIO.y) / RIO.k);
            if (px < 0 || py < 0 || px >= RIO.fw || py >= RIO.fh) continue;
            const q = (py * RIO.fw + px) * 4;
            if (d[q + 3] > 200 && d[q + 2] > d[q] + 55 && d[q + 2] > 110) n++;
          }
        if (n >= 2) w[r][c] = 1;
      }
  }
  for (let r = 48; r <= 56; r++) for (let c = 108; c <= 125; c++) w[r][c] = 1; // o pier inteiro conta como agua...
  const r0 = Math.floor(L.y / cell),
    r1 = Math.ceil((L.y + L.h) / cell),
    c0 = Math.floor(L.x / cell),
    c1 = Math.ceil((L.x + L.w) / cell),
    out = new Set(),
    q = [];
  for (let r = r0 - 1; r <= r1; r++)
    for (let c = c0 - 1; c <= c1; c++)
      if (r < r0 || r >= r1 || c < c0 || c >= c1) {
        q.push([r, c]);
        out.add(r * C + c);
      }
  while (q.length) {
    const [r, c] = q.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const y = r + a,
        x = c + b,
        k = y * C + x;
      if (y < r0 || y >= r1 || x < c0 || x >= c1 || w[y][x] || out.has(k)) continue;
      out.add(k);
      q.push([y, x]);
    }
  }
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (!out.has(r * C + c)) w[r][c] = 1; // ilhas dentro do lago tambem
  const f = w.map((l) => l.slice());
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      if (w[r][c]) {
        if (c) f[r][c - 1] = 1;
        if (c < C - 1) f[r][c + 1] = 1;
      }
  for (let c = PIER_C0; c <= PIER_C1; c++) {
    f[PIER_LIN][c] = 0;
    if (Array.isArray(G.walk[PIER_LIN])) G.walk[PIER_LIN][c] = '1';
  } // ...menos o corredor do meio das tabuas
  AGUA = f;
  // cantinhos da margem sem ligacao com o resto do mapa viram agua, para ele nunca ficar ilhado
  const vis = new Set(),
    p = [];
  let s = null;
  for (let c = PIER_C0 - 1; c > 40 && !s; c--) if (andavel(PIER_LIN + 6, c)) s = [PIER_LIN + 6, c];
  if (!s) return;
  p.push(s);
  vis.add(s[0] * C + s[1]);
  while (p.length) {
    const [r, c] = p.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const y = r + a,
        x = c + b,
        k = y * C + x;
      if (vis.has(k) || !andavel(y, x)) continue;
      vis.add(k);
      p.push([y, x]);
    }
  }
  if (vis.size > 2000)
    for (let r = r0 - 3; r < r1 + 3; r++)
      for (let c = c0 - 3; c < c1 + 3; c++) if (andavel(r, c) && !vis.has(r * C + c)) f[r][c] = 1;
}
function free(x, y) {
  const c = Math.floor(x / G.cell),
    r = Math.floor(y / G.cell);
  return r >= 0 && r < G.rows && c >= 0 && c < G.cols && G.walk[r][c] === '1' && seco(r, c);
}
function nearestFree(x, y) {
  const c0 = Math.floor(x / G.cell),
    r0 = Math.floor(y / G.cell);
  for (let d = 0; d < 40; d++)
    for (let dr = -d; dr <= d; dr++)
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
        const r = r0 + dr,
          c = c0 + dc;
        if (andavel(r, c)) return [c * G.cell + 2, r * G.cell + 2];
      }
  return [x, y];
}
function clear(a, b, c, d) {
  const n = Math.ceil(Math.hypot(c - a, d - b) / 2);
  for (let i = 1; i <= n; i++) if (!free(a + ((c - a) * i) / n, b + ((d - b) * i) / n)) return false;
  return true;
}
// tamanho do pedaco de chao ligado a (r,c), contando no maximo ate lim
function pedaco(r, c, lim) {
  const C = G.cols,
    v = new Set([r * C + c]),
    p = [[r, c]];
  while (p.length && v.size < lim) {
    const [a, b] = p.pop();
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = (a + i) * C + b + j;
      if (!v.has(k) && andavel(a + i, b + j)) {
        v.add(k);
        p.push([a + i, b + j]);
      }
    }
  }
  return v.size;
}
// preso num cantinho fechado: o ponto mais perto (ate 48 px, sem cruzar agua) que pertence ao mapa de verdade
function saida(x, y) {
  const r = Math.floor(y / G.cell),
    c = Math.floor(x / G.cell),
    L = [];
  for (let i = -12; i <= 12; i++)
    for (let j = -12; j <= 12; j++) if (andavel(r + i, c + j)) L.push([i * i + j * j, r + i, c + j]);
  L.sort((a, b) => a[0] - b[0]);
  for (const [d, a, b] of L) {
    const X = b * G.cell + 2,
      Y = a * G.cell + 2;
    let ok = true;
    for (let k = 1; k <= 12 && ok; k++) ok = !molhado(x + ((X - x) * k) / 12, y + ((Y - y) * k) / 12);
    if (ok && pedaco(a, b, 400) >= 400) return [X, Y];
  }
  return null;
}
function findPath(x0, y0, x1, y1) {
  if (AGUA && !free(x0, y0)) {
    const n = nearestFree(x0, y0);
    if (free(n[0], n[1])) return [n, ...findPath(n[0], n[1], x1, y1)];
  } // comecou em lugar bloqueado: primeiro sai para o ponto livre
  let [ex, ey] = free(x1, y1) ? [x1, y1] : nearestFree(x1, y1);
  const C = G.cols,
    R = G.rows,
    sc = Math.floor(x0 / G.cell),
    sr = Math.floor(y0 / G.cell),
    TC = Math.floor(ex / G.cell),
    TR = Math.floor(ey / G.cell);
  let tc = TC,
    tr = TR;
  const prev = new Int32Array(C * R).fill(-2),
    q = new Int32Array(C * R);
  let h = 0,
    t = 0;
  q[t++] = sr * C + sc;
  prev[sr * C + sc] = -1;
  while (h < t) {
    const k = q[h++],
      c = k % C,
      r = (k - c) / C;
    if (c === tc && r === tr) break;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const nc = c + dc,
        nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= C || nr >= R) continue;
      const nk = nr * C + nc;
      if (prev[nk] !== -2 || !andavel(nr, nc)) continue;
      if (dc && dr && (!andavel(r, nc) || !andavel(nr, c))) continue;
      prev[nk] = k;
      q[t++] = nk;
    }
  }
  let k = tr * C + tc;
  if (prev[k] === -2 && t < 400) {
    const n = saida(x0, y0);
    if (n) return [n, ...findPath(n[0], n[1], x1, y1)];
  }
  if (prev[k] === -2) {
    let bd = 1e9;
    for (let i = 0; i < t; i++) {
      const c = q[i] % C,
        r = (q[i] - c) / C,
        d = (c - tc) ** 2 + (r - tr) ** 2;
      if (d < bd && (i || t === 1)) {
        bd = d;
        k = q[i];
      }
    } // destino sem caminho: vai so ate o ponto mais perto que da para alcancar (nunca em linha reta)
    ex = (k % C) * G.cell + 2;
    ey = Math.floor(k / C) * G.cell + 2;
  }
  const pts = [];
  while (k !== -1) {
    pts.unshift([(k % C) * G.cell + 2, Math.floor(k / C) * G.cell + 2]);
    k = prev[k];
  }
  pts.shift();
  pts.push([ex, ey]);
  const out = [];
  let cx = x0,
    cy = y0,
    i = 0;
  while (i < pts.length) {
    let j = pts.length - 1;
    for (; j > i; j--) if (clear(cx, cy, pts[j][0], pts[j][1])) break;
    out.push(pts[j]);
    [cx, cy] = pts[j];
    i = j + 1;
  }
  return out;
}
// 23/12 POSES DE HOME OFFICE dos filhotes (GPT): atlas separados <forma>_ho.webp; anim 'ho_<nome>'
const HO = {
  forma1: {
    scale: 0.14285714285714285,
    w: 176,
    h: 181,
    ax: 78,
    ay: 177,
    anims: {
      trabalhando: { y: 0, n: 6, fps: 5 },
      cafe: { y: 181, n: 6, fps: 3 },
      lendo: { y: 362, n: 6, fps: 2 },
      pausa: { y: 543, n: 6, fps: 3 },
    },
  },
  tubarao1: {
    scale: 0.14285714285714285,
    w: 176,
    h: 159,
    ax: 83,
    ay: 155,
    anims: {
      trabalhando: { y: 0, n: 6, fps: 5 },
      cafe: { y: 159, n: 6, fps: 3 },
      lendo: { y: 318, n: 6, fps: 2 },
      pausa: { y: 477, n: 6, fps: 3 },
    },
  },
  bode1: {
    scale: 0.14285714285714285,
    w: 179,
    h: 177,
    ax: 73,
    ay: 173,
    anims: {
      trabalhando: { y: 0, n: 6, fps: 5 },
      cafe: { y: 177, n: 6, fps: 3 },
      lendo: { y: 354, n: 6, fps: 2 },
      pausa: { y: 531, n: 6, fps: 3 },
    },
  },
};
const SU = {
  forma1: {
    scale: 0.14285714285714285,
    w: 175,
    h: 150,
    ax: 76,
    ay: 146,
    anims: {
      borboleta: { y: 0, n: 6, fps: 2 },
      sacudindo: { y: 150, n: 6, fps: 8 },
      flor: { y: 300, n: 6, fps: 8 },
      acenando: { y: 450, n: 6, fps: 4 },
    },
  },
  tubarao1: {
    scale: 0.14285714285714285,
    w: 163,
    h: 137,
    ax: 76,
    ay: 133,
    anims: {
      borboleta: { y: 0, n: 6, fps: 2 },
      sacudindo: { y: 137, n: 6, fps: 8 },
      flor: { y: 274, n: 6, fps: 8 },
      acenando: { y: 411, n: 6, fps: 4 },
    },
  },
  bode1: {
    scale: 0.14285714285714285,
    w: 159,
    h: 157,
    ax: 70,
    ay: 153,
    anims: {
      borboleta: { y: 0, n: 6, fps: 2 },
      sacudindo: { y: 157, n: 6, fps: 8 },
      flor: { y: 314, n: 6, fps: 8 },
      acenando: { y: 471, n: 6, fps: 4 },
    },
  },
};
const JD = {
  forma1: {
    carretel: [
      [26.4, -39.7],
      [29.7, -43.4],
      [34.6, -53.0],
      [35.7, -55.5],
      [31.1, -55.3],
      [26.7, -40.7],
    ],
    scale: 0.14285714285714285,
    w: 163,
    h: 166,
    ax: 76,
    ay: 162,
    anims: {
      banho: { y: 0, n: 6, fps: 4 },
      espuma: { y: 166, n: 6, fps: 3 },
      pipa: { y: 332, n: 6, fps: 4 },
      cheirando: { y: 498, n: 6, fps: 3 },
    },
  },
  tubarao1: {
    carretel: [
      [35.2, -43.1],
      [34.5, -51.0],
      [34.8, -53.6],
      [34.1, -52.8],
      [34.5, -53.9],
      [29.3, -41.3],
    ],
    scale: 0.14285714285714285,
    w: 164,
    h: 160,
    ax: 79,
    ay: 156,
    anims: {
      banho: { y: 0, n: 6, fps: 4 },
      espuma: { y: 160, n: 6, fps: 3 },
      pipa: { y: 320, n: 6, fps: 4 },
      cheirando: { y: 480, n: 6, fps: 3 },
    },
  },
  bode1: {
    carretel: [
      [28, -47],
      [25, -53],
      [26, -54],
      [31, -57],
      [29, -53],
      [29, -47],
    ],
    scale: 0.14285714285714285,
    w: 145,
    h: 151,
    ax: 71,
    ay: 147,
    anims: {
      banho: { y: 0, n: 6, fps: 4 },
      espuma: { y: 151, n: 6, fps: 3 },
      pipa: { y: 302, n: 6, fps: 4 },
      cheirando: { y: 453, n: 6, fps: 3 },
    },
  },
};
const A = (n) => {
    if (n.startsWith('jd_')) {
      const h = JD[st.forma],
        m = h && h.anims[n.slice(3)];
      if (m && imgs['jd_' + st.forma])
        return { ...m, w: h.w, h: h.h, ax: h.ax, ay: h.ay, ho: h.scale / data[st.forma].scale, im: 'jd_' + st.forma };
      n = 'feliz';
    }
    if (n.startsWith('su_')) {
      const h = SU[st.forma],
        m = h && h.anims[n.slice(3)];
      if (m && imgs['su_' + st.forma])
        return { ...m, w: h.w, h: h.h, ax: h.ax, ay: h.ay, ho: h.scale / data[st.forma].scale, im: 'su_' + st.forma };
      n = 'feliz';
    }
    if (n.startsWith('ho_')) {
      const h = HO[st.forma],
        m = h && h.anims[n.slice(3)];
      if (m && imgs['ho_' + st.forma])
        return { ...m, w: h.w, h: h.h, ax: h.ax, ay: h.ay, ho: h.scale / data[st.forma].scale };
    }
    const an = data[st.forma].anims;
    let k = n,
      g = 0;
    while (!an[k] && g++ < 6) k = FALLBACK[k] || 'andando_lado';
    const a = an[k] || an.andando_lado;
    return k === n || k !== 'andando_lado' || n.startsWith('andando') ? a : { ...a, n: 1, fps: 1 };
  },
  SC = () => data[st.forma].scale;
function setAnim(a) {
  if (pet.anim !== a) {
    pet.anim = a;
    pet.t = 0;
  }
}
function say(l) {
  pet.label = l;
  $s.textContent =
    l.charAt(0).toUpperCase() +
    l.slice(1) +
    (typeof CARE !== 'undefined' && CARE && CARE.n > 1 ? ` · ${CARE.i} de ${CARE.n}` : '');
}
function goTo(x, y, then, label, exact) {
  if (pet.under && species() === 'tubarao') pet.shake = 1;
  pet.walkAs = null;
  fishing = null;
  pet.dive = null;
  pet.under = false;
  pet.arc = 0;
  pet.path = findPath(pet.x, pet.y, x, y);
  if (
    exact &&
    !molhado(x, y) &&
    pet.path.length &&
    Math.hypot(pet.path[pet.path.length - 1][0] - x, pet.path[pet.path.length - 1][1] - y) < 24
  )
    pet.path.push([x, y]);
  pet.state = 'walk';
  pet.after = then || null;
  pet.over = null;
  pet.run = false;
  say(label || 'andando');
}
function act(anim, secs, label, face, onEnd) {
  if (pet.under && species() === 'tubarao') pet.shake = 1;
  pet.walkAs = null;
  pet.work = null;
  pet.fr = null;
  pet.dive = null;
  pet.under = false;
  pet.arc = 0;
  if (!anim.startsWith('pesca_')) fishing = null;
  pet.state = 'act';
  setAnim(anim);
  pet.dur = secs;
  pet.endAct = onEnd || null;
  if (face) pet.face = face;
  say(label);
}
function idle() {
  pet.state = 'idle';
  pet.timer = 1.5 + Math.random() * 2.5;
  pet.over = null;
  setAnim('parado');
  say('parado');
}
function burst(kind, n) {
  for (let i = 0; i < n; i++)
    pet.fx.push({
      kind,
      x: (Math.random() - 0.5) * 14,
      y: -4 - Math.random() * 6,
      vy: -10 - Math.random() * 8,
      life: 1.4 + Math.random() * 0.6,
    });
}
function loops(n, k) {
  const a = A(n);
  return (a.n / a.fps) * k;
}
// stand so that the sprite's reach lands on the object's right edge
function reachPoint(o, anim) {
  const a = A(anim);
  if (a.clean) {
    const tip = anim === 'boneco' ? o.x + o.w * 0.35 : o.x + o.w / 2;
    return [tip - a.rx * SC() + 1, o.base - 1];
  }
  return [o.x + o.w - 1 - a.rx * SC(), o.base - 1];
}

const ORD = {
  recolher() {
    const ts = ['g', 'v'].filter((t) => farmHas(t));
    if (!ts.length) {
      say('ainda não tem galinheiro nem estábulo');
      return idle();
    }
    eco.farmDay = dayKey();
    const step = (i) => {
      if (i >= ts.length) return idle();
      const t = ts[i],
        o = farmObj(t),
        [tx, ty] = nearestFree(o.x + o.w / 2, o.base + 5);
      goTo(
        tx,
        ty,
        () => {
          const n = farmTake(t);
          act(
            'cavando',
            loops('cavando', 1),
            n
              ? t === 'g'
                ? 'pegando os ovos'
                : 'tirando o leite'
              : t === 'g'
                ? 'ainda não tem ovo'
                : 'ainda não tem leite',
            1,
            () => {
              if (n) {
                gain(FARM_DEF[t].prod, n);
                burst('note', 2);
              }
              step(i + 1);
            },
          );
        },
        t === 'g' ? 'indo ao galinheiro' : 'indo ao estábulo',
        true,
      );
    };
    step(0);
  },
  hoPausa() {
    if (!hoGo('pausa')) idle();
  },
  comer() {
    const o = O('bowl'),
      [x, y] = reachPoint(o, 'comendo');
    const semB = !eco.pote.includes('berry') && eco.pote.length < BOWL_MAX,
      bagB = semB && eco.bag.berry > 0,
      bauB = semB && !bagB && eco.bau.berry > 0,
      pega = (src) => takeFood(src, src.berry > 0 ? Math.min(3, src.berry) : 1, 1);
    if (!eco.pote.length || bagB || bauB) {
      const fromBag = !bauB && hasAuto(eco.bag),
        fromBau = hasAuto(eco.bau);
      if (fromBag) {
        pega(eco.bag);
        ecoInfo();
        return goTo(
          x,
          y,
          () => {
            pet.over = o;
            act('cavando', loops('cavando', 1), 'enchendo o potinho', 1, () => {
              burst('note', 1);
              setTimeout(ORD.comer, 0);
            });
          },
          'levando comida pro potinho',
          true,
        );
      }
      if (fromBau) {
        const c = O('chest');
        return goTo(
          cxo(c),
          c.base + 5,
          () => {
            pet.face = 1;
            act('feliz', loops('feliz', 1), 'pegando comida no baú', 1, () => {
              pega(eco.bau);
              ecoInfo();
              goTo(
                x,
                y,
                () => {
                  pet.over = o;
                  act('cavando', loops('cavando', 1), 'enchendo o potinho', 1, () => setTimeout(ORD.comer, 0));
                },
                'levando comida pro potinho',
                true,
              );
            });
          },
          'indo buscar comida no baú',
          true,
        );
      }
      say('sem comida: colha ou pesque');
      return act('triste', loops('triste', 1), 'potinho vazio…');
    }
    goTo(
      x,
      y,
      () => {
        pet.over = o;
        act('comendo', loops('comendo', 3), 'comendo do potinho', 1, () => {
          const fk = eco.pote.splice(Math.max(0, eco.pote.indexOf('berry')), 1)[0];
          if (!fk) return;
          addNeed('food', FOODVAL(fk));
          if (fk in DISH) burst('heart', 2);
          burst('note', 1);
          ecoInfo();
          save();
        });
      },
      'indo até o potinho',
      true,
    );
  },
  dormir() {
    const o = O('nest');
    goTo(
      o.x + o.w / 2,
      o.base - 3,
      () => {
        pet.sleepOn = o;
        act('dormindo', Math.max(9, (100 - needs.energy) / 8 + 4), 'dormindo no ninho', 1, () => {
          pet.sleepOn = null;
        });
      },
      'indo para o ninho',
      true,
    );
  },
  carinho() {
    act('carinho', loops('carinho', 3), 'recebendo carinho');
    burst('heart', 6);
    addNeed('love', 35);
  },
  feliz() {
    act('feliz', loops('feliz', 3), 'feliz');
    burst('note', 4);
  },
  triste() {
    act('triste', loops('triste', 2), 'tristinho');
  },
  surpreso() {
    act('surpreso', loops('surpreso', 2), 'surpreso');
  },
  cozinhar() {
    openPot('cozinha');
  },
  fundir() {
    openPot('forno');
  },
  // the actual work, after the ingredients were chosen in the pot window (pet.sel = [a,b])
  cozinharJa() {
    const [a, b, n = 1] = pet.sel || [],
      r = recipeOf(a, b);
    if (!DISH[r] || have(a) < (a === b ? 2 : 1) || have(b) < 1) return idle();
    const o = O('campfire'),
      fast = species() === 'bode',
      T = fast ? 5 : 10;
    if (!o || o.hidden) {
      toast('Não achei a fogueira com panela no mapa.');
      return idle();
    }
    const [tx, ty] = nearestFree(o.x + o.w + 7, o.base + 2);
    goTo(
      tx,
      ty,
      () => {
        pet.face = tx < o.x + o.w / 2 ? 1 : -1;
        const N = Math.max(1, a === b ? Math.min(n, Math.floor(have(a) / 2)) : Math.min(n, have(a), have(b)));
        useUp(a, N);
        useUp(b, N);
        ecoInfo();
        // vários pratos = uma panelada só, e a barrinha conta o tempo total (10 s por prato)
        act(
          'parado',
          T * N,
          (fast ? 'cozinhando (rapidinho!)' : 'cozinhando ' + DISH[r].name.toLowerCase()) + (N > 1 ? ' ×' + N : ''),
          -1,
          () => {
            let got = 0;
            for (let i = 0; i < N; i++) got += fast && Math.random() < 0.3 ? 2 : 1;
            eco.bau[r] = (eco.bau[r] || 0) + got;
            sfx('done');
            ecoInfo();
            burst('note', 3);
            toast(
              (N > 1
                ? got + '× ' + DISH[r].name
                : got > 1
                  ? DISH[r].name + ' caprichado! (2)'
                  : DISH[r].name + ' pronto!') +
                (got > N && N > 1 ? ' (com capricho!)' : '') +
                ' Foi pro baú.',
            );
            save();
          },
        );
        pet.work = { icon: r, anim: 'parado' };
        for (let i = 0; i < Math.ceil((T * N) / 1.2); i++)
          wfx.push({ k: 'steam', x: o.x + o.w * 0.5, y: o.y + o.h * 0.3, vy: -6, life: 1.6, delay: i * 1.2 });
      },
      'indo cozinhar',
      true,
    );
  },
  fundirJa() {
    const [a, b, n = 1] = pet.sel || [],
      k = smeltOf(a, b);
    if (!k || k === 'nao' || have(a) < 2) {
      toast('Não deu para fundir: precisa de 2 minérios iguais.');
      return idle();
    }
    const o = O('furnace'),
      fast = species() === 'bode',
      T = fast ? 5 : 10;
    if (!o || o.hidden) {
      toast('Ainda não temos fundição: compre na Lojinha.');
      return idle();
    }
    const [tx, ty] = nearestFree(o.x + o.w / 2, o.base + 5);
    goTo(
      tx,
      ty,
      () => {
        pet.face = tx < o.x + o.w / 2 ? 1 : -1;
        const N = Math.max(1, Math.min(n, Math.floor(have(a) / 2)));
        useUp(a, 2 * N);
        ecoInfo();
        act(
          'parado',
          T * N,
          (fast ? 'fundindo (rapidinho!)' : 'fundindo ' + NAME[a].toLowerCase()) + (N > 1 ? ' ×' + N : ''),
          -1,
          () => {
            let got = 0;
            for (let i = 0; i < N; i++) got += fast && Math.random() < 0.3 ? 2 : 1;
            eco.bau[k] = (eco.bau[k] || 0) + got;
            sfx('done');
            ecoInfo();
            burst('note', 3);
            toast(
              (N > 1
                ? got + '× ' + BAR[k].name
                : got > 1
                  ? BAR[k].name + ' caprichada! (2)'
                  : BAR[k].name + ' pronta!') + ' Foi pro baú.',
            );
            save();
          },
        );
        pet.work = { icon: k, anim: 'parado' };
        for (let i = 0; i < Math.ceil((T * N) / 0.5); i++)
          wfx.push({
            k: 'spark',
            x: o.x + o.w / 2 + (Math.random() - 0.5) * 6,
            y: o.base - o.h * 0.25,
            vx: (Math.random() - 0.5) * 8,
            vy: -8 - Math.random() * 8,
            g: 0,
            life: 0.5 + Math.random() * 0.5,
            delay: i * 0.5,
          });
      },
      'levando minério pra fundição',
      true,
    );
  },
  arar() {
    farm('arar');
  },
  plantar() {
    farm('plantar');
  },
  regar() {
    farm('regar');
  },
  colher() {
    farm('colher');
  },
  frutas() {
    let c = fruitObjs.filter((o) => !o.hidden && fruitReady(o));
    if (needs.food <= FOME_SO && berryMadura()) c = c.filter((o) => o.fruit === 'berry');
    if (!c.length) {
      pet.timer = 1;
      return idle();
    }
    c.sort((a, b) => Math.hypot(cxo(a) - pet.x, a.base - pet.y) - Math.hypot(cxo(b) - pet.x, b.base - pet.y));
    const o = c[0],
      F = FRUIT[o.fruit];
    const [tx, ty] = nearestFree(o.x + o.w / 2, o.base + 4);
    goTo(
      tx,
      ty,
      () => {
        pet.face = tx < o.x + o.w / 2 ? 1 : -1;
        o.shakeUntil = performance.now() + (o.fruit === 'apple' ? 2600 : 0);
        act('cavando', loops('cavando', 2), F.label, 0, () => {
          if (!fruitReady(o)) return;
          eco.fruit[o.id] = Date.now() + (o.fdays || F.days) * DAY() * 1000;
          gain(o.fruit, F.n);
          burst('note', 2);
          if (c.length > 1 && needs.food > FOME_SO) pet.chain = ['frutas'];
        });
      },
      'indo ' + F.label,
      true,
    );
  },
  horta() {
    const has = Object.values(eco.seeds).some((n) => n > 0);
    for (const t of ['colher', 'regar', 'plantar', 'arar']) {
      if (t === 'plantar' && !has) continue;
      if (pickPlot(t)) {
        pet.hortaLoop = true;
        return farm(t);
      }
    }
    pet.hortaLoop = false;
    if (fruitObjs.some((o) => !o.hidden && fruitReady(o))) return ORD.frutas();
    act(
      'feliz',
      loops('feliz', 1),
      has || !pickPlot('plantar') ? 'a horta está em dia' : 'acabaram as sementes: compre no Baú',
    );
    if (!has && pickPlot('plantar')) notify('sementes', 'acabaram as sementes! compre no Baú', 300);
  },
  treinar() {
    pet.chain = ['pular', 'correr', 'feliz'];
    ORD.boneco();
  },
  boneco() {
    const o = O('dummy'),
      [x, y] = reachPoint(o, 'boneco');
    goTo(
      x,
      y,
      () => {
        pet.over = o;
        act('boneco', loops('boneco', 3), 'treinando no boneco', 1);
      },
      'indo até o boneco',
      true,
    );
  },
  pular() {
    const h = O(Math.random() < 0.5 ? 'hurdle' : 'hurdle2') || O('hurdle');
    const y = Math.round(h.base - h.h * 0.3);
    goTo(
      h.x - 16,
      y,
      () => {
        pet.face = 1;
        pet.path = [[h.x + h.w + 16, y]];
        pet.state = 'walk';
        pet.run = true;
        pet.jumpOver = h;
        pet.sleepOn = h;
        pet.after = () => {
          pet.sleepOn = null;
          idle();
        };
        say('pulando o obstáculo');
      },
      'indo até o obstáculo',
      true,
    );
  },
  correr() {
    let pts = [],
      x = pet.x,
      y = pet.y;
    for (const p of [
      [370, 346],
      [470, 356],
      [500, 306],
      [390, 296],
    ]) {
      const leg = findPath(x, y, p[0], p[1]);
      pts.push(...leg);
      [x, y] = leg[leg.length - 1];
    }
    pts.length = Math.min(pts.length, Math.max(6, Math.floor(pts.length * 0.5)));
    pet.path = pts;
    pet.state = 'walk';
    pet.after = idle;
    pet.over = null;
    say('correndo');
    pet.run = true;
  },
  bola() {
    kicks = 3;
    chaseBall();
  },
  pescar() {
    fishGo();
  },
  guardar() {
    if (!Object.keys(eco.bag).length) {
      say('a mochila está vazia');
      return idle();
    }
    const c = O('chest');
    goTo(
      cxo(c),
      c.base + 5,
      () => {
        pet.face = 1;
        act('feliz', loops('feliz', 1), 'guardando no baú', 1, () => {
          for (const [k, n] of Object.entries(eco.bag)) eco.bau[k] = (eco.bau[k] || 0) + n;
          eco.bag = {};
          ecoInfo();
          save();
        });
        burst('note', 2);
      },
      'levando as coisas pro baú',
      true,
    );
  },
  minerar() {
    mineGo();
  },
};
let kicks = 0;
