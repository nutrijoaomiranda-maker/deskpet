// ---- FAZENDINHA: produção 1 ovo/galinha/dia e 1 leite/vaca/dia, acumula no máximo 2 dias (também com o jogo fechado). Sem fome, doença ou morte.
const FARM_ANIM = {
  g: {
    w: 91,
    h: 86,
    ax: 44,
    ay: 82,
    escala: 0.16666666666666666,
    anims: {
      andando: { linha: 0, n: 4 },
      ciscando: { linha: 1, n: 4 },
      parada: { linha: 2, n: 4 },
      deitada: { linha: 3, n: 4 },
    },
  },
  v: {
    w: 234,
    h: 166,
    ax: 122,
    ay: 155,
    escala: 0.16666666666666666,
    anims: {
      andando: { linha: 0, n: 4 },
      pastando: { linha: 1, n: 4 },
      parada: { linha: 2, n: 4 },
      deitada: { linha: 3, n: 4 },
    },
  },
};
const FARM_DEF = {
  g: {
    item: 'fz_galinheiro',
    max: 4,
    extra: 100,
    prod: 'egg',
    nome: 'Galinha',
    img: 'galinha',
    act: 'ciscando',
    sp: 9,
  },
  v: { item: 'fz_estabulo', max: 2, extra: 350, prod: 'milk', nome: 'Vaca', img: 'vaca', act: 'pastando', sp: 5 },
};
const farmObj = (t) => objs.find((o) => o.tag === 'it' && o.ik === FARM_DEF[t].item && !o.obra);
const farmHas = (t) => !!farmObj(t);
function farmState(t) {
  eco.farm = eco.farm || {};
  const F = eco.farm[t] || (eco.farm[t] = { n: 0, t: 0 });
  if (farmHas(t) && !F.n) {
    F.n = 1;
    F.t = Date.now();
  }
  return F;
}
function farmReady(t) {
  const F = farmState(t);
  if (!farmHas(t) || !F.n) return 0;
  const d = Math.min(2, Math.floor((Date.now() - F.t) / (DAY() * 1000)));
  return d * F.n;
}
function farmTake(t) {
  const F = farmState(t),
    D = DAY() * 1000,
    d = Math.floor((Date.now() - F.t) / D);
  const n = Math.min(2, d) * F.n;
  F.t = d > 2 ? Date.now() : F.t + d * D;
  return n;
}
function farmCards() {
  let h = '';
  for (const t of ['g', 'v']) {
    const D = FARM_DEF[t],
      F = farmState(t);
    if (!farmHas(t) || F.n >= D.max) continue;
    h += `<div class="card"><img src="${farmThumb(t)}" alt=""><div class="nm">Mais uma ${D.nome.toLowerCase()} (${F.n} de ${D.max})</div><div style="font-size:11px;color:#7a6a4a">+1 ${D.prod === 'egg' ? 'ovo' : 'leite'} por dia</div><div class="bt"><button class="go" data-s="bicho" data-k="${t}" ${eco.coins < D.extra ? 'disabled' : ''}>${IC2('moeda', 16)} ${D.extra}</button></div></div>`;
  }
  return h;
}
function farmBuy(t) {
  const D = FARM_DEF[t],
    F = farmState(t);
  if (!D || !farmHas(t) || F.n >= D.max || eco.coins < D.extra) return;
  eco.coins -= D.extra;
  F.n++;
  farmSync();
  toast(`${D.nome} nova na fazendinha!`);
  ecoInfo();
  save();
}
const FTH = {};
function farmThumb(t) {
  if (FTH[t]) return FTH[t];
  const A = FARM_ANIM[t],
    IM = imgs[FARM_DEF[t].img];
  if (!IM) return '';
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    sc = Math.min(60 / A.w, 60 / A.h);
  x.drawImage(IM, 0, 2 * A.h, A.w, A.h, 32 - (A.w * sc) / 2, 62 - A.h * sc, A.w * sc, A.h * sc);
  return (FTH[t] = c.toDataURL());
}
// bichos soltos perto da casa deles: andam, ciscam/pastam, param; deitam à noite. Não atravessam água nem objetos; não bloqueiam o bichinho.
let FA = [];
function farmSync() {
  for (const t of ['g', 'v']) {
    const o = farmObj(t),
      n = o ? farmState(t).n : 0;
    let L = FA.filter((a) => a.t === t);
    while (L.length < n) {
      const [x, y] = nearestFree(o.x + o.w / 2 + (Math.random() - 0.5) * 30, o.base + 10 + Math.random() * 10);
      const a = { t, x, y, st: 'parada', tt: 1 + Math.random() * 3, f: 1, ph: Math.random() * 9 };
      FA.push(a);
      L.push(a);
    }
    if (L.length > n) FA = FA.filter((a) => a.t !== t || L.indexOf(a) < n);
  }
}
function farmTick(dt) {
  if (!FA.length) return;
  const night = nightNow();
  for (const a of FA) {
    const o = farmObj(a.t);
    if (!o) continue;
    const D = FARM_DEF[a.t];
    a.tt -= dt;
    if (night) {
      if (a.st !== 'deitada') {
        a.st = 'deitada';
      }
      continue;
    } else if (a.st === 'deitada') {
      a.st = 'parada';
      a.tt = 1;
    }
    if (a.st === 'andando') {
      const dx = a.tx - a.x,
        dy = a.ty - a.y,
        d = Math.hypot(dx, dy);
      if (d < 1 || a.tt <= 0) {
        a.st = Math.random() < 0.6 ? D.act : 'parada';
        a.tt = 2 + Math.random() * 5;
        continue;
      }
      const nx = a.x + (dx / d) * D.sp * dt,
        ny = a.y + (dy / d) * D.sp * dt;
      if (free(nx, ny)) {
        a.x = nx;
        a.y = ny;
        a.f = dx < 0 ? -1 : 1;
      } else {
        a.st = 'parada';
        a.tt = 1;
      }
    } else if (a.tt <= 0) {
      const cx = o.x + o.w / 2,
        cy = o.base + 14;
      for (let k = 0; k < 12; k++) {
        const tx = cx + (Math.random() - 0.5) * (a.t === 'v' ? 90 : 60),
          ty = cy + (Math.random() - 0.3) * (a.t === 'v' ? 50 : 36);
        if (free(tx, ty)) {
          a.tx = tx;
          a.ty = ty;
          a.st = 'andando';
          a.tt = 8;
          break;
        }
      }
      if (a.st !== 'andando') {
        a.st = 'parada';
        a.tt = 2;
      }
    }
  }
}
function drawAnimal(a) {
  const A = FARM_ANIM[a.t],
    IM = imgs[FARM_DEF[a.t].img];
  if (!IM) return;
  const an = A.anims[a.st] || A.anims.parada,
    fps = a.st === 'andando' ? 6 : a.st === 'deitada' ? 1.5 : 3,
    i = Math.floor((performance.now() / 1000) * fps + a.ph) % an.n,
    sc = A.escala * (a.t === 'v' ? 0.85 : 1);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,10,.22)';
  ctx.beginPath();
  ctx.ellipse(a.x, a.y, A.w * sc * 0.3, A.w * sc * 0.08, 0, 0, 7);
  ctx.fill();
  ctx.translate(a.x, a.y);
  ctx.scale(a.f * sc, sc);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(IM, i * A.w, an.linha * A.h, A.w, A.h, -A.ax, -A.ay, A.w, A.h);
  ctx.restore();
}
// ---- áreas do mapa que se desbloqueiam (aprovado 22/12): pomar (casa 3) e mata do leste (casa 4). Abrem pela plaquinha na borda ou pela Lojinha.
// AREAS = quadradinhos (16 px) escurecidos no chao.png; chao_aberto.png tem a grama clara para desenhar por cima quando abre.
// 22/12 21:00 MAPA MAIOR À DIREITA (pedido dela): +192 px (12 quadradinhos). Nada do que existe muda de lugar (x continua igual), o chão novo é grama.
// A mata do leste vira FLORESTA DE PINHEIROS: cresce para dentro da faixa nova (colunas 44-54); os carvalhos dela viram pinheiros; cogumelos espalhados.
const EXT_W = 384,
  EXT_C = 24; // 21:02 ela pediu o dobro: 704→1088
