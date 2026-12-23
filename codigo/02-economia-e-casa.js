// ---- economia: o que ele colhe, pesca e minera vai pra mochila -> 'Guardar no baú' -> o baú vende às 22h (hora real) -> moedinhas compram sementes
// ---- fundição (cantinho ao lado da mina): 2 minérios viram 1 barra; barras valem mais e são material de construção (casa nível 4+). O bode funde na metade do tempo e às vezes sai 1 barra a mais.
const FUND = {
  furnace: { hx: 0, hy: 0, hw: 180, hh: 234, w: 30, h: 39.0 },
  anvil: { hx: 180, hy: 0, hw: 96, hh: 82, w: 16, h: 13.7 },
  crucible: { hx: 276, hy: 0, hw: 60, hh: 71, w: 10, h: 11.8 },
  rack: { hx: 336, hy: 0, hw: 132, hh: 113, w: 22, h: 18.8 },
  bucket: { hx: 468, hy: 0, hw: 60, hh: 68, w: 10, h: 11.3 },
  bar_cu: { hx: 528, hy: 0, hw: 48, hh: 37, w: 8, h: 6.2 },
  bar_fe: { hx: 576, hy: 0, hw: 48, hh: 34, w: 8, h: 5.7 },
  bar_au: { hx: 624, hy: 0, hw: 48, hh: 37, w: 8, h: 6.2 },
  fire: { hx: 0, hy: 234, hw: 144, hh: 173, n: 6 },
};
const FUND_POS = [
  ['rack', 364, 108],
  ['furnace', 390, 114],
  ['bucket', 427, 110],
  ['crucible', 377, 125],
  ['anvil', 423, 124],
];
const BAR = {
  bar_au: { ore: 'ore_au', name: 'Barra de ouro', price: 28 },
  bar_fe: { ore: 'ore_fe', name: 'Barra de ferro', price: 14 },
  bar_cu: { ore: 'ore_cu', name: 'Barra de cobre', price: 9 },
};
const CASA_BARS = [
  null,
  { bar_cu: 1 },
  { bar_cu: 2 },
  { bar_cu: 2, bar_fe: 1 },
  { bar_cu: 3, bar_fe: 2 },
  { bar_fe: 3 },
  { bar_fe: 3, bar_au: 1 },
  { bar_au: 3 },
];
// fome que cada prato recupera (22/12 17:36, aprovado): mais difícil de fazer = enche mais; prato sempre enche mais que os crus somados
const DISH = {
  ensopado: { name: 'Ensopado de peixe', price: 70, fome: 50 },
  sopa: { name: 'Sopa de legumes', price: 65, fome: 40 },
  sopacog: { name: 'Sopa de cogumelo', price: 60, fome: 40 },
  agridoce: { name: 'Cogumelo agridoce', price: 40, fome: 25 },
  doce: { name: 'Doce de maçã', price: 35, fome: 20 },
  assado: { name: 'Peixe assado', price: 35, old: true, fome: 30 },
  // 23/12 receitas com ovo e leite (aprovadas por ela)
  omelete: { name: 'Omelete', price: 30, fome: 30 },
  empanado: { name: 'Peixe empanado', price: 40, fome: 40 },
  vitamina: { name: 'Vitamina de frutas', price: 40, fome: 40 },
  torta: { name: 'Torta de legumes', price: 45, fome: 45 },
  pudim: { name: 'Pudim', price: 45, fome: 45 },
  cremosa: { name: 'Sopa cremosa', price: 50, fome: 50 },
};
const isVeg = (k) => k in SEEDS;
function recipeOf(a, b) {
  if (!a || !b) return null;
  const has = (x, y) => (a === x && b === y) || (a === y && b === x),
    one = (x, f) => (a === x && f(b)) || (b === x && f(a));
  // ovo e leite primeiro: leite + morango é vitamina (morango conta como legume); ovo + ovo é a única receita com 2 iguais
  if (one('milk', (k) => ['berry', 'apple', 'strawberry'].includes(k))) return 'vitamina';
  if (has('milk', 'egg')) return 'pudim';
  if (one('milk', isVeg)) return 'cremosa';
  if (has('egg', 'egg') || has('egg', 'mushroom')) return 'omelete';
  if (has('egg', 'fish')) return 'empanado';
  if (one('egg', isVeg)) return 'torta';
  if (isVeg(a) && isVeg(b)) return a !== b ? 'sopa' : 'igual';
  if (has('apple', 'berry')) return 'doce';
  if (has('mushroom', 'berry')) return 'agridoce';
  if ((a === 'mushroom' && isVeg(b)) || (b === 'mushroom' && isVeg(a))) return 'sopacog';
  if ((a === 'fish' && isVeg(b)) || (b === 'fish' && isVeg(a))) return 'ensopado';
  return 'nao';
}
function smeltOf(a, b) {
  if (!a || !b) return null;
  return a === b && BAR['bar_' + a.slice(4)] ? 'bar_' + a.slice(4) : 'nao';
}
// economia v2 (22/12, aprovada): lucro baixo para durar ~1 ano; prato NÃO se vende
// 23/12 preços mais baixos junto com a horta mais rápida (peixe e minério iguais)
const PRICE = {
  egg: 3,
  milk: 8,
  lettuce: 1,
  carrot: 2,
  beet: 2,
  potato: 2,
  strawberry: 3,
  tomato: 4,
  corn: 4,
  pumpkin: 5,
  fish: 4,
  apple: 2,
  berry: 1,
  mushroom: 2,
  ore_cu: 3,
  ore_fe: 5,
  ore_au: 10,
};
const PACK = { lettuce: 2, carrot: 4, beet: 4, potato: 3, strawberry: 8, tomato: 6, corn: 6, pumpkin: 8 },
  PACK_N = 5;
