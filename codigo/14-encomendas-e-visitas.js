// ===== QUADRO DE ENCOMENDAS (22/12 18:36, pedido dela): 3 pedidos por dia, cada um com no máximo 3 itens; paga 20% a mais do que vender separado.
const ENC_CLIENTES = [
  'Dona Coruja',
  'Seu Sapo',
  'Tia Capivara',
  'Vizinho Tatu',
  'Dona Ovelha',
  'Seu Texugo',
  'Dona Galinha',
  'Mestre Castor',
];
const ENC_BONUS = 1.2;
function encPool() {
  const p = [
    ['lettuce', 5],
    ['carrot', 5],
    ['beet', 4],
    ['potato', 3],
    ['strawberry', 3],
    ['tomato', 2],
    ['corn', 2],
    ['pumpkin', 1],
    ['fish', 4],
    ['ore_cu', 3],
    ['ore_fe', 2],
    ['ore_au', 1],
  ];
  if (eco.areas && eco.areas.pomar) p.push(['apple', 4]);
  if (eco.areas && eco.areas.leste) p.push(['berry', 3], ['mushroom', 3]);
  return p;
}
function encPick(pool, rnd) {
  let t = pool.reduce((a, b) => a + b[1], 0) * rnd();
  for (const [k, w] of pool) {
    if (t < w) return k;
    t -= w;
  }
  return pool[0][0];
}
function encNovo(seed) {
  let x = seed;
  const rnd = () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
  const pool = encPool(),
    n = 1 + Math.floor(rnd() * 3),
    its = {};
  for (let i = 0; i < n; i++) {
    const k = encPick(pool, rnd);
    if (Object.keys(its).length >= 2 && !its[k]) {
      its[Object.keys(its)[0]]++;
      continue;
    }
    its[k] = (its[k] || 0) + 1;
  }
  const base = Object.entries(its).reduce((a, [k, q]) => a + (PRICE[k] || 3) * q, 0);
  return {
    who: ENC_CLIENTES[Math.floor(rnd() * ENC_CLIENTES.length)],
    its,
    base,
    pay: Math.max(base + 1, Math.ceil(base * ENC_BONUS)),
    done: false,
  };
}
function encDia() {
  const d = dayKey();
  if (eco.enc && eco.enc.d === d) return eco.enc.list;
  let seed = 0;
  for (const c of d) seed = (seed * 31 + c.charCodeAt(0)) % 100000;
  eco.enc = { d, list: [0, 1, 2].map((i) => encNovo(seed + i * 7919)) };
  save();
  return eco.enc.list;
}
const encPode = (e) => !e.done && Object.entries(e.its).every(([k, q]) => have(k) >= q);
function openEnc() {
  renderEnc();
  document.getElementById('enc').hidden = false;
}
function renderEnc() {
  const L = encDia(),
    ic = (k) => (ICON[k] ? `<img src="${ICON[k]}" alt="">` : '');
  document.getElementById('encBody').innerHTML =
    `<p style="margin:0 0 8px;font-size:13px;color:#7a6a4a">Encomendas do dia: pagam 20% a mais do que vender no baú. Chegam encomendas novas todo dia.</p><div class="encs">${L.map(
      (e, i) => `<div class="enc${e.done ? ' done' : ''}"><div class="who">Encomenda ${'ABC'[i]}</div>
    <div class="its">${Object.entries(e.its)
      .map(
        ([k, q]) =>
          `<span class="it${have(k) < q && !e.done ? ' falta' : ''}" title="${NAME[k] || k}: você tem ${have(k)}">${ic(k)}${q}× ${NAME[k] || k}</span>`,
      )
      .join('')}</div>
    ${e.done ? '<b style="font:700 13px Inter;color:#4f8a2a">Entregue ✓</b>' : `<button class="act" data-enc="${i}" ${encPode(e) ? '' : 'disabled'} style="background:#7fb54a;color:#fff;border-color:#4f8a2a;white-space:nowrap">Entregar · ${IC2('moeda', 16)} ${e.pay}</button>`}</div>`,
    ).join('')}</div>
    <p style="margin:8px 0 0;font-size:12px;color:#7a6a4a">Vendendo separado no baú daria ${L.filter((e) => !e.done).reduce((a, e) => a + e.base, 0)} moedinhas; aqui dá ${L.filter((e) => !e.done).reduce((a, e) => a + e.pay, 0)}.</p>`;
}
document.getElementById('encX').addEventListener('click', () => (document.getElementById('enc').hidden = true));
document.getElementById('enc').addEventListener('click', (e) => {
  if (e.target.id === 'enc') {
    e.currentTarget.hidden = true;
    return;
  }
  const b = e.target.closest('[data-enc]');
  if (!b || b.disabled) return;
  const en = encDia()[+b.dataset.enc];
  if (!encPode(en)) return;
  for (const [k, q] of Object.entries(en.its)) useUp(k, q);
  en.done = true;
  eco.coins += en.pay;
  coinPop(b, en.pay);
  ecoInfo();
  save();
  renderEnc();
  toast('Encomenda entregue! +' + en.pay + ' moedinhas.');
  encDot();
  // ele vai até o quadro levar a encomenda, se não estiver ocupado
  const q = O('chest');
  if (q && pet.state === 'idle') {
    const [tx, ty] = nearestFree(cxo(q), q.base + 4);
    goTo(
      tx,
      ty,
      () => {
        act('feliz', loops('feliz', 1), 'entregou a encomenda!', 1);
        burst('heart', 2);
      },
      'levando a encomenda',
      true,
    );
  }
});
function encDot() {
  const L = eco.enc ? eco.enc.list : [];
  document.getElementById('encDot').hidden = !L.some(encPode);
  if (typeof renderVBar === 'function') renderVBar();
}
document.getElementById('encBtn').addEventListener('click', openEnc);

