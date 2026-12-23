// ---- janela da panela / do forno: escolha 2 ingredientes; ela reconhece a receita
let potMode = 'cozinha',
  potSel = [],
  potN = 1;
function openPot(m) {
  potMode = m;
  potSel = [];
  potN = 1;
  renderPot();
  document.getElementById('pot').hidden = false;
}
function renderPot() {
  const ck = potMode === 'cozinha',
    ic = (k) => (ICON[k] ? `<img src="${ICON[k]}" alt="">` : '');
  const avail = (k) => have(k) - potSel.filter((x) => x === k).length;
  const items = [...new Set([...Object.keys(eco.bag), ...Object.keys(eco.bau)])].filter(
    (k) =>
      have(k) > 0 &&
      (ck ? isVeg(k) || ['fish', 'apple', 'berry', 'mushroom', 'egg', 'milk'].includes(k) : k.startsWith('ore_')),
  );
  const r = ck ? recipeOf(potSel[0], potSel[1]) : smeltOf(potSel[0], potSel[1]);
  const msg = !potSel.length
    ? ck
      ? 'Escolha 2 ingredientes'
      : 'Escolha o minério (precisa de 2 iguais)'
    : potSel.length < 2
      ? 'Falta mais 1'
      : r === 'igual'
        ? isVeg(potSel[0])
          ? 'Precisa de 2 legumes diferentes'
          : 'Precisa de 2 ingredientes diferentes'
        : r === 'nao'
          ? ck
            ? 'Essa mistura não dá prato'
            : 'Precisa de 2 minérios iguais'
          : '';
  const ok = potSel.length === 2 && msg === '';
  const maxN = !ok
    ? 1
    : ck
      ? potSel[0] === potSel[1]
        ? Math.floor(have(potSel[0]) / 2)
        : Math.min(have(potSel[0]), have(potSel[1]))
      : Math.floor(have(potSel[0]) / 2);
  potN = Math.max(1, Math.min(potN, maxN));
  const T1 = species() === 'bode' ? 5 : 10;
  const pot = ck
    ? `<svg viewBox="0 0 120 96"><path d="M14 30h92" stroke="#3d2a18" stroke-width="3" stroke-dasharray="6 5"/><path d="M18 34c0 34 18 52 42 52s42-18 42-52" fill="none" stroke="#3d2a18" stroke-width="3" stroke-dasharray="6 5"/><path d="M40 30c0-14 40-14 40 0" fill="none" stroke="#3d2a18" stroke-width="2.5" stroke-dasharray="5 5"/></svg>`
    : `<svg viewBox="0 0 120 96"><path d="M20 88V40c0-22 80-22 80 0v48z" fill="none" stroke="#3d2a18" stroke-width="3" stroke-dasharray="6 5"/><path d="M44 88V62c0-14 32-14 32 0v26" fill="none" stroke="#e07a2a" stroke-width="3" stroke-dasharray="6 5"/><path d="M48 20V4h24v16" fill="none" stroke="#3d2a18" stroke-width="3" stroke-dasharray="6 5"/></svg>`;
  document.getElementById('potT').textContent = ck ? 'Panela' : 'Forno da fundição';
  document.getElementById('potBody').innerHTML = `<div class="potbox">${pot}<div>
    <div style="display:flex;gap:8px">${[0, 1].map((i) => `<div class="slot" data-p="tira" data-i="${i}" title="Tirar">${potSel[i] ? ic(potSel[i]) : '<span style="color:#c9b48a;font-size:22px">+</span>'}</div>`).join('')}</div>
    ${ok ? `<p class="reci">= ${ck ? DISH[r].name + ' (mata ' + DISH[r].fome + ' de fome)' : BAR[r].name} ${ic(r).replace('<img', '<img style="width:26px;height:26px;vertical-align:middle"')}</p>` : `<p class="reci bad">${msg}</p>`}
    <p style="margin:6px 0 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap">${ok && maxN > 1 ? `<span class="qtyN"><button class="act" data-p="menos" ${potN <= 1 ? 'disabled' : ''}>−</button><b style="min-width:26px;text-align:center;display:inline-block">${potN}×</b><button class="act" data-p="mais" ${potN >= maxN ? 'disabled' : ''}>+</button><button class="act" data-p="maxN" ${potN >= maxN ? 'disabled' : ''}>Tudo (${maxN})</button></span>` : ''}<button class="act" data-p="ir" ${ok ? '' : 'disabled'} style="background:#7fb54a;color:#fff;border-color:#4f8a2a">${ck ? 'Cozinhar' : 'Fundir'}${potN > 1 ? ' ' + potN + '×' : ''} · ${T1 * potN} s</button></p></div></div>
    <h4>${ck ? 'Ingredientes (baú + mochila)' : 'Minérios (baú + mochila)'}</h4>
    ${items.length ? `<div class="cards">${items.map((k) => `<div class="card pick ${avail(k) < (ck ? 1 : 2) ? 'zero' : ''}" data-p="pega" data-k="${k}"><span class="qt">×${avail(k)}</span>${ic(k)}<div class="nm">${NAME[k]}</div></div>`).join('')}</div>` : `<p class="empty">${ck ? 'Nada para cozinhar ainda: colha legumes ou pesque.' : 'Nenhum minério: mande minerar.'}</p>`}
    <p style="font-size:12px;color:#7a6a4a;margin:10px 0 0">${ck ? 'Receitas: Doce de maçã = maçã + frutinha (20). Cogumelo agridoce = cogumelo + frutinha (25). Sopa de legumes = 2 legumes diferentes (40). Sopa de cogumelo = cogumelo + legume (40). Ensopado = peixe + legume (50).' + (eco.farm && (eco.farm.g || eco.farm.v) ? ' Omelete = ovo + ovo ou ovo + cogumelo (30). Peixe empanado = ovo + peixe (40). Vitamina de frutas = leite + frutinha, maçã ou morango (40). Torta de legumes = ovo + legume (45). Pudim = leite + ovo (45). Sopa cremosa = leite + legume (50).' : '') + ' O número é quanto de fome o prato mata; o prato vai pro baú.' : '2 minérios iguais viram 1 barra. A barra vai pro baú e serve para construir.'}</p>`;
}
document.getElementById('potX').addEventListener('click', () => {
  document.getElementById('pot').hidden = true;
  if (potMode === 'cant') potMode = 'cozinha';
});
document.getElementById('pot').addEventListener('click', (e) => {
  if (e.target.id === 'pot') {
    e.currentTarget.hidden = true;
    return;
  }
  const b = e.target.closest('[data-p]');
  if (!b || b.disabled) return;
  const a = b.dataset.p,
    ck = potMode === 'cozinha';
  if (a === 'tira') {
    potSel.splice(+b.dataset.i, 1);
  } else if (a === 'pega') {
    const k = b.dataset.k,
      av = have(k) - potSel.filter((x) => x === k).length;
    if (ck) {
      if (av >= 1 && potSel.length < 2) potSel.push(k);
    } else {
      if (have(k) >= 2) potSel = [k, k];
    }
  } else if (a === 'menos') potN--;
  else if (a === 'mais') potN++;
  else if (a === 'maxN') potN = 999;
  else if (a === 'ir') {
    document.getElementById('pot').hidden = true;
    pet.sel = [potSel[0], potSel[1], potN];
    const job = ck ? 'cozinharJa' : 'fundirJa';
    const busy =
      (pet.state === 'act' && !['parado', 'feliz', 'triste', 'surpreso'].includes(pet.anim)) ||
      (pet.state === 'walk' && pet.after && pet.after !== idle);
    if ((busy && pet.anim === 'dormindo') || (pet.work && pet.state === 'act')) {
      pet.queue = job;
      pet.chain = [];
      pet.hortaLoop = false;
      $s.textContent = pet.label.charAt(0).toUpperCase() + pet.label.slice(1) + ' · já vou!';
    } else {
      pet.endAct = null;
      pet.work = null;
      fishing = null;
      pet.chain = [];
      pet.hortaLoop = false;
      pet.queue = null;
      pet.sleepOn = null;
      pet.over = null;
      pet.kick = null;
      ORD[job]();
    }
    return;
  }
  renderPot();
});
function gain(k, n = 1) {
  sfx('plim');
  eco.bag[k] = (eco.bag[k] || 0) + n;
  ecoInfo();
  save();
}
const list = (o) =>
  Object.entries(o)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${NAME[k] || k} ×${n}`)
    .join(', ');
function ecoInfo() {
  if (!document.getElementById('bauV')?.hidden && !window._bvR) {
    window._bvR = 1;
    setTimeout(() => {
      window._bvR = 0;
      if (!document.getElementById('bauV').hidden && typeof renderBau === 'function') renderBau(true);
    }, 0);
  }
  {
    const n = Object.values(eco.bag).reduce((a, b) => a + b, 0);
    const e = document.getElementById('bagN');
    if (e) e.textContent = n ? `· mochila ${n}` : '';
  }
  if (document.getElementById('build') && typeof casaInfo === 'function' && G) casaInfo();
  document.getElementById('coinN').textContent = eco.coins;
  document.getElementById('coinBig').textContent = eco.coins;
  document.getElementById('bagInfo').textContent =
    `Mochila: ${list(eco.bag) || 'vazia'}. Baú: ${list(eco.bau) || 'vazio'}. Potinho: ${eco.pote.length}/${BOWL_MAX}. Para vender: ${list(eco.envio) || 'nada'}.`;
  if (!document.getElementById('sheet').hidden) renderSheet();
  document.getElementById('seedInfo').textContent =
    `Tenho: ${list(Object.fromEntries(Object.entries(eco.seeds).map(([k, n]) => [k, n]))) || 'nenhuma'}. Plantar usa a semente escolhida na horta.`;
  document.getElementById('shop').innerHTML = Object.keys(SEEDS)
    .map((k) => `<button data-k="${k}" ${eco.coins < SEEDP(k) ? 'disabled' : ''}>${SEEDS[k]} · ${SEEDP(k)}</button>`)
    .join('');
}
const sellP = (k) =>
  k.startsWith('sh_')
    ? Math.max(1, Math.floor(((SHOP.find((i) => i.k === k.slice(3)) || {}).price | 0) / 2))
    : LIT[k] && !(k in PRICE)
      ? Math.max(1, Math.floor((LIT[k].price | 0) / 2))
      : PRICE[k] || 5;
const decoVende = (k) => {
  const it = LIT[k];
  return !!it && !it.uniq && !it.colhida && !it.cant && (it.price | 0) > 0;
};
function sellBau(why) {
  const it = Object.entries(eco.envio).filter(([, n]) => n > 0);
  if (!it.length) return false;
  const tot = it.reduce((a, [k, n]) => a + sellP(k) * n, 0);
  eco.coins += tot;
  for (const [k] of it)
    if (k.startsWith('sh_')) {
      delete eco.built[k.slice(3)];
      if (eco.guard) delete eco.guard[k.slice(3)];
      delete eco.envio[k];
      if (typeof applyShop === 'function') applyShop();
    }
  const what = list(eco.envio);
  eco.envio = {};
  ecoInfo();
  save();
  if (!document.getElementById('sheet').hidden) renderSheet();
  toast(`${why}: ${what}. +${tot} moedinhas`);
  return true;
}
// the chest sells at 22:00 local time, also if that moment passed while the game was closed
function checkSale() {
  const b = new Date();
  b.setHours(22, 0, 0, 0);
  if (b.getTime() > Date.now()) b.setDate(b.getDate() - 1);
  if ((eco.lastCheck || 0) < b.getTime()) sellBau('Vendido às 22h');
  eco.lastCheck = Date.now();
}
