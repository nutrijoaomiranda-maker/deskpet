// 22/12 20:40 PROTEÇÃO DO SAVE: nada é salvo antes do save antigo ser lido (antes, trocar de aba enquanto o jogo carregava gravava um jogo zerado por cima).
// Ao abrir, uma cópia do save fica em SAVE_KEY+'_bak' (a última boa) e outra por dia (até 3 dias), para recuperar em Ajustes.
let SAVE_READY = false;
function saveBackup() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    localStorage.setItem(SAVE_KEY + '_bak', raw);
    const d = new Date().toISOString().slice(0, 10),
      k = SAVE_KEY + '_dia_' + d;
    localStorage.setItem(k, raw);
    const old = Object.keys(localStorage)
      .filter((x) => x.startsWith(SAVE_KEY + '_dia_'))
      .sort();
    while (old.length > 3) localStorage.removeItem(old.shift());
  } catch (e) {}
}
function save() {
  if (!SAVE_READY) return;
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        t: Date.now(),
        forma: SO_FILHOTE && formaReal && formaReal.slice(0, -1) === species() && formN() === 1 ? formaReal : st.forma,
        speed2: st.speed,
        seed: st.seed,
        eco,
        fishN,
        oreN,
        harvested,
        needs,
        evo,
        casaL,
        habit,
        petName,
        plots: plots.map((p) => ({ soil: p.soil, wet: p.wet, wetT: p.wetT || 0, crop: p.crop })),
        rocks: rocks.map((r) => ({ hidden: !!r.hidden, back: r.back || 0 })),
        pet: [pet.x, pet.y],
      }),
    );
    document.getElementById('saveInfo').textContent =
      'Salvo neste navegador às ' +
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) +
      '.';
  } catch (e) {}
}
function fmtAway(s) {
  const h = Math.floor(s / 3600),
    m = Math.round((s % 3600) / 60);
  return h >= 24 ? `${Math.floor(h / 24)} dia(s) e ${h % 24} h` : h ? `${h} h ${m} min` : `${m} min`;
}
// restore the saved game and fast-forward what happened while it was closed
function loadSave() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  } catch (e) {}
  if (!s || s.v !== 1) return null;
  for (const k of ['forma', 'seed']) if (s[k]) st[k] = s[k];
  if (SO_FILHOTE && st.forma) {
    formaReal = st.forma;
    st.forma = st.forma.slice(0, -1) + '1';
  }
  if (s.speed2 && !JOGADOR) st.speed = s.speed2; // 22/12 18:03: o mundo passou a ser em tempo real por padrão (saves antigos estavam no rápido)
  Object.assign(eco, s.eco || {});
  eco.bag = eco.bag || {};
  eco.bau = eco.bau || {};
  eco.envio = eco.envio || {};
  if (!Array.isArray(eco.pote)) eco.pote = Array(Math.min(BOWL_MAX, eco.bowl == null ? 3 : eco.bowl)).fill('carrot');
  delete eco.bowl;
  eco.seeds = eco.seeds || {};
  eco.built = eco.built || {};
  if (!eco.fishDay) eco.fishDay = { d: '', n: 0 };
  if (!s.eco || s.eco.plotsN == null) eco.plotsN = 4;
  setPlots();
  fishN = s.fishN | 0;
  oreN = s.oreN | 0;
  harvested = s.harvested | 0;
  if (s.plots && s.plots.length <= plots.length) s.plots.forEach((q, i) => Object.assign(plots[i], q));
  if (s.rocks && s.rocks.length === rocks.length)
    s.rocks.forEach((q, i) => {
      rocks[i].hidden = q.hidden;
      rocks[i].back = q.back;
      if (q.hidden) setBlock(rocks[i], '1');
    });
  const away = Math.max(0, (Date.now() - s.t) / 1000);
  let grew = 0;
  if (s.needs) Object.assign(needs, s.needs);
  if (s.casaL) casaL = s.casaL;
  if (s.petName) petName = s.petName;
  if (s.habit) habit = s.habit;
  if (s.evo) Object.assign(evo, s.evo);
  // while away he took care of himself: needs drop but never below 25, and a long absence means he slept
  for (const [k, , , h] of NEED_INFO) needs[k] = Math.max(Math.min(needs[k], 25), needs[k] - decay(k, h) * away);
  if (away > 6 * 3600) needs.energy = 100;
  // com o jogo fechado ele continua vivendo um pouquinho: depois de 20 min fora rega a horta 1 vez; depois de 1 h traz até 2 minérios das pedras que estiverem prontas
  const off = { ores: [], watered: 0 };
  if (away > 1200) {
    for (const p of plots)
      if (p.crop && p.crop.stage < 4 && !p.wet) {
        p.wet = true;
        p.wetT = WET_T();
        off.watered++;
      }
    if (away > 3600) {
      const c = rocks.filter((o) => !o.hidden);
      for (let i = 0; i < 2 && c.length; i++) {
        const o = c.splice(Math.floor(Math.random() * c.length), 1)[0];
        o.hidden = true;
        o.back = nextDay();
        setBlock(o, '1');
        eco.bau[o.ore] = (eco.bau[o.ore] || 0) + 1;
        oreN++;
        off.ores.push(o.ore);
      }
    }
  }
  for (const p of plots)
    if (p.crop && p.wet && p.crop.stage < 4) {
      const g = Math.min(away, p.wetT || 0);
      p.wetT = (p.wetT || 0) - g;
      if (p.wetT <= 0) p.wet = false;
      p.crop.prog += g / stageT(p.crop.kind);
      while (p.crop.prog >= 1 && p.crop.stage < 4) {
        p.crop.stage++;
        p.crop.prog -= 1;
        grew++;
      }
      if (p.crop.stage >= 4) p.crop.prog = 0;
    }
  return { away, grew, off, pos: s.pet };
}
function hortaInfo() {
  const m = plots.filter((p) => p.crop && p.crop.stage === 4).length,
    w = plots.filter(NEED.regar).length,
    f = plots.filter(NEED.plantar).length,
    g = plots.filter(NEED.arar).length;
  document.getElementById('hortaInfo').textContent =
    `Maduros: ${m} · Precisam de água: ${w} · Canteiros livres: ${f} · Sem arar: ${g} · Colhidos: ${harvested}. ${st.speed === 'real' ? 'Tempo real: alface 8 h; cenoura, beterraba, morango e batata 12 h; tomate, milho e abóbora 1 dia. A terra seca a cada 6 h, então são até 4 regas por dia.' : 'Demonstração: 1 dia da horta = 4 min (a terra seca a cada 1 min).'}`;
}
function initPlots() {
  const start = [
    ['carrot', 4, 0],
    ['beet', 2, 1],
    ['lettuce', 1, 0],
    ['tomato', 3, 1],
    ['potato', -1, 0],
    ['corn', -2, 0],
    ['pumpkin', 0, 1],
    ['strawberry', 4, 0],
  ];
  objs
    .filter((o) => CROPS.includes(o.tag))
    .forEach((o, i) => {
      const [k, sg, w] = start[i % start.length];
      plots.push({
        cx: o.x + o.w / 2,
        base: o.base,
        soil: sg === -1 ? 'grass' : 'dry',
        crop: sg >= 0 ? { kind: k, stage: sg, prog: Math.random() * 0.6 } : null,
        wet: !!w,
      });
    });
  objs = objs.filter((o) => !CROPS.includes(o.tag));
  PLOTS_ALL = plots.slice().sort((a, b) => a.base - b.base || a.cx - b.cx);
  PLOTS_ALL.forEach((p, i) => (p.id = 'p' + i));
  setPlots();
  hortaInfo();
}
let PLOTS_ALL = [];
function setPlots() {
  plots = PLOTS_ALL.slice(0, Math.min(PLOTS_ALL.length, eco.plotsN || 4));
}
function spr(k) {
  return CR.sprites[k];
}
function drawPlot(p) {
  const k = p.crop ? p.crop.kind + p.crop.stage : p.soil === 'grass' ? 'grass' : p.wet ? 'wet' : 'dry',
    a = spr(k);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (p.wet && p.crop) ctx.filter = 'brightness(.82) saturate(1.1)';
  let sx = 1;
  if (p.crop && p.crop.stage < 4 && p.wet) {
    const w = Math.sin(performance.now() / 600 + p.cx) * 0.015;
    sx = 1 + w;
  }
  ctx.drawImage(imgs.crops, a.x, a.y, a.w, a.h, p.cx - (a.ww / 2) * sx, p.base - a.wh, a.ww * sx, a.wh);
  ctx.restore();
  if (NEED.regar(p) && !p.busy) {
    const y = p.base - a.wh - 5 + Math.sin(performance.now() / 300 + p.cx) * 1;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.arc(p.cx, y, 3.2, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#3aa0e6';
    ctx.beginPath();
    ctx.moveTo(p.cx, y - 2.2);
    ctx.quadraticCurveTo(p.cx + 2, y + 0.5, p.cx, y + 1.8);
    ctx.quadraticCurveTo(p.cx - 2, y + 0.5, p.cx, y - 2.2);
    ctx.fill();
  }
  if (NEED.colher(p) && !p.busy) {
    const t = performance.now() / 400 + p.cx;
    ctx.fillStyle = `rgba(255,240,140,${0.5 + 0.5 * Math.sin(t)})`;
    ctx.fillRect(p.cx + 5, p.base - a.wh + 2, 1.2, 1.2);
    ctx.fillRect(p.cx - 6, p.base - a.wh + 5, 1, 1);
  }
}
function drawWfx() {
  for (const f of wfx) {
    if (f.delay > 0) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.5));
    if (f.k === 'drop') {
      ctx.fillStyle = '#5bb8ff';
      ctx.fillRect(f.x, f.y, 1, 2.4);
    } else if (f.k === 'steam') {
      const u = 1 - f.life / 1.6;
      ctx.globalAlpha = 0.45 * (1 - u);
      ctx.fillStyle = '#f4f1ea';
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(u * 6) * 1.5, f.y, 1 + u * 2.5, 0, 7);
      ctx.fill();
    } else if (f.k === 'seed') {
      ctx.fillStyle = '#d9b26a';
      ctx.fillRect(f.x, f.y, 1.1, 1.1);
    } else if (f.k === 'dust') {
      ctx.fillStyle = '#8a5a32';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 1, 0, 7);
      ctx.fill();
    } else if (f.k === 'ring') {
      ctx.strokeStyle = 'rgba(230,245,255,.85)';
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.r, f.r * 0.4, 0, 0, 7);
      ctx.stroke();
    } else if (f.k === 'fly') {
      const u = f.u,
        x = f.x0 + (f.x1 - f.x0) * u,
        y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 22;
      drawFish(x, y, f.x1 < f.x0 ? -1 : 1, u * 9);
    } else if (f.k === 'spark') {
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(f.x, f.y, 0.7, 0.7);
    } else if (f.k === 'gift') {
      if (imgs.ic2) {
        const c = ICO2.presente;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(imgs.ic2, c[0] * 128, c[1] * 128, 128, 128, f.x - 6, f.y - 9, 12, 12);
      } else {
        ctx.font = '9px serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎁', f.x, f.y);
      }
    } else if (f.k === 'leaf') {
      const sw = Math.sin(performance.now() / 400 + f.ph);
      ctx.save();
      ctx.translate(f.x + sw * 3, f.y);
      ctx.rotate(sw * 0.9);
      ctx.fillStyle = f.c;
      ctx.fillRect(-1, -0.6, 2, 1.2);
      ctx.restore();
    } else if (f.k === 'chip') {
      ctx.fillStyle = '#7d7468';
      ctx.fillRect(f.x, f.y, 1, 1);
    } else if (f.k === 'ore') {
      ctx.fillStyle = f.c;
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.moveTo(f.x - 2, f.y);
      ctx.lineTo(f.x - 1, f.y - 2);
      ctx.lineTo(f.x + 1.5, f.y - 2.2);
      ctx.lineTo(f.x + 2.2, f.y);
      ctx.lineTo(f.x, f.y + 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.fillRect(f.x - 0.6, f.y - 1.5, 0.6, 0.6);
    } else if (f.k === 'icon_h') {
      ctx.fillStyle = '#ec6f95';
      heart(f.x, f.y, 2.4);
    } else if (f.k === 'icon') {
      const a = spr(f.s);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(imgs.crops, a.x, a.y, a.w, a.h, f.x - a.ww / 2, f.y - a.wh, a.ww, a.wh);
    }
  }
  ctx.globalAlpha = 1;
}
function updateFarm(dt) {
  for (const p of plots)
    if (p.crop && p.wet && p.crop.stage < 4) {
      p.crop.prog += dt / (p.crop.tut ? 60 : stageT(p.crop.kind));
      if (p.wetT == null) p.wetT = WET_T();
      p.wetT -= dt;
      if (p.wetT <= 0) {
        p.wet = false;
        hortaInfo();
        notify('sede', 'as plantas estão com sede', 180);
      }
      if (p.crop.prog >= 1) {
        p.crop.stage++;
        p.crop.prog = 0;
        hortaInfo();
        if (p.crop.stage === 4) {
          p.wet = false;
          if (p.crop.tut && eco.tut && eco.tut.step === 1) {
            eco.tut.step = 2;
            wishNext = 0;
            tutTip(null, '<b>Ficou pronta!</b> Toque no balão dele ou em Horta para colher.');
          }
          notify('pronta', 'a horta tá pronta!');
        }
      }
    }
  for (const f of wfx) {
    if (f.delay > 0) {
      f.delay -= dt;
      continue;
    }
    if (f.k === 'fly') {
      f.u += dt / f.T;
      if (f.u >= 1) {
        f.life = 0;
        const b = O('pesca');
        if (b) ripple({ x: f.x1, y: f.y1 }, 1);
      }
      continue;
    }
    if (f.k === 'ring') f.r += dt * 5;
    if (f.vx) f.x += f.vx * dt;
    if (f.g) f.vy += f.g * dt;
    f.y += f.vy * dt;
    f.life -= dt;
    if (f.k === 'icon') f.vy *= 0.96;
  }
  wfx = wfx.filter((f) => f.life > 0);
}
let needT = 0;
function nightNow() {
  if (st.hora === 'noite') return true;
  if (st.hora !== 'agora') return false;
  const h = new Date().getHours();
  return h >= 22 || h < 7;
}
function autonomous() {
  if (HAM.length && obraHammer()) return;
  if (jdAuto()) return;
  {
    const w = weather(),
      h = new Date().getHours(),
      su = suN();
    if (
      !nightNow() &&
      h >= 9 &&
      h < 17 &&
      w === 'sol' &&
      season() !== 'inverno' &&
      su.b !== su.d &&
      Math.random() < 0.04 &&
      surpresa('borboleta')
    ) {
      su.b = su.d;
      return;
    }
    if ((!eco.florT || Date.now() - eco.florT > 2 * 86400000) && Math.random() < 0.03 && surpresa('flor')) {
      eco.florT = Date.now();
      const fl = ['fb_pink', 'fb_yel', 'fb_purp', 'fb_white', 'fb_red'].filter((k) => LIT[k]);
      const k = fl[Math.floor(Math.random() * fl.length)];
      if (k) {
        eco.stock[k] = (eco.stock[k] | 0) + 1;
        setTimeout(
          () =>
            toast(
              (petName || 'Ele') + ' trouxe uma florzinha (' + LIT[k].name + '). Está nos enfeites guardados do Baú.',
            ),
          5000,
        );
      }
      return;
    }
  }
  if (eco.farmDay !== dayKey() && (farmReady('g') || farmReady('v')) && Math.random() < 0.5) return ORD.recolher();
  if (needs.energy < 25 || (nightNow() && Math.random() < 0.6)) return ORD.dormir();
  // 23/12 (pedido dela): com fome (<50) ele cuida de comer. Se tem comida guardada, come; se não tem, vai buscar: fruta madura → canteiro maduro → planta/rega (se tiver semente). Sem nenhuma fonte, avisa o que falta.
  if (querComer()) {
    if (!temBerry() && berryMadura()) return ORD.frutas();
    const temComida = eco.pote.length > 0 || hasAuto(eco.bag) || hasAuto(eco.bau);
    if (temComida) return ORD.comer();
    if (fruitObjs.some((o) => !o.hidden && fruitReady(o))) return ORD.frutas();
    const sem = Object.values(eco.seeds).some((n) => n > 0);
    if (pickPlot('colher') || pickPlot('regar') || (sem && pickPlot('plantar')) || (sem && pickPlot('arar')))
      return ORD.horta();
    notify(
      'semcomida',
      sem
        ? 'estou com fome… a horta ainda está crescendo'
        : 'estou com fome e não tem comida: compre sementes no Baú ou me mande pescar',
      1800,
    );
  }
  {
    const est =
      eco.pote.length +
      Object.keys(eco.bag).reduce((a, k) => a + (FOOD(k) && autoRank(k) != null ? eco.bag[k] : 0), 0) +
      Object.keys(eco.bau).reduce((a, k) => a + (FOOD(k) && autoRank(k) != null ? eco.bau[k] : 0), 0); // 23/12 pouca comida guardada (<5): colhe fruta madura antes de ficar com fome
    if (est < 5 && Math.random() < 0.6 && fruitObjs.some((o) => !o.hidden && fruitReady(o))) return ORD.frutas();
  }
  if (Object.values(eco.bag).reduce((a, b) => a + b, 0) >= 5 && Math.random() < 0.6) return ORD.guardar();
  if (needs.love < 30 && Math.random() < 0.5) {
    act('triste', loops('triste', 1), 'queria um carinho…');
    for (let i = 0; i < 2; i++)
      wfx.push({ k: 'icon_h', x: pet.x + 4, y: pet.y - 26, vy: -4, life: 1.6, delay: i * 0.6 });
    return;
  }
  if (Math.random() < 0.5) {
    for (let k = 0; k < 40; k++) {
      const x = 40 + Math.random() * 560,
        y = 40 + Math.random() * 380;
      if (free(x, y) && Math.hypot(x - pet.x, y - pet.y) < 200) return goTo(x, y, idle, 'passeando');
    }
  }
  const lazy = persona() && persona()[0] === 'Preguiçoso';
  if (lazy && Math.random() < 0.5) {
    pet.timer = 6 + Math.random() * 6;
    return Math.random() < 0.4 ? ORD.dormir() : undefined;
  }
  if (Math.random() < 0.4 && hoGo()) return;
  ORD[routinePick()]();
}
let obT = 0;
function update(dt) {
  if (pet.state === 'act' && pet.anim && /^(ho|su|jd)_/.test(pet.anim) && (needs.food <= FOME_SO || needs.energy < 25))
    pet.dur = Math.min(pet.dur, 0);
  updateClima(dt);
  visTick(dt);
  giftT -= dt;
  if (giftT <= 0) {
    giftT = 3;
    giftTick();
  }
  obT -= dt;
  if (obT <= 0) {
    obT = 1;
    obraTick();
    farmSync();
  }
  farmTick(dt);
  pet.t += dt;
  if (pet.bubble) {
    pet.bubble.t -= dt;
    if (pet.bubble.t <= 0) pet.bubble = null;
  }
  if (pet.evo) {
    const v = pet.evo;
    v.t += dt;
    if (v.t >= v.D && !v.done) {
      v.done = true;
      st.forma = v.to;
      evo.days = 0;
      evo.counted = true;
      renderUI();
      evoInfo();
      save();
      snap();
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 7,
          r = 8 + Math.random() * 16;
        wfx.push({
          k: 'spark',
          x: pet.x,
          y: pet.y - 10,
          vx: Math.cos(a) * r * 3,
          vy: Math.sin(a) * r * 3,
          g: 0,
          life: 0.8 + Math.random() * 0.6,
          delay: 0,
        });
      }
      burst('note', 4);
      toast(`${petName || 'Ele'} evoluiu para a forma ${formN()}!`);
      notify('evo', 'eu evoluí!', 1);
    }
    if (v.t >= v.D + 0.6) {
      pet.evo = null;
      pet.state = 'act';
      setAnim('feliz');
      pet.dur = loops('feliz', 2);
      pet.t = 0;
      say('evoluiu!');
    }
    updateFarm(dt);
    return;
  }
  if (pet.state === 'walk') {
    const tgt = pet.path[0];
    if (!tgt) {
      pet.run = false;
      pet.jumpOver = null;
      const f = pet.after;
      pet.after = null;
      return f ? f() : idle();
    }
    const dx = tgt[0] - pet.x,
      dy = tgt[1] - pet.y,
      d = Math.hypot(dx, dy),
      sp = (SPEED[st.forma] || 22) * WALK_K * (pet.run ? 2 : 1);
    if (d < 1) {
      pet.x = tgt[0];
      pet.y = tgt[1];
      pet.path.shift();
      return;
    }
    const nx = pet.x + (dx / d) * Math.min(d, sp * dt),
      ny = pet.y + (dy / d) * Math.min(d, sp * dt);
    if (molhado(nx, ny) && !molhado(pet.x, pet.y) && !pet.jumpOver) {
      const f = pet.path[pet.path.length - 1];
      pet.path = pet.desvio ? [] : findPath(pet.x, pet.y, f[0], f[1]);
      pet.desvio = 1;
      return;
    } // trava final: nenhum passo entra na agua
    pet.desvio = 0;
    pet.x = nx;
    pet.y = ny;
    if (pet.walkAs) setAnim(pet.walkAs);
    else if (pet.run) setAnim('correndo');
    else if (Math.abs(dx) > Math.abs(dy) * 0.8) setAnim('andando_lado');
    else setAnim(dy > 0 ? 'andando_frente' : 'andando_costas');
    if (Math.abs(dx) > 0.3) pet.face = dx > 0 ? 1 : -1;
    const h = pet.jumpOver;
    pet.arc = 0;
    pet.jumpU = null;
    if (h) {
      const s = h.x - 12,
        e = h.x + h.w + 12;
      if (pet.x > s && pet.x < e) {
        const u = (pet.x - s) / (e - s);
        pet.jumpU = u;
        pet.arc = Math.sin(u * Math.PI) * (14 + h.h * 0.6);
      }
    }
  } else if (pet.state === 'act') {
    if (pet.dive) {
      const d = pet.dive,
        u = Math.min(1, pet.t / pet.dur);
      pet.x = d.x0 + (d.x1 - d.x0) * u;
      pet.y = d.y0 + (d.y1 - d.y0) * u;
      pet.arc = Math.sin(u * Math.PI) * d.H;
    }
    if (pet.under) {
      pet.bubT -= dt;
      if (pet.bubT <= 0) {
        pet.bubT = 0.35 + Math.random() * 0.4;
        wfx.push({
          k: 'ring',
          x: pet.x + (Math.random() - 0.5) * 8,
          y: pet.y + (Math.random() - 0.5) * 3,
          r: 0.6,
          life: 0.8,
          delay: 0,
          vy: 0,
        });
      }
    }
    if (pet.anim === 'dormindo' && pet.t > A('dormindo').n / A('dormindo').fps && Math.random() < dt * 0.7)
      burst('z', 1);
    if (pet.kick && pet.t >= pet.kickAt) {
      pet.kick();
      pet.kick = null;
    }
    if (pet.t >= pet.dur) {
      const f = pet.endAct;
      pet.endAct = null;
      idle();
      f && f();
    }
  } else if (pet.state === 'idle') {
    if (pet.queue) {
      const q = pet.queue;
      pet.queue = null;
      ORD[q]();
    } else if (pet.chain && pet.chain.length) ORD[pet.chain.shift()]();
    else if (pet.hortaLoop) ORD.horta();
    else if (CARE && careNext()) {
    } else if (hasAuto(eco.bag) && querComer())
      ORD.comer(); // 23/12 com fome: come o que acabou de pegar antes de guardar
    else if (Object.keys(eco.bag).length && O('chest'))
      ORD.guardar(); // terminou a tarefa com a mochila cheia: ele mesmo leva pro baú
    else {
      pet.timer -= dt;
      if (pet.timer <= 0) autonomous();
    }
  }
  for (const f of pet.fx) {
    f.y += f.vy * dt;
    f.life -= dt;
  }
  pet.fx = pet.fx.filter((f) => f.life > 0);
  const b = O('ball');
  if (b && (b.vx || b.vy)) {
    const nx = b.x + b.vx * dt,
      ny = b.y + b.vy * dt,
      cx = nx + b.w / 2,
      by = b.base + (ny - b.y);
    if (free(cx, by)) {
      b.x = nx;
      b.base += ny - b.y;
      b.y = ny;
    } else {
      b.vx *= -0.6;
      b.vy *= -0.6;
    }
    const fr = Math.pow(0.18, dt);
    b.vx *= fr;
    b.vy *= fr;
    if (Math.hypot(b.vx, b.vy) < 3) b.vx = b.vy = 0;
  }
  updateFarm(dt);
  for (const [k, , , h] of NEED_INFO) addNeed(k, -decay(k, h) * dt);
  if (pet.anim === 'dormindo' && pet.state === 'act') addNeed('energy', 8 * dt);
  if (pet.anim === 'boneco' || pet.anim === 'correndo' || pet.anim === 'mina_bater') addNeed('energy', -0.4 * dt);
  if (pet.anim === 'bola' || pet.anim === 'feliz') addNeed('love', 0.8 * dt);
  needT -= dt;
  if (needT <= 0) {
    needT = 0.5;
    needsUI();
  }
  for (const r of rocks) {
    if (r.wob) r.wob = Math.abs(r.wob) < 0.005 ? 0 : -r.wob * 0.8;
    if (r.hidden && r.back && Date.now() >= r.back) {
      r.hidden = false;
      r.back = 0;
      r.hp = 3;
      r.crack = 0;
      setBlock(r, '0');
    }
  }
  const dm = O('dummy');
  if (dm) {
    dm.wob = pet.anim === 'boneco' && pet.state === 'act' ? Math.sin(pet.t * 14) * 0.08 : dm.wob * 0.9;
  }
}
function frameOf() {
  if (pet.jumpU != null && pet.state === 'walk' && A('pulando').clean) {
    const a = A('pulando');
    return [a, Math.min(a.n - 1, Math.floor(pet.jumpU * a.n))];
  }
  const a = A(pet.anim);
  let i = Math.floor(pet.t * a.fps * (pet.state === 'walk' && /^andando|correndo/.test(pet.anim) ? WALK_ANIM : 1));
  if (pet.fr && pet.fr[2] === pet.anim) return [a, Math.min(a.n - 1, pet.fr[0] + Math.min(pet.fr[1] - pet.fr[0], i))];
  if (pet.anim === 'dormindo' && i >= a.n) i = a.n - 2 + (Math.floor(pet.t * 1.2) % 2);
  return [a, i % a.n];
}
let W = 0,
  H = 0,
  dpr = 1;
