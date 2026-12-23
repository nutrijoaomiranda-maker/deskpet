// ---- 23/12 PEQUENAS SURPRESAS (arte dela, <forma>_su.webp): raras, só à toa, no máximo 3 por dia, sem clicar. Ordem, fome e sono interrompem.
const SU_DIA = 3;
let lastW2 = null;
function suImg() {
  const f = st.forma;
  if (SU[f] && !imgs['su_' + f] && !imgs['su_' + f + '_ld']) {
    imgs['su_' + f + '_ld'] = 1;
    load(f + '_su.webp')
      .then((i) => (imgs['su_' + f] = i))
      .catch(() => {});
  }
  return !!imgs['su_' + f];
}
function suN() {
  const d = hojeK();
  if (!eco.su || eco.su.d !== d) eco.su = { d, n: 0 };
  return eco.su;
}
function suOk(force) {
  return (
    force ||
    (suImg() &&
      suN().n < SU_DIA &&
      pet.state === 'idle' &&
      !pet.queue &&
      !CARE &&
      !pet.evo &&
      needs.food > FOME_SO &&
      needs.energy >= 25)
  );
}
function surpresa(k, force) {
  if (!suOk(force) || !suImg()) return false;
  if (!force) suN().n++;
  const L = (n) => loops('su_' + k, n);
  if (k === 'borboleta') {
    act('su_borboleta', 15 + Math.random() * 10, 'cochilando com uma visita', pet.face);
  } else if (k === 'sacudindo') {
    act('su_sacudindo', L(1) + 0.15, 'se sacudindo', pet.face);
  } else if (k === 'acenando') {
    act('su_acenando', L(2), 'acenando pra você', 1);
  } else if (k === 'flor') {
    const dir = Math.random() < 0.5 ? -1 : 1,
      [sx, sy] = nearestFree(pet.x - dir * 34, pet.y - 6),
      [tx, ty] = nearestFree(pet.x, pet.y + 8);
    goTo(
      sx,
      sy,
      () => {
        goTo(
          tx,
          ty,
          () => {
            act('feliz', loops('feliz', 2), 'trouxe uma flor pra você', 1);
            burst('heart', 2);
          },
          'trazendo uma flor',
          true,
        );
        pet.walkAs = 'su_flor';
      },
      'colhendo uma flor',
      true,
    );
  }
  save();
  return true;
}
function suTick() {
  const w = weather(),
    chove = w === 'fina' || w === 'forte';
  if (lastW2 !== null && lastW2 && !chove && pet.state === 'idle') surpresa('sacudindo');
  lastW2 = chove;
  if (pet.shake && pet.state === 'idle') {
    pet.shake = 0;
    surpresa('sacudindo');
  }
}
setInterval(() => {
  try {
    suTick();
  } catch (e) {}
}, 2000);
// ---- 23/12 PAUSA JUNTOS, PRIMEIROS 5 MINUTOS e ELE CONHECE VOCÊ (aprovados por ela) ----
// números (sugestão, ajustáveis): pausa a cada 90 min de jogo aberto, dia útil 9h-18h, até 3 por dia, 1 min; tarde = dia útil depois das 20h com 1 h+ aberto, 1 vez por noite
const PAUSA_MIN = 90,
  PAUSA_DIA = 3,
  PAUSA_S = 60,
  PAGE_T = Date.now();
let pausaBase = Date.now(),
  pausaT = null,
  greetPend = null;
const LS = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {
    return null;
  }
};
const pausaOn = () => LS('bichinho_pausa') !== 'off',
  hojeK = () => new Date().toDateString();
