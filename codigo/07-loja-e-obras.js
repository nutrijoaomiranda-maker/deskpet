// ---- lojinha: o mapa começa "nível 1" (árvores, toca, treino, 4 canteiros); enfeites, fundição, postes extras e canteiros são comprados
const SHOP = [
  {
    k: 'fund',
    name: 'Fundição',
    desc: 'Forno, bigorna e balde: 2 minérios viram 1 barra. Precisa dela para aumentar a casa.',
    price: 120,
  },
  { k: 'bench', name: 'Banquinho', desc: 'Perto do lago.', price: 80, tags: ['bench'] },
  { k: 'sign', name: 'Plaquinha', desc: 'Placa de madeira perto da fogueira.', price: 40, tags: ['sign'] },
  { k: 'barrel', name: 'Barril e caixote', desc: 'Do lado da toca.', price: 60, tags: ['barrel', 'crate'] },
  { k: 'sack', name: 'Saco e cesta', desc: 'Na horta.', price: 50, tags: ['sack', 'basket'] },
  { k: 'hay', name: 'Fardos de feno', desc: 'Perto do treino.', price: 40, tags: ['hay'] },
  { k: 'flags', name: 'Bandeirinhas do treino', desc: 'Marcam a pista.', price: 70, tags: ['flag', 'flag2'] },
  { k: 'stumps', name: 'Tocos', desc: 'Banquinhos de tronco no treino.', price: 30, tags: ['stump', 'stump2'] },
  {
    k: 'flores',
    name: 'Flores do jardim',
    desc: 'Florzinhas espalhadas pelo mapa.',
    price: 45,
    tags: ['fl_white', 'fl_yel', 'fl_pink', 'fl_purp'],
  },
  { k: 'berry', name: 'Arbustos de frutinha', desc: 'Dois arbustos floridos.', price: 60, tags: ['berry'] },
  { k: 'steps', name: 'Pedrinhas do caminho', desc: 'Degraus de pedra no gramado.', price: 30, tags: ['steps'] },
  { k: 'bola2', name: 'Bola nova', desc: 'Bola listrada no lugar da velha.', price: 30 },
  { k: 'pelucia', name: 'Pelúcia de cacto', desc: 'Fica do lado do ninho.', price: 90 },
  { k: 'cama', name: 'Caminha macia', desc: 'Troca o ninho por uma caminha.', price: 220 },
];
const SHOP_OF = {};
for (const it of SHOP) for (const t of it.tags || []) SHOP_OF[t] = it.k;
// postes que já vêm no mapa (bem espaçados, luz maior); os outros são comprados um por um
const LAMP_BASE = [
    [189, 139],
    [233, 215],
    [345, 123],
    [407, 197],
    [653, 197],
  ],
  LAMP_PRICE = 100;
let lampsExtra = [];
function initShop() {
  for (const o of objs) {
    if (SHOP_OF[o.tag]) o.shop = SHOP_OF[o.tag];
    if (o.tag === 'lamp' && !LAMP_BASE.some(([x, y]) => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2)) {
      o.shop = 'lamp';
      lampsExtra.push(o);
    }
  }
  lampsExtra.sort((a, b) => a.y - b.y || a.x - b.x);
}
// 23/12 itens antigos da lista SHOP podem ir ao baú: eco.guard[k]=1 esconde as peças (campo só de acréscimo; save sem ele fica igual)
const shopGuardavel = (k) => {
  const it = SHOP.find((i) => i.k === k);
  return !!(it && it.tags && it.tags.length);
};
function applyShop() {
  const nl = eco.built.lamp | 0,
    G = eco.guard || {};
  for (const o of objs) {
    if (!o.shop) continue;
    const on = o.shop === 'lamp' ? lampsExtra.indexOf(o) < nl : !!eco.built[o.shop] && !G[o.shop];
    if (on && o.hidden) {
      o.hidden = false;
      setBlock(o, '0');
    } else if (!on && !o.hidden) {
      o.hidden = true;
      setBlock(o, '1');
    }
  }
}
const plotPrice = () => 40 + 10 * (eco.plotsN + (eco.obras || []).filter((o) => o.t === 'plot').length - 4);

// ---- 23/12 CONSTRUÇÃO COM TEMPO (pedido dela): comprou → vira OBRA no mapa (translúcida + barrinha), pronta em relógio real (também com o jogo fechado).
// Uma obra por vez; as outras ficam na fila. O bichinho vai martelar no começo e no fim. Mudar de lugar no Decorar continua na hora.
// TEMPOS fáceis de mudar (minutos): item da Lojinha por preço; canteiro; poste; fundição; casa por nível. Caminho (ladrilho) é na hora.
const OBRA_MIN = {
  fz: { fz_galinheiro: 60, fz_estabulo: 120 },
  item: (p) => (p <= 30 ? 2 : p <= 100 ? 10 : 30),
  plot: 10,
  lamp: 10,
  shop: { fund: 60, _: 10 },
  casa: { 2: 60, 3: 120, 4: 240, 5: 360, 6: 480, 7: 720, 8: 1440 },
};
const BUILD_SP = { forma: 1, tubarao: 1, bode: 1 }; // multiplicador por espécie (a toupeira terá 0.5)
function obraMs(t, k) {
  if (t === 'item') {
    const q = (eco.items || []).find((q) => q.id === k);
    const ik = q ? q.k : k;
    if (OBRA_MIN.fz[ik])
      return OBRA_MIN.fz[ik] * 60000 * (BUILD_SP[species()] ?? 1) * (st.speed === 'real' ? 1 : DAY() / 86400);
    k = ik;
  }
  let m =
    t === 'item'
      ? OBRA_MIN.item(LIT[k] ? LIT[k].price : 50)
      : t === 'shop'
        ? OBRA_MIN.shop[k] || OBRA_MIN.shop._
        : t === 'casa'
          ? OBRA_MIN.casa[k]
          : OBRA_MIN[t];
  return m * 60000 * (BUILD_SP[species()] ?? 1) * (st.speed === 'real' ? 1 : DAY() / 86400);
}
const OBRA_NOME = (ob) =>
  ob.t === 'item'
    ? (LIT[ob.ik] || {}).name || 'enfeite'
    : ob.t === 'shop'
      ? (SHOP.find((i) => i.k === ob.k) || {}).name || 'construção'
      : ob.t === 'lamp'
        ? 'Poste'
        : ob.t === 'plot'
          ? 'Canteiro'
          : 'Casa: ' + CASA_NOME[ob.k - 1];
