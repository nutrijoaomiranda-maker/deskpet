// ---- início do jogo: escolher o ovo -> chocar (3 toques) -> dar nome -> 3 dicas

let petName = '';
// 23/12 ovos do GPT (ovos.webp: colunas planta, água, fogo, elétrico, pedra; linhas = inteiro, trincado, abrindo, aberto)

// 23/12 tela dos ovos aprovada por ela (protótipo em /tela_ovos/ dos arquivos do projeto). Só planta, água e fogo; toupeira e quati depois.
const OVOS = [
  {
    id: 'forma',
    cls: 'planta',
    n: 0,
    tipo: 'Planta',
    nome: 'Porco-espinho de cacto',
    desc: 'Calmo e cuidadoso. Adora passar o dia na horta.',
    facil: [
      [0, 'Planta mais rápido'],
      [1, 'Colhe mais rápido'],
    ],
    q: [4, 4],
  },
  {
    id: 'tubarao',
    cls: 'agua',
    n: 1,
    tipo: 'Água',
    nome: 'Tubarãozinho',
    desc: 'Curioso e brincalhão. Vive de olho no lago.',
    facil: [
      [2, 'Rega mais rápido'],
      [3, 'Pesca mais rápido'],
    ],
    q: [6, 6],
  },
  {
    id: 'bode',
    cls: 'fogo',
    n: 2,
    tipo: 'Fogo',
    nome: 'Bodinho de forja',
    desc: 'Quentinho e teimoso. Não sai de perto da panela.',
    facil: [
      [4, 'Cozinha mais rápido'],
      [5, 'Funde minério mais rápido'],
    ],
    q: [6, 6],
  },
];
let ovSel = 0;
const ovPet = (o, feliz) =>
  `<i class="opt" style="--l:${o.n * 2 + (feliz ? 1 : 0)};--q:${o.q[feliz ? 1 : 0]};--t:${feliz ? 0.95 : 1.7}s"></i>`;
