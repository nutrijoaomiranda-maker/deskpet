// ---- modo decorar: arrasta casa, ninho, baú, fogueira, canteiros, treino e enfeites; árvores e pedras não mudam de lugar, só saem pagando
const MOVE_TAGS = new Set([
  'quadro',
  'house1',
  'nest',
  'chest',
  'bowl',
  'campfire',
  'ball',
  'pesca',
  'dummy',
  'hurdle',
  'hurdle2',
  'log',
  'torch',
  'lamp',
  'pelucia',
  'rack',
  'furnace',
  'bucket',
  'crucible',
  'anvil',
  'bench',
  'sign',
  'barrel',
  'crate',
  'sack',
  'basket',
  'hay',
  'flag',
  'flag2',
  'stump',
  'stump2',
  'fl_white',
  'fl_yel',
  'fl_pink',
  'fl_purp',
  'berry',
  'steps',
  'it',
]);
const RM_TAGS = new Set(['boulder', 'rock_crack', 'rock_mossy', 'rock_stand', 'pebbles', 'tallgrass', 'fern']);
const canMove = (o) =>
  !o.hidden && !o.fog && (o.soil !== undefined || MOVE_TAGS.has(o.tag) || (st.mvObj === o && !!o.id));
const canRemove = (o) =>
  !o.fruit && !o.hidden && !o.fog && o.soil === undefined && !o.tag ? true : !o.hidden && !o.fog && RM_TAGS.has(o.tag);
const rmPrice = (o) => (o.w >= 24 || o.h >= 24 ? 20 : 5);
// 23/12 PEDRAS (ela viu o pet andando "por baixo" de pedras): pedra grande bloqueia a parte de baixo do desenho inteira (55% da altura), calculada pela posição atual
// (vale para pedra movida no Decorar e save antigo); pedrinha rasteira (pebbles/rubble) vira chão: é desenhada antes do pet e não bloqueia.
const ROCK_T = new Set(['boulder', 'rock_crack', 'rock_mossy', 'rock_stand', 'ore_cr', 'mrock']);
const isRocky = (o) => ROCK_T.has(o.tag) || o.lk === 'rock_moss';
const isFlat = (o) => o.flat || o.tag === 'pebbles' || o.tag === 'rubble';
function cellsOf(o) {
  if (o.soil !== undefined) return [o.cx - 7, o.base - 8, o.cx + 7, o.base];
  if (isRocky(o)) return [o.x + 2, o.base - Math.max(6, o.h * 0.55), o.x + o.w - 2, o.base];
  if (o.tag === 'house1') return [o.x + 4, o.base - Math.max(8, o.h * 0.32), o.x + o.w - 4, o.base];
  return o.foot || [o.x + 3, o.base - 7, o.x + o.w - 3, o.base];
}
function blk(o, v) {
  if (o.soil !== undefined || o.decal) return;
  const [x0, y0, x1, y1] = cellsOf(o);
  for (let y = y0; y < y1; y += 2)
    for (let x = x0; x < x1; x += 2) {
      const r = Math.floor(y / G.cell),
        c = Math.floor(x / G.cell);
      if (G.walk[r] && c >= 0 && c < G.cols && !(v === '1' && wetCell(r, c))) G.walk[r][c] = v;
    }
}
// caixinhas tracejadas do Decorar: nunca se sobrepõem; ao chegar perto (5 px), a borda gruda na do vizinho.
// Camadas separadas: chão (caminhos, toalha) só encosta em chão; o resto (objetos e canteiros) só em objetos e canteiros.
// grade única do Decorar (16 px = 1 quadradinho do chão): o centro de tudo cai no meio de um quadradinho e a base na linha da grade
const gsnap = (x, y, n = 1) => [
  n % 2 ? Math.floor(x / 16) * 16 + 8 : Math.round(x / 16) * 16,
  Math.floor(y / 16) * 16 + 16,
];
// 22/12 20:20 ENCAIXE EM GRADE: cada coisa ocupa um retângulo de quadradinhos inteiros (a "pegada" no chão), não o tamanho do desenho.
// Duas pegadas podem encostar (linha com linha); o desenho de uma árvore alta pode passar por cima da de trás, como em jogo de fazenda.
function fpN(o) {
  if (o.soil !== undefined) return [1, 1];
  const [a, b, c, d] = cellsOf(o);
  return [Math.max(1, Math.round((c - a) / 16)), Math.max(1, Math.round((d - b) / 16))];
}
function fpOf(o) {
  if (o.soil !== undefined) return [o.cx - 8, o.base - 16, o.cx + 8, o.base];
  const [n, m] = fpN(o),
    cx = o.x + o.w / 2;
  return [cx - n * 8, o.base - m * 16, cx + n * 8, o.base];
}
// chão livre para enfeite: o que era livre no mapa original, ou estava embaixo de algum objeto do mapa original (que pode ter saído de lá); nunca água
function terrOk(x, y) {
  if (baseFree(x, y)) return true;
  if (wetCell(Math.floor(y / 4), Math.floor(x / 4))) return false;
  return [...objs, ...PLOTS_ALL].some(
    (o) => o.home && x >= o.home[0] && x <= o.home[2] && y >= o.home[1] && y <= o.home[3],
  );
}
const boxOf = (o) =>
  o.soil !== undefined
    ? [o.cx - 8, o.base - 14, o.cx + 8, o.base + 1]
    : o.decal
      ? [o.x, o.y, o.x + o.w, o.base]
      : [o.x, o.y, o.x + o.w, o.base + 1];