for (const k in DISH) PRICE[k] = DISH[k].price;
for (const k in BAR) PRICE[k] = BAR[k].price;
const NAME = {
  egg: 'Ovo',
  milk: 'Leite',
  ...Object.fromEntries([...Object.entries(DISH), ...Object.entries(BAR)].map(([k, d]) => [k, d.name])),
  ...{
    carrot: 'Cenoura',
    beet: 'Beterraba',
    potato: 'Batata',
    lettuce: 'Alface',
    tomato: 'Tomate',
    corn: 'Milho',
    pumpkin: 'Abóbora',
    strawberry: 'Morango',
  },
  fish: 'Peixe',
  apple: 'Maçã',
  berry: 'Frutinha',
  mushroom: 'Cogumelo',
  ore_cu: 'Minério de cobre',
  ore_fe: 'Minério de ferro',
  ore_au: 'Minério de ouro',
};
// ---- cozinha: o caldeirão transforma ingredientes em pratos (valem mais e enchem 2 porções do potinho); o bode (fogo) cozinha mais rápido e às vezes capricha
const FOOD = (k) =>
    k in SEEDS ||
    k === 'fish' ||
    k === 'egg' ||
    k === 'milk' ||
    k === 'apple' ||
    k === 'berry' ||
    k === 'mushroom' ||
    k in DISH,
  BOWL_MAX = 5;
