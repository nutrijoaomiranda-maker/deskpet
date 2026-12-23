// ---- 23/12 VISITA RÁPIDA ----------------------------------------------------------
let NV = (() => {
    try {
      return localStorage.getItem('bichinho_ui_bar') !== 'antiga';
    } catch (e) {
      return true;
    }
  })(),
  CARE = null;
const VB = [
  ['comer', 'Comer'],
  ['carinho', 'Carinho'],
  ['bola', 'Brincar'],
  ['horta', 'Horta'],
];
const runOrd = (a) => {
  const b = document.querySelector(`#bar button[data-a="${a}"]`);
  if (b) b.click();
};
function vIcon(a) {
  return ICO[a] ? IC(a, 26) : a === 'recolher' && ICON.egg ? `<img src="${ICON.egg}" alt="">` : '';
}
function renderVBar() {
  const st_ = document.getElementById('stage');
  st_.classList.toggle('nv', NV);
  document.getElementById('barBtn').textContent = NV ? 'Usar a barra antiga' : 'Usar a barra nova';
  if (!NV) return;
  const dot = !document.getElementById('encDot').hidden;
  document.getElementById('vbar').innerHTML =
    VB.map(([a, n]) => `<button data-v="${a}">${vIcon(a)}${n}</button>`).join('') +
    `<button data-v="mais" aria-expanded="${!document.getElementById('vmais').hidden}"><span class="pt">•••</span>Mais${dot ? '<span class="encDot"></span>' : ''}</button>`;
  const extra = ACTS.filter(
    (a) => !VB.some((v) => v[0] === a[1]) && document.querySelector(`#bar button[data-a="${a[1]}"]`),
  ).map((a) => [a[1], a[1] === 'recolher' ? 'Ovos e leite' : a[1] === 'frutas' ? 'Frutas' : a[0]]);
  document.getElementById('vmais').innerHTML =
    extra.map(([a, n]) => `<button data-v="${a}">${vIcon(a)}${n}</button>`).join('') +
    (eco.pipas && Object.keys(eco.pipas).length
      ? `<button data-v="_pipa">${imgs.jdit ? `<img src="${jdThumb('carretel')}" alt="">` : ''}Soltar pipa</button>`
      : '') +
    (cantObj()
      ? `<button data-v="_cant">${imgs.flores2 ? `<img src="${semIcon('jf_tulipa')}" alt="">` : ''}Flores</button>`
      : '') +
    `<button data-v="_deco">${IC('decorar', 26)}Decorar</button><button data-v="_enc" style="position:relative">${IC('encomendas', 26)}Encomendas${dot ? '<span class="encDot"></span>' : ''}</button><button data-v="_bk">${IC('bau', 26)}Backup</button><button data-v="_aj">${IC('ajustes', 26)}Ajustes</button>`;
}
function vClick(e) {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  const a = b.dataset.v,
    M = document.getElementById('vmais');
  if (a === 'mais') {
    M.hidden = !M.hidden;
    renderVBar();
    return;
  }
  M.hidden = true;
  renderVBar();
  if (a === '_cant') return openCant();
  if (a === '_pipa') {
    followPet();
    CARE = null;
    pet.chain = [];
    pet.hortaLoop = false;
    pet.queue = null;
    idle();
    return pipa();
  }
  if (a === '_deco') return document.getElementById('decoBtn').click();
  if (a === '_enc') return document.getElementById('encBtn').click();
  if (a === '_aj') return document.getElementById('gear').click();
  if (a === '_bk') return bkPainel();
  runOrd(a);
}
document.getElementById('vbar').addEventListener('click', vClick);
document.getElementById('vmais').addEventListener('click', vClick);
document.getElementById('barBtn').addEventListener('click', () => {
  NV = !NV;
  try {
    localStorage.setItem('bichinho_ui_bar', NV ? 'nova' : 'antiga');
  } catch (e) {}
  hideWish();
  renderVBar();
  requestAnimationFrame(resize);
});
// cuidar de tudo: presente, colher, regar, ovos e leite, comer (e guardar no fim). Não vende, não compra, não planta, não pesca. Outra ordem interrompe.
const CARE_LBL = {
  presente: 'Entregando o presentinho',
  colher: 'Colhendo a horta',
  regar: 'Regando a horta',
  flores: 'Cuidando das flores',
  recolher: 'Recolhendo ovos e leite',
  comer: 'Comendo',
};
function giftDue() {
  const G = giftDia(),
    f = dayFrac();
  return G.guard > 0 || G.t.some((t, i) => !G.g[i] && f >= t);
}
const careCan = {
  flores: () => cantPend() >= 0 || cantSede() || flObjs().some((o) => !o.fq.pl || flSede(o.fq)),
  presente: giftDue,
  colher: () => !!pickPlot('colher'),
  regar: () => !!pickPlot('regar'),
  recolher: () => !!(farmReady('g') || farmReady('v')),
  comer: () => needs.food <= FOME_CUIDAR && (hasAuto(eco.bag) || hasAuto(eco.bau) || eco.pote.length > 0),
};
function careList() {
  return Object.keys(CARE_LBL).filter((k) => careCan[k]());
}
function careStart(list) {
  list = list || careList();
  if (!list.length) {
    toast('Está tudo em dia!');
    return;
  }
  hideWish();
  followPet();
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  if (pet.anim !== 'dormindo' || true) {
    pet.endAct = null;
    pet.work = null;
    pet.sleepOn = null;
    pet.over = null;
    pet.kick = null;
    fishing = null;
    idle();
  }
  CARE = { q: list.slice(), n: list.length, i: 0 };
  careNext();
}
function careNext() {
  if (!CARE) return false;
  while (CARE.q.length && !careCan[CARE.q[0]]()) CARE.q.shift();
  if (!CARE.q.length) {
    CARE = null;
    if (Object.keys(eco.bag).length && O('chest')) return (ORD.guardar(), true);
    act('feliz', loops('feliz', 1), 'tudo pronto! pode voltar ao trabalho', 1);
    burst('heart', 2);
    return true;
  }
  const k = CARE.q[0];
  CARE.i = CARE.n - CARE.q.length + 1;
  if (k !== 'colher' && k !== 'regar' && k !== 'flores') CARE.q.shift();
  if (k === 'presente') {
    idle();
    giftTick();
  } else if (k === 'colher' || k === 'regar') farm(k);
  else if (k === 'flores') {
    if (cantPend() >= 0) cantPlant();
    else if (cantSede()) cantWater();
    else {
      const o = flObjs().find((o) => !o.fq.pl) || flObjs().find((o) => flSede(o.fq));
      if (o.fq.pl) flWater(o);
      else flPlant(o);
    }
  } else ORD[k]();
  return true;
}
// pedido (balão clicável): um por vez, some em 14 s e volta mais tarde; pausa com janela aberta, Decorar ou ele ocupado
let WISH = null,
  wishNext = Date.now() + 25000;