const diaUtil = () => {
  const d = new Date(),
    w = d.getDay();
  return w > 0 && w < 6;
};
function pausaN() {
  try {
    const o = JSON.parse(LS('bichinho_pausa_d') || '{}');
    return o.d === hojeK() ? o.n : 0;
  } catch (e) {
    return 0;
  }
}
function pausaDue() {
  const h = new Date().getHours();
  return (
    NV &&
    pausaOn() &&
    diaUtil() &&
    h >= 9 &&
    h < 18 &&
    pausaN() < PAUSA_DIA &&
    Date.now() - pausaBase >= PAUSA_MIN * 60000
  );
}
function pausaShown() {
  pausaBase = Date.now();
  LS('bichinho_pausa_d', JSON.stringify({ d: hojeK(), n: pausaN() + 1 }));
  if (pet.state === 'idle' && HO[st.forma]) act('ho_pausa', 6, 'se espreguiçando', 1);
}
function pausaStart() {
  hideWish(60000);
  const el = document.getElementById('pausa');
  let left = PAUSA_S;
  followPet();
  const end = (ok) => {
    clearInterval(pausaT);
    pausaT = null;
    el.hidden = true;
    if (ok !== false) {
      idle();
      act('feliz', loops('feliz', 2), 'que pausa boa!', 1);
      burst('heart', 3);
      addNeed('love', 15);
      needsUI();
      save();
    }
  };
  const draw = () => {
    el.innerHTML = `<span>Esticando as pernas</span><b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b><button id="pausaOk">Já deu</button>`;
    document.getElementById('pausaOk').onclick = () => end(true);
  };
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  CARE = null;
  idle();
  act(HO[st.forma] ? 'ho_pausa' : 'feliz', PAUSA_S + 1, 'esticando as pernas com você', 1);
  draw();
  el.hidden = false;
  pausaT = setInterval(() => {
    left--;
    if (left <= 0) return end(true);
    if (!(pet.state === 'act' && /esticando/.test(pet.label))) return end(false);
    draw();
  }, 1000);
}
document.getElementById('jdBtns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-jd]');
  if (!b) return;
  const k = b.dataset.jd;
  if (k === 'abelha') {
    const v = beeNew(true);
    if (v) {
      VIS.push(v);
      toast('Abelhinha chamada!');
    } else toast('Precisa de flor aberta (de dia e sem chuva).');
    return;
  }
  if (!jdImg()) {
    toast('Carregando… tente de novo em 1 s.');
    return;
  }
  followPet();
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  CARE = null;
  idle();
  if (k === 'crescer') {
    const n = Date.now();
    cantD().w = n;
    for (const s2 of cantD().sl)
      if (s2) {
        s2.pl = s2.pl || n;
        s2.lt = n;
        s2.g = Math.min(FL_TOT(), (s2.g || 0) + FL_TOT() / 3);
      }
    for (const o of flObjs()) {
      const q = o.fq;
      q.pl = q.pl || n;
      q.w = n;
      q.lt = n;
      q.g = Math.min(FL_TOT(), (q.g || 0) + FL_TOT() / 3);
      flDress(o, q);
    }
    save();
    toast(
      cantD().sl.some(Boolean) || flObjs().length
        ? 'As flores cresceram uma fase.'
        : 'Toque no canteiro de flores para plantar.',
    );
  } else if (k === 'cheirar') {
    const o = flObjs().find((o) => flStage(o.fq) === 3);
    if (!o || !flSniff(o)) toast('Ainda não tem flor aberta.');
  } else if (k === 'banho') {
    const o = objs.find((o) => o.ik === 'jd_tina' && !o.obra);
    if (!banho(o)) toast('Compre a Tina de banho na Lojinha (Sentar e curtir).');
  } else if (k === 'pipa') {
    if (!eco.pipas || !Object.keys(eco.pipas).length) {
      eco.pipas = { vermelha: 1 };
      save();
    }
    pipa();
  }
});
document.getElementById('suBtns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-su]');
  if (!b) return;
  if (!suImg()) {
    toast('Carregando a surpresa… tente de novo em 1 s.');
    return;
  }
  followPet();
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  CARE = null;
  idle();
  surpresa(b.dataset.su, true);
});
document.getElementById('pausaBtn').addEventListener('click', () => {
  LS('bichinho_pausa', pausaOn() ? 'off' : 'on');
  pausaBtnTxt();
});
function pausaBtnTxt() {
  document.getElementById('pausaBtn').textContent = 'Pausa juntos: ' + (pausaOn() ? 'ligada' : 'desligada');
}
pausaBtnTxt();
function saudacao() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'Bom dia!' : h >= 12 && h < 18 ? 'Boa tarde!' : 'Boa noite!';
}
function lateDue() {
  const d = new Date();
  return NV && diaUtil() && d.getHours() >= 20 && Date.now() - PAGE_T >= 3600000 && LS('bichinho_tarde') !== hojeK();
}
// primeiros 5 minutos (só jogo novo): cenoura pronta em 1 min, balão leva a comer, 1ª obra em 1 min, dicas uma por vez quando acontece
function tutTip(id, txt) {
  if (!NV) return;
  document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'));
  const t = document.getElementById('tip');
  const e = id && document.getElementById(id);
  if (e) e.classList.add('hl');
  document.getElementById('tipText').innerHTML = txt;
  t.hidden = false;
  document.getElementById('tipOk').onclick = () => {
    t.hidden = true;
    document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'));
  };
}
function tutStart() {
  eco.tut = { t: Date.now(), step: 1 };
  eco.semBrinde = 1;
  eco.greetD = hojeK();
  const p = plots[0];
  if (p) {
    p.soil = 'dry';
    p.crop = { kind: 'carrot', stage: 3, prog: 0, tut: 1 };
    p.wet = true;
    p.wetT = 3600;
  }
  hortaInfo();
  save();
  setTimeout(
    () =>
      tutTip(
        'vbar',
        '<b>A primeira cenoura já está quase pronta.</b><br>Em 1 minuto ele avisa num balão. É só tocar no balão ou em Horta.',
      ),
    1400,
  );
}