const fmtMs = (ms) => {
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min';
};
let HAM = [];
function obraAdd(t, k, extra) {
  eco.obras = eco.obras || [];
  const ob = { id: 'ob' + (eco.obraN = (eco.obraN | 0) + 1), t, k, dur: obraMs(t, k), st: null, ...extra };
  if (eco.tut && !eco.tut.obra) {
    eco.tut.obra = 1;
    ob.dur = Math.min(ob.dur, 60000);
    setTimeout(
      () =>
        tutTip(
          null,
          '<b>Virou uma obra!</b> Ele constrói sozinho, mesmo com o jogo fechado. A primeira leva só 1 minuto; as próximas demoram mais.',
        ),
      600,
    );
  }
  eco.obras.push(ob);
  obraTick();
  const pos = eco.obras.indexOf(ob);
  toast(
    pos
      ? `${OBRA_NOME(ob)}: entrou na fila de obras (${pos + 1}º). Fica pronta ${fmtMs(ob.dur)} depois de começar.`
      : `Obra começou: ${OBRA_NOME(ob)}. Fica pronta em ${fmtMs(ob.dur)}.`,
  );
  save();
  return ob;
}
const obraPend = (t, k) => (eco.obras || []).filter((o) => o.t === t && (k == null || o.k === k)).length;
function obraTarget(ob) {
  const L = eco.obras || [];
  if (ob.t === 'item') return objs.find((o) => o.id === ob.k);
  if (ob.t === 'shop') return objs.find((o) => o.shop === ob.k);
  if (ob.t === 'casa') return O('house1');
  const i = L.filter((o) => o.t === ob.t).indexOf(ob);
  if (ob.t === 'lamp') return lampsExtra[(eco.built.lamp | 0) + i];
  if (ob.t === 'plot') {
    const p = PLOTS_ALL[(eco.plotsN || 4) + i];
    return p ? { x: p.cx - 8, y: p.base - 12, w: 16, h: 12, base: p.base, plot: 1 } : null;
  }
  return null;
}
function obraFinish(ob, online) {
  if (eco.tut && eco.tut.obra === 1) {
    eco.tut.obra = 2;
    setTimeout(
      () =>
        tutTip(
          'needsHud',
          '<b>Ele vive sozinho.</b> Come, dorme e cuida da horta por conta própria. Pode deixar aberto num canto enquanto trabalha: quando ele quiser algo, aparece um balão.',
        ),
      2500,
    );
  }
  if (ob.t === 'item') {
    const q = (eco.items || []).find((q) => q.id === ob.k);
    if (q) delete q.obra;
    const o = objs.find((o) => o.id === ob.k);
    if (o) o.obra = false;
  } else if (ob.t === 'shop') {
    eco.built[ob.k] = 1;
    applyShop();
  } else if (ob.t === 'lamp') {
    eco.built.lamp = (eco.built.lamp | 0) + 1;
    applyShop();
  } else if (ob.t === 'plot') {
    eco.plotsN++;
    setPlots();
    const q = plots[plots.length - 1];
    if (q) {
      q.soil = 'grass';
      q.crop = null;
      q.wet = false;
    }
    hortaInfo();
  } else if (ob.t === 'casa') {
    casaL = Math.max(casaL, ob.k);
    applyCasa();
    casaInfo();
    persoInfo && persoInfo();
  }
  const o = obraTarget(ob) || (ob.t === 'casa' ? O('house1') : null);
  if (online && o) {
    for (let i = 0; i < 14; i++)
      wfx.push({
        k: 'spark',
        x: o.x + Math.random() * o.w,
        y: o.y + Math.random() * o.h,
        vx: 0,
        vy: -10 - Math.random() * 10,
        g: 0,
        life: 0.6 + Math.random() * 0.8,
        delay: Math.random() * 0.4,
      });
    HAM.push({ ob: { ...ob }, end: 1 });
  }
  if (online) toast(ob.t === 'casa' ? `Casa nova: ${CASA_NOME[casaL - 1]}!` : `Obra pronta: ${OBRA_NOME(ob)}!`);
}
function obraTick() {
  const L = eco.obras;
  if (!L || !L.length) return;
  const now = Date.now();
  let changed = false,
    prevEnd = null;
  while (L.length) {
    const ob = L[0];
    if (ob.st == null) {
      ob.st = prevEnd != null ? prevEnd : now;
      changed = true;
      if (ob.st >= now - 2000) HAM.push({ ob, end: 0 });
    }
    if (now >= ob.st + ob.dur) {
      prevEnd = ob.st + ob.dur;
      L.shift();
      obraFinish(ob, now - prevEnd < 5000 && !document.hidden);
      changed = true;
    } else break;
  }
  if (changed) {
    ecoInfo();
    save();
  }
}
function drawObras() {
  const L = eco.obras;
  if (!L || !L.length) return;
  const now = Date.now();
  L.forEach((ob, i) => {
    const o = obraTarget(ob);
    if (!o) return;
    if (ob.t === 'shop' || ob.t === 'lamp') {
      for (const q of ob.t === 'shop' ? objs.filter((x) => x.shop === ob.k) : [o]) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        drawObj(q);
        ctx.restore();
      }
    }
    if (o.plot) {
      ctx.save();
      ctx.setLineDash([1.5, 1.5]);
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      ctx.restore();
    }
    const f = ob.st == null ? 0 : Math.min(1, (now - ob.st) / ob.dur),
      bw = Math.max(18, Math.min(36, o.w)),
      x = o.x + o.w / 2 - bw / 2,
      y = o.y - 6;
    ctx.save();
    ctx.fillStyle = 'rgba(20,28,14,.78)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - 1, y - 1, bw + 2, 5, 2.5) : ctx.rect(x - 1, y - 1, bw + 2, 5);
    ctx.fill();
    ctx.fillStyle = ob.st == null ? 'rgba(255,255,255,.25)' : '#f0a03c';
    ctx.fillRect(x, y, bw * f, 3);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 4px Inter,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      ob.st == null ? 'na fila (' + (i + 1) + 'º)' : '🔨 ' + fmtMs(ob.st + ob.dur - now),
      o.x + o.w / 2,
      y - 1.5,
    );
    ctx.restore();
  });
}
function obraHammer() {
  const h = HAM.shift();
  if (!h) return false;
  const o = obraTarget(h.ob) || (h.ob.t === 'casa' ? O('house1') : null);
  if (!o) return false;
  const [tx, ty] = nearestFree(o.x + o.w / 2 + (o.w / 2 + 5), o.base + 4);
  goTo(
    tx,
    ty,
    () => {
      pet.face = tx > o.x + o.w / 2 ? -1 : 1;
      act(
        'cavando',
        loops('cavando', 2),
        h.end ? 'terminando a obra' : 'começando a obra: ' + OBRA_NOME(h.ob).toLowerCase(),
        1,
        () => {
          burst('note', 1);
        },
      );
      for (let i = 0; i < 10; i++)
        wfx.push({
          k: 'dust',
          x: o.x + Math.random() * o.w,
          y: o.base - 2,
          vy: -5 - Math.random() * 5,
          life: 0.7,
          delay: Math.random() * 1.5,
        });
    },
    h.end ? 'indo ver a obra pronta' : 'indo começar a obra',
    true,
  );
  return true;
}
function shopBuy(k) {
  let p = 0;
  if (k === 'plot') {
    if (eco.plotsN + obraPend('plot') >= PLOTS_ALL.length) return;
    p = plotPrice();
  } else if (k === 'lamp') {
    if ((eco.built.lamp | 0) + obraPend('lamp') >= lampsExtra.length) return;
    p = LAMP_PRICE;
  } else {
    const it = SHOP.find((i) => i.k === k);
    if (!it || eco.built[k]) return;
    if (obraPend('shop', k)) {
      toast(it.name + ' já está em obra.');
      return;
    }
    p = it.price;
  }
  if (eco.coins < p) return;
  eco.coins -= p;
  if (k === 'plot') {
    obraAdd('plot', k);
  } else if (k === 'lamp') {
    const ob = obraAdd('lamp', k),
      o = obraTarget(ob);
    if (o) {
      document.getElementById('sheet').hidden = true;
      st.free = true;
      cam.x = o.x + o.w / 2;
      cam.y = o.base - 10;
    }
  } else {
    obraAdd('shop', k);
    const o = objs.find((o) => o.shop === k);
    if (o) {
      document.getElementById('sheet').hidden = true;
      st.free = true;
      cam.x = o.x + o.w / 2;
      cam.y = o.base - 10;
    }
  }
  ecoInfo();
  save();
}
// miniatura de um objeto do mapa para os cartões da lojinha
const THUMB = {};
function thumbOf(k) {
  if (THUMB[k] !== undefined) return THUMB[k];
  if (ICON['ext_' + k]) return ICON['ext_' + k];
  if (k === 'plot') return ICON.seed_carrot || '';
  const o =
    k === 'lamp'
      ? lampsExtra[0]
      : k === 'fund'
        ? objs.find((o) => o.tag === 'furnace')
        : objs.find((o) => o.shop === k);
  if (!o) return (THUMB[k] = '');
  const c = document.createElement('canvas'),
    S = 40,
    sc = Math.min(S / o.w, S / o.h);
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  const w = o.w * sc,
    h = o.h * sc;
  if (o.hw) x.drawImage(o.src ? imgs[o.src] : imgs.hd, o.hx, o.hy, o.hw, o.hh, (S - w) / 2, S - h, w, h);
  else {
    x.imageSmoothingEnabled = false;
    x.drawImage(imgs.obj, o.sx, o.sy, o.w, o.h, (S - w) / 2, S - h, w, h);
  }
  return (THUMB[k] = c.toDataURL());
}