function othersOf(o) {
  return o.decal
    ? decals.filter((d) => d !== o)
    : [...objs.filter((d) => d !== o && !d.hidden && !d.fog && !d.decal), ...plots.filter((d) => d !== o)];
}
function overlaps(o) {
  const B = o.decal ? boxOf : fpOf,
    [a0, b0, a1, b1] = B(o);
  return othersOf(o).some((d) => {
    const [c0, e0, c1, e1] = B(d);
    return a0 < c1 - 0.5 && a1 > c0 + 0.5 && b0 < e1 - 0.5 && b1 > e0 + 0.5;
  });
}

function fits(o) {
  if (overlaps(o)) return false;
  if (o.decal) {
    const cx = o.x + o.w / 2,
      cy = o.base - o.h / 2;
    return cx > 0 && cy > 0 && cx < data.map.w && cy < data.map.h && baseFree(cx, cy);
  }
  const [x0, y0, x1, y1] = fpOf(o);
  if (x0 < 0 || y0 < 0 || x1 > data.map.w || y1 > data.map.h) return false;
  for (let y = y0 + 2; y < y1; y += 4) for (let x = x0 + 2; x < x1; x += 4) if (!terrOk(x, y)) return false;
  return true;
}
function shiftTo(o, x, b) {
  if (o.soil !== undefined) {
    o.cx = x;
    o.base = b;
    return;
  }
  const dx = x - (o.x + o.w / 2),
    dy = b - o.base;
  o.x += dx;
  o.y += dy;
  o.base += dy;
  if (o.foot) o.foot = [o.foot[0] + dx, o.foot[1] + dy, o.foot[2] + dx, o.foot[3] + dy];
  if (o.tag === 'house1') {
    CASA_X = o.x + o.w / 2;
    CASA_BASE = o.base;
  }
}
const centerOf = (o) => (o.soil !== undefined ? [o.cx, o.base] : [o.x + o.w / 2, o.base]);
// tudo o que se move começa alinhado na grade (posições antigas eram meio quadradinho fora); só alinha se couber
function gridAlign() {
  for (const o of [...objs, ...plots]) {
    if (o.decal || o.hidden || !canMove(o)) continue;
    const [x, b] = centerOf(o),
      [nx, nb] = gsnap(x, b - 8, fpN(o)[0]);
    if (Math.abs(nx - x) < 0.01 && Math.abs(nb - b) < 0.01) continue;
    blk(o, '1');
    shiftTo(o, nx, nb);
    if (!fits(o)) shiftTo(o, x, b);
    blk(o, '0');
  }
}
function applyDeco() {
  const D = eco.deco || {},
    X = eco.removed || {};
  for (const o of [...objs, ...PLOTS_ALL]) {
    if (X[o.id] && !o.hidden) {
      o.hidden = true;
      blk(o, '1');
      continue;
    }
    const q = D[o.id];
    if (!q) continue;
    blk(o, '1');
    shiftTo(o, q[0], q[1]);
    if (!o.hidden) blk(o, '0');
  }
  const hc = D.casa;
  if (hc) {
    CASA_X = hc[0];
    CASA_BASE = hc[1];
  }
}
let deco = null;
function decoHit(mx, my) {
  const L = [...objs.filter((o) => !o.hidden), ...plots].sort((a, b) => b.base - a.base);
  for (const o of L) {
    const [x0, y0, x1, y1] =
      o.soil !== undefined ? [o.cx - 8, o.base - 14, o.cx + 8, o.base + 1] : [o.x, o.y, o.x + o.w, o.base + 1];
    if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1 && (canMove(o) || canRemove(o))) return o;
  }
  for (const o of [...decals].reverse()) if (mx >= o.x && mx <= o.x + o.w && my >= o.y && my <= o.base) return o;
  return null;
}
function decoMsg(t, ask) {
  document.getElementById('decoMsg').textContent = t;
  document.getElementById('decoAsk').innerHTML = ask || '';
}
function decoOn(on) {
  st.deco = on;
  st.place = null;
  cv.style.touchAction = on ? 'none' : '';
  deco = null;
  document.getElementById('decoBar').hidden = !on;
  document.getElementById('decoBtn').innerHTML = IC('decorar', 22) + (on ? 'Decorando…' : 'Decorar');
  if (on) {
    decoMsg('Arraste para mudar de lugar. Toque numa árvore ou pedra para retirar. Arraste o chão para olhar o mapa.');
    document.getElementById('sheet').hidden = true;
  }
  save();
}
function decoDown(mx, my, sx, sy) {
  if (st.place) {
    deco = { pan: true, sx, sy, cx: cam.x, cy: cam.y, place: [mx, my] };
    return;
  }
  const o = decoHit(mx, my);
  if (!o) {
    deco = { pan: true, sx, sy, cx: cam.x, cy: cam.y };
    return;
  }
  if (canMove(o)) {
    const [x, b] = centerOf(o);
    deco = { o, ox: x, ob: b, dx: mx - x, dy: my - b, moved: false };
    blk(o, '1');
    decoMsg('Solte onde quiser.');
  } else {
    deco = { rm: o };
    const pr = rmPrice(o),
      nm = o.tag ? 'esta pedra/planta' : o.w >= 24 ? 'esta árvore' : 'esta plantinha';
    decoMsg(
      `Mudar de lugar ou retirar ${nm}?`,
      `${o.id ? '<button class="rm" data-mv="1">Mudar de lugar</button> ' : ''}<button class="rm" data-rm="1" ${eco.coins < pr ? 'disabled' : ''}>Retirar · ${IC2('moeda', 16)} ${pr}</button> <button class="no" data-rm="0">Não</button>`,
    );
  }
}
function decoMove(mx, my, sx, sy, Z) {
  if (!deco) return;
  if (deco.pan) {
    if (Math.hypot(sx - deco.sx, sy - deco.sy) > 5) deco.panned = true;
    cam.x = deco.cx - (sx - deco.sx) / Z;
    cam.y = deco.cy - (sy - deco.sy) / Z;
    return;
  }
  if (!deco.o) return;
  const [x, b] = gsnap(mx - deco.dx, my - deco.dy - 8, fpN(deco.o)[0]);
  shiftTo(deco.o, x, b);
  deco.moved = true;
  deco.ok = fits(deco.o);
}
function decoUp() {
  if (!deco || !deco.o) {
    if (deco && deco.pan) {
      const pl = deco.place && !deco.panned ? deco.place : null;
      deco = null;
      if (pl) {
        if (window._ptype === 'touch') {
          GH = GH || { k: st.place, v: 0 };
          GH.mx = pl[0];
          GH.my = pl[1];
          placeMsg(true);
        } else placeAt(pl[0], pl[1]);
      }
    }
    return;
  }
  const o = deco.o;
  if (!deco.moved && o.shop && o.shop !== 'lamp' && shopGuardavel(o.shop)) {
    blk(o, '0');
    const it = SHOP.find((i) => i.k === o.shop);
    deco = { keepS: o.shop };
    decoMsg(
      `${it.name}: guardar no baú ou vender?`,
      `<button class="rm" data-keeps="1">Guardar</button> <button class="rm" data-keeps="v">Vender · ${IC2('moeda', 16)} ${sellP('sh_' + o.shop)}</button> <button class="no" data-keeps="0">Não</button>`,
    );
    return;
  }
  if (!deco.moved && o.tag === 'it') {
    blk(o, '0');
    deco = { keep: o };
    decoMsg(
      `${LIT[o.ik].name}: guardar no baú${decoVende(o.ik) ? ' ou vender' : ''}?`,
      `<button class="rm" data-keep="1">Guardar</button> ${decoVende(o.ik) ? `<button class="rm" data-keep="v">Vender · ${IC2('moeda', 16)} ${sellP(o.ik)}</button> ` : ''}<button class="no" data-keep="0">Não</button>`,
    );
    return;
  }
  if (!deco.moved || !fits(o)) {
    shiftTo(o, deco.ox, deco.ob);
    if (deco.moved) toast('Não cabe aí: tem alguma coisa no caminho.');
  } else if (o.tag === 'it') {
    const q = itemQ(o);
    if (q) {
      q.x = o.x + o.w / 2;
      q.b = o.base;
    }
  } else {
    eco.deco = eco.deco || {};
    const [x, b] = centerOf(o);
    eco.deco[o.id || 'x'] = [x, b];
    if (o.tag === 'house1') eco.deco.casa = [CASA_X, CASA_BASE];
  }
  blk(o, '0');
  if (o.tag === 'house1') applyCasa();
  if (!free(pet.x, pet.y)) [pet.x, pet.y] = nearestFree(pet.x, pet.y + 8);
  if (o.soil !== undefined) hortaInfo();
  deco = null;
  if (st.mvObj === o) st.mvObj = null;
  decoMsg(
    'Arraste para mudar de lugar. Toque numa árvore ou pedra para mudar de lugar ou retirar. Arraste o chão para olhar o mapa.',
  );
  save();
}
function decoRemove(yes) {
  if (!deco || !deco.rm) return;
  const o = deco.rm,
    pr = rmPrice(o);
  if (yes && eco.coins >= pr) {
    eco.coins -= pr;
    o.hidden = true;
    blk(o, '1');
    eco.removed = eco.removed || {};
    eco.removed[o.id] = 1;
    for (let i = 0; i < 12; i++)
      wfx.push({
        k: 'chip',
        x: o.x + o.w / 2 + (Math.random() - 0.5) * o.w,
        y: o.base - o.h * 0.4,
        vx: (Math.random() - 0.5) * 40,
        vy: -20 - Math.random() * 20,
        g: 70,
        life: 0.8,
        delay: 0,
      });
    ecoInfo();
    save();
  }
  deco = null;
  decoMsg('Arraste para mudar de lugar. Toque numa árvore ou pedra para retirar. Arraste o chão para olhar o mapa.');
}
function drawDeco() {
  if (!st.deco) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.13)';
  ctx.lineWidth = 0.3;
  ctx.setLineDash([]);
  ctx.beginPath();
  for (let x = 0; x <= data.map.w; x += 16) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, data.map.h);
  }
  for (let y = 0; y <= data.map.h; y += 16) {
    ctx.moveTo(0, y);
    ctx.lineTo(data.map.w, y);
  }
  ctx.stroke();
  ctx.lineWidth = 0.5;
  for (const o of [...decals, ...objs.filter((o) => !o.hidden), ...plots]) {
    const mv = canMove(o),
      rm = !mv && canRemove(o);
    if (!mv && !rm) continue;
    const [x0, y0, x1, y1] = o.decal ? [o.x, o.y, o.x + o.w, o.base] : fpOf(o);
    const act = deco && (deco.o === o || deco.rm === o);
    ctx.strokeStyle = act
      ? deco.o && deco.moved && !deco.ok
        ? '#ff5a4a'
        : '#ffd66b'
      : mv
        ? 'rgba(255,255,255,.55)'
        : 'rgba(255,150,80,.45)';
    ctx.setLineDash(act ? [] : [1.5, 1.5]);
    ctx.lineWidth = act ? 0.9 : 0.5;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
  ctx.restore();
}
// itens comprados que trocam o desenho de um objeto que já existe
const EXT_SWAP = { nest: 'cama', ball: 'bola2' };
function initFund() {
  if (!imgs.fund) return;
  for (const [k, x, b] of FUND_POS) {
    const m = FUND[k];
    const o = {
      id: 'f_' + k,
      tag: k,
      src: 'fund',
      shop: 'fund',
      x,
      y: b - m.h,
      w: m.w,
      h: m.h,
      base: b,
      hx: m.hx,
      hy: m.hy,
      hw: m.hw,
      hh: m.hh,
    };
    objs.push(o);
    setBlock(o, '0');
  }
}
