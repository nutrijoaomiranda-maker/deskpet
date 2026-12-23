// ---- 23/12 JARDIM, BANHO e PIPA (afazeres sem moeda). Números (sugestão, ajustáveis):
// flor: semente 3; broto→crescendo→botão→aberta em 1 dia de jogo (8 h por fase), só cresce regada (rega vale 1 dia); aberta fica para sempre; cheirar +10 carinho; a cada 3 abertas +1 borboleta (até 4)
// tina 80: banho ~20 s, +20 carinho e +15 energia no máximo 1 vez a cada 6 h; pipa 40 cada cor (compra 1 vez), só de dia e sem chuva, ~40 s, +15 carinho
const FLOR_SOLTA = false;
// ---- CANTEIRO DE FLORES (23/12 decisão dela): único, grátis, já no mapa, 12 vagas (6x2; 0-5 trás, 6-11 frente). Borda em CANT_TIPO (pedra por enquanto).
const CANT_TIPO = 'pedra',
  CANTJ = {
    pedra: {
      scale: 0.125,
      w: 698,
      h: 198,
      terra: [62, 32, 638, 160],
      vagas: [
        [110, 91],
        [206, 91],
        [302, 91],
        [398, 91],
        [494, 91],
        [590, 91],
        [110, 151],
        [206, 151],
        [302, 151],
        [398, 151],
        [494, 151],
        [590, 151],
      ],
    },
    madeira: {
      scale: 0.125,
      w: 703,
      h: 199,
      terra: [59, 31, 642, 156],
      vagas: [
        [108, 89],
        [205, 89],
        [302, 89],
        [399, 89],
        [496, 89],
        [593, 89],
        [108, 147],
        [205, 147],
        [302, 147],
        [399, 147],
        [496, 147],
        [593, 147],
      ],
    },
    tijolo: {
      scale: 0.125,
      w: 711,
      h: 198,
      terra: [58, 30, 648, 156],
      vagas: [
        [107, 88],
        [205, 88],
        [304, 88],
        [402, 88],
        [501, 88],
        [599, 88],
        [107, 147],
        [205, 147],
        [304, 147],
        [402, 147],
        [501, 147],
        [599, 147],
      ],
    },
  },
  FL_NOMES = {
    jf_tulipa: 'Tulipa',
    jf_margarida: 'Margarida',
    jf_lavanda: 'Lavanda',
    jf_rosa: 'Rosa',
    jf_hortensia: 'Hortênsia',
    jf_girassol: 'Girassol',
  },
  SEM_P = 3; // 23/12 14:37 ela decidiu: um canteiro único de 12 vagas (arte a caminho); flores soltas ficam desligadas
const FL_TOT = () => DAY() * 1000,
  BANHO_CD = 6 * 3600000,
  PIPA_P = 40,
  PIPAS = [
    ['vermelha', 'Pipa vermelha'],
    ['azul', 'Pipa azul'],
    ['verde', 'Pipa verde'],
    ['roxa', 'Pipa roxa'],
  ];
