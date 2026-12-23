// ---- horta: arar -> plantar -> regar -> cresce (5 fases, precisa de água a cada fase) -> colher
const NEED = {
  arar: (p) => p.soil === 'grass',
  plantar: (p) => p.soil !== 'grass' && !p.crop,
  regar: (p) => p.crop && !p.wet && p.crop.stage < 4,
  colher: (p) => p.crop && p.crop.stage === 4,
};
function pickPlot(t) {
  const c = plots.filter(NEED[t]);
  if (!c.length) return null;
  c.sort((a, b) => Math.hypot(a.cx - pet.x, a.base - pet.y) - Math.hypot(b.cx - pet.x, b.base - pet.y));
  return c[0];
}
// one standard 'working the soil' move for every garden task; what changes is the effect on the bed
const FARM = {
  arar: ['cavando', 2, 'arando a terra'],
  plantar: ['cavando', 2, 'plantando sementes'],
  regar: ['cavando', 2, 'regando'],
  colher: ['cavando', 2, 'colhendo'],
};
function farm(t) {
  if (t === 'plantar' && !Object.values(eco.seeds).some((n) => n > 0)) {
    say('sem sementes: compre na loja');
    return idle();
  }
  const p = pickPlot(t);
  if (!p) {
    say(
      t === 'colher'
        ? 'nada maduro ainda'
        : t === 'regar'
          ? 'tudo regado'
          : t === 'plantar'
            ? 'sem canteiro livre: are primeiro'
            : 'tudo arado',
    );
    return idle();
  }
  const [an, k, label] = FARM[t];
  p.busy = true;
  const sp = species(),
    fastF = ((t === 'plantar' || t === 'colher') && sp === 'forma') || (t === 'regar' && sp === 'tubarao'); // 23/12 facilidades: planta planta/colhe, tubarão rega/pesca em metade do tempo
  const emCima = t === 'arar' || t === 'plantar'; // 23/12 pedido dela: arar e plantar EM CIMA do canteiro (pés na beirada de baixo); regar e colher continuam ao lado
  goTo(
    emCima ? p.cx : p.cx - 7,
    emCima ? p.base + 0.5 : p.base + 6,
    () => {
      if (!emCima) pet.face = 1;
      act(an, loops(an, k) * (fastF ? 0.5 : 1), label + (fastF ? ' (rapidinho!)' : ''), pet.face, () => {
        p.busy = false;
        if (emCima && !free(pet.x, pet.y)) {
          const [fx, fy] = nearestFree(pet.x, pet.y + 6);
          setTimeout(() => {
            if (pet.state !== 'walk' && pet.state !== 'act') walkTo(fx, fy, idle, 'andando');
          }, 0);
        }
        if (t === 'arar') {
          p.soil = 'dry';
          dust(p);
        } else if (t === 'plantar') {
          const k = (eco.seeds[st.seed] || 0) > 0 ? st.seed : Object.keys(eco.seeds).find((k) => eco.seeds[k] > 0);
          if (k) {
            eco.seeds[k]--;
            p.crop = { kind: k, stage: 0, prog: 0 };
            p.wet = false;
            ecoInfo();
          }
        } else if (t === 'regar') {
          p.wet = true;
          p.wetT = WET_T();
        } else if (t === 'colher') {
          const kind0 = p.crop.kind;
          if (p.crop.tut && eco.tut && eco.tut.step < 3) {
            eco.tut.step = 3;
            wishNext = Date.now() + 2500;
            setTimeout(
              () =>
                tutTip(
                  'bauBtn',
                  '<b>Colheu!</b> O que ele colhe vai pro <b>Baú</b>. Às 22h o baú vende o que você separar, e com as moedas você compra na <b>Lojinha</b>.',
                ),
              400,
            );
          }
          pop(p, p.crop.kind);
          p.crop = null;
          p.wet = false;
          p.soil = 'dry';
          harvested++;
          gain(kind0);
          burst('note', 2);
        }
        hortaInfo();
      });
      if (t === 'plantar')
        for (let i = 0; i < 8; i++)
          wfx.push({
            k: 'seed',
            x: p.cx - 4 + Math.random() * 8,
            y: p.base - 10 - Math.random() * 4,
            vy: 10 + Math.random() * 6,
            life: 0.35 + Math.random() * 0.3,
            delay: 0.3 + Math.random() * 1.2,
          });
      if (t === 'regar')
        for (let i = 0; i < 34; i++)
          wfx.push({
            k: 'drop',
            x: p.cx - 4 + Math.random() * 8,
            y: p.base - 14 - Math.random() * 6,
            vy: 18 + Math.random() * 10,
            life: 0.5 + Math.random() * 0.9,
            delay: Math.random() * 1,
          });
    },
    label.replace(/^\w/, (c) => c) + '…',
    true,
  );
}
function dust(p) {
  for (let i = 0; i < 10; i++)
    wfx.push({
      k: 'dust',
      x: p.cx - 6 + Math.random() * 12,
      y: p.base - 2,
      vy: -6 - Math.random() * 6,
      life: 0.6 + Math.random() * 0.5,
      delay: 0,
    });
}
function have(k) {
  return (eco.bag[k] || 0) + (eco.bau[k] || 0);
}
function useUp(k, n) {
  for (const src of [eco.bag, eco.bau]) {
    while (n > 0 && src[k] > 0) {
      src[k]--;
      n--;
    }
    if (!src[k]) delete src[k];
  }
}
function pop(p, kind) {
  wfx.push({ k: 'icon', s: kind + '5', x: p.cx, y: p.base - 10, vy: -14, life: 1.4, delay: 0 });
}
// 23/12 decisão dela: SOZINHO ele come primeiro as frutas (legume fica para encomenda e prato): frutinha → maçã → cogumelo → prato → peixe.
// Legume só como último recurso (fome < 15 e nada mais): o mais barato que não esteja numa encomenda aberta. O que a pessoa põe no potinho ele come normalmente.
const AUTO_RANK = { berry: 0, apple: 1, mushroom: 2, fish: 4, egg: 5, milk: 6 };
const autoRank = (k) => (k in DISH ? 3 : AUTO_RANK[k]);
const encOpen = (k) => ((eco.enc && eco.enc.list) || []).some((e) => !e.done && e.its && e.its[k]);
function canAuto(k) {
  return FOOD(k) && (autoRank(k) != null || (needs.food < 15 && k in SEEDS && !encOpen(k)));
}
// 23/12 17:41 decisão dela: sozinho, ele só começa a comer com a fome em 20% ou menos, e frutinhas primeiro.
// Com frutinha guardada, a refeição vai até 50%; as outras comidas ele só usa uma por vez, enquanto estiver em 20% ou menos.
const FOME_SO = 20,
  FOME_CHEIO = 50,
  FOME_CUIDAR = 25;