const WISH_DEF = [
  [
    'tutcomer',
    () => eco.tut && eco.tut.step === 3,
    'Bateu uma fominha. Vamos comer?',
    () => IC('comer', 24),
    () => {
      eco.tut.step = 4;
      save();
      ORD.comer();
    },
  ],
  [
    'fome',
    () => needs.food <= FOME_SO && careCan.comer(),
    'Deu uma fominha',
    () => IC('comer', 24),
    () => careStart(['comer']),
  ],
  ['colher', () => !!pickPlot('colher'), 'A horta está pronta!', () => IC('horta', 24), () => careStart(['colher'])],
  [
    'sede',
    () => !!pickPlot('regar'),
    'As plantas estão com sede',
    () => IC2('regador', 24),
    () => careStart(['regar']),
  ],
  [
    'fazenda',
    () => !!(farmReady('g') || farmReady('v')),
    'Tem ovo e leite para pegar',
    () => vIcon('recolher'),
    () => careStart(['recolher']),
  ],
  ['carinho', () => needs.love < 45, 'Queria um carinho', () => IC('carinho', 24), () => runOrd('carinho')],
  [
    'pausa',
    () => pausaDue(),
    'Vamos esticar as pernas?',
    () => IC('carinho', 24),
    () => pausaStart(),
    () => pausaShown(),
  ],
  [
    'oi',
    () => !!greetPend,
    () => greetPend,
    () => '',
    null,
    () => {
      greetPend = null;
      surpresa('acenando');
    },
    6000,
  ],
  [
    'tarde',
    () => lateDue(),
    'Já está tarde, hein? Descansa um pouco.',
    () => IC('dormir', 24),
    null,
    () => LS('bichinho_tarde', hojeK()),
    9000,
  ],
];
function wishPaused() {
  const v = (id) => {
    const e = document.getElementById(id);
    return e && !e.hidden;
  };
  return (
    !NV ||
    st.deco ||
    v('sheet') ||
    v('pot') ||
    v('enc') ||
    v('intro') ||
    v('volta') ||
    v('inicio') ||
    v('vmais') ||
    v('pausa') ||
    pet.evo ||
    CARE ||
    (pet.state !== 'idle' && !(pet.state === 'act' && ['parado', 'feliz', 'ho_pausa'].includes(pet.anim))) ||
    pet.anim === 'dormindo'
  );
}
function showWish(w) {
  WISH = { ...w, until: Date.now() + (w.dur || 14000) };
  const b = document.getElementById('wish');
  b.innerHTML = (w.icon || '') + `<span>${w.text}</span>`;
  b.hidden = false;
  placeWish();
}
function hideWish(later) {
  WISH = null;
  document.getElementById('wish').hidden = true;
  if (later) wishNext = Date.now() + later;
}
function wishTick() {
  if (wishPaused()) {
    if (WISH) hideWish(15000);
    return;
  }
  if (WISH) {
    if (Date.now() > WISH.until) hideWish(60000 + Math.random() * 60000);
    return;
  }
  if (Date.now() < wishNext) return;
  const d = WISH_DEF.find((d) => d[1]());
  if (!d) {
    wishNext = Date.now() + 30000;
    return;
  }
  const tx = typeof d[2] === 'function' ? d[2]() : d[2];
  if (d[5]) d[5]();
  showWish({ k: d[0], text: tx, icon: d[3](), run: d[4], dur: d[6] });
}
function placeWish() {
  if (!WISH) return;
  const b = document.getElementById('wish'),
    [Z, cx, cy] = view(),
    sc = SC(),
    top = pet.y - pet.arc - A('parado').ay * sc - 4;
  const X = W / 2 + (pet.x - cx) * Z,
    Y = H / 2 + (top - cy) * Z,
    bw = b.offsetWidth,
    bh = b.offsetHeight;
  b.style.transform = `translate(${Math.max(6, Math.min(W - bw - 6, X - bw / 2))}px,${Math.max(44, Y - bh - 10)}px)`;
}
document.getElementById('wish').addEventListener('click', () => {
  const w = WISH;
  hideWish(w && !w.run ? 20000 : 90000);
  if (w && w.run) w.run();
});
setInterval(wishTick, 1000);
// resumo ao voltar (20+ min fora e só se houver algo a fazer)
function showReturn(back, parts) {
  const L = [],
    ic = (k) => IC(k, 24);
  const ready = plots.filter(NEED.colher).length,
    th = plots.filter(NEED.regar).length;
  if (ready)
    L.push([ic('horta'), ready > 1 ? `${ready} canteiros prontos para colher` : '1 canteiro pronto para colher']);
  else if (th) L.push([IC2('regador', 24), 'A horta está com sede']);
  if (giftDue()) L.push([IC2('presente', 24), 'Ele achou um presentinho']);
  const fz = farmReady('g') + farmReady('v');
  if (fz && L.length < 3) L.push([vIcon('recolher'), 'Tem ovo e leite para recolher']);
  if (needs.food <= FOME_CUIDAR && L.length < 3) L.push([ic('comer'), 'Ele está com um pouco de fome']);
  if (!L.length) return false;
  const nx = casaL < 8 ? casaL + 1 : 0;
  let obj = '';
  if (nx) {
    const pr = CASA_PRECO[casaL],
      falta = Math.max(0, pr - eco.coins),
      bt = Object.entries(CASA_BARS[nx - 1] || {})
        .filter(([k, q]) => have(k) < q)
        .map(([k, q]) => {
          const n = q - have(k);
          return `${n} ${n > 1 ? 'barras' : 'barra'} de ${NAME[k].replace('Barra de ', '')}`;
        });
    obj = `<div class="obj"><div><span>Próximo: <b>casa nível ${nx}</b></span><span>${falta || bt.length ? '' : 'pronto!'}</span></div>${
      falta || bt.length
        ? `<small style="color:#6a5a3c">Faltam ${[falta ? falta + ' moedas' : '', ...bt]
            .filter(Boolean)
            .join(', ')
            .replace(/, ([^,]*)$/, ' e $1')}</small>`
        : ''
    }<s><i style="width:${Math.min(100, (eco.coins / pr) * 100)}%"></i></s></div>`;
  }
  const sub = parts.filter((t) => !/ficou fora|pronta|com sede|cresceram/.test(t)).join(' ');
  const v = document.getElementById('volta');
  const gr = greetPend;
  greetPend = null;
  v.innerHTML = `<div class="cart" role="dialog" aria-labelledby="voltaT"><h3 id="voltaT">${gr || 'Que bom que voltou!'}</h3><p>${gr ? 'Que bom que voltou. ' : ''}${parts[0]}${sub ? ' ' + sub : ''}</p><ul>${L.slice(
    0,
    3,
  )
    .map(([i, t]) => `<li>${i}${t}</li>`)
    .join(
      '',
    )}</ul>${obj}<button class="go2" data-r="tudo">Cuidar de tudo</button><button class="nao" data-r="nao">Agora não</button></div>`;
  v.hidden = false;
  v.onclick = (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    v.hidden = true;
    if (b.dataset.r === 'tudo') careStart();
    else hideWish(20000);
  };
  return true;
}
// nome da ordem ao passar o mouse (balãozinho à direita do botão)
{
  const tip = document.createElement('div');
  tip.id = 'ordTip';
  tip.hidden = true;
  document.body.appendChild(tip);
  const bar = document.getElementById('bar');
  bar.addEventListener('pointerover', (e) => {
    const b = e.target.closest('button[data-tip]');
    if (!b) return;
    const r = b.getBoundingClientRect();
    tip.textContent = b.dataset.tip + (b.dataset.a === 'pescar' ? ` (${fishLeft()} de ${FISH_DAY} peixes hoje)` : '');
    tip.hidden = false;
    tip.style.left = r.right + 8 + 'px';
    tip.style.top = r.top + r.height / 2 - 12 + 'px';
  });
  bar.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('button[data-tip]')) tip.hidden = true;
  });
  bar.addEventListener('click', () => {
    tip.hidden = true;
  });
}
document.getElementById('formas').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  st.forma = b.dataset.f;
  pet.t = 0;
  pet.evo = null;
  renderUI();
  evoInfo();
  snap();
  save();
});
document.getElementById('bar').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  CARE = null;
  hideWish(30000);
  followPet();
  window._ordClick = Date.now();
  if (b.dataset.a === 'bau') return openSheet();
  if (pet.evo) return;
  if (b.dataset.a === 'frutas' && !fruitObjs.some((o) => !o.hidden && fruitReady(o))) {
    const w = Math.min(...fruitObjs.filter((o) => !o.hidden).map((o) => (eco.fruit[o.id] || 0) - Date.now()));
    const h = w / 3600000;
    return toast(
      'Nenhuma fruta madura agora. A próxima fica pronta em ' +
        (h >= 1 ? Math.ceil(h) + ' h' : Math.max(1, Math.ceil(w / 60000)) + ' min') +
        '.',
    );
  }
  if (b.dataset.a === 'cozinhar' || b.dataset.a === 'fundir') {
    noteOrder(b.dataset.a);
    return ORD[b.dataset.a]();
  }
  evo.acts++;
  noteOrder(b.dataset.a);
  const busy =
    (pet.state === 'act' && !['parado', 'feliz', 'triste', 'surpreso'].includes(pet.anim)) ||
    (pet.state === 'walk' && pet.after && pet.after !== idle);
  if (busy && b.dataset.a !== 'carinho') {
    pet.queue = b.dataset.a;
    pet.chain = [];
    pet.hortaLoop = false;
    $s.textContent = pet.label.charAt(0).toUpperCase() + pet.label.slice(1) + ' · já vou!';
    return;
  }
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  pet.sleepOn = null;
  pet.over = null;
  pet.kick = null;
  ORD[b.dataset.a]();
});
document.getElementById('horas').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  st.hora = b.dataset.h;
  renderUI();
  snap();
});
document.getElementById('mina').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (pet.evo) return;
  evo.acts++;
  noteOrder('minerar');
  pet.sleepOn = null;
  pet.over = null;
  pet.kick = null;
  ORD.minerar();
});
document.getElementById('pesca').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (pet.evo) return;
  evo.acts++;
  noteOrder('pescar');
  pet.sleepOn = null;
  pet.over = null;
  pet.kick = null;
  ORD.pescar();
});
document.getElementById('horta').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (pet.evo) return;
  evo.acts++;
  noteOrder(b.dataset.a);
  pet.sleepOn = null;
  pet.over = null;
  pet.kick = null;
  ORD[b.dataset.a]();
});
document.getElementById('seed').addEventListener('change', (e) => {
  st.seed = e.target.value;
  snap();
  save();
});
document.getElementById('eco').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.e === 'abrir') openSheet();
  else if (!sellBau('Vendido')) toast('Nada separado para vender. Abra o baú e escolha o que vender.');
});
document.getElementById('bauBtn').addEventListener('click', () => openSheet('bau'));
document.getElementById('lojaBtn').addEventListener('click', () => openSheet('loja'));
document.getElementById('decoBtn').addEventListener('click', () => decoOn(!st.deco));
document.getElementById('decoOk').addEventListener('click', () => decoOn(false));
document.getElementById('decoAsk').addEventListener('click', (e) => {
  const ks = e.target.closest('[data-keeps]');
  if (ks && deco && deco.keepS) {
    const k = deco.keepS,
      m = ks.dataset.keeps;
    deco = null;
    if (m !== '0') {
      eco.guard = eco.guard || {};
      eco.guard[k] = 1;
      if (m === 'v') eco.envio['sh_' + k] = 1;
      applyShop();
      if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
      const nm = SHOP.find((i) => i.k === k).name;
      toast(
        m === 'v'
          ? nm +
              ': separado para vender às 22h (' +
              sellP('sh_' + k) +
              ' moedas). Dá para desistir no Baú, aba À venda.'
          : nm + ' guardado no baú.',
      );
      save();
    }
    return decoMsg(
      'Arraste para mudar de lugar. Toque numa árvore ou pedra para mudar de lugar ou retirar. Arraste o chão para olhar o mapa.',
      '',
    );
  }
  const kb = e.target.closest('[data-keep]');
  if (kb) return keepItem(kb.dataset.keep === 'v' ? 'v' : kb.dataset.keep === '1');
  const mvb = e.target.closest('[data-mv]');
  if (mvb && deco && deco.rm) {
    st.mvObj = deco.rm;
    deco = null;
    return decoMsg('Agora arraste até o novo lugar (de graça).', '');
  }
  const pb = e.target.closest('[data-place]');
  if (pb && pb.dataset.place === 'ok') {
    if (GH && GH.mx != null) placeAt(GH.mx, GH.my);
    return;
  }
  if (pb) {
    st.place = null;
    GH = null;
    return decoMsg(
      'Arraste para mudar de lugar. Toque numa árvore ou pedra para retirar. Arraste o chão para olhar o mapa.',
      '',
    );
  }
  const b = e.target.closest('[data-rm]');
  if (b && !b.disabled) decoRemove(b.dataset.rm === '1');
});
{
  const pt = (e) => {
    const r = cv.getBoundingClientRect(),
      [Z, cx, cy] = view();
    return [cx + (e.clientX - r.left - W / 2) / Z, cy + (e.clientY - r.top - H / 2) / Z, e.clientX, e.clientY, Z];
  };
  cv.addEventListener('pointermove', (e) => {
    if (st.deco && st.place && e.pointerType !== 'touch') {
      const [mx, my] = pt(e);
      GH = GH && GH.k === st.place ? GH : { k: st.place, v: 0 };
      GH.mx = mx;
      GH.my = my;
    }
  });
  cv.addEventListener('pointerdown', (e) => {
    window._ptype = e.pointerType;
    if (!st.deco) return;
    const [mx, my, sx, sy] = pt(e);
    cv.setPointerCapture(e.pointerId);
    decoDown(mx, my, sx, sy);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!st.deco || !deco) return;
    const [mx, my, sx, sy, Z] = pt(e);
    decoMove(mx, my, sx, sy, Z);
  });
  cv.addEventListener('pointerup', (e) => {
    if (st.deco) decoUp();
  });
}
// zoom da tela: rodinha do mouse, pinça com 2 dedos e botões + e −. Não afasta além do mapa inteiro cobrindo a tela.
const zMin = () => Math.max(W / data.map.w, H / data.map.h),
  Z_MAX = 6;