const isFl = (q) => q && LIT[q.k] && LIT[q.k].flor;
function flStage(q) {
  return !q.pl ? 0 : Math.min(3, Math.floor((q.g || 0) / (FL_TOT() / 3)));
}
function flDress(o, q) {
  const sc = q.sc || 1,
    cx = q.x;
  o.w = LJ[q.k][4] * sc;
  o.h = LJ[q.k][5] * sc;
  o.x = cx - o.w / 2;
  o.y = q.b - o.h;
  o.flip = !!q.fl;
  o.hx = FLC[q.k] * LJ[q.k][2];
  o.hy = flStage(q) * FLH;
  o.obra = !q.pl;
  o.fq = q;
  o.foot = [cx - 2.5, q.b - 3, cx + 2.5, q.b];
}
const flObjs = () => objs.filter((o) => o.fq && !o.hidden);
const flSede = (q) => q.pl && flStage(q) < 3 && Date.now() >= (q.w || 0) + FL_TOT();
function flTick() {
  const now = Date.now();
  for (const q of eco.items || [])
    if (isFl(q) && q.pl && flStage(q) < 3) {
      const from = Math.max(q.lt || q.pl, q.pl),
        end = (q.w || 0) + FL_TOT();
      q.g = (q.g || 0) + Math.max(0, Math.min(now, end) - from);
      q.lt = now;
    }
  for (const o of flObjs()) flDress(o, o.fq);
  for (const o of objs)
    if (o.bath && !/^jd_(banho|espuma)/.test(pet.anim || '')) {
      o.hidden = false;
      o.bath = 0;
    }
}
setInterval(() => {
  try {
    flTick();
    cantTick();
  } catch (e) {}
}, 5000);
function jdImg() {
  const f = st.forma;
  if (JD[f] && !imgs['jd_' + f] && !imgs['jd_' + f + '_ld']) {
    imgs['jd_' + f + '_ld'] = 1;
    load(f + '_jd.webp')
      .then((i) => (imgs['jd_' + f] = i))
      .catch(() => {});
  }
  return !!imgs['jd_' + f];
}
function nearObj(o, dy = 5) {
  return nearestFree(o.x + o.w / 2 + (pet.x < o.x + o.w / 2 ? -6 : 6), o.base + dy);
}
function flPlant(o) {
  const q = o.fq,
    [tx, ty] = nearObj(o, 4);
  goTo(
    tx,
    ty,
    () => {
      pet.face = tx < o.x + o.w / 2 ? 1 : -1;
      act('cavando', loops('cavando', 2), 'plantando uma flor', pet.face, () => {
        const n = Date.now();
        q.pl = n;
        q.w = n;
        q.lt = n;
        q.g = q.g || 0;
        flDress(o, q);
        dust && dust({ cx: o.x + o.w / 2, base: o.base });
        save();
      });
    },
    'indo plantar a flor',
    true,
  );
}
function flWater(o) {
  const q = o.fq,
    [tx, ty] = nearObj(o, 4);
  goTo(
    tx,
    ty,
    () => {
      pet.face = tx < o.x + o.w / 2 ? 1 : -1;
      act('cavando', loops('cavando', 1), 'regando as flores', pet.face, () => {
        q.w = Date.now();
        q.lt = Date.now();
        save();
      });
      for (let i = 0; i < 20; i++)
        wfx.push({
          k: 'drop',
          x: o.x + o.w / 2 - 3 + Math.random() * 6,
          y: o.base - 10 - Math.random() * 5,
          vy: 18 + Math.random() * 10,
          life: 0.5 + Math.random() * 0.8,
          delay: Math.random() * 1,
        });
    },
    'indo regar as flores',
    true,
  );
}
function flSniff(o) {
  if (!jdImg()) return false;
  const [tx, ty] = nearObj(o, 3);
  goTo(
    tx,
    ty,
    () => {
      pet.face = tx < o.x + o.w / 2 ? 1 : -1;
      act('jd_cheirando', loops('jd_cheirando', 2), 'cheirando a flor', pet.face, () => {
        addNeed('love', 10);
        needsUI();
        burst('heart', 1);
        save();
      });
    },
    'indo cheirar a flor',
    true,
  );
  return true;
}
function banho(o) {
  if (!jdImg() || !o) return false;
  const [tx, ty] = nearestFree(o.x + o.w / 2, o.base + 5);
  goTo(
    tx,
    ty,
    () => {
      o.hidden = true;
      o.bath = 1;
      pet.x = o.x + o.w / 2;
      pet.y = o.base - 1;
      act('jd_banho', 10, 'tomando banho', 1, () => {
        o.bath = 1;
        act('jd_espuma', 10, 'cheio de espuma', 1, () => {
          o.hidden = false;
          o.bath = 0;
          [pet.x, pet.y] = nearestFree(o.x + o.w / 2, o.base + 6);
          const ok = Date.now() - (eco.banhoT || 0) >= BANHO_CD;
          if (ok) {
            eco.banhoT = Date.now();
            addNeed('love', 20);
            addNeed('energy', 15);
            needsUI();
          }
          act(
            SU[st.forma] && imgs['su_' + st.forma] ? 'su_sacudindo' : 'feliz',
            loops(imgs['su_' + st.forma] ? 'su_sacudindo' : 'feliz', 1) + 0.15,
            ok ? 'limpinho!' : 'banho só por diversão',
            1,
          );
          burst('heart', ok ? 2 : 1);
          save();
        });
      });
    },
    'indo tomar banho',
    true,
  );
  return true;
}
const pipaOk = () => !nightNow() && !['fina', 'forte'].includes(weather());
function pipa() {
  if (!jdImg()) return false;
  const own = PIPAS.filter(([c]) => eco.pipas && eco.pipas[c]);
  if (!own.length) return false;
  if (!pipaOk()) {
    toast('Pipa só de dia e sem chuva.');
    return false;
  }
  pet.pipa = (own.find(([c]) => c === eco.pipaSel) || own[Math.floor(Math.random() * own.length)])[0];
  let best = [pet.x, pet.y],
    bs = -1;
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * 6.28,
      r = 10 + Math.random() * 40,
      [x, y] = nearestFree(pet.x + Math.cos(a) * r, pet.y + Math.sin(a) * r * 0.6);
    let sc = 0;
    for (let dx = -28; dx <= 28; dx += 7) for (let dy = -18; dy <= 8; dy += 4) if (free(x + dx, y + dy)) sc++;
    if (sc > bs) {
      bs = sc;
      best = [x, y];
    }
  }
  goTo(
    best[0],
    best[1],
    () => {
      act('jd_pipa', 40, 'soltando pipa', 1, () => {
        addNeed('love', 15);
        needsUI();
        burst('heart', 2);
        save();
      });
    },
    'procurando um lugar aberto',
    true,
  );
  return true;
}
function drawKite(a, i, sc) {
  const J = JD[st.forma];
  if (!J || !imgs.jdit) return;
  const m = JDIT['pipa_' + pet.pipa] || JDIT.pipa_vermelha,
    c = J.carretel[i % J.carretel.length],
    k = sc * (a.ho || 1),
    t = performance.now() / 1000;
  const rx = pet.x + pet.face * c[0] * k,
    ry = pet.y - pet.arc + c[1] * k,
    kx = pet.x + pet.face * (24 + Math.sin(t * 0.9) * 3),
    ky = pet.y - 40 + Math.cos(t * 1.3) * 2.5,
    kw = 9.6,
    kh = (kw * m[3]) / m[2],
    ay = ky - kh * 0.5 + kh * 0.27;
  ctx.save();
  ctx.strokeStyle = 'rgba(250,250,240,.85)';
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.quadraticCurveTo((rx + kx) / 2 + pet.face * 4, (ry + ay) / 2 + 9, kx, ay);
  ctx.stroke();
  ctx.translate(kx, ky);
  ctx.rotate(Math.sin(t * 1.7) * 0.12);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(imgs.jdit, m[0], m[1], m[2], m[3], -kw / 2, -kh / 2, kw, kh);
  ctx.restore();
}
function pipaCards() {
  return PIPAS.map(([c, n]) => {
    const own = eco.pipas && eco.pipas[c];
    return `<div class="card">${own ? '<span class="qt">tem</span>' : ''}<img src="${jdThumb('pipa_' + c)}" alt=""><div class="nm">${n}</div><div style="font-size:11px;color:#7a6a4a">Soltar pipa fica no Mais</div><div class="bt">${own ? '' : `<button class="go" data-s="pipa" data-k="${c}" ${eco.coins < PIPA_P ? 'disabled' : ''}>${IC2('moeda', 16)} ${PIPA_P}</button>`}</div></div>`;
  }).join('');
}
const JTH = {};
function jdThumb(k) {
  if (JTH[k]) return JTH[k];
  if (!imgs.jdit) return '';
  const m = JDIT[k],
    c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    sc = Math.min(60 / m[2], 60 / m[3]);
  x.drawImage(imgs.jdit, m[0], m[1], m[2], m[3], 32 - (m[2] * sc) / 2, 32 - (m[3] * sc) / 2, m[2] * sc, m[3] * sc);
  return (JTH[k] = c.toDataURL());
}
function pipaBuy(c) {
  if (!eco.pipas) eco.pipas = {};
  if (eco.pipas[c] || eco.coins < PIPA_P) return;
  eco.coins -= PIPA_P;
  eco.pipas[c] = 1;
  eco.pipaSel = c;
  ecoInfo();
  save();
  toast('Pipa comprada! Para soltar: Mais › Soltar pipa.');
  renderVBar();
}
function jdAuto() {
  if (cantPend() >= 0 && cantPlant()) return true;
  if (cantSede() && Math.random() < 0.5 && cantWater()) return true;
  {
    const ab = cantD()
      .sl.map((s, i) => (s && flStage(s) === 3 ? i : -1))
      .filter((i) => i >= 0);
    if (ab.length && Math.random() < 0.03 && cantSniff(ab[Math.floor(Math.random() * ab.length)])) return true;
  }
  {
    const pf = objs.filter((o) => o.ik && o.ik.startsWith('fc_') && !o.hidden);
    if (pf.length && Math.random() < 0.02 && objSniff(pf[Math.floor(Math.random() * pf.length)])) return true;
  }
  const F = flObjs();
  const un = F.find((o) => !o.fq.pl);
  if (un) {
    flPlant(un);
    return true;
  }
  const se = F.find((o) => flSede(o.fq));
  if (se && Math.random() < 0.5) {
    flWater(se);
    return true;
  }
  const ab = F.filter((o) => flStage(o.fq) === 3);
  if (ab.length && Math.random() < 0.03 && flSniff(ab[Math.floor(Math.random() * ab.length)])) return true;
  const tn = objs.find((o) => o.ik === 'jd_tina' && !o.obra && !o.hidden);
  if (tn && Date.now() - (eco.banhoT || 0) >= BANHO_CD && Math.random() < 0.02 && banho(tn)) return true;
  if (eco.pipas && Object.keys(eco.pipas).length && pipaOk() && Math.random() < 0.012 && pipa()) return true;
  return false;
}