let refeicao = false; // 25 = o mínimo de quando a pessoa volta depois de muito tempo
const temBerry = () => eco.pote.includes('berry') || eco.bag.berry > 0 || eco.bau.berry > 0;
const berryMadura = () => fruitObjs.some((o) => !o.hidden && o.fruit === 'berry' && fruitReady(o));
function querComer() {
  if (needs.food <= FOME_SO) refeicao = true;
  else if (needs.food >= FOME_CHEIO || !temBerry()) refeicao = false;
  return refeicao;
}
function hasAuto(src) {
  return Object.keys(src).some((k) => src[k] > 0 && canAuto(k));
}
function takeFood(src, n, auto) {
  if (auto) {
    let ks = Object.keys(src)
      .filter((k) => src[k] > 0 && FOOD(k) && autoRank(k) != null)
      .sort((a, b) => autoRank(a) - autoRank(b));
    if (!ks.length && needs.food < 15) {
      const v = Object.keys(src)
        .filter((k) => src[k] > 0 && k in SEEDS && !encOpen(k))
        .sort((a, b) => (PRICE[a] || 0) - (PRICE[b] || 0));
      if (v.length) {
        ks = [v[0]];
        n = 1;
      }
    }
    for (const k of ks) {
      while (n > 0 && src[k] > 0 && eco.pote.length < BOWL_MAX) {
        src[k]--;
        eco.pote.push(k);
        n--;
      }
      if (!src[k]) delete src[k];
    }
    save();
    return;
  }
  const ks = Object.keys(src).sort((a, b) => FOODVAL(b) - FOODVAL(a));
  for (const k of ks) {
    while (n > 0 && src[k] > 0 && FOOD(k) && eco.pote.length < BOWL_MAX) {
      src[k]--;
      eco.pote.push(k);
      n--;
    }
    if (!src[k]) delete src[k];
  }
  save();
}
