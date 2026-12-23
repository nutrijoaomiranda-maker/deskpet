// 23/12 contador de FPS (Ajustes › Mostrar FPS) + qualidade automática
const FPS = { on: false, n: 0, acc: 0, u: 0, d: 0, t: performance.now(), txt: '', slow: 0, gpu: null };
function gpuName() {
  if (FPS.gpu) return FPS.gpu;
  try {
    const g = document.createElement('canvas').getContext('webgl');
    const e = g && g.getExtension('WEBGL_debug_renderer_info');
    FPS.gpu = g ? (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : 'sem WebGL';
  } catch (_) {
    FPS.gpu = '?';
  }
  return FPS.gpu;
}
function fpsTick(fdt, u, d) {
  FPS.n++;
  FPS.u += u;
  FPS.d += d;
  const now = performance.now();
  if (now - FPS.t < 1000) return;
  const s = (now - FPS.t) / 1000,
    f = FPS.n / s;
  if (!document.hidden && f < 40 && dpr > 1) {
    if (++FPS.slow >= 3) {
      DPR_MAX = 1;
      resize();
      HQ.clear();
      FPS.slow = 0;
    }
  } else FPS.slow = 0;
  if (FPS.on) {
    const b = document.getElementById('fpsBox');
    b.hidden = false;
    b.textContent = `${Math.round(f)} FPS · update ${(FPS.u / FPS.n).toFixed(1)} ms · draw ${(FPS.d / FPS.n).toFixed(1)} ms · tela ${cv.width}x${cv.height} (dpr ${dpr})\n${gpuName()}`;
  }
  FPS.n = 0;
  FPS.u = 0;
  FPS.d = 0;
  FPS.t = now;
}
document.getElementById('fpsBtn').addEventListener('click', () => {
  FPS.on = !FPS.on;
  document.getElementById('fpsBox').hidden = !FPS.on;
  document.getElementById('fpsBtn').textContent = FPS.on ? 'Esconder FPS' : 'Mostrar FPS';
});
let somT = 0;
function loop(ts) {
  simLast = performance.now();
  if (ts - somT > 250) {
    somT = ts;
    somTick();
  }
  /* 23/12: o tempo real passado é dividido em passos de até .05 s (teto .5 s), para ele andar na mesma velocidade em qualquer PC, mesmo com poucos quadros por segundo */ let left =
    Math.min(0.5, (ts - last) / 1000 || 0);
  const fdt = ts - last;
  last = ts;
  const t0 = performance.now();
  while (left > 1e-4) {
    const d = Math.min(0.05, left);
    update(d);
    left -= d;
  }
  const t1 = performance.now();
  draw();
  fpsTick(fdt, t1 - t0, performance.now() - t1);
  requestAnimationFrame(loop);
}
// 22/12 21:07 CÂMERA LIVRE (pedido dela): segurar e arrastar o chão passeia pelo mapa a qualquer hora; a câmera para de seguir o bichinho.
// Clicar no bichinho ou no botão 📍 centraliza nele e volta a seguir. Arrasto de mais de 6 px não vira o clique de "ir até ali".
{
  let pan = null;
  cv.addEventListener('pointerdown', (e) => {
    if (st.deco || e.button > 0) return;
    pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, n: 0 };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!pan || st.deco || e.pointerId !== pan.id) return;
    if (e.pointerType === 'touch' && e.isPrimary === false) return;
    const dx = e.clientX - pan.sx,
      dy = e.clientY - pan.sy;
    if (!pan.moved && Math.hypot(dx, dy) < 6) return;
    if (!pan.moved) {
      pan.moved = true;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
      const [, cx, cy] = view();
      pan.cx = cx;
      pan.cy = cy;
      st.free = true;
      petBtnUI();
    }
    const [Z] = view();
    cam.x = pan.cx - dx / Z;
    cam.y = pan.cy - dy / Z;
    const [, vx, vy] = view();
    cam.x = vx;
    cam.y = vy;
  });
  const end = () => {
    if (pan && pan.moved) window._panEnd = Date.now();
    pan = null;
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' && !e.isPrimary) pan = null;
    },
    true,
  );
}
function petBtnUI() {
  const b = document.getElementById('petBtn');
  if (b) {
    b.classList.toggle('on', !!st.free);
    b.title = (st.free ? 'Voltar para ' : 'Seguindo ') + (petName || 'o bichinho');
  }
}
function followPet() {
  st.free = false;
  petBtnUI();
}
document.getElementById('petBtn').addEventListener('click', followPet);
cv.addEventListener('click', (e) => {
  if (pet.evo || st.deco) return;
  if (Date.now() - (window._panEnd || 0) < 350) return;
  document.getElementById('vmais').hidden = true;
  document.getElementById('flMenu').hidden = true;
  const r = cv.getBoundingClientRect(),
    [Z, cx, cy] = view();
  {
    const mx = cx + (e.clientX - r.left - W / 2) / Z,
      my = cy + (e.clientY - r.top - H / 2) / Z;
    if (st.free && Math.abs(mx - pet.x) < 10 && my > pet.y - 24 && my < pet.y + 3) {
      followPet();
      return;
    }
  }
  {
    const mx = cx + (e.clientX - r.left - W / 2) / Z,
      my = cy + (e.clientY - r.top - H / 2) / Z,
      c = O('chest');
    if (c && mx >= c.x - 2 && mx <= c.x + c.w + 2 && my >= c.y - 2 && my <= c.base + 2) return openSheet();
    const qd = O('quadro');
    if (qd && mx >= qd.x - 2 && mx <= qd.x + qd.w + 2 && my >= qd.y - 2 && my <= qd.base + 2) return openEnc();
    const sg =
      objs.find(
        (o) =>
          o.tag === 'areasign' &&
          !o.hidden &&
          mx >= o.x - 3 &&
          mx <= o.x + o.w + 3 &&
          my >= o.y - 3 &&
          my <= o.base + 3,
      ) || lockAt(mx, my);
    if (sg) {
      openSheet('loja');
      const h = [...document.querySelectorAll('#sheetBody h4')].find((x) => x.textContent.startsWith('Áreas'));
      if (h) h.scrollIntoView();
      return;
    }
    if (cantClick(mx, my)) return;
    const fc = objs.find(
      (o) =>
        o.ik &&
        o.ik.startsWith('fc_') &&
        !o.hidden &&
        mx >= o.x - 3 &&
        mx <= o.x + o.w + 3 &&
        my >= o.y - 3 &&
        my <= o.base + 3,
    );
    if (fc) {
      followPet();
      CARE = null;
      pet.chain = [];
      pet.hortaLoop = false;
      pet.queue = null;
      if (objSniff(fc)) return;
    }
    const hit = objs.find(
      (o) =>
        (o.fq || o.ik === 'jd_tina') &&
        !o.hidden &&
        !o.obra &&
        mx >= o.x - 2 &&
        mx <= o.x + o.w + 2 &&
        my >= o.y - 2 &&
        my <= o.base + 2,
    );
    if (hit) {
      followPet();
      CARE = null;
      pet.chain = [];
      pet.hortaLoop = false;
      pet.queue = null;
      evo.acts++;
      if (hit.fq) {
        if (flStage(hit.fq) === 3) {
          if (flSniff(hit)) return;
        } else if (flSede(hit.fq)) {
          flWater(hit);
          return;
        } else {
          toast('Essa flor ainda está crescendo (' + ['broto', 'crescendo', 'botão'][flStage(hit.fq)] + ').');
        }
      } else if (banho(hit)) return;
    }
  }
  evo.acts++;
  goTo(cx + (e.clientX - r.left - W / 2) / Z, cy + (e.clientY - r.top - H / 2) / Z, idle, 'indo até lá');
});
function renderUI() {
  document.getElementById('formas').innerHTML = PETS.map(([sp, nm]) => {
    const fs = FORMAS.filter((f) => f.startsWith(sp));
    return fs.length
      ? `<div class="petrow"><span>${nm}</span>${fs.map((f) => `<button data-f="${f}" aria-pressed="${st.forma === f}">${f.slice(-1)}</button>`).join('')}</div>`
      : '';
  }).join('');
  document.getElementById('horas').innerHTML = HORAS.map(
    (h) => `<button data-h="${h[0]}" aria-pressed="${st.hora === h[0]}">${h[1]}</button>`,
  ).join('');

  const sel = document.getElementById('seed');
  if (!sel.options.length)
    sel.innerHTML = Object.entries(SEEDS)
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join('');
  sel.value = st.seed;
  document.getElementById('speed').value = st.speed;
  renderBar();
}
{
  const ins = (id, k, sz) => {
    const b = document.getElementById(id);
    if (b) b.insertAdjacentHTML('afterbegin', IC(k, sz));
  };
  ins('bauBtn', 'bau', 22);
  ins('lojaBtn', 'loja', 22);
  ins('decoBtn', 'decorar', 22);
  ins('encBtn', 'encomendas', 22);
  ins('gear', 'ajustes', 18);
  document.getElementById('petBtn').innerHTML = IC('centralizar', 24);
}
function renderBar() {
  setTimeout(renderVBar, 0);
  document.getElementById('bar').innerHTML = ACTS.filter(
    (a) => (a[1] !== 'frutas' || fruitObjs.length) && (a[1] !== 'recolher' || farmHas('g') || farmHas('v')),
  )
    .map(
      (a) =>
        `<button data-a="${a[1]}" data-tip="${a[0]}" aria-label="${a[0]}">${ICO[a[1]] ? IC(a[1], 28) : a[2]}</button>`,
    )
    .join('');
}
