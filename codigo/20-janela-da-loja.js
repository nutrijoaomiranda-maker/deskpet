// ===== LOJINHA EM ABAS (23/12, aprovada por ela). Organização = organizacao.json do protótipo (/mnt/project-files/lojinha). Regras/preços/travas/obras = as do jogo.
// Comprar passa pelo mesmo tratador do Baú/Lojinha antiga (sheetDo), então nada de regra foi duplicado.
const LJ_ORG = {
    lettuce: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 8 h.'],
    carrot: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 12 h.'],
    beet: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 12 h.'],
    potato: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 12 h.'],
    strawberry: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 12 h.'],
    tomato: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 1 dia.'],
    corn: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 1 dia.'],
    pumpkin: ['sementes', 'Horta', 'Saquinho com 5 sementes. Cada uma colhe em 1 dia.'],
    s_tulipa: ['sementes', 'Flores', 'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.'],
    s_margarida: [
      'sementes',
      'Flores',
      'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.',
    ],
    s_lavanda: ['sementes', 'Flores', 'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.'],
    s_rosa: ['sementes', 'Flores', 'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.'],
    s_hortensia: [
      'sementes',
      'Flores',
      'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.',
    ],
    s_girassol: [
      'sementes',
      'Flores',
      'Uma semente para o canteiro de flores. Abre em 24 h e depois pode ser colhida.',
    ],
    plot: [
      'sementes',
      'Canteiros',
      'Mais um lugar para plantar legumes. Você tem 4, e cada novo custa 10 a mais. Obra de 10 min.',
    ],
    c_terra: ['caminhos', 'Por trecho', 'Vendido por trecho. Você desenha o caminho no mapa.'],
    c_cascalho: ['caminhos', 'Por trecho', 'Vendido por trecho. Você desenha o caminho no mapa.'],
    c_pedras: ['caminhos', 'Por trecho', 'Vendido por trecho. Você desenha o caminho no mapa.'],
    c_tabuas: ['caminhos', 'Por trecho', 'Vendido por trecho. Você desenha o caminho no mapa.'],
    c_lajotas: ['caminhos', 'Por trecho', 'Vendido por trecho. Você desenha o caminho no mapa.'],
    steps: ['caminhos', 'Conjunto pronto', 'Degraus espalhados pelo gramado. Obra de 10 min.'],
    fb_red: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    fb_yel: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    fb_purp: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    fb_white: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    fb_pink: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    vaso: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    girassol: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    roseira: ['jardim', 'Flores prontas', 'Coloque onde quiser no mapa.'],
    flores: ['jardim', 'Flores prontas', 'Florzinhas espalhadas pelo mapa. Obra de 10 min.'],
    pot_cactus: ['jardim', 'Plantas e árvores', 'Coloque onde quiser no mapa.'],
    topiaria: ['jardim', 'Plantas e árvores', 'Coloque onde quiser no mapa.'],
    hedge: ['jardim', 'Plantas e árvores', 'Coloque onde quiser no mapa.'],
    berry: ['jardim', 'Plantas e árvores', 'Dois arbustos que dão fruta. Obra de 10 min.'],
    cerejeira: ['jardim', 'Plantas e árvores', 'Coloque onde quiser no mapa.'],
    ipe: ['jardim', 'Plantas e árvores', 'Coloque onde quiser no mapa.'],
    birdbath: ['jardim', 'Passarinhos', 'Coloque onde quiser no mapa.'],
    passarinho: ['jardim', 'Passarinhos', 'Coloque onde quiser no mapa.'],
    stumps: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    toalha: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    bench: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    guarda_sol: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    mesa: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    cadeira: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    balanco: ['curtir', 'Para sentar', 'Coloque onde quiser no mapa.'],
    lanterna: ['curtir', 'Luzes', 'Coloque onde quiser no mapa.'],
    lamp: ['curtir', 'Luzes', 'Acende sozinho quando escurece.'],
    luzes: ['curtir', 'Luzes', 'Coloque onde quiser no mapa.'],
    bola2: ['curtir', 'Brincar e relaxar', 'Bola listrada no lugar da velha.'],
    vermelha: ['curtir', 'Brincar e relaxar', 'Ele solta quando você pedir, no botão Mais.'],
    azul: ['curtir', 'Brincar e relaxar', 'Ele solta quando você pedir, no botão Mais.'],
    verde: ['curtir', 'Brincar e relaxar', 'Ele solta quando você pedir, no botão Mais.'],
    roxa: ['curtir', 'Brincar e relaxar', 'Ele solta quando você pedir, no botão Mais.'],
    flags: ['curtir', 'Brincar e relaxar', 'Marcam a pista. Obra de 10 min.'],
    jd_tina: ['curtir', 'Brincar e relaxar', 'Para ele tomar banho de espuma.'],
    fz_galinheiro: ['fazenda', 'Animais', 'Vem com 1 galinha, que bota 1 ovo por dia. Obra de 1 h.'],
    an_g: ['fazenda', 'Animais', 'Mais 1 ovo por dia. Cabem até 4.'],
    fz_estabulo: ['fazenda', 'Animais', 'Vem com 1 vaca, que dá 1 leite por dia. Obra de 2 h.'],
    an_v: ['fazenda', 'Animais', 'Mais 1 leite por dia. Cabem até 2.'],
    fz_ninho_ovo: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    fz_fardo: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    fz_comedouro: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    fz_bebedouro: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    trough: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    fz_latao: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    hay: ['fazenda', 'Para os animais', 'Coloque onde quiser no mapa.'],
    fence: ['fazenda', 'Sítio', 'Vendida por trecho.'],
    sack: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    barrel: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    carrinho: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    colmeia: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    poco: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    moinho: ['fazenda', 'Sítio', 'Coloque onde quiser no mapa.'],
    casa2: ['casa', 'Casa', 'O próximo nível da sua casa (2 de 8). Usa também 1 barra de cobre. Obra de 1 h.'],
    fund: ['casa', 'Casa', 'Transforma 2 minérios em 1 barra. Precisa dela para aumentar a casa. Obra de 1 h.'],
    pelucia: ['casa', 'Do bichinho', 'Fica do lado do ninho.'],
    cama: ['casa', 'Do bichinho', 'Troca o ninho por uma caminha.'],
    casinha_pet: ['casa', 'Do bichinho', 'Coloque onde quiser no mapa.'],
    sign: ['casa', 'Entrada', 'Coloque onde quiser no mapa.'],
    mailbox: ['casa', 'Entrada', 'Coloque onde quiser no mapa.'],
    placa: ['casa', 'Entrada', 'Coloque onde quiser no mapa.'],
    pomar: ['casa', 'Terrenos novos', '9 macieiras, com maçã a cada 3 dias.'],
    leste: ['casa', 'Terrenos novos', 'Mata com arbustos de frutinha, a cada 2 dias.'],
    n_laco: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_cerca: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_presentes: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_guirlanda: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_treno: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_boneco: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_poste: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    n_arvore: ['festas', 'Natal, só em dezembro', 'Coloque onde quiser no mapa.'],
    rv_confete: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_baloes: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_fogos: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_flores: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_estrelas: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_luzes: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_barco: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
    rv_mesa: ['festas', 'Réveillon, em dezembro e janeiro', 'Coloque onde quiser no mapa.'],
  },
  LJ_IMG = {
    carrot: 0,
    beet: 1,
    potato: 2,
    lettuce: 3,
    tomato: 4,
    corn: 5,
    pumpkin: 6,
    strawberry: 7,
    plot: 8,
    fund: 9,
    bench: 10,
    sign: 11,
    barrel: 12,
    sack: 13,
    hay: 14,
    flags: 15,
    stumps: 16,
    flores: 17,
    berry: 18,
    steps: 19,
    bola2: 20,
    pelucia: 21,
    cama: 22,
    lamp: 23,
    n_arvore: 24,
    n_boneco: 25,
    n_presentes: 26,
    n_guirlanda: 27,
    n_poste: 28,
    n_treno: 29,
    n_cerca: 30,
    n_laco: 31,
    rv_mesa: 32,
    rv_estrelas: 33,
    rv_flores: 34,
    rv_fogos: 35,
    rv_baloes: 36,
    rv_luzes: 37,
    rv_barco: 38,
    rv_confete: 39,
    c_terra: 40,
    c_cascalho: 41,
    c_pedras: 42,
    c_tabuas: 43,
    c_lajotas: 44,
    fb_red: 45,
    fb_yel: 46,
    fb_purp: 47,
    fb_white: 48,
    fb_pink: 49,
    girassol: 50,
    roseira: 51,
    topiaria: 52,
    vaso: 53,
    pot_cactus: 54,
    hedge: 55,
    birdbath: 56,
    cerejeira: 57,
    ipe: 58,
    vermelha: 59,
    azul: 60,
    verde: 61,
    roxa: 62,
    mesa: 63,
    balanco: 64,
    guarda_sol: 65,
    cadeira: 66,
    toalha: 67,
    luzes: 68,
    lanterna: 69,
    jd_tina: 70,
    fence: 71,
    mailbox: 72,
    placa: 73,
    passarinho: 74,
    carrinho: 75,
    trough: 76,
    colmeia: 77,
    casinha_pet: 78,
    poco: 79,
    moinho: 80,
    fz_galinheiro: 81,
    fz_estabulo: 82,
    fz_comedouro: 83,
    fz_bebedouro: 84,
    fz_ninho_ovo: 85,
    fz_fardo: 86,
    fz_latao: 87,
    pomar: 88,
    leste: 89,
    an_g: 90,
    an_v: 91,
    s_tulipa: 92,
    s_margarida: 93,
    s_lavanda: 94,
    s_rosa: 95,
    s_hortensia: 96,
    s_girassol: 97,
    casa2: 98,
    moeda: 99,
  };
