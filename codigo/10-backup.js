// ---- 23/12 PASTA DE BACKUP (pedido dela): a pessoa escolhe uma pasta uma vez e o jogo guarda uma cópia sozinho a cada 2 min.
// Pasta: bichinho-backup.json (sempre o mais novo) + bichinho-dia-AAAA-MM-DD.json (7 dias). Um jogo DIFERENTE achado na pasta nunca é apagado: vira bichinho-outro-jogo-*.json.
// Sem suporte (Firefox, Safari, dentro de outra página): botões de baixar e abrir o arquivo.
const BK_MAIN = 'bichinho-backup.json',
  BK_DIA = /^bichinho-dia-\d{4}-\d\d-\d\d\.json$/,
  BK_OUTRO = /^bichinho-outro-jogo-[\d-]+\.json$/;
const BK = {
  dir: null,
  sem: !window.showDirectoryPicker || window.self !== window.top,
  st: 'nada',
  quando: 0,
  busy: false,
  pend: null,
};
const bkLS = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {}
  return null;
};
let BK_T0 = 0;
{
  let r = null;
  try {
    r = JSON.parse(bkLS(SAVE_KEY));
  } catch (e) {}
  BK_T0 = (r && r.t) || 0;
  if (!r || !bkLS('bichinho_id')) bkLS('bichinho_id', Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
}
const bkId = () => bkLS('bichinho_id'),
  bk2 = (n) => String(n).padStart(2, '0'),
  bkDia = (d = new Date()) => d.getFullYear() + '-' + bk2(d.getMonth() + 1) + '-' + bk2(d.getDate());
const bkHora = (t) =>
    new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
  bkEsc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const bkDB = (m, f) =>
  new Promise((ok, no) => {
    const r = indexedDB.open('bichinho_backup', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('kv', m),
        q = f(t.objectStore('kv'));
      t.oncomplete = () => {
        r.result.close();
        ok(q.result);
      };
      t.onerror = () => {
        r.result.close();
        no(t.error);
      };
    };
  });
const bkPack = () => {
  const raw = bkLS(SAVE_KEY);
  return raw
    ? JSON.stringify({ app: 'bichinho-backup', v: 1, id: bkId(), nome: petName, quando: Date.now(), save: raw })
    : null;
};
function bkAbre(txt) {
  try {
    const o = JSON.parse(txt);
    if (o && o.app === 'bichinho-backup' && JSON.parse(o.save).v === 1) return o;
  } catch (e) {}
  return null;
}
async function bkLe(n) {
  let f;
  try {
    f = await (await BK.dir.getFileHandle(n)).getFile();
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    throw e;
  }
  const txt = await f.text();
  return { txt, o: bkAbre(txt) };
}
async function bkPoe(n, txt) {
  const w = await (await BK.dir.getFileHandle(n, { create: true })).createWritable();
  try {
    await w.write(txt);
    await w.close();
  } catch (e) {
    try {
      await w.abort();
    } catch (_) {}
    throw e;
  }
}
async function bkGrava() {
  if (!BK.dir || BK.st !== 'ok' || BK.busy || BK.pend || !SAVE_READY || !petName) return false;
  BK.busy = true;
  try {
    save();
    const txt = bkPack();
    if (!txt) return false;
    const a = await bkLe(BK_MAIN);
    if (a && a.txt.trim() && (!a.o || a.o.id !== bkId())) {
      const d = new Date();
      await bkPoe(
        `bichinho-outro-jogo-${bkDia(d)}-${bk2(d.getHours())}${bk2(d.getMinutes())}${bk2(d.getSeconds())}.json`,
        a.txt,
      );
    }
    await bkPoe(BK_MAIN, txt);
    await bkPoe(`bichinho-dia-${bkDia()}.json`, txt);
    const dias = [];
    for await (const n of BK.dir.keys()) if (BK_DIA.test(n)) dias.push(n);
    for (const n of dias.sort().slice(0, -7)) await BK.dir.removeEntry(n);
    BK.quando = Date.now();
    bkInfo();
    return true;
  } catch (e) {
    const era = BK.st;
    BK.st = e.name === 'NotAllowedError' ? 'permissao' : 'sumiu';
    if (era === 'ok' && BK.st === 'sumiu')
      toast('Não consegui guardar na pasta de backup. Abra Mais › Backup para escolher de novo.');
    bkInfo();
    return false;
  } finally {
    BK.busy = false;
  }
}
function bkInfo() {
  const v = document.getElementById('bkV');
  if (v && !v.hidden && v.dataset.t === 'painel') bkPainel();
}
function bkMostra(tipo, html, acoes) {
  const v = document.getElementById('bkV');
  v.dataset.t = tipo;
  v.innerHTML = `<div class="bkC" role="dialog" aria-modal="true" aria-label="Backup do jogo">${html}</div>`;
  v.hidden = false;
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (b && acoes[b.dataset.b]) acoes[b.dataset.b](b);
  };
  v.onkeydown = (e) => {
    if (e.key === 'Escape' && acoes.x) acoes.x();
    e.stopPropagation();
  };
  const p = v.querySelector('button');
  if (p) p.focus();
}
const bkFecha = () => {
  document.getElementById('bkV').hidden = true;
};
function bkCarrega(o) {
  BK.st = 'carregando';
  bkLS('bichinho_id', o.id);
  bkLS('bichinho_bk_visto', String(o.quando));
  bkFecha();
  useSaveRaw(o.save, (o.nome || 'Seu bichinho') + ' voltou! Abrindo...');
}
// a pessoa decide quando a pasta tem outro jogo, ou uma cópia mais nova (jogou em outro computador)
function bkPergunta(o, igual) {
  BK.pend = o;
  bkMostra(
    'pergunta',
    `<h2>${igual ? 'A pasta tem uma cópia mais nova' : 'Já existe um jogo nessa pasta'}</h2><p><b>${bkEsc(o.nome || 'Bichinho')}</b>, guardado em ${bkHora(o.quando)}.</p><p>Com qual jogo você quer continuar?</p><div class="bkB"><button class="p" data-b="pasta">Com o da pasta</button><button data-b="aqui">Com o que está aberto</button></div>`,
    {
      pasta: () => bkCarrega(o),
      aqui: async () => {
        if (igual) await bkPoe(`bichinho-outro-jogo-${bkDia()}-${Date.now()}.json`, JSON.stringify(o)).catch(() => {});
        BK.pend = null;
        bkFecha();
        if (await bkGrava()) toast('Backup ligado. O jogo que já estava na pasta também ficou guardado.');
      },
    },
  );
}
async function bkEscolhe(recuperar) {
  let d;
  try {
    d = await showDirectoryPicker({ id: 'bichinho', mode: 'readwrite', startIn: 'documents' });
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (e.name === 'SecurityError') {
      BK.sem = true;
      return recuperar ? bkArquivo() : bkPainel();
    }
    toast('O navegador não deixou usar essa pasta. Tente criar uma pasta nova em Documentos.');
    return;
  }
  const antes = [BK.dir, BK.st];
  BK.dir = d;
  let a;
  try {
    a = await bkLe(BK_MAIN);
  } catch (e) {
    [BK.dir, BK.st] = antes;
    toast('Não consegui abrir essa pasta. Tente outra.');
    return;
  }
  if (recuperar && !(a && a.o)) {
    [BK.dir, BK.st] = antes;
    toast('Não achei nenhum backup do jogo nessa pasta.');
    return;
  }
  BK.st = 'ok';
  await bkDB('readwrite', (s) => s.put(d, 'dir')).catch(() => {});
  try {
    navigator.storage.persist();
  } catch (e) {}
  if (a && a.o) {
    if (recuperar || (!petName && !BK_T0)) return bkCarrega(a.o);
    if (a.o.id !== bkId()) return bkPergunta(a.o);
  }
  if (await bkGrava()) {
    toast('Backup ligado! O jogo vai guardar uma cópia nessa pasta sozinho.');
    bkFecha();
  } else if (!petName) toast('Pasta escolhida. O backup começa quando o seu bichinho nascer.');
}
let bkDl;
const bkDlUse = () =>
  bkDl ||
  (bkDl =
    window.claude && typeof window.claude.use === 'function'
      ? window.claude.use('downloads').catch(() => null)
      : Promise.resolve(false)); // false = fora do claude.ai (link comum); null = o claude.ai não deixou
