'use strict';
/* TME / TMD · Tempos e movimentos (UPS), comparado com a planilha original. Fonte: COI do SIGA resumido no servidor (lib/tempos.js).
   UPS de uma atividade = (TME + TMD) ÷ 10 min. UPS por equipe/dia = soma de (qtde ÷ meses ÷ equipes ÷ 21 dias × UPS), a conta da planilha original.
   Os números da planilha original não ficam no código (é público): são importados pela tela e guardados no banco. */
(function () {
  const COM = ['CORTE LEVE', 'LGN MULTI', 'PLANTÃO 16 HORAS', 'PLANTÃO 8 HORAS'], MIN = 10, UTEIS = 21, CAP = 42, POUCO = 30, FAIXA = 8;
  const SEM = '(sem informação)', DEMAIS = 'Demais (menos de ' + POUCO + ' no período)';
  const norma = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').replace(/\s*-\s*/g, '-').trim().toUpperCase();
  const cod = k => String(k).slice(0, 8);

  /* ---------- planilha original → referência: { tipo: { at: [linha], sub: { código: [linha] } } }, linha = [nome, TME min, TMD min, equipes, qtde, TME Equatorial, TMD Equatorial] */
  const ASSINATURA = [['SEMFLENG', /^(CONSUMIDOR|TRANSFORMADOR|CHAVE|ALIMENTADOR)$/], ['SUSPFORN', /DISJUNTOR|DEBITO PAGO|^SUSPENSAO/], ['LIGANOVA', /VISTORIA/], ['DSBTPDCL', /RETIRADA DE MEDIDOR/], ['INSPTECN', /ANALISADOR|IMPROCEDENTE/], ['RELIGABT', /SERVICO EXECUTADO|MUDANCA DE RAMAL|RELIGADO/], ['MISTEC -', /^(PODA|EXSV|INST|PEND|CHAREL)/]];
  function lerReferencia(abas) {
    const out = {};
    for (const nome of ['GERAL', ...COM]) {
      const ws = abas[nome]; if (!ws) throw new Error('A planilha não tem a aba "' + nome + '".');
      const c = (l, r) => ws[l + r], num = x => x && typeof x.v === 'number' && isFinite(x.v) ? x.v : null, ult = +(/:[A-Z]+(\d+)$/.exec(ws['!ref'] || '') || [0, 0])[1];
      const blocos = []; let at = null;
      for (let r = 1; r <= ult; r++) {
        const b = c('B', r) && c('B', r).v, E = num(c('C', r)), D = num(c('D', r)), eq = num(c('E', r)), n = num(c('F', r));
        if (/^(atividades|abrang.ncia)$/i.test(String(b || '').trim())) { at = []; blocos.push(at); continue; }
        if (!at || E == null || D == null || !eq || !n) continue;
        const k = c('K', r), kE = k && /^\$?C\$?\d+$/.test(k.f || '') ? null : num(k); /* referência que só copia o tempo da própria CGB não é referência */
        at.push([String(b || SEM).trim(), E * 1440, D * 1440, eq, n, kE == null ? null : kE * 1440, num(c('M', r)) == null ? null : num(c('M', r)) * 1440]);
      }
      if (!blocos.length || !blocos[0].length || !/^[A-Z]{6,9} - /.test(blocos[0][0][0])) throw new Error('Não encontrei a tabela de atividades na aba "' + nome + '".');
      const sub = {};
      for (const B of blocos.slice(1)) { const p = ASSINATURA.map(([k, re]) => [k, B.reduce((s, x) => s + (re.test(norma(x[0])) ? x[4] : 0), 0)]).sort((a, b) => b[1] - a[1])[0]; if (p[1]) sub[p[0]] = B; }
      out[nome] = { at: blocos[0], sub };
    }
    return out;
  }

  /* ---------- contas */
  const ups = (E, D) => (E + D) / MIN;
  /* no plantão de 16 horas, manhã (M) e tarde (T) do mesmo prefixo são uma equipe só */
  const posto = (rec, tipo) => tipo === 'PLANTÃO 16 HORAS' ? rec.slice(0, -1) : rec;
  const doTipo = (t, sel) => sel === 'GERAL' ? COM.includes(t) : t === sel;
  /* meses do período: mês com até 2 dias faltando vale 1; mês pela metade vale a parte que tem */
  function meses(M, ms) { let s = 0; for (const m of ms) { const tot = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(); s += M[m].nd >= tot - 2 ? 1 : M[m].nd / tot; } return s; }
  function linhas(M, ms) { const L = []; for (const m of ms) { const S = M[m].S; for (const r of M[m].R) L.push({ rec: S[r[0]], t: S[r[1]], K: S[r[2]], s: S[r[3]], cd: S[r[4]], sit: r[5], n: r[6], E: r[7], D: r[8] }); } return L; }
  function agrupar(L, fn) {
    const g = {};
    for (const x of L) { const k = fn(x), e = g[k] || (g[k] = { k, n: 0, E: 0, D: 0, q: new Set() }); e.n += x.n; e.E += x.E; e.D += x.D; e.q.add(posto(x.rec, x.t)); }
    return Object.values(g).map(e => fechar({ k: e.k, n: e.n, E: e.E / e.n, D: e.D / e.n, eq: e.q.size })).sort((a, b) => b.n - a.n);
  }
  const fechar = e => { e.u = ups(e.E, e.D); return e; };
  const daRef = L => (L || []).map(x => fechar({ k: x[0], E: x[1], D: x[2], eq: x[3], n: x[4], xE: x[5], xD: x[6] }));
  const porDia = (e, nm) => e.n / nm / e.eq / UTEIS;
  /* total por equipe/dia; o plantão de 16 horas divide por 2 porque a equipe tem dois turnos */
  function totais(A, nm, tipo) { const v = tipo === 'PLANTÃO 16 HORAS' ? 2 : 1, n = A.reduce((s, e) => s + e.n, 0), t = A.reduce((s, e) => s + e.n * (e.E + e.D), 0); return { n, at: A.reduce((s, e) => s + porDia(e, nm), 0) / v, up: A.reduce((s, e) => s + porDia(e, nm) * e.u, 0) / v, tma: n ? t / n : null }; }
  const casar = (A, B, ch) => { const m = new Map(B.map(b => [ch(b.k), b])), o = A.map(a => { const b = m.get(ch(a.k)); if (b) m.delete(ch(a.k)); return { k: a.k, a, b: b || null }; }); for (const b of m.values()) o.push({ k: b.k, a: null, b }); return o; };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { lerReferencia, linhas, agrupar, daRef, totais, meses, casar, norma, cod, doTipo }; return; }

  /* ---------- tela */
  const { ctApi, ok, pag, esc, dataBR, dKpi, tmF, tMun, topoAtualizar, prefixos, pode } = window.FAROL_TMOV;
  const F = { tipo: 'GERAL', de: '', ate: '', base: '', at: 'SEMFLENG', v: 's', rm: 12 };
  const el = id => document.getElementById(id), n0 = v => Math.round(v).toLocaleString('pt-BR'), n1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n2 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nq = v => v < 10 ? n1(v) : n0(v);
  const MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], mes = m => MS[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
  const CURTO = { 'SEMFLENG': 'Emergencial', 'SUSPFORN': 'Corte', 'MISTEC -': 'Miscelânea', 'RELIGABT': 'Religação BT', 'LIGANOVA': 'Ligação nova + OC', 'DSBTPDCL': 'Desligamento (DS)', 'REATIVAC': 'Reativação', 'INSPTECN': 'Inspeção (IS)', 'MUDMEDLC': 'Mudança de medidor', 'NIVELTEN': 'Nível de tensão', 'TROCPABT': 'Troca de padrão', 'DESLORAM': 'Deslocamento de ramal', 'LIGPROVI': 'Ligação provisória', 'DSBTPROV': 'Deslig. provisória', 'PDARVOBT': 'Poda de árvore BT', 'DSTEMPOR': 'Deslig. temporário', 'RELIGAAT': 'Religação AT' };
  const curto = k => CURTO[cod(k)] || String(k).replace(/^[A-Z]{6,9} - /, '');
  const TIPO = { 'GERAL': 'Geral', 'CORTE LEVE': 'Corte leve', 'LGN MULTI': 'LGN Multi', 'PLANTÃO 16 HORAS': 'Plantão 16 h', 'PLANTÃO 8 HORAS': 'Plantão 8 h', 'CORTE SEED MONEY': 'Seed Money', 'PLANTÃO MOTO': 'Plantão moto' }, nTipo = t => TIPO[t] || t;
  let D = null, erro = '', carga = null, em0 = 0, X = null;

  async function carregar() {
    await claude.use('db'); /* só responde depois do login */
    let j, voltas = 0;
    do {
      j = await ctApi('tempos');
      if (j.falta && !D) aviso('Preparando o histórico: ' + (j.total - j.falta) + ' de ' + j.total + ' dias prontos. Isso só acontece na primeira vez.');
    } while (j.falta && ++voltas < 80);
    if (j.falta) throw new Error('o preparo do histórico não terminou; abra a página de novo para continuar');
    const ms = Object.keys(j.meses).sort(), acompanha = !D || (F.ate === D.ms[D.ms.length - 1]);
    D = { M: j.meses, ms, em: j.em, ref: j.ref, ult: ms.length ? j.meses[ms[ms.length - 1]].ult : '' }; erro = ''; em0 = Date.now();
    if (acompanha && ms.length) { F.ate = ms[ms.length - 1]; F.de = ms[Math.max(0, ms.length - 12)]; }
  }
  function buscar() { if (!carga && (!D || Date.now() - em0 > 300000)) carga = carregar().catch(e => { console.error('tempos', e); erro = e.message || String(e); }).finally(() => { carga = null; pintar(); try { topoAtualizar(); } catch (e) { /* topo ainda não montado */ } }); }
  function mostrar() { montar(); buscar(); pintar(); }
  function aviso(t) { const x = el('tuMsg'); if (x) x.textContent = t; }

  function montar() {
    const p = el('tuPag'); if (p.dataset.ok) return; p.dataset.ok = '1';
    const cartao = (t, s, id, extra) => '<div class="dcard"><div class="dch" style="flex-wrap:wrap"><div style="flex:1;min-width:220px"><h4 id="' + id + 'T">' + t + '</h4><small id="' + id + 'S">' + s + '</small></div>' + (extra || '') + '</div><div id="' + id + '"></div></div>';
    p.innerHTML = '<div class="ubar"><div class="ubar-t"><h2>Tempos e movimentos</h2><span id="tuSub">TME, TMD e UPS comparados com a planilha original</span></div><div class="ubar-r"><button class="btn" type="button" id="b-tuImp" style="color:var(--fg)" hidden>Importar planilha original</button><button class="btn" type="button" id="b-tuXls" style="color:var(--fg)">Baixar Excel</button><input type="file" id="tuArq" accept=".xlsx" hidden></div></div>'
      + '<div class="panel" style="padding:14px 16px"><div class="cad-fil" style="margin:0"><div class="fld"><label id="tuTpL">Tipo de equipe</label><div class="seg tu-seg" id="tuTp" role="group" aria-labelledby="tuTpL"></div></div>'
      + '<div class="fld"><label for="tuDe">De</label><select id="tuDe"></select></div><div class="fld"><label for="tuAte">Até</label><select id="tuAte"></select></div><div class="fld"><label for="tuBase">Base</label><select id="tuBase"></select></div><button type="button" class="btn" id="b-tuLimpa" style="align-self:end">Limpar filtros</button></div></div>'
      + '<div class="panel" id="tuVazio"><div class="empty" id="tuMsg">Carregando…</div></div><div id="tuCorpo" style="display:grid;gap:16px;min-width:0" hidden><div id="tuSemRef" class="panel" hidden></div><div class="dkg" id="tuK"></div>'
      + '<div class="xg2">' + cartao('UPS por atividade: antes e agora', '', 'tuG') + cartao('Por tipo de equipe', '', 'tuT') + '</div>'
      + cartao('Atividades', '', 'tuA', '<div class="fld"><label id="tuRmL">Meses da planilha original</label><div class="seg" id="tuRm" role="group" aria-labelledby="tuRmL"><button type="button" data-m="12" title="Como a planilha calcula hoje">12</button><button type="button" data-m="14" title="Jun/23 a jul/24, como diz o título dela">14</button></div></div>')
      + cartao('Detalhe', '', 'tuD', '<div class="seg" id="tuV" role="group" aria-label="Como abrir a ligação nova"><button type="button" data-v="s">Conclusão</button><button type="button" data-v="c">Code</button><button type="button" data-v="cc">Code e conclusão</button></div>')
      + '<details class="dcard tu-cr"><summary>Como esta conta é feita</summary><ul id="tuCr"></ul></details></div>';
    const st = document.createElement('style');
    st.textContent = '#tuPag .tu-seg{flex-wrap:wrap}#tuPag .cad-fil .fld{min-width:120px}.tu-g{display:grid;gap:2px}.tu-r{display:grid;grid-template-columns:150px minmax(0,1fr) 112px;gap:12px;align-items:center;padding:6px;border:0;border-bottom:1px dashed var(--line);background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:8px;width:100%}.tu-r:hover,.tu-r.on{background:var(--sunken)}.tu-r:focus-visible{outline:2px solid var(--accent);outline-offset:1px}.tu-r>b{font-size:13px}.tu-b{display:grid;gap:3px}.tu-b i{display:block;height:8px;border-radius:0 4px 4px 0;min-width:2px}.tu-b i.a,.tu-lg i.a{background:var(--soft)}.tu-b i.n,.tu-lg i.n{background:var(--accent-bg)}html[data-tema="escuro"] .tu-b i.n,html[data-tema="escuro"] .tu-lg i.n{background:#d08a98}html[data-tema="escuro"] .tu-b i.a,html[data-tema="escuro"] .tu-lg i.a{background:#6a6a70}.tu-vv{text-align:right;font-variant-numeric:tabular-nums;font-size:13px}.tu-vv small{display:block;color:var(--muted);font-size:11.5px}.tu-lg{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-bottom:6px}.tu-lg i{display:inline-block;width:12px;height:8px;border-radius:2px;margin-right:6px}'
      + '#tuPag .tqt td.nm{white-space:normal;min-width:210px}#tuPag .tqt td small{color:var(--muted);display:block}#tuPag .tqt tbody tr[data-at]{cursor:pointer}#tuPag .tqt tbody tr[data-at]:hover td{background:var(--sunken)}#tuPag .tqt tr.on td:first-child{box-shadow:inset 3px 0 0 var(--accent)}#tuPag .tqt .g{border-left:1px solid var(--line)}#tuPag .tqt .at0{color:var(--muted)}.tu-cr summary{font-weight:800;cursor:pointer}.tu-cr ul{margin:0;padding-left:18px;display:grid;gap:6px;font-size:13px}#tuCorpo .dcard,#tuCorpo .xg2{min-width:0}#tuCorpo .xg2{align-items:start}@media(max-width:1200px){#tuCorpo .xg2{grid-template-columns:minmax(0,1fr)}}@media(max-width:760px){.tu-r{grid-template-columns:104px minmax(0,1fr) 92px;gap:8px}}';
    document.head.appendChild(st);
    const seg = (id, a, fn) => el(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fn(b.dataset[a]); pintar(); } });
    seg('tuTp', 't', v => F.tipo = v); seg('tuRm', 'm', v => F.rm = +v); seg('tuV', 'v', v => F.v = v);
    el('tuDe').onchange = e => { F.de = e.target.value; if (F.de > F.ate) F.ate = F.de; pintar(); }; el('tuAte').onchange = e => { F.ate = e.target.value; if (F.ate < F.de) F.de = F.ate; pintar(); }; el('tuBase').onchange = e => { F.base = e.target.value; pintar(); };
    el('b-tuLimpa').onclick = () => { F.tipo = 'GERAL'; F.base = ''; if (D && D.ms.length) { F.ate = D.ms[D.ms.length - 1]; F.de = D.ms[Math.max(0, D.ms.length - 12)]; } pintar(); };
    for (const id of ['tuG', 'tuA']) { const f = e => { const b = e.target.closest('[data-at]'); if (b) { F.at = b.dataset.at; pintar(); el('tuDT').scrollIntoView({ behavior: 'smooth', block: 'center' }); } }; el(id).addEventListener('click', f); el(id).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr')) f(e); }); }
    el('b-tuXls').onclick = baixar; el('b-tuImp').onclick = () => el('tuArq').click(); el('tuArq').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importar(f); };
    el('tuSemRef').addEventListener('click', e => { if (e.target.closest('[data-imp]')) el('tuArq').click(); });
  }

  async function importar(f) {
    const b = el('b-tuImp'); b.disabled = true;
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }), T = lerReferencia(wb.Sheets), dados = { rot: 'jun/23 a jul/24', arquivo: f.name, em: new Date().toISOString(), T };
      await ctApi('doc?c=tmov', { method: 'POST', body: { id: 'ref', dados } });
      if (D) D.ref = dados; window.FAROL_TMOV.toast('Planilha original importada.');
    } catch (e) { window.FAROL_TMOV.toast('Não importei a planilha: ' + (e.message || e)); }
    b.disabled = false; pintar();
  }

  /* variação de tempo: 8% ou mais acima fica vermelho, 8% ou mais abaixo fica verde (igual às outras telas de TME e TMD); com poucas atividades não pinta */
  const vr = (a, b) => a == null || b == null || !a ? null : (b - a) / a, cem = v => Math.round(v * 100), pc = v => v == null ? '–' : (cem(v) > 0 ? '+' : cem(v) < 0 ? '−' : '') + Math.abs(cem(v)) + '%';
  const celV = (a, b, pouco) => { const v = vr(a, b); return '<td class="n' + (v == null || pouco ? ' muted' : cem(v) >= FAIXA ? ' tq-r' : cem(v) <= -FAIXA ? ' tq-g' : '') + '"' + (pouco && v != null ? ' title="Poucas atividades: a média oscila muito"' : '') + '>' + pc(v) + '</td>'; };
  const cel = (v, f, cls) => '<td class="n ' + (cls || '') + '">' + (v == null || !isFinite(v) ? '–' : f(v)) + '</td>';
  const tri = (a, b, k, f, pouco) => cel(a && a[k], f, 'g at0') + cel(b && b[k], f, 'tqb') + celV(a && a[k], b && b[k], pouco);
  const base = rec => { const c = prefixos(), i = c && c[rec]; return i ? i.base : ''; };

  /* junta o que a tela usa: linhas do período filtradas e a referência */
  function preparar() {
    const ms = D.ms.filter(m => m >= F.de && m <= F.ate), vale = rec => ok(rec) && (!F.base || base(rec) === F.base), T = linhas(D.M, ms).filter(x => vale(x.rec)), L = T.filter(x => x.sit === 0), nm = meses(D.M, ms), R = D.ref && D.ref.T, Q = {};
    for (const m of ms) { const S = D.M[m].S; for (const q of D.M[m].Q) if (vale(S[q[0]])) Q[S[q[1]]] = (Q[S[q[1]]] || 0) + q[2]; }
    return { ms, nm, T, L, R, Q, rot: ms.length ? (ms.length === 1 ? mes(ms[0]) : mes(ms[0]) + ' a ' + mes(ms[ms.length - 1])) : '' };
  }

  function pintar() {
    if (!el('tuPag').dataset.ok) return;
    el('b-tuImp').hidden = !pode(); el('b-tuImp').textContent = D && D.ref ? 'Trocar planilha original' : 'Importar planilha original';
    const pronto = D && D.ms.length; el('tuVazio').hidden = !!pronto; el('tuCorpo').hidden = !pronto;
    if (!pronto) { if (erro) aviso('Não foi possível carregar: ' + erro); else if (D) aviso('Ainda não há COI no banco.'); return; }
    const P = X = preparar(), refRot = D.ref ? D.ref.rot : 'planilha original';
    const tipos = ['GERAL', ...COM, ...[...new Set(D.ms.flatMap(m => D.M[m].Q.map(q => D.M[m].S[q[1]])))].filter(t => !COM.includes(t)).sort()];
    el('tuTp').innerHTML = tipos.map(t => '<button type="button" data-t="' + esc(t) + '" aria-pressed="' + (t === F.tipo) + '">' + esc(nTipo(t)) + '</button>').join('');
    const op = (id, v, s) => { el(id).innerHTML = v.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === s ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join(''); };
    op('tuDe', D.ms.map(m => [m, mes(m)]), F.de); op('tuAte', D.ms.map(m => [m, mes(m)]), F.ate);
    const bs = [...new Set(D.ms.flatMap(m => D.M[m].Q.map(q => base(D.M[m].S[q[0]]))))].filter(Boolean).sort(); op('tuBase', [['', 'Todas'], ...bs.map(b => [b, tMun(b)])], F.base);
    el('tuSub').innerHTML = esc(P.rot) + ' · dados até <b>' + dataBR(D.ult) + '</b>' + (D.ref ? ' · comparado com a planilha de ' + esc(refRot) : '');
    el('tuSemRef').hidden = !!D.ref; el('tuSemRef').innerHTML = D.ref ? '' : '<div class="empty">A comparação aparece depois que a planilha original (Tempos e Movimentos - STC - Reg Centro) for importada.' + (pode() ? '<br><button type="button" class="btn" data-imp style="margin-top:10px">Importar planilha original</button>' : ' Peça a quem administra o site.') + '</div>';
    el('tuRm').parentElement.hidden = !D.ref; el('tuRm').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === F.rm)));

    const r = P.R && P.R[F.tipo], A = agrupar(P.L.filter(x => doTipo(x.t, F.tipo)), x => x.K), B = daRef(r && r.at), C = casar(A, B, cod);
    const ta = totais(A, P.nm, F.tipo), tb = B.length ? totais(B, F.rm, F.tipo) : null;
    /* mesmo mix: o que as atividades de agora levariam nos tempos da planilha */
    const cm = C.filter(c => c.a && c.b), qn = cm.reduce((s, c) => s + c.a.n, 0), mAnt = qn ? cm.reduce((s, c) => s + c.a.n * (c.b.E + c.b.D), 0) / qn : null, mAgo = qn ? cm.reduce((s, c) => s + c.a.n * (c.a.E + c.a.D), 0) / qn : null;
    const med = (L, k) => { const n = L.reduce((s, e) => s + e.n, 0); return n ? L.reduce((s, e) => s + e.n * e[k], 0) / n : null; };
    const dl = (a, b, tempo) => { const v = vr(a, b); return v == null ? null : [pc(v) + ' vs. planilha', tempo && Math.abs(cem(v)) >= FAIXA ? (v > 0 ? 'mal' : 'ok') : '']; };
    const tr = v => v == null ? '–' : v;
    el('tuK').innerHTML = dKpi({ k: 'prog', t: 'UPS por equipe/dia', v: n1(ta.up), dest: 1, d: dl(tb && tb.up, ta.up), l: [['Planilha', tb ? n1(tb.up) : '–'], ['Atividades por equipe/dia', n1(ta.at) + (tb ? ' (era ' + n1(tb.at) + ')' : '')]] })
      + dKpi({ k: 'ent', t: 'TME médio', v: tmF(med(A, 'E')), d: dl(med(B, 'E'), med(A, 'E'), 1), l: [['Planilha', tmF(med(B, 'E'))], ['Atividades', n0(ta.n)]] })
      + dKpi({ k: 'mapa', t: 'TMD médio', v: tmF(med(A, 'D')), d: dl(med(B, 'D'), med(A, 'D'), 1), l: [['Planilha', tmF(med(B, 'D'))], ['TME + TMD', tmF(ta.tma)]] })
      + dKpi({ k: 'res', t: 'Tempo com os mesmos serviços', v: tr(pc(vr(mAnt, mAgo))), l: [['Nos tempos da planilha', tmF(mAnt)], ['Nos tempos de agora', tmF(mAgo)]] });

    /* gráfico */
    const G = C.filter(c => c.a && c.a.n >= POUCO).slice(0, 14), mx = Math.max(1, ...G.flatMap(c => [c.a.u, c.b ? c.b.u : 0]));
    el('tuGS').textContent = nTipo(F.tipo) + ' · 1 UPS = 10 min de execução e deslocamento · da atividade mais frequente à menos · clique para abrir';
    el('tuG').innerHTML = '<div class="tu-lg">' + (B.length ? '<span><i class="a"></i>Planilha (' + esc(refRot) + ')</span>' : '') + '<span><i class="n"></i>' + esc(P.rot) + '</span></div><div class="tu-g">' + (G.map(c => { const v = vr(c.b && c.b.u, c.a.u); return '<button type="button" class="tu-r' + (cod(c.k) === F.at ? ' on' : '') + '" data-at="' + esc(cod(c.k)) + '" title="' + esc(c.k) + '"><b>' + esc(curto(c.k)) + '</b><span class="tu-b">' + (c.b ? '<i class="a" style="width:' + (c.b.u / mx * 100).toFixed(1) + '%"></i>' : '') + '<i class="n" style="width:' + (c.a.u / mx * 100).toFixed(1) + '%"></i></span><span class="tu-vv"><b>' + n2(c.a.u) + '</b><small>' + (c.b ? 'era ' + n2(c.b.u) + ' · ' + pc(v) : 'sem comparação') + '</small></span></button>'; }).join('') || '<div class="empty">Sem atividades neste filtro.</div>') + '</div>';

    /* por tipo de equipe */
    P.tipos = tipos.slice(1).map(t => { const a = agrupar(P.L.filter(x => x.t === t), x => x.K), b = daRef(P.R && P.R[t] && P.R[t].at), up = s => P.T.filter(x => x.t === t && x.sit === s).reduce((z, x) => z + (x.E + x.D) / MIN, 0), q = P.Q[t] || 0; return { t, a: totais(a, P.nm, t), b: b.length ? totais(b, F.rm, t) : null, eq: new Set(P.L.filter(x => x.t === t).map(x => posto(x.rec, t))).size, eqb: b.length ? Math.max(...b.map(x => x.eq)) : null, q, ex: q ? up(0) / q : null, tot: q ? (up(0) + up(1)) / q : null }; }).filter(x => x.a.n);
    el('tuTS').textContent = 'UPS por equipe/dia · capacidade de ' + CAP + ' UPS (7 h úteis)';
    el('tuT').innerHTML = '<div class="tw"><table class="utab tqt"><thead><tr><th rowspan="2">Tipo</th><th colspan="2" class="c">Equipes</th><th colspan="3" class="c">Método da planilha</th><th colspan="2" class="c">Por dia trabalhado</th></tr><tr><th class="n">Antes</th><th class="n">Agora</th><th class="n">Antes</th><th class="n">Agora</th><th class="n">Var.</th><th class="n">UPS</th><th class="n" title="UPS executadas e de visitas não executadas ÷ 42">Ocupação</th></tr></thead><tbody>'
      + P.tipos.map(x => '<tr><td class="nw"><b>' + esc(nTipo(x.t)) + '</b></td>' + cel(x.eqb, n0, 'g at0') + cel(x.eq, n0, 'tqb') + cel(x.b && x.b.up, n1, 'g at0') + cel(x.a.up, n1, 'tqb') + '<td class="n">' + pc(vr(x.b && x.b.up, x.a.up)) + '</td>' + cel(x.ex, n1, 'g') + cel(x.tot == null ? null : x.tot / CAP * 100, v => n0(v) + '%') + '</tr>').join('') + '</tbody></table></div><p class="muted" style="font-size:12px;margin:8px 0 0">O método da planilha divide por todas as equipes do período e por 21 dias. Plantão trabalha todos os dias, por isso passa de 42. A leitura por dia trabalhado divide só pelos dias em que a equipe teve atividade.</p>';

    /* atividades */
    const cab = (h, eqtl) => '<thead><tr><th rowspan="2">' + h + '</th><th colspan="3" class="c">TME</th><th colspan="3" class="c">TMD</th><th colspan="3" class="c">UPS por atividade</th><th colspan="2" class="c">Qtde por mês</th><th colspan="2" class="c">Por equipe/dia</th>' + (eqtl ? '<th colspan="3" class="c">Equatorial (referência)</th>' : '') + '</tr><tr>' + '<th class="n">Antes</th><th class="n">Agora</th><th class="n">Var.</th>'.repeat(3) + '<th class="n">Antes</th><th class="n">Agora</th>'.repeat(2) + (eqtl ? '<th class="n">TME</th><th class="n">TMD</th><th class="n">UPS</th>' : '') + '</tr></thead>';
    const cAcima = (v, a, f, pouco) => v == null ? '<td class="n muted">–</td>' : '<td class="n' + (a == null || pouco ? '' : a > v ? ' tq-r' : ' tq-g') + '" title="' + (a == null ? '' : 'Agora ' + (a > v ? 'acima' : 'abaixo') + ' da referência') + '">' + f(v) + '</td>';
    const lin = (c, nm, at, eqtl) => { const { a, b } = c, po = !a || !b || a.n < POUCO || b.n < POUCO, xE = b && b.xE, xD = b && b.xD; return '<tr' + (at ? ' data-at="' + esc(cod(c.k)) + '" tabindex="0"' + (cod(c.k) === F.at ? ' class="on"' : '') : '') + '><td class="nm">' + nm + '</td>' + tri(b, a, 'E', tmF, po) + tri(b, a, 'D', tmF, po) + tri(b, a, 'u', n2, po) + cel(b && b.n / F.rm, nq, 'g at0') + cel(a && a.n / P.nm, nq) + cel(b && porDia(b, F.rm), n2, 'g at0') + cel(a && porDia(a, P.nm), n2) + (eqtl ? cAcima(xE, a && a.E, tmF, a && a.n < POUCO) + cAcima(xD, a && a.D, tmF, a && a.n < POUCO) + cAcima(xE != null && xD != null ? ups(xE, xD) : null, a && a.u, n2, a && a.n < POUCO) : '') + '</tr>'; };
    P.C = C; el('tuAT').textContent = 'Atividades · ' + nTipo(F.tipo); el('tuAS').textContent = 'Antes = planilha de ' + refRot + ' · Agora = ' + P.rot + ' · vermelho = 8% ou mais acima, verde = 8% ou mais abaixo · clique numa linha para abrir';
    el('tuA').innerHTML = '<div class="tw" style="max-height:640px"><table class="utab tqt">' + cab('Atividade') + '<tbody>' + C.map(c => lin(c, '<b>' + esc(curto(c.k)) + '</b><small>' + esc(cod(c.k) === 'LIGANOVA' ? 'LIGANOVA e ORCNXBTN' : cod(c.k).replace(' -', '')) + '</small>', 1)).join('') + '</tbody></table></div>';

    /* detalhe */
    if (!C.some(c => cod(c.k) === F.at) && C[0]) F.at = cod(C[0].k);
    const at = C.find(c => cod(c.k) === F.at), liga = F.at === 'LIGANOVA', v = liga ? F.v : 's'; el('tuV').hidden = !liga; el('tuV').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    if (!at) { P.S = []; el('tuD').innerHTML = ''; return; }
    const Lt = P.L.filter(x => doTipo(x.t, F.tipo) && cod(x.K) === F.at), sb = v === 's' ? daRef(r && r.sub[F.at]) : [], temRef = new Set(sb.map(b => norma(b.k)));
    let S = agrupar(Lt, x => v === 'cc' ? x.cd.replace('\n', ' · ') : v === 'c' ? x.cd.split('\n')[0] : x.s);
    if (v === 's') { const pq = new Set(S.filter(s => s.n < POUCO && !temRef.has(norma(s.k))).map(s => s.k)); if (pq.size > 1) { S = agrupar(Lt, x => pq.has(x.s) ? DEMAIS : x.s); S.sort((a, b) => (a.k === DEMAIS) - (b.k === DEMAIS)); } }
    const DC = casar(S, sb, norma), eqtl = F.tipo === 'GERAL' && sb.some(b => b.xE != null || b.xD != null); P.S = DC;
    el('tuDT').textContent = curto(at.k) + ' · ' + nTipo(F.tipo); el('tuDS').textContent = (F.at === 'SEMFLENG' ? 'Por abrangência' : F.at === 'MISTEC -' ? 'Por code' : v === 's' ? 'Por conclusão' : v === 'c' ? 'Por code' : 'Por code e conclusão, com os nomes do SIGA') + (!D.ref || sb.length ? '' : ' · a planilha original não abre este detalhe') + (eqtl ? ' · na referência Equatorial, vermelho = estamos acima dela, verde = abaixo' : '');
    el('tuD').innerHTML = '<div class="tw" style="max-height:640px"><table class="utab tqt">' + cab('Detalhe', eqtl) + '<tbody>' + lin(at, '<b>Total da atividade</b>', 0, eqtl).replace('<tr>', '<tr class="tgr">') + DC.map(c => lin(c, esc(c.k), 0, eqtl)).join('') + '</tbody></table></div>';

    el('tuCr').innerHTML = ['<b>TME</b> é a média da Duração e <b>TMD</b>, a média do Tempo de Deslocamento. <b>UPS</b> = (TME + TMD) ÷ 10 minutos.', '<b>UPS por equipe/dia</b> segue a planilha original: quantidade ÷ meses ÷ equipes que fizeram a atividade ÷ 21 dias × UPS, somando todas as atividades. No plantão de 16 horas, manhã e tarde são uma equipe e o total é dividido por 2. O Geral não tem essa divisão, por isso não se compara com a capacidade de 42.', 'Conta o que está <b>concluído</b>. No corte entra também a visita com débito pago, como na planilha. Ficam fora: sobras, baixa por rajada, corte sem conclusão e miscelânea não executada.', '<b>Geral</b> soma Corte leve, LGN Multi, Plantão 16 h e Plantão 8 h, os mesmos da planilha. O tipo de cada equipe vem do cadastro, na data do serviço. Prefixo fora do cadastro ou de fora da CGB não entra.', '<b>Ligação nova</b> soma LIGANOVA e ORCNXBTN. As conclusões que mudaram de nome aparecem com o nome antigo. As visitas "Possui rede" não existiam na planilha e são bem mais curtas.', '<b>Meses da planilha:</b> ela divide por 12, mas o título diz jun/23 a jul/24, que são 14. Em 14, quantidades e UPS por equipe/dia de antes caem cerca de 14%. TME, TMD e UPS por atividade não mudam.', '<b>Tempo com os mesmos serviços</b> aplica os tempos da planilha à quantidade atual de cada atividade. Mostra a mudança de tempo sem o efeito de fazer mais de um serviço do que de outro.', F.base ? 'Com uma base escolhida, "antes" continua sendo a planilha inteira, porque ela não separa por base.' : 'A planilha não separa por base: ao escolher uma base, "antes" continua sendo a planilha inteira.', 'O dia de hoje não entra, porque ainda está em andamento.'].map(t => '<li>' + t + '</li>').join('');
  }

  function baixar() {
    if (!X || !D || !D.ms.length) return; const wb = XLSX.utils.book_new(), P = X, h = v => v == null ? null : v / 1440;
    const aba = (L, nome, col) => { const ws = XLSX.utils.aoa_to_sheet([[col, 'TME antes', 'TME agora', 'TMD antes', 'TMD agora', 'UPS antes', 'UPS agora', 'Variação da UPS', 'Qtde antes', 'Qtde agora', 'Qtde/mês antes', 'Qtde/mês agora', 'Equipes antes', 'Equipes agora', 'Qtde/equipe/dia antes', 'Qtde/equipe/dia agora']].concat(L.map(({ k, a, b }) => [k, h(b && b.E), h(a && a.E), h(b && b.D), h(a && a.D), b && b.u, a && a.u, a && b ? vr(b.u, a.u) : null, b && b.n, a && a.n, b && b.n / F.rm, a && a.n / P.nm, b && b.eq, a && a.eq, b && porDia(b, F.rm), a && porDia(a, P.nm)])));
      for (const k in ws) { const m = /^([A-Z]+)(\d+)$/.exec(k); if (!m || m[2] === '1' || ws[k].t !== 'n') continue; ws[k].z = 'BCDE'.includes(m[1]) ? '[h]:mm:ss' : m[1] === 'H' ? '0%' : 'IJMN'.includes(m[1]) ? '#,##0' : '#,##0.00'; } ws['!cols'] = [{ wch: 60 }, ...Array(15).fill({ wch: 14 })]; XLSX.utils.book_append_sheet(wb, ws, nome); };
    aba(P.C, 'Atividades', 'Atividade'); if (P.S && P.S.length) aba(P.S, 'Detalhe', curto((P.C.find(c => cod(c.k) === F.at) || { k: '' }).k));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(P.tipos.map(x => ({ 'Tipo de equipe': nTipo(x.t), 'Equipes antes': x.eqb, 'Equipes agora': x.eq, 'Atividades agora': x.a.n, 'UPS/equipe/dia antes': x.b && x.b.up, 'UPS/equipe/dia agora': x.a.up, 'Dias trabalhados (equipe-dia)': x.q, 'UPS por dia trabalhado': x.ex, 'Ocupação com não executadas': x.tot == null ? null : x.tot / CAP }))), 'Tipos de equipe');
    XLSX.writeFile(wb, 'tempos-e-movimentos-' + F.de + '-a-' + F.ate + '.xlsx');
  }
  window.TMOV = { mostrar, pintar, em: () => D && D.em };
  if (pag().id === 'tempos-ups') mostrar(); /* aberta direto pelo endereço: o menu é montado antes desta tela existir */
})();