// fome que cada item cru recupera (barra vai de 100 a 0 em 16 h desde 23/12): mais fácil de pegar = enche menos
const RAW_FOME = {
  egg: 10,
  milk: 15,
  berry: 5,
  apple: 8,
  mushroom: 10,
  lettuce: 10,
  carrot: 15,
  beet: 15,
  fish: 15,
  strawberry: 20,
  potato: 20,
  tomato: 25,
  corn: 25,
  pumpkin: 30,
};
const FOODVAL = (k) => (k in DISH ? DISH[k].fome : RAW_FOME[k] || 10);
const SEEDP = (k) => PACK[k];
let eco = {
  deco: {},
  removed: {},
  plotsN: 4,
  built: {},
  fishDay: { d: '', n: 0 },
  coins: 30,
  bag: {},
  bau: {},
  envio: {},
  pote: ['carrot', 'lettuce', 'carrot'],
  seeds: { carrot: 5, lettuce: 5 },
  lastCheck: Date.now(),
};
const SAVE_KEY = 'bichinho_save_v1';
// no link público a pessoa joga de verdade: sem botões de teste e sempre em tempo real. Para testar: ?teste=1 no fim do endereço
const JOGADOR = /\.github\.io$/.test(location.hostname) && !/[?&]teste=1/.test(location.search);
if (JOGADOR) {
  document.body.classList.add('jogador');
  document.getElementById('gear').textContent = 'Ajustes';
  for (const id of ['formas', 'horas', 'acts']) document.getElementById(id).parentElement.classList.add('soTeste');
  for (const id of ['estSel', 'climaSel', 'speed'])
    document.getElementById(id).closest('label').classList.add('soTeste');
}
// ---- necessidades leves (0-100). Caem devagar em tempo real (fome 16 h, energia 16 h, carinho 12 h); na demonstração 40x mais rápido. Nunca punem: ele se cuida sozinho.
const needs = { food: 80, energy: 90, love: 70 };
const NEED_INFO = [
  ['food', 'Fome', '#f0a03c', 16], // 23/12 decisão dela: fome dura 16 h (era 8 h)
  ['energy', 'Energia', '#5cb6e8', 16],
  ['love', 'Carinho', '#ec6f95', 12],
];
const decay = (k, h) => (100 / (h * 3600)) * (st.speed === 'demo' ? 40 : 1);
// ---- evolução por DIAS DE USO: um dia conta quando o jogo ficou aberto 10 min e você deu 3 ordens nesse dia. Forma 1 -> 2 com 7 dias, 2 -> 3 com mais 30. Só evolui com o jogo aberto.
const EVO_NEED = { 1: 7, 2: 30 },
  DAY_MIN = 10,
  DAY_ACTS = 3;
// 23/12 SÓ FILHOTES (ela: "vou deixar ele pequenininho mesmo"): chave reversível só na exibição. O save guarda a forma real (formaReal) e os dias de uso continuam contando; nada evolui enquanto SO_FILHOTE=true.
const SO_FILHOTE = true;
let formaReal = null;
const today = () => {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};
let evo = { days: 0, day: today(), sec: 0, acts: 0, counted: false };
const formN = () => +st.forma.slice(-1),
  species = () => st.forma.slice(0, -1);
function evoInfo() {
  const n = formN(),
    need = EVO_NEED[n];
  document.getElementById('evoInfo').textContent = need
    ? `Forma ${n}: ${evo.days} de ${need} dias de uso para evoluir. Hoje: ${Math.min(DAY_MIN, Math.floor(evo.sec / 60))} de ${DAY_MIN} min aberto e ${Math.min(DAY_ACTS, evo.acts)} de ${DAY_ACTS} ordens${evo.counted ? ' (hoje já contou)' : ''}.`
    : `Forma 3: já está na forma final.`;
  document.getElementById('evoNow').disabled = !need || !FORMAS.includes(species() + (n + 1));
}
function useTick(sec) {
  if (evo.day !== today()) {
    evo.day = today();
    evo.sec = 0;
    evo.acts = 0;
    evo.counted = false;
  }
  if (!document.hidden) evo.sec += sec;
  if (!evo.counted && evo.sec >= DAY_MIN * 60 && evo.acts >= DAY_ACTS) {
    evo.counted = true;
    evo.days++;
    toast(`Mais um dia de uso! ${evo.days} de ${EVO_NEED[formN()] || '-'}.`);
    if (!SO_FILHOTE && EVO_NEED[formN()] && evo.days >= EVO_NEED[formN()]) evolve();
  }
  evoInfo();
}
function evolve() {
  const n = formN(),
    to = species() + (n + 1);
  if (!FORMAS.includes(to) || pet.evo) return;
  pet.path = [];
  pet.after = null;
  pet.sleepOn = null;
  pet.over = null;
  fishing = null;
  pet.evo = { t: 0, from: st.forma, to, D: 4.2 };
  pet.state = 'act';
  setAnim('parado');
  pet.dur = 4.6;
  pet.endAct = null;
  say('evoluindo!');
}
// ---- casa: começa na toca (nível 1) e sobe até o casarão (8) com moedinhas; desenhos do GPT (casa_hd.webp, 6x), no lugar da toca
const CASA = [
  [0, 0, 240, 186, 40, 31],
  [244, 0, 264, 204, 44, 34],
  [512, 0, 336, 312, 56, 52],
  [852, 0, 420, 312, 70, 52],
  [1276, 0, 396, 390, 66, 65],
  [1676, 0, 444, 432, 74, 72],
  [2124, 0, 504, 432, 84, 72],
  [2632, 0, 564, 528, 94, 88],
];
const CASA_NOME = [
  'Toca',
  'Toca com porta',
  'Toca florida',
  'Casa-toca com varanda',
  'Chalé',
  'Sobrado',
  'Casa grande',
  'Casarão',
];
const CASA_PRECO = [0, 180, 550, 1200, 1800, 2600, 3500, 5000];
let casaL = 1,
  CASA_X = 176,
  CASA_BASE = 180;
