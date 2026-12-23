// ---- pesca: vai até a ponta do píer -> lança -> espera (boia balança) -> fisgada -> puxa -> mostra o peixe -> peixe voa pro balde
const PIER_END = [487, 210];
let fishing = null,
  fishN = 0;
// tubarão: mira na ponta do píer -> salta e mergulha (tchibum) -> some embaixo d'água (bolhas) -> pula de volta pro píer com o peixe
function sharkFish() {
  goTo(
    PIER_END[0],
    PIER_END[1],
    () => {
      pet.face = 1;
      const x0 = pet.x,
        y0 = pet.y,
        wx = x0 + 30 + Math.random() * 10,
        wy = y0 + 6 + Math.random() * 4;
      const splash = () => {
        ripple({ x: wx, y: wy }, 3);
        for (let i = 0; i < 8; i++)
          wfx.push({
            k: 'drop',
            x: wx + (Math.random() - 0.5) * 6,
            y: wy - 1,
            vx: (Math.random() - 0.5) * 22,
            vy: -18 - Math.random() * 16,
            g: 70,
            life: 0.7,
            delay: 0,
          });
      };
      act('pesca_mirar', loops('pesca_mirar', 2), 'mirando um peixe…', 1, () => {
        act('pesca_bote', 0.75, 'tchibum!', 1, () => {
          pet.fr = null;
          pet.x = wx;
          pet.y = wy;
          splash();
          act('pesca_mirar', (4 + Math.random() * 5) * 0.5, "caçando embaixo d'água…", 1, () => {
            splash();
            const got = Math.random() >= 0.2;
            act('pesca_bote', 0.75, got ? 'voltando com o peixe!' : 'voltando…', -1, () => {
              pet.x = x0;
              pet.y = y0;
              pet.face = 1;
              if (!got) {
                act('triste', loops('triste', 1), 'o peixe escapou…');
                return;
              }
              act('pesca_pegou', loops('pesca_pegou', 2), 'pegou um peixe!', 1, () => {
                fishUse();
                fishN++;
                fishInfo();
                gain('fish');
                const b = O('pesca');
                wfx.push({
                  k: 'fly',
                  x0: pet.x + 6,
                  y0: pet.y - 14,
                  x1: b ? cxo(b) + 8 : pet.x,
                  y1: b ? b.base - 6 : pet.y,
                  u: 0,
                  T: 1.3,
                  life: 9,
                  delay: 0,
                });
                burst('note', 2);
              });
            });
            pet.dive = { x0: wx, y0: wy, x1: x0, y1: y0, H: 18 };
            pet.fr = got ? [3, 5, 'pesca_bote'] : [3, 4, 'pesca_bote'];
          });
          pet.under = true;
          pet.bubT = 0;
        });
        pet.dive = { x0, y0, x1: wx, y1: wy, H: 16 };
        pet.fr = [0, 2, 'pesca_bote'];
      });
    },
    'indo pescar no píer',
    true,
  );
}
function fishGo() {
  if (fishLeft() <= 0) {
    say('acabaram os peixes de hoje');
    if (Date.now() - (window._ordClick || 0) < 800)
      toast('Acabaram os 5 peixes de hoje. O lago enche de novo ' + fishNext() + '.');
    return idle();
  }
  if (species() === 'tubarao') return sharkFish();
  fishing = null;
  goTo(
    PIER_END[0],
    PIER_END[1],
    () => {
      pet.face = 1;
      const fl = { x: pet.x + 36 + Math.random() * 8, y: pet.y + 3 + Math.random() * 4 };
      act('pesca_lancar', loops('pesca_lancar', 1), 'lançando a linha', 1, () => {
        act('pesca_esperar', 4 + Math.random() * 5, 'esperando o peixe…', 1, () => {
          fishing.bite = performance.now();
          ripple(fishing.float, 3);
          act('pesca_puxar', loops('pesca_puxar', 1), 'fisgou! puxando', 1, () => {
            if (Math.random() < 0.2) {
              act('triste', loops('triste', 1), 'o peixe escapou…');
            } else {
              act('pesca_pegou', loops('pesca_pegou', 2), 'pegou um peixe!', 1, () => {
                fishUse();
                fishN++;
                fishInfo();
                gain('fish');
                const b = O('pesca');
                wfx.push({
                  k: 'fly',
                  x0: pet.x + 6,
                  y0: pet.y - 14,
                  x1: b ? cxo(b) + 8 : pet.x,
                  y1: b ? b.base - 6 : pet.y,
                  u: 0,
                  T: 1.3,
                  life: 9,
                  delay: 0,
                });
                burst('note', 2);
              });
            }
          });
        });
        fishing.float = fl;
      });
      fishing = { float: null, target: fl };
    },
    'indo pescar no píer',
    true,
  );
}
function ripple(p, n) {
  sfx('splash');
  for (let i = 0; i < n; i++)
    wfx.push({ k: 'ring', x: p.x, y: p.y, r: 1 + i * 1.5, life: 1.1, delay: i * 0.18, vy: 0 });
}
// ---- mina: pedras de minério na entrada da mina; 3 golpes (faíscas, lascas, racha) -> quebra -> mostra o minério -> às vezes pausa pro suor; a pedra volta em 40 s
// 6 pedras fixas (decisão dela 22/12): 3 de cobre, 2 de ferro, 1 de ouro; cada uma dá 1 minério e volta no dia seguinte. Não dá para comprar mais.
const MINE = [
    ['ore_cu', 455, 118],
    ['ore_cu', 505, 118],
    ['ore_au', 555, 118],
    ['ore_cu', 455, 148],
    ['ore_fe', 505, 148],
    ['ore_fe', 555, 148],
  ],
  ORE_COL = { ore_cu: '#d9893a', ore_fe: '#c9d0d6', ore_au: '#ffd23f' };