const cantObj = () => objs.find((o) => o.ik === 'jd_canteiro' && !o.hidden);
function cantD() {
  if (!eco.cant) eco.cant = { sl: Array(12).fill(null), w: 0 };
  return eco.cant;
}
function cantVaga(o, i) {
  const c = CANTJ[CANT_TIPO],
    v = c.vagas[i],
    k = o.w / c.w;
  return [o.x + v[0] * k, o.y + (v[1] * o.h) / c.h];
}
// lugar do canteiro: perto da casa, com 2 tiles (32 px) livres em volta e fora da frente da porta. Save antigo: só sai do lugar se ainda está no lugar automático (ou apertado, versão de 23/12 14:43); flores vão junto (ficam em eco.cant).
function cantGap(o) {
  const dry = (x, y) =>
    x > 0 && y > 0 && x < data.map.w && y < data.map.h && !wetCell(Math.floor(y / 4), Math.floor(x / 4));
  const A = [o.x, o.y, o.x + o.w, o.base];
  let g = 99;
  for (let p of [...objs, ...plots]) {
    if (p === o || p.decal || p.hidden || p.flat) continue;
    let P = p;
    if (p.tag === 'house1') {
      const m = CASA[(casaL || 1) - 1];
      P = { x: CASA_X - m[4] / 2, y: CASA_BASE - m[5], w: m[4], base: CASA_BASE };
    }
    p = P;
    const ph = p.base - p.y;
    if (!(p.w * ph >= 180) || /^(tallgrass|fern|pebbles|rock_crack)$/.test(p.tag || '')) continue;
    const dx = Math.max(0, p.x - A[2], A[0] - (p.x + p.w)),
      dy = Math.max(0, p.y - A[3], A[1] - p.base);
    g = Math.min(g, Math.max(dx, dy));
    if (g <= 0) return 0;
  }
  for (let m = 8; m <= 32; m += 8) {
    let ok = true;
    for (let x = A[0] - m; x <= A[2] + m && ok; x += 8) ok = dry(x, A[1] - m) && dry(x, A[3] + m);
    for (let y = A[1] - m; y <= A[3] + m && ok; y += 8) ok = dry(A[0] - m, y) && dry(A[2] + m, y);
    if (!ok) {
      g = Math.min(g, m - 8);
      break;
    }
  }
  return g;
}
const cantPorta = (o) => {
  const dx = Math.abs(o.x + o.w / 2 - CASA_X),
    dy = o.y - CASA_BASE;
  return dx < o.w / 2 + 28 && dy > -8 && dy < 70;
};
const cantRoomy = (o, m) => !cantPorta(o) && cantGap(o) >= m;
function cantEnsure() {
  const ex = objs.find((o) => o.ik === 'jd_canteiro');
  cantD();
  if (ex) {
    const q = eco.items.find((i) => i.k === 'jd_canteiro');
    if (eco.cantV2 || !q) return;
    eco.cantV2 = 1;
    const auto = q.ax != null ? q.x === q.ax && q.b === q.ab : !cantRoomy(ex, 32);
    if (!auto) {
      save();
      return;
    }
    objs = objs.filter((o) => o !== ex);
    blk(ex, '1');
    eco.items = eco.items.filter((i) => i !== q);
  } else eco.cantV2 = 1;
  let best = null,
    bs = -1e9;
  const q = { id: 'i' + ((eco.itemN | 0) + 1), k: 'jd_canteiro', v: 0, x: CASA_X, b: CASA_BASE + 40 };
  for (let y = 24; y < data.map.h; y += 8)
    for (let x = 24; x < data.map.w; x += 8) {
      const d = Math.hypot(x - CASA_X, (y - CASA_BASE) * 1.3);
      if (d > 320) continue;
      let [gx, gb] = gsnap(x, y);
      q.x = gx;
      q.b = gb;
      const o = mkItem(q);
      if (cantPorta(o) || !fits(o)) continue;
      if (Math.abs(pet.x - (o.x + o.w / 2)) < o.w / 2 + 4 && pet.y > o.base - o.h && pet.y < o.base + 4) continue;
      const sc = Math.min(cantGap(o), 32) * 10 - d * 0.5;
      if (sc > bs) {
        bs = sc;
        best = [gx, gb];
      }
    }
  if (!best) return false;
  q.x = best[0];
  q.b = best[1];
  const o = mkItem(q);
  q.x = o.x + o.w / 2;
  q.b = o.base;
  eco.itemN = (eco.itemN | 0) + 1;
  q.ax = q.x;
  q.ab = q.b;
  objs.push(o);
  blk(o, '0');
  eco.items.push(q);
  save();
  return true;
}
function cantTick() {
  const C = cantD(),
    now = Date.now();
  for (const s of C.sl)
    if (s && s.pl && flStage(s) < 3) {
      const from = Math.max(s.lt || s.pl, s.pl),
        end = (C.w || 0) + FL_TOT();
      s.g = (s.g || 0) + Math.max(0, Math.min(now, end) - from);
      s.lt = now;
    }
}
const cantSede = () => {
  const C = cantD();
  return C.sl.some((s) => s && s.pl && flStage(s) < 3) && Date.now() >= (C.w || 0) + FL_TOT();
};
const cantPend = () => cantD().sl.findIndex((s) => s && !s.pl);
const cantAbertas = () => cantD().sl.filter((s) => s && flStage(s) === 3).length;
function cantFront(o, i) {
  const [vx] = cantVaga(o, i);
  return nearestFree(vx, o.base + 5);
}
// 23/12 pedido dela: ele CAVA EM CIMA da vaga (pés na linha da vaga). Entra pela frente, vai de vaga em vaga na fila e sai para o ponto livre mais próximo.
function walkTo(x, y, then, label) {
  pet.walkAs = null;
  fishing = null;
  pet.path = [[x, y]];
  pet.state = 'walk';
  pet.after = then || null;
  pet.over = null;
  pet.run = false;
  say(label || 'andando');
}
const cantInside = (o) => !!o && pet.x > o.x - 1 && pet.x < o.x + o.w + 1 && pet.y > o.y - 1 && pet.y < o.base + 0.5;
function cantSair(o, i) {
  const [fx, fy] = cantFront(o, i);
  walkTo(fx, fy, idle, 'saindo do canteiro');
}
function cantPlant() {
  const o = cantObj(),
    i = cantPend();
  if (!o || i < 0) return false;
  window._cantGo = Date.now();
  const [vx, vy] = cantVaga(o, i);
  const dig = () => {
    act(
      'cavando',
      loops('cavando', 2),
      'plantando ' + (FL_NOMES[cantD().sl[i].k] || 'a flor').toLowerCase(),
      pet.face,
      () => {
        const s = cantD().sl[i];
        if (s) {
          const n = Date.now();
          s.pl = n;
          s.lt = n;
          s.g = 0;
          cantD().w = n;
        }
        save();
        if (potMode === 'cant' && !document.getElementById('pot').hidden) renderCant();
        window._cantGo = 0;
        const nx = cantPend();
        if (nx >= 0) {
          window._cantGo = Date.now();
          setTimeout(() => {
            if (pet.state !== 'act') cantPlant();
          }, 250);
        } else cantSair(o, i);
      },
    );
    dust({ cx: vx, base: vy });
  };
  if (cantInside(o)) walkTo(vx, vy + 0.4, dig, 'indo para a próxima vaga');
  else {
    const [fx, fy] = cantFront(o, i);
    goTo(fx, fy, dig, 'indo plantar a flor', true);
    pet.path.push([vx, vy + 0.4]);
  }
  return true;
}
function cantWater() {
  const o = cantObj();
  if (!o) return false;
  const [tx, ty] = nearestFree(o.x + o.w / 2, o.base + 5);
  goTo(
    tx,
    ty,
    () => {
      pet.face = 1;
      act('cavando', loops('cavando', 1), 'regando o canteiro', 1, () => {
        cantTick();
        cantD().w = Date.now();
        save();
      });
      for (let i = 0; i < 34; i++) {
        const [vx, vy] = cantVaga(o, Math.floor(Math.random() * 12));
        wfx.push({
          k: 'drop',
          x: vx - 3 + Math.random() * 6,
          y: vy - 10 - Math.random() * 5,
          vy: 18 + Math.random() * 10,
          life: 0.5 + Math.random() * 0.8,
          delay: Math.random() * 1.2,
        });
      }
    },
    'indo regar o canteiro',
    true,
  );
  return true;
}
function cantSniff(i) {
  const o = cantObj();
  if (!o || !jdImg()) return false;
  const [tx, ty] = cantFront(o, i);
  goTo(
    tx,
    ty,
    () => {
      pet.face = 1;
      act(
        'jd_cheirando',
        loops('jd_cheirando', 2),
        'cheirando a ' + (FL_NOMES[cantD().sl[i].k] || 'flor').toLowerCase(),
        1,
        () => {
          addNeed('love', 10);
          needsUI();
          burst('heart', 1);
          save();
        },
      );
    },
    'indo cheirar a flor',
    true,
  );
  return true;
}
function drawCant(o, pass) {
  if (!imgs.flores2) return;
  const C = cantD(),
    c = CANTJ[CANT_TIPO],
    k = o.w / c.w,
    kh = o.h / c.h,
    t = c.terra,
    dentro = cantInside(o);
  if (!pass && Date.now() < (C.w || 0) + FL_TOT() && C.sl.some((s) => s && s.pl)) {
    ctx.fillStyle = 'rgba(45,22,6,.2)';
    ctx.fillRect(o.x + t[0] * k, o.y + t[1] * kh, (t[2] - t[0]) * k, (t[3] - t[1]) * kh);
  }
  for (let i = 0; i < 12; i++) {
    const s = C.sl[i];
    if (!s) continue;
    const [vx, vy] = cantVaga(o, i);
    if (dentro && vy > pet.y + 0.2 !== !!pass) continue;
    if (!dentro && pass) continue;
    const st_ = flStage(s),
      fw = FLH * 0 + 112,
      sc = 0.125,
      fl = (i * 7 + FLC[s.k]) % 3 === 0;
    ctx.save();
    if (!s.pl) ctx.globalAlpha = 0.45;
    ctx.translate(vx, vy);
    ctx.scale(fl ? -sc : sc, sc);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgs.flores2, FLC[s.k] * 112, st_ * FLH, 112, FLH, -56, -139, 112, FLH);
    ctx.restore();
  }
}
{
  const _d = drawObj;
  drawObj = function (o) {
    _d(o);
    if (o.ik === 'jd_canteiro' && !o.obra) drawCant(o);
  };
}
// escolher sementes: toque numa vaga (a mais próxima do toque); dá para trocar uma flor por outra
let cantSel = 0;
const SAQ = {
  tulipa: [0, 0, 128, 128],
  margarida: [128, 0, 128, 128],
  lavanda: [256, 0, 128, 128],
  rosa: [0, 128, 128, 128],
  hortensia: [128, 128, 128, 128],
  girassol: [256, 128, 128, 128],
};
const SEMI = {},
  FLI = {};
