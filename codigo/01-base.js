const cv = document.getElementById('cv'),
  stage = document.getElementById('stage');
let ctx = cv.getContext('2d');
const $s = document.getElementById('status'),
  $clock = document.getElementById('clock');
const zoomEl = document.getElementById('zoom'),
  wholeEl = document.getElementById('whole');
// pets: hedgehog (forma1-3), shark (tubarao1-3), goat (bode1-3); only the ones present in data.json show up
const PETS = [
  ['forma', 'Porco-espinho'],
  ['tubarao', 'Tubarão'],
  ['bode', 'Bode'],
];
let FORMAS = ['forma1'];
// while a new species is still missing an animation, use a close one (or a still frame of the side walk)
const FALLBACK = {
  parado: 'andando_lado',
  correndo: 'andando_lado',
  dormindo: 'parado',
  comendo: 'parado',
  carinho: 'feliz',
  feliz: 'parado',
  triste: 'parado',
  surpreso: 'parado',
  bola: 'feliz',
  boneco: 'feliz',
  pulando: 'correndo',
  cavando: 'parado',
  colhendo: 'cavando',
  pesca_lancar: 'pesca_mirar',
  pesca_esperar: 'pesca_mirar',
  pesca_puxar: 'pesca_bote',
  pesca_pegou: 'feliz',
  pesca_mirar: 'parado',
  pesca_bote: 'pulando',
  mina_bater: 'boneco',
  mina_pegou: 'feliz',
  mina_pausa: 'parado',
};
const HORAS = [
  ['agora', 'Agora'],
  ['dia', 'Dia'],
  ['tarde', 'Entardecer'],
  ['noite', 'Noite'],
];
const SPEED = { forma1: 20, forma2: 26, forma3: 24 };
const WALK_K = 2.3,
  WALK_ANIM = WALK_K / 1.75; // 23/12 andar 30% mais rápido (era 1.75); a animação de andar acelera junto para o pé não escorregar
const CROPS = ['carrot4', 'beet4', 'lettuce2', 'tomato4', 'potato2', 'corn4', 'pumpkin4', 'strawberry4'];

const SEEDS = {
  carrot: 'Cenoura',
  beet: 'Beterraba',
  potato: 'Batata',
  lettuce: 'Alface',
  tomato: 'Tomate',
  corn: 'Milho',
  pumpkin: 'Abóbora',
  strawberry: 'Morango',
};
// days to grow from seed to harvest (real time); 'demo' speeds it up so it can be watched
// 23/12 decisão dela: alface 3 por dia (8 h), cenoura/beterraba/morango/batata 2 por dia (12 h), tomate/milho/abóbora 1 por dia (antes 1 a 5 dias)
const DAYS = { lettuce: 1 / 3, carrot: 0.5, beet: 0.5, strawberry: 0.5, potato: 0.5, tomato: 1, corn: 1, pumpkin: 1 };
const growTxt = (k) => {
  const d = DAYS[k];
  return d < 1 ? Math.round(d * 24) + ' h' : d === 1 ? '1 dia' : d + ' dias';
};

// um 'dia' da horta: 24 h de verdade, ou 4 min na demonstração. Regar molha a terra por 1/4 de dia (4 regas por dia); só cresce com a terra molhada.
const DAY = () => (st.speed === 'real' ? 86400 : 240),
  WET_T = () => DAY() / 4;
const stageT = (k) => (DAYS[k] * DAY()) / 4;
let CR,
  plots = [],
  wfx = [],
  harvested = 0;