// ===== PRESENTINHO (22/12 18:36): 2 ou 3 por dia, um deles depois das 19h. Se o jogo estiver fechado, ele guarda e entrega quando você voltar.
// Pode ser uma flor (vai para os enfeites guardados), uma pedrinha bonita (um minério) ou umas moedinhas.
function dayFrac() {
  if (st.speed === 'real') {
    const d = new Date();
    return (d.getHours() + d.getMinutes() / 60) / 24;
  }
  return ((Date.now() / 1000) % 240) / 240;
}
function giftDia() {
  const d = dayKey();
  if (eco.gift && eco.gift.d === d) return eco.gift;
  let x = 0;
  for (const c of d) x = (x * 31 + c.charCodeAt(0)) % 100000;
  const r = () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
  const W = [
    [9, 13],
    [13, 18],
    [19, 22.5],
  ].map(([a, b]) => (a + (b - a) * r()) / 24);
  if (r() < 0.5) W.splice(r() < 0.5 ? 0 : 1, 1); // 2 ou 3 no dia; o da noite sempre fica
  const old = eco.gift && eco.gift.t.some((t, i) => !eco.gift.g[i]) ? 1 : 0; // presente de ontem que ficou guardado
  eco.gift = { d, t: W, g: W.map(() => false), guard: Math.min(1, ((eco.gift && eco.gift.guard) || 0) + old) };
  return eco.gift;
}
function giftTick() {
  const G = giftDia(),
    f = dayFrac();
  const due = G.guard > 0 || G.t.some((t, i) => !G.g[i] && f >= t);
  if (!due || pet.evo || pet.state !== 'idle' || pet.queue) return;
  if (G.guard > 0) G.guard--;
  else {
    const i = G.t.findIndex((t, i) => !G.g[i] && f >= t);
    G.g[i] = true;
  }
  const r = Math.random();
  let txt;
  if (r < 0.4) {
    const fl = ['fb_pink', 'fb_yel', 'fb_purp', 'fb_white', 'fb_red'].filter((k) => LIT[k]);
    const k = fl[Math.floor(Math.random() * fl.length)];
    eco.stock[k] = (eco.stock[k] | 0) + 1;
    txt = 'uma florzinha (' + LIT[k].name + '). Está nos enfeites guardados do Baú';
    if (suImg() && surpresa('flor', true)) {
      eco.florT = Date.now();
      setTimeout(() => toast((petName || 'Ele') + ' trouxe um presentinho pra você: ' + txt + '.'), 5000);
      ecoInfo();
      save();
      return;
    }
  } else if (r < 0.7) {
    const k = Math.random() < 0.6 ? 'ore_cu' : Math.random() < 0.75 ? 'ore_fe' : 'ore_au';
    eco.bau[k] = (eco.bau[k] || 0) + 1;
    txt = 'uma pedrinha bonita: ' + NAME[k].toLowerCase() + '! Foi pro baú';
  } else {
    const v = 5 + Math.floor(Math.random() * 8);
    eco.coins += v;
    txt = v + ' moedinhas que achou por aí';
    sfx('coin');
  }
  act('feliz', loops('feliz', 2), 'trouxe um presentinho!', 1);
  burst('heart', 4);
  wfx.push({ k: 'gift', x: pet.x, y: pet.y - 28, vy: -3, life: 2.5, delay: 0 });
  sfx('done');
  toast((petName || 'Ele') + ' trouxe um presentinho pra você: ' + txt + '.');
  ecoInfo();
  save();
}

