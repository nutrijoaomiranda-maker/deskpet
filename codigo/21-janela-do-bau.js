// ===== BAÚ EM ABAS (23/12, igual à lojinha). Ações pelo tratador antigo (sheetDo) ou direto: potinho, plantar primeiro, canteiro, colocar no mapa, vender (sai às 22h), devolver.
const BV_IMG = {
  egg: 0,
  milk: 1,
  lettuce: 2,
  carrot: 3,
  beet: 4,
  potato: 5,
  strawberry: 6,
  tomato: 7,
  corn: 8,
  pumpkin: 9,
  fish: 10,
  apple: 11,
  berry: 12,
  mushroom: 13,
  ore_cu: 14,
  ore_fe: 15,
  ore_au: 16,
  ensopado: 17,
  sopa: 18,
  sopacog: 19,
  agridoce: 20,
  doce: 21,
  assado: 22,
  omelete: 23,
  empanado: 24,
  vitamina: 25,
  torta: 26,
  pudim: 27,
  cremosa: 28,
  bar_au: 29,
  bar_fe: 30,
  bar_cu: 31,
  potinho: 32,
  c_tulipa: 33,
  c_margarida: 34,
  c_lavanda: 35,
  c_rosa: 36,
  c_hortensia: 37,
  c_girassol: 38,
};
const BV_ABAS = [
  ['comida', 'Comida'],
  ['minerios', 'Minérios'],
  ['sementes', 'Sementes'],
  ['caminhos', 'Caminhos'],
  ['jardim', 'Jardim'],
  ['curtir', 'Curtir'],
  ['fazenda', 'Fazenda'],
  ['casa', 'Casa'],
  ['festas', 'Festas'],
  ['venda', 'À venda'],
];
let bvAba = 'comida',
  bvSel = null,
  bvQ = 1,
  bvMsg = '';