async function bkBaixa() {
  save();
  const t = bkPack();
  if (!t) return;
  const nome = `bichinho-backup-${bkDia()}.json`,
    dl = await bkDlUse();
  if (dl) {
    try {
      await dl.save({ filename: nome, data: t });
      toast('Cópia guardada nos seus downloads.');
    } catch (e) {
      if (!e || e.code !== 'declined') toast('Não consegui baixar a cópia agora. Tente de novo daqui a pouco.');
    }
    return;
  }
  if (dl === null) {
    toast('Aqui não dá para baixar arquivos. Use Mais › Ajustes › Copiar meu save.');
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function bkArquivo() {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = '.json,application/json';
  i.onchange = async () => {
    const o = i.files[0] && bkAbre(await i.files[0].text());
    if (!o) return toast('Esse arquivo não é um backup do jogo.');
    if (petName) bkConfirma(o);
    else bkCarrega(o);
  };
  i.click();
}
function bkConfirma(o) {
  bkMostra(
    'confirma',
    `<h2>Voltar para este jogo?</h2><p><b>${bkEsc(o.nome || 'Bichinho')}</b>, guardado em ${bkHora(o.quando)}.</p><p>O jogo aberto agora vai ser trocado por ele.</p><div class="bkB"><button class="p" data-b="sim">Voltar para este</button><button data-b="x">Cancelar</button></div>`,
    {
      x: bkPainel,
      sim: async () => {
        if (BK.st === 'ok') {
          await bkGrava();
          try {
            const a = o.id === bkId() && (await bkLe(BK_MAIN));
            if (a) await bkPoe(`bichinho-outro-jogo-${bkDia()}-${Date.now()}.json`, a.txt);
          } catch (e) {}
        }
        bkCarrega(o);
      },
    },
  );
}
async function bkLista() {
  const v = document.getElementById('bkL');
  if (!v || v.childElementCount) return;
  const L = [];
  try {
    for await (const n of BK.dir.keys())
      if (BK_DIA.test(n) || BK_OUTRO.test(n)) {
        const a = await bkLe(n);
        if (a && a.o) L.push(a.o);
      }
  } catch (e) {}
  L.sort((a, b) => b.quando - a.quando);
  v.innerHTML =
    L.map(
      (o, i) => `<button data-b="volta" data-i="${i}">${bkEsc(o.nome || 'Bichinho')}, ${bkHora(o.quando)}</button>`,
    ).join('') || 'Ainda não há outras cópias.';
  BK.lista = L;
}
function bkPainel() {
  if (BK.sem) bkDlUse();
  const S = BK.st,
    x = '<button data-b="x">Fechar</button>',
    ac = {
      x: bkFecha,
      pasta: () => bkEscolhe(),
      rec: () => bkEscolhe(true),
      baixa: bkBaixa,
      abre: bkArquivo,
      volta: (b) => bkConfirma(BK.lista[+b.dataset.i]),
      agora: async () => {
        if (await bkGrava()) toast('Cópia guardada na pasta.');
      },
      libera: async () => {
        await bkLibera();
        bkPainel();
      },
      desliga: async () => {
        BK.dir = null;
        BK.st = 'nada';
        await bkDB('readwrite', (s) => s.delete('dir')).catch(() => {});
        bkPainel();
      },
    };
  let h;
  if (BK.sem)
    h = `<h2>Backup do jogo</h2><p>Este navegador não consegue guardar sozinho numa pasta. Você pode baixar uma cópia do seu jogo e abrir quando precisar.</p><p>No Chrome ou no Edge, no computador, o backup é automático.</p><div class="bkB"><button class="p" data-b="baixa">Baixar cópia</button><button data-b="abre">Abrir uma cópia</button>${x}</div>`;
  else if (S === 'nada' || !BK.dir)
    h = `<h2>Backup do jogo</h2><p>Escolha uma pasta do seu computador. O jogo guarda uma cópia lá sozinho, e você recupera tudo se trocar de navegador ou de computador.</p><div class="bkB"><button class="p" data-b="pasta">Escolher pasta</button><button data-b="rec">Já tenho um backup</button>${x}</div>`;
  else if (S === 'permissao')
    h = `<h2>Backup pausado</h2><p>O navegador precisa da sua permissão para usar a pasta <b>${bkEsc(BK.dir.name)}</b> de novo.</p><div class="bkB"><button class="p" data-b="libera">Permitir</button><button data-b="pasta">Escolher outra pasta</button>${x}</div>`;
  else if (S === 'sumiu')
    h = `<h2>Não achei a pasta</h2><p>A pasta <b>${bkEsc(BK.dir.name)}</b> foi movida, apagada ou está sem espaço.</p><div class="bkB"><button class="p" data-b="pasta">Escolher pasta</button>${x}</div>`;
  else
    h = `<h2>Backup ligado</h2><p>Pasta: <b>${bkEsc(BK.dir.name)}</b><br>Última cópia: ${BK.quando ? bkHora(BK.quando) : 'daqui a pouco'}</p><div class="bkB"><button class="p" data-b="agora">Guardar agora</button><button data-b="pasta">Trocar de pasta</button><button data-b="desliga">Desligar</button>${x}</div><details id="bkD"><summary>Voltar para outro dia</summary><div class="bkL" id="bkL"></div></details>`;
  const ab = document.getElementById('bkD')?.open;
  bkMostra('painel', h, ac);
  const d = document.getElementById('bkD');
  if (d) {
    d.ontoggle = () => {
      if (d.open) bkLista();
    };
    if (ab) d.open = true;
  }
}
async function bkLibera() {
  if (!BK.dir) return;
  try {
    BK.st = (await BK.dir.requestPermission({ mode: 'readwrite' })) === 'granted' ? 'ok' : 'permissao';
  } catch (e) {
    BK.st = 'permissao';
  }
  if (BK.st === 'ok') await bkConfere();
}
async function bkConfere() {
  try {
    const a = await bkLe(BK_MAIN);
    if (
      a &&
      a.o &&
      a.o.id === bkId() &&
      BK_T0 &&
      bkLS('bichinho_bk_visto') !== String(a.o.quando) &&
      a.o.quando > BK_T0 + 60000 &&
      JSON.parse(a.o.save).t > BK_T0 + 60000
    )
      return bkPergunta(a.o, true);
  } catch (e) {}
  await bkGrava();
}
// logo depois do nome: em que pasta o jogo guarda tudo. Fechar a janela do navegador sem escolher volta para a pergunta.
function bkComeco(segue) {
  bkLS('bichinho_bk_conv', '1');
  if (BK.sem || (BK.dir && BK.st === 'ok')) {
    if (BK.dir) bkGrava();
    return segue();
  }
  bkMostra(
    'comeco',
    `<h2>Onde guardar o seu jogo?</h2><p>Escolha ou crie uma pasta no computador. O jogo vai guardar tudo de ${bkEsc(petName)} lá, sozinho, enquanto você joga.</p><p>Se um dia trocar de navegador ou de computador, clique em "Já tenho um backup" e escolha a mesma pasta.</p><div class="bkB"><button class="p" data-b="pasta">Escolher pasta</button><button data-b="x">Depois</button></div>`,
    {
      pasta: async () => {
        await bkEscolhe();
        if (BK.dir) {
          if (!BK.pend) bkFecha();
          segue();
        }
      },
      x: () => {
        bkFecha();
        toast('Tudo bem. Quando quiser, é em Mais › Backup.');
        segue();
      },
    },
  );
}
// tela inicial de quem já joga: mostra a pasta ligada, ou o botão para escolher uma
function bkInicio() {
  if (!BK_T0 || BK.sem) return;
  const sub = document.getElementById('inicioSub');
  if (BK.dir) {
    let d = document.getElementById('bkOnde');
    if (!d) {
      d = document.createElement('div');
      d.id = 'bkOnde';
      d.className = 'inicioSub';
      sub.after(d);
    }
    d.textContent = `Guardando tudo na pasta "${BK.dir.name}"`;
    return;
  }
  if (!SAVE_READY || !petName) return void setTimeout(bkInicio, 300);
  if (document.getElementById('bkIni')) return;
  const b = document.createElement('button');
  b.id = 'bkIni';
  b.className = 'bkIni';
  b.textContent = 'Escolher a pasta do meu jogo';
  b.onclick = async () => {
    await bkEscolhe();
    if (BK.dir) {
      b.remove();
      bkInicio();
    }
  };
  sub.after(b);
}
// convite, uma única vez, só para quem já voltou ao jogo e nunca escolheu; espera a tela ficar livre
function bkConvite() {
  if (BK.sem || BK.dir || !petName || bkLS('bichinho_bk_conv')) return;
  const cheio = ['intro', 'tip', 'volta', 'pausa', 'sheet', 'bauV', 'lojaV', 'flMenu', 'wish', 'bkV'].some((k) => {
    const e = document.getElementById(k);
    return e && !e.hidden;
  });
  if (cheio) return setTimeout(bkConvite, 20000);
  bkLS('bichinho_bk_conv', '1');
  bkMostra(
    'convite',
    `<h2>Quer guardar o seu jogo?</h2><p>Escolha uma pasta do computador e o jogo guarda uma cópia lá sozinho. Assim você não perde ${bkEsc(petName)} se limpar o navegador.</p><div class="bkB"><button class="p" data-b="pasta">Escolher pasta</button><button data-b="x">Agora não</button></div>`,
    {
      x: () => {
        bkFecha();
        toast('Tudo bem. Quando quiser, é em Mais › Backup.');
      },
      pasta: () => bkEscolhe(),
    },
  );
}
{
  const v = document.createElement('div');
  v.className = 'bkV';
  v.id = 'bkV';
  v.hidden = true;
  document.getElementById('stage').appendChild(v);
  for (const n of ['pointerdown', 'wheel', 'touchstart'])
    v.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
  if (!BK.sem)
    bkDB('readonly', (s) => s.get('dir'))
      .then(async (d) => {
        if (!d || BK.dir) return;
        BK.dir = d;
        BK.st = (await d.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'ok' : 'permissao';
      })
      .catch(() => {})
      .then(() => setTimeout(bkInicio, 300));
  document.getElementById('jogarBtn').addEventListener('click', () => {
    if (BK.dir) {
      if (BK.st === 'permissao') bkLibera();
      else if (BK.st === 'ok') bkConfere();
    } else if (BK_T0) setTimeout(bkConvite, 60000);
  });
  if (!BK_T0) {
    const b = document.createElement('button');
    b.className = 'bkIni';
    b.textContent = 'Já tenho um backup';
    b.onclick = () => (BK.sem ? bkArquivo() : bkEscolhe(true));
    document.getElementById('inicioSub').after(b);
  }
  setInterval(bkGrava, 120000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bkGrava();
  });
}
let sheetMode = 'bau';
function openSheet(m) {
  if (m === 'loja') return openLoja();
  if (m === 'bau') return openBau();
  sheetMode = m === 'loja' ? 'loja' : 'bau';
  document.getElementById('sheetTitle').textContent = sheetMode === 'loja' ? 'Lojinha' : 'Baú';
  renderSheet();
  document.getElementById('sheet').hidden = false;
}
let sellOpen = null;
// moedinha que pula do botão mostrando quanto aquela venda vai render
function coinPop(el, v) {
  sfx('coin');
  const r = el.getBoundingClientRect(),
    c = document.createElement('div');
  c.className = 'coinPop';
  c.innerHTML = IC2('moeda', 16) + ' +' + v;
  c.style.left = r.left + r.width / 2 + 'px';
  c.style.top = r.top + 'px';
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 1300);
}
function renderSheet() {
  const ent = (o) => Object.entries(o).filter(([, n]) => n > 0),
    ic = (k) => (ICON[k] ? `<img src="${ICON[k]}" alt="">` : '');
  const card = (k, n, btns, cls = '') =>
    `<div class="card ${cls}">${n != null ? `<span class="qt">×${n}</span>` : ''}${ic(k)}<div class="nm">${NAME[k] || k}</div><div class="bt">${btns}</div></div>`;
  const bag = ent(eco.bag),
    bau = ent(eco.bau),
    env = ent(eco.envio),
    tot = env.reduce((a, [k, n]) => a + (PRICE[k] || 5) * n, 0),
    full = eco.pote.length >= BOWL_MAX;
  const next = casaL < 8 ? casaL + 1 : 0;
  document.getElementById('sheetBody').innerHTML = `<p class="coinsTop">${IC2('moeda', 16)} ${eco.coins} moedinhas</p>
  <h4>Potinho de comida</h4><div class="pote">${ic('potinho').replace('<img', '<img style="width:34px;height:34px"')}${Array.from({ length: BOWL_MAX }, (_, i) => (eco.pote[i] && ICON[eco.pote[i]] ? `<img src="${ICON[eco.pote[i]]}" title="${NAME[eco.pote[i]]}" style="width:28px;height:28px;background:#fff3dc;border:1px solid #e4cf9f;border-radius:50%">` : `<i></i>`)).join('')}<span style="font-size:12px;margin-left:6px;color:#7a6a4a">prato mata 50 de fome, cru mata 20</span></div>
  <h4>No baú</h4>${bau.length ? `<div class="cards">${bau.map(([k, n]) => card(k, n, (FOOD(k) ? `<button class="go" data-s="pote" data-k="${k}" ${full ? 'disabled' : ''} title="Põe 1 no potinho">Potinho</button>` : '') + (DISH[k] ? '' : `<button class="sell" data-s="abreVenda" data-k="${k}" title="Vale ${PRICE[k] || 5} moedas cada">Vender · ${IC2('moeda', 16)}${PRICE[k] || 5}</button>` + (sellOpen === k ? `<div class="sellOpts"><button data-s="vende" data-k="${k}">1 · ${IC2('moeda', 16)}${PRICE[k] || 5}</button>${n > 1 ? `<button data-s="vendeM" data-k="${k}">Metade (${Math.floor(n / 2)}) · ${IC2('moeda', 16)}${(PRICE[k] || 5) * Math.floor(n / 2)}</button><button data-s="vendeT" data-k="${k}">Tudo (${n}) · ${IC2('moeda', 16)}${(PRICE[k] || 5) * n}</button>` : ''}</div>` : '')))).join('')}</div>` : '<p class="empty">Vazio. Colheitas, peixes, minérios, pratos e barras vêm parar aqui.</p>'}
  ${bag.length ? `<h4>Com ele (mochila)</h4><div class="cards">${bag.map(([k, n]) => card(k, n, '')).join('')}</div><p style="margin:8px 0 0"><button class="act" data-s="guardar">Mandar guardar no baú</button></p>` : ''}
  <h4>Para vender hoje (sai às 22h)</h4>${env.length ? `<div class="cards">${env.map(([k, n]) => card(k, n, `<button data-s="tira" data-k="${k}">Devolver</button>`)).join('')}</div><p style="margin:8px 0 0;font-size:13px">Vai render <b>${tot}</b> moedinhas. <button class="act" data-s="agora">Vender agora (teste)</button></p>` : '<p class="empty">Nada separado. Toque em Vender num item do baú.</p>'}
  <h4>Saquinhos de semente</h4>${
    Object.keys(SEEDS).some((k) => eco.seeds[k] > 0)
      ? `<div class="cards">${Object.keys(SEEDS)
          .filter((k) => eco.seeds[k] > 0)
          .map(
            (k) =>
              `<div class="card"><span class="qt">×${eco.seeds[k]}</span>${ic('pack_' + k)}<div class="nm">${SEEDS[k]}</div><div class="bt"><button class="${st.seed === k ? 'go' : ''}" data-s="usar" data-k="${k}" title="Ele planta esta primeiro">${st.seed === k ? 'Plantando esta' : 'Plantar esta'}</button></div></div>`,
          )
          .join('')}</div>`
      : '<p class="empty">Sem sementes. Compre saquinhos na Lojinha.</p>'
  }
  ${
    Object.keys(eco.semFl || {}).some((k) => eco.semFl[k] > 0)
      ? `<h4>Sementes de flor</h4><div class="cards">${Object.keys(eco.semFl)
          .filter((k) => eco.semFl[k] > 0)
          .map(
            (k) =>
              `<div class="card"><span class="qt">×${eco.semFl[k]}</span><img src="${semIcon(k)}" alt=""><div class="nm">${FL_NOMES[k]}</div><div class="bt"><button class="go" data-s="canteiro">Canteiro</button></div></div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${
    LOJA_IT.some((i) => i.colhida && eco.stock[i.k] > 0)
      ? `<h4>Flores colhidas</h4><div class="cards">${LOJA_IT.filter((i) => i.colhida && eco.stock[i.k] > 0)
          .map(
            (it) =>
              `<div class="card"><span class="qt">×${eco.stock[it.k]}</span><img src="${itemThumb(it.k)}" alt="" style="image-rendering:auto"><div class="nm">${it.name}</div><div class="bt"><button class="go" data-s="colocar" data-k="${it.k}">Colocar</button></div></div>`,
          )
          .join('')}</div>`
      : ''
  }
  <h4>Enfeites guardados</h4>${
    LOJA_IT.some((i) => !i.colhida && eco.stock[i.k] > 0)
      ? `<div class="cards">${LOJA_IT.filter((i) => !i.colhida && eco.stock[i.k] > 0)
          .map(
            (it) =>
              `<div class="card"><span class="qt">×${eco.stock[it.k]}</span><img src="${itemThumb(it.k)}" alt="" style="image-rendering:auto"><div class="nm">${it.name}</div><div class="bt"><button class="go" data-s="colocar" data-k="${it.k}">Colocar</button></div></div>`,
          )
          .join('')}</div>`
      : '<p class="empty">Nada guardado. Enfeites da Lojinha que você tirar do mapa (no Decorar) voltam para cá.</p>'
  }`;
  const LOJA = `<p class="coinsTop">${IC2('moeda', 16)} ${eco.coins} moedinhas <button data-s="cheat" style="margin-left:8px;font-size:12px">+10.000 (teste)</button> <button data-s="cheatB" style="font-size:12px">+5 barras de cada (teste)</button> <button data-s="areasT" style="font-size:12px">Abrir áreas (teste)</button> <button data-s="seasons" style="font-size:12px">${st.allSeasons ? 'Só a data de hoje' : 'Ver todas as datas (teste)'}</button></p>
  <h4>Sementes (saquinho com 5)</h4><div class="cards">${Object.keys(SEEDS)
    .map((k) => {
      const n = eco.seeds[k] || 0;
      return `<div class="card">${n ? `<span class="qt">tem ${n}</span>` : ''}${ic('pack_' + k)}<div class="nm">${SEEDS[k]}</div><div style="font-size:11px;color:#7a6a4a">colhe em ${growTxt(k)}</div><div class="bt"><button class="go" data-s="semente" data-k="${k}" ${eco.coins < SEEDP(k) ? 'disabled' : ''}>${IC2('moeda', 16)} ${SEEDP(k)}</button></div></div>`;
    })
    .join('')}</div>
  <h4>Coisas para o mapa</h4><div class="cards">${(() => {
    const c = [],
      img = (k) => {
        const t = thumbOf(k);
        return t ? `<img src="${t}" alt="" style="image-rendering:auto">` : '';
      },
      cd = (k, nm, desc, pr) =>
        `<div class="card" title="${desc}">${img(k)}<div class="nm">${nm}</div><div style="font-size:11px;color:#7a6a4a;line-height:1.2">${desc}</div><div class="bt"><button class="go" data-s="loja" data-k="${k}" ${eco.coins < pr ? 'disabled' : ''}>${IC2('moeda', 16)} ${pr}</button></div></div>`;
    const pp = obraPend('plot');
    if (eco.plotsN + pp < PLOTS_ALL.length)
      c.push(
        cd(
          'plot',
          `Canteiro nº ${eco.plotsN + pp + 1}`,
          `Você tem ${eco.plotsN}${pp ? ` (+${pp} em obra)` : ''}. Cada novo custa +10. Obra: ${OBRA_MIN.plot} min.`,
          plotPrice(),
        ),
      );
    for (const it of SHOP)
      if (!eco.built[it.k] && !obraPend('shop', it.k))
        c.push(cd(it.k, it.name, it.desc + ` Obra: ${fmtMs(obraMs('shop', it.k))}.`, it.price));
    if ((eco.built.lamp | 0) + obraPend('lamp') < lampsExtra.length)
      c.push(
        cd(
          'lamp',
          'Poste de luz',
          `Mais um poste aceso (${lampsExtra.length - (eco.built.lamp | 0)} disponíveis).`,
          LAMP_PRICE,
        ),
      );
    return c.join('') || '<p class="empty">Você já comprou tudo da lojinha!</p>';
  })()}</div>
  ${LOJA_CATS.filter(([cat]) => !SEASON_CAT[cat] || st.allSeasons || SEASON_CAT[cat].includes(new Date().getMonth()))
    .map(
      ([cat, tt]) =>
        `<h4>${tt}</h4><div class="cards">${cat === 'fazendinha' ? farmCards() : cat === 'lazer' ? pipaCards() : ''}${LOJA_IT.filter(
          (i) => i.cat === cat && !i.hide && !(i.flor && !FLOR_SOLTA),
        )
          .map((it) => {
            const n = eco.stock[it.k] | 0,
              t = itemThumb(it.k),
              m = it.cat === 'caminho' ? 10 : 0;
            return `<div class="card">${n ? `<span class="qt">tem ${n}</span>` : ''}${t ? `<img src="${t}" alt="" style="image-rendering:auto">` : ''}<div class="nm">${it.name}</div>${itemLock(it) ? `<div style="font-size:11px;color:#a0522d">${itemLock(it)}</div>` : it.uniq ? `<div style="font-size:11px;color:#7a6a4a">${it.desc ? it.desc + ' · ' : ''}Obra: ${fmtMs(obraMs('item', it.k))}</div>` : ''}<div class="bt"><button class="go" data-s="item" data-k="${it.k}" data-n="1" ${eco.coins < it.price || itemLock(it) ? 'disabled' : ''}>${IC2('moeda', 16)} ${it.price}</button>${m ? `<button class="go" data-s="item" data-k="${it.k}" data-n="${m}" ${eco.coins < it.price * m ? 'disabled' : ''} title="${m} trechos">${m}× ${IC2('moeda', 16)} ${it.price * m}</button>` : ''}</div></div>`;
          })
          .join('')}</div>`,
    )
    .join('')}
  <h4>Áreas do mapa</h4><div class="cards">${Object.entries(AREA_INFO)
    .map(
      ([k, a]) =>
        `<div class="card">${eco.areas[k] ? '<span class="qt">aberta</span>' : ''}${ICON[a.icon] ? `<img src="${ICON[a.icon]}" alt="">` : ''}<div class="nm">${a.name}</div><div style="font-size:11px;color:#7a6a4a;line-height:1.2">${a.desc}${!eco.areas[k] && casaL < a.casa ? `<br><b>Precisa da casa nível ${a.casa}.</b>` : ''}</div><div class="bt">${eco.areas[k] ? '' : `<button class="go" data-s="area" data-k="${k}" ${eco.coins < a.price || casaL < a.casa ? 'disabled' : ''}>${IC2('moeda', 16)} ${a.price}</button>`}</div></div>`,
    )
    .join('')}</div>
  <h4>Casa</h4>${next ? `<div class="card" style="flex-direction:row;gap:10px;text-align:left;align-items:center"><div style="flex:1;font-size:13px">Nível ${casaL} de 8. Próximo: <b>${CASA_NOME[casaL]}</b><br>${IC2('moeda', 16)} ${CASA_PRECO[casaL]}${barsTxt(next) ? ' + ' + barsTxt(next) : ''}</div>${obraPend('casa') ? '' : `<br><small>Obra: ${fmtMs(obraMs('casa', next))}</small>`}<button class="go" data-s="construir" ${eco.coins < CASA_PRECO[casaL] || !barsOk(next) || obraPend('casa') ? 'disabled' : ''}>${obraPend('casa') ? 'Em obra' : 'Construir'}</button></div>` : '<p class="empty">Casa completa!</p>'}`;
  if (sheetMode === 'loja') document.getElementById('sheetBody').innerHTML = LOJA;
}