let rocks = [],
  oreN = 0;
// ---- ícones do baú (desenhados a partir das próprias imagens do jogo)
const ICON = {};
function mkIcon(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  draw(x);
  return c.toDataURL();
}
function fit(x, img, sx, sy, sw, sh) {
  const k = Math.min(56 / sw, 56 / sh),
    w = sw * k,
    h = sh * k;
  x.drawImage(img, sx, sy, sw, sh, 32 - w / 2, 32 - h / 2, w, h);
}
function bowlIcon(x, soup, top) {
  x.fillStyle = '#7a4a24';
  x.beginPath();
  x.ellipse(32, 34, 24, 8, 0, 0, 7);
  x.fill();
  x.beginPath();
  x.moveTo(8, 34);
  x.quadraticCurveTo(10, 56, 32, 56);
  x.quadraticCurveTo(54, 56, 56, 34);
  x.fill();
  x.fillStyle = soup;
  x.beginPath();
  x.ellipse(32, 34, 20, 6, 0, 0, 7);
  x.fill();
  top && top(x);
  x.strokeStyle = 'rgba(255,255,255,.7)';
  x.lineWidth = 2.5;
  for (const dx of [-8, 2, 12]) {
    x.beginPath();
    x.moveTo(32 + dx, 24);
    x.quadraticCurveTo(36 + dx, 18, 32 + dx, 12);
    x.stroke();
  }
}
function buildIcons() {
  for (const k in SEEDS) {
    const a = CR.sprites[k + '5'];
    if (a) ICON[k] = mkIcon((x) => fit(x, imgs.crops, a.x, a.y, a.w, a.h));
    const b = CR.sprites[k + '1'];
    if (b)
      ICON['seed_' + k] = mkIcon((x) => {
        fit(x, imgs.crops, b.x, b.y, b.w, b.h);
      });
  }
  if (imgs.peixe)
    ICON.fish = mkIcon((x) => {
      const m = PX[0],
        s = 58 / m[2];
      x.drawImage(imgs.peixe, m[0], m[1], m[2], m[3], 3, 32 - (m[3] * s) / 2, m[2] * s, m[3] * s);
    });
  else
    ICON.fish = mkIcon((x) => {
      x.save();
      x.translate(32, 32);
      x.scale(6.5, 6.5);
      x.fillStyle = '#9fb8c8';
      x.beginPath();
      x.ellipse(0, 0, 3.6, 1.6, 0, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(-3, 0);
      x.lineTo(-5.6, -1.8);
      x.lineTo(-5.6, 1.8);
      x.fill();
      x.fillStyle = '#d8e6ee';
      x.beginPath();
      x.ellipse(0.4, 0.5, 2.6, 0.7, 0, 0, 7);
      x.fill();
      x.fillStyle = '#1d2630';
      x.fillRect(2, -0.6, 0.7, 0.7);
      x.restore();
    });
  for (const t of ['ore_cu', 'ore_fe', 'ore_au']) {
    const o = data.objects.find((q) => q.tag === t);
    if (o && o.hw) ICON[t] = mkIcon((x) => fit(x, imgs.hd, o.hx, o.hy, o.hw, o.hh));
  }
  if (imgs.fund)
    for (const t of ['bar_cu', 'bar_fe', 'bar_au']) {
      const m = FUND[t];
      ICON[t] = mkIcon((x) => fit(x, imgs.fund, m.hx, m.hy, m.hw, m.hh));
    }
  if (imgs.ext) {
    for (const k of ['sopa', 'ensopado', 'apple', 'cama', 'pelucia', 'bola2']) {
      const m = EXT[k];
      ICON['ext_' + k] = mkIcon((x) => fit(x, imgs.ext, m[0], m[1], m[2], m[3]));
    }
  }
  ICON.sopa = mkIcon((x) =>
    bowlIcon(x, '#8fb84a', (x) => {
      x.fillStyle = '#e07a2a';
      x.fillRect(24, 31, 5, 4);
      x.fillRect(36, 33, 5, 4);
    }),
  );
  ICON.ensopado = mkIcon((x) =>
    bowlIcon(x, '#e0892f', (x) => {
      x.fillStyle = '#d8e6ee';
      x.beginPath();
      x.ellipse(32, 33, 8, 3, 0, 0, 7);
      x.fill();
    }),
  );
  ICON.assado = mkIcon((x) => {
    x.fillStyle = '#f4ecd9';
    x.beginPath();
    x.ellipse(32, 40, 26, 10, 0, 0, 7);
    x.fill();
    x.strokeStyle = '#c9b48a';
    x.lineWidth = 2;
    x.stroke();
    x.save();
    x.translate(32, 34);
    x.scale(6, 6);
    x.fillStyle = '#b8743a';
    x.beginPath();
    x.ellipse(0, 0, 3.6, 1.6, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(-3, 0);
    x.lineTo(-5.6, -1.8);
    x.lineTo(-5.6, 1.8);
    x.fill();
    x.fillStyle = '#7a4a24';
    x.fillRect(-1.5, -0.8, 0.5, 1.6);
    x.fillRect(0, -0.8, 0.5, 1.6);
    x.fillRect(1.5, -0.8, 0.5, 1.6);
    x.restore();
  });
  if (imgs.ext) {
    ICON.sopa = ICON.ext_sopa;
    ICON.ensopado = ICON.ext_ensopado;
    ICON.apple = ICON.ext_apple;
  }
  const dots =
    (c, pts, r = 4) =>
    (x) => {
      x.fillStyle = c;
      for (const [a, b] of pts) {
        x.beginPath();
        x.arc(a, b, r, 0, 7);
        x.fill();
      }
    };
  ICON.doce = mkIcon((x) =>
    bowlIcon(
      x,
      '#c8423a',
      dots(
        '#f3d27a',
        [
          [25, 32],
          [38, 34],
          [31, 29],
        ],
        3.2,
      ),
    ),
  );
  ICON.agridoce = mkIcon((x) =>
    bowlIcon(
      x,
      '#7a3d5c',
      dots(
        '#e9d6b0',
        [
          [26, 32],
          [38, 32],
        ],
        4.5,
      ),
    ),
  );
  setTimeout(() => {
    if (imgs.ic2)
      for (const k of ['doce', 'agridoce', 'sopa', 'sopacog', 'ensopado']) {
        const c = ICO2[k];
        ICON[k] = mkIcon((x) => x.drawImage(imgs.ic2, c[0] * 128, c[1] * 128, 128, 128, 0, 0, 64, 64));
      }
  }, 0); // 23/12 pratos do GPT (mesma tigela)
  // pratos com ovo e leite: ícone provisório até a arte do GPT
  if (imgs.pratos2)
    ['omelete', 'empanado', 'vitamina', 'torta', 'pudim', 'cremosa'].forEach((k, i) => {
      ICON[k] = mkIcon((x) =>
        x.drawImage(imgs.pratos2, (i % 3) * 128, Math.floor(i / 3) * 128, 128, 128, 0, 0, 64, 64),
      );
    });
  else {
    ICON.omelete = mkIcon((x) =>
      bowlIcon(
        x,
        '#f2c94c',
        dots(
          '#f7e9a8',
          [
            [26, 32],
            [37, 34],
          ],
          4,
        ),
      ),
    );
    ICON.empanado = mkIcon((x) =>
      bowlIcon(
        x,
        '#d49a4a',
        dots(
          '#b0702c',
          [
            [27, 33],
            [37, 32],
          ],
          4.2,
        ),
      ),
    );
    ICON.vitamina = mkIcon((x) =>
      bowlIcon(
        x,
        '#e9a3b8',
        dots(
          '#c8423a',
          [
            [28, 33],
            [37, 32],
          ],
          3,
        ),
      ),
    );
    ICON.torta = mkIcon((x) =>
      bowlIcon(
        x,
        '#e0b45a',
        dots(
          '#6aa84a',
          [
            [25, 33],
            [34, 31],
            [39, 35],
          ],
          3.2,
        ),
      ),
    );
    ICON.pudim = mkIcon((x) => bowlIcon(x, '#e8c27a', dots('#8a4a1c', [[32, 32]], 6)));
    ICON.cremosa = mkIcon((x) =>
      bowlIcon(
        x,
        '#f1e6cf',
        dots(
          '#e07a2a',
          [
            [26, 33],
            [37, 32],
          ],
          3.4,
        ),
      ),
    );
  }
  ICON.sopacog = mkIcon((x) =>
    bowlIcon(
      x,
      '#d9c49a',
      dots(
        '#8a5a34',
        [
          [25, 33],
          [37, 31],
          [31, 35],
        ],
        3.6,
      ),
    ),
  );
  ICON.potinho = mkIcon((x) => {
    const o = data.objects.find((q) => q.tag === 'bowl');
    if (o && o.hw) fit(x, imgs.hd, o.hx, o.hy, o.hw, o.hh);
  });
  // saquinho de semente: arte do GPT (packs.webp, 22/12); sem ela, o desenho de papel kraft no código
  const PK = { carrot: 0, beet: 1, potato: 2, lettuce: 3, tomato: 4, corn: 5, pumpkin: 6, strawberry: 7 };
  if (imgs.packs) {
    for (const k in PK) {
      const i = PK[k];
      ICON['pack_' + k] = mkIcon((x) => fit(x, imgs.packs, i * 120, 0, 118, 137));
    }
  } else
    for (const k in SEEDS) {
      const a = CR.sprites[k + '5'];
      ICON['pack_' + k] = mkIcon((x) => {
        x.fillStyle = '#d8b47e';
        x.strokeStyle = '#7a5230';
        x.lineWidth = 2.5;
        x.beginPath();
        x.roundRect(13, 9, 38, 50, 4);
        x.fill();
        x.stroke();
        x.fillStyle = '#b88c55';
        x.beginPath();
        x.moveTo(13, 9);
        x.lineTo(51, 9);
        x.lineTo(51, 17);
        for (let i = 0; i <= 8; i++) x.lineTo(51 - i * 4.75, i % 2 ? 20 : 17);
        x.closePath();
        x.fill();
        x.stroke();
        x.fillStyle = '#fff6e2';
        x.beginPath();
        x.ellipse(32, 39, 14, 14, 0, 0, 7);
        x.fill();
        x.strokeStyle = '#c9a46e';
        x.lineWidth = 1.5;
        x.stroke();
        if (a) {
          const kk = Math.min(24 / a.w, 24 / a.h),
            w = a.w * kk,
            h = a.h * kk;
          x.drawImage(imgs.crops, a.x, a.y, a.w, a.h, 32 - w / 2, 39 - h / 2, w, h);
        }
      });
    }
  for (const k in ICON) {
    const im = new Image();
    im.src = ICON[k];
    ICONIMG[k] = im;
  }
}
const ICONIMG = {};
// arte do GPT de 22/12 à tarde (extras.webp): pratos, coisas do pet, tochas do treino e peças das áreas
const EXT = {
  tree_noapple: [0, 0, 183, 200],
  bush_nofruit: [187, 0, 200, 142],
  apple: [391, 0, 154, 176],
  apple_basket: [549, 0, 187, 200],
  area_lock: [740, 0, 200, 97],
  cama: [944, 0, 200, 162],
  pelucia: [1148, 0, 200, 190],
  bola2: [1352, 0, 192, 200],
  sopa: [1548, 0, 200, 178],
  ensopado: [1752, 0, 200, 182],
  torch: [1956, 0, 77, 240, 4],
};
const TORCH_POS = [
  [396, 330],
  [524, 330],
];
function initExtras() {
  if (!imgs.ext) return;
  const t = EXT.torch;
  for (const [ti, [x, b]] of TORCH_POS.entries()) {
    const h = 36,
      w = (h * t[2]) / t[3];
    const o = {
      id: 't' + ti,
      tag: 'torch',
      src: 'ext',
      x: x - w / 2,
      y: b - h,
      w,
      h,
      base: b,
      hx: t[0],
      hy: t[1],
      hw: t[2],
      hh: t[3],
    };
    objs.push(o);
    setBlock(o, '0');
  }
  const n = O('nest');
  if (n) {
    const m = EXT.pelucia,
      h = 9,
      w = (h * m[2]) / m[3];
    const o = {
      id: 'pel',
      tag: 'pelucia',
      shop: 'pelucia',
      src: 'ext',
      x: n.x + n.w - 1,
      y: n.base - h,
      w,
      h,
      base: n.base + 0.5,
      hx: m[0],
      hy: m[1],
      hw: m[2],
      hh: m[3],
    };
    objs.push(o);
  }
}