function widenMap() {
  const m = data.map;
  if (m.w >= 704 + EXT_W) return;
  m.w += EXT_W;
  m.cols += EXT_C;
  G.cols += EXT_W / 4;
  G.walk = G.walk.map((r) => (typeof r === 'string' ? r : r.join('')) + '0'.repeat(EXT_W / 4));
}
const AREAS = {
  pomar: [
    [1, 17, 0],
    [2, 17, 0],
    [3, 17, 0],
    [4, 17, 0],
    [5, 17, 0],
    [6, 17, 0],
    [7, 17, 0],
    [8, 17, 0],
    [9, 17, 0],
    [10, 17, 0],
    [11, 17, 0],
    [12, 17, 0],
    [13, 17, 0],
    [1, 18, 0],
    [2, 18, 1],
    [3, 18, 1],
    [4, 18, 1],
    [5, 18, 1],
    [6, 18, 1],
    [7, 18, 1],
    [8, 18, 1],
    [9, 18, 1],
    [10, 18, 1],
    [11, 18, 1],
    [12, 18, 1],
    [13, 18, 0],
    [1, 19, 0],
    [2, 19, 1],
    [3, 19, 1],
    [4, 19, 1],
    [5, 19, 1],
    [6, 19, 1],
    [7, 19, 1],
    [8, 19, 1],
    [9, 19, 1],
    [10, 19, 1],
    [11, 19, 1],
    [12, 19, 1],
    [13, 19, 0],
    [1, 20, 0],
    [2, 20, 1],
    [3, 20, 1],
    [4, 20, 1],
    [5, 20, 1],
    [6, 20, 1],
    [7, 20, 1],
    [8, 20, 1],
    [9, 20, 1],
    [10, 20, 1],
    [11, 20, 1],
    [12, 20, 1],
    [13, 20, 0],
    [1, 21, 0],
    [2, 21, 1],
    [3, 21, 1],
    [4, 21, 1],
    [5, 21, 1],
    [6, 21, 1],
    [7, 21, 1],
    [8, 21, 1],
    [9, 21, 1],
    [10, 21, 1],
    [11, 21, 1],
    [12, 21, 1],
    [13, 21, 0],
    [1, 22, 0],
    [2, 22, 1],
    [3, 22, 1],
    [4, 22, 1],
    [5, 22, 1],
    [6, 22, 1],
    [7, 22, 1],
    [8, 22, 1],
    [9, 22, 1],
    [10, 22, 1],
    [11, 22, 1],
    [12, 22, 1],
    [13, 22, 0],
    [1, 23, 0],
    [2, 23, 1],
    [3, 23, 1],
    [4, 23, 1],
    [5, 23, 1],
    [6, 23, 1],
    [7, 23, 1],
    [8, 23, 1],
    [9, 23, 1],
    [10, 23, 1],
    [11, 23, 1],
    [12, 23, 1],
    [13, 23, 0],
    [1, 24, 0],
    [2, 24, 1],
    [3, 24, 1],
    [4, 24, 1],
    [5, 24, 1],
    [6, 24, 1],
    [7, 24, 1],
    [8, 24, 1],
    [9, 24, 1],
    [10, 24, 1],
    [11, 24, 1],
    [12, 24, 1],
    [13, 24, 0],
    [1, 25, 0],
    [2, 25, 1],
    [3, 25, 1],
    [4, 25, 1],
    [5, 25, 1],
    [6, 25, 1],
    [7, 25, 1],
    [8, 25, 1],
    [9, 25, 1],
    [10, 25, 1],
    [11, 25, 1],
    [12, 25, 1],
    [13, 25, 0],
    [1, 26, 0],
    [2, 26, 1],
    [3, 26, 1],
    [4, 26, 1],
    [5, 26, 1],
    [6, 26, 1],
    [7, 26, 1],
    [8, 26, 1],
    [9, 26, 1],
    [10, 26, 1],
    [11, 26, 1],
    [12, 26, 1],
    [13, 26, 0],
    [1, 27, 0],
    [2, 27, 1],
    [3, 27, 1],
    [4, 27, 1],
    [5, 27, 1],
    [6, 27, 1],
    [7, 27, 1],
    [8, 27, 1],
    [9, 27, 1],
    [10, 27, 1],
    [11, 27, 1],
    [12, 27, 1],
    [13, 27, 0],
  ],
  leste: [
    [40, 7, 0],
    [41, 7, 0],
    [42, 7, 0],
    [43, 7, 0],
    [40, 8, 0],
    [41, 8, 1],
    [42, 8, 1],
    [43, 8, 1],
    [40, 9, 0],
    [41, 9, 1],
    [42, 9, 1],
    [43, 9, 1],
    [40, 10, 0],
    [41, 10, 1],
    [42, 10, 1],
    [43, 10, 1],
    [40, 11, 0],
    [41, 11, 1],
    [42, 11, 1],
    [43, 11, 1],
    [40, 12, 0],
    [41, 12, 1],
    [42, 12, 1],
    [43, 12, 1],
    [40, 13, 0],
    [41, 13, 1],
    [42, 13, 1],
    [43, 13, 1],
    [40, 14, 0],
    [41, 14, 1],
    [42, 14, 1],
    [43, 14, 1],
    [40, 15, 0],
    [41, 15, 1],
    [42, 15, 1],
    [43, 15, 1],
    [39, 16, 0],
    [40, 16, 0],
    [41, 16, 1],
    [42, 16, 1],
    [43, 16, 1],
    [39, 17, 0],
    [40, 17, 1],
    [41, 17, 1],
    [42, 17, 1],
    [43, 17, 1],
    [39, 18, 0],
    [40, 18, 1],
    [41, 18, 1],
    [42, 18, 1],
    [43, 18, 1],
    [39, 19, 0],
    [40, 19, 1],
    [41, 19, 1],
    [42, 19, 1],
    [43, 19, 1],
    [39, 20, 0],
    [40, 20, 1],
    [41, 20, 1],
    [42, 20, 1],
    [43, 20, 1],
    [39, 21, 0],
    [40, 21, 1],
    [41, 21, 1],
    [42, 21, 1],
    [43, 21, 1],
    [38, 22, 0],
    [39, 22, 0],
    [40, 22, 1],
    [41, 22, 1],
    [42, 22, 1],
    [43, 22, 1],
    [37, 23, 0],
    [38, 23, 0],
    [39, 23, 1],
    [40, 23, 1],
    [41, 23, 1],
    [42, 23, 1],
    [43, 23, 1],
    [37, 24, 0],
    [38, 24, 1],
    [39, 24, 1],
    [40, 24, 1],
    [41, 24, 1],
    [42, 24, 1],
    [43, 24, 1],
    [36, 25, 0],
    [37, 25, 0],
    [38, 25, 1],
    [39, 25, 1],
    [40, 25, 1],
    [41, 25, 1],
    [42, 25, 1],
    [43, 25, 1],
    [36, 26, 0],
    [37, 26, 1],
    [38, 26, 1],
    [39, 26, 1],
    [40, 26, 1],
    [41, 26, 1],
    [42, 26, 1],
    [43, 26, 1],
    [36, 27, 0],
    [37, 27, 1],
    [38, 27, 1],
    [39, 27, 1],
    [40, 27, 1],
    [41, 27, 1],
    [42, 27, 1],
    [43, 27, 1],
  ],
};
{
  const L = AREAS.leste,
    has = new Set(L.map(([c, r]) => c + ',' + r));
  for (let r = 7; r <= 27; r++)
    for (let c = 43; c <= 67; c++) {
      if (has.has(c + ',' + r)) continue;
      L.push([c, r, c <= 66 && r <= 26 ? 1 : 0]);
    }
  for (const t of L) if (t[0] === 43 && t[1] >= 8 && t[1] <= 26) t[2] = 1;
}
const AREA_INFO = {
  pomar: {
    name: 'Pomar de macieiras',
    price: 1500,
    casa: 3,
    desc: '9 macieiras. Dá maçã a cada 3 dias.',
    icon: 'apple',
    sign: [222, 302],
  },
  leste: {
    name: 'Mata do leste',
    price: 2500,
    casa: 4,
    desc: 'Mata com arbustos de frutinha (a cada 2 dias).',
    icon: 'berry',
    sign: [620, 306],
  },
};
const FRUIT = {
  apple: { days: 3, n: 1, alt: 'tree_noapple', label: 'colhendo maçãs' },
  berry: { days: 2, n: 2, alt: 'bush_nofruit', label: 'colhendo frutinhas' },
  mushroom: { days: 2, n: 1, alt: null, label: 'pegando cogumelos' },
};
const inArea = (k, x, y) => AREAS[k].some(([c, r]) => x >= c * 16 && x < c * 16 + 16 && y >= r * 16 && y < r * 16 + 16);
const fruitReady = (o) => !(eco.fruit[o.id] > Date.now());
let fruitObjs = [];
function initAreas() {
  eco.areas = eco.areas || {};
  eco.fruit = eco.fruit || {};
  if (false)
    for (const k in AREA_INFO) {
      const m = EXT.area_lock,
        [x, b] = AREA_INFO[k].sign,
        h = 11,
        w = (h * m[2]) / m[3];
      const o = {
        id: 'sign_' + k,
        tag: 'areasign',
        area: k,
        src: 'ext',
        x: x - w / 2,
        y: b - h,
        w,
        h,
        base: b,
        hx: m[0],
        hy: m[1],
        hw: m[2],
        hh: m[3],
      };
      objs.push(o);
      setBlock(o, '0');
    }
  const b = objs.find((o) => o.tag === 'berry');
  if (b && b.hw) ICON.berry = mkIcon((x) => fit(x, imgs.hd, b.hx, b.hy, b.hw, b.hh));
  if (LJ.mush) ICON.mushroom = mkIcon((x) => fit(x, imgs.loja, LJ.mush[0], LJ.mush[1], LJ.mush[2], LJ.mush[3]));
  initPomar();
  initPinheiros();
  areaDecor();
  initHomeBushes();
  for (const k in eco.areas) if (eco.areas[k]) openArea(k);
}
// 23/12 decisão dela ("fome mais lenta e frutinha no começo"): 2 arbustos de frutinha perto da casa desde o início, sem comprar área; 2 frutinhas por DIA cada.
// Lugar escolhido uma vez (num espaço livre, longe de construção/enfeite) e guardado em eco.hb, para não mudar entre aberturas.
function rockFix() {
  for (const o of objs) {
    if (o.hidden || o.fog) continue;
    if (isRocky(o)) blk(o, '0');
    else if (isFlat(o) && o.tag !== 'pdecor') blk(o, '1');
  }
  // 23/12 arbustos de frutinha da Lojinha (tag 'berry'): agora dão 2 frutinhas a cada 2 dias, como os da floresta, e ficam sem fruta depois de colhidos
  for (const o of objs)
    if (o.tag === 'berry' && !o.fruit) {
      o.fruit = 'berry';
      fruitObjs.push(o);
    }
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y);
  renderBar();
}
function initHomeBushes() {
  const b = objs.find((o) => o.tag === 'berry');
  const H = objs.find((o) => o.casaL) || O('chest');
  if (!b || !H) return;
  const w = 22,
    h = (w * b.h) / b.w;
  const mk = (i, x, base) => ({
    ...b,
    id: 'hbush' + i,
    tag: 'hbush',
    shop: undefined,
    hidden: false,
    fog: 0,
    fruit: 'berry',
    fdays: 1,
    x: x - w / 2,
    y: base - h,
    w,
    h,
    base,
    foot: [x - w / 2 + 2, base - 5, x + w / 2 - 2, base],
  });
  const ok = (o) => {
    const cx = o.x + o.w / 2;
    for (const k in AREAS) if (inArea(k, cx, o.base - 1)) return false;
    return fits(o) && free(cx, o.base + 3) && free(cx, o.base - 2);
  };
  const hb = eco.hb || [];
  const hx = H.x + H.w / 2,
    hy = H.base;
  for (let i = 0; i < 2; i++) {
    let o = hb[i] ? mk(i, hb[i][0], hb[i][1]) : null;
    if (o && !ok(o)) o = null;
    if (!o) {
      let best = null;
      for (let r = 40; r <= 180 && !best; r += 8)
        for (let a = 0; a < 24 && !best; a++) {
          const an = (i ? Math.PI : 0) + (a * Math.PI * 2) / 24,
            x = Math.round(hx + Math.cos(an) * r * 1.3),
            y = Math.round(hy + Math.sin(an) * r * 0.8);
          const [gx, gy] = gsnap(x, y);
          const t = mk(i, gx, gy);
          if (ok(t)) best = t;
        }
      o = best;
    }
    if (!o) continue;
    objs.push(o);
    blk(o, '0');
    fruitObjs.push(o);
    hb[i] = [o.x + o.w / 2, o.base];
  }
  eco.hb = hb;
}
// enfeites fixos das áreas (ficam cinza enquanto fechadas): pomar cercado com uma entrada perto da plaquinha; mata do leste com cogumelos, samambaias e tronco
function ljObj(id, k, x, base, tag) {
  const m = LJ[k];
  if (!m) return null;
  const w = m[4],
    h = m[5];
  const o = {
    id,
    tag,
    lk: k,
    src: 'loja',
    fog: 1,
    x: x - w / 2,
    y: base - h,
    w,
    h,
    base,
    hx: m[0],
    hy: m[1],
    hw: m[2],
    hh: m[3],
    foot: [x - w / 2 + 1, base - 4, x + w / 2 - 1, base],
  };
  objs.push(o);
  return o;
}
// arte da floresta (GPT, conversa da panela): floresta.webp, {nome:[hx,hy,hw,hh,w,h]} em px do mapa; sem sombra desenhada (a sombra vem do código)
const FLO = {
  pine_big: [0, 0, 294, 361, 49.0, 60.2],
  pine_blue: [296, 0, 154, 338, 25.7, 56.3],
  pine_cone: [452, 0, 244, 296, 40.7, 49.3],
  pine_small: [698, 0, 147, 200, 24.5, 33.3],
  mush_brown: [847, 0, 72, 69, 12.0, 11.5],
  mush_gold: [921, 0, 72, 71, 12.0, 11.8],
  log_moss: [0, 363, 180, 104, 30.0, 17.3],
  stump_moss: [182, 363, 120, 82, 20.0, 13.7],
  rock_moss: [304, 363, 132, 89, 22.0, 14.8],
  cones: [438, 363, 78, 48, 13.0, 8.0],
};
function floObj(id, k, x, b, tag, sc = 1) {
  const m = FLO[k];
  const w = m[4] * sc,
    h = m[5] * sc,
    tree = /^pine/.test(k);
  const o = {
    id,
    tag,
    lk: k,
    src: 'flo',
    flo: 1,
    x: x - w / 2,
    y: b - h,
    w,
    h,
    base: b,
    hx: m[0],
    hy: m[1],
    hw: m[2],
    hh: m[3],
    foot: tree
      ? [x - 3, b - 4, x + 3, b]
      : k === 'cones'
        ? [x - 1, b - 1, x + 1, b]
        : [x - w / 2 + 2, b - 4, x + w / 2 - 2, b],
  };
  objs.push(o);
  return o;
}
function initPinheiros() {
  if (imgs.flo) return initFloresta();
  const P = objs.find((o) => o.hx === 358 && !o.tag);
  if (!P) return;
  const inL = (x, y) => inArea('leste', x, y);
  // carvalhos da mata do leste viram pinheiros (mesmo lugar, mesma base)
  for (const o of objs)
    if (!o.tag && o.hx === 0 && o.w === 40 && inL(o.x + o.w / 2, o.base - 1)) {
      const cx = o.x + o.w / 2;
      Object.assign(o, { hx: P.hx, hy: P.hy, hw: P.hw, hh: P.hh, w: P.w, h: P.h });
      o.x = cx - o.w / 2;
      o.y = o.base - o.h;
      if (o.foot) o.foot = [cx - 4, o.base - 5, cx + 4, o.base];
    }
  const h = (a, b) => {
    let x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  let n = 0;
  const add = (x, b, sc) => {
    const w = P.w * sc,
      hh = P.h * sc;
    const o = {
      ...P,
      id: 'pn' + n++,
      x: x - w / 2,
      y: b - hh,
      w,
      h: hh,
      base: b,
      foot: [x - 4 * sc, b - 5, x + 4 * sc, b],
    };
    objs.push(o);
    return o;
  };
  // borda: pinheiros fechando o topo (acima do penhasco) e a lateral direita
  for (let x = 712; x <= 890; x += 15)
    for (const b of [30, 58, 86, 108]) add(x + (h(x, b) - 0.5) * 8, b + (h(b, x) - 0.5) * 6, 0.9 + h(x + 1, b) * 0.35);
  for (let b = 128; b <= 446; b += 20) add(884 + (h(b, 3) - 0.5) * 6, b, 0.95 + h(b, 7) * 0.3);
  // dentro da floresta: pinheiros espalhados, deixando clareiras
  const took = new Set();
  for (let c = 44; c <= 54; c++)
    for (let r = 8; r <= 26; r++) {
      const v = h(c, r);
      if (v > 0.3 || took.has(c - 1 + ',' + r) || took.has(c + ',' + (r - 1)) || took.has(c - 1 + ',' + (r - 1)))
        continue;
      took.add(c + ',' + r);
      const x = c * 16 + 8 + (h(r, c) - 0.5) * 8,
        b = r * 16 + 14 + (h(c + 9, r) - 0.5) * 4;
      add(x, b, 0.85 + h(c, r + 5) * 0.45);
    }
}
// 22/12 21:08 POMAR ORGÂNICO (ela achou a grade 3x3 "desenho de criança"): as mesmas 9 macieiras (mesmos ids e tempos de fruta) em posições irregulares,
// tamanhos 0,86-1,12, algumas espelhadas, e entre elas grama alta, flores, pedrinhas e um arbusto.
// 21:10 macieiras novas do GPT (pomar.webp/pomar.json, 4 formatos, cada um com versão _vazia); x = centro do TRONCO, colisão só no tronco
const POM = {
  apple_old: [0, 0, 339, 269, 56.5, 44.8, [13.7, 35.2]],
  apple_old_vazia: [0, 300, 339, 269, 56.5, 44.8],
  apple_tall: [341, 0, 221, 290, 36.8, 48.3, [10.8, 24.4]],
  apple_tall_vazia: [341, 300, 221, 290, 36.8, 48.3],
  apple_lean: [564, 0, 263, 265, 43.8, 44.2, [5.4, 19.4]],
  apple_lean_vazia: [564, 300, 263, 265, 43.8, 44.2],
  apple_young: [829, 0, 169, 192, 28.2, 32.0, [9.8, 18.7]],
  apple_young_vazia: [829, 300, 169, 192, 28.2, 32.0],
};
const POMAR_POS = [
  [58, 318, 1.04, 0, 'apple_old'],
  [108, 300, 1, 1, 'apple_young'],
  [154, 326, 1.06, 0, 'apple_tall'],
  [204, 304, 0.96, 1, 'apple_lean'],
  [80, 370, 1.02, 0, 'apple_lean'],
  [148, 384, 0.98, 1, 'apple_old'],
  [196, 358, 1.08, 0, 'apple_young'],
  [60, 424, 0.94, 1, 'apple_tall'],
  [150, 434, 1, 1, 'apple_lean'],
];
function initPomar() {
  const T = objs
    .filter((o) => !o.tag && o.w === 36 && !o.src && inArea('pomar', o.x + o.w / 2, o.base - 1))
    .sort((a, b) => a.base - b.base || a.x - b.x);
  T.forEach((o, i) => {
    const q = POMAR_POS[i];
    if (!q || o.pomarOk) return;
    if (imgs.pomar && POM[q[4]]) {
      const m = POM[q[4]],
        w = m[4] * q[2],
        h = m[5] * q[2],
        flip = !!q[3];
      let t0 = m[6][0] * q[2],
        t1 = m[6][1] * q[2];
      if (flip) [t0, t1] = [w - t1, w - t0];
      const tc = (t0 + t1) / 2;
      Object.assign(o, {
        pom: q[4],
        w,
        h,
        x: q[0] - tc,
        y: q[1] - h,
        base: q[1],
        flip,
        pomarOk: 1,
        tc: q[0],
        tw: t1 - t0,
        foot: [q[0] - (t1 - t0) / 2 + 1, q[1] - 5, q[0] + (t1 - t0) / 2 - 1, q[1]],
      });
      return;
    }
    const W0 = o.w,
      H0 = o.h,
      w = W0 * q[2],
      h = H0 * q[2];
    o.w = w;
    o.h = h;
    o.x = q[0] - w / 2;
    o.y = q[1] - h;
    o.base = q[1];
    o.flip = !!q[3];
    o.pomarOk = 1;
    if (o.foot) o.foot = [q[0] - 4, q[1] - 5, q[0] + 4, q[1]];
  });
  const tpl = (t) => objs.find((o) => o.tag === t);
  const add = (t, x, b, i) => {
    const s = tpl(t);
    if (!s) return;
    objs.push({
      ...s,
      id: 'pm' + i,
      tag: 'pdecor',
      flat: t === 'pebbles' ? 1 : 0,
      x: x - s.w / 2,
      y: b - s.h,
      base: b,
      foot: [x - 1, b - 1, x + 1, b],
      hidden: false,
    });
  };
  [
    ['tallgrass', 38, 344],
    ['fl_pink', 122, 338],
    ['pebbles', 176, 394],
    ['tallgrass', 110, 402],
    ['fl_yel', 40, 382],
    ['fern', 200, 420],
    ['fl_pink', 100, 446],
    ['tallgrass', 168, 296],
    ['fl_yel', 122, 360],
    ['pebbles', 36, 300],
  ].forEach(([t, x, b], i) => add(t, x, b, i));
}
function initFloresta() {
  const inL = (x, y) => inArea('leste', x, y),
    h = (a, b) => {
      let x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
  let n = 0;
  const PIN = ['pine_big', 'pine_cone', 'pine_blue', 'pine_small', 'pine_cone', 'pine_blue'],
    pick = (a, b) => PIN[Math.floor(h(a + 3, b + 7) * PIN.length)];
  // carvalhos da mata do leste: somem e no lugar nasce um pinheiro novo
  for (const o of objs)
    if (!o.tag && o.hx === 0 && o.w === 40 && inL(o.x + o.w / 2, o.base - 1)) {
      o.hidden = true;
      floObj('pq' + n++, pick(o.x, o.base), o.x + o.w / 2, o.base, undefined, 0.9);
    }
  // pinheiros antigos da mata também viram os novos
  for (const o of objs)
    if (!o.tag && !o.src && o.hx === 358 && inL(o.x + o.w / 2, o.base - 1)) {
      o.hidden = true;
      floObj('pq' + n++, pick(o.x, o.base), o.x + o.w / 2, o.base, undefined, 0.9);
    }
  if (!imgs.colina)
    for (let x = 712; x <= 1082; x += 17)
      for (const b of [34, 62, 90, 110])
        floObj(
          'pn' + n++,
          pick(x, b),
          x + (h(x, b) - 0.5) * 8,
          b + (h(b, x) - 0.5) * 6,
          undefined,
          0.75 + h(x + 1, b) * 0.3,
        );
  for (let b = 128; b <= 446; b += 22)
    floObj('pn' + n++, pick(b, 9), 1076 + (h(b, 3) - 0.5) * 6, b, undefined, 0.8 + h(b, 7) * 0.25);
  const took = new Set();
  for (let c = 44; c <= 66; c++)
    for (let r = 8; r <= 26; r++) {
      const v = h(c, r);
      if (
        v > 0.24 ||
        took.has(c - 1 + ',' + r) ||
        took.has(c + ',' + (r - 1)) ||
        took.has(c - 1 + ',' + (r - 1)) ||
        took.has(c + 1 + ',' + (r - 1))
      )
        continue;
      took.add(c + ',' + r);
      floObj(
        'pn' + n++,
        pick(c, r),
        c * 16 + 8 + (h(r, c) - 0.5) * 8,
        r * 16 + 14 + (h(c + 9, r) - 0.5) * 4,
        undefined,
        0.8 + h(c, r + 5) * 0.3,
      );
    }
}
function areaDecor() {
  if (!imgs.loja) return;
  let n = 0;
  const spots = AREAS.leste
    .filter((t) => t[2] && t[1] < 26 && t[0] < 67)
    .sort((p, q) => ((p[0] * 7 + p[1] * 13) % 11) - ((q[0] * 7 + q[1] * 13) % 11));
  let m = 0;
  const KS = imgs.flo
    ? [
        'mush_brown',
        'cones',
        'mush_gold',
        'log_moss',
        'mush',
        'stump_moss',
        'mush_brown',
        'rock_moss',
        'cones',
        'mush_gold',
        'fern',
        'mush_brown',
        'cones',
        'mush',
        'mush_gold',
        'log_moss',
        'cones',
        'mush_brown',
        'mush_brown',
        'cones',
        'mush_gold',
        'log_moss',
        'mush',
        'stump_moss',
        'mush_brown',
        'rock_moss',
        'cones',
        'mush_gold',
        'fern',
        'mush_brown',
        'cones',
        'mush',
        'mush_gold',
        'log_moss',
        'cones',
        'mush_brown',
      ]
    : ['mush', 'fern', 'mush', 'log', 'mush', 'mush', 'fern', 'mush', 'mush', 'log', 'mush', 'mush'];
  for (const k of KS) {
    for (const [c, r] of spots) {
      const o =
        FLO[k] && imgs.flo
          ? floObj('ld' + m, k, c * 16 + 8, r * 16 + 14, 'ldecor')
          : ljObj('ld' + m, k, c * 16 + 8, r * 16 + 14, 'ldecor');
      if (o && FLO[k]) o.fog = 1;
      if (!o) break;
      if (
        objs.some(
          (d) =>
            d !== o &&
            !d.hidden &&
            !d.decal &&
            (() => {
              const [a0, b0, a1, b1] = fpOf(o),
                [c0, e0, c1, e1] = fpOf(d);
              return a0 < c1 + 2 && a1 > c0 - 2 && b0 < e1 + 2 && b1 > e0 - 2;
            })(),
        )
      ) {
        objs.pop();
        continue;
      }
      m++;
      break;
    }
  }
}
function openArea(k) {
  eco.areas[k] = 1;
  for (const [c, r, dk] of AREAS[k]) {
    if (!dk || r >= 27 || c >= 67 || c < 2) continue;
    for (let y = r * 16; y < r * 16 + 16; y += 4)
      for (let x = c * 16; x < c * 16 + 16; x += 4) {
        if (lakeWater(x + 2, y + 2, 6)) continue;
        G.walk[y / 4][x / 4] = '1';
        if (BASEW && BASEW[y / 4]) {
          if (typeof BASEW[y / 4] === 'string') BASEW[y / 4] = BASEW[y / 4].split('');
          BASEW[y / 4][x / 4] = '1';
        }
      }
  }
  for (const o of objs)
    if (o.fog && inArea(k, o.x + o.w / 2, o.base - 1)) {
      o.fog = 0;
      if (!o.hidden && !isFlat(o)) blk(o, '0');
    }
  for (const o of objs)
    if (!o.fog && !o.hidden && !o.decal && o.soil === undefined && !isFlat(o) && inArea(k, o.x + o.w / 2, o.base - 1))
      blk(o, '0');
  const sg = objs.find((o) => o.id === 'sign_' + k);
  if (sg && !sg.hidden) {
    sg.hidden = true;
    blk(sg, '1');
    setBlock(sg, '1');
  }
  if (k === 'pomar')
    for (const o of objs)
      if (!o.tag && (o.w === 36 || o.pomarOk) && inArea('pomar', o.x + o.w / 2, o.base - 1) && !o.fruit) {
        o.fruit = 'apple';
        fruitObjs.push(o);
      }
  if (k === 'leste')
    for (const o of objs)
      if (o.tag === 'ldecor' && /^mush/.test(o.lk) && !o.fruit) {
        o.fruit = 'mushroom';
        fruitObjs.push(o);
      }
  if (k === 'leste') {
    const b = objs.find((o) => o.tag === 'berry');
    if (b) {
      let n = 0;
      for (const [c, r, dk] of AREAS.leste.slice().sort((p, q) => p[1] - q[1] || p[0] - q[0])) {
        if (!dk || n >= 3 || r >= 26 || c >= 43) continue;
        const w = 22,
          h = (w * b.h) / b.w,
          x = c * 16 + 8,
          base = r * 16 + 15;
        const o = {
          ...b,
          id: 'bush' + n,
          tag: 'wbush',
          shop: undefined,
          hidden: false,
          fruit: 'berry',
          x: x - w / 2,
          y: base - h,
          w,
          h,
          base,
          foot: [x - w / 2 + 2, base - 5, x + w / 2 - 2, base],
        };
        if (
          othersOf(o).some((d) => {
            const [a0, b0, a1, b1] = boxOf(o),
              [c0, e0, c1, e1] = boxOf(d);
            return a0 < c1 && a1 > c0 && b0 < e1 && b1 > e0;
          })
        )
          continue;
        objs.push(o);
        blk(o, '0');
        fruitObjs.push(o);
        n++;
      }
    }
  }
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y);
}
function buyArea(k) {
  const a = AREA_INFO[k];
  if (!a || eco.areas[k] || eco.coins < a.price || casaL < a.casa) return;
  eco.coins -= a.price;
  openArea(k);
  ecoInfo();
  save();
  document.getElementById('sheet').hidden = true;
  const t = AREAS[k][Math.floor(AREAS[k].length / 2)];
  cam.x = t[0] * 16;
  cam.y = t[1] * 16;
  for (let i = 0; i < 24; i++)
    wfx.push({
      k: 'spark',
      x: t[0] * 16 + (Math.random() - 0.5) * 60,
      y: t[1] * 16 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 30,
      vy: -20 - Math.random() * 20,
      g: 0,
      life: 1 + Math.random(),
      delay: Math.random() * 0.5,
    });
  renderBar();
  toast(
    a.name +
      ' aberto! ' +
      (k === 'pomar'
        ? 'Use o botão Colher frutas (ou Horta) para ele pegar as maçãs.'
        : 'Os arbustos dão frutinha: use Colher frutas.'),
  );
}
// 22/12 20:46 ÁREAS TRAVADAS (pedido dela): sem cinza escuro nem portão. Grama normal, uma névoa clarinha por cima e um cadeado dourado no centro (clique abre a Lojinha › Áreas).
let FOG = {};
function areaFog(k) {
  if (FOG[k]) return FOG[k];
  const C = AREAS[k];
  let x0 = 1e9,
    y0 = 1e9,
    x1 = 0,
    y1 = 0;
  for (const [c, r] of C) {
    x0 = Math.min(x0, c * 16);
    y0 = Math.min(y0, r * 16);
    x1 = Math.max(x1, c * 16 + 16);
    y1 = Math.max(y1, r * 16 + 16);
  }
  const P = 10,
    S = 2,
    cv2 = document.createElement('canvas');
  cv2.width = (x1 - x0 + 2 * P) * S;
  cv2.height = (y1 - y0 + 2 * P) * S;
  const g = cv2.getContext('2d');
  const liso = document.createElement('canvas');
  liso.width = cv2.width;
  liso.height = cv2.height;
  const gl = liso.getContext('2d');
  gl.fillStyle = 'rgba(236,242,232,.515)';
  for (const [c, r] of C) gl.fillRect((c * 16 - x0 + P) * S, (r * 16 - y0 + P) * S, 16 * S, 16 * S);
  g.filter = `blur(${5 * S}px)`;
  g.drawImage(liso, 0, 0);
  let sx = 0,
    sy = 0;
  for (const [c, r] of C) {
    sx += c * 16 + 8;
    sy += r * 16 + 8;
  }
  return (FOG[k] = {
    cv: cv2,
    x: x0 - P,
    y: y0 - P,
    w: x1 - x0 + 2 * P,
    h: y1 - y0 + 2 * P,
    cx: sx / C.length,
    cy: sy / C.length,
  });
}
function drawLocked() {
  const t = performance.now() / 1000;
  for (const k in AREA_INFO) {
    if (eco.areas && eco.areas[k]) continue;
    const F = areaFog(k);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.9 + 0.1 * Math.sin(t * 0.6);
    ctx.drawImage(F.cv, F.x, F.y, F.w, F.h);
    ctx.restore();
    drawLock(F.cx, F.cy + Math.sin(t * 1.6) * 1.2);
  }
}
function drawLock(x, y) {
  if (imgs.ic2) {
    const c = ICO2.cadeado;
    ctx.save();
    ctx.fillStyle = 'rgba(40,30,10,.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 12, 3.4, 0, 0, 7);
    ctx.fill();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgs.ic2, c[0] * 128, c[1] * 128, 128, 128, x - 16, y - 14, 32, 32);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.7, 1.7);
  ctx.fillStyle = 'rgba(40,30,10,.25)';
  ctx.beginPath();
  ctx.ellipse(0, 9.5, 7, 2, 0, 0, 7);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#3b2a12';
  ctx.beginPath();
  ctx.arc(0, -2, 4.2, Math.PI, 0);
  ctx.lineTo(4.2, 1);
  ctx.moveTo(-4.2, -2);
  ctx.lineTo(-4.2, 1);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#b9bcc4';
  ctx.beginPath();
  ctx.arc(0, -2, 4.2, Math.PI, 0);
  ctx.lineTo(4.2, 1);
  ctx.moveTo(-4.2, -2);
  ctx.lineTo(-4.2, 1);
  ctx.stroke();
  ctx.fillStyle = '#3b2a12';
  ctx.beginPath();
  ctx.roundRect(-6.6, -0.6, 13.2, 10.4, 2.2);
  ctx.fill();
  const gr = ctx.createLinearGradient(0, 0, 0, 9);
  gr.addColorStop(0, '#ffe07a');
  gr.addColorStop(1, '#d99a1e');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.roundRect(-5.6, 0.4, 11.2, 8.4, 1.6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillRect(-4.4, 1.4, 8.8, 1.1);
  ctx.fillStyle = '#5a3a10';
  ctx.beginPath();
  ctx.arc(0, 3.9, 1.3, 0, 7);
  ctx.fill();
  ctx.fillRect(-0.55, 4.2, 1.1, 2.8);
  ctx.restore();
}
function lockAt(mx, my) {
  for (const k in AREA_INFO) {
    if (eco.areas && eco.areas[k]) continue;
    const F = areaFog(k);
    if (Math.hypot(mx - F.cx, my - F.cy - 5) < 16 || inArea(k, mx, my)) return k;
  }
  return null;
}
// 23/12 FPS: chão + quadradinhos das áreas juntos num canvas pronto (antes era um drawImage por quadradinho a cada quadro)
let GROUND = null;
function groundCache() {
  if (GROUND) return GROUND;
  if (!imgs.chao) return document.createElement('canvas');
  const c = document.createElement('canvas');
  c.width = imgs.chao.width;
  c.height = imgs.chao.height;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(imgs.chao, 0, 0);
  const sv = ctx;
  ctx = g;
  drawAreasGround();
  ctx = sv;
  return (GROUND = c);
}
// 23/12 FPS: sprites HD reduzidos UMA vez no tamanho do zoom (cache), em vez de reduzir com qualidade alta a cada quadro; a névoa (fog) entra pronta no cache
const HQ = new Map();
let HQn = 0,
  HQ_S = 1;
function hq(img, sx, sy, sw, sh, dx, dy, dw, dh, fog) {
  if (!img) return;
  const s = HQ_S,
    q = Math.min(8, Math.pow(2, Math.ceil(Math.log2(Math.max(0.25, s)) * 2) / 2));
  const cw = Math.max(1, Math.ceil(dw * q)),
    ch = Math.max(1, Math.ceil(dh * q));
  if (cw * ch > 1400000) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    return;
  }
  if (!img._hid) img._hid = ++HQn;
  const k = img._hid + '|' + sx + '|' + sy + '|' + sw + '|' + sh + '|' + cw + '|' + ch + '|' + (fog ? 1 : 0);
  let c = HQ.get(k);
  if (!c) {
    if (HQ.size > 900) HQ.clear();
    c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    if (fog) g.filter = 'grayscale(.3) brightness(.95)';
    // reduz em etapas de no máximo 2x (fica igual ao 'high' e mais nítido)
    let src = img,
      X = sx,
      Y = sy,
      Wd = sw,
      Hd = sh;
    while (Wd / 2 > cw * 1.05 && Hd / 2 > ch * 1.05) {
      const t = document.createElement('canvas');
      t.width = Math.ceil(Wd / 2);
      t.height = Math.ceil(Hd / 2);
      const tg = t.getContext('2d');
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(src, X, Y, Wd, Hd, 0, 0, t.width, t.height);
      src = t;
      X = 0;
      Y = 0;
      Wd = t.width;
      Hd = t.height;
    }
    g.drawImage(src, X, Y, Wd, Hd, 0, 0, cw, ch);
    HQ.set(k, c);
  }
  const f = ctx.filter;
  if (f && f !== 'none') ctx.filter = 'none';
  ctx.imageSmoothingQuality = 'low';
  ctx.drawImage(c, dx, dy, dw, dh);
  if (f && f !== 'none') ctx.filter = f;
}
function drawAreasGround() {
  if (!imgs.chao2) return;
  for (const k in AREAS)
    if (AREA_INFO[k])
      for (const [c, r] of AREAS[k]) ctx.drawImage(imgs.chao2, c * 16, r * 16, 16, 16, c * 16, r * 16, 16, 16);
}
// limites do dia: cardume de 5 peixes e pedras que voltam no dia seguinte (no modo rápido, 1 dia = 4 min)
const FISH_DAY = 5; // 23/12: 5 peixes por dia (volta tudo à meia-noite). Só pesca quando a pessoa manda.