function setZoom(z) {
  if (!data) return;
  st.whole = false;
  wholeEl.checked = false;
  st.zoom = Math.max(zMin(), Math.min(Z_MAX, z));
  zoomEl.value = st.zoom;
  snap();
}
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    setZoom(st.zoom * Math.exp(-e.deltaY * 0.0015));
  },
  { passive: false },
);
{
  const box = document.getElementById('somBox'),
    btn = document.getElementById('somBtn'),
    v = document.getElementById('somVol'),
    a = document.getElementById('somAmb'),
    m = document.getElementById('somMus'),
    o = document.getElementById('somOn');
  const sync = () => {
    v.value = SOM.vol;
    a.checked = SOM.amb;
    m.checked = SOM.mus;
    o.checked = SOM.on;
    btn.innerHTML = IC('som', 24);
    btn.classList.toggle('off', !(SOM.on && SOM.vol > 0));
  };
  sync();
  btn.addEventListener('click', () => {
    box.hidden = !box.hidden;
  });
  v.addEventListener('input', () => {
    SOM.vol = +v.value;
    SOM.on = SOM.vol > 0 || SOM.on;
    sync();
    somApply();
    somSave();
  });
  a.addEventListener('change', () => {
    SOM.amb = a.checked;
    somApply();
    somSave();
  });
  m.addEventListener('change', () => {
    SOM.mus = m.checked;
    somApply();
    somSave();
  });
  o.addEventListener('change', () => {
    SOM.on = o.checked;
    sync();
    somApply();
    somSave();
  });
}
document.getElementById('zIn').addEventListener('click', () => setZoom(st.zoom * 1.25));
document.getElementById('zOut').addEventListener('click', () => setZoom(st.zoom / 1.25));
{
  const P = new Map();
  let d0 = 0,
    z0 = 0;
  const dist = () => {
    const [a, b] = [...P.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  cv.addEventListener('pointerdown', (e) => {
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) {
      d0 = dist();
      z0 = st.zoom;
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!P.has(e.pointerId)) return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2 && d0 > 10) setZoom((z0 * dist()) / d0);
  });
  const up = (e) => {
    P.delete(e.pointerId);
    if (P.size < 2) d0 = 0;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
}
document.getElementById('sheetX').addEventListener('click', () => (document.getElementById('sheet').hidden = true));
document.getElementById('sheet').addEventListener('click', (e) => {
  if (e.target.id === 'sheet') {
    e.currentTarget.hidden = true;
    return;
  }
  const b = e.target.closest('button[data-s]');
  if (!b || b.disabled) return;
  const k = b.dataset.k,
    a = b.dataset.s;
  if (a === 'guardar') {
    document.getElementById('sheet').hidden = true;
    pet.chain = [];
    pet.hortaLoop = false;
    pet.sleepOn = null;
    pet.over = null;
    pet.kick = null;
    evo.acts++;
    return ORD.guardar();
  }
  if (a === 'pote' && eco.bau[k] > 0 && eco.pote.length < BOWL_MAX) {
    eco.bau[k]--;
    eco.pote.push(k);
  } else if (a === 'abreVenda') {
    sellOpen = sellOpen === k ? null : k;
  } else if ((a === 'vende' || a === 'vendeM' || a === 'vendeT') && eco.bau[k] > 0 && !DISH[k]) {
    const n = a === 'vende' ? 1 : a === 'vendeM' ? Math.max(1, Math.floor(eco.bau[k] / 2)) : eco.bau[k];
    eco.bau[k] -= n;
    eco.envio[k] = (eco.envio[k] || 0) + n;
    coinPop(b, (PRICE[k] || 5) * n);
    if (!eco.bau[k]) sellOpen = null;
  } else if (a === 'tira' && eco.envio[k] > 0) {
    eco.envio[k]--;
    eco.bau[k] = (eco.bau[k] || 0) + 1;
  } else if (a === 'agora') {
    sellBau('Vendido');
    return;
  } else if (a === 'loja') {
    shopBuy(k);
  } else if (a === 'usar') {
    st.seed = k;
    const sel = document.getElementById('seed');
    if (sel) sel.value = k;
  } else if (a === 'construir') {
    document.getElementById('sheet').hidden = true;
    evo.acts++;
    return build();
  } else if (a === 'seasons') {
    st.allSeasons = !st.allSeasons;
  } else if (a === 'areasT') {
    for (const k in AREA_INFO) if (!eco.areas[k]) openArea(k);
    renderBar();
    ecoInfo();
    save();
    document.getElementById('sheet').hidden = true;
    toast('Pomar e mata do leste abertos (teste).');
    return;
  } else if (a === 'cheat') {
    eco.coins += 10000;
    toast('+10.000 moedinhas!');
  } else if (a === 'cheatB') {
    for (const k of ['bar_cu', 'bar_fe', 'bar_au']) eco.bau[k] = (eco.bau[k] || 0) + 5;
    toast('+5 barras de cobre, ferro e ouro no baú!');
  } else if (a === 'area') return buyArea(k);
  else if (a === 'item') return buyItem(k, +b.dataset.n || 1);
  else if (a === 'bicho') {
    farmBuy(k);
  } else if (a === 'pipa') {
    pipaBuy(k);
    renderSheet();
  } else if (a === 'colocar') return startPlace(k);
  else if (a === 'canteiro') {
    document.getElementById('sheet').hidden = true;
    return openCant();
  } else if (a === 'semente' && eco.coins >= SEEDP(k)) {
    eco.coins -= SEEDP(k);
    eco.seeds[k] = (eco.seeds[k] || 0) + PACK_N;
    st.seed = k;
  } else if (a === 'encher') {
    takeFood(eco.bau, BOWL_MAX);
  } else if (a === 'vendeTudo' || a === 'vendeSobra') {
    for (const x of Object.keys(eco.bau)) {
      if ((a === 'vendeSobra' && FOOD(x)) || DISH[x]) continue;
      eco.envio[x] = (eco.envio[x] || 0) + eco.bau[x];
      eco.bau[x] = 0;
    }
  }
  for (const o of [eco.bau, eco.envio]) for (const x in o) if (!o[x]) delete o[x];
  ecoInfo();
  save();
  renderSheet();
});
document.getElementById('shop').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const k = b.dataset.k;
  if (eco.coins < SEEDP(k)) return;
  eco.coins -= SEEDP(k);
  eco.seeds[k] = (eco.seeds[k] || 0) + PACK_N;
  st.seed = k;
  document.getElementById('seed').value = k;
  ecoInfo();
  save();
});
document.getElementById('evoNow').addEventListener('click', () => evolve());
if (SO_FILHOTE) document.getElementById('evoNow').parentElement.hidden = true;
document.getElementById('build').addEventListener('click', () => {
  evo.acts++;
  build();
});
document.getElementById('cheat').addEventListener('click', () => {
  eco.coins += 10000;
  ecoInfo();
  save();
  toast('+10.000 moedinhas!');
});
document.getElementById('gear').addEventListener('click', (e) => {
  const on = document.body.classList.toggle('panel');
  e.currentTarget.setAttribute('aria-pressed', on);
  requestAnimationFrame(resize);
});
let resetArm = 0;
document.getElementById('reset').addEventListener('click', (e) => {
  if (Date.now() - resetArm > 4000) {
    resetArm = Date.now();
    e.target.textContent = 'Clique de novo para apagar tudo';
    setTimeout(() => (e.target.textContent = 'Começar do zero'), 4000);
    return;
  }
  try {
    saveBackup();
    SAVE_READY = false;
    localStorage.removeItem(SAVE_KEY);
  } catch (_) {}
  location.reload();
});
addEventListener('pagehide', () => save());
document.getElementById('saveCopy').addEventListener('click', async () => {
  save();
  const raw = localStorage.getItem(SAVE_KEY) || '';
  const code = btoa(unescape(encodeURIComponent(raw)));
  try {
    await navigator.clipboard.writeText(code);
    toast('Save copiado! Guarde esse texto num lugar seguro (ou cole no outro computador em "Colar save").');
  } catch (e) {
    prompt('Copie este texto e guarde:', code);
  }
});
function useSaveRaw(raw, msg) {
  let o;
  try {
    o = JSON.parse(raw);
  } catch (e) {}
  if (!o || o.v !== 1) {
    toast('Esse save não é válido.');
    return;
  }
  SAVE_READY = false;
  saveBackup();
  localStorage.setItem(SAVE_KEY, raw);
  toast(msg);
  setTimeout(() => location.reload(), 900);
}
document.getElementById('savePaste').addEventListener('click', () => {
  const t = prompt('Cole aqui o texto do seu save:');
  if (!t) return;
  let raw = '';
  try {
    raw = decodeURIComponent(escape(atob(t.trim())));
  } catch (e) {
    toast('Esse texto não é um save.');
    return;
  }
  useSaveRaw(raw, 'Save carregado! Abrindo...');
});
document.getElementById('saveBak').addEventListener('click', () => {
  const ks = Object.keys(localStorage)
    .filter((x) => x.startsWith(SAVE_KEY + '_dia_'))
    .sort()
    .reverse();
  const L = [
    [SAVE_KEY + '_bak', 'quando abriu o jogo agora'],
    ...ks.map((k) => [k, 'do dia ' + k.slice((SAVE_KEY + '_dia_').length)]),
  ].filter(([k]) => localStorage.getItem(k));
  if (!L.length) {
    toast('Ainda não tem save anterior guardado.');
    return;
  }
  const n = prompt('Qual save recuperar?\n' + L.map(([k, d], i) => `${i + 1} = ${d}`).join('\n'), '1');
  const i = (parseInt(n) || 0) - 1;
  if (!L[i]) return;
  useSaveRaw(localStorage.getItem(L[i][0]), 'Save recuperado! Abrindo...');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
});
document.getElementById('estSel').addEventListener('change', (e) => {
  st.est = e.target.value || null;
  toast('Estação: ' + ESTN[season()]);
  clock();
});
document.getElementById('climaSel').addEventListener('change', (e) => {
  st.clima = e.target.value || null;
  clock();
});
document.getElementById('speed').addEventListener('change', (e) => {
  st.speed = e.target.value;
  hortaInfo();
  snap();
  save();
});
zoomEl.addEventListener('input', () => {
  st.zoom = +zoomEl.value;
  snap();
});
wholeEl.addEventListener('change', () => {
  st.whole = wholeEl.checked;
  snap();
});
function snap() {
  window.claude?.hot?.snapshot?.(() => ({
    forma: st.forma,
    zoom: st.zoom,
    whole: st.whole,
    hora: st.hora,
    seed: st.seed,
    speed2: st.speed,
  }));
}
new ResizeObserver(resize).observe(stage);
async function start(saved) {
  if (saved && saved.forma) {
    Object.assign(st, saved);
    st.speed = saved.speed2 || 'real';
  }
  zoomEl.value = st.zoom;
  wholeEl.checked = st.whole;
  renderUI();
  try {
    data = await (await fetch('dados/mapa.json')).json();
    G = data.map.grid;
    widenMap();
    BASEW = JSON.parse(JSON.stringify(G.walk));
    objs = data.objects.map((o, i) => ({ ...o, id: 'd' + i }));
    [imgs.chao, imgs.obj, imgs.hd, imgs.lago, imgs.crops, imgs.forma1] = await Promise.all(
      ['chao.png', 'objetos.png', 'objetos_hd.webp', 'lago.webp', 'crops_hd.webp', 'forma1.webp'].map(load),
    );
    CR = await (await fetch('dados/plantas.json')).json();
    imgs.casa = await load('casa_hd.webp').catch(() => null);
    imgs.fund = await load('fund.webp').catch(() => null);
    imgs.rio = await load('rio.webp').catch(() => null);
    imgs.mina = await load('mina.webp').catch(() => null);
    imgs.monte = await load('monte.webp').catch(() => null);
    imgs.est = await load('estacoes.webp').catch(() => null);
    imgs.ext = await load('extras.webp').catch(() => null);
    imgs.packs = await load('packs.webp').catch(() => null);
    imgs.loja = await load('loja.webp').catch(() => null);
    imgs.peixe = await load('peixe.webp').catch(() => null);
    imgs.forno = await load('forno.webp').catch(() => null);
    imgs.flo = await load('floresta.webp').catch(() => null);
    imgs.pomar = await load('pomar.webp').catch(() => null);
    imgs.ic2 = await load('icones2.webp').catch(() => null);
    for (const f of ['forma1', 'tubarao1', 'bode1']) imgs['ho_' + f] = await load(f + '_ho.webp').catch(() => null);
    setTimeout(() => {
      try {
        suImg();
        jdImg();
      } catch (e) {}
    }, 3000);
    imgs.flores = await load('flores.webp').catch(() => null);
    imgs.flores2 = await load('flores_sem_terra.webp').catch(() => null);
    imgs.saq = await load('saquinhos.webp').catch(() => null);
    imgs.cant = await load('canteiro_' + CANT_TIPO + '.webp').catch(() => null);
    imgs.jdit = await load('jardim_itens.webp').catch(() => null);
    for (const f of ['fazendinha', 'galinha', 'vaca'])
      imgs[f === 'fazendinha' ? 'faz' : f] = await load(f + '.webp').catch(() => null);
    imgs.pratos2 = await load('pratos_novos.webp').catch(() => null);
    if (imgs.faz) {
      for (const [k, q] of [
        ['egg', 'ovo'],
        ['milk', 'leite'],
      ]) {
        const m = FZ[q];
        ICON[k] = mkIcon((x) => {
          const sc = Math.min(56 / m[2], 56 / m[3]);
          x.drawImage(imgs.faz, m[0], m[1], m[2], m[3], 32 - (m[2] * sc) / 2, 60 - m[3] * sc, m[2] * sc, m[3] * sc);
        });
      }
    }
    imgs.colina = await load('colina.webp').catch(() => null);
    imgs.bfly = await load('borboletas.webp').catch(() => null);
    imgs.abelha = await load('abelha.webp').catch(() => null);
    imgs.birds = await load('passaros.webp').catch(() => null);
    imgs.chao2 = await load('chao_aberto.png').catch(() => null);
    initPlots();
    initRocks();
    initFund();
    initExtras();
    initShop();
    initPier();
    initWater();
    initLakeAnim();
    buildIcons();
    FORMAS = Object.keys(data).filter((k) => data[k].anims && k !== 'map' && !(SO_FILHOTE && /[23]$/.test(k)));
    await Promise.all(
      FORMAS.filter((k) => !imgs[k]).map(async (k) => {
        imgs[k] = await load(k + '.webp');
      }),
    );
    if (!FORMAS.includes(st.forma)) st.forma = 'forma1';
    renderUI();
  } catch (err) {
    $s.textContent = 'Não consegui carregar as imagens.';
    return;
  }
  saveBackup();
  const back = loadSave();
  {
    const sub = document.getElementById('inicioSub'),
      ini = document.getElementById('inicio');
    try {
      if (localStorage.getItem(SAVE_KEY)) sub.textContent = 'Seu bichinho está te esperando';
    } catch (e) {}
    document.getElementById('jogarBtn').addEventListener('click', () => {
      ini.classList.add('sai');
      setTimeout(() => (ini.hidden = true), 650);
    });
  }
  setPlots();
  {
    const p = objs.find((o) => o.tag === 'pesca');
    if (p && !p.small) {
      const k = 0.72,
        cx = p.x + p.w / 2;
      p.w *= k;
      p.h *= k;
      p.x = cx - p.w / 2;
      p.y = p.base - p.h;
      p.small = 1;
      if (p.foot) p.foot = [cx - p.w / 2 + 2, p.base - 5, cx + p.w / 2 - 2, p.base];
    }
  } // 22/12 20:46 varas de pescar 28% menores (pedido dela)
  for (const o of objs) o.home = [o.x - 2, o.y, o.x + o.w + 2, o.base + 4];
  for (const o of PLOTS_ALL) o.home = [o.cx - 10, o.base - 18, o.cx + 10, o.base + 10];
  applyDeco();
  gridAlign();
  applyShop();
  initItems();
  cantEnsure();
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
  initAreas();
  initMina();
  rockFix();
  initAgua();
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
  encDia();
  encDot();
  if (!FORMAS.includes(st.forma)) st.forma = 'forma1';
  renderUI();
  hortaInfo();
  mineInfo();
  fishInfo();
  [pet.x, pet.y] = back && back.pos ? nearestFree(back.pos[0], back.pos[1]) : nearestFree(190, 212);
  cam.x = pet.x;
  cam.y = pet.y - 10;
  resize();
  idle();
  applyCasa();
  checkSale();
  ecoInfo();
  needsUI();
  useTick(0);
  casaInfo();
  persoInfo();
  if (petName && eco.greetD !== hojeK()) {
    eco.greetD = hojeK();
    greetPend = saudacao();
    wishNext = Date.now() + 4000;
  }
  if (back && back.away > 60) {
    const ready = plots.filter((p) => p.crop && p.crop.stage === 4).length,
      thirsty = plots.filter(NEED.regar).length;
    const parts = [`Você ficou fora ${fmtAway(back.away)}.`];
    if (back.off && back.off.watered)
      parts.push(`Enquanto isso ${petName || 'ele'} regou ${back.off.watered} canteiro(s).`);
    if (back.off && back.off.ores.length)
      parts.push(
        `Trouxe ${back.off.ores
          .map((k) => NAME[k] || k)
          .join(' e ')
          .toLowerCase()} pro baú.`,
      );
    if (back.grew) parts.push(`${back.grew} planta(s) cresceram.`);
    if (ready) parts.push(`${ready} pronta(s) para colher.`);
    if (thirsty) parts.push(`${thirsty} com sede.`);
    if (!(NV && back.away >= 1200 && showReturn(back, parts)))
      toast(
        (document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent + ' ') +
          'Que bom que voltou! ' +
          parts.join(' '),
      );
    const h = new Date().getHours();
    if (h >= 22 || h < 7) ORD.dormir();
  }
  if (!petName) intro();
  clock();
  setInterval(() => {
    clock();
    checkSale();
    useTick(10);
  }, 10000);
  SAVE_READY = true;
  setInterval(save, 5000);
  save();
  snap();
  requestAnimationFrame(loop);
}