// ===== VISITANTES (22/12 18:36): borboletas de dia, passarinhos pousando nos postes (voam quando ele chega perto), vaga-lumes à noite. Somem na chuva.
let VIS = [];
function visTick(dt) {
  beeTick(dt);
  const t = performance.now() / 1000,
    w = weather(),
    wet = w === 'fina' || w === 'forte',
    n = nightness(),
    se = season(),
    [, cx, cy] = view();
  const flowers = objs.filter(
    (o) =>
      !o.hidden &&
      !o.inv &&
      (/^fl_/.test(o.tag || '') ||
        o.tag === 'berry' ||
        o.tag === 'wbush' ||
        (o.fq && flStage(o.fq) === 3) ||
        (o.ik === 'jd_canteiro' && cantAbertas() > 0) ||
        (o.tag === 'it' && /^fb_|^fc_|girassol|roseira|vaso|cerejeira|ipe/.test(o.ik || ''))),
  );
  const want = {
    bf:
      wet || n > 0.3
        ? 0
        : (se === 'inverno' ? 1 : se === 'primavera' ? 5 : 3) +
          Math.min(
            4,
            Math.floor(
              (flObjs().filter((o) => flStage(o.fq) === 3).length +
                cantAbertas() +
                objs.filter((o) => o.ik && o.ik.startsWith('fc_')).length) /
                3,
            ),
          ),
    bird: wet || n > 0.3 ? 0 : 2,
    ff: !wet && n > 0.6 ? 14 : 0,
  };
  for (const k in want) {
    const have = VIS.filter((v) => v.k === k && !v.leave).length;
    if (have < want[k] && Math.random() < dt * (k === 'ff' ? 3 : 0.15)) VIS.push(visNew(k, cx, cy, flowers));
    if (have > want[k]) {
      const v = VIS.find((v) => v.k === k && !v.leave);
      if (v) v.leave = 1;
    }
  }
  for (const v of VIS) {
    v.age += dt;
    if (v.k === 'bf') {
      if (v.leave) {
        v.vy -= dt * 20;
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        if (v.age > 200 || v.y < cy - 200) v.dead = 1;
        continue;
      }
      if (v.rest > 0) {
        v.rest -= dt;
        if (v.rest <= 0) {
          const f = flowers.length && Math.random() < 0.7 ? flowers[Math.floor(Math.random() * flowers.length)] : null;
          v.tx = f ? cxo(f) + (Math.random() - 0.5) * 6 : cx + (Math.random() - 0.5) * 200;
          v.ty = f ? f.y + 3 : cy + (Math.random() - 0.5) * 120;
        }
        continue;
      }
      const dx = v.tx - v.x,
        dy = v.ty - v.y,
        d = Math.hypot(dx, dy);
      if (d < 2) {
        v.rest = 2 + Math.random() * 4;
        continue;
      }
      v.x += (dx / d) * 18 * dt + Math.sin(t * 3 + v.ph) * 8 * dt;
      v.y += (dy / d) * 18 * dt + Math.cos(t * 5 + v.ph) * 10 * dt;
      v.face = dx < 0 ? -1 : 1;
      if (v.age > 90) v.leave = 1;
    } else if (v.k === 'bird') {
      if (v.fly) {
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.vy -= 12 * dt;
        if (v.age - v.fly > 4) v.dead = 1;
        continue;
      }
      if (Math.hypot(pet.x - v.x, pet.y - v.y - 14) < 26 || v.leave || v.age > 40) {
        v.fly = v.age;
        v.vx = (Math.random() < 0.5 ? -1 : 1) * 40;
        v.vy = -25;
        sfx && 0;
        continue;
      }
      if (Math.random() < dt * 0.4) {
        v.face *= -1;
        v.hop = 0.25;
      }
      if (v.hop > 0) v.hop -= dt;
    } else if (v.k === 'ff') {
      v.x += Math.sin(t * 0.7 + v.ph) * 6 * dt;
      v.y += Math.cos(t * 0.9 + v.ph * 1.3) * 5 * dt;
      if (v.leave && v.age > 3) v.dead = 1;
    }
  }
  VIS = VIS.filter((v) => !v.dead);
}
function visNew(k, cx, cy, flowers) {
  const v = { k, age: 0, ph: Math.random() * 7, face: 1 };
  if (k === 'bf') {
    v.x = cx + (Math.random() < 0.5 ? -1 : 1) * 220;
    v.y = cy + (Math.random() - 0.5) * 140;
    v.tx = cx;
    v.ty = cy;
    v.rest = 0;
    v.ci = Math.floor(Math.random() * 5);
    v.c = [
      ['#f0a03c', '#7a3d10'],
      ['#ffe27a', '#8a6a10'],
      ['#ffffff', '#8a8a9a'],
      ['#7ec8f0', '#25507a'],
      ['#ff9ec4', '#8a3a5a'],
    ][Math.floor(Math.random() * 5)];
    v.vx = (Math.random() - 0.5) * 20;
    v.vy = -5;
  } else if (k === 'bird') {
    const L = objs.filter((o) => !o.hidden && o.tag === 'lamp' && !VIS.some((b) => b.k === 'bird' && b.lamp === o));
    const o = L.length ? L[Math.floor(Math.random() * L.length)] : null;
    if (!o) {
      v.dead = 1;
      return v;
    }
    v.lamp = o;
    v.x = o.x + o.w / 2;
    v.y = o.y + 1.5;
    v.hop = 0;
    v.bi = Math.floor(Math.random() * 3);
    v.pose = 0;
    v.poseT = 0;
    v.c = ['#8a5a34', '#6a7a8a', '#c86a3a'][Math.floor(Math.random() * 3)];
  } else {
    v.x = cx + (Math.random() - 0.5) * 260;
    v.y = cy + (Math.random() - 0.5) * 170;
  }
  return v;
}