let DPR_MAX = 1.5; // 23/12 FPS: no máximo 1,5x pixels por ponto (tela 4K desenhava 4x mais); cai sozinho para 1 se o jogo ficar lento
function resize() {
  dpr = Math.min(DPR_MAX, devicePixelRatio || 1);
  const r = stage.getBoundingClientRect();
  W = r.width;
  H = r.height;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
}
function view() {
  const Z = st.whole ? Math.min(W / data.map.w, H / data.map.h) : st.zoom,
    vw = W / Z,
    vh = H / Z;
  let cx = st.whole ? data.map.w / 2 : Math.max(vw / 2, Math.min(data.map.w - vw / 2, cam.x)),
    cy = st.whole ? data.map.h / 2 : Math.max(vh / 2, Math.min(data.map.h - vh / 2, cam.y));
  if (vw >= data.map.w) cx = data.map.w / 2;
  if (vh >= data.map.h) cy = data.map.h / 2;
  return [Z, cx, cy];
}
function drawObj(o) {
  if (o.inv) return;
  if (o.pom && imgs.pomar) {
    const m = POM[o.pom + (o.fruit && !fruitReady(o) ? '_vazia' : '')] || POM[o.pom];
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,10,.28)';
    ctx.beginPath();
    ctx.ellipse(o.tc, o.base - 1, Math.max(6, o.w * 0.3), Math.max(2, o.w * 0.08), 0, 0, 7);
    ctx.fill();
    const wob = o.shakeUntil > performance.now() ? Math.sin(performance.now() / 35) * 0.06 : 0;
    if (wob) {
      ctx.translate(o.tc, o.base);
      ctx.rotate(wob);
      ctx.translate(-o.tc, -o.base);
    }
    if (o.flip) {
      ctx.translate(2 * o.x + o.w, 0);
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.filter = 'none';
    hq(imgs.pomar, m[0], m[1], m[2], m[3], o.x, o.y, o.w, o.h, o.fog);
    ctx.restore();
    return;
  }
  if (o.fruit && FRUIT[o.fruit].alt === null && !fruitReady(o)) return;
  if (o.flo && o.lk !== 'cones') {
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,10,.28)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.base - 1, Math.max(4, o.w * 0.34), Math.max(1.6, o.w * 0.1), 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const wob = o.wob || (o.shakeUntil > performance.now() ? Math.sin(performance.now() / 35) * 0.06 : 0);
  if (wob) {
    ctx.translate(o.x + o.w / 2, o.base);
    ctx.rotate(wob);
    ctx.translate(-(o.x + o.w / 2), -o.base);
  }
  if (o.casaL && imgs.casa) {
    const m = CASA[o.casaL - 1];
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgs.casa, m[0], m[1], m[2], m[3], o.x, o.y, o.w, o.h);
  } else if (o.hw) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (o.fog) ctx.filter = 'grayscale(.3) brightness(.95)';
    if (o.fruit && !fruitReady(o) && imgs.ext) {
      const m = EXT[FRUIT[o.fruit].alt];
      hq(imgs.ext, m[0], m[1], m[2], m[3], o.x, o.y, o.w, o.h, o.fog);
    } else if (o.tag === 'torch') {
      const t = EXT.torch,
        i = Math.floor((performance.now() / 1000) * 6 + o.x) % t[4];
      ctx.drawImage(imgs.ext, t[0] + i * t[2], t[1], t[2], t[3], o.x, o.y, o.w, o.h);
    } else if (EXT_SWAP[o.tag] && eco.built[EXT_SWAP[o.tag]] && imgs.ext) {
      const m = EXT[EXT_SWAP[o.tag]],
        sc = Math.min((o.w * 1.15) / m[2], (o.h * 1.3) / m[3]),
        w = m[2] * sc,
        h = m[3] * sc;
      ctx.drawImage(imgs.ext, m[0], m[1], m[2], m[3], o.x + o.w / 2 - w / 2, o.base - h, w, h);
    } else if (o.tag === 'furnace' && imgs.forno) {
      const i = Math.floor((performance.now() / 1000) * 7) % 6;
      ctx.drawImage(imgs.forno, i * 180, 0, 180, 234, o.x, o.y, o.w, o.h);
    } else if (o.tag === 'campfire' && imgs.fund) {
      const f = FUND.fire,
        i = Math.floor((performance.now() / 1000) * 7) % f.n;
      ctx.drawImage(
        imgs.fund,
        f.hx + i * f.hw,
        f.hy,
        f.hw,
        f.hh,
        o.x,
        o.y + o.h - (o.w * f.hh) / f.hw,
        o.w,
        (o.w * f.hh) / f.hw,
      );
    } else {
      if (o.flip) {
        ctx.save();
        ctx.translate(2 * o.x + o.w, 0);
        ctx.scale(-1, 1);
      }
      const sm = seasonTree(o);
      if (sm) hq(imgs.est, sm[0], sm[1], sm[2], sm[3], o.x, o.y, o.w, o.h, o.fog);
      else hq(o.src ? imgs[o.src] : imgs.hd, o.hx, o.hy, o.hw, o.hh, o.x, o.y, o.w, o.h, o.fog);
      if (o.flip) ctx.restore();
    }
  } else ctx.drawImage(imgs.obj, o.sx, o.sy, o.w, o.h, Math.round(o.x), Math.round(o.y), o.w, o.h);
  if (o.crack) {
    ctx.strokeStyle = 'rgba(30,22,18,.85)';
    ctx.lineWidth = 0.45;
    const cx = o.x + o.w * 0.5,
      cy = o.y + o.h * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 2, cy + 3);
    ctx.lineTo(cx, cy + 6);
    if (o.crack > 1) {
      ctx.moveTo(cx - 2, cy + 3);
      ctx.lineTo(cx - 6, cy + 5);
      ctx.moveTo(cx, cy + 1);
      ctx.lineTo(cx + 4, cy + 3);
      ctx.lineTo(cx + 5, cy + 7);
    }
    ctx.stroke();
  }
  ctx.restore();
}
// living fire under the pot: flickering tongues over the drawn flames, sparks and steam (the sprite itself is still)