const ovCas = (o, e = 0) => `<i class="cas" style="--n:${o.n};--e:${e}"></i>`;
function intro() {
  const el = document.getElementById('intro'),
    io = document.getElementById('introIn');
  el.hidden = false;
  el.classList.add('ov');
  io.innerHTML = `<div class="ot"><h2>Qual ovo você quer chocar?</h2><p>Ele vai ser o seu bichinho. Escolha o que mais combina com você.</p></div>
  <div class="ovs" role="radiogroup" aria-label="Ovos">${OVOS.map((o, i) => `<button class="ov1 ${o.cls}" role="radio" data-i="${i}"><span class="otp">${o.tipo}</span><span class="opar">${ovCas(o)}${ovPet(o, false)}</span><span class="onm">${o.nome}</span><span class="ods">${o.desc}</span><span class="ofc">${o.facil.map(([ic, t]) => `<span><i class="oic" style="--i:${ic}"></i>${t}</span>`).join('')}</span></button>`).join('')}</div>
  <p class="otd">Todos fazem de tudo. Cada um só é mais rápido no que mais gosta.</p><button class="ogo" id="ovChocar"></button>`;
  const mark = () => {
    io.querySelectorAll('.ov1').forEach((b, i) => {
      const on = i === ovSel;
      b.setAttribute('aria-checked', on);
      b.tabIndex = on ? 0 : -1;
      b.querySelector('.opt').outerHTML = ovPet(OVOS[i], on);
    });
    document.getElementById('ovChocar').textContent = 'Quero o ovo de ' + OVOS[ovSel].tipo.toLowerCase();
  };
  mark();
  io.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.i) {
      ovSel = +b.dataset.i;
      mark();
    } else if (b.id === 'ovChocar') hatch(OVOS[ovSel].id);
  };
  io.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d || !e.target.dataset || !e.target.dataset.i) return;
    e.preventDefault();
    ovSel = (ovSel + d + OVOS.length) % OVOS.length;
    mark();
    io.querySelectorAll('.ov1')[ovSel].focus();
  };
}
function hatch(sp) {
  const io = document.getElementById('introIn'),
    o = OVOS.find((x) => x.id === sp);
  let taps = 0;
  io.onkeydown = null;
  const draw = () => {
    io.innerHTML = `<div class="ot"><h2>${taps < 3 ? 'Toque no ovo para chocar' : 'Nasceu!'}</h2><p>${['Ele está se mexendo.', 'Quase!', 'Mais um pouquinho!', 'Olha só quem chegou.'][taps]}</p></div><button class="ogr" id="bigEgg" aria-label="Tocar no ovo">${ovCas(o, taps)}</button>${taps ? '' : '<button class="ovt" id="ovVolta">Escolher outro ovo</button>'}`;
    if (taps && taps < 3) document.getElementById('bigEgg').classList.add('otr');
  };
  draw();
  io.onclick = (e) => {
    if (e.target.closest('#ovVolta')) return intro();
    if (!e.target.closest('#bigEgg') || taps >= 3) return;
    taps++;
    draw();
    if (taps === 3) setTimeout(() => nameStep(sp), 1100);
  };
}
function nameStep(sp) {
  const io = document.getElementById('introIn'),
    o = OVOS.find((x) => x.id === sp) || OVOS[0];
  st.forma = sp + '1';
  renderUI();
  io.onclick = null;
  io.innerHTML = `<div class="ofl">${ovPet(o, true)}<h2>Qual é o nome dele?</h2><input id="petName" maxlength="16" placeholder="Nome" autocomplete="off" aria-label="Nome do bichinho"><button class="ogo" id="goBtn">Vamos lá!</button></div>`;
  const go = () => {
    petName = (document.getElementById('petName').value || '').trim() || 'Bichinho';
    const el = document.getElementById('intro');
    el.hidden = true;
    el.classList.remove('ov');
    io.onclick = null;
    pet.t = 0;
    act('surpreso', loops('surpreso', 1), 'nasceu!', 1, () => {
      act('feliz', loops('feliz', 2), 'feliz da vida');
      burst('note', 4);
    });
    needsUI();
    save();
    snap();
    bkComeco(() => {
      if (NV) tutStart();
      else setTimeout(() => tips(0), 1200);
    });
  };
  document.getElementById('goBtn').onclick = go;
  document.getElementById('petName').onkeydown = (e) => {
    if (e.key === 'Enter') go();
  };
  setTimeout(() => document.getElementById('petName').focus(), 50);
}
const TIPS = [
  [
    'bar',
    '<b>Ordens</b><br>Aqui você pede as coisas. Ele obedece, mas no tempo dele: se estiver ocupado, termina antes.',
  ],
  [
    'bauBtn',
    '<b>Baú</b><br>Tudo o que ele colhe, pesca e minera ele mesmo leva pro baú. Lá você enche o potinho de comida e escolhe o que vender (sai às 22h).',
  ],
  [
    'lojaBtn',
    '<b>Lojinha</b><br>Com as moedinhas você compra sementes, enfeites, caminhos, a fundição e novas áreas do mapa (o pomar e a mata). Tudo começa simples e cresce com você.',
  ],
  [
    'decoBtn',
    '<b>Decorar</b><br>Arraste casa, ninho, canteiros e enfeites para onde quiser. Tudo encaixa nos quadradinhos. Toque num enfeite para guardar, ou numa árvore ou pedra para retirar.',
  ],
  [
    'needsHud',
    '<b>Ele vive sozinho</b><br>Come, dorme e cuida da horta por conta própria, mesmo com a aba escondida. Pode deixar aberto num canto enquanto trabalha; se fechar, ele ainda adianta um pouquinho.',
  ],
];
function tips(i) {
  document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'));
  const t = document.getElementById('tip');
  if (i >= TIPS.length) {
    t.hidden = true;
    return;
  }
  const [id, txt] = TIPS[i];
  document.getElementById(id).classList.add('hl');
  document.getElementById('tipText').innerHTML = txt;
  t.hidden = false;
  document.getElementById('tipOk').onclick = () => tips(i + 1);
}