// ---- enfeites da lojinha (arte do GPT 22/12 tarde, loja.webp). Cada compra vai para o estoque (eco.stock) e é colocada no mapa no modo Decorar.
// eco.items=[{id,k,v,x,b}] guarda o que está no mapa. Caminhos e toalha são "decalques" no chão (sem colisão, desenhados por baixo de tudo).
const LJ = {
  c_terra_0: [0, 0, 64, 54, 16, 13.4],
  c_terra_1: [66, 0, 64, 55, 16, 13.8],
  c_terra_2: [132, 0, 64, 55, 16, 13.8],
  c_cascalho_0: [198, 0, 64, 54, 16, 13.6],
  c_cascalho_1: [264, 0, 64, 55, 16, 13.8],
  c_cascalho_2: [330, 0, 64, 54, 16, 13.6],
  c_pedras_0: [396, 0, 64, 54, 16, 13.5],
  c_pedras_1: [462, 0, 64, 53, 16, 13.2],
  c_pedras_2: [528, 0, 64, 52, 16, 13.0],
  c_tabuas_0: [594, 0, 64, 53, 16, 13.2],
  c_tabuas_1: [660, 0, 64, 53, 16, 13.2],
  c_tabuas_2: [726, 0, 64, 52, 16, 13.0],
  c_lajotas_0: [792, 0, 64, 55, 16, 13.8],
  c_lajotas_1: [858, 0, 64, 55, 16, 13.7],
  c_lajotas_2: [924, 0, 64, 55, 16, 13.8],
  fb_red: [990, 0, 64, 52, 16, 12.9],
  fb_yel: [1056, 0, 64, 52, 16, 13.1],
  fb_purp: [1122, 0, 64, 52, 16, 12.9],
  fb_white: [1188, 0, 64, 51, 16, 12.7],
  fb_pink: [1254, 0, 64, 51, 16, 12.8],
  girassol: [1320, 0, 69, 76, 17.2, 19],
  roseira: [1391, 0, 80, 68, 20, 17.1],
  topiaria: [1473, 0, 50, 60, 12.6, 15],
  vaso: [1525, 0, 55, 52, 13.8, 13],
  cerejeira: [1582, 0, 141, 160, 35.3, 40],
  ipe: [1725, 0, 202, 200, 50.6, 50],
  mesa: [0, 202, 120, 83, 30, 20.9],
  balanco: [122, 202, 134, 112, 33.4, 28],
  guarda_sol: [258, 202, 109, 120, 27.3, 30],
  cadeira: [369, 202, 65, 72, 16.3, 18],
  toalha: [436, 202, 104, 75, 26, 18.8],
  luzes: [542, 202, 160, 72, 40, 18.1],
  lanterna: [704, 202, 45, 52, 11.2, 13],
  poco: [751, 202, 98, 112, 24.6, 28],
  moinho: [851, 202, 126, 184, 31.6, 46],
  carrinho: [979, 202, 88, 71, 22, 17.7],
  colmeia: [1069, 202, 71, 80, 17.8, 20],
  passarinho: [1142, 202, 44, 88, 11.0, 22],
  casinha_pet: [1188, 202, 123, 100, 30.8, 25],
  placa: [1313, 202, 88, 62, 22, 15.6],
  n_arvore: [1403, 202, 78, 112, 19.4, 28],
  n_boneco: [1483, 202, 59, 80, 14.7, 20],
  n_presentes: [1544, 202, 72, 70, 18, 17.5],
  n_guirlanda: [1618, 202, 52, 88, 12.9, 22],
  n_poste: [1672, 202, 51, 120, 12.9, 30],
  n_treno: [1725, 202, 88, 68, 22, 16.9],
  n_cerca: [1815, 202, 88, 64, 22, 16.0],
  n_laco: [1905, 202, 52, 39, 13, 9.6],
  cv_mastro: [1959, 202, 64, 96, 16.1, 24],
  cv_bandeira: [0, 388, 104, 60, 26, 15.1],
  cv_mascara: [106, 388, 79, 88, 19.8, 22],
  cv_surdo: [187, 388, 64, 72, 16, 18.1],
  cv_confete: [253, 388, 64, 54, 16, 13.6],
  cv_carro: [319, 388, 104, 99, 26, 24.7],
  cv_baloes: [425, 388, 62, 96, 15.4, 24],
  cv_placa: [489, 388, 88, 70, 22, 17.4],
  jn_bandeira: [579, 388, 104, 79, 26, 19.6],
  jn_fogueira: [685, 388, 72, 98, 18, 24.6],
  jn_balao: [759, 388, 60, 104, 15.0, 26],
  jn_barraca: [821, 388, 128, 115, 32, 28.7],
  jn_chapeu: [951, 388, 72, 75, 18, 18.7],
  jn_cesta: [1025, 388, 64, 79, 16, 19.7],
  jn_pescaria: [1091, 388, 112, 104, 28, 26.0],
  jn_arco: [1205, 388, 116, 120, 29.1, 30],
  pa_cesta: [1323, 388, 64, 70, 16, 17.4],
  pa_ovo: [1389, 388, 42, 72, 10.6, 18],
  pa_arbusto: [1433, 388, 88, 79, 22, 19.7],
  pa_coelho: [1523, 388, 49, 72, 12.2, 18],
  pa_ninho: [1574, 388, 56, 46, 14, 11.6],
  pa_tulipa: [1632, 388, 49, 64, 12.2, 16],
  pa_carrinho: [1683, 388, 88, 77, 22, 19.3],
  pa_bandeira: [1773, 388, 104, 73, 26, 18.3],
  hw_abobora: [1879, 388, 64, 62, 16, 15.4],
  hw_abboras: [1945, 388, 80, 71, 20, 17.9],
  hw_espantalho: [0, 510, 84, 112, 21.0, 28],
  hw_caldeirao: [86, 510, 64, 79, 16, 19.8],
  hw_lanterna: [152, 510, 103, 104, 25.7, 26],
  hw_fantasma: [257, 510, 56, 80, 14.0, 20],
  hw_cerca: [315, 510, 88, 61, 22, 15.3],
  hw_doces: [405, 510, 64, 70, 16, 17.4],
  rv_mesa: [471, 510, 88, 91, 22, 22.9],
  rv_estrelas: [561, 510, 84, 104, 20.9, 26],
  rv_flores: [647, 510, 72, 70, 18, 17.5],
  rv_fogos: [721, 510, 46, 64, 11.6, 16],
  rv_baloes: [769, 510, 55, 96, 13.7, 24],
  rv_luzes: [826, 510, 104, 77, 26, 19.3],
  rv_barco: [932, 510, 96, 63, 24, 15.7],
  rv_confete: [1030, 510, 64, 57, 16, 14.2],
  fence: [1096, 510, 88, 48, 22, 11.9],
  mailbox: [1186, 510, 42, 60, 10.4, 15],
  hedge: [1230, 510, 88, 51, 22, 12.8],
  birdbath: [1320, 510, 47, 60, 11.7, 15],
  pot_cactus: [1369, 510, 30, 44, 7.6, 11],
  trough: [1401, 510, 72, 40, 18, 9.9],
  mush: [1475, 510, 44, 40, 11.1, 10],
  fern: [1521, 510, 64, 50, 16, 12.6],
  log: [1587, 510, 96, 47, 24, 11.6],
};
// itens de época: a seção só aparece no mês da data (SEASON_CAT: categoria -> meses 0-11)
const SEASON_CAT = {
  carnaval: [1, 2],
  pascoa: [2, 3],
  junina: [5, 6],
  halloween: [9],
  natal: [11],
  reveillon: [11, 0],
};
const LOJA_CATS = [
  ['natal', '🎄 Natal (só em dezembro)'],
  ['reveillon', '🥂 Réveillon (dezembro e janeiro)'],
  ['carnaval', '🎭 Carnaval (fevereiro e março)'],
  ['pascoa', '🐣 Páscoa (março e abril)'],
  ['junina', '🌽 Festa Junina (junho e julho)'],
  ['halloween', '🎃 Halloween (outubro)'],
  ['caminho', 'Caminhos (compra por trecho)'],
  ['jardim', 'Jardim'],
  ['lazer', 'Sentar e curtir'],
  ['fazenda', 'Fazendinha'],
];
const LOJA_IT = [
  { k: 'c_terra', tile: 1, cat: 'caminho', name: 'Terra batida', price: 2, decal: 1, v: 3 },
  { k: 'c_cascalho', tile: 1, cat: 'caminho', name: 'Cascalho', price: 3, decal: 1, v: 3 },
  { k: 'c_pedras', tile: 1, cat: 'caminho', name: 'Pedrinhas', price: 4, decal: 1, v: 3 },
  { k: 'c_tabuas', tile: 1, cat: 'caminho', name: 'Tábuas', price: 5, decal: 1, v: 3 },
  { k: 'c_lajotas', tile: 1, cat: 'caminho', name: 'Lajotas', price: 6, decal: 1, v: 3 },
  { k: 'fb_red', cat: 'jardim', name: 'Flores vermelhas', price: 15 },
  { k: 'fb_yel', cat: 'jardim', name: 'Flores amarelas', price: 15 },
  { k: 'fb_purp', cat: 'jardim', name: 'Flores roxas', price: 15 },
  { k: 'fb_white', cat: 'jardim', name: 'Flores brancas', price: 15 },
  { k: 'fb_pink', cat: 'jardim', name: 'Flores rosa', price: 15 },
  { k: 'girassol', cat: 'jardim', name: 'Girassóis', price: 20 },
  { k: 'roseira', cat: 'jardim', name: 'Roseira', price: 40 },
  { k: 'topiaria', cat: 'jardim', name: 'Arbusto podado', price: 25 },
  { k: 'vaso', cat: 'jardim', name: 'Vaso de flores', price: 15 },
  { k: 'pot_cactus', cat: 'jardim', name: 'Vasinho de cacto', price: 15 },
  { k: 'hedge', cat: 'jardim', name: 'Cerca viva', price: 25 },
  { k: 'birdbath', cat: 'jardim', name: 'Bebedouro de passarinho', price: 60 },
  { k: 'cerejeira', cat: 'jardim', name: 'Cerejeira', price: 80, fw: 0.25 },
  { k: 'ipe', cat: 'jardim', name: 'Ipê-amarelo', price: 300, fw: 0.25 },
  { k: 'n_arvore', cat: 'natal', name: 'Pinheirinho de Natal', price: 120, fw: 0.4, light: 35 },
  { k: 'n_boneco', cat: 'natal', name: 'Boneco de neve', price: 80 },
  { k: 'n_presentes', cat: 'natal', name: 'Pilha de presentes', price: 40 },
  { k: 'n_guirlanda', cat: 'natal', name: 'Guirlanda no poste', price: 50, fw: 0.3 },
  { k: 'n_poste', cat: 'natal', name: 'Poste de bengala doce', price: 100, fw: 0.3, light: 70 },
  { k: 'n_treno', cat: 'natal', name: 'Trenó', price: 70 },
  { k: 'n_cerca', cat: 'natal', name: 'Cerca com pisca-pisca', price: 30, light: 30 },
  { k: 'n_laco', cat: 'natal', name: 'Laço com sininho', price: 20 },
  { k: 'cv_mastro', cat: 'carnaval', name: 'Mastro de fitas', price: 40, fw: 0.3 },
  { k: 'cv_bandeira', cat: 'carnaval', name: 'Bandeirinhas de Carnaval', price: 30 },
  { k: 'cv_mascara', cat: 'carnaval', name: 'Máscara de plumas', price: 60, fw: 0.4 },
  { k: 'cv_surdo', cat: 'carnaval', name: 'Surdo', price: 50 },
  { k: 'cv_confete', cat: 'carnaval', name: 'Confete e serpentina', price: 10, decal: 1 },
  { k: 'cv_carro', cat: 'carnaval', name: 'Carro alegórico', price: 150 },
  { k: 'cv_baloes', cat: 'carnaval', name: 'Balões coloridos', price: 25, fw: 0.3 },
  { k: 'cv_placa', cat: 'carnaval', name: 'Placa de estrelas', price: 35 },
  { k: 'jn_bandeira', cat: 'junina', name: 'Bandeirinhas juninas', price: 30 },
  { k: 'jn_fogueira', cat: 'junina', name: 'Fogueira de São João', price: 80, light: 55 },
  { k: 'jn_balao', cat: 'junina', name: 'Balão junino no poste', price: 60, fw: 0.3, light: 40 },
  { k: 'jn_barraca', cat: 'junina', name: 'Barraquinha de comidas', price: 200 },
  { k: 'jn_chapeu', cat: 'junina', name: 'Chapéu de palha no feno', price: 30 },
  { k: 'jn_cesta', cat: 'junina', name: 'Cesta de milho e pamonha', price: 30 },
  { k: 'jn_pescaria', cat: 'junina', name: 'Barraca da pescaria', price: 180 },
  { k: 'jn_arco', cat: 'junina', name: 'Arco de milho e girassol', price: 120, fw: 0.95 },
  { k: 'pa_cesta', cat: 'pascoa', name: 'Cesta de ovos pintados', price: 35 },
  { k: 'pa_ovo', cat: 'pascoa', name: 'Ovo de chocolate gigante', price: 60 },
  { k: 'pa_arbusto', cat: 'pascoa', name: 'Arbusto com ovinhos', price: 50 },
  { k: 'pa_coelho', cat: 'pascoa', name: 'Placa de coelhinho', price: 30, fw: 0.3 },
  { k: 'pa_ninho', cat: 'pascoa', name: 'Ninho com ovinhos', price: 20 },
  { k: 'pa_tulipa', cat: 'pascoa', name: 'Vaso de tulipas', price: 25 },
  { k: 'pa_carrinho', cat: 'pascoa', name: 'Carrinho de cenouras e ovos', price: 90 },
  { k: 'pa_bandeira', cat: 'pascoa', name: 'Bandeirinhas pastel', price: 30 },
  { k: 'hw_abobora', cat: 'halloween', name: 'Abóbora sorridente', price: 40, light: 30 },
  { k: 'hw_abboras', cat: 'halloween', name: 'Pilha de abóboras', price: 35 },
  { k: 'hw_espantalho', cat: 'halloween', name: 'Espantalho bruxinho', price: 80, fw: 0.3 },
  { k: 'hw_caldeirao', cat: 'halloween', name: 'Caldeirão de poção', price: 60 },
  { k: 'hw_lanterna', cat: 'halloween', name: 'Poste de lanternas e morcego', price: 70, fw: 0.3, light: 45 },
  { k: 'hw_fantasma', cat: 'halloween', name: 'Fantasminha', price: 30, fw: 0.3 },
  { k: 'hw_cerca', cat: 'halloween', name: 'Cerca com teia', price: 25 },
  { k: 'hw_doces', cat: 'halloween', name: 'Cesta de doces', price: 30 },
  { k: 'rv_mesa', cat: 'reveillon', name: 'Mesinha de uvas', price: 80 },
  { k: 'rv_estrelas', cat: 'reveillon', name: 'Poste de estrelas', price: 60, fw: 0.3, light: 35 },
  { k: 'rv_flores', cat: 'reveillon', name: 'Flores brancas e velas', price: 50, light: 30 },
  { k: 'rv_fogos', cat: 'reveillon', name: 'Caixa de fogos', price: 40 },
  { k: 'rv_baloes', cat: 'reveillon', name: 'Balões dourados', price: 25, fw: 0.3 },
  { k: 'rv_luzes', cat: 'reveillon', name: 'Varal de luzes douradas', price: 60, light: 50 },
  { k: 'rv_barco', cat: 'reveillon', name: 'Barquinho de flores', price: 70 },
  { k: 'rv_confete', cat: 'reveillon', name: 'Confete dourado', price: 10, decal: 1 },
  { k: 'mesa', cat: 'lazer', name: 'Mesa de piquenique', price: 150 },
  { k: 'balanco', cat: 'lazer', name: 'Balanço', price: 200 },
  { k: 'guarda_sol', cat: 'lazer', name: 'Guarda-sol', price: 120, fw: 0.2 },
  { k: 'cadeira', cat: 'lazer', name: 'Cadeira de balanço', price: 180 },
  { k: 'toalha', cat: 'lazer', name: 'Toalha de piquenique', price: 60, decal: 1 },
  { k: 'luzes', cat: 'lazer', name: 'Varal de luzinhas', price: 120, fw: 0.95, light: 60 },
  { k: 'lanterna', cat: 'lazer', name: 'Lanterna de pedra', price: 40, light: 45 },
  { k: 'fence', cat: 'fazenda', name: 'Cerca (trecho)', price: 15 },
  { k: 'mailbox', cat: 'fazenda', name: 'Caixa de correio', price: 50 },
  { k: 'placa', cat: 'fazenda', name: 'Placa com nome', price: 50 },
  { k: 'passarinho', cat: 'fazenda', name: 'Casinha de passarinho', price: 70, fw: 0.3 },
  { k: 'carrinho', cat: 'fazenda', name: 'Carrinho de mão', price: 90 },
  { k: 'trough', cat: 'fazenda', name: 'Cocho de água', price: 40 },
  { k: 'colmeia', cat: 'fazenda', name: 'Colmeia', price: 150 },
  { k: 'casinha_pet', cat: 'fazenda', name: 'Casinha do pet', price: 400 },
  { k: 'poco', cat: 'fazenda', name: 'Poço', price: 400 },
  { k: 'moinho', cat: 'fazenda', name: 'Moinho', price: 900 },
];
// 23/12 FAZENDINHA (aprovada por ela): galinheiro (casa 3) e estábulo (casa 4), um de cada, com obra; galinhas/vacas extras; enfeites da fazendinha. Arte fazendinha.webp.
const FZ = {
  galinheiro: [0, 0, 228, 245, 38.0, 40.8],
  estabulo: [232, 0, 312, 278, 52.0, 46.3],
  comedouro: [548, 0, 180, 99, 30.0, 16.5],
  bebedouro: [732, 0, 180, 92, 30.0, 15.3],
  ninho_ovo: [916, 0, 108, 88, 18.0, 14.7],
  ninho_ovo_cheio: [0, 282, 108, 88, 18.0, 14.7],
  fardo: [112, 282, 132, 105, 22.0, 17.5],
  latao: [248, 282, 90, 90, 15.0, 15.0],
  ovo: [342, 282, 102, 122, 0, 0],
  leite: [448, 282, 71, 122, 0, 0],
  queijo: [523, 282, 122, 92, 0, 0],
  manteiga: [649, 282, 122, 89, 0, 0],
};
for (const k of ['galinheiro', 'estabulo', 'comedouro', 'bebedouro', 'ninho_ovo', 'fardo', 'latao'])
  LJ['fz_' + k] = FZ[k];