function flIcon(k) {
  if (FLI[k]) return FLI[k];
  const c = document.createElement('canvas');
  c.width = c.height = 56;
  const x = c.getContext('2d');
  if (!imgs.flores2) return '';
  x.drawImage(imgs.flores2, FLC[k] * 112, 3 * FLH, 112, FLH, 28 - 22, 2, 44, (44 * FLH) / 112);
  return (FLI[k] = c.toDataURL());
}
function semIcon(k) {
  if (SEMI[k]) return SEMI[k];
  const c = document.createElement('canvas');
  c.width = c.height = 56;
  const x = c.getContext('2d'),
    m = SAQ[k.slice(3)];
  if (imgs.saq && m) {
    x.drawImage(imgs.saq, m[0], m[1], m[2], m[3], 0, 0, 56, 56);
    return (SEMI[k] = c.toDataURL());
  }
  if (imgs.flores2) x.drawImage(imgs.flores2, FLC[k] * 112, 3 * FLH, 112, FLH, 28 - 22, 2, 44, (44 * FLH) / 112);
  return c.toDataURL();
}
function openCant(i) {
  cantSel =
    i == null
      ? Math.max(
          0,
          cantD().sl.findIndex((s) => !s),
        )
      : i;
  renderCant();
  document.getElementById('potT').textContent = 'Canteiro de flores';
  document.getElementById('pot').hidden = false;
  potMode = 'cant';
}
function renderCant() {
  const C = cantD(),
    brinde = eco.semBrinde > 0,
    cur = C.sl[cantSel],
    FS = ['broto', 'crescendo', 'botão', 'aberta'];
  const grid = `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:0 0 10px">${C.sl.map((s, i) => `<button class="act" data-c="vaga" data-i="${i}" style="height:44px;padding:0;${i === cantSel ? 'outline:3px solid #ffd23f;' : ''}background:${s ? '#f3e6c8' : '#e6d8b8'}" title="Vaga ${i + 1}">${s ? `<img src="${flIcon(s.k)}" style="width:30px;height:30px;${s.pl ? '' : 'opacity:.5'}" alt="">` : '+'}</button>`).join('')}</div>`;
  const info = cur
    ? `<p style="margin:0 0 8px;font-size:13px">${FL_NOMES[cur.k]}: ${cur.pl ? FS[flStage(cur)] + '. Escolha outra semente para trocar.' : 'na fila, esperando ele plantar. Escolha outra semente para trocar, ou <button class="act" data-c="cancel" style="font-size:12px;padding:2px 8px">Cancelar (devolve)</button>'}</p>`
    : `<p style="margin:0 0 8px;font-size:13px">Vaga vazia. Escolha a semente${brinde ? ' (a primeira é de brinde)' : ''}:</p>`;
  document.getElementById('potBody').innerHTML =
    grid +
    info +
    `<div class="cards">${Object.keys(FL_NOMES)
      .map(
        (k) =>
          `<div class="card pick" data-c="sem" data-k="${k}"><img src="${semIcon(k)}" alt=""><div class="nm">${FL_NOMES[k]}</div><div style="font-size:11px">${brinde ? 'grátis' : (eco.semFl || {})[k] > 0 ? 'tem ' + eco.semFl[k] : IC2('moeda', 14) + ' ' + SEM_P}</div></div>`,
      )
      .join(
        '',
      )}</div><p style="font-size:12px;color:#7a6a4a;margin:10px 0 0">Abre em cerca de 1 dia. Ele rega o canteiro inteiro 1 vez por dia; sem rega a flor só espera, nunca morre. Flor aberta fica para sempre; toque nela para ele ir cheirar.</p>`;
}
// 23/12 pedido dela: a janela NÃO fecha ao escolher; marca a vaga, cobra/gasta e pula para a próxima vaga vazia. Ele planta em fila (eco.cant sobrevive ao recarregar).
function cantRefund(s) {
  if (!s || s.pl) return;
  if (s.br) {
    eco.semBrinde = (eco.semBrinde | 0) + 1;
    return;
  }
  eco.semFl = eco.semFl || {};
  eco.semFl[s.k] = (eco.semFl[s.k] | 0) + 1;
}
function cantPick(k) {
  const C = cantD(),
    brinde = eco.semBrinde > 0,
    tem = (eco.semFl || {})[k] > 0,
    old = C.sl[cantSel];
  if (old && !old.pl && old.k === k) return;
  if (!brinde && !tem && eco.coins < SEM_P) {
    toast('Faltam moedas para a semente.');
    return;
  }
  const novo = { k, pl: 0 };
  if (brinde) {
    eco.semBrinde--;
    novo.br = 1;
  } else if (tem) {
    eco.semFl[k]--;
    if (!eco.semFl[k]) delete eco.semFl[k];
  } else eco.coins -= SEM_P;
  cantRefund(old);
  const ia = cantPend();
  C.sl[cantSel] = novo;
  ecoInfo();
  save();
  const nx = C.sl.findIndex((s, i) => !s && i > cantSel),
    nx2 = nx >= 0 ? nx : C.sl.findIndex((s) => !s);
  let aviso = '';
  if (nx2 >= 0) cantSel = nx2;
  else aviso = 'Canteiro cheio! ';
  if (!(window._cantGo && Date.now() - window._cantGo < 60000)) {
    followPet();
    CARE = null;
    pet.chain = [];
    pet.hortaLoop = false;
    pet.queue = null;
    idle();
    cantPlant();
  }
  renderCant();
  if (aviso) toast('Canteiro cheio! Ele vai plantar tudo em fila.');
}
function cantCancel() {
  const C = cantD(),
    s = C.sl[cantSel];
  if (!s || s.pl) return;
  cantRefund(s);
  C.sl[cantSel] = null;
  ecoInfo();
  save();
  renderCant();
  toast('Cancelado: a semente voltou para você.');
}
document.getElementById('pot').addEventListener(
  'click',
  (e) => {
    if (potMode !== 'cant') return;
    const b = e.target.closest('[data-c]');
    if (!b) return;
    e.stopImmediatePropagation();
    if (b.dataset.c === 'vaga') {
      cantSel = +b.dataset.i;
      renderCant();
    } else if (b.dataset.c === 'cancel') cantCancel();
    else if (b.dataset.c === 'sem') cantPick(b.dataset.k);
  },
  true,
);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const P = document.getElementById('pot');
    if (!P.hidden) {
      P.hidden = true;
      potMode = 'cozinha';
    }
  }
});