// peixe do GPT (peixe.webp): 0 parado (ícone), 1 e 2 se debatendo, 3 pulando com gotas
const PX = [
  [0, 0, 150, 81],
  [152, 0, 160, 93],
  [314, 0, 156, 96],
  [472, 0, 149, 124],
];
function drawFishImg(i, x, y, d, L, rot) {
  const m = PX[i],
    s = L / PX[0][2];
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(d, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgs.peixe, m[0], m[1], m[2], m[3], (-m[2] * s) / 2, (-m[3] * s) / 2, m[2] * s, m[3] * s);
  ctx.restore();
}
// peixinho que pula no lago de vez em quando
let lakeJump = null,
  lakeJumpNext = performance.now() / 1000 + 5;
function drawLakeJump() {
  if (!imgs.peixe || !WATER || !WATER.length) return;
  const t = performance.now() / 1000;
  if (!lakeJump && t > lakeJumpNext) {
    const p = WATER[Math.floor(Math.random() * WATER.length)];
    lakeJump = { x: p[0], y: p[1], t0: t, d: Math.random() < 0.5 ? 1 : -1 };
    ripple({ x: p[0], y: p[1] }, 2);
  }
  if (!lakeJump) return;
  const u = (t - lakeJump.t0) / 1;
  if (u >= 1) {
    ripple({ x: lakeJump.x + lakeJump.d * 10, y: lakeJump.y }, 2);
    lakeJump = null;
    lakeJumpNext = t + 7 + Math.random() * 10;
    return;
  }
  drawFishImg(
    3,
    lakeJump.x + lakeJump.d * 10 * u,
    lakeJump.y - Math.sin(u * Math.PI) * 11,
    lakeJump.d,
    9,
    (u - 0.5) * 1.1,
  );
}
function drawFish(x, y, d, spin) {
  if (imgs.peixe) return drawFishImg(Math.sin(spin) > 0 ? 1 : 2, x, y, d, 10, Math.sin(spin * 0.5) * 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(spin) * 0.5);
  ctx.scale(d, 1);
  ctx.fillStyle = '#9fb8c8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6, 1.6, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(-5.6, -1.8);
  ctx.lineTo(-5.6, 1.8);
  ctx.fill();
  ctx.fillStyle = '#d8e6ee';
  ctx.beginPath();
  ctx.ellipse(0.4, 0.5, 2.6, 0.7, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#1d2630';
  ctx.fillRect(2, -0.6, 0.7, 0.7);
  ctx.restore();
}
// fishing line from the rod tip (per-frame point measured on the sprite) to the float; the float bobs and sinks on the bite
function drawLine(a, i, sc) {
  if (!fishing || !a.tips || pet.anim === 'pesca_pegou') return;
  const tp = a.tips[i],
    tx = pet.x + pet.face * tp[0] * sc,
    ty = pet.y - pet.arc + tp[1] * sc,
    now = performance.now() / 1000;
  let fx,
    fy,
    sag = 7,
    show = true;
  if (pet.anim === 'pesca_lancar') {
    const u = pet.t / pet.dur;
    if (u < 0.55) return;
    const v = (u - 0.55) / 0.45,
      T = fishing.target;
    fx = tx + (T.x - tx) * v;
    fy = ty + (T.y - ty) * v - Math.sin(v * Math.PI) * 10;
    sag = 2;
    show = v > 0.95;
  } else {
    const F = fishing.float || fishing.target;
    fx = F.x;
    fy = F.y;
    if (pet.anim === 'pesca_esperar') {
      fy += Math.sin(now * 3.1) * 0.5;
      if (pet.dur - pet.t < 0.9 && Math.random() < 0.5) fy += 0.8;
      sag = 7;
    } else {
      const u = Math.min(1, pet.t / pet.dur);
      fx = fx + (pet.x + 14 - fx) * u * 0.85;
      fy = fy + (pet.y - 2 - fy) * u * 0.85 + 1.5;
      sag = -1;
      show = u < 0.85;
      if (u > 0.6 && u < 0.95) drawFish(fx, fy - 1, -1, now * 14);
    }
  }
  ctx.strokeStyle = 'rgba(245,245,240,.8)';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo((tx + fx) / 2, Math.max(ty, fy) + sag, fx, fy);
  ctx.stroke();
  if (show) {
    ctx.fillStyle = '#e0383a';
    ctx.beginPath();
    ctx.arc(fx, fy - 0.5, 1.1, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(fx, fy - 0.5, 1.1, 0, Math.PI);
    ctx.fill();
    if (pet.anim === 'pesca_esperar' && Math.random() < 0.01) ripple({ x: fx, y: fy }, 1);
  }
}
// evolution scene: glowing white silhouette that flickers between the old and the new form, faster and faster, then a flash
function drawEvo() {
  const v = pet.evo,
    u = Math.min(1, v.t / v.D),
    now = v.t;
  const flick = Math.sin(now * now * 3.2) > 0,
    key = v.done ? v.to : u > 0.25 && flick ? v.to : v.from,
    d = data[key],
    a = d.anims.parado,
    sc = d.scale,
    fi = Math.floor(now * a.fps) % a.n;
  const glow = v.done ? Math.max(0, 1 - (v.t - v.D) / 0.6) : Math.min(1, u * 2.2);
  ctx.fillStyle = `rgba(255,250,220,${0.35 * glow})`;
  ctx.beginPath();
  ctx.ellipse(pet.x, pet.y - 10, 22 + 8 * Math.sin(now * 6), 18, 0, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(pet.x, pet.y);
  ctx.scale(pet.face * sc, sc);
  ctx.drawImage(imgs[key], fi * a.w, a.y, a.w, a.h, -a.ax, -a.ay, a.w, a.h);
  if (glow > 0) {
    ctx.globalAlpha = glow;
    ctx.filter = 'brightness(0) invert(1)';
    ctx.drawImage(imgs[key], fi * a.w, a.y, a.w, a.h, -a.ax, -a.ay, a.w, a.h);
    ctx.filter = 'none';
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  if (!v.done && Math.random() < 0.5)
    wfx.push({
      k: 'spark',
      x: pet.x + (Math.random() - 0.5) * 30,
      y: pet.y - Math.random() * 30,
      vx: 0,
      vy: -12,
      g: 0,
      life: 0.5,
      delay: 0,
    });
}
function drawPet() {
  const [a, i] = frameOf(),
    sc = SC();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (pet.arc) {
    ctx.fillStyle = 'rgba(20,20,30,.25)';
    ctx.beginPath();
    ctx.ellipse(pet.x, pet.y, 8, 2.5, 0, 0, 7);
    ctx.fill();
  }
  if (pet.evo) {
    drawEvo();
    return;
  }
  if (pet.under) {
    const t = performance.now() / 1000;
    ctx.fillStyle = 'rgba(15,45,80,.35)';
    ctx.beginPath();
    ctx.ellipse(pet.x + Math.sin(t * 1.7) * 7, pet.y + Math.cos(t * 1.3) * 2, 6, 2.2, 0, 0, 7);
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(pet.x, pet.y - pet.arc);
  ctx.scale(pet.face * sc * (a.ho || 1), sc * (a.ho || 1));
  ctx.drawImage(a.ho ? imgs[a.im || 'ho_' + st.forma] : imgs[st.forma], i * a.w, a.y, a.w, a.h, -a.ax, -a.ay, a.w, a.h);
  ctx.restore();
  if (pet.anim === 'jd_pipa') drawKite(a, i, sc);
  const top = pet.y - pet.arc - A('parado').ay * sc;
  for (const f of pet.fx) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    const x = pet.x + f.x,
      y = top + f.y + 12;
    if (f.kind === 'heart') {
      ctx.fillStyle = '#e8456b';
      heart(x, y, 3);
    } else {
      ctx.fillStyle = f.kind === 'z' ? '#fff' : '#ffd23f';
      ctx.font = 'bold 7px "Pixelify Sans",sans-serif';
      ctx.fillText(f.kind === 'z' ? 'z' : '♪', x, y);
    }
  }
  ctx.globalAlpha = 1;
  drawLine(a, i, sc);
  drawBubble();
  drawWork();
}
function draw() {
  if (WISH) placeWish();
  if (!st.deco && !st.free) {
    cam.x += (pet.x - cam.x) * 0.12;
    cam.y += (pet.y - 10 - cam.y) * 0.12;
  }
  const [Z, cx, cy] = view();
  HQ_S = dpr * Z;
  ctx.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * (W / 2 - cx * Z), dpr * (H / 2 - cy * Z));
  ctx.fillStyle = '#2b4a1f';
  ctx.fillRect(-2000, -2000, 5000, 5000);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(groundCache(), 0, 0);
  drawMina();
  drawRio();
  const L = data.map.lake;
  if (L && imgs.lago) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgs.lago, L.x, L.y, L.w, L.h);
    drawWater();
  }
  for (const o of decals) {
    const p = o.pad || 0;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(imgs.loja, o.hx, o.hy, o.hw, o.hh, o.x - p, o.y - p, o.w + 2 * p, o.h + 2 * p);
  }
  // depth: everything sorted by its base line, so he walks behind trees and in front of things lower on screen
  let pb = pet.y;
  if (pet.sleepOn) pb = pet.sleepOn.base + 0.5;
  if (pet.over) pb = pet.over.base - 0.5;
  const vx0 = cx - W / 2 / Z - 40,
    vx1 = cx + W / 2 / Z + 40,
    vy0 = cy - H / 2 / Z - 20,
    vy1 = cy + H / 2 / Z + 90; // 23/12 só desenha o que está perto da câmera
  const list = [],
    flat = [];
  for (const o of objs)
    if (!o.hidden && o.x + o.w > vx0 && o.x < vx1 && o.base > vy0 && o.y < vy1)
      (isFlat(o) ? flat : list).push([o.ik === 'jd_canteiro' ? o.y + 1 : o.base, o]);
  for (const a of FA) if (a.x > vx0 && a.x < vx1 && a.y > vy0 && a.y < vy1 + 40) list.push([a.y, { fa: a }]);
  flat.sort((p, q) => p[0] - q[0]);
  for (const [, o] of flat) drawObj(o);
  for (const p of plots) list.push([p.base, p]);
  list.push([pb, 'pet']);
  list.sort((p, q) => p[0] - q[0]);
  for (const [, o] of list) {
    if (o.fa) drawAnimal(o.fa);
    else if (o === 'pet') drawPet();
    else if (o.soil) drawPlot(o);
    else if (o.obra) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      drawObj(o);
      ctx.restore();
    } else drawObj(o);
  }
  {
    const c = objs.find((o) => o.ik === 'jd_canteiro' && !o.hidden && !o.obra);
    if (c && cantInside(c)) drawCant(c, 1);
  }
  drawObras();
  drawLocked();
  drawVis();
  drawBees();
  drawWfx();
  drawDeco();
  drawGhost();
  {
    const b = O('bowl');
    if (b) {
      const x = cxo(b),
        y = b.y - 3;
      ctx.fillStyle = 'rgba(20,28,14,.7)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - 7, y - 4, 14, 5, 2.5) : ctx.rect(x - 7, y - 4, 14, 5);
      ctx.fill();
      for (let i = 0; i < BOWL_MAX; i++) {
        ctx.fillStyle = i < eco.pote.length ? '#f0a03c' : 'rgba(255,255,255,.25)';
        ctx.beginPath();
        ctx.arc(x - 5 + i * 2.5, y - 1.5, 0.9, 0, 7);
        ctx.fill();
      }
    }
  }
  {
    const q = O('quadro');
    if (q && !q.hidden && eco.enc && eco.enc.list.some(encPode)) {
      const x = cxo(q),
        y = q.y - 4 + Math.sin(performance.now() / 300) * 1;
      ctx.fillStyle = '#f0a03c';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y + 1.8);
    }
  }
  lighting(Z, cx, cy);
  drawFireflies();
  drawClima();
  if (performance.now() - flashT < 180) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.restore();
  }
}
// time of day: 0 = full day, 1 = deep night; dusk tints orange
function nightness() {
  let h;
  if (st.hora === 'dia') h = 12;
  else if (st.hora === 'tarde') h = 18.2;
  else if (st.hora === 'noite') h = 22;
  else {
    const d = new Date();
    h = d.getHours() + d.getMinutes() / 60;
  }
  if (h >= 7 && h < 17) return 0;
  if (h >= 17 && h < 19.5) return ((h - 17) / 2.5) * 0.75;
  if (h >= 19.5 || h < 5) return 0.75 + (h >= 19.5 ? Math.min(1, (h - 19.5) / 1.5) : 1) * 0.25;
  return ((7 - h) / 2) * 0.9;
}
const shade = document.createElement('canvas'),
  sctx = shade.getContext('2d');