LOJA_IT.push(
  {
    k: 'fz_galinheiro',
    cat: 'fazendinha',
    name: 'Galinheiro',
    desc: 'Vem com 1 galinha',
    price: 300,
    src: 'faz',
    uniq: 1,
    casa: 3,
  },
  {
    k: 'fz_estabulo',
    cat: 'fazendinha',
    name: 'Estábulo',
    desc: 'Vem com 1 vaca',
    price: 600,
    src: 'faz',
    uniq: 1,
    casa: 4,
  },
  { k: 'fz_comedouro', cat: 'fazendinha', name: 'Comedouro', price: 30, src: 'faz' },
  { k: 'fz_bebedouro', cat: 'fazendinha', name: 'Bebedouro', price: 30, src: 'faz' },
  { k: 'fz_ninho_ovo', cat: 'fazendinha', name: 'Ninho de palha', price: 20, src: 'faz' },
  { k: 'fz_fardo', cat: 'fazendinha', name: 'Fardo de feno', price: 25, src: 'faz' },
  { k: 'fz_latao', cat: 'fazendinha', name: 'Latão de leite', price: 40, src: 'faz' },
);
// 23/12 JARDIM DE FLORES, TINA e PIPAS (afazeres sem moeda, pedido dela). Arte em flores.webp, jardim_itens.webp, <forma>_jd.webp
LJ['jf_tulipa'] = [0, 423, 112, 141, 14.0, 17.6];
LJ['jf_margarida'] = [112, 423, 112, 141, 14.0, 17.6];
LJ['jf_lavanda'] = [224, 423, 112, 141, 14.0, 17.6];
LJ['jf_rosa'] = [336, 423, 112, 141, 14.0, 17.6];
LJ['jf_hortensia'] = [448, 423, 112, 141, 14.0, 17.6];
LJ['jf_girassol'] = [560, 423, 112, 141, 14.0, 17.6];
LJ['jd_tina'] = [400, 0, 134, 82, 22, 13.5];
LOJA_IT.unshift(
  { k: 'jf_tulipa', cat: 'jardim', name: 'Semente de tulipa', price: 3, src: 'flores', flor: 1, fw: 0.5 },
  { k: 'jf_margarida', cat: 'jardim', name: 'Semente de margarida', price: 3, src: 'flores', flor: 1, fw: 0.5 },
  { k: 'jf_lavanda', cat: 'jardim', name: 'Semente de lavanda', price: 3, src: 'flores', flor: 1, fw: 0.5 },
  { k: 'jf_rosa', cat: 'jardim', name: 'Semente de rosa', price: 3, src: 'flores', flor: 1, fw: 0.5 },
  { k: 'jf_hortensia', cat: 'jardim', name: 'Semente de hortênsia', price: 3, src: 'flores', flor: 1, fw: 0.5 },
  { k: 'jf_girassol', cat: 'jardim', name: 'Semente de girassol', price: 3, src: 'flores', flor: 1, fw: 0.5 },
);
LJ.jd_canteiro = [0, 0, 698, 198, 87.25, 24.75];
for (const [i, c] of ['tulipa', 'margarida', 'lavanda', 'rosa', 'hortensia', 'girassol'].entries()) {
  LJ['fc_' + c] = [i * 112, 3 * 141, 112, 141, 14, 17.6];
  LOJA_IT.push({
    k: 'fc_' + c,
    cat: 'jardim',
    name: ({ hortensia: 'Hortênsia' }[c] || c[0].toUpperCase() + c.slice(1)) + ' colhida',
    price: 0,
    src: 'flores2',
    hide: 1,
    colhida: 1,
    fw: 0.4,
  });
}
LOJA_IT.push({
  k: 'jd_canteiro',
  cat: 'jardim',
  name: 'Canteiro de flores',
  price: 0,
  src: 'cant',
  hide: 1,
  uniq: 1,
  cant: 1,
});
LOJA_IT.push({ k: 'jd_tina', cat: 'lazer', name: 'Tina de banho', price: 80, src: 'jdit' });
const JDIT = {
    pipa_vermelha: [0, 0, 96, 189],
    pipa_azul: [100, 0, 96, 189],
    pipa_verde: [200, 0, 96, 189],
    pipa_roxa: [300, 0, 96, 189],
    tina: [400, 0, 134, 82],
    tina_agua: [538, 0, 134, 82],
    tina_espuma: [676, 0, 134, 82],
    carretel: [814, 0, 81, 106],
  },
  FLC = { jf_tulipa: 0, jf_margarida: 1, jf_lavanda: 2, jf_rosa: 3, jf_hortensia: 4, jf_girassol: 5 },
  FLH = 141;