// 23/12 decisão dela: 5 peixes POR DIA, sem esperar; à meia-noite volta a ter 5. Save da regra antiga (sem d) continua com o que sobrou hoje.
function fishPool() {
  const P = eco.fishP || (eco.fishP = { n: FISH_DAY }),
    d = dayKey();
  if (!P.d) P.d = d;
  else if (P.d !== d) {
    P.d = d;
    P.n = FISH_DAY;
  }
  return P;
}
function fishUse() {
  const P = fishPool();
  P.n = Math.max(0, P.n - 1);
  fishInfo();
}
function fishNext() {
  return st.speed === 'real' ? 'à meia-noite' : 'no próximo dia';
}
const dayKey = () => (st.speed === 'real' ? new Date().toDateString() : 'd' + Math.floor(Date.now() / 240000));
function nextDay() {
  if (st.speed !== 'real') return (Math.floor(Date.now() / 240000) + 1) * 240000;
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}
function fishLeft() {
  return fishPool().n;
}
// píer: as estacas da frente viram objetos (recortes do próprio lago) desenhados na frente do bichinho; ele só anda nas tábuas, nunca em cima das estacas
const PIER_POSTS = [
  [234, 291, 23, 49],
  [359, 291, 23, 49],
  [88, 281, 29, 59],
];
function initPier() {
  const L = data.map.lake;
  if (!L || !imgs.lago) return;
  const k = L.w / imgs.lago.width;
  for (const [hx, hy, hw, hh] of PIER_POSTS) {
    const x = L.x + hx * k,
      y = L.y + hy * k,
      w = hw * k,
      h = hh * k;
    objs.push({ tag: 'estaca', src: 'lago', x, y, w, h, base: y + h, hx, hy, hw, hh });
  }
  for (let r = 48; r <= 56; r++)
    for (let c = 110; c <= 125; c++) G.walk[r][c] = r >= 51 && r <= 53 && c <= 124 ? '1' : '0';
  for (let r = 51; r <= 53; r++) for (let c = 106; c < 110; c++) G.walk[r][c] = '1';
}
// rio do norte (arte do GPT, 4 quadros): desce do topo, cai do penhasco e entra no lago; cortado na borda de cima do lago
const RIO = { x: 593, y: -37, k: 0.213, fw: 382, fh: 957, n: 4, cut: 141 };
// penhasco da mina (ilustração do GPT, 2 pedaços: à esquerda da cachoeira com a entrada, e à direita); o rio passa por cima no meio
const MINA = { x: 410, y: 46, w: 294, h: 55.25 },
  MONTE = { x: 440, y: -24.7, w: 264, h: 84.7 };
