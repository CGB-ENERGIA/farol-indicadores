/* =========================================================
   Central de Indicadores · Função Medição (10/12/2026)
   Liga a página funcao-medicao.html (site da Logística, só a Função Medição) ao menu e à Visão geral.
   Os dados ficam no banco (coleção "fm") e só saem para quem fez login.
   ========================================================= */
(function () {
  const X = window.FAROL_EXT; if (!X) return;
  const { PAGINAS, GRUPO_ICO, GRUPO_SUB, pag } = X;
  const G = 'Função Medição';
  const PG = [
    ['fm-painel', 'Painel do prazo', 'Saúde, cobrança e risco', 'painel', 'painel'],
    ['fm-materiais', 'Materiais', 'Tipos de medidor por base e equipe', 'mix', 'materiais'],
    ['fm-lista', 'Lista de medidores', 'Busca e detalhe', 'lista', 'lista'],
    ['fm-presos', 'Presos em nota', 'Instalados sem baixa', 'alerta', 'presos'],
    ['fm-devol', 'Devolvidos', 'Lab 3C · triagem e verificação', 'cal', 'devol'],
    ['fm-bases', 'Base de dados', 'Inserir, exportar e corrigir', 'upload', 'bases']
  ];
  const VIEW = Object.fromEntries(PG.map(p => [p[0], p[4]]));
  const i = PAGINAS.findIndex(p => p.g === 'Administração');
  PAGINAS.splice(i < 0 ? PAGINAS.length : i, 0, ...PG.map(([id, nm, sub, ic]) => ({ id, nm, sub, ic, g: G })));
  try { GRUPO_ICO[G] = 'painel'; GRUPO_SUB[G] = 'Medidores, presos, devolvidos e base'; } catch (e) {}

  const css = document.createElement('style');
  css.textContent = 'section[data-fm]{min-width:0}#fmFrame{display:block;width:100%;height:calc(100vh - 120px);min-height:560px;border:0;border-radius:16px;background:var(--surface,#fff);box-shadow:0 1px 2px rgba(0,0,0,.05)}@media (max-width:1000px){#fmFrame{height:calc(100vh - 96px);border-radius:12px}}';
  document.head.appendChild(css);
  const sec = document.createElement('section');
  sec.dataset.fm = ''; sec.hidden = true;
  sec.innerHTML = '<iframe id="fmFrame" title="Função Medição" loading="eager"></iframe>';
  const outra = document.querySelector('section[data-pag="inicio"]');
  (outra ? outra.parentNode : document.body).appendChild(sec);
  const fr = sec.querySelector('iframe');

  function fmMostrar() {
    let id = ''; try { id = pag().id; } catch (e) {}
    const v = VIEW[id];
    sec.hidden = !v;
    if (!v) return;
    if (!fr.getAttribute('src')) fr.setAttribute('src', 'funcao-medicao.html#' + v);
    else { try { if (fr.contentWindow.location.hash.slice(1).replace(/^(novos|retirados)-/, '') !== v) fr.contentWindow.location.hash = v; } catch (e) { fr.setAttribute('src', 'funcao-medicao.html#' + v); } }
    try { const d = fr.contentDocument && fr.contentDocument.documentElement, t = document.documentElement.dataset.tema; if (d) { if (t) d.dataset.tema = t; else delete d.dataset.tema; } } catch (e) {}
  }
  window.addEventListener('hashchange', fmMostrar);

  /* cartão na Visão geral, com o resumo que fica no banco (fm/resumo) */
  let RES = null;
  fetch('/api/doc?c=fm&id=resumo', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.existe) { RES = j.dados; try { cartao(); } catch (e) {} } }).catch(() => {});
  function cartao() {
    const el = document.getElementById('inicioCards'); if (!el || !RES || el.querySelector('[data-fm]')) return;
    const n = RES.novos || {}, tot = n.tot || 0, pc = tot ? n.D / tot : 0, risco = (n.C || 0) + (n.F || 0);
    const f = v => Number(v || 0).toLocaleString('pt-BR');
    const cor = pc >= .9 ? '#2a8f30' : pc >= .75 ? '#a26200' : '#c8102e', cls = pc >= .9 ? 'ate' : pc >= .75 ? 'par' : 'nao';
    el.insertAdjacentHTML('beforeend', '<a class="icard" data-fm href="#fm-painel"><div class="ic-hd"><span class="ic-k">Função Medição</span><span class="ic-m">' + (RES.at || '') + '</span></div>' +
      '<div class="ic-v" style="color:' + cor + '">' + Math.round(pc * 100) + '%</div><div><span class="pill ' + cls + '">medidores novos no prazo</span></div>' +
      '<div class="ic-l"><span>Crítico + fora do prazo</span><b>' + f(risco) + '</b></div><div class="ic-l"><span>Presos em nota</span><b>' + f(RES.presos) + '</b></div></a>');
  }
  /* a Visão geral redesenha os cartões quando os dados chegam: o da Função Medição volta junto */
  const ic = document.getElementById('inicioCards'); if (ic) new MutationObserver(() => { try { cartao(); } catch (e) {} }).observe(ic, { childList: true });
  try { X.mostrar(); } catch (e) {}
  try { fmMostrar(); } catch (e) {}
})();
