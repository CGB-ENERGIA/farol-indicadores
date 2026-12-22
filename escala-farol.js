/* =========================================================
   Central de Indicadores · Calendário das equipes (18/12/2026)
   Quem trabalha em cada dia: base da meta da Produção (equipe que não trabalha no dia não tem meta).
   Fonte 1: escala do mês do Controle de Jornada (Gestão Administrativa), por prefixo e dia, só números (rota /api/escala-equipes).
   Fonte 2, onde não há escala: a jornada por dia da semana do cadastro de prefixos, com feriados e folgas por base.
   Regra da meta (proposta, aguardando a decisão do usuário sobre equipe parcial): tem meta quem trabalha, mesmo com parte da
   equipe fora; folga, feriado, férias e afastamento da equipe inteira tiram a meta; falta da equipe inteira mantém a meta (é perda).
   ========================================================= */
(function () {
  'use strict';
  const X = window.FAROL_EXT, sec = document.getElementById('escPag'), fil = document.getElementById('fEsc'); if (!X || !sec || !fil) return;
  const { PAGINAS, GRUPO_ICO, GRUPO_SUB, pag, esc, dataBR } = X, G = 'Produção CGB', ID = 'esc-equipes';
  { const i = PAGINAS.findIndex(p => p.g === 'Administração'); PAGINAS.splice(i < 0 ? PAGINAS.length : i, 0, { id: ID, nm: 'Calendário das equipes', sub: 'Em manutenção · quem trabalha em cada dia', ic: 'cal', g: G, fora: true }); GRUPO_ICO[G] = 'cal'; GRUPO_SUB[G] = GRUPO_SUB[G] || 'Produção e quem trabalha em cada dia'; }

  /* ---------- ajuda ---------- */
  const el = id => document.getElementById(id), num = v => Number(v || 0).toLocaleString('pt-BR');
  const limpo = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], wd = d => new Date(d + 'T12:00:00Z').getUTCDay(), dSem = d => d ? dataBR(d) + ' ' + SEM[wd(d)] : '';
  const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mesTxt = ym => MESES[+ym.slice(5) - 1] + ' de ' + ym.slice(0, 4);
  const fimMes = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
  const pl = (n, s, p) => num(n) + ' ' + (n === 1 ? s : p);
  const svg = p => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = { cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', ref: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>' };
  async function api(u) { const r = await fetch('/api/' + u, { credentials: 'same-origin' }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não foi possível falar com o servidor.'); return j; }

  /* situação do dia: chave, nome, cor, se tem meta */
  const ST = {
    trab: ['Trabalha', '#2a8f30', true], parc: ['Trabalha, faltando gente', '#d99100', true], falta: ['Falta da equipe', '#c8102e', true],
    folga: ['Folga / repouso', '#2a78d6', false], fer: ['Feriado', '#3aa6b5', false], aus: ['Férias / afastamento', '#8a63c9', false], sem: ['Sem escala', '#8a7f82', null]
  };
  const COD = { T: 'trabalho', AR: 'trabalho no repouso', TF: 'trabalho no feriado', F: 'repouso', SA: 'sobreaviso', FC: 'folga compensatória', FO: 'folga obrigatória', FE: 'feriado', FER: 'férias', AF: 'afastamento / atestado', FJ: 'falta justificada', FI: 'falta injustificada', SB: 'sem batida', BR: 'em branco' };

  /* ---------- cadastro ---------- */
  const prefixos = () => { const { cad, cfgBase } = X.cadastro(); return Object.assign({}, cfgBase && cfgBase.prefixos, cad && cad.prefixos); };
  const GER = ['GOMAN', 'GSTC', 'GERE'];
  function equipes() {
    const P = prefixos(), L = [];
    for (const r in P) { const p = P[r]; if (!p || !GER.includes(limpo(p.g)) || X.ehNaoCgb(r)) continue; L.push({ r, g: limpo(p.g), b: p.b || '', e: p.e || '', j: Array.isArray(p.j) ? p.j : [], ct: limpo(p.g) === 'GOMAN' ? X.spotDe(r) : '' }); }
    return L.sort((a, b) => GER.indexOf(a.g) - GER.indexOf(b.g) || a.b.localeCompare(b.b) || a.r.localeCompare(b.r));
  }
  function feriado(b, d) { const { cad, cfgBase } = X.cadastro(), B = limpo(b), m = cad && cad.feriadosMun; return !!((cfgBase && cfgBase.feriados && cfgBase.feriados[d]) || (cad && cad.feriados && cad.feriados[d]) || m && Object.keys(m).some(k => k.endsWith('|' + d) && limpo(k.split('|')[0]) === B)); }
  function folgaBase(q, d) { const { cad, cfgBase } = X.cadastro(), m = o => o && Object.keys(o).some(k => { const p = k.split('|'); return p[2] === d && limpo(p[0]) === limpo(q.b) && limpo(q.e).startsWith(limpo(p[1])); }); return !!(m(cfgBase && cfgBase.folgas) || m(cad && cad.folgas)); }

  /* situação de uma equipe num dia: a escala da Jornada, se houver; senão o cadastro */
  function dia(q, d) {
    const E = ESC && ESC.equipes && ESC.equipes[q.r], x = E && E.dias && E.dias[d];
    if (x && x.sit !== 'sem escala') {
      const c = x.cod || {}, falta = (c.FI || 0) + (c.FJ || 0) + (c.SB || 0), fe = c.FE || 0;
      let k = x.sit === 'trabalha' ? 'trab' : x.sit === 'parcial' ? 'parc' : x.sit === 'folga' ? (fe && fe >= x.rep - fe ? 'fer' : 'folga') : falta * 2 >= x.aus ? 'falta' : 'aus';
      return { k, f: 'j', n: x.n, t: x.trab, cod: c };
    }
    const jd = q.j.length === 7 ? q.j[(wd(d) + 6) % 7] || 0 : null;
    if (jd == null) return { k: 'sem', f: 'c' };
    if (feriado(q.b, d)) return { k: 'fer', f: 'c' };
    if (!jd || folgaBase(q, d)) return { k: 'folga', f: 'c' };
    return { k: 'trab', f: 'c' };
  }

  /* ---------- estado ---------- */
  let ESC = null, ocup = false, erro = '', pronto = false, sel = null, msA = '';
  const F = { mes: hoje().slice(0, 7), ger: '', base: '', ct: '', eq: '' };
  const lst = k => F[k] ? F[k].split('|') : [], bate = (k, v) => !F[k] || lst(k).includes(v);
  const FILT = [['ger', 'Gerência', 'Todas', v => v], ['ct', 'Contrato (GOMAN)', 'Todos', v => v], ['base', 'Base', 'Todas', v => v], ['eq', 'Equipe', 'Todas', v => v]];

  async function carrega(novo) {
    ocup = true; erro = ''; desenha();
    try { ESC = await api('escala-equipes?de=' + F.mes + '-01&ate=' + fimMes(F.mes) + (novo ? '&novo=1' : '')); pronto = true; }
    catch (e) { erro = e.message; }
    ocup = false; desenha();
  }

  /* ---------- contas ---------- */
  function calcula() {
    const Q = equipes(), L = Q.filter(q => bate('ger', q.g) && bate('base', q.b) && (!F.ct || (q.ct && bate('ct', q.ct))) && bate('eq', q.r));
    const D = []; for (let d = F.mes + '-01', f = fimMes(F.mes); d <= f; d = mais(d, 1)) D.push(d);
    const H = hoje(), ref = D.includes(H) ? H : (H > D[D.length - 1] ? D[D.length - 1] : D[0]);
    const linhas = L.map(q => { const ds = D.map(d => dia(q, d)); const cad = D.map(d => { const j = q.j.length === 7 ? q.j[(wd(d) + 6) % 7] || 0 : 0; return j > 0 && !feriado(q.b, d) && !folgaBase(q, d); });
      return { q, ds, meta: ds.filter(x => ST[x.k][2]).length, cad: cad.filter(Boolean).length, tirou: ds.filter((x, i) => cad[i] && ST[x.k][2] === false).length, somou: ds.filter((x, i) => !cad[i] && ST[x.k][2] === true).length, jor: ds.some(x => x.f === 'j') }; });
    const iR = D.indexOf(ref), noDia = {}; for (const k in ST) noDia[k] = 0; for (const l of linhas) noDia[l.ds[iR].k]++;
    const naJor = ESC && ESC.equipes ? Object.keys(ESC.equipes) : [], cadSet = new Set(Q.map(q => q.r));
    return { Q, L, D, ref, iR, linhas, noDia, semJor: ESC && ESC.ligado && !ESC.erro && ESC.de <= ESC.ate ? L.filter(q => !(ESC.equipes || {})[q.r]).map(q => q.r) : [], foraCad: naJor.filter(r => !cadSet.has(r)).sort(),
      meta: linhas.reduce((a, l) => a + l.meta, 0), cad: linhas.reduce((a, l) => a + l.cad, 0), tirou: linhas.reduce((a, l) => a + l.tirou, 0), somou: linhas.reduce((a, l) => a + l.somou, 0) };
  }

  /* ---------- desenho ---------- */
  function situacaoFonte() {
    if (ocup) return 'Lendo a escala da Jornada…';
    if (!ESC || !ESC.ligado) return 'A ligação com o <b>Controle de Jornada</b> ainda não está ativa: por enquanto o calendário usa só a <b>jornada do cadastro de prefixos</b>.';
    if (ESC.erro) return esc(ESC.erro) + ' Enquanto isso, vale a jornada do cadastro de prefixos.';
    const h = ESC.geradoEm ? new Date(ESC.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }) : '';
    return 'Escala do <b>Controle de Jornada</b> (Gestão Administrativa) lida às <b>' + h + '</b>. A escala vale a partir de <b>' + dSem(ESC.vigencia || '2026-12-16') + '</b>; antes disso, e para equipes ainda sem escala, vale a jornada do cadastro de prefixos.';
  }
  function cartoes(R) {
    const n = R.L.length, c = (k, t, sub) => '<div class="es-k" style="--c:' + ST[k][1] + '"><span>' + t + '</span><strong>' + num(R.noDia[k]) + '</strong><small>' + sub + '</small></div>';
    return '<div class="es-ks"><p class="es-kt">Em <b>' + dSem(R.ref) + '</b>' + (R.ref === hoje() ? ' (hoje)' : '') + ', das ' + pl(n, 'equipe', 'equipes') + ' filtradas:</p><div class="es-kg">' +
      c('trab', 'Trabalhando', 'equipe completa') + c('parc', 'Faltando gente', 'parte da equipe fora') + c('folga', 'De folga', 'repouso da escala') + c('aus', 'Férias / afastamento', 'equipe inteira fora') + c('falta', 'Falta', 'equipe inteira faltou') +
      '<div class="es-k es-km"><span>Dias com meta no mês</span><strong>' + num(R.meta) + '</strong><small>' + (R.tirou || R.somou ? 'O cadastro previa ' + num(R.cad) + '; a escala ' + [R.tirou ? 'tira <b>' + num(R.tirou) + '</b> (folga, férias, afastamento)' : '', R.somou ? 'soma <b>' + num(R.somou) + '</b> (trabalho fora da jornada do cadastro)' : ''].filter(Boolean).join(' e ') : 'igual à jornada do cadastro de prefixos') + '</small></div></div></div>';
  }
  function legenda() { return '<div class="es-lg">' + Object.keys(ST).map(k => '<span><i style="background:' + ST[k][1] + '"></i>' + ST[k][0] + (ST[k][2] === true ? '' : ST[k][2] === false ? ' · sem meta' : '') + '</span>').join('') + '<span><i class="es-ic"></i>Contorno tracejado: pelo cadastro (sem escala na Jornada)</span></div>'; }
  function celTxt(x) { return x.f === 'j' ? (x.k === 'trab' || x.k === 'parc' ? x.t + (x.k === 'parc' ? '/' + x.n : '') : x.k === 'folga' ? 'F' : x.k === 'fer' ? 'FE' : x.k === 'aus' ? 'A' : x.k === 'falta' ? '✖' : '–') : (x.k === 'trab' ? '' : x.k === 'folga' ? 'F' : x.k === 'fer' ? 'FE' : '–'); }
  function celDica(q, d, x) {
    const c = x.cod ? Object.entries(x.cod).sort((a, b) => b[1] - a[1]).map(([k, v]) => v + ' ' + (COD[k] || k)).join(', ') : '';
    return q.r + ' · ' + dSem(d) + ': ' + ST[x.k][0].toLowerCase() + (x.f === 'j' ? ' (' + pl(x.t, 'pessoa trabalhando', 'pessoas trabalhando') + ' de ' + x.n + (c ? ': ' + c : '') + ')' : ' (pelo cadastro de prefixos)') + (ST[x.k][2] === false ? ' · sem meta' : ST[x.k][2] ? ' · com meta' : '');
  }
  /* a tabela leva bk-t para o site não transformá-la em cartões no celular: a grade rola de lado, com a equipe fixa à esquerda */
  function grade(R) {
    if (!R.linhas.length) return '<div class="dcard"><p>Nenhuma equipe com esses filtros.</p></div>';
    const H = hoje(), th = R.D.map(d => '<th scope="col" class="es-d' + (wd(d) === 0 || wd(d) === 6 ? ' fs' : '') + (d === H ? ' hj' : '') + '"><span>' + SEM[wd(d)].slice(0, 1).toUpperCase() + '</span>' + d.slice(8) + '</th>').join('');
    let g = '', h = '';
    for (const l of R.linhas) {
      const q = l.q; if (q.g !== g) { g = q.g; h += '<tr class="es-g"><th scope="rowgroup" colspan="' + (R.D.length + 3) + '"><span>' + esc(g) + '</span></th></tr>'; }
      h += '<tr><th scope="row" class="es-eq"><b>' + esc(q.r) + '</b><small>' + esc([q.b, q.ct].filter(Boolean).join(' · ')) + '</small></th>' + l.ds.map((x, i) => { const d = R.D[i];
        return '<td class="' + (d === H ? 'hj' : '') + '"><button type="button" class="es-c ' + x.k + (x.f === 'c' ? ' cd' : '') + (sel && sel[0] === q.r && sel[1] === d ? ' on' : '') + '" style="--c:' + ST[x.k][1] + '" data-es="cel" data-v="' + q.r + '|' + d + '" title="' + esc(celDica(q, d, x)) + '" aria-label="' + esc(celDica(q, d, x)) + '">' + celTxt(x) + '</button></td>'; }).join('') +
        '<td class="n"><b>' + l.meta + '</b></td><td class="n">' + (l.tirou ? '<span class="es-tr">−' + l.tirou + '</span>' : '') + (l.somou ? (l.tirou ? ' ' : '') + '<span class="es-so">+' + l.somou + '</span>' : '') + (l.tirou || l.somou ? '' : '0') + '</td></tr>';
    }
    return '<div class="es-tw"><table class="es-tb bk-t"><caption class="sr">Situação de cada equipe em cada dia de ' + mesTxt(F.mes) + '</caption><thead><tr><th scope="col" class="es-eq">Equipe</th>' + th + '<th scope="col" class="n" title="Dias em que a equipe tem meta">Com meta</th><th scope="col" class="n" title="Diferença para a jornada do cadastro: dias que a escala tirou (−) ou somou (+) à meta">Escala × cadastro</th></tr></thead><tbody>' + h + '</tbody></table></div>';
  }
  function detalhe(R) {
    if (!sel) return '<p class="es-dt" aria-live="polite">Clique num dia para ver quem da equipe trabalha, folga ou falta.</p>';
    const q = R.Q.find(x => x.r === sel[0]); if (!q) return '';
    const x = dia(q, sel[1]); return '<p class="es-dt" aria-live="polite"><i style="background:' + ST[x.k][1] + '"></i>' + esc(celDica(q, sel[1], x)) + '</p>';
  }
  function conferencia(R) {
    if (!R.semJor.length && !R.foraCad.length) return '';
    const it = (t, l, s) => l.length ? '<details class="es-av"><summary><b>' + l.length + '</b>' + t + '</summary><p>' + s + '</p><div class="es-ls">' + l.map(r => '<span>' + esc(r) + '</span>').join('') + '</div></details>' : '';
    return it('equipes do cadastro ainda sem escala na Jornada', R.semJor, 'Para estas, o calendário usa a jornada do cadastro de prefixos. Quando o DP lançar a escala delas no Controle de Jornada, passam a seguir a escala.') +
      it('equipes na Jornada que não estão no cadastro da Central', R.foraCad, 'A escala existe, mas o prefixo não está em Cadastros (ou está com outro nome). Confira o prefixo nos dois sistemas.');
  }
  const regra = () => '<p class="ge-nt es-nt">Regra usada (proposta): a equipe <b>tem meta</b> no dia em que alguém dela trabalha, mesmo faltando gente, e quando a equipe inteira falta (falta é perda de produção). <b>Não tem meta</b> em folga, repouso, feriado, férias e afastamento da equipe inteira. A escala do Controle de Jornada vale mais que a jornada do cadastro; sem escala, vale o cadastro de prefixos, com feriados e folgas por base. Nenhum nome sai da Gestão Administrativa: chegam só os números de cada equipe.</p>';

  function desenha() {
    const topo = '<div class="ubar es-bar"><div class="ubar-l"><span class="ubar-ic">' + svg(IC.cal) + '</span><div class="ubar-t"><span class="ubar-tag">PRODUÇÃO</span><h2>Calendário das equipes</h2><span>Quem trabalha em cada dia de <b>' + mesTxt(F.mes) + '</b> · base da meta da produção</span></div></div>' + (pronto && !ocup ? '<div class="ubar-r"><button type="button" class="uprint es-mb" data-es="novo">' + svg(IC.ref) + '<span>Ler a escala de novo</span></button></div>' : '') + '</div>';
    const manut = '<p class="pg-mt" role="note"><b>Em manutenção</b> Esta tela ainda está sendo conferida com o Controle de Jornada. As quantidades podem mudar.</p>';
    if (erro) { sec.innerHTML = topo + (window.CGB_ABAS ? window.CGB_ABAS(ID) : '') + manut + '<div class="dcard"><p>' + esc(erro) + '</p><button type="button" class="btn" data-es="denovo">Tentar de novo</button></div>'; pintaFil(null); return; }
    if (!pronto) { sec.innerHTML = topo + (window.CGB_ABAS ? window.CGB_ABAS(ID) : '') + manut + '<div class="gm-sk" role="status" aria-label="Carregando"><i></i><i></i><i></i><i></i></div>'; return; }
    const R = calcula(), at = FILT.filter(x => F[x[0]]), n = el('filtrosN'); if (pag().id === ID && n) { n.hidden = !at.length; n.textContent = at.length; }
    const ch = at.length ? '<div class="ct-fat"><span class="ct-fat-t">Filtros ativos:</span>' + at.map(x => '<button type="button" class="chipf ge-cx" data-es="tira" data-v="' + x[0] + '" aria-label="Tirar o filtro ' + x[1] + '">' + x[1] + ': ' + esc(lst(x[0]).map(x[3]).join(', ')) + '<span class="ge-x"> ✕</span></button>').join('') + '<button type="button" class="btn sm" data-es="limpa">Limpar filtros</button></div>' : '';
    sec.innerHTML = topo + (window.CGB_ABAS ? window.CGB_ABAS(ID) : '') + manut + '<p class="ge-nt ge-sit" role="status">' + situacaoFonte() + '</p>' + ch + cartoes(R) +
      '<div class="pc es-pc"><div class="pch"><div><h4>Equipe × dia</h4><small>Número = pessoas trabalhando (x/y quando falta gente) · F folga · FE feriado · A férias/afastamento · ✖ falta</small></div></div>' + legenda() + detalhe(R) + grade(R) + '</div>' + conferencia(R) + regra();
    pintaFil(R);
  }
  function pintaFil(R) {
    const Q = R ? R.Q : equipes(), un = f => [...new Set(Q.map(f))].filter(Boolean).sort((a, b) => a.localeCompare(b));
    const op = { ger: GER.filter(g => Q.some(q => q.g === g)), ct: ['Spot BDC', 'Spot STI', 'Demais equipes'], base: un(q => q.b), eq: Q.filter(q => bate('ger', q.g) && bate('base', q.b) && (!F.ct || (q.ct && bate('ct', q.ct))) || lst('eq').includes(q.r)).map(q => q.r) };
    const a = document.activeElement, fo = a && fil.contains(a) ? a.id : '';
    fil.innerHTML = '<div class="grp">Mês</div><div class="fld"><label for="es-mes">Mês</label><input type="month" id="es-mes" value="' + F.mes + '"></div><div class="grp">Equipes</div>' +
      FILT.map(([k, t, td, f]) => { const l = lst(k); return '<div class="fld"><span class="ge-fr" id="esl-' + k + '">' + t + (l.length > 1 ? ' <b class="ge-msn">' + l.length + '</b>' : '') + '</span><details class="ge-ms" data-k="' + k + '"' + (msA === k ? ' open' : '') + '><summary aria-labelledby="esl-' + k + ' esv-' + k + '"><span id="esv-' + k + '">' + esc(l.length ? l.map(f).join(', ') : td) + '</span></summary><div class="ge-op" role="group" aria-labelledby="esl-' + k + '">' + op[k].map((v, i) => '<label><input type="checkbox" id="esc-' + k + '-' + i + '" data-k="' + k + '" value="' + esc(v) + '"' + (l.includes(v) ? ' checked' : '') + '><span>' + esc(f(v)) + '</span></label>').join('') + '</div></details></div>'; }).join('');
    if (fo && el(fo)) el(fo).focus({ preventScroll: true });
  }

  /* ---------- ações ---------- */
  const AC = {
    cel: v => { const p = v.split('|'); sel = sel && sel[0] === p[0] && sel[1] === p[1] ? null : p; const s = sec.querySelector('.es-tw'), x = s ? s.scrollLeft : 0, y = s ? s.scrollTop : 0; desenha(); const t = sec.querySelector('.es-tw'); if (t) { t.scrollLeft = x; t.scrollTop = y; } const b = sec.querySelector('[data-es="cel"][data-v="' + v + '"]'); if (b) b.focus({ preventScroll: true }); },
    novo: () => carrega(true), denovo: () => carrega(false),
    tira: k => { F[k] = ''; desenha(); }, limpa: () => { F.ger = F.base = F.ct = F.eq = ''; desenha(); }
  };
  sec.addEventListener('click', e => { const b = e.target.closest('[data-es]'); if (b && AC[b.dataset.es]) AC[b.dataset.es](b.dataset.v, b); });
  fil.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'es-mes') { if (/^\d{4}-\d{2}$/.test(t.value) && t.value !== F.mes) { F.mes = t.value; sel = null; carrega(false); } return; }
    if (t.dataset.k) { const l = lst(t.dataset.k).filter(x => x !== t.value); if (t.checked) l.push(t.value); F[t.dataset.k] = l.join('|'); desenha(); }
  });
  fil.addEventListener('toggle', e => { const d = e.target; if (!d.matches('.ge-ms') || !d.isConnected) return; if (d.open) { msA = d.dataset.k; fil.querySelectorAll('.ge-ms[open]').forEach(x => { if (x !== d) x.open = false; }); } else if (msA === d.dataset.k) msA = ''; }, true);
  fil.addEventListener('limpar', () => { if (pronto) AC.limpa(); });

  const css = document.createElement('style'); css.textContent = `
#escPag .ubar{background:radial-gradient(60% 200% at 60% 120%,rgba(90,170,255,.30),transparent 62%),linear-gradient(135deg,#6a1224,#2c0710)}#escPag .uprint{min-height:40px}#escPag .es-mb{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35)}#escPag .es-mb:hover{background:rgba(255,255,255,.24)}
.es-ks{display:grid;gap:8px}.es-kt{margin:0;font-size:13px;color:var(--muted)}.es-kg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr)) minmax(0,1.7fr);gap:12px}
.es-k{position:relative;display:grid;gap:4px;align-content:start;padding:14px 16px 14px 20px;border:1px solid var(--line);border-radius:18px 18px 18px 6px;background:var(--surface);overflow:hidden}.es-k::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--c)}
.es-k span{font-size:12.5px;font-weight:700;color:var(--muted)}.es-k strong{font-size:28px;line-height:1.1;font-variant-numeric:tabular-nums}.es-k small{font-size:11.5px;color:var(--muted)}.es-km{--c:#6a1224;background:color-mix(in srgb,#6a1224 7%,var(--surface))}.es-km small b{color:var(--fg)}
.es-pc{display:grid;gap:10px;min-width:0}.es-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;font-weight:600;color:var(--muted)}.es-lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}.es-lg .es-ic{border:1.5px dashed var(--muted);background:none}
.es-dt{margin:0;min-height:22px;font-size:13px;font-weight:600}.es-dt i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:8px;vertical-align:-1px}
.es-tw{overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:12px}
#escPag .es-tb{border-collapse:separate;border-spacing:0;font-size:12px;width:max-content;min-width:100%}#escPag .es-tb th,#escPag .es-tb td{padding:3px 2px;border-top:0;border-bottom:1px solid var(--line);text-align:center;background:var(--surface);color:var(--fg);max-width:none;overflow:visible;white-space:nowrap}
#escPag .es-tb thead th{position:sticky;top:0;z-index:2;font-size:11px;font-weight:800;color:var(--muted);padding:6px 2px}#escPag .es-tb thead th span{display:block;font-size:10.5px;font-weight:700}#escPag .es-tb .fs{color:color-mix(in srgb,var(--muted) 70%,transparent)}#escPag .es-tb .hj{background:color-mix(in srgb,#1f86e0 10%,var(--surface))}#escPag .es-tb thead .hj{color:#1f86e0}
#escPag .es-tb .es-eq{position:sticky;left:0;z-index:1;text-align:left;padding:4px 10px;min-width:150px;box-shadow:1px 0 var(--line)}#escPag .es-tb thead .es-eq{z-index:3}.es-eq b{display:block;font-size:12.5px;white-space:nowrap}.es-eq small{display:block;font-size:10.5px;color:var(--muted);font-weight:600;white-space:nowrap}
#escPag .es-tb .es-g span{position:sticky;left:10px}#escPag .es-tb .es-g th{text-align:left;font-size:11.5px;letter-spacing:.06em;color:#fff;background:#6a1224;padding:5px 10px}
#escPag .es-tb .n{padding:3px 8px;font-variant-numeric:tabular-nums;white-space:nowrap}.es-tr{color:#2a78d6;font-weight:800}.es-so{color:#2a8f30;font-weight:800}
.es-c{display:grid;place-items:center;width:28px;height:26px;margin:auto;border:0;border-radius:6px;background:var(--c);color:#fff;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;font-variant-numeric:tabular-nums}
.es-c.cd{background:color-mix(in srgb,var(--c) 18%,var(--surface));color:color-mix(in srgb,var(--c) 75%,var(--fg));outline:1.5px dashed color-mix(in srgb,var(--c) 70%,transparent);outline-offset:-3px}
.es-c.on{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--fg)}.es-c:focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
.es-av{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:4px 18px;font-size:13px}.es-av summary{min-height:40px;display:flex;align-items:center;gap:8px;font-weight:800;cursor:pointer}.es-av summary b{min-width:22px;padding:1px 7px;border-radius:99px;background:#d99100;color:#fff;text-align:center}.es-av p{margin:0 0 8px;color:var(--muted)}.es-ls{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:12px}.es-ls span{padding:3px 8px;border-radius:7px;background:var(--sunken);font-size:12px;font-weight:700}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
#escPag :is(button,summary):focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
@media (max-width:1250px){.es-kg{grid-template-columns:repeat(3,minmax(0,1fr))}.es-km{grid-column:span 3}}@media (max-width:760px){.es-kg{grid-template-columns:repeat(2,minmax(0,1fr))}.es-km{grid-column:span 2}.es-k strong{font-size:22px}#escPag .es-bar .ubar-r{width:100%}#escPag .es-bar .uprint{flex:1;justify-content:center}#escPag .es-bar .uprint span{display:inline}#escPag .es-tb .es-eq{min-width:0;max-width:128px;white-space:normal}#escPag .es-tb .es-eq small{white-space:normal}}`;
  document.head.appendChild(css);

  /* só começa depois do login, quando o cadastro do site já foi lido */
  let espera = 0; const vai = () => { clearTimeout(espera); if (pag().id !== ID) return; if (!X.cadastro().cfgBase) { espera = setTimeout(vai, 400); return; } if (!pronto && !ocup) carrega(false); else desenha(); };
  window.addEventListener('hashchange', vai); new MutationObserver(() => { if (!sec.hidden && !pronto && !erro) vai(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  X.mostrar(); if (!sec.hidden) vai(); // o menu foi montado antes desta tela existir
})();