const LJ_ABAS = [
  ['sementes', 'Sementes', 'carrot'],
  ['caminhos', 'Caminhos', 'c_lajotas'],
  ['jardim', 'Jardim', 'roseira'],
  ['curtir', 'Curtir', 'balanco'],
  ['fazenda', 'Fazenda', 'an_g'],
  ['casa', 'Casa', 'casa2'],
  ['festas', 'Festas', 'n_presentes'],
];
const LJ_CATABA = { caminho: 'caminhos', jardim: 'jardim', lazer: 'curtir', fazenda: 'fazenda', fazendinha: 'fazenda' };
let ljAba = 'sementes',
  ljSel = null,
  ljQ = 1,
  ljMsg = '';
const ljIc = (k, sz, url) => {
  const n = LJ_IMG[k];
  if (n != null) return `<i class="li" style="--s:${sz}px;--c:${n % 12};--l:${Math.floor(n / 12)}"></i>`;
  return url
    ? `<img class="li" src="${url}" alt="" style="--s:${sz}px">`
    : `<i class="li" style="--s:${sz}px;background:none"></i>`;
};
function sheetDo(s_, k, n) {
  const b = document.createElement('button');
  b.dataset.s = s_;
  if (k != null) b.dataset.k = k;
  if (n) b.dataset.n = n;
  b.style.display = 'none';
  document.getElementById('sheetBody').appendChild(b);
  b.click();
  b.remove();
}
function ljItens() {
  const L = [],
    org = (k) => LJ_ORG[k] || null,
    add = (e) => {
      const o = org(e.k);
      if (o) {
        e.a = e.a || o[0];
        e.s = e.s || o[1];
        e.d = e.d || o[2];
      }
      if (e.a) L.push(e);
    };
  for (const k of Object.keys(SEEDS))
    add({
      k,
      n: SEEDS[k],
      p: SEEDP(k),
      tem: eco.seeds[k] | 0,
      un: 'saquinho',
      q: 1,
      d: `Saquinho com ${PACK_N} sementes. Cada uma colhe em ${growTxt(k)}.`,
      buy: () => sheetDo('semente', k),
      url: ICON['pack_' + k],
    });
  for (const fk of Object.keys(FL_NOMES)) {
    const k = 's_' + fk.slice(3);
    add({
      k,
      n: FL_NOMES[fk],
      p: SEM_P,
      tem: (eco.semFl || {})[fk] | 0,
      un: 'semente',
      q: 1,
      d: 'Uma semente para o canteiro de flores. Toque numa vaga do canteiro para plantar. Abre em cerca de 1 dia e depois pode ser colhida.',
      buy: (n) => {
        eco.coins -= SEM_P * n;
        eco.semFl = eco.semFl || {};
        eco.semFl[fk] = (eco.semFl[fk] | 0) + n;
        ecoInfo();
        save();
      },
      url: semIcon(fk),
    });
  }
  {
    const pp = obraPend('plot');
    if (eco.plotsN + pp < PLOTS_ALL.length)
      add({
        k: 'plot',
        n: `Canteiro da horta nº ${eco.plotsN + pp + 1}`,
        p: plotPrice(),
        d: `Mais um lugar para plantar legumes. Você tem ${eco.plotsN}${pp ? ` (+${pp} em obra)` : ''}, e cada novo custa 10 a mais. Obra: ${OBRA_MIN.plot} min.`,
        buy: () => sheetDo('loja', 'plot'),
        url: thumbOf('plot'),
      });
  }
  for (const it of SHOP)
    if (!eco.built[it.k] && !obraPend('shop', it.k))
      add({
        k: it.k,
        n: it.name,
        p: it.price,
        d: it.desc + ` Obra: ${fmtMs(obraMs('shop', it.k))}.`,
        buy: () => sheetDo('loja', it.k),
        url: thumbOf(it.k),
        a: org(it.k) ? null : 'casa',
        s: org(it.k) ? null : 'Outros',
      });
  if ((eco.built.lamp | 0) + obraPend('lamp') < lampsExtra.length)
    add({
      k: 'lamp',
      n: 'Poste de luz',
      p: LAMP_PRICE,
      d: `Mais um poste aceso (${lampsExtra.length - (eco.built.lamp | 0)} disponíveis).`,
      buy: () => sheetDo('loja', 'lamp'),
      url: thumbOf('lamp'),
    });
  const mes = new Date().getMonth();
  for (const it of LOJA_IT) {
    if (it.hide || (it.flor && !FLOR_SOLTA)) continue;
    const sea = SEASON_CAT[it.cat];
    if (sea && !st.allSeasons && !sea.includes(mes)) continue;
    const lk = itemLock(it);
    if (it.uniq && lk === 'Você já tem.') continue;
    const cam = it.cat === 'caminho',
      o = org(it.k),
      tt = (LOJA_CATS.find((c) => c[0] === it.cat) || [, ''])[1].replace(/^\W+\s*/, '');
    add({
      k: it.k,
      n: it.name,
      p: it.price,
      tem: eco.stock[it.k] | 0,
      lock: lk,
      casa: it.casa,
      un: cam ? 'trecho' : '',
      q: cam ? 10 : 0,
      d:
        (o && o[2] && !it.uniq ? o[2] : it.desc ? it.desc + '. ' : '') +
        (it.uniq ? ` Obra: ${fmtMs(obraMs('item', it.k))}.` : ''),
      buy: (n) => sheetDo('item', it.k, n || 1),
      place: 1,
      url: itemThumb(it.k),
      a: o ? null : sea ? 'festas' : LJ_CATABA[it.cat] || 'jardim',
      s: o ? null : sea ? tt : 'Mais',
    });
  }
  for (const t of ['g', 'v']) {
    const D = FARM_DEF[t],
      F = farmState(t);
    if (!farmHas(t) || F.n >= D.max) continue;
    add({
      k: 'an_' + t,
      n: `Mais uma ${D.nome.toLowerCase()} (${F.n} de ${D.max})`,
      p: D.extra,
      d: `+1 ${D.prod === 'egg' ? 'ovo' : 'leite'} por dia. Sem fome, sem doença: é só recolher.`,
      buy: () => sheetDo('bicho', t),
      url: farmThumb(t),
    });
  }
  if (eco.pipas || true)
    for (const [c, nm] of PIPAS) {
      if (eco.pipas && eco.pipas[c]) continue;
      add({
        k: c,
        n: nm,
        p: PIPA_P,
        d: 'Para soltar no gramado aberto, de dia e sem chuva. Soltar pipa fica no Mais.',
        buy: () => sheetDo('pipa', c),
        url: jdThumb('pipa_' + c),
      });
    }
  {
    const next = casaL < 8 ? casaL + 1 : 0;
    if (next) {
      const pend = obraPend('casa'),
        bar = barsTxt(next);
      add({
        k: 'casa2',
        n: `Casa: ${CASA_NOME[casaL]}`,
        p: CASA_PRECO[casaL],
        d: `Nível ${casaL} de 8. Próximo: ${CASA_NOME[casaL]}${bar ? ', com ' + bar : ''}. Obra: ${fmtMs(obraMs('casa', next))}.`,
        lock: pend ? 'Em obra' : !barsOk(next) ? 'Faltam barras: ' + bar : '',
        buy: () => sheetDo('construir'),
      });
    }
  }
  for (const [k, a] of Object.entries(AREA_INFO))
    if (!eco.areas[k])
      add({
        k,
        n: a.name,
        p: a.price,
        d: a.desc,
        lock: casaL < a.casa ? `Precisa da casa nível ${a.casa}` : '',
        casa: a.casa,
        buy: () => sheetDo('area', k),
        url: ICON[a.icon],
      });
  const ord = Object.keys(LJ_ORG);
  L.sort((x, y) => {
    const i = ord.indexOf(x.k),
      j = ord.indexOf(y.k);
    return (i < 0 ? 999 : i) - (j < 0 ? 999 : j);
  });
  return L;
}
function ljAbas(L) {
  return LJ_ABAS.filter(([k]) => k !== 'festas' || L.some((i) => i.a === 'festas'));
}
function openLoja() {
  document.getElementById('sheet').hidden = true;
  ljMsg = '';
  ljQ = 1;
  ljSel = null;
  renderLoja();
  document.getElementById('lojaV').hidden = false;
}
function renderLoja(keep) {
  const L = ljItens(),
    abas = ljAbas(L);
  if (!abas.some((a) => a[0] === ljAba)) ljAba = 'sementes';
  document.getElementById('ljDin').innerHTML = ljIc('moeda', 24) + eco.coins.toLocaleString('pt-BR');
  document.getElementById('ljNav').innerHTML = abas
    .map(([k, n, i]) => `<button role="tab" data-a="${k}" aria-selected="${k === ljAba}">${n}</button>`)
    .join('');
  const l = L.filter((i) => i.a === ljAba);
  if (!l.some((i) => i.k === ljSel)) {
    ljSel = l[0] ? l[0].k : null;
    ljQ = l[0] && l[0].q > 1 ? l[0].q : 1;
  }
  const box = document.getElementById('ljLista'),
    y = box.scrollTop;
  box.innerHTML = l.length
    ? [...new Set(l.map((i) => i.s))]
        .map(
          (s_) =>
            `<h3>${s_}</h3><div class="g">${l
              .filter((i) => i.s === s_)
              .map(
                (i) =>
                  `<button class="c ${i.lock ? 'trv' : ''}" data-k="${i.k}" aria-pressed="${i.k === ljSel}">${ljIc(i.k, 72, i.url)}${i.tem ? `<span class="t">tem ${i.tem}</span>` : ''}<b>${i.n}</b><span class="p">${i.lock ? (i.casa && casaL < i.casa ? `Casa nível ${i.casa}` : i.lock === 'Em obra' ? 'Em obra' : 'Bloqueado') : ljIc('moeda', 18) + i.p}</span></button>`,
              )
              .join('')}</div>`,
        )
        .join('')
    : '<p class="vazio">Você já comprou tudo daqui!</p>';
  if (keep) box.scrollTop = y;
  ljDet(L);
}
function ljDet(L) {
  const i = (L || ljItens()).find((x) => x.k === ljSel),
    el = document.getElementById('ljDet');
  if (!i) {
    el.innerHTML = '';
    return;
  }
  const n = i.q ? ljQ : 1,
    tot = i.p * n,
    falta = tot - eco.coins;
  el.innerHTML = `${ljIc(i.k, 128, i.url)}<h4>${i.n}</h4><p>${ljMsg || i.d || ''}</p>${i.lock ? `<span class="p">${ljIc('moeda', 20)}${i.p}</span>` : ''}<div class="sp"></div>${i.q && !i.lock ? `<div class="q"><button data-q="-1" aria-label="Menos">−</button><span>${n} ${i.un}${n > 1 ? 's' : ''}</span><button data-q="1" aria-label="Mais">+</button></div>` : ''}<button class="ok" id="ljOk" ${i.lock || falta > 0 ? 'disabled' : ''}>${i.lock || (falta > 0 ? `Faltam ${falta} moedas` : `Comprar ${ljIc('moeda', 22)} ${tot}`)}</button>`;
}
document.getElementById('ljX').addEventListener('click', () => (document.getElementById('lojaV').hidden = true));
document.getElementById('lojaV').addEventListener('click', (e) => {
  if (e.target.id === 'lojaV') e.currentTarget.hidden = true;
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.getElementById('lojaV').hidden = true;
});
document.getElementById('ljNav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  ljAba = b.dataset.a;
  ljSel = null;
  ljMsg = '';
  renderLoja();
  document.getElementById('ljLista').scrollTop = 0;
  b.scrollIntoView({ inline: 'center', block: 'nearest' });
});
document.getElementById('ljLista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  ljSel = b.dataset.k;
  ljMsg = '';
  const i = ljItens().find((x) => x.k === ljSel);
  ljQ = i && i.q > 1 ? i.q : 1;
  document.querySelectorAll('#ljLista .c').forEach((c) => c.setAttribute('aria-pressed', c.dataset.k === ljSel));
  ljDet();
});
document.getElementById('ljDet').addEventListener('click', (e) => {
  const L = ljItens(),
    i = L.find((x) => x.k === ljSel);
  if (!i) return;
  const qb = e.target.closest('[data-q]');
  if (qb) {
    const st_ = i.q > 1 ? i.q : 1;
    ljQ = Math.min(99, Math.max(1, ljQ === 1 && st_ > 1 && qb.dataset.q > 0 ? st_ : ljQ + st_ * qb.dataset.q));
    ljMsg = '';
    ljDet(L);
    return;
  }
  if (!e.target.closest('#ljOk')) return;
  const n = i.q ? ljQ : 1;
  if (i.lock || eco.coins < i.p * n) return;
  const c0 = eco.coins;
  i.buy(n);
  if (st.place || document.getElementById('lojaV').hidden || i.k === 'casa2' || (AREA_INFO[i.k] && eco.areas[i.k])) {
    document.getElementById('lojaV').hidden = true;
    return;
  }
  if (eco.coins === c0 && !obraPend('casa')) {
    renderLoja(true);
    return;
  }
  sfx('coin');
  ljMsg =
    i.a === 'sementes' && i.un
      ? 'Comprado! As sementes foram para o baú.'
      : i.k === 'casa2'
        ? 'Obra da casa começou!'
        : 'Comprado!';
  if (document.getElementById('sheet').hidden === false) document.getElementById('sheet').hidden = true;
  ljQ = i.q > 1 ? i.q : 1;
  renderLoja(true);
  ljMsg = '';
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lt]');
  if (!b) return;
  const a = b.dataset.lt;
  sheetDo(a);
  if (a === 'seasons')
    b.textContent = st.allSeasons ? 'Lojinha: só a data de hoje' : 'Lojinha: ver todas as datas (teste)';
  ecoInfo();
});