function applyCasa() {
  const o = O('house1');
  if (!o) return;
  const m = CASA[casaL - 1];
  o.casaL = casaL;
  o.w = m[4];
  o.h = m[5];
  o.x = CASA_X - m[4] / 2;
  o.y = CASA_BASE - m[5];
  o.base = CASA_BASE;
  for (let y = CASA_BASE - Math.max(8, o.h * 0.32); y < CASA_BASE; y += 2)
    for (let x = o.x + 4; x < o.x + o.w - 4; x += 2) {
      const r = Math.floor(y / G.cell),
        c = Math.floor(x / G.cell);
      if (G.walk[r]) G.walk[r][c] = '0';
    }
  for (const l of objs)
    if (
      l.tag === 'lamp' &&
      !l.hidden &&
      cxo(l) > o.x - 2 &&
      cxo(l) < o.x + o.w + 2 &&
      l.base <= CASA_BASE + 1 &&
      l.base > CASA_BASE - o.h * 0.7
    ) {
      l.hidden = true;
      setBlock(l, '1');
    }
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 12);
}
function casaInfo() {
  const n = casaL < 8 ? casaL + 1 : 0;
  document.getElementById('casaInfo').textContent =
    `Nível ${casaL} de 8: ${CASA_NOME[casaL - 1]}.` + (n ? ` Próximo: ${CASA_NOME[n - 1]}.` : ' Casa completa!');
  const b = document.getElementById('build');
  b.textContent = n
    ? `Construir · ${CASA_PRECO[n - 1]} moedinhas` + (barsTxt(n) ? ` + barras: ${barsTxt(n)}` : '')
    : 'Casa completa';
  b.disabled = !n || eco.coins < CASA_PRECO[n - 1] || !barsOk(n);
}
const barsOk = (n) => Object.entries(CASA_BARS[n - 1] || {}).every(([k, q]) => have(k) >= q),
  barsTxt = (n) =>
    Object.entries(CASA_BARS[n - 1] || {})
      .map(([k, q]) => `${q} ${NAME[k].replace('Barra de ', '')}`)
      .join(' + ');
