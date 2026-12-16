/* =========================================================
   Central de Indicadores · Função Medição (10/12/2026)
   Liga a página funcao-medicao.html (site da Logística, só a Função Medição) ao menu e à Visão geral.
   Os dados ficam no banco (coleção "fm") e só saem para quem fez login.
   ========================================================= */
(function () {
  const X = window.FAROL_EXT; if (!X) return;
  const { PAGINAS, GRUPO_ICO, GRUPO_SUB, pag } = X;
  const G = 'Função Medição';
  /* igual ao menu do site da Logística: Medidores (painel, materiais e lista ficam nas abas de dentro), presos, devolvidos e base */
  const PG = [
    ['fm-medidores', 'Medidores', 'Novos · retirados · notificados', 'painel', 'painel'],
    ['fm-presos', 'Medidores presos em nota', 'Instalados sem baixa', 'lista', 'presos'],
    ['fm-devol', 'Medidores devolvidos', 'Lab 3C · triagem e verificação', 'cal', 'devol'],
    ['fm-bases', 'Base de dados', 'Exportar e corrigir', 'upload', 'bases']
  ];
  /* ícones do site da Logística (a Central não tem estes) */
  const ICO_FM = { 'fm-presos': '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/>',
    'fm-devol': '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
    'fm-bases': '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>' };
  const VIEW = Object.fromEntries(PG.map(p => [p[0], p[4]]));
  const i = PAGINAS.findIndex(p => p.g === 'Administração');
  PAGINAS.splice(i < 0 ? PAGINAS.length : i, 0, ...PG.map(([id, nm, sub, ic]) => ({ id, nm, sub, ic, g: G })));
  try { GRUPO_ICO[G] = 'painel'; GRUPO_SUB[G] = 'Medidores, presos, devolvidos e base'; } catch (e) {}

  const css = document.createElement('style');
  css.textContent = '#rail a[href^="#fm-"] .rt{min-width:0}#rail a[href^="#fm-"] .rt b{white-space:normal;line-height:1.2}#rail a[href="#fm-presos"] .count{align-self:center;margin-left:6px}section[data-fm]{min-width:0}#fmFrame{display:block;width:100%;height:calc(100vh - 120px);min-height:560px;border:0;border-radius:16px;background:var(--surface,#fff);box-shadow:0 1px 2px rgba(0,0,0,.05)}@media (max-width:1000px){#fmFrame{height:calc(100vh - 96px);border-radius:12px}}';
  document.head.appendChild(css);
  const sec = document.createElement('section');
  sec.dataset.fm = ''; sec.hidden = true;
  sec.innerHTML = '<iframe id="fmFrame" title="Função Medição" loading="eager" allow="clipboard-write"></iframe>';
  const outra = document.querySelector('section[data-pag="inicio"]');
  (outra ? outra.parentNode : document.body).appendChild(sec);
  const fr = sec.querySelector('iframe');

  function fmMostrar() {
    let id = ''; try { id = pag().id; } catch (e) {}
    const v = VIEW[id], MED = ['painel', 'materiais', 'lista'];
    sec.hidden = !v;
    if (!v) return;
    if (!fr.getAttribute('src')) fr.setAttribute('src', 'funcao-medicao.html#' + v);
    else { try { const h = fr.contentWindow.location.hash.slice(1).replace(/^(novos|retirados)-/, ''); if (h !== v && !(v === 'painel' && MED.includes(h))) fr.contentWindow.location.hash = v; } catch (e) { fr.setAttribute('src', 'funcao-medicao.html#' + v); } }
    try { const d = fr.contentDocument && fr.contentDocument.documentElement, t = document.documentElement.dataset.tema; if (d) { if (t) d.dataset.tema = t; else delete d.dataset.tema; } } catch (e) {}
  }
  window.addEventListener('hashchange', fmMostrar);

  /* cartão na Visão geral, com o resumo que fica no banco (fm/resumo) */
  let RES = null;
  fetch('/api/doc?c=fm&id=resumo', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.existe) { RES = j.dados; try { cartao(); railFm(); } catch (e) {} } }).catch(() => {});
  function cartao() {
    const el = document.getElementById('inicioCards'); if (!el || !RES || el.querySelector('[data-fm]')) return;
    const n = RES.novos || {}, tot = n.tot || 0, pc = tot ? n.D / tot : 0, risco = (n.C || 0) + (n.F || 0);
    const f = v => Number(v || 0).toLocaleString('pt-BR');
    const cor = pc >= .9 ? '#2a8f30' : pc >= .75 ? '#a26200' : '#c8102e', cls = pc >= .9 ? 'ate' : pc >= .75 ? 'par' : 'nao';
    el.insertAdjacentHTML('beforeend', '<a class="icard" data-fm href="#fm-medidores"><div class="ic-hd"><span class="ic-k">Função Medição</span><span class="ic-m">' + (RES.at || '') + '</span></div>' +
      '<div class="ic-v" style="color:' + cor + '">' + Math.round(pc * 100) + '%</div><div><span class="pill ' + cls + '">novos dentro do prazo</span></div>' +
      '<div class="ic-l"><span>Crítico + fora do prazo</span><b>' + f(risco) + '</b></div><div class="ic-l"><span>Presos em nota</span><b>' + f(RES.presos) + '</b></div></a>');
  }
  /* Print / Enviar: o mesmo botão do topo da Central gera o print da tela da Função Medição */
  const naFm = () => { try { return !!VIEW[pag().id]; } catch (e) { return false; } };
  const bp = document.getElementById('b-copiar');
  if (bp) {
    const mostra = () => { if (naFm() && bp.hidden) bp.hidden = false; };
    new MutationObserver(mostra).observe(bp, { attributes: true, attributeFilter: ['hidden'] });
    window.addEventListener('hashchange', () => setTimeout(mostra, 0));
    document.addEventListener('click', e => {
      if (!naFm() || !e.target.closest || !e.target.closest('#b-copiar')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const X = window.FAROL_EXT, w = fr.contentWindow;
      if (!w || typeof w.fmPrintPartes !== 'function') { alert('A tela ainda está carregando. Tente de novo em instantes.'); return; }
      if (!X || !X.print) { try { w.fmPrint(); } catch (er) {} return; }
      /* mesma janela de print dos outros indicadores: uma imagem por parte da tela */
      X.printAbre();
      w.fmPrintPartes().then(r => X.print(r.cvs, r.rot, r.cvs.length > 1 ? 'Print separado em ' + r.cvs.length + ' partes, uma por bloco da tela. Copie cada parte e cole no grupo (Ctrl+V), ou baixe todas.' : 'Print pronto. Copie e cole no grupo (Ctrl+V) ou baixe o arquivo.'))
        .catch(er => { X.printFecha(); alert(er && er.message ? er.message : 'Não foi possível gerar o print.'); });
    }, true);
    setTimeout(mostra, 0);
  }
  /* menu: ícones da Logística e o número de notas com medidor preso */
  function railFm() {
    for (const [id, svg] of Object.entries(ICO_FM)) { const m = document.querySelector('#rail a[href="#' + id + '"] .mi svg'); if (m) m.innerHTML = svg; }
    const a = document.querySelector('#rail a[href="#fm-presos"]');
    if (a && RES && RES.presos && !a.querySelector('.count')) a.insertAdjacentHTML('beforeend', '<span class="count" title="Notas com medidor preso">' + RES.presos + '</span>');
  }
  const rl = document.getElementById('rail'); if (rl) new MutationObserver(railFm).observe(rl, { childList: true });
  /* a Visão geral redesenha os cartões quando os dados chegam: o da Função Medição volta junto */
  const ic = document.getElementById('inicioCards'); if (ic) new MutationObserver(() => { try { cartao(); } catch (e) {} }).observe(ic, { childList: true });
  /* ---------- envio das planilhas: cartões na tela Atualizar com o SIGA ----------
     Quem lê, confere e grava continua sendo a própria página da Função Medição, aberta por trás. */
  const env = document.getElementById('envFm'), E = X.envio, CART = [
    ['tudo', 'ANÁLISE e IQ09', 'Novos e retirados juntos, com a IQ09 dentro ou em arquivo separado. Pode escolher vários', ''],
    ['novos', 'Medidores novos', 'ANÁLISE DE MEDIDORES NOVOS ou IQ09', 'fm_bases&id=novos'], ['retirados', 'Medidores retirados', 'ANÁLISE DE MEDIDORES RETIRADOS', 'fm_bases&id=retirados'],
    ['presos', 'Presos em nota', 'Produção do SIGA, aba Banco', 'fm_bases&id=siga'], ['devol', 'Devolvidos ao Lab 3C', 'MED. DEV. NN - GERAL', 'fm_bases&id=devol'],
    ['devdatas', 'Datas do Lab 3C', 'MED.DATAS GERAL', 'fm_bases&id=devdatas'], ['equipes', 'Depósitos e equipes', 'BASE DE EQUIPE ATUAL. O envio substitui o cadastro', 'fm_equipes&id=atual']];
  const podeFm = () => { const s = (window.FAROL_CONTA && window.FAROL_CONTA.sessao) || {}; return X.ehAdm() || !!(s.pode_enviar && !s.pode_editar); };
  async function situaFm(so) {
    for (const [k, , , u] of CART) { if (!u || so && so !== 'tudo' && so !== k) continue;
      fetch('/api/doc?c=' + u, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(j => { const d = j && j.existe && j.dados; E.st(env, k, d && d.at ? 'Atualizada em ' + X.esc(d.at) + (d.arq ? ' · ' + X.esc(d.arq) : '') : ''); }).catch(() => {}); }
  }
  function pintaEnvFm() {
    if (!env || !E) return; const q = podeFm(); env.hidden = !q; if (!q) { env.innerHTML = ''; return; }
    if (!env.firstChild) env.innerHTML = '<div class="phd"><h3>Função Medição · Medidores</h3><small>cada cartão salva na hora, para todos</small></div><div class="ba-g">' + CART.map(([k, t, a]) => E.card({ k, t, a, x: k === 'tudo' ? '.xlsx,.xls,.xlsb' : '.xlsx,.xls', m: k === 'tudo', p: 1 })).join('') + '</div>';
    situaFm();
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function fmPronta() {
    if (!fr.getAttribute('src')) fr.setAttribute('src', 'funcao-medicao.html#bases');
    for (let i = 0; i < 480; i++) { const w = fr.contentWindow, c = w && w.document.getElementById('fm-carga'); if (w && w.BD_OK && w.BD_PRONTA && c && c.hidden) { await w.BD_PRONTA.catch(() => {}); return w; } await espera(250); }
    throw new Error('a Função Medição não abriu. Recarregue o site e tente de novo.');
  }
  async function enviaFm(k, fs) {
    const diz = t => E.msg(env, k, t); diz('Preparando a Função Medição…');
    try {
      const w = await fmPronta(); if (!w.bdMsg.envio) { const o = w.bdMsg; w.bdMsg = function (q, t) { o(q, t); E.msg(env, q, String(t).replace('no alto desta página', 'em Função Medição · Base de dados').replace('o botão “Enviar ANÁLISE e IQ09”', 'o cartão “ANÁLISE e IQ09”')); w.bdUlt = [q, t, Date.now()]; }; w.bdMsg.envio = true; }
      const i = w.document.getElementById(k === 'tudo' ? 'bd-varios' : 'bd-file'), dt = new w.DataTransfer(); fs.forEach(f => dt.items.add(new w.File([f], f.name, { type: f.type, lastModified: f.lastModified }))); /* o arquivo precisa ser recriado dentro da página: o leitor de Excel de lá não reconhece o daqui */ w.bdUlt = null; i.dataset.k = k; i.files = dt.files; i.dispatchEvent(new w.Event('change', { bubbles: true }));
      /* terminou: a última mensagem não é mais "lendo" nem "cruzando" */
      for (let n = 0; n < 1200; n++) { await espera(500); const u = w.bdUlt; if (u && !/(^|· )(Lendo .*|[^·]*: (cruzando|lendo))…\s*$/.test(u[1]) && Date.now() - u[2] > 1500) break; }
      situaFm(k);
    } catch (e) { diz('Não foi possível enviar: ' + e.message); }
  }
  if (env && E) { E.liga(env, enviaFm); document.addEventListener('farol:envios', pintaEnvFm); }
  /* dentro da Função Medição ficam a consulta, a exportação e as correções; o envio saiu de lá */
  fr.addEventListener('load', () => { try {
    const d = fr.contentDocument, st = d.createElement('style'); st.textContent = '[data-bdimp],.bd-tudo,#pr-imp,.bd-como{display:none!important}'; d.head.appendChild(st);
    const p = d.querySelector('section[data-view="bases"] .bd-top .psub'); if (p) { p.innerHTML = 'Estas são as bases que estão no site agora. <b>Exportar Excel</b> baixa cada uma.' + (podeFm() ? ' Para enviar uma planilha nova, use <a href="#" data-env-ir>Atualizar com o SIGA</a>.' : ''); const a = p.querySelector('[data-env-ir]'); if (a) a.onclick = e => { e.preventDefault(); location.hash = 'atualizar'; }; }
  } catch (e) {} });
  try { X.mostrar(); } catch (e) {}
  try { fmMostrar(); } catch (e) {}
})();