LOJA_CATS.push(['fazendinha', '🐔 Animais (ovos e leite)']);
const LIT = {};
for (const it of LOJA_IT) LIT[it.k] = it;
let decals = [],
  BASEW = null;
const ljKey = (it, v) => (it.v ? it.k + '_' + (v | 0) : it.k);
const baseFree = (x, y) => {
  const c = Math.floor(x / G.cell),
    r = Math.floor(y / G.cell);
  return !!(BASEW && BASEW[r] && BASEW[r][c] === '1');
};
function mkItem(q) {
  const it = LIT[q.k];
  if (!it) return null;
  const m = LJ[ljKey(it, q.v)],
    w = it.tile ? 16 : m[4],
    h = it.tile ? 16 : m[5];
  const o = {
    id: q.id,
    tag: 'it',
    ik: q.k,
    src: it.src || 'loja',
    x: q.x - w / 2,
    y: q.b - h,
    w,
    h,
    base: q.b,
    hx: m[0],
    hy: m[1],
    hw: m[2],
    hh: m[3],
    obra: !!q.obra,
  };
  if (it.decal) {
    o.decal = 1;
    if (it.tile) o.pad = 1.4;
  } else {
    const fw = w * (it.fw || 0.8);
    o.foot = [q.x - fw / 2, q.b - Math.min(6, h * 0.3), q.x + fw / 2, q.b];
    if (it.uniq) o.foot = [o.x + 1, o.base - 12, o.x + o.w - 1, o.base];
    if (it.cant) o.foot = [o.x + 2, o.base - o.h * 0.78, o.x + o.w - 2, o.base - 1];
  }
  if (it.flor) flDress(o, q);
  return o;
}
function initItems() {
  eco.items = eco.items || [];
  eco.stock = eco.stock || {};
  const cell = {};
  eco.items = eco.items.filter((q) => {
    const it = LIT[q.k];
    if (!it || !it.tile) return true;
    [q.x, q.b] = gsnap(q.x, q.b - 8);
    const c = q.x + ',' + q.b;
    if (cell[c]) {
      eco.stock[q.k] = (eco.stock[q.k] | 0) + 1;
      return false;
    }
    return (cell[c] = 1);
  });
  for (const q of eco.items) {
    const o = mkItem(q);
    if (!o) continue;
    if (o.decal) decals.push(o);
    else {
      objs.push(o);
      blk(o, '0');
    }
  }
}
function itemQ(o) {
  return (eco.items || []).find((q) => q.id === o.id);
}
function placeMsg(touch) {
  const k = st.place,
    n = eco.stock[k] | 0;
  decoMsg(
    n
      ? touch
        ? `${LIT[k].name}: confirme o lugar ou toque em outro ponto (tem ${n}).`
        : `Clique no mapa para colocar: ${LIT[k].name} (tem ${n}).`
      : 'Pronto!',
    (touch && n ? `<button class="go" data-place="ok">Colocar aqui</button> ` : '') +
      `<button class="no" data-place="0">Parar</button>`,
  );
}
function startPlace(k) {
  document.getElementById('sheet').hidden = true;
  if (!st.deco) decoOn(true);
  st.place = k;
  const it = LIT[k];
  GH = { k, v: it && it.v ? Math.floor(Math.random() * it.v) : 0, mx: cam.x, my: cam.y + 8 };
  placeMsg();
}
// 23/12 FANTASMA: o item comprado acompanha o mouse, encaixado na grade, verde se cabe e vermelho se não cabe. No toque: toca para posicionar e confirma.
let GH = null;
function ghostOf(mx, my) {
  const k = st.place,
    it = LIT[k];
  if (!it) return null;
  const v = GH && GH.k === k ? GH.v : 0,
    m = LJ[ljKey(it, v)];
  if (!m) return null;
  let [x, b] = gsnap(mx, my);
  const q = { id: 'ghost', k, v, x, b };
  let o = mkItem(q);
  if (!o.decal) {
    const n = fpN(o)[0];
    if (n % 2 === 0) {
      [q.x, q.b] = gsnap(mx, my, n);
      o = mkItem(q);
    }
  }
  return { o, ok: fits(o) };
}
function drawGhost() {
  if (!st.deco || !st.place || !GH || GH.mx == null) return;
  const g = ghostOf(GH.mx, GH.my);
  if (!g) return;
  const o = g.o;
  ctx.save();
  ctx.globalAlpha = 0.6;
  if (o.decal) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(imgs.loja, o.hx, o.hy, o.hw, o.hh, o.x, o.y, o.w, o.h);
  } else drawObj(o);
  ctx.restore();
  const [x0, y0, x1, y1] = o.decal ? [o.x, o.y, o.x + o.w, o.base] : fpOf(o);
  ctx.save();
  ctx.fillStyle = g.ok ? 'rgba(90,220,110,.28)' : 'rgba(255,80,70,.32)';
  ctx.strokeStyle = g.ok ? '#5adc6e' : '#ff5a4a';
  ctx.lineWidth = 0.8;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
}
function placeAt(mx, my) {
  const k = st.place,
    it = LIT[k];
  if (!it || !(eco.stock[k] > 0)) {
    st.place = null;
    return;
  }
  const v = GH && GH.k === k ? GH.v : 0,
    m = LJ[ljKey(it, v)],
    hh = it.tile ? 16 : m[5];
  let [x, b] = gsnap(mx, my);
  const q = { id: 'i' + (eco.itemN = (eco.itemN | 0) + 1), k, v, x, b };
  let o = mkItem(q);
  if (!o.decal) {
    const n = fpN(o)[0];
    if (n % 2 === 0) {
      [q.x, q.b] = gsnap(mx, my, n);
      [x, b] = [q.x, q.b];
      o = mkItem(q);
    }
  }
  q.x = o.x + o.w / 2;
  q.b = o.base;
  if (!fits(o)) {
    toast('Não cabe aí: tem alguma coisa no caminho.');
    return;
  }
  if (!o.decal) {
    q.obra = 1;
    o.obra = true;
  }
  if (it.colhida) {
    delete q.obra;
    o.obra = false;
  }
  if (it.flor) {
    delete q.obra;
    q.sc = 0.88 + Math.random() * 0.24;
    q.fl = Math.random() < 0.5 ? 1 : 0;
    eco.flAb = eco.flAb || {};
    if (eco.flAb[k] > 0) {
      eco.flAb[k]--;
      const n = Date.now();
      q.pl = n;
      q.w = n;
      q.lt = n;
      q.g = FL_TOT();
    }
    flDress(o, q);
  }
  if (o.decal) decals.push(o);
  else {
    objs.push(o);
    blk(o, '0');
  }
  eco.items.push(q);
  eco.stock[k]--;
  if (q.obra) obraAdd('item', q.id, { ik: k, dur: obraMs('item', k) });
  for (let i = 0; i < 6; i++)
    wfx.push({
      k: 'chip',
      x: x + (Math.random() - 0.5) * o.w,
      y: b - o.h * 0.4,
      vx: (Math.random() - 0.5) * 30,
      vy: -15 - Math.random() * 15,
      g: 60,
      life: 0.6,
      delay: 0,
    });
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
  if (GH) GH.v = it.v ? Math.floor(Math.random() * it.v) : 0;
  if (!(eco.stock[k] > 0)) {
    st.place = null;
    GH = null;
    decoMsg(
      it.colhida
        ? `${it.name.replace(' colhida', '')} no lugar! Colha mais no canteiro.`
        : `Acabou: ${it.name}. Tem mais na Lojinha.`,
      '',
    );
  } else placeMsg();
  save();
}
function keepItem(yes) {
  if (!deco || !deco.keep) return;
  const o = deco.keep;
  deco = null;
  const vend = yes === 'v';
  if (vend && !decoVende(o.ik)) return;
  if (yes && o.ik === 'jd_canteiro') {
    toast('O canteiro de flores não vai pro baú: arraste para mudar de lugar.');
    return;
  }
  if (yes) {
    if (o.decal) decals = decals.filter((d) => d !== o);
    else {
      blk(o, '1');
      objs = objs.filter((d) => d !== o);
    }
    if (o.fq && flStage(o.fq) === 3) {
      eco.flAb = eco.flAb || {};
      eco.flAb[o.ik] = (eco.flAb[o.ik] | 0) + 1;
    }
    eco.items = eco.items.filter((q) => q.id !== o.id);
    if (vend) {
      eco.envio[o.ik] = (eco.envio[o.ik] | 0) + 1;
      toast(
        LIT[o.ik].name +
          ': separado para vender às 22h (' +
          sellP(o.ik) +
          ' moedas). Dá para desistir no Baú, aba À venda.',
      );
    } else {
      eco.stock[o.ik] = (eco.stock[o.ik] | 0) + 1;
      toast(LIT[o.ik].name + ' guardado no baú.');
    }
    save();
  }
  decoMsg('Arraste para mudar de lugar. Toque numa árvore ou pedra para retirar. Arraste o chão para olhar o mapa.');
}
const itemOwned = (k) => (eco.items || []).some((q) => q.k === k) || (eco.stock[k] | 0) > 0;
function itemLock(it) {
  if (it.casa && casaL < it.casa) return `Precisa da casa nível ${it.casa}.`;
  if (it.uniq && itemOwned(it.k)) return 'Você já tem.';
  return '';
}
function buyItem(k, n) {
  const it = LIT[k],
    p = it.price * n;
  if (!it || eco.coins < p) return;
  {
    const l = itemLock(it);
    if (l) {
      toast(l);
      return;
    }
  }
  eco.coins -= p;
  eco.stock[k] = (eco.stock[k] | 0) + n;
  ecoInfo();
  save();
  startPlace(k);
}
const LTHUMB = {};
function itemThumb(k) {
  if (LTHUMB[k]) return LTHUMB[k];
  const it = LIT[k],
    IM = imgs[it.src || 'loja'];
  if (!IM) return '';
  const m = LJ[ljKey(it, 0)],
    c = document.createElement('canvas'),
    S = 64,
    sc = Math.min(S / m[2], S / m[3]);
  c.width = c.height = S;
  const x = c.getContext('2d');
  const w = m[2] * sc,
    h = m[3] * sc;
  x.drawImage(IM, m[0], m[1], m[2], m[3], (S - w) / 2, S - h, w, h);
  return (LTHUMB[k] = c.toDataURL());
}
const isLight = (o) =>
  !o.obra &&
  (o.tag === 'lamp' ||
    o.tag === 'campfire' ||
    o.tag === 'minelamp' ||
    o.tag === 'furnace' ||
    o.tag === 'torch' ||
    (o.tag === 'it' && LIT[o.ik] && LIT[o.ik].light));