function build() {
  const n = casaL + 1;
  if (n > 8 || eco.coins < CASA_PRECO[n - 1] || !barsOk(n) || pet.evo) return;
  if (obraPend('casa')) {
    toast('A casa já está em obra.');
    return;
  }
  eco.coins -= CASA_PRECO[n - 1];
  for (const [k, q] of Object.entries(CASA_BARS[n - 1] || {})) useUp(k, q);
  ecoInfo();
  casaInfo();
  persoInfo();
  {
    const o = O('house1');
    obraAdd('casa', n);
    st.free = true;
    if (o) {
      cam.x = o.x + o.w / 2;
      cam.y = o.base - 20;
    }
    return;
  }
}
// ---- rotina e personalidade: conta as ordens que você dá; sozinho ele repete mais o que você mais pede, e o mais pedido vira a personalidade
const PERSO = {
  cozinhar: ['Cozinheiro', 'adora mexer no caldeirão'],
  bola: ['Brincalhão', 'adora brincar de bola'],
  treino: ['Atleta', 'gosta de treinar'],
  carinho: ['Carinhoso', 'vive pedindo carinho'],
  horta: ['Hortelão', 'ama mexer na horta'],
  pescar: ['Pescador', 'passa horas no píer'],
  minerar: ['Minerador', 'não larga a mina'],
  comer: ['Comilão', 'sempre de olho na tigela'],
  dormir: ['Dorminhoco', 'tira soneca toda hora'],
};
const ORD_CAT = {
  treinar: 'treino',
  bola: 'bola',
  boneco: 'treino',
  pular: 'treino',
  correr: 'treino',
  carinho: 'carinho',
  horta: 'horta',
  frutas: 'horta',
  arar: 'horta',
  plantar: 'horta',
  regar: 'horta',
  colher: 'horta',
  pescar: 'pescar',
  minerar: 'minerar',
  comer: 'comer',
  dormir: 'dormir',
  cozinhar: 'cozinhar',
  fundir: 'minerar',
};
let habit = { c: {}, last: Date.now() };
function noteOrder(a) {
  const k = ORD_CAT[a];
  if (!k) return;
  habit.c[k] = (habit.c[k] || 0) + 1;
  habit.last = Date.now();
  persoInfo();
}
function persona() {
  const away = (Date.now() - habit.last) / 86400000,
    tot = Object.values(habit.c).reduce((a, b) => a + b, 0);
  if (away > 2) return ['Preguiçoso', 'sentiu sua falta e ficou mais parado'];
  if (tot < 8) return null;
  const [k] = Object.entries(habit.c).sort((a, b) => b[1] - a[1])[0];
  return PERSO[k];
}
function persoInfo() {
  const p = persona();
  document.getElementById('persoInfo').textContent = p
    ? `Personalidade: ${p[0]} (${p[1]}).`
    : 'Personalidade: ainda se conhecendo. Ela nasce do que você mais faz com ele.';
}
// weighted pick for the autonomous routine: base 1 + how often you asked for it
const AUTO = {
  frutas: 'frutas',
  comer: 'comer',
  dormir: 'dormir',
  bola: 'bola',
  horta: 'horta',
  treino: ['boneco', 'pular', 'correr'],
  minerar: 'minerar',
  carinho: 'feliz',
}; // 22/12 20:12: pescar saiu daqui: a pesca é só com a pessoa
// à toa, às vezes ele faz uma pose de home office por 20-60 s (sem botão, sem aviso). Horário pesa: trabalho em dia útil 9-12 e 14-18,
// café perto das 10h e 15h, leitura à noite, espreguiçar logo depois de trabalhar. Ordem, fome e sono interrompem.
const HO_LBL = {
  trabalhando: 'trabalhando no notebook',
  cafe: 'tomando um cafezinho',
  lendo: 'lendo um livrinho',
  pausa: 'espreguiçando',
};
function hoPick() {
  const d = new Date(),
    h = d.getHours() + d.getMinutes() / 60,
    util = d.getDay() > 0 && d.getDay() < 6,
    work = util && ((h >= 9 && h < 12) || (h >= 14 && h < 18));
  const w = {
    trabalhando: work ? 6 : 1,
    cafe: Math.abs(h - 10) < 0.75 || Math.abs(h - 15) < 0.75 ? 5 : 1,
    lendo: h >= 19 || h < 1 ? 5 : 0.6,
    pausa: 0.6,
  };
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'trabalhando';
}
function hoGo(k) {
  if (!HO[st.forma] || !imgs['ho_' + st.forma]) return false;
  k = k || hoPick();
  for (let t = 0; t < 30; t++) {
    const x = pet.x + (Math.random() - 0.5) * 120,
      y = pet.y + (Math.random() - 0.5) * 80;
    if (free(x, y) && free(x + 8, y) && free(x + 14, y) && free(x + 14, y - 3) && free(x - 6, y))
      return (
        goTo(
          x,
          y,
          () => {
            act('ho_' + k, 20 + Math.random() * 40, HO_LBL[k], 1, () => {
              if (k === 'trabalhando' && Math.random() < 0.7) pet.chain = ['hoPausa'];
            });
          },
          'procurando um cantinho',
          true,
        ),
        true
      );
  }
  return false;
}
function routinePick() {
  const ks = Object.keys(AUTO),
    w = ks.map((k) => 1 + (habit.c[k] || 0) * 0.6);
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ks.length; i++) {
    r -= w[i];
    if (r <= 0) {
      const v = AUTO[ks[i]];
      return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
    }
  }
  return 'horta';
}