// flor aberta do canteiro: tocar mostra Cheirar / Colher. Colher só com a pessoa; vai pro Baú (Flores colhidas), coloca no mapa na hora, sem obra; não vende, não murcha.
function cantHarvest(i) {
  const o = cantObj(),
    s = cantD().sl[i];
  if (!o || !s || flStage(s) < 3) return false;
  const [tx, ty] = cantFront(o, i);
  goTo(
    tx,
    ty,
    () => {
      pet.face = 1;
      act('cavando', loops('cavando', 1), 'colhendo a ' + FL_NOMES[s.k].toLowerCase(), 1, () => {
        const s2 = cantD().sl[i];
        if (!s2 || flStage(s2) < 3) return;
        cantD().sl[i] = null;
        const k = 'fc_' + s2.k.slice(3);
        eco.stock[k] = (eco.stock[k] | 0) + 1;
        burst('note', 2);
        sfx('plim');
        toast(FL_NOMES[s2.k] + ' colhida! Está no Baú, em Flores colhidas: dá para colocar no mapa.');
        save();
      });
    },
    'indo colher a flor',
    true,
  );
  return true;
}
function flMenu(i) {
  const o = cantObj(),
    m = document.getElementById('flMenu');
  if (!o) return;
  const [vx, vy] = cantVaga(o, i),
    [Z, cx, cy] = view();
  m.innerHTML = `<button data-f="cheirar">Cheirar</button><button data-f="colher">Colher</button>`;
  m.hidden = false;
  m.style.left = Math.max(6, Math.min(W - 150, W / 2 + (vx - cx) * Z - 70)) + 'px';
  m.style.top = Math.max(44, H / 2 + (vy - 20 - cy) * Z - 48) + 'px';
  m.onclick = (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    m.hidden = true;
    CARE = null;
    pet.chain = [];
    pet.hortaLoop = false;
    pet.queue = null;
    if (b.dataset.f === 'cheirar') cantSniff(i);
    else cantHarvest(i);
  };
}
function objSniff(o) {
  if (!jdImg()) return false;
  const [tx, ty] = nearestFree(o.x + o.w / 2 + (pet.x < o.x + o.w / 2 ? -7 : 7), o.base + 3);
  goTo(
    tx,
    ty,
    () => {
      pet.face = tx < o.x + o.w / 2 ? 1 : -1;
      act('jd_cheirando', loops('jd_cheirando', 2), 'cheirando a flor', pet.face, () => {
        addNeed('love', 10);
        needsUI();
        burst('heart', 1);
        save();
      });
    },
    'indo cheirar a flor',
    true,
  );
  return true;
}
function cantClick(mx, my) {
  const o = cantObj();
  if (!o || o.obra) return false;
  if (mx < o.x - 2 || mx > o.x + o.w + 2 || my < o.y - 20 || my > o.base + 3) return false;
  let bi = 0,
    bd = 1e9;
  for (let i = 0; i < 12; i++) {
    const [vx, vy] = cantVaga(o, i),
      d = Math.hypot(vx - mx, (vy - 4 - my) * 1.4);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  }
  const s = cantD().sl[bi];
  followPet();
  CARE = null;
  pet.chain = [];
  pet.hortaLoop = false;
  pet.queue = null;
  if (s && s.pl && flStage(s) === 3) {
    flMenu(bi);
    return true;
  }
  openCant(bi);
  return true;
}