const bvIc = (k, sz, url) => {
  const n = BV_IMG[k];
  if (n != null) return `<i class="li b" style="--s:${sz}px;--c:${n % 8};--l:${Math.floor(n / 8)}"></i>`;
  return ljIc(k, sz, url);
};
function bvDecoAba(k) {
  const it = LIT[k];
  if (it.colhida) return ['jardim', 'Flores colhidas'];
  const o = LJ_ORG[k];
  if (o) return [o[0], o[1]];
  const sea = SEASON_CAT[it.cat];
  if (sea) return ['festas', (LOJA_CATS.find((c) => c[0] === it.cat) || [, ''])[1].replace(/^\W+\s*/, '')];
  return [LJ_CATABA[it.cat] || 'jardim', 'Enfeites'];
}
function bvItens() {
  const L = [],
    ent = (o) => Object.entries(o || {}).filter(([, n]) => n > 0);
  for (const [k, n] of ent(eco.bau)) {
    const food = FOOD(k),
      veg = k in SEEDS;
    if (food)
      L.push({
        k,
        q: n,
        a: 'comida',
        s:
          k in DISH
            ? 'Pratos'
            : veg
              ? 'Horta'
              : ['apple', 'berry', 'mushroom'].includes(k)
                ? 'Colhidos por ele'
                : 'Lago e fazenda',
        t: 'comida',
        v: k in DISH ? 0 : sellP(k),
        d: `Mata ${FOODVAL(k)} da fome dele.` + (k in DISH ? ' Prato não se vende.' : ''),
        n: NAME[k] || k,
        url: ICON[k],
      });
    else
      L.push({
        k,
        q: n,
        a: 'minerios',
        s: k.startsWith('bar_') ? 'Barras' : k.startsWith('ore_') ? 'Minérios' : 'Outros',
        t: 'minerio',
        v: sellP(k),
        d: k.startsWith('bar_')
          ? 'Barra para construir e melhorar a casa.'
          : k.startsWith('ore_')
            ? 'Dois iguais viram 1 barra na fundição.'
            : '',
        n: NAME[k] || k,
        url: ICON[k],
      });
  }
  for (const [k, n] of ent(eco.seeds))
    L.push({
      k: 'p_' + k,
      id: k,
      q: n,
      a: 'sementes',
      s: 'Horta',
      t: 'semente',
      n: SEEDS[k],
      d: `Sementes de ${SEEDS[k].toLowerCase()}. Cada uma colhe em ${growTxt(k)}.`,
      img: k,
      url: ICON['pack_' + k],
    });
  for (const [k, n] of ent(eco.semFl))
    L.push({
      k: 's_' + k.slice(3),
      id: k,
      q: n,
      a: 'sementes',
      s: 'Flores',
      t: 'flor',
      n: FL_NOMES[k],
      d: 'Semente para o canteiro de flores. Abre em cerca de 1 dia.',
      url: semIcon(k),
    });
  for (const [k, n] of ent(eco.stock)) {
    const it = LIT[k];
    if (!it) continue;
    const [a, s_] = bvDecoAba(k);
    L.push({
      k,
      q: n,
      a,
      s: s_,
      t: it.colhida ? 'colhida' : 'deco',
      v: decoVende(k) ? sellP(k) : 0,
      n: it.name,
      d: it.colhida
        ? 'Flor que você colheu no canteiro. Coloque onde quiser, sem obra. Não se vende.'
        : decoVende(k)
          ? `Guardado. Coloque de novo no mapa ou venda por ${sellP(k)} (metade do preço).`
          : 'Guardado. Coloque de novo no mapa.',
      img: it.colhida ? 'c_' + k.slice(3) : k,
      url: itemThumb(k),
    });
  }
  for (const k of Object.keys(eco.guard || {})) {
    if (!eco.guard[k] || eco.envio['sh_' + k]) continue;
    const it = SHOP.find((i) => i.k === k);
    if (!it) continue;
    const o = LJ_ORG[k] || ['casa', 'Outros'];
    L.push({
      k: 'sh_' + k,
      id: k,
      q: 1,
      a: o[0],
      s: o[1],
      t: 'shop',
      v: sellP('sh_' + k),
      n: it.name,
      d: `Guardado. Coloque de novo (volta ao último lugar) ou venda por ${sellP('sh_' + k)} (metade do preço).`,
      img: k,
      url: thumbOf(k),
    });
  }
  const ord = Object.keys(LJ_ORG);
  L.sort((x, y) => {
    const i = ord.indexOf(x.img || x.k),
      j = ord.indexOf(y.img || y.k);
    return (i < 0 ? 999 : i) - (j < 0 ? 999 : j);
  });
  for (const [k, n] of ent(eco.envio)) {
    const it = LIT[k],
      sh = k.startsWith('sh_') && SHOP.find((i) => i.k === k.slice(3));
    L.push({
      k: 'v_' + k,
      id: k,
      q: n,
      a: 'venda',
      s: 'Separado para vender',
      t: 'venda',
      v: sellP(k),
      n: sh ? sh.name : it ? it.name : NAME[k] || k,
      d: 'Sai às 22h. Até lá, você pode desistir.',
      img: sh ? sh.k : it && it.colhida ? 'c_' + k.slice(3) : k,
      url: sh ? thumbOf(sh.k) : it ? itemThumb(k) : ICON[k],
    });
  }
  return L;
}
const bvKey = (i) => i.img || i.k;
function openBau() {
  document.getElementById('sheet').hidden = true;
  bvMsg = '';
  bvQ = 1;
  bvSel = null;
  renderBau();
  document.getElementById('bauV').hidden = false;
}
function bvAbas(L) {
  return BV_ABAS.filter(([k]) => k === 'comida' || k === bvAba || L.some((i) => i.a === k));
}
function renderBau(keep) {
  const L = bvItens(),
    abas = bvAbas(L),
    nv = L.filter((i) => i.a === 'venda').reduce((a, i) => a + i.q, 0);
  document.getElementById('bvDin').innerHTML = ljIc('moeda', 24) + eco.coins.toLocaleString('pt-BR');
  document.getElementById('bvNav').innerHTML = abas
    .map(
      ([k, n]) =>
        `<button role="tab" data-a="${k}" aria-selected="${k === bvAba}">${n}${k === 'venda' && nv ? ` <span class="nv">${nv}</span>` : ''}</button>`,
    )
    .join('');
  const l = L.filter((i) => i.a === bvAba);
  if (!l.some((i) => i.k === bvSel)) {
    bvSel = l[0] ? l[0].k : null;
    bvQ = 1;
  }
  const box = document.getElementById('bvLista'),
    y = box.scrollTop,
    vd = bvAba === 'venda',
    bag = Object.entries(eco.bag).filter(([, n]) => n > 0);
  const tot = l.reduce((a, i) => a + (vd ? i.v * i.q : 0), 0);
  box.innerHTML =
    (bvAba === 'comida'
      ? `<div class="pote">${bvIc('potinho', 48)}${Array.from({ length: BOWL_MAX }, (_, i) => `<span class="v">${eco.pote[i] ? bvIc(eco.pote[i], 32, ICON[eco.pote[i]]) : ''}</span>`).join('')}<span>Potinho dele: ${eco.pote.length} de ${BOWL_MAX}${eco.pote.length < BOWL_MAX && hasAuto(eco.bau) ? '<br><button class="enc" data-bf="encher">Encher</button>' : ''}</span></div>${bag.length ? `<div class="pote mo">${bag.map(([k, n]) => `<span class="v" title="${NAME[k] || k}">${bvIc(k, 32, ICON[k])}</span><span class="mq">×${n}</span>`).join('')}<span>Com ele (mochila)<br><button class="enc" data-bf="guardar">Mandar guardar</button></span></div>` : ''}`
      : '') +
    (vd && l.length ? `<p class="tot">Hoje às 22h entram ${ljIc('moeda', 22)} ${tot}</p>` : '') +
    (l.length
      ? [...new Set(l.map((i) => i.s))]
          .map(
            (s_) =>
              `<h3>${s_}</h3><div class="g">${l
                .filter((i) => i.s === s_)
                .map(
                  (i) =>
                    `<button class="c" data-k="${i.k}" aria-pressed="${i.k === bvSel}">${bvIc(bvKey(i), 72, i.url)}<span class="t">${i.q}</span><b>${i.n}</b></button>`,
                )
                .join('')}</div>`,
          )
          .join('')
      : `<p class="vazio">${bvAba === 'comida' ? 'Sem comida guardada. Colheitas, peixes, frutas e pratos vêm parar aqui.' : 'Nada aqui.'}</p>`);
  if (keep) box.scrollTop = y;
  bvDet(L);
}
function bvDet(L) {
  const i = (L || bvItens()).find((x) => x.k === bvSel),
    el = document.getElementById('bvDet');
  if (!i) {
    el.innerHTML = '';
    return;
  }
  const vd = i.t === 'venda',
    full = eco.pote.length >= BOWL_MAX,
    max = i.t === 'comida' && !i.v ? Math.min(i.q, Math.max(1, BOWL_MAX - eco.pote.length)) : i.q;
  bvQ = Math.max(1, Math.min(bvQ, i.q));
  const P = {
    comida: ['pote', full ? 'Potinho cheio' : 'Pôr no potinho', full],
    semente: ['planta', st.seed === i.id ? 'Plantando esta' : 'Plantar esta primeiro', st.seed === i.id],
    flor: ['cant', 'Levar ao canteiro'],
    deco: ['mapa', 'Colocar no mapa'],
    colhida: ['mapa', 'Colocar no mapa'],
    shop: ['volta_sh', 'Colocar no mapa'],
  }[i.t];
  const qt =
    (i.v || vd || i.t === 'comida') && i.q > 1
      ? `<div class="q"><button data-q="-1" aria-label="Menos">−</button><span>${bvQ} de ${i.q}</span><button data-q="1" aria-label="Mais">+</button></div>`
      : '';
  el.innerHTML = `${bvIc(bvKey(i), 128, i.url)}<h4>${i.n}</h4><p>${bvMsg || i.d}</p><div class="sp"></div>${qt}<div class="dois">${vd ? `<button class="ok" data-f="volta">Devolver ao baú</button>` : (P ? `<button class="ok" data-f="${P[0]}" ${P[2] ? 'disabled' : ''}>${P[1]}</button>` : '') + (i.v ? `<button class="sec" data-f="vende">Vender ${ljIc('moeda', 20)} ${i.v * bvQ}</button>` : '')}</div>`;
}
document.getElementById('bvX').addEventListener('click', () => (document.getElementById('bauV').hidden = true));
document.getElementById('bauV').addEventListener('click', (e) => {
  if (e.target.id === 'bauV') e.currentTarget.hidden = true;
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.getElementById('bauV').hidden = true;
});
document.getElementById('bvNav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  bvAba = b.dataset.a;
  bvSel = null;
  bvMsg = '';
  renderBau();
  document.getElementById('bvLista').scrollTop = 0;
  b.scrollIntoView({ inline: 'center', block: 'nearest' });
});
document.getElementById('bvLista').addEventListener('click', (e) => {
  const f = e.target.closest('[data-bf]');
  if (f) {
    if (f.dataset.bf === 'guardar') {
      document.getElementById('bauV').hidden = true;
      return sheetDo('guardar');
    }
    sheetDo('encher');
    renderBau(true);
    return;
  }
  const b = e.target.closest('[data-k]');
  if (!b) return;
  bvSel = b.dataset.k;
  bvQ = 1;
  bvMsg = '';
  document.querySelectorAll('#bvLista .c').forEach((c) => c.setAttribute('aria-pressed', c.dataset.k === bvSel));
  bvDet();
});
document.getElementById('bvDet').addEventListener('click', (e) => {
  const L = bvItens(),
    i = L.find((x) => x.k === bvSel);
  if (!i) return;
  const qb = e.target.closest('[data-q]');
  if (qb) {
    bvQ = Math.max(1, Math.min(i.q, bvQ + +qb.dataset.q));
    bvMsg = '';
    bvDet(L);
    return;
  }
  const fb = e.target.closest('[data-f]');
  if (!fb || fb.disabled) return;
  const f = fb.dataset.f,
    n = Math.min(bvQ, i.q),
    k = i.id || i.k;
  if (f === 'pote') {
    let m = 0;
    while (m < n && eco.bau[k] > 0 && eco.pote.length < BOWL_MAX) {
      eco.bau[k]--;
      eco.pote.push(k);
      m++;
    }
    if (!eco.bau[k]) delete eco.bau[k];
    bvMsg = m ? `${m} no potinho.` : 'Potinho cheio.';
  } else if (f === 'planta') {
    sheetDo('usar', k);
    bvMsg = 'Ele planta esta primeiro.';
  } else if (f === 'cant') {
    document.getElementById('bauV').hidden = true;
    return openCant();
  } else if (f === 'mapa') {
    document.getElementById('bauV').hidden = true;
    return startPlace(k);
  } else if (f === 'volta_sh') {
    delete eco.guard[k];
    applyShop();
    if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
    ecoInfo();
    save();
    document.getElementById('bauV').hidden = true;
    const o = objs.find((o) => o.shop === k);
    if (o) {
      st.free = true;
      cam.x = o.x + o.w / 2;
      cam.y = o.base - 20;
    }
    return toast(SHOP.find((i) => i.k === k).name + ' voltou ao último lugar. Para mudar, use o Decorar.');
  } else if (f === 'vende' && i.t === 'shop') {
    eco.envio['sh_' + k] = 1;
    coinPop(fb, i.v);
    bvMsg = 'Separado para vender às 22h. Dá para desistir na aba À venda.';
  } else if (f === 'vende') {
    const src = LIT[k] ? eco.stock : eco.bau;
    if (!(src[k] > 0)) return;
    const m = Math.min(n, src[k]);
    if (!LIT[k] && DISH[k]) return;
    src[k] -= m;
    if (!src[k]) delete src[k];
    eco.envio[k] = (eco.envio[k] | 0) + m;
    coinPop(fb, sellP(k) * m);
    bvMsg = `Separado para vender às 22h. Dá para desistir na aba À venda.`;
  } else if (f === 'volta' && k.startsWith('sh_')) {
    delete eco.envio[k];
    bvMsg = 'Voltou para o baú.';
  } else if (f === 'volta') {
    const m = Math.min(n, eco.envio[k] | 0);
    eco.envio[k] -= m;
    if (!eco.envio[k]) delete eco.envio[k];
    if (LIT[k]) eco.stock[k] = (eco.stock[k] | 0) + m;
    else eco.bau[k] = (eco.bau[k] || 0) + m;
    bvMsg = 'Voltou para o baú.';
  }
  ecoInfo();
  save();
  const keepMsg = bvMsg;
  bvQ = 1;
  renderBau(true);
  if (!bvItens().some((x) => x.k === bvSel)) bvMsg = '';
  else {
    bvMsg = keepMsg;
    bvDet();
    bvMsg = '';
  }
});