function lighting(Z, cx, cy) {
  const n = nightness();
  if (n <= 0) return;
  const HS = 0.5,
    sw = Math.ceil(cv.width * HS),
    sh = Math.ceil(cv.height * HS);
  if (shade.width !== sw || shade.height !== sh) {
    shade.width = sw;
    shade.height = sh;
  } // 23/12 FPS: sombra da noite em meia resolução (é um degradê suave, não muda o visual)
  const t = [HS * dpr * Z, 0, 0, HS * dpr * Z, HS * dpr * (W / 2 - cx * Z), HS * dpr * (H / 2 - cy * Z)],
    vx0 = cx - W / 2 / Z - 100,
    vx1 = cx + W / 2 / Z + 100,
    vy0 = cy - H / 2 / Z - 100,
    vy1 = cy + H / 2 / Z + 100;
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.globalCompositeOperation = 'source-over';
  sctx.clearRect(0, 0, shade.width, shade.height);
  const dusk = n < 0.75 ? 1 - n / 0.75 : 0;
  sctx.fillStyle = `rgba(${Math.round(20 + 70 * dusk)},${Math.round(24 + 20 * dusk)},${Math.round(70 - 30 * dusk)},${(0.25 + 0.45 * n).toFixed(3)})`;
  sctx.fillRect(0, 0, shade.width, shade.height);
  const on = n > 0.3;
  if (on) {
    sctx.setTransform(...t);
    sctx.globalCompositeOperation = 'destination-out';
    for (const o of objs) {
      if (o.hidden || !isLight(o) || o.x > vx1 || o.x + o.w < vx0 || o.y > vy1 || o.base < vy0) continue;
      const lx = o.x + o.w / 2,
        ly = o.tag === 'lamp' ? o.y + o.h * 0.2 : o.y + o.h * 0.6,
        r =
          o.tag === 'it'
            ? LIT[o.ik].light * 1.3
            : o.tag === 'campfire'
              ? 78
              : o.tag === 'furnace'
                ? 72
                : o.tag === 'lamp'
                  ? 95
                  : 85; // 22/12 21:00 fogo ilumina mais (pedido dela)
      const g = sctx.createRadialGradient(lx, ly + 10, 2, lx, ly + 10, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.45, 'rgba(0,0,0,.7)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = g;
      sctx.beginPath();
      sctx.arc(lx, ly + 10, r, 0, 7);
      sctx.fill();
    }
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(shade, 0, 0, cv.width, cv.height);
  ctx.restore();
  if (on) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flick = 0.85 + Math.sin(performance.now() / 180) * 0.05;
    for (const o of objs) {
      if (o.hidden || !isLight(o) || o.x > vx1 || o.x + o.w < vx0 || o.y > vy1 || o.base < vy0) continue;
      const lx = o.x + o.w / 2,
        ly = o.tag === 'lamp' ? o.y + o.h * 0.2 : o.y + o.h * 0.6,
        r = o.tag === 'lamp' ? 30 : 26;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      g.addColorStop(0, `rgba(255,205,120,${(0.7 * n * flick).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
}
function heart(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.8, y - s * 1.4, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s);
  ctx.fill();
}
function clock() {
  const w = data ? weather() : 'sol';
  $clock.innerHTML =
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) +
    (w === 'sol' && nightNow()
      ? IC('dormir', 18)
      : IC2({ sol: 'sol', nublado: 'nublado', fina: 'chuva', forte: 'tempestade' }[w], 18));
  $clock.title =
    ESTN[season()] + ' · ' + { sol: 'céu limpo', nublado: 'nublado', fina: 'chuva fina', forte: 'chuva forte' }[w];
}
let last = 0,
  simLast = performance.now();
// aba escondida: o navegador para o desenho, mas a vida dele continua (o relógio roda a simulação sem desenhar)
setInterval(() => {
  if (!document.hidden || !data) return;
  const now = performance.now();
  let left = Math.min(900, (now - simLast) / 1000);
  simLast = now;
  while (left > 0) {
    const d = Math.min(0.05, left);
    update(d);
    left -= d;
  }
}, 1000);
