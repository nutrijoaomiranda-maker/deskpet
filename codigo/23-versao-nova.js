// aviso de versão nova (só no link): confere versao.json a cada 30 min e quando a pessoa volta para a aba
const VERSAO = '1798045346-a4ec.1';
let verT = 0;
async function verNova() {
  if (Date.now() - verT < 60000 || document.getElementById('verBtn')) return;
  verT = Date.now();
  try {
    const v = (await (await fetch('versao.json?t=' + Date.now(), { cache: 'no-store' })).json()).versao;
    if (!v || v === VERSAO) return;
    const b = document.createElement('button');
    b.id = 'verBtn';
    b.textContent = 'Tem versão nova. Atualizar';
    b.style.cssText =
      'position:absolute;z-index:30;top:52px;left:50%;transform:translateX(-50%);min-height:40px;border:0;border-radius:999px;padding:0 18px;background:#b84d17;color:#fff;font:600 14px Inter,sans-serif;box-shadow:0 0 0 3px #3d2a18;cursor:pointer';
    b.onclick = () => {
      save();
      location.reload();
    };
    document.getElementById('stage').appendChild(b);
  } catch (e) {}
}
setInterval(verNova, 1800000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) verNova();
});