// ===== 23/12 ABELHINHAS (arte do GPT: abelha.webp 80x75, linha 0 voando, linha 1 pousada; olha p/ direita). Só enfeite.
// De dia, sem chuva, com flor ABERTA (canteiro, flor colhida no mapa, flores da loja). 1-2 por vez; com colmeia vêm mais e voltam para ela.
function beeSpots() {
  const P = [],
    c = objs.find((o) => o.ik === 'jd_canteiro' && !o.hidden && !o.obra);
  if (c) {
    const C = cantD();
    C.sl.forEach((s, i) => {
      if (s && s.pl && flStage(s) === 3) {
        const [vx, vy] = cantVaga(c, i);
        P.push([vx + (Math.random() - 0.5) * 2, vy - 12]);
      }
    });
  }
  for (const o of objs)
    if (!o.hidden && !o.obra && o.tag === 'it' && /^fb_|^fc_|girassol|roseira|vaso/.test(o.ik || ''))
      P.push([o.x + o.w * (0.3 + Math.random() * 0.4), o.y + o.h * (0.25 + Math.random() * 0.2)]);
  return P;
}
const beeHive = () => objs.find((o) => o.ik === 'colmeia' && !o.hidden && !o.obra);
function beeNew(force) {
  const w = weather();
  if (!force && (nightNow() || w === 'fina' || w === 'forte')) return null;
  if (nightNow() && force) return null;
  const P = beeSpots();
  if (!P.length) return null;
  const [, cx, cy] = view(),
    h = beeHive();
  const v = {
    k: 'bee',
    age: 0,
    ph: Math.random() * 7,
    face: 1,
    stops: 3 + Math.floor(Math.random() * 3),
    rest: 0,
    hive: h || null,
  };
  if (h) {
    v.x = h.x + h.w / 2;
    v.y = h.y + h.h * 0.4;
  } else {
    v.x = cx + (Math.random() < 0.5 ? -1 : 1) * 240;
    v.y = cy - 60 + Math.random() * 80;
  }
  const t = P[Math.floor(Math.random() * P.length)];
  v.tx = t[0];
  v.ty = t[1];
  return v;
}
function beeTick(dt) {
  const wet = ['fina', 'forte'].includes(weather()),
    bees = VIS.filter((v) => v.k === 'bee'),
    h = beeHive(),
    max = h ? 2 : 1;
  if (!wet && !nightNow() && bees.length < max && Math.random() < dt / (h ? 60 : 180)) {
    const v = beeNew();
    if (v) VIS.push(v);
  }
  const t = performance.now() / 1000;
  for (const v of bees) {
    v.age += dt;
    if ((wet || nightNow()) && !v.leave) v.leave = 1;
    if (v.rest > 0) {
      v.rest -= dt;
      if (v.rest <= 0) {
        v.stops--;
        if (v.stops <= 0 || v.leave) {
          v.leave = 1;
          if (v.hive && !v.hive.hidden) {
            v.tx = v.hive.x + v.hive.w / 2;
            v.ty = v.hive.y + v.hive.h * 0.4;
          } else {
            const [, cx, cy] = view();
            v.tx = cx + (v.x < cx ? -1 : 1) * 260;
            v.ty = cy - 120;
          }
        } else {
          const P = beeSpots();
          if (!P.length) {
            v.leave = 1;
            v.rest = 0.01;
            continue;
          }
          const n = P[Math.floor(Math.random() * P.length)];
          v.tx = n[0];
          v.ty = n[1];
        }
      }
      continue;
    }
    const dx = v.tx - v.x,
      dy = v.ty - v.y,
      d = Math.hypot(dx, dy);
    if (d < 1.2) {
      if (v.leave) {
        v.dead = 1;
        continue;
      }
      v.x = v.tx;
      v.y = v.ty;
      v.rest = 3 + Math.random() * 3;
      continue;
    }
    const sp = 22;
    v.x += (dx / d) * Math.min(d, sp * dt) + Math.sin(t * 9 + v.ph) * 6 * dt;
    v.y += (dy / d) * Math.min(d, sp * dt) + Math.cos(t * 13 + v.ph) * 5 * dt;
    if (Math.abs(dx) > 0.5) v.face = dx < 0 ? -1 : 1;
    if (v.age > 120) v.leave = 1;
  }
  // ele olha para a abelhinha de vez em quando
  if (pet.state === 'idle' && Math.random() < dt * 0.3) {
    const b = VIS.find((v) => v.k === 'bee' && Math.hypot(v.x - pet.x, v.y - pet.y) < 40);
    if (b) pet.face = b.x < pet.x ? -1 : 1;
  }
}
function drawBees() {
  if (!imgs.abelha) return;
  const t = performance.now() / 1000,
    S = 6.5 / 80;
  for (const v of VIS) {
    if (v.k !== 'bee' || v.dead) continue;
    const pous = v.rest > 0,
      f = pous ? Math.floor(t * 4 + v.ph) % 6 : Math.floor(t * 16 + v.ph * 3) % 6;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(v.x, v.y);
    ctx.scale((v.face || 1) * S, S);
    ctx.drawImage(imgs.abelha, f * 80, (pous ? 1 : 0) * 75, 80, 75, -40, -71, 80, 75);
    ctx.restore();
  }
}
// 22/12 20:37 borboletas e passarinhos do GPT (visitantes/gpt): borboletas.webp 5 cores × 5 quadros (0-3 voando, 4 pousada), células 60x42;
// passaros.webp sabiá/bem-te-vi/tico-tico × 8 quadros (0-1 parado, 2 olhando, 3 bicando, 4-7 voando), células 64x58, virados para a direita, pés no fundo da célula
function drawVis() {
  const t = performance.now() / 1000;
  for (const v of VIS) {
    if (v.dead) continue;
    if (v.k === 'bf' && imgs.bfly) {
      const f = v.rest > 0 ? 4 : Math.floor(t * 14 + v.ph * 3) % 4,
        s = 8 / 60;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(imgs.bfly, f * 60, (v.ci || 0) * 42, 60, 42, v.x - 4, v.y - (42 * s) / 2, 8, 42 * s);
      ctx.restore();
      continue;
    }
    if (v.k === 'bird' && imgs.birds) {
      let f;
      if (v.fly) f = 4 + (Math.floor(t * 12) % 4);
      else {
        v.poseT -= 1 / 60;
        if (v.poseT <= 0) {
          const r = Math.random();
          v.pose = r < 0.6 ? 0 : r < 0.8 ? 2 : 3;
          v.poseT = v.pose ? 0.8 + Math.random() * 0.8 : 1 + Math.random() * 2;
        }
        f = v.pose || Math.floor(t * 1.6 + v.ph) % 2;
      }
      const s = 12 / 64,
        w = 12,
        h = 58 * s;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.translate(v.x, v.y);
      ctx.scale(v.face || 1, 1);
      ctx.drawImage(imgs.birds, f * 64, (v.bi || 0) * 58, 64, 58, -w / 2, -h, w, h);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(v.x, v.y);
    if (v.k === 'bf') {
      const f = v.rest > 0 ? 0.35 + 0.25 * Math.abs(Math.sin(t * 3 + v.ph)) : Math.abs(Math.sin(t * 16 + v.ph));
      ctx.scale(v.face, 1);
      ctx.fillStyle = v.c[0];
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sd * 1.3 * f, -0.6, 1.5 * f + 0.2, 1.2, sd * 0.5, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sd * 1 * f, 0.7, 1 * f + 0.15, 0.8, -sd * 0.4, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = v.c[1];
      ctx.fillRect(-0.25, -1.3, 0.5, 2.6);
    } else if (v.k === 'bird') {
      const hy = v.hop > 0 ? -Math.sin((v.hop / 0.25) * Math.PI) * 1.5 : 0,
        fl = v.fly ? Math.sin(t * 25) * 1.5 : 0;
      ctx.scale(v.face, 1);
      ctx.translate(0, hy);
      ctx.fillStyle = v.c;
      ctx.beginPath();
      ctx.ellipse(0, -1.6, 2.2, 1.6, 0, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(1.8, -3, 1.2, 0, 7);
      ctx.fill();
      ctx.fillRect(-3.4, -2.2, 1.6, 0.8);
      ctx.fillStyle = '#f4e3c0';
      ctx.beginPath();
      ctx.ellipse(0.6, -1, 1.2, 0.8, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#f0a03c';
      ctx.fillRect(2.9, -3.1, 0.9, 0.5);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(2, -3.4, 0.45, 0.45);
      if (v.fly) {
        ctx.fillStyle = v.c;
        ctx.beginPath();
        ctx.ellipse(-0.4, -2.4 - fl, 1.6, 0.6, -0.4, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
function drawFireflies() {
  if (!VIS.some((v) => v.k === 'ff')) return;
  const t = performance.now() / 1000;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const v of VIS) {
    if (v.k !== 'ff') continue;
    const a = Math.max(0, Math.sin(t * 2 + v.ph)) * (v.leave ? Math.max(0, 1 - v.age / 3) : Math.min(1, v.age));
    if (a < 0.05) continue;
    const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, 4);
    g.addColorStop(0, `rgba(230,255,140,${a})`);
    g.addColorStop(1, 'rgba(200,255,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(v.x, v.y, 4, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
let toastT = 0;
function toast(m) {
  const t = document.getElementById('toast');
  t.textContent = m;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), 7000);
}