function drawMina() {
  if (!imgs.mina) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (imgs.monte) ctx.drawImage(imgs.monte, MONTE.x, MONTE.y, MONTE.w, MONTE.h);
  ctx.drawImage(imgs.mina, MINA.x, MINA.y, MINA.w, MINA.h);
  if (imgs.colina) ctx.drawImage(imgs.colina, COLINA.x, COLINA.y, COLINA.w, COLINA.h);
  ctx.restore();
}
const COLINA = { x: 696, y: -27.5, w: 392, h: 128 }; // 21:03 colina do GPT continuando o monte até a borda direita (1088)
function initMina() {
  if (!imgs.mina) return;
  // sem "mina de cima": o alto do penhasco é um vale aberto (rio descendo); sobe pela escadinha da ilustração
  const W2 = [G.walk, BASEW];
  for (const g of W2) for (let r = 0; r < g.length; r++) if (typeof g[r] === 'string') g[r] = g[r].split('');
  const open = (x, y) => {
    for (const g of W2) if (g[y / 4]) g[y / 4][x / 4] = '1';
  };
  // com a montanha (ilustração do GPT) só a beirada de baixo é chão; sem ela, o alto inteiro
  for (let y = imgs.monte ? 40 : 0; y < 52; y += 4)
    for (let x = 416; x < 704; x += 4) if (x < 600 || x >= 664) open(x, y);
  if (imgs.monte)
    for (const o of objs)
      if (o.base < 62 && o.x + o.w / 2 >= 440 && !o.hidden && !o.inv) {
        o.inv = 1;
        blk(o, '1');
      }
  for (let y = 52; y < 100; y += 4) for (let x = 428; x < 448; x += 4) open(x, y);
  for (const o of objs)
    if (o.base < 62 && o.x + o.w / 2 >= 410 && !o.hidden) {
      o.fog = 0;
      blk(o, '0');
    }
  for (const o of objs)
    if (o.base < 62 && /^ore_/.test(o.tag || '')) {
      o.inv = 1;
      blk(o, '1');
    }
  if (imgs.monte)
    for (const g of W2)
      for (let y = 0; y < 40; y += 4) for (let x = 416; x < 704; x += 4) if (g[y / 4]) g[y / 4][x / 4] = '0'; // pedras de minério de enfeite no alto confundiam (só as 6 de baixo mineram)
  for (const o of objs) {
    if (o.tag === 'mine' || o.tag === 'rubble') o.inv = 1;
    if (o.tag === 'minelamp') {
      o.inv = 1;
      o.x = 548;
      o.y = 61;
    }
  }
}
function drawRio() {
  if (!imgs.rio) return;
  const t = performance.now() / 1000,
    i = Math.floor(t * 5) % RIO.n,
    sh = Math.min(RIO.fh, (RIO.cut - RIO.y) / RIO.k);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgs.rio, i * RIO.fw, 0, RIO.fw, sh, RIO.x, RIO.y, RIO.fw * RIO.k, sh * RIO.k);
  ctx.restore();
}
// água viva: brilhos que acendem e apagam em pontos de água do lago, e espuma na quedinha
let WATER = null;
function initWater() {
  const L = data.map.lake;
  if (!L || !imgs.lago) return;
  const W = imgs.lago.width,
    H = imgs.lago.height,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.drawImage(imgs.lago, 0, 0);
  const d = x.getImageData(0, 0, W, H).data,
    pts = [];
  for (let i = 0; i < 4000 && pts.length < 260; i++) {
    const px = Math.floor(Math.random() * W),
      py = Math.floor(Math.random() * H),
      j = (py * W + px) * 4,
      r = d[j],
      g = d[j + 1],
      b = d[j + 2];
    let ok = d[j + 3] > 200 && b > r + 60 && b > 120;
    if (ok)
      for (const [dx, dy] of [
        [-14, 0],
        [14, 0],
        [0, -8],
        [0, 8],
      ]) {
        const q = ((py + dy) * W + px + dx) * 4;
        if (!(d[q + 2] > d[q] + 60)) ok = false;
      }
    if (ok) pts.push([L.x + (px * L.w) / W, L.y + (py * L.h) / H, Math.random() * 6, 2 + Math.random() * 3]);
  }
  WATER = pts;
  LAKED = { d, W, H };
  // a grade antiga deixava andar em pedaços da água (beiradas, lado direito): célula com 6+ de 16 pontos de água fica bloqueada (píer é madeira, continua)
  for (const g of [G.walk, BASEW]) {
    if (!g) continue;
    for (let r = 0; r < g.length; r++) if (typeof g[r] === 'string') g[r] = g[r].split('');
    for (let y = Math.floor(L.y / 4) * 4; y < L.y + L.h; y += 4)
      for (let x = Math.floor(L.x / 4) * 4; x < L.x + L.w; x += 4) {
        if (!g[y / 4] || g[y / 4][x / 4] !== '1') continue;
        let n = 0;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (lakeWater(x + i + 0.5, y + j + 0.5)) n++;
        if (n >= 2 || lakeWater(x + 2, y + 3, 3)) g[y / 4][x / 4] = '0';
      }
  }
}
// é água do lago? (olha a cor da ilustração do lago num raio pequeno, em px do mapa)
let LAKED = null;
function lakeWater(mx, my, r = 0) {
  const L = data.map.lake;
  if (!L || !LAKED) return false;
  const { d, W, H } = LAKED;
  for (const [dx, dy] of [
    [0, 0],
    [-r, 0],
    [r, 0],
    [0, -r],
    [0, r],
  ]) {
    const px = Math.floor(((mx + dx - L.x) * W) / L.w),
      py = Math.floor(((my + dy - L.y) * H) / L.h);
    if (px < 0 || py < 0 || px >= W || py >= H) continue;
    const j = (py * W + px) * 4;
    if (d[j + 3] > 200 && d[j + 2] > d[j] + 55 && d[j + 2] > 110) return true;
  }
  return false;
}
// movimento do lago, desenhado na resolução do próprio lago e recortado pela máscara da água: ondinhas que derivam e a 2ª cachoeira (riscos descendo + espuma)
const WF = { x0: 700, y0: 88, x1: 762, y1: 152, fx0: 688, fy0: 132, fx1: 762, fy1: 176 };
let LK = null;
function initLakeAnim() {
  const L = data.map.lake;
  if (!L || !imgs.lago) return;
  const W = imgs.lago.width,
    H = imgs.lago.height,
    src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  const sx = src.getContext('2d');
  sx.drawImage(imgs.lago, 0, 0);
  const id = sx.getImageData(0, 0, W, H),
    d = id.data,
    mask = sx.createImageData(W, H),
    md = mask.data,
    fall = sx.createImageData(W, H),
    fd = fall.data;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4,
        r = d[j],
        g = d[j + 1],
        b = d[j + 2];
      if (d[j + 3] < 200) continue;
      const blue = b > r + 55 && b > 110,
        light = r > 190 && g > 215 && b > 225;
      const inWF = x >= WF.x0 && x < WF.x1 && y >= WF.y0 && y < WF.y1,
        inFoam = x >= WF.fx0 && x < WF.fx1 && y >= WF.fy0 && y < WF.fy1;
      if (inWF && (blue || light)) {
        fd[j] = fd[j + 1] = fd[j + 2] = 255;
        fd[j + 3] = 255;
      } else if (inFoam && (blue || light)) {
        fd[j] = fd[j + 1] = fd[j + 2] = 255;
        fd[j + 3] = 255;
      } else if (blue && b < 235) {
        md[j] = md[j + 1] = md[j + 2] = 255;
        md[j + 3] = 255;
      }
    }
  const mk = (data) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    c.getContext('2d').putImageData(data, 0, 0);
    return c;
  };
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const waves = [];
  for (let i = 0; i < 190; i++)
    waves.push({
      x: Math.random() * W,
      y: Math.random() * H,
      l: 14 + Math.random() * 26,
      ph: Math.random() * 7,
      sp: 4 + Math.random() * 6,
      T: 3 + Math.random() * 3,
      dark: Math.random() < 0.35,
    });
  const streaks = [];
  for (let i = 0; i < 16; i++)
    streaks.push({
      x: WF.x0 + 4 + Math.random() * (WF.x1 - WF.x0 - 8),
      o: Math.random(),
      l: 8 + Math.random() * 14,
      w: 1.5 + Math.random() * 2,
      sp: 0.9 + Math.random() * 0.6,
    });
  const foam = [];
  for (let i = 0; i < 14; i++)
    foam.push({
      x: WF.fx0 + 8 + Math.random() * (WF.fx1 - WF.fx0 - 16),
      y: WF.fy0 + 10 + Math.random() * (WF.fy1 - WF.fy0 - 18),
      ph: Math.random(),
      T: 0.6 + Math.random() * 0.6,
      r: 2 + Math.random() * 3,
    });
  LK = { W, H, mask: mk(mask), fall: mk(fall), layer, waves, streaks, foam };
}
function drawLakeAnim() {
  if (!LK) return;
  const L = data.map.lake,
    t = performance.now() / 1000,
    c = LK.layer,
    x = c.getContext('2d'),
    W = LK.W,
    H = LK.H;
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, W, H);
  x.lineCap = 'round';
  for (const w of LK.waves) {
    const u = ((t + w.ph) % w.T) / w.T,
      a = Math.sin(u * Math.PI);
    const px = (w.x + t * w.sp) % W,
      py = w.y + Math.sin(t * 0.8 + w.ph) * 2;
    x.strokeStyle = w.dark ? `rgba(10,60,120,${0.22 * a})` : `rgba(235,250,255,${0.5 * a})`;
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + w.l * 0.5, py - 3 * a, px + w.l, py);
    x.stroke();
  }
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(LK.mask, 0, 0);
  // cachoeira: camada separada com a própria máscara
  if (!LK.fall2) {
    LK.fall2 = document.createElement('canvas');
    LK.fall2.width = W;
    LK.fall2.height = H;
  }
  const f = LK.fall2,
    y = f.getContext('2d');
  y.globalCompositeOperation = 'source-over';
  y.clearRect(0, 0, W, H);
  y.lineCap = 'round';
  for (const s of LK.streaks) {
    const hh = WF.y1 - WF.y0 + 20,
      u = (t * s.sp + s.o) % 1,
      py = WF.y0 - 10 + u * hh;
    y.strokeStyle = 'rgba(255,255,255,.6)';
    y.lineWidth = s.w;
    y.beginPath();
    y.moveTo(s.x, py);
    y.lineTo(s.x + 1, py + s.l);
    y.stroke();
    y.strokeStyle = 'rgba(20,90,170,.28)';
    y.lineWidth = s.w * 0.8;
    y.beginPath();
    y.moveTo(s.x + 3, ((py + hh * 0.5) % hh) + WF.y0 - 10);
    y.lineTo(s.x + 4, ((py + hh * 0.5) % hh) + WF.y0 - 10 + s.l * 0.7);
    y.stroke();
  }
  for (const b of LK.foam) {
    const u = ((t + b.ph * b.T) % b.T) / b.T;
    y.fillStyle = `rgba(255,255,255,${0.85 * Math.sin(u * Math.PI)})`;
    y.beginPath();
    y.arc(b.x + Math.sin(t * 3 + b.ph * 9) * 2, b.y - u * 4, b.r * (0.6 + u * 0.6), 0, 7);
    y.fill();
  }
  y.globalCompositeOperation = 'destination-in';
  y.drawImage(LK.fall, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, L.x, L.y, L.w, L.h);
  ctx.drawImage(f, L.x, L.y, L.w, L.h);
  ctx.restore();
}
// ondinhas em anel e pingos caindo na água do lago
let RIP = [];
function drawRipples(t) {
  if (!WATER || !WATER.length) return;
  const dt = Math.min(0.1, t - (RIP.t || t));
  RIP.t = t;
  if (Math.random() < dt * 2.2) {
    const [x, y] = WATER[Math.floor(Math.random() * WATER.length)];
    RIP.push({ x, y, t0: t, drop: Math.random() < 0.45 });
  }
  RIP = Object.assign(
    RIP.filter((r) => t - r.t0 < (r.drop ? 2.6 : 2.2)),
    { t: RIP.t },
  );
  ctx.save();
  ctx.lineWidth = 0.6;
  for (const r of RIP) {
    let u = t - r.t0;
    if (r.drop) {
      if (u < 0.4) {
        const k = u / 0.4;
        ctx.fillStyle = `rgba(235,250,255,${0.9 * (1 - k * 0.3)})`;
        ctx.fillRect(r.x - 0.4, r.y - 9 + k * 9, 0.8, 1.6);
        continue;
      }
      u -= 0.4;
      if (u < 0.35) {
        const k = u / 0.35;
        ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
        for (const s of [-1, 1]) ctx.fillRect(r.x + s * k * 3 - 0.4, r.y - Math.sin(k * Math.PI) * 2.5, 0.8, 0.8);
      }
    }
    for (let i = 0; i < 2; i++) {
      const v = u - i * 0.45;
      if (v < 0 || v > 1.8) continue;
      const k = v / 1.8,
        rad = 1 + k * 8;
      ctx.strokeStyle = `rgba(225,245,255,${0.65 * (1 - k)})`;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.45, 0, 0, 7);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawWater() {
  drawLakeAnim();
  drawLakeJump();
  if (!WATER) return;
  const t = performance.now() / 1000;
  drawRipples(t);
  ctx.save();
  for (const [x, y, ph, T] of WATER) {
    const u = ((t + ph) % T) / T;
    if (u > 0.45) continue;
    const a = Math.sin((u / 0.45) * Math.PI);
    ctx.fillStyle = `rgba(225,245,255,${0.55 * a})`;
    const w = 1 + a * 2.2;
    ctx.fillRect(x - w / 2 + Math.sin(t * 0.6 + ph) * 1.2, y, w, 0.45);
  }
  ctx.restore();
}
function setBlock(o, v) {
  for (let y = o.base - 7; y < o.base; y += 2)
    for (let x = o.x + 3; x < o.x + o.w - 3; x += 2) {
      const r = Math.floor(y / G.cell),
        c = Math.floor(x / G.cell);
      if (G.walk[r] && !(v === '1' && wetCell(r, c))) G.walk[r][c] = v;
    }
}
// 22/12 20:05: liberar uma célula (tirar/mover enfeite, pedra que some) nunca abre água do lago/riacho
function wetCell(r, c) {
  const x = c * 4,
    y = r * 4;
  if (!LAKED) return false;
  let n = 0;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (lakeWater(x + i + 0.5, y + j + 0.5)) n++;
  return n >= 2 || lakeWater(x + 2, y + 3, 3);
}
function initRocks() {
  G.walk = G.walk.map((r) => (typeof r === 'string' ? r.split('') : r));
  for (const [t, x, b] of MINE) {
    const s = objs.find((o) => o.tag === t);
    if (!s) continue;
    const o = { ...s, tag: 'mrock', ore: t, x, y: b - s.h, base: b, fog: 0, hp: 3, crack: 0, wob: 0 };
    objs.push(o);
    rocks.push(o);
    setBlock(o, '0');
  }
}
function mineGo() {
  const c = rocks.filter((o) => !o.hidden);
  if (!c.length) {
    say('as pedras ainda não voltaram');
    return idle();
  }
  c.sort((a, b) => Math.hypot(a.x - pet.x, a.base - pet.y) - Math.hypot(b.x - pet.x, b.base - pet.y));
  const o = c[0],
    a = A('mina_bater'),
    sc = SC();
  goTo(
    o.x + 5 - (a.hit ? a.hit[0] * sc : (a.w - a.ax) * sc * 0.8),
    o.base + 1,
    () => {
      pet.face = 1;
      swing(o);
    },
    'indo minerar',
    true,
  );
}
function swing(o) {
  const a = A('mina_bater'),
    d = a.n / a.fps;
  act('mina_bater', d, 'minerando', 1, () => {
    if (o.hp > 0) return swing(o);
    o.hidden = true;
    setBlock(o, '1');
    sfx('break');
    for (let i = 0; i < 14; i++)
      wfx.push({
        k: 'chip',
        x: o.x + o.w / 2 + (Math.random() - 0.5) * o.w * 0.6,
        y: o.base - o.h * 0.4,
        vx: (Math.random() - 0.5) * 50,
        vy: -20 - Math.random() * 25,
        g: 90,
        life: 0.8 + Math.random() * 0.4,
        delay: 0,
      });
    wfx.push({ k: 'ore', c: ORE_COL[o.ore], x: o.x + o.w / 2, y: o.base - 6, vy: -16, life: 1.4, delay: 0 });
    oreN++;
    mineInfo();
    gain(o.ore);
    o.back = nextDay();
    act('mina_pegou', loops('mina_pegou', 2), 'achou minério!', 1, () => {
      if (Math.random() < 0.45) {
        act('mina_pausa', loops('mina_pausa', 2), 'pausa pra enxugar o suor');
        const top = pet.y - A('parado').ay * SC();
        for (let i = 0; i < 4; i++)
          wfx.push({
            k: 'drop',
            x: pet.x + 2 + Math.random() * 6,
            y: top + 4,
            vy: 10,
            life: 0.6,
            delay: 0.4 + i * 0.35,
          });
      }
    });
  });
  pet.kickAt = d * (4 / a.n);
  pet.kick = () => {
    const sc = SC(),
      hx = pet.x + pet.face * (a.hit ? a.hit[0] * sc : (a.w - a.ax) * sc * 0.8),
      hy = pet.y + (a.hit ? a.hit[1] * sc : -3);
    o.hp--;
    o.crack++;
    o.wob = 0.07;
    sfx('hit');
    for (let i = 0; i < 8; i++)
      wfx.push({
        k: 'spark',
        x: hx,
        y: hy,
        vx: (Math.random() - 0.3) * 60,
        vy: -15 - Math.random() * 30,
        g: 80,
        life: 0.3 + Math.random() * 0.3,
        delay: 0,
      });
    for (let i = 0; i < 4; i++)
      wfx.push({
        k: 'chip',
        x: hx,
        y: hy,
        vx: (Math.random() - 0.5) * 40,
        vy: -10 - Math.random() * 20,
        g: 90,
        life: 0.6,
        delay: 0,
      });
  };
}
function mineInfo() {
  document.getElementById('minaInfo').textContent = `Minérios: ${oreN}`;
}
function fishInfo() {
  document.getElementById('pescaInfo').textContent =
    `Peixes no balde: ${fishN} · Hoje ainda dá para pescar: ${fishLeft()} de ${FISH_DAY}` +
    (fishLeft() <= 0 ? ` (volta ${fishNext()})` : '');
}
function chaseBall() {
  const b = O('ball');
  const side = pet.x < b.x + b.w / 2 ? -1 : 1,
    K = A('bola'),
    gap = K.clean ? Math.max(6, K.rx * SC() - 2) : 9;
  goTo(
    b.x + b.w / 2 + side * gap,
    b.base,
    () => {
      pet.face = -side;
      const kick = () => {
        const ang = (side < 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.2;
        b.vx = Math.cos(ang) * 70;
        b.vy = Math.sin(ang) * 45;
        burst('note', 1);
      };
      const next = () => {
        if (--kicks > 0) setTimeout(chaseBall, 0);
        else act('feliz', loops('feliz', 2), 'brincou com a bola');
      };
      if (K.clean) {
        act('bola', K.n / K.fps, 'chutou a bola!', null, next);
        pet.kickAt = (K.n / K.fps) * 0.5;
        pet.kick = kick;
      } else {
        kick();
        if (kicks > 1) {
          kicks--;
          act('parado', 0.5, 'chutou a bola!', null, () => setTimeout(chaseBall, 0));
        } else {
          kicks = 0;
          act('feliz', loops('feliz', 2), 'brincou com a bola');
        }
      }
    },
    'correndo atrás da bola',
    true,
  );
  pet.run = true;
}
