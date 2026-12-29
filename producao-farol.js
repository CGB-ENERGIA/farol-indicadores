/* =========================================================
   Central de Indicadores · Produção GOMAN (21/12/2026)
   Cópia do Power BI "Relatório de Produção": as mesmas páginas (Monitoramento de Produção, Resultado Financeiro,
   Diário Financeiro, Report Semanal, Visão por Equipe e Controle dos Dados), as mesmas contas (medidas do Power BI)
   e as mesmas cores de situação. UMA troca pedida pelo usuário: quem trabalhou no dia pode vir da escala do
   Controle de Jornada (Gestão Administrativa) em vez do X marcado à mão — dá para desligar e ver igual ao Power BI.
   Contas (do modelo do Power BI):
   - META de cada equipe no dia = meta do mês do SUBTIPO ÷ dias úteis do mês × peso do dia × (0 em feriado municipal da base);
     frequência X ou M tem meta, P não. Dias úteis: feriado e domingo 0, sábado 0,5 até 15/12/2026 e 0 depois; "DU SEG SEX" sem sábado;
     "TODOS OS DIAS" conta todos. Menos os dias de feriado municipal da equipe no mês.
   - REALIZADO: equipes PROD = "Apontado R$" da aba DIÁRIO; equipes DISP = meta do dia − meta do dia × indisponibilidade (FALTAS);
     X e P contam, M não; dia de hoje em diante = 0. Reajuste sobre o realizado: períodos cadastrados pelo administrador (nada no código).
   - Visão PREVISTO (padrão do Power BI) soma tudo; visão REAL só a meta com X e o realizado com X ou P.
   - Acumulado = do dia 1 até a data escolhida; Projeção: meta do mês inteiro e, por equipe, realizado ÷ dias úteis até a data × dias úteis do mês.
   Bases enviadas em "Atualizar com o SIGA": planilhas de produção, EQUIPES E FREQUÊNCIA, METAS e FERIADOS (as mesmas do Power BI).
   ========================================================= */
(function () {
  'use strict';
  const X = window.FAROL_EXT, sec = document.getElementById('prdGPag'), fil = document.getElementById('fPrdG'), envP = document.getElementById('envPrd'); if (!X || !sec || !fil) return;
  const { PAGINAS, GRUPO_ICO, GRUPO_SUB, pag, esc, dataBR } = X, G = 'Produção CGB', ID = 'prod-goman';
  /* pasta Produção GOMAN no menu: Acompanhamento (Monitoramento, Gráficos), Tabelas (Diário e Semanal), Conferência (Controle dos Dados) */
  const PGS = [{ id: ID, nm: 'Produção CGB', sub: 'GOMAN, GSTC e Fiscalização', ic: 'painel', g: G, v: 'mon', t: 'Monitoramento de Produção' },
    { id: ID + '-res', nm: 'Áreas', sub: 'Acompanhamento · GOMAN, GSTC e Fiscalização', ic: 'painel', g: G, v: 'res', t: 'Visão das áreas' },
    { id: ID + '-eq', nm: 'Equipes', sub: 'Acompanhamento · cada equipe', ic: 'painel', g: G, v: 'eqs', t: 'Equipes' },
    { id: ID + '-sv', nm: 'Volumetria', sub: 'Acompanhamento · postes, cabos e outros serviços', ic: 'painel', g: G, v: 'sv', t: 'Volumetria' },
    { id: ID + '-graf', nm: 'Gráficos', sub: 'Acompanhamento · por mês, por dia e por equipe', ic: 'painel', g: G, v: 'mon', t: 'Meta x Real' },
    { id: ID + '-tab', nm: 'Diário e Semanal', sub: 'Tabelas · equipe × dia', ic: 'lista', g: G, v: 'tab', t: 'Diário e Semanal' },
    { id: ID + '-par', nm: 'Dias parados', sub: 'Acompanhamento · Meta no dia e produção zero', ic: 'painel', g: G, v: 'par', t: 'Dias parados' },
    { id: ID + '-rx', nm: 'Raio-X', sub: 'Acompanhamento · Por que a equipe está abaixo', ic: 'painel', g: G, v: 'rx', t: 'Raio-X da equipe' },
    { id: ID + '-rt', nm: 'Precisa por dia', sub: 'Acompanhamento · Quanto falta para fechar o mês', ic: 'painel', g: G, v: 'rt', t: 'Precisa por dia' },
    { id: ID + '-cf', nm: 'Conferência', sub: 'Acompanhamento · O que acertar antes de cobrar', ic: 'painel', g: G, v: 'cf', t: 'Conferência dos números' },
    { id: ID + '-conf', nm: 'Destaques e avisos', sub: 'Melhores, piores e o que conferir', ic: 'alerta', g: G, v: 'pai', t: 'Destaques e avisos' }];
  { const i = PAGINAS.findIndex(p => p.g === G || p.g === 'Administração'); PAGINAS.splice(i < 0 ? PAGINAS.length : i, 0, ...PGS.map(({ v, t, ...p }, k) => k ? Object.assign(p, { fora: true }) : p)); GRUPO_ICO[G] = 'painel'; GRUPO_SUB[G] = 'GOMAN, GSTC e Fiscalização'; }
  const aqui = () => PGS.find(p => p.id === pag().id);
  /* um item só no menu; as telas são abas */
  const ABAS = [[ID, 'Monitoramento'], [ID + '-res', 'Áreas'], [ID + '-eq', 'Equipes'], [ID + '-sv', 'Volumetria'], ['gom-jornada', 'Jornada'], [ID + '-par', 'Dias parados'], [ID + '-rx', 'Raio-X'], [ID + '-rt', 'Precisa por dia'], [ID + '-cf', 'Conferência'], [ID + '-conf', 'Destaques e avisos']];
  const abas = at => '<nav class="tabs pg-abas pg-nav" aria-label="Telas da Produção CGB">' + ABAS.map(([id, t]) => '<a href="#' + id + '"' + (at === id || (id === ID + '-conf' && [ID + '-graf', ID + '-tab', 'esc-equipes'].includes(at)) ? ' aria-current="page"' : '') + '>' + t + '</a>').join('') + '</nav>';
  window.CGB_ABAS = abas;
  const inicial = () => PGS.find(p => p.id === ID);

  /* ---------- ajuda ---------- */
  const el = id => document.getElementById(id), num = v => numBR(Number(v || 0));
  const brl = v => 'R$ ' + numBR(Number(v || 0), 2, 2);
  const brl0 = v => 'R$ ' + numBR(Math.round(Number(v || 0)));
  const mil = v => { v = Number(v || 0); const a = Math.abs(v); return a >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : a >= 1e3 ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : 'R$ ' + Math.round(v).toLocaleString('pt-BR'); };
  const ck = v => { v = Number(v || 0); const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : a >= 1e3 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(v).toLocaleString('pt-BR'); };
  const pct = v => numBR(v * 100, 2, 2) + '%';
  const pct1 = v => numBR(v * 100, 1, 1) + '%';
  /* DIVIDE do Power BI com resultado alternativo 1: sem meta, o percentual vale 100% */
  const div1 = (a, b) => b ? a / b : 1;
  const limpo = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], wd = d => new Date(d + 'T12:00:00Z').getUTCDay(), dSem = d => d ? dataBR(d) + ' ' + SEM[wd(d)] : '';
  const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mesTxt = ym => MESES[+ym.slice(5) - 1] + ' de ' + ym.slice(0, 4), mesCurto = ym => MESES[+ym.slice(5) - 1].slice(0, 3).toUpperCase();
  const fimMes = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
  const diasDe = ym => { const D = []; for (let d = ym + '-01', f = fimMes(ym); d <= f; d = mais(d, 1)) D.push(d); return D; };
  const horaDe = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(',', ' às') : '';
  const pl = (n, s, p) => num(n) + ' ' + (n === 1 ? s : p);
  const svg = p => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = { prd: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', ref: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>' };
  async function api(u, o) {
    const r = await fetch('/api/' + u, Object.assign({ credentials: 'same-origin' }, o && o.body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}));
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não foi possível falar com o servidor.'); return j;
  }
  const PREFIXO = /^[A-Z]{2}-[A-Z]{3}-[A-Z]\d{3}[A-Z]$/;
  /* coluna DU de dCALENDARIO no Power BI: a partir desta data o sábado deixa de ser dia útil; antes valia meio dia */
  const SAB_CORTE = '2026-12-16';
  /* gerências do cadastro que formam a Produção CGB */
  const AREAS = ['GOMAN', 'GSTC', 'GERE'], AREA_NM = { GOMAN: 'GOMAN', GSTC: 'GSTC', GERE: 'FISCALIZAÇÃO' };
  /* medida HORAS TRABALHADAS e META PROPORCIONAL do Power BI só valem para estes tipos */
  const TIPOS_HORA = ['CONSTRUCAO', 'CONSTRUCAO SPOT', 'LV', 'LV SPOT', 'TAT'];
  /* cores das medidas de cor do Power BI (COR % DIA, COR COLUNA, COR CÉLULAS DIÁRIO FINANC., COR DA BASE) */
  const C = { gOk: '#3C9E18', gAb: '#C00000', tOk: '#008C00', tAb: '#8C0000', cZero: '#FFA500', cOk: '#22d622', cAb: '#d90202', pOk: '#00FF00', pAb: '#FF0000' };
  const COR_BASE = { PDT: '#270000', BDC: '#830537', BCB: '#A3444B', STI: '#4E0D18', ITM: '#822530', PDS: '#CE696E' };

  /* ---------- leitura das planilhas (no navegador; só os números vão para o banco) ---------- */
  const isoDe = v => {
    if (v instanceof Date && !isNaN(v)) return new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 30000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
    const m = String(v == null ? '' : v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : '';
  };
  const aoa = ws => XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: true });
  const nr = v => typeof v === 'number' ? v : (v == null || v === '' ? 0 : Number(String(v).replace(/\./g, '').replace(',', '.')) || 0);
  async function livro(f) { return XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); }

  /* aba DIÁRIO, igual à consulta "Transformação_Goman" do Power BI: equipe e tipo preenchidos para baixo, sem as linhas de TOTAL MANUTENÇÃO */
  function lerDiario(wb, nome) {
    const ws = wb.Sheets['DIÁRIO'] || wb.Sheets[wb.SheetNames.find(n => limpo(n) === 'DIARIO')]; if (!ws) throw new Error(nome + ': não tem a aba DIÁRIO.');
    const L = aoa(ws), h = L.findIndex(r => r && limpo(r[0]) === 'BASE' && limpo(r[2]) === 'EQUIPE'); if (h < 0) throw new Error(nome + ': não achei o cabeçalho da aba DIÁRIO (BASE, Tipo, Equipe).');
    const dc = []; (L[h] || []).forEach((v, j) => { const d = isoDe(v); if (j >= 4 && d) dc.push([j, d]); }); if (!dc.length) throw new Error(nome + ': a aba DIÁRIO não tem as datas no cabeçalho.');
    const ym = dc[0][1].slice(0, 7), eq = {}; let tipo = null, e = null;
    for (const r of L.slice(h + 1)) {
      if (!r) continue; const c3 = r[2] == null || limpo(r[2]) === 'IRENO' ? null : String(r[2]).trim(); if (r[1] != null && String(r[1]).trim()) tipo = String(r[1]).trim(); if (c3) e = c3.toUpperCase();
      if (!tipo || limpo(tipo) === 'TOTAL MANUTENCAO' || !e) continue;
      const lab = limpo(r[4]), k = lab === 'APONTADO R$' ? 'p' : lab === 'REALIZADO' ? 'h' : lab === 'JUSTIFICATIVA' ? 'j' : ''; if (!k) continue;
      const o = eq[e] = eq[e] || { p: {}, h: {}, j: {} };
      for (const [j, d] of dc) { if (d.slice(0, 7) !== ym) continue; const v = r[j], dd = d.slice(8); if (k === 'j') { if (v != null && String(v).trim()) o.j[dd] = String(v).trim().slice(0, 300); } else { const n = nr(v); if (n) o[k][dd] = Math.round(n * 10000) / 10000; } }
    }
    return { ym, eq };
  }
  /* planilha consolidada da GOMAN (abas OBRAS, CUSTEIO, EME, PODA): soma o Valor por prefixo e dia; devolve null se não for esse formato */
  function lerConsolidado(wb) {
    const por = {}; let abas = 0;
    for (const n of wb.SheetNames) {
      const L = aoa(wb.Sheets[n]), H = (L[0] || []).map(limpo), iD = H.indexOf('DATA'), iE = H.indexOf('EQUIPE'), iV = H.indexOf('VALOR'), iS = H.indexOf('SERVICO'), iQ = H.indexOf('QTD.'), iM = H.indexOf('MUNICIPIO');
      if (iD < 0 || iE < 0 || iV < 0) continue; abas++;
      for (const r of L.slice(1)) { if (!r) continue; const d = isoDe(r[iD]) || isoDe(String(r[iD] || '').slice(0, 10)), e = String(r[iE] || '').trim().toUpperCase(), v = nr(r[iV]); if (!d || !e || !v) continue;
        const o = (por[d.slice(0, 7)] = por[d.slice(0, 7)] || {}), x = (o[e] = o[e] || { p: {}, h: {}, j: {} }); x.p[d.slice(8)] = Math.round(((x.p[d.slice(8)] || 0) + v) * 100) / 100;
        const sn = String((iS >= 0 && r[iS]) || '').trim().slice(0, 80); if (sn) { const l = ((x.s = x.s || {})[d.slice(8)] = x.s[d.slice(8)] || []), mu = String((iM >= 0 && r[iM]) || '').trim().slice(0, 40), a = l.find(z => z[0] === sn && z[3] === mu), qt = nr(iQ >= 0 ? r[iQ] : 0); if (a) { a[1] += qt; a[2] = Math.round((a[2] + v) * 100) / 100; } else l.push([sn, qt, Math.round(v * 100) / 100, mu]); } }
    }
    return abas ? por : null;
  }
  /* EQUIPES E FREQUÊNCIA: tabela CONTROLE_EQUIPES (cadastro + frequência) e tabela de faltas FALTAS_DISP_GERE_GSTC_TECLEVE */
  function lerEquipes(wb) {
    const ws = wb.Sheets['EQUIPES']; if (!ws) throw new Error('A planilha não tem a aba EQUIPES (é a EQUIPES E FREQUÊNCIA do Power BI?).');
    const L = aoa(ws), h = L.findIndex(r => r && r.some(v => limpo(v) === 'EQUIPE / PREFIXO') && r.some(v => limpo(v) === 'SUBTIPO')); if (h < 0) throw new Error('Não achei o cabeçalho da tabela CONTROLE_EQUIPES.');
    const H = L[h].map(limpo), c = k => H.indexOf(k), iP = c('EQUIPE / PREFIXO'), I = ['COD', 'BASE', 'TIPO DE EQUIPE', 'SUBTIPO', 'GERENCIA', 'TIPO DE DIAS', 'TIPO', 'COORDENADOR', 'CCUSTO'].map(c);
    if (I.slice(0, 7).some(i => i < 0)) throw new Error('Faltam colunas no cadastro: COD, BASE, TIPO DE EQUIPE, SUBTIPO, GERENCIA, TIPO DE DIAS e TIPO.');
    /* frequência do ano passado em diante (o gráfico por mês do Resultado Financeiro usa o ano todo) */
    const lim = (+hoje().slice(0, 4) - 1) + '-01', dc = []; L[h].forEach((v, j) => { const d = isoDe(v); if (d && d.slice(0, 7) >= lim) dc.push([j, d]); });
    /* o mesmo prefixo pode ter mais de uma linha (cadastro antigo e atual): vale a linha com frequência mais recente; a frequência das linhas se junta */
    const eq = {}, fq = {}, ult = {};
    for (const r of L.slice(h + 1)) {
      const p = r && r[iP] != null ? String(r[iP]).trim().toUpperCase() : ''; if (!p) continue;
      let u = '';
      for (const [j, d] of dc) { const v = r[j] == null ? '' : limpo(r[j]).slice(0, 1); if (!v) continue; u = d; const m = fq[d.slice(0, 7)] = fq[d.slice(0, 7)] || {}; const s = (m[p] || '').padEnd(31, '.').split(''); s[+d.slice(8) - 1] = v; m[p] = s.join(''); }
      if (!eq[p] || u >= (ult[p] || '')) { eq[p] = I.map(i => i < 0 || r[i] == null ? '' : String(r[i]).trim()); ult[p] = u; }
    }
    const fal = {}, falj = {}, wf = wb.Sheets['FALTAS'];
    if (wf) {
      const Fa = aoa(wf), hf = Fa.findIndex(r => r && r.some(v => limpo(v) === 'INDISP')); if (hf >= 0) {
        const Hf = Fa[hf].map(limpo), iD = Hf.indexOf('DATA'), iE = Hf.indexOf('EQUIPE'), iI = Hf.indexOf('INDISP'), iJ = Hf.indexOf('JUSTIFICATIVA');
        for (const r of Fa.slice(hf + 1)) { const d = r && isoDe(r[iD]), p = r && r[iE] ? String(r[iE]).trim().toUpperCase() : ''; if (!d || !p || d.slice(0, 7) < lim) continue; const ym = d.slice(0, 7), k = p + '|' + d.slice(8), m = fal[ym] = fal[ym] || {}; m[k] = (m[k] || 0) + nr(r[iI]); if (iJ >= 0 && r[iJ] != null && String(r[iJ]).trim()) (falj[ym] = falj[ym] || {})[k] = String(r[iJ]).trim().slice(0, 200); }
      }
    }
    if (!Object.keys(eq).length) throw new Error('O cadastro CONTROLE_EQUIPES veio vazio.');
    return { eq, fq, fal, falj };
  }
  /* METAS: Tabela1, meta do mês por SUBTIPO */
  function lerMetas(wb) {
    const ws = wb.Sheets['METAS'] || wb.Sheets[wb.SheetNames[0]], L = aoa(ws), h = L.findIndex(r => r && limpo(r[0]) === 'SUBTIPO'); if (h < 0) throw new Error('Não achei a coluna SUBTIPO na aba METAS.');
    const dc = []; L[h].forEach((v, j) => { const d = isoDe(v) || (h > 0 ? isoDe(L[h - 1][j]) : ''); if (j && d) dc.push([j, d.slice(0, 7)]); });
    const m = {}; for (const r of L.slice(h + 1)) { if (!r || r[0] == null || !String(r[0]).trim()) continue; const s = String(r[0]).trim(), o = m[s] = {}; for (const [j, ym] of dc) if (typeof r[j] === 'number') o[ym] = Math.round(r[j] * 100) / 100; }
    if (!Object.keys(m).length) throw new Error('A tabela de metas veio vazia.');
    return m;
  }
  /* FERIADOS: tabela FERIADOS (DATA, DIA, FERIADOS) e FERIADOS_MUNICIPAIS (DATA, DIA, BASES, FERIADOS) */
  function lerFeriados(wb) {
    const ws = wb.Sheets['FERIADOS'] || wb.Sheets[wb.SheetNames[0]], L = aoa(ws), H = (L[0] || []).map(limpo), nac = {}, mun = {};
    const iB = H.indexOf('BASES'), iDm = iB >= 2 ? iB - 2 : -1, iF = H.findIndex((v, j) => v === 'FERIADOS' && j < (iB < 0 ? 1e9 : iB - 2)), iD = iF >= 2 ? iF - 2 : -1;
    if (iD < 0 && iDm < 0) throw new Error('Não achei as tabelas FERIADOS e FERIADOS_MUNICIPAIS (colunas DATA, DIA, FERIADOS e BASES).');
    for (const r of L.slice(1)) { if (!r) continue; const d = iD >= 0 && isoDe(r[iD]); if (d) nac[d] = String(r[iF] || 'Feriado').trim(); const dm = iDm >= 0 && isoDe(r[iDm]); if (dm && r[iB]) (mun[dm] = mun[dm] || []).push(String(r[iB]).trim()); }
    return { nac, mun };
  }

  /* ---------- estado ---------- */
  let PRES = {}, SIG = {}, FIS = {}, ESC = null, FAL_GERE = {}, CAD = null, MET = null, FER = null, CFG = null, PRDS = {}, MDIA = [], ocup = false, erro = '', pronto = false, carregadoMes = '', msA = '';
  const F = { mes: hoje().slice(0, 7), dia: '', ar: '', vis: 'prev', esc: 'sim', vg: 'mes', vt: 'dia', med: 'META', base: '', tp: '', te: '', co: '', ct: '', sp: '', eq: '', pmin: '', pmax: '', busca: '', sit: '' };
  const SIT = { ok: 'Bateu a meta', no: 'Abaixo da meta', zero: 'Sem produção' };
  const lst = k => F[k] ? F[k].split('|') : [], bate = (k, v) => !F[k] || lst(k).includes(v);
  const FILT = [['ar', 'Área', 'Todas'], ['base', 'Base', 'Todas'], ['tp', 'Tipo', 'Todos'], ['te', 'Tipo de equipe', 'Todos'], ['ger', 'Gerente', 'Todos'], ['co', 'Coordenador', 'Todos'], ['sup', 'Supervisor', 'Todos'], ['ct', 'Contrato', 'Todos'], ['sp', 'Spot', 'Todos'], ['eq', 'Equipe', 'Todas']];
  const botoes = (k, ops) => '<div class="tabs pg-abas" role="group" aria-label="O que mostrar">' + ops.map(([v, t]) => '<button type="button" data-pg="' + k + '" data-v="' + v + '" aria-pressed="' + (F[k] === v) + '">' + t + '</button>').join('') + '</div>';
  const MEDS = ['META x REAL', 'PRODUÇÃO', 'FALTAS', 'JUSTIFICATIVA', 'HORAS', 'META', 'META PROP.', 'PRODUÇÃO PROP.'];

  /* R$ do COI já calculado pela Produção do dia: { prefixo: { 'AAAA-MM-DD': valor } } */
  let sigaEm = ''; /* hora do último COI do SIGA que chegou */
  async function lerCoi() {
    const o = {}; let q = 'doc?c=prod';
    for (let n = 0; n < 30; n++) {
      const j = await api(q);
      for (const d of j.docs || []) { if (d.atualizado > sigaEm) sigaEm = d.atualizado; let e = d.dados && d.dados.eq; if (typeof e === 'string') e = JSON.parse(e); for (const r in e || {}) (o[r] = o[r] || {})[d.id] = Number(e[r][0]) || 0; }
      if (!j.proximo) break; const u = j.docs[j.docs.length - 1]; q = 'doc?c=prod&a=' + encodeURIComponent(u.atualizado) + '&i=' + encodeURIComponent(u.id);
    }
    return o;
  }
  /* em quais dias cada prefixo aparece no SIGA (relatórios COI, MAN e OBRAS já salvos): { prefixo: { 'dd': 1 } } */
  async function lerPresenca(ym) {
    const o = {}, ids = [], h = hoje();
    for (const d of diasDe(ym)) if (d <= h) for (const f of ['COI', 'MAN', 'OBRAS']) ids.push(d + '_' + f);
    for (let i = 0; i < ids.length; i += 8) await Promise.all(ids.slice(i, i + 8).map(async id => { const j = await api('doc?c=dias&id=' + id); for (const r in (j.existe && j.dados.eq) || {}) (o[r] = o[r] || {})[id.slice(8, 10)] = 1; }));
    return o;
  }
  async function carrega(novo) {
    ocup = true; erro = ''; desenha();
    try {
      const doc = (c, id) => api('doc?c=' + c + '&id=' + encodeURIComponent(id)).then(j => j.existe ? j.dados : null);
      const y = F.mes.slice(0, 4), mesesAno = Array.from({ length: +F.mes.slice(5) }, (_, i) => y + '-' + String(i + 1).padStart(2, '0'));
      const [md, fg, pr, sg, fs, e, c, m, fe, cf, ...ps] = await Promise.all([doc('prd_meta_dia', 'atual').catch(() => null), api('doc?c=gere_faltas').then(j => Object.fromEntries((j.docs || []).map(d => [d.id, d.dados]))), lerPresenca(F.mes), lerCoi(), api('gere?de=' + mais(F.mes + '-01', -1).slice(0, 7) + '-01&ate=' + fimMes(F.mes)).then(j => j.dias || {}), api('escala-equipes?de=' + F.mes + '-01&ate=' + fimMes(F.mes) + (novo ? '&novo=1' : '')).catch(x => ({ ligado: true, erro: x.message })), doc('prd_cad', 'atual'), doc('prd_metas', 'atual'), doc('prd_fer', 'atual').catch(() => null), doc('prd_cfg', 'atual').catch(() => null), ...mesesAno.map(ym => doc('prd_goman', ym))]);
      MDIA = (md && md.l) || []; FAL_GERE = fg; PRES = pr; SIG = sg; FIS = fs; ESC = e; CAD = c; MET = m; FER = fe; CFG = cf; PRDS = {}; mesesAno.forEach((ym, i) => { PRDS[ym] = ps[i]; }); pronto = true; carregadoMes = F.mes;
    } catch (x) { erro = x.message; }
    ocup = false; desenha();
  }

  /* ---------- calendário (tabela dCALENDARIO do Power BI) ---------- */
  function ferNac(d) { if (FER && FER.nac) return !!FER.nac[d]; const { cad, cfgBase } = X.cadastro(); return !!((cfgBase && cfgBase.feriados && cfgBase.feriados[d]) || (cad && cad.feriados && cad.feriados[d])); }
  /* coluna FERIADO DISTRITAL: a lista BASES do feriado municipal tem "TIPO DE EQUIPE-BASE" */
  function ferDist(te, b, d) {
    if (FER && FER.mun) { const l = FER.mun[d]; if (!l) return false; const k = limpo(te + '-' + b); return l.some(s => limpo(s).includes(k)); }
    const { cad } = X.cadastro(), B = limpo(b), m = cad && cad.feriadosMun; return !!(m && Object.keys(m).some(k => k.endsWith('|' + d) && limpo(k.split('|')[0]) === B));
  }
  const duCal = d => ferNac(d) || wd(d) === 0 ? 0 : wd(d) === 6 ? (d >= SAB_CORTE ? 0 : 0.5) : 1;
  const duSS = d => ferNac(d) || wd(d) === 0 || wd(d) === 6 ? 0 : 1;
  /* Fiscalização: as faltas são as do GERE (planilha, lançamento no site ou motivo do SIGA); falta ou indisponibilidade sem nenhum serviço no dia */
  function faltaGere(r, d, u) {
    const e = FIS[d] && FIS[d].eq[r]; if (e && e[3]) return 0;
    const o = window.GERE_OCORRE && window.GERE_OCORRE(r, d, e, FAL_GERE); return o && (o.g === 'FALTA' || o.g === 'IND') ? u : 0;
  }
  /* reajuste sobre o realizado (coluna REALIZADO AJUSTADO): períodos cadastrados pelo administrador; nunca vale para equipes DISP */
  function reaj(d, q) { const l = (CFG && CFG.reaj) || []; for (const r of l) if (d >= r.de && (!r.ate || d <= r.ate) && q.tp !== 'DISP' && (!r.areas || r.areas.includes(q.ar)) && (r.spot || !limpo(q.te).includes('SPOT'))) return (Number(r.p) || 0) / 100; return 0; }

  /* ---------- situação na escala do Controle de Jornada ---------- */
  function escala(r, d) {
    const x = ESC && ESC.ligado && !ESC.erro && ESC.equipes && ESC.equipes[r] && ESC.equipes[r].dias && ESC.equipes[r].dias[d];
    if (!x || x.sit === 'sem escala') return null;
    const c = x.cod || {}, falta = (c.FI || 0) + (c.FJ || 0) + (c.SB || 0), fe = c.FE || 0;
    const k = x.sit === 'trabalha' ? 'trab' : x.sit === 'parcial' ? 'parc' : x.sit === 'folga' ? (fe && fe >= x.rep - fe ? 'fer' : 'folga') : falta * 2 >= x.aus ? 'falta' : 'aus';
    return { k, meta: k === 'trab' || k === 'parc' || k === 'falta', n: x.n, t: x.trab };
  }
  const ESC_TXT = { trab: 'trabalhou', parc: 'trabalhou faltando gente', falta: 'a equipe inteira faltou', folga: 'folga / repouso', fer: 'feriado', aus: 'férias / afastamento' };

  /* ---------- equipes e linhas de cada dia (tabela fFREQUENCIA do Power BI) ---------- */
  function prodDoMes(ym) {
    const P = {}, arqs = {};
    /* prefixo lançado errado no SGPO e na planilha (M no lugar do O): a produção entra no prefixo certo */
    const DE_PARA = { 'MA-BCB-M011M': 'MA-BCB-O011M', 'MA-BCB-M012M': 'MA-BCB-O012M' };
    for (const [n, a] of Object.entries((PRDS[ym] && PRDS[ym].f) || {})) { const eq = {}; for (const r in a.eq) { const k = DE_PARA[r] || r, v = a.eq[r], j = eq[k]; eq[k] = j ? { p: Object.assign({}, v.p, j.p), h: Object.assign({}, v.h, j.h), j: Object.assign({}, v.j, j.j), s: Object.assign({}, v.s, j.s) } : v; } arqs[n] = Object.assign({}, a, { eq }); }
    /* o mesmo dia da mesma equipe conta uma vez: vale o SGPO; a planilha só entra no dia que o SGPO não tem */
    const noSg = {}; for (const a of Object.values(arqs)) if (a.consol) for (const r in a.eq) for (const dd in a.eq[r].p) noSg[r + '|' + dd] = 1;
    for (const a in arqs) for (const r in arqs[a].eq) { const o = P[r] = P[r] || { p: {}, h: {}, j: {}, arqs: [] }, e = arqs[a].eq[r]; o.arqs.push(a); for (const k of ['p', 'h']) for (const dd in e[k]) if (!(k === 'p' && !arqs[a].consol && noSg[r + '|' + dd])) o[k][dd] = (o[k][dd] || 0) + e[k][dd]; for (const dd in e.s || {}) (o.s = o.s || {})[dd] = (o.s[dd] || []).concat(e.s[dd]); for (const dd in e.j) o.j[dd] = o.j[dd] ? o.j[dd] + ' · ' + e.j[dd] : e.j[dd]; }
    return P;
  }
  const contrato = cc => { const s = String(cc || ''), a = s.indexOf('.'), b = a < 0 ? -1 : s.indexOf('.', a + 1); return b > a ? s.slice(a + 1, b) : ''; };
  function equipesDo(ym, P) {
    const eqs = (CAD && CAD.eq) || {}, fq = (CAD && CAD.fq && CAD.fq[ym]) || {}, L = [];
    for (const r in eqs) {
      const [cod, b, te, sub, g, td, tp, co, cc] = eqs[r]; const ar = limpo(g); if (!AREAS.includes(ar)) continue;
      const coi = ar === 'GSTC' && SIG[r] ? Object.keys(SIG[r]).filter(d => d.startsWith(ym)) : [];
      /* realizado: GOMAN pela planilha, GSTC pelo SIGA (COI) */
      const prod = ar === 'GSTC' ? (coi.length ? { p: Object.fromEntries(coi.map(d => [d.slice(8), SIG[r][d]])), h: {}, j: {}, arqs: [] } : null) : ar === 'GOMAN' ? P[r] || null : null;
      const f = fq[r] || '', tem = prod && Object.values(prod.p).some(v => v); if (!/[A-Z]/.test(f) && !tem) continue;
      L.push({ r, ar, cod, b, te, sub, td, tp: limpo(tp), co: co || '', ct: contrato(cc), sp: X.spotDe ? X.spotDe(r) || 'Demais equipes' : 'Demais equipes', f, ok: true, prod });
    }
    /* equipe extra: produziu no mês mas não está no cadastro (ordem da Equatorial). Entra sem meta, só com a produção */
    for (const r in P) if (!eqs[r] && Object.values(P[r].p).some(v => v)) L.push({ r, ar: 'GOMAN', cod: '', b: r.split('-')[1] || '', te: 'EXTRA SEM CADASTRO', sub: '', td: '', tp: 'PROD', co: '', ct: '', sp: 'Demais equipes', f: '', ok: true, prod: P[r] });
    return L.sort((a, b) => a.b.localeCompare(b.b) || a.te.localeCompare(b.te) || a.r.localeCompare(b.r));
  }
  const passaFiltro = q => q.ok && bate('ar', q.ar) && bate('base', q.b) && bate('tp', q.tp) && bate('te', q.te) && bate('co', q.co) && bate('ger', q.ger) && bate('sup', q.sup) && bate('ct', q.ct) && bate('sp', q.sp) && bate('eq', q.r) && (!F.busca || String(q.r).toUpperCase().includes(F.busca.trim().toUpperCase()));
  /* meta por dia cadastrada no sistema: a do prefixo vale antes da do subtipo, e esta antes da do tipo de equipe;
     no mesmo nível vale a que começou mais tarde (assim uma mudança no meio do mês não apaga a geral) */
  const NIVEL = { pref: 3, sub: 2, tipo: 1 };
  function regrasMeta(q) {
    const de = { pref: limpo(q.r), sub: limpo(q.sub), tipo: limpo(q.te) };
    return MDIA.filter(x => de[x.nivel] && limpo(x.chave) === de[x.nivel]).sort((a, b) => NIVEL[b.nivel] - NIVEL[a.nivel] || b.de.localeCompare(a.de) || String(b.em).localeCompare(String(a.em)));
  }
  const metaDoDia = (regras, d) => { const x = regras.find(x => d >= x.de && (!x.ate || d <= x.ate)); return x ? x.v : null; };
  /* uma linha por equipe e dia; comEsc = trocar a frequência pela escala onde houver escala */
  function linhasDo(ym, comEsc) {
    const D = diasDe(ym), H = hoje(), P = prodDoMes(ym), Q = equipesDo(ym, P), metas = Object.fromEntries(Object.entries((MET && MET.m) || {}).map(([k, v]) => [limpo(k), v])), fal = (CAD && CAD.fal && CAD.fal[ym]) || {}, falj = (CAD && CAD.falj && CAD.falj[ym]) || {};
    const duMes = D.reduce((a, d) => a + duCal(d), 0), ssMes = D.reduce((a, d) => a + duSS(d), 0), nMes = D.length, real = F.vis === 'real', escOk = comEsc && ym === carregadoMes;
    /* gerente e supervisor vêm da hierarquia das equipes, a mesma dos outros indicadores */
    const HI = (window.FAROL_HIER && window.FAROL_HIER()) || {};
    Q.forEach(q => { const h = (HI.itens || {})[String(q.r).replace(/\s+/g, '').toUpperCase()] || {}; q.ger = h.ger || ''; q.sup = h.sup || ''; });
    /* quem não tem vira opção própria: senão, com um supervisor só, marcá-lo seria o mesmo que "Todos" */
    for (const [k, t] of [['ger', 'Sem gerente'], ['sup', 'Sem supervisor']]) if (Q.some(q => q[k])) Q.forEach(q => { q[k] = q[k] || t; });
    const L = Q.filter(passaFiltro).map(q => {
      /* como no Power BI, o subtipo casa sem diferenciar maiúsculas */
      const mm = (metas[limpo(q.sub)] || {})[ym], metaM = typeof mm === 'number' ? mm : 0, T = limpo(q.td), todos = T === 'TODOS OS DIAS', ss = T === 'DU SEG SEX', regras = regrasMeta(q);
      const uD = d => todos ? 1 : ss ? duSS(d) : duCal(d);
      const pre = D.map((d, i) => { const fc = q.f.charAt(i).replace('.', ''), dd = d.slice(8), pv = q.prod ? q.prod.p[dd] || 0 : 0, e = escOk ? escala(q.r, d) : null;
        const fe = e ? (e.meta ? 'X' : (pv && q.tp !== 'DISP' ? 'P' : '')) : (pv && q.tp === 'PROD' && fc !== 'X' && fc !== 'M' ? 'P' : fc); /* produziu fora da escala: conta a produção, sem meta */ return { d, dd, fc, fe, e, pv, dist: ferDist(q.te, q.b, d) }; });
      const DUm = (todos ? nMes : ss ? ssMes : duMes) - (todos ? 0 : pre.filter(x => x.fe && x.dist).length), DUr = todos ? nMes : duMes;
      const DUmB = (todos ? nMes : ss ? ssMes : duMes) - (todos ? 0 : pre.filter(x => x.fc && x.dist).length);
      const ds = pre.map(x => {
        const u = uD(x.d), uR = todos ? 1 : duCal(x.d), futuro = x.d >= H, falta = q.ar === 'GERE' ? faltaGere(q.r, x.d, uR) : fal[q.r + '|' + x.dd] || 0;
        const vd = metaDoDia(regras, x.d), pd = vd != null ? vd : (DUr ? metaM / DUr : 0);
        const val = q.tp === 'PROD' ? x.pv : pd * uR - pd * falta, aj = 1 + reaj(x.d, q);
        const conta = (fe, du) => { const base = (vd != null ? vd * u : du > 0 ? metaM / du * u : 0) * (x.dist ? 0 : 1);
          const meta = fe === 'X' || fe === 'M' ? base : 0, rr = futuro ? 0 : (fe === 'X' || fe === 'P' ? val : 0);
          return { m: real ? (fe === 'X' ? meta : 0) : meta, r: rr * aj, rr: real ? (fe === 'X' ? rr : 0) : rr, du: (real ? fe === 'X' || fe === 'P' : !!fe) ? u : 0, base }; };
        const a = conta(x.fe, DUm), b = conta(x.fc, DUmB);
        return { d: x.d, fc: x.fc, fe: x.fe, e: x.e, tem: !!x.fe || !!x.fc, m: a.m, r: a.r, rr: a.rr, du: a.du, base: a.base, mB: b.m, rB: b.r, futuro, pv: x.pv,
          h: q.prod ? q.prod.h[x.dd] || 0 : 0, j: (q.prod && q.prod.j[x.dd]) || falj[q.r + '|' + x.dd] || '', fal: falta };
      });
      return { q, ds, metaM, DU: DUm, semMeta: typeof mm !== 'number' && !D.some(d => metaDoDia(regras, d) != null) };
    });
    return { D, H, Q, L, P };
  }

  /* ---------- medidas do Power BI sobre as linhas ---------- */
  const somaDias = (L, f, k) => L.reduce((a, l) => a + l.ds.reduce((b, x) => b + (f(x) ? x[k] : 0), 0), 0);
  function medidas(L, D0) {
    const ini = D0.slice(0, 8) + '01', dia = x => x.d === D0, ate = x => x.d <= D0, mes = () => true;
    const rProj = L.reduce((a, l) => { const ra = l.ds.reduce((b, x) => b + (x.d <= D0 ? x.r : 0), 0), da = l.ds.reduce((b, x) => b + (x.d <= D0 ? x.du : 0), 0), dm = l.ds.reduce((b, x) => b + x.du, 0); return a + (da ? ra / da * dm : 0); }, 0);
    const o = { mDia: somaDias(L, dia, 'm'), rDia: somaDias(L, dia, 'r'), mAc: somaDias(L, ate, 'm'), rAc: somaDias(L, ate, 'r'), mPj: somaDias(L, mes, 'm'), rPj: rProj, mBAc: somaDias(L, ate, 'mB'), mBPj: somaDias(L, mes, 'mB'), ini };
    o.pDia = div1(o.rDia, o.mDia); o.pAc = div1(o.rAc, o.mAc); o.pPj = div1(o.rPj, o.mPj); return o;
  }
  /* dia de corte de cada área: último dia útil com pelo menos metade do normal de equipes informadas (mais o fim de semana logo depois, se tiver dado) */
  function cortes(ym) {
    const P = prodDoMes(ym), eqs = (CAD && CAD.eq) || {}, H = hoje(), D = diasDe(ym).filter(d => d < H), o = {};
    for (const ar of AREAS) {
      const n = D.map(d => { const dd = d.slice(8);
        if (ar === 'GERE') return FIS[d] ? Object.keys(FIS[d].eq).length : 0;
        return Object.keys(eqs).filter(r => limpo(eqs[r][4]) === ar && (ar === 'GSTC' ? SIG[r] && SIG[r][d] : P[r] && P[r].p[dd])).length; });
      const u = n.filter((v, i) => v && wd(D[i]) > 0 && wd(D[i]) < 6).sort((a, b) => a - b), med = u[u.length >> 1] || 0;
      let c = -1; n.forEach((v, i) => { if (wd(D[i]) > 0 && wd(D[i]) < 6 && v >= med / 2 && v) c = i; });
      while (c >= 0 && c + 1 < D.length && (wd(D[c + 1]) === 0 || wd(D[c + 1]) === 6) && n[c + 1]) c++;
      o[ar] = c >= 0 ? D[c] : null;
    }
    return o;
  }
  function atualizadoEm() {
    const sg = Object.values((PRDS[F.mes] && PRDS[F.mes].f) || {}).filter(a => a.consol).map(a => a.em).sort().pop();
    return 'Atualizado: <b>SGPO</b> ' + (sg ? horaDe(sg) : 'sem envio no mês') + ' · <b>SIGA</b> ' + (sigaEm ? horaDe(sigaEm) : 'sem envio');
  }
  function calcula() {
    const R = linhasDo(F.mes, F.esc === 'sim'), H = R.H, ult = R.D[R.D.length - 1];
    const padrao = F.mes === H.slice(0, 7) ? (mais(H, -1) >= R.D[0] ? mais(H, -1) : R.D[0]) : F.mes < H.slice(0, 7) ? ult : R.D[0];
    R.corte = cortes(F.mes); const usados = (F.ar ? lst('ar') : AREAS).map(a => R.corte[a]).filter(Boolean).sort();
    R.D0 = F.dia && F.dia.slice(0, 7) === F.mes ? F.dia : usados[0] || padrao;
    /* data "De": o período escolhido vale para todas as abas, na meta e no realizado */
    const de = F.de && F.de.slice(0, 7) === F.mes && F.de <= R.D0 ? F.de : '';
    if (de) { R.D = R.D.filter(d => d >= de); R.L = R.L.map(l => Object.assign({}, l, { ds: l.ds.filter(x => x.d >= de) })); }
    /* situação: olha cada equipe do começo do mês até a data escolhida */
    if (F.sit) R.L = R.L.filter(l => { let m = 0, r = 0; for (const x of l.ds) if (x.d <= R.D0) { m += x.m; r += x.r; } return F.sit === 'ok' ? m > 0 && r >= m - 0.5 : F.sit === 'no' ? m > 0 && r < m - 0.5 : m > 0 && r <= 0; });
    R.M = medidas(R.L, R.D0); if (de) R.M.ini = de;
    return R;
  }

  /* ---------- desenho: peças ---------- */
  function gauge(p, tit, cor) {
    const mx = Math.max(1.2, p), f = Math.min(Math.max(p, 0), mx) / mx, cx = 100, cy = 92, r = 70, pt = a => [cx + r * Math.cos(Math.PI * (1 - a)), cy - r * Math.sin(Math.PI * (1 - a))];
    const [x1, y1] = pt(f), [tx, ty] = pt(1 / mx), [ix, iy] = [cx + (r - 17) * Math.cos(Math.PI * (1 - 1 / mx)), cy - (r - 17) * Math.sin(Math.PI * (1 - 1 / mx))];
    return '<figure class="pg-ga"><svg viewBox="0 0 200 118" role="img" aria-label="' + tit + ': ' + pct(p) + '"><path d="M30 92A70 70 0 0 1 170 92" class="pg-gt"/>' + (f > 0 ? '<path d="M30 92A70 70 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" stroke="' + cor + '" class="pg-gv"/>' : '') +
      '<line x1="' + ix.toFixed(1) + '" y1="' + iy.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y2="' + ty.toFixed(1) + '" class="pg-gm"/><text x="100" y="86" class="pg-gn">' + pct(p) + '</text><text x="30" y="112" class="pg-gs">0%</text><text x="170" y="112" class="pg-gs">' + pct1(mx).replace(',0%', '%') + '</text></svg><figcaption>' + tit + '</figcaption></figure>';
  }
  /* gráfico de colunas com linha (lineClusteredColumnComboChart do Power BI) */
  function combo(o) {
    const n = o.cats.length; if (!n) return '<p class="pg-vz">Sem dados para o gráfico.</p>';
    const W = Math.max(o.minW || 720, n * (o.cw || 44)), gira = o.cats.some(c => c.t.length * 6.4 > (o.cw || 44)), Hh = (o.h || 250) + (gira ? 44 : 0), pl = 58, pr = 14, pt = 24, pb = gira ? 70 : o.cats.some(c => c.s) ? 40 : 26;
    const vals = [].concat(o.bars ? o.bars.map(b => b.v) : [], ...(o.lines || []).map(l => l.v)).filter(v => v != null && isFinite(v));
    const mx = Math.max(1, ...vals) * 1.14, y = v => pt + (Hh - pt - pb) * (1 - Math.max(0, v) / mx), cw = (W - pl - pr) / n, bw = Math.min(cw * 0.64, 54);
    let s = ''; for (let i = 0; i <= 4; i++) { const v = mx / 1.14 * i / 4, yy = y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" class="pg-gl"/><text x="' + (pl - 6) + '" y="' + (yy + 4).toFixed(1) + '" class="pg-ya">' + ck(v) + '</text>'; }
    o.cats.forEach((c, i) => { const xc = pl + i * cw + cw / 2;
      if (o.bars) { const b = o.bars[i], yv = y(b.v); s += '<rect x="' + (xc - bw / 2).toFixed(1) + '" y="' + yv.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, y(0) - yv).toFixed(1) + '" fill="' + b.c + '" rx="2"><title>' + esc(c.t + (c.s ? ' ' + c.s : '') + ' · ' + (o.bNome || 'Realizado') + ': ' + brl(b.v) + (b.t ? ' · ' + b.t : '')) + '</title></rect>'; if (o.lab && b.v) s += '<text x="' + xc.toFixed(1) + '" y="' + (yv - 4).toFixed(1) + '" class="pg-bl">' + ck(b.v) + '</text>'; }
      s += (gira ? '<text transform="translate(' + xc.toFixed(1) + ' ' + (Hh - pb + 10) + ') rotate(-35)" class="pg-xa pg-xr">' : '<text x="' + xc.toFixed(1) + '" y="' + (Hh - pb + 15) + '" class="pg-xa">') + esc(c.t) + '</text>' + (c.s ? '<text x="' + xc.toFixed(1) + '" y="' + (Hh - pb + 29) + '" class="pg-xa pg-xs">' + esc(c.s) + '</text>' : ''); });
    for (const l of o.lines || []) { const pts = l.v.map((v, i) => v == null ? null : [pl + i * cw + cw / 2, y(v)]); let dd = '', on = false; pts.forEach(p => { if (!p) { on = false; return; } dd += (on ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); on = true; });
      s += '<path d="' + dd + '" fill="none" stroke="' + l.c + '" stroke-width="2.4" class="pg-ln"/>' + pts.map((p, i) => p ? '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6" fill="' + l.c + '"><title>' + esc(o.cats[i].t + (o.cats[i].s ? ' ' + o.cats[i].s : '') + ' · ' + l.nome + ': ' + brl(l.v[i])) + '</title></circle>' : '').join(''); }
    const leg = '<div class="pg-lg">' + (o.bars ? '<span><i style="background:' + (o.bCor || o.bars[0].c) + '"></i>' + (o.bNome || 'Realizado') + '</span>' : '') + (o.lines || []).map(l => '<span><i class="ln" style="background:' + l.c + '"></i>' + l.nome + '</span>').join('') + (o.legExtra || '') + '</div>';
    return leg + '<div class="pg-cv"><svg viewBox="0 0 ' + W + ' ' + Hh + '" style="min-width:' + (n > 12 ? Math.min(W, n * (o.cw || 44) + 80) : 0) + 'px" role="img" aria-label="' + esc(o.aria || 'Gráfico') + '">' + s + '</svg></div>';
  }
  const LINHA = 'var(--pg-ink)';
  const pCor = (p, ok, ab) => p < 0.99999 ? ab : ok;
  const titulo = (t, sub) => '<div class="pch"><div><h4>' + t + '</h4>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';

  /* ---------- página 1: Monitoramento de Produção ---------- */
  const abertos = new Set();
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('#prdGPag [data-mais]'); if (!b) return;
    const g = b.dataset.mais, ab = !abertos.has(g); abertos[ab ? 'add' : 'delete'](g); b.setAttribute('aria-expanded', ab); b.querySelector('i').textContent = ab ? '−' : '+';
    b.closest('table').querySelectorAll('tr[data-g]').forEach(tr => { if (tr.dataset.g === g) tr.hidden = !ab; });
  });
  function pagMon(R) {
    const M = R.M, D0 = R.D0, ini = M.ini, dus = R.D.filter(d => d <= D0).reduce((a, d) => a + duCal(d), 0), duM = R.D.reduce((a, d) => a + duCal(d), 0);
        const linha = (nome, ls, cls, extra) => { const m = medidas(ls, D0), td = (v, g) => '<td class="n' + (g ? ' pg-g1' : '') + '">' + brl(v) + '</td>', tp = (p, meta) => !meta ? '<td class="n">—</td>' : '<td class="n"><b class="pg-et ' + (p >= 0.99999 ? 'ok' : p >= 0.9 ? 'at' : 'ab') + '">' + (p < 0.99999 ? '▼ ' : '▲ ') + pct(p) + '</b></td>';
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + (extra ? extra.tr || '' : '') + '><th scope="row">' + (extra && extra.th ? extra.th : esc(nome)) + '</th>' + td(m.mDia, 1) + td(m.rDia) + tp(m.pDia, m.mDia) + td(m.mAc, 1) + td(m.rAc) + tp(m.pAc, m.mAc) + td(m.mPj, 1) + td(m.rPj) + tp(m.pPj, m.mPj) + '</tr>'; };
    /* cada tipo abre as equipes que o compõem */
    if (window.CGB.usa) window.CGB.usa(R);
    const tipo = (a, t, ls) => { const g = a + '|' + t, ab = abertos.has(g), es = ls.filter(l => l.ds.some(x => x.m > 0 || x.r > 0)).sort((x, y) => x.q.r.localeCompare(y.q.r));
      return linha(t, ls, '', { th: '<button type="button" class="pg-mais" data-mais="' + esc(g) + '" aria-expanded="' + ab + '"><i aria-hidden="true">' + (ab ? '−' : '+') + '</i><span>' + esc(t) + '</span><small>' + es.length + (es.length > 1 ? ' equipes' : ' equipe') + '</small></button>' }) +
        es.map(l => { const n = l.q.r; return linha(n, [l], 'pg-eqr', { tr: ' data-g="' + esc(g) + '"' + (ab ? '' : ' hidden'), th: '<button type="button" class="pg-eqb" data-eq="' + esc(l.q.r) + '">' + esc(n) + '</button>' }); }).join(''); };
    /* painel de comando: a resposta primeiro, os três medidores logo abaixo */
    const ok = M.pPj >= 0.99999, falta = Math.max(0, M.mPj - M.rAc), feito = M.mPj ? M.rAc / M.mPj : 0;
    const med = (p, nome, re, meta) => '<div class="pg-md' + (p >= 0.99999 ? '' : p >= 0.9 ? ' at' : ' ab') + '">' + gauge(p, nome, pCor(p, C.gOk, C.gAb)) + '<p><b>' + mil(re) + '</b> de ' + mil(meta) + '</p></div>';
    return '<section class="pg-cmd' + (ok ? '' : ' ab') + '"><p class="pg-cmd-q">Posição em ' + dSem(D0) + ' · ' + num(dus) + ' de ' + num(duM) + ' dias úteis (sábado conta meio) · ' + num(+D0.slice(8) - +R.D[0].slice(8) + 1) + ' de ' + num(R.D.length) + ' dias corridos</p>' +
      '<div class="pg-cmd-v"><div><small>' + (R.D[0].slice(8) === '01' ? 'Meta do mês' : 'Meta do período') + '</small><b>' + mil(M.mPj) + '</b></div><div><small>Projetado no ritmo atual</small><b>' + mil(M.rPj) + '</b></div></div>' +
      '<small>Ritmo</small><strong>' + pct(M.pPj) + '</strong><span class="pg-cmd-s ' + (ok ? 'ok' : 'ab') + '">' + (ok ? '▲ na meta' : '▼ abaixo da meta') + '</span>' +
      '<i class="pg-cmd-b" role="img" aria-label="' + pct(feito) + ' da meta do mês feita"><em style="width:' + Math.min(100, feito * 100).toFixed(1) + '%"></em></i>' +
      '<p>' + pct(feito) + ' do mês feito · ' + (falta ? 'faltam ' + mil(falta) : 'meta do mês alcançada') + '</p></section>' +
      '<div class="pg-gs3">' + med(M.pDia, 'DIA', M.rDia, M.mDia) + med(M.pAc, 'ACUMULADO', M.rAc, M.mAc) + med(M.pPj, 'PROJEÇÃO', M.rPj, M.mPj) + '</div>' +
      '<div class="pc">' + titulo('Monitoramento de produção das equipes', 'Dia = ' + dSem(D0) + ' · acumulado de ' + dSem(ini) + ' até ' + dSem(D0) + ' · projeção para o mês inteiro') +
      '<div class="tw"><table class="pg-t1"><thead><tr class="pg-gr"><th scope="col" rowspan="2">Tipo de equipe</th><th scope="colgroup" colspan="3">Dia</th><th scope="colgroup" colspan="3">Acumulado</th><th scope="colgroup" colspan="3">Projeção</th></tr><tr class="pg-sb"><th scope="col" class="n pg-g1">Meta</th><th scope="col" class="n">Real</th><th scope="col" class="n">%</th><th scope="col" class="n pg-g1">Meta</th><th scope="col" class="n">Real</th><th scope="col" class="n">%</th><th scope="col" class="n pg-g1">Meta</th><th scope="col" class="n">Real</th><th scope="col" class="n">%</th></tr></thead><tbody>' +
      AREAS.map(a => { const da = R.L.filter(l => l.q.ar === a); if (!da.length) return ''; const tp = [...new Set(da.map(l => l.q.te))].sort(); return linha(AREA_NM[a], da, 'pg-ar') + tp.map(t => tipo(a, t, da.filter(l => l.q.te === t))).join(''); }).join('') + linha('Total CGB', R.L, 'pg-tt') + '</tbody></table></div></div>';
  }

  /* ---------- Produtividade: o que está na meta, onde está o desvio e o que cobrar ---------- */
  function porEquipe(R) {
    const D0 = R.D0;
    return R.L.map(l => {
      const q = l.q, o = { q, r: q.r, m: 0, re: 0, mMes: 0, util: 0, resta: 0, com: 0, zero: 0, semApont: [], semSinal: 0, rSemSinal: 0 };
      for (const x of l.ds) {
        const dd = x.d.slice(8); o.mMes += x.m; if (x.d > D0) { if (x.m > 0) o.resta++; continue; }
        o.m += x.m; o.re += x.r; if (x.m > 0) o.util++; if (x.r > 0) o.com++; else if (x.m > 0) o.zero++;
        if (q.tp === 'DISP') continue;
        const viu = PRES[q.r] && PRES[q.r][dd];
        if (q.ar === 'GOMAN' && viu && !x.pv) o.semApont.push(dd);
        if (x.m > 0 && !viu && !x.pv) { o.semSinal++; o.rSemSinal += x.m; }
      }
      return o;
    });
  }
  const soma = (L, k) => L.reduce((a, x) => a + x[k], 0);
  const barra = p => '<span class="pg-bar" aria-hidden="true"><i style="width:' + Math.min(100, p / 1.2 * 100).toFixed(1) + '%;background:' + (p >= 0.99999 ? C.gOk : p >= 0.9 ? '#d99100' : C.gAb) + '"></i><u></u></span>';
  const marca = p => '<b style="color:' + (p >= 0.99999 ? C.tOk : p >= 0.9 ? '#a86f00' : C.tAb) + '">' + (p >= 0.99999 ? '▲ ' : '▼ ') + pct1(p) + '</b>';
  function cartao(nome, es, R, ar) {
    const m = soma(es, 'm'), re = soma(es, 're'), mm = soma(es, 'mMes'), p = div1(re, m), du = R.D.filter(d => d > R.D0).reduce((a, d) => a + duCal(d), 0), feitos = R.D.filter(d => d <= R.D0).reduce((a, d) => a + duCal(d), 0), falta = mm - re;
    return '<article class="pg-cd"><small>' + nome + ' · até ' + dataBR(R.D0).slice(0, 5) + '</small><strong>' + mil(re) + '</strong><span>' + marca(p) + ' da meta de ' + mil(m) + '</span>' + barra(p) +
      '<dl><div><dt>' + (R.D[0].slice(8) === '01' ? 'Meta do mês' : 'Meta do período') + '</dt><dd>' + mil(mm) + '</dd></div><div><dt>Falta para o mês</dt><dd>' + (falta > 0 ? mil(falta) : 'batida') + '</dd></div><div><dt>Feito por dia útil</dt><dd>' + mil(feitos ? re / feitos : 0) + '</dd></div><div><dt>Precisa por dia útil</dt><dd>' + (du && falta > 0 ? mil(falta / du) : '—') + '</dd></div></dl></article>';
  }
  function pagPro(R) {
    const E = porEquipe(R), D0 = R.D0, areas = AREAS.filter(a => E.some(e => e.q.ar === a));
    const cds = cartao('CGB', E, R) + areas.map(a => cartao(AREA_NM[a], E.filter(e => e.q.ar === a), R, a)).join('');
    const dif = e => e.re - e.m, abaixo = E.filter(e => e.m > 0 && dif(e) < 0).sort((a, b) => dif(a) - dif(b));
    const tot = -abaixo.reduce((a, e) => a + dif(e), 0), top = abaixo.slice(0, 10), t10 = -top.reduce((a, e) => a + dif(e), 0);
    const sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), nsa = sa.reduce((a, e) => a + e.semApont.length, 0);
    const ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal), nss = soma(ss, 'semSinal'), rss = soma(ss, 'rSemSinal');
    const lista = (ls, f) => '<ol>' + ls.map(e => '<li><b>' + esc(e.r) + '</b><span>' + f(e) + '</span></li>').join('') + '</ol>';
    const acoes = '<div class="pg-ac3"><article><h4>' + (top.length ? top.length + ' equipes somam ' + mil(t10) + ' do que falta' : 'Ninguém abaixo da meta') + '</h4><small>' + pl(abaixo.length, 'equipe abaixo', 'equipes abaixo') + ' da meta até ' + dSem(D0) + ', somando ' + mil(tot) + '</small>' + lista(top, e => mil(-dif(e)) + ' abaixo · ' + pct1(div1(e.re, e.m))) + '</article>' +
      '<article><h4>' + pl(nsa, 'dia de equipe sem apontamento', 'dias de equipe sem apontamento') + '</h4><small>GOMAN: a equipe aparece no SIGA e não tem valor na planilha. Cobrar o apontamento.</small>' + lista(sa.slice(0, 10), e => pl(e.semApont.length, 'dia', 'dias') + ': ' + e.semApont.slice(0, 6).join(', ') + (e.semApont.length > 6 ? '…' : '')) + '</article>' +
      '<article><h4>' + mil(rss) + ' de meta sem sinal da equipe</h4><small>' + pl(nss, 'dia de equipe', 'dias de equipe') + ' com meta, sem SIGA e sem produção. Conferir se era folga: se era, a meta está cobrando demais.</small>' + lista(ss.slice(0, 10), e => pl(e.semSinal, 'dia', 'dias') + ' · ' + mil(e.rSemSinal)) + '</article></div>';
    const bs = [...new Set(E.map(e => e.q.b))].filter(Boolean).sort();
    const cel = es => { if (!es.length) return '<td class="n">—</td>'; const m = soma(es, 'm'), re = soma(es, 're'); if (!m) return '<td class="n">sem meta</td>'; return '<td class="n" title="' + brl(re) + ' de ' + brl(m) + '">' + marca(div1(re, m)) + '<small>' + mil(re) + ' · ' + es.length + ' eq.</small></td>'; };
    const base = '<div class="pc">' + titulo('Atingimento por base', 'Realizado ÷ meta até ' + dSem(D0) + ' · embaixo, o realizado e a quantidade de equipes') + '<div class="tw"><table class="pg-t1 pg-bs bk-t"><thead><tr><th scope="col">Base</th>' + areas.map(a => '<th scope="col" class="n">' + AREA_NM[a] + '</th>').join('') + '<th scope="col" class="n">Total</th></tr></thead><tbody>' + bs.map(b => { const es = E.filter(e => e.q.b === b); return '<tr><th scope="row">' + esc(b) + '</th>' + areas.map(a => cel(es.filter(e => e.q.ar === a))).join('') + cel(es) + '</tr>'; }).join('') + '</tbody></table></div></div>';
    const rk = E.filter(e => e.m > 0 || e.re > 0).sort((a, b) => div1(a.re, a.m) - div1(b.re, b.m) || dif(a) - dif(b));
    const tab = '<div class="pc">' + titulo('Ranking das equipes', pl(rk.length, 'equipe', 'equipes') + ' · da mais distante da meta para a melhor · use os Filtros para ver uma área ou base') + '<p><button type="button" class="btn sm" data-pg="xlsx">Baixar em Excel</button></p><div class="tw pg-tw2"><table class="pg-t1 pg-rk bk-t"><thead><tr><th scope="col">Equipe</th><th scope="col">Área · base</th><th scope="col">Tipo</th><th scope="col" class="n">Meta</th><th scope="col" class="n">Realizado</th><th scope="col">Atingimento</th><th scope="col" class="n">Diferença</th><th scope="col" class="n">Dias com produção</th><th scope="col" class="n">Média por dia</th><th scope="col" class="n">Dias zerados</th></tr></thead><tbody>' +
      rk.map(e => '<tr><th scope="row">' + esc(e.r) + '</th><td>' + esc(AREA_NM[e.q.ar] + ' · ' + e.q.b) + '</td><td>' + esc(e.q.te) + '</td><td class="n">' + brl0(e.m) + '</td><td class="n">' + brl0(e.re) + '</td><td>' + (e.m ? marca(div1(e.re, e.m)) + barra(div1(e.re, e.m)) : 'sem meta') + '</td><td class="n">' + (dif(e) >= 0 ? '+' : '−') + ' ' + brl0(Math.abs(dif(e))) + '</td><td class="n">' + e.com + '</td><td class="n">' + (e.com ? brl0(e.re / e.com) : '—') + '</td><td class="n">' + e.zero + '</td></tr>').join('') + '</tbody></table></div></div>';
    const ate = '<p class="pg-ef">Último dia completo de cada área: ' + areas.map(a => '<b>' + AREA_NM[a] + '</b> ' + (R.corte[a] ? dSem(R.corte[a]) : 'sem dado')).join(' · ') + '. Os números abaixo vão até <b>' + dSem(D0) + '</b>, para comparar as áreas pelo mesmo período.</p>';
    return ate + '<div class="pg-cds">' + cds + '</div>' + acoes + base + tab;
  }
  function baixar() {
    const R = calcula(), E = porEquipe(R), n = v => Math.round(v * 100) / 100;
    const linhas = E.map(e => ({ Equipe: e.r, 'Área': AREA_NM[e.q.ar], Base: e.q.b, Tipo: e.q.te, Subtipo: e.q.sub, 'Meta até a data': n(e.m), 'Realizado até a data': n(e.re), 'Atingimento %': e.m ? n(e.re / e.m * 100) : '', 'Diferença': n(e.re - e.m), 'Meta do mês': n(e.mMes), 'Dias com produção': e.com, 'Dias zerados': e.zero, 'Dias sem apontamento': e.semApont.join(', '), 'Dias com meta sem sinal': e.semSinal }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(linhas), 'Equipes'); XLSX.writeFile(wb, 'produtividade-cgb-ate-' + R.D0 + '.xlsx');
  }
  /* resumo do apontamento da GOMAN contra o SIGA, na tela Controle dos Dados */
  function apontamento(R) {
    const E = porEquipe(R).filter(e => e.q.ar === 'GOMAN' && e.q.tp !== 'DISP'), nunca = E.filter(e => e.re > 0 && !PRES[e.r]).map(e => e.r);
    return nunca.length ? '<details class="es-av"><summary><b>' + nunca.length + '</b>equipes com produção na planilha que não aparecem no SIGA no mês</summary><p>Conferir o prefixo ou se o relatório do SIGA cobre essas equipes.</p><div class="es-ls">' + nunca.map(x => '<span>' + esc(x) + '</span>').join('') + '</div></details>' : '';
  }

  /* ---------- página 2: Resultado Financeiro ---------- */
  function pagGra(R) { return botoes('vg', [['mes', 'Por mês'], ['dia', 'Por dia'], ['eq', 'Por equipe']]) + (F.vg === 'eq' ? pagVis(R) : pagRes(R)); }
  function pagTab(R) { return botoes('vt', [['dia', 'Diário'], ['sem', 'Semanal']]) + (F.vt === 'sem' ? pagSem(R) : pagDia(R)); }
  function pagRes(R) {
    const semPl = Object.keys(PRDS).filter(ym => !PRDS[ym] && ym !== F.mes), meses = Object.keys(PRDS).filter(ym => PRDS[ym] || ym === F.mes).sort(), H = R.H, porMes = meses.map(ym => { const L = ym === F.mes ? R.L : linhasDo(ym, false).L; return { ym, m: somaDias(L, () => true, 'm'), r: somaDias(L, () => true, 'r') }; });
    const dias = R.D.filter(d => d < H), mD = dias.map(d => somaDias(R.L, x => x.d === d, 'm')), rD = dias.map(d => somaDias(R.L, x => x.d === d, 'r'));
    const ac = { m: somaDias(R.L, () => true, 'm'), r: somaDias(R.L, () => true, 'r') };
    const pMes = '<div class="pg-ac"><div><small>Acumulado · realizado</small><b>' + brl(ac.r) + '</b></div><div><small>Acumulado · meta do mês</small><b>' + brl(ac.m) + '</b></div><div><small>Atingimento do mês inteiro</small><b style="color:' + pCor(div1(ac.r, ac.m), C.gOk, C.gAb) + '">' + pct(div1(ac.r, ac.m)) + '</b></div></div>' +
      '<div class="pc">' + titulo('Real vs meta por mês', 'Colunas = realizado do mês · linha = meta do mês · ' + F.mes.slice(0, 4) + (semPl.length ? ' · fora do gráfico, por não terem planilha de produção enviada: ' + semPl.map(mesCurto).join(', ') : '')) +
      combo({ cats: porMes.map(x => ({ t: mesCurto(x.ym) })), bars: porMes.map(x => ({ v: x.r, c: 'var(--pg-navy)' })), bCor: 'var(--pg-navy)', lines: [{ v: porMes.map(x => x.m), c: LINHA, nome: 'Meta' }], lab: true, cw: 90, aria: 'Realizado e meta por mês' }) + '</div>';
    return F.vg === 'mes' ? pMes : '<div class="pc">' + titulo('Realizado por dia', 'Até ontem · coluna verde quando o realizado passou a meta do dia, vermelha quando ficou abaixo') +
      combo({ cats: dias.map(d => ({ t: d.slice(8) + '/' + d.slice(5, 7), s: SEM[wd(d)].toUpperCase() })), bars: rD.map((v, i) => ({ v, c: mD[i] < v ? C.tOk : C.tAb })), bCor: C.tOk, lines: [{ v: mD, c: LINHA, nome: 'Meta' }], lab: true, cw: 52, legExtra: '<span><i style="background:' + C.tAb + '"></i>Realizado abaixo da meta</span>', aria: 'Realizado e meta por dia' }) + '</div>';
  }

  /* ---------- página 3: Diário Financeiro (equipe × dia, com a medida escolhida) ---------- */
  function horas(v, q) {
    if (q && !TIPOS_HORA.includes(limpo(q.te))) return ' ';
    if (!v) return '00:00:00'; const h = Math.floor(v), mi = Math.floor(((v - h) * 1440) % 60); return h.toLocaleString('pt-BR') + ':' + String(mi).padStart(2, '0') + ':00';
  }
  function metaProp(x, q) { const hd = wd(x.d) === 6 ? 4 : 8, mp = x.m * x.h / hd; if (!x.h) return x.m; if (mp === 0 && x.m > 0 && !x.futuro) return x.m; if (!TIPOS_HORA.includes(limpo(q.te))) return x.m * (x.futuro ? 0 : 1); return mp; }
  function valorCel(med, x, q) {
    switch (med) {
      case 'META x REAL': return 'Meta: ' + brl0(x.m) + '\nReal: ' + brl0(x.r);
      case 'PRODUÇÃO': return brl(x.r);
      case 'FALTAS': return x.fal ? num(x.fal) : '';
      case 'JUSTIFICATIVA': return x.j && x.j.trim() ? x.j : '';
      case 'HORAS': return horas(x.h, q);
      case 'META': return brl(x.m);
      case 'META PROP.': return brl(metaProp(x, q));
      case 'PRODUÇÃO PROP.': return brl(x.rr);
    }
    return '';
  }
  function corCel(med, x, q) { if (med === 'META PROP.' || med === 'PRODUÇÃO PROP.') return metaProp(x, q) <= x.r ? C.pOk : C.pAb; return x.r === 0 ? C.cZero : x.m <= x.r ? C.cOk : C.cAb; }
  function pivo(R, med, dias, comCor) {
    const ls = R.L.filter(l => l.ds.some(x => x.tem));
    if (!ls.length) return '<p class="pg-vz">' + (CAD && MET ? 'Nenhuma equipe com esses filtros.' : 'Envie as bases em <b>Atualizar com o SIGA</b> para a produção aparecer.') + '</p>';
    const tot = (xs, q) => { const s = k => xs.reduce((a, x) => a + x[k], 0);
      switch (med) { case 'META x REAL': return 'Meta: ' + brl0(s('m')) + '\nReal: ' + brl0(s('r')); case 'PRODUÇÃO': return brl(s('r')); case 'FALTAS': return num(s('fal')); case 'JUSTIFICATIVA': return num(xs.filter(x => x.j && x.j.trim()).length); case 'HORAS': return horas(s('h'), null); case 'META': return brl(s('m')); case 'META PROP.': return brl(xs.reduce((a, x) => a + metaProp(x, x.q), 0)); case 'PRODUÇÃO PROP.': return brl(s('rr')); } return ''; };
    const th = dias.map(d => '<th scope="col"><span>' + d.slice(8) + '-' + mesCurto(d.slice(0, 7)) + '</span><small>' + SEM[wd(d)].toUpperCase() + '</small></th>').join('');
    const body = ls.map(l => { const xs = l.ds.filter(x => dias.includes(x.d)).map(x => Object.assign({ q: l.q }, x));
      return '<tr><th scope="row" class="pg-eq">' + esc(l.q.r) + '</th>' + xs.map(x => { if (!x.tem) return '<td class="pg-vz0">' + (x.e && !x.e.meta ? '<span class="pg-es" title="Escala: ' + esc(ESC_TXT[x.e.k]) + '">' + (x.e.k === 'fer' ? 'FE' : x.e.k === 'aus' ? 'A' : 'F') + '</span>' : '') + '</td>';
        const v = valorCel(med, x, l.q), cor = comCor ? corCel(med, x, l.q) : '', semMetaEsc = x.e && !x.e.meta, tip = l.q.r + ' · ' + dSem(x.d) + ' · meta ' + brl(x.m) + (x.mB !== x.m ? ' (Power BI: ' + brl(x.mB) + ')' : '') + ' · realizado ' + brl(x.r) + (x.e ? ' · escala: ' + ESC_TXT[x.e.k] : ' · frequência ' + (x.fc || 'vazia')) + (x.j ? ' · ' + x.j : '');
        return '<td' + (cor ? ' class="pg-cc' + (cor === C.cAb || cor === C.pAb ? ' pg-cr' : '') + '" style="--c:' + cor + '"' : '') + ' title="' + esc(tip) + '">' + (semMetaEsc ? '<span class="pg-es">' + (x.e.k === 'fer' ? 'FE' : x.e.k === 'aus' ? 'A' : 'F') + '</span> ' : '') + esc(v).replace(/\n/g, '<br>') + '</td>'; }).join('') + '<td class="pg-tc">' + esc(tot(xs.filter(x => x.tem), l.q)).replace(/\n/g, '<br>') + '</td></tr>'; }).join('');
    const ft = '<tr class="pg-tt"><th scope="row">Total</th>' + dias.map(d => { const xs = []; ls.forEach(l => { const x = l.ds.find(y => y.d === d); if (x && x.tem) xs.push(Object.assign({ q: l.q }, x)); }); return '<td>' + esc(tot(xs)).replace(/\n/g, '<br>') + '</td>'; }).join('') + '<td>' + esc(tot([].concat(...ls.map(l => l.ds.filter(x => x.tem && dias.includes(x.d)).map(x => Object.assign({ q: l.q }, x)))))).replace(/\n/g, '<br>') + '</td></tr>';
    return '<div class="tw pg-pw"><table class="pg-pv bk-t' + (med === 'META x REAL' ? ' pg-mr' : '') + '"><thead><tr><th scope="col" class="pg-eq">Equipe</th>' + th + '<th scope="col">Total</th></tr></thead><tbody>' + body + ft + '</tbody></table></div>';
  }
  function legCel(prop) { return '<div class="pg-lg">' + (prop ? [[C.pOk, 'Meta proporcional batida'], [C.pAb, 'Abaixo da meta proporcional']] : [[C.cOk, 'Meta batida'], [C.cAb, 'Abaixo da meta'], [C.cZero, 'Sem realizado']]).map(([c, t]) => '<span><i style="background:' + c + '"></i>' + t + '</span>').join('') + (F.esc === 'sim' ? '<span><b class="pg-es">F</b> <b class="pg-es">FE</b> <b class="pg-es">A</b> escala: folga, feriado, férias/afastamento (sem meta)</span>' : '') + '</div>'; }
  function pagDia(R) {
    const dias = R.D.filter(d => d < R.H), med = F.med, ls = R.L, todos = [].concat(...ls.map(l => l.ds.filter(x => x.tem && dias.includes(x.d)).map(x => Object.assign({ q: l.q }, x))));
    const s = k => todos.reduce((a, x) => a + x[k], 0), mA = somaDias(ls, x => x.d <= R.D0, 'm'), rA = somaDias(ls, x => x.d <= R.D0, 'r');
    const card = { 'META x REAL': 'Meta: ' + brl(mA) + ' · Real: ' + brl(rA), 'PRODUÇÃO': 'TOTAL REALIZADO: ' + brl(s('r')), 'FALTAS': 'TOTAL DE FALTAS: ' + num(s('fal')), 'JUSTIFICATIVA': 'TOTAL JUSTIFICATIVAS: ' + num(todos.filter(x => x.j && x.j.trim()).length), 'HORAS': 'TOTAL HORAS: ' + horas(s('h'), null), 'META': 'TOTAL META: ' + brl(s('m')), 'META PROP.': 'TOTAL META: ' + brl(todos.reduce((a, x) => a + metaProp(x, x.q), 0)), 'PRODUÇÃO PROP.': 'TOTAL REALIZADO: ' + brl(s('r')) }[med];
    return '<div class="pc">' + titulo('Diário financeiro · ' + med, 'Até ontem · troque o que aparece em cada célula em Filtros → "Mostrar na tabela"') + '<p class="pg-tot">' + esc(card) + '</p>' + legCel(med === 'META PROP.' || med === 'PRODUÇÃO PROP.') + pivo(R, med, dias, true) + '</div>';
  }

  /* ---------- página 4: Report Semanal ---------- */
  function pagSem(R) {
    const dias = R.D.filter(d => d < R.H), M = R.M, sem = {};
    R.D.forEach(d => { const k = 'SEMANA ' + (Math.floor((+d.slice(8) - 1) / 7) + 1); (sem[k] = sem[k] || []).push(d); });
    const cards = Object.keys(sem).map(k => { const m = somaDias(R.L, x => sem[k].includes(x.d), 'm'), r = somaDias(R.L, x => sem[k].includes(x.d), 'r'), p = div1(r, m);
      return '<div class="pg-wk"><b>' + k + '</b><small>' + dataBR(sem[k][0]).slice(0, 5) + ' a ' + dataBR(sem[k][sem[k].length - 1]).slice(0, 5) + '</small><span>Meta <b>' + brl0(m) + '</b></span><span>Realizado <b>' + brl0(r) + '</b></span><span>% <b style="color:' + pCor(p, C.tOk, C.tAb) + '">' + pct1(p) + '</b></span></div>'; }).join('');
    return '<div class="pg-rs"><div class="pc">' + titulo('Diário financeiro · meta x real', 'Até ontem · cada célula mostra a meta e o realizado do dia') + legCel(false) + pivo(R, 'META x REAL', dias, true) + '</div>' +
      '<aside class="pg-rsd"><div class="pg-gs2">' + gauge(M.pAc, 'ACUMULADO', pCor(M.pAc, C.gOk, C.gAb)) + gauge(M.pPj, 'PROJEÇÃO', pCor(M.pPj, C.gOk, C.gAb)) + '</div>' + cards + '</aside></div>';
  }

  /* ---------- página 5: Visão por Equipe ---------- */
  function pagVis(R) {
    const M = R.M, D0 = R.D0, corMes = (m, r) => m === 0 ? C.tOk : div1(r, m) <= 0.9999 ? C.tAb : C.tOk;
    const mD = R.D.map(d => somaDias(R.L, x => x.d === d, 'm')), rD = R.D.map(d => somaDias(R.L, x => x.d === d, 'r'));
    const eqs = R.L.map(l => ({ r: l.q.r, m: l.ds.reduce((a, x) => a + (x.d <= D0 ? x.m : 0), 0), re: l.ds.reduce((a, x) => a + (x.d <= D0 ? x.r : 0), 0) }));
    return '<div class="pg-ve"><div class="pc pg-vg">' + titulo('% realizado', 'acumulado até ' + dSem(D0)) + gauge(M.pAc, 'REALIZADO ÷ META', corMes(M.mAc, M.rAc)) + '<p class="pg-vgn">' + brl(M.rAc) + ' de ' + brl(M.mAc) + '</p></div>' +
      '<div class="pc">' + titulo('Realizado por dia', 'Linha azul = realizado · linha amarela = meta do dia') + combo({ cats: R.D.map(d => ({ t: d.slice(8), s: SEM[wd(d)].toUpperCase() })), lines: [{ v: rD.map((v, i) => R.D[i] < R.H ? v : null), c: '#0070C0', nome: 'Realizado' }, { v: mD, c: '#FFC000', nome: 'Meta' }], cw: 34, minW: 600, aria: 'Realizado por dia' }) + '</div></div>' +
      '<div class="pc">' + titulo('Produção por equipe', 'Colunas = realizado acumulado até ' + dSem(D0) + ' (verde bateu, vermelho abaixo) · linha = meta acumulada') +
      combo({ cats: eqs.map(e => ({ t: e.r })), bars: eqs.map(e => ({ v: e.re, c: corMes(e.m, e.re), t: 'meta ' + brl(e.m) + ' · ' + pct(div1(e.re, e.m)) })), bCor: C.tOk, lines: [{ v: eqs.map(e => e.m), c: LINHA, nome: 'Meta acumulada' }], cw: 40, legExtra: '<span><i style="background:' + C.tAb + '"></i>Abaixo da meta</span>', aria: 'Realizado acumulado por equipe' }) + '</div>';
  }

  /* ---------- página 6: Controle dos Dados (PAINEL) ---------- */
  function pagPai(R) {
    const D0 = R.D0, eqs = R.L.map(l => ({ r: l.q.r, m: l.ds.reduce((a, x) => a + (x.d <= D0 ? x.m : 0), 0), re: l.ds.reduce((a, x) => a + (x.d <= D0 ? x.r : 0), 0) }));
    const bases = {}; R.L.forEach(l => { bases[l.q.b] = (bases[l.q.b] || 0) + l.ds.reduce((a, x) => a + (x.d <= D0 ? x.r : 0), 0); });
    const mn = F.pmin === '' ? -Infinity : +F.pmin / 100, mxp = F.pmax === '' ? Infinity : +F.pmax / 100;
    const rows = []; R.L.forEach(l => l.ds.forEach(x => { if (x.tem && x.d <= D0) { const p = div1(x.r, x.m); if (p >= mn && p <= mxp) rows.push({ l, x, p }); } }));
    rows.sort((a, b) => b.x.d.localeCompare(a.x.d) || a.l.q.b.localeCompare(b.l.q.b) || a.l.q.r.localeCompare(b.l.q.r));
    const mostra = rows.slice(0, 400);
    return '<div class="pc">' + titulo('Realizado x meta por equipe', 'Acumulado de ' + dSem(R.M.ini) + ' até ' + dSem(D0)) + combo({ cats: eqs.map(e => ({ t: e.r })), bars: eqs.map(e => ({ v: e.re, c: '#711424' })), bCor: '#711424', lines: [{ v: eqs.map(e => e.m), c: LINHA, nome: 'Meta' }], cw: 40, aria: 'Realizado e meta por equipe' }) + '</div>' +
      '<div class="pg-pa"><div class="pc">' + titulo('Realizado por base', 'Até ' + dSem(D0)) + combo({ cats: Object.keys(bases).sort().map(b => ({ t: b })), bars: Object.keys(bases).sort().map(b => ({ v: bases[b], c: COR_BASE[limpo(b)] || '#711424' })), bCor: '#830537', lab: true, minW: 300, cw: 50, aria: 'Realizado por base' }) + '</div>' +
      '<div class="pc">' + titulo('Dados por equipe e dia', pl(rows.length, 'linha', 'linhas') + (F.pmin !== '' || F.pmax !== '' ? ' com % do dia entre ' + (F.pmin || '…') + '% e ' + (F.pmax || '…') + '%' : '') + (rows.length > mostra.length ? ' · mostrando as 400 mais recentes' : '')) +
      '<div class="tw pg-tw2"><table class="pg-t1 pg-t2"><thead><tr><th scope="col">Dia</th><th scope="col">Data</th><th scope="col">Base</th><th scope="col">Equipe</th><th scope="col" class="n">Meta</th><th scope="col" class="n">Realizado</th><th scope="col">Justificativa</th><th scope="col" class="n">Falta</th><th scope="col" class="n">% dia</th></tr></thead><tbody>' +
      mostra.map(({ l, x, p }) => '<tr><td>' + SEM[wd(x.d)].toUpperCase() + '</td><td>' + dataBR(x.d) + '</td><td>' + esc(l.q.b) + '</td><td>' + esc(l.q.r) + '</td><td class="n">' + brl(x.m) + '</td><td class="n">' + (x.r ? brl(x.r) : '') + '</td><td class="pg-jt">' + esc(x.j || '') + '</td><td class="n">' + (x.fal ? num(x.fal) : '0') + '</td><td class="n"><b style="color:' + pCor(p, C.gOk, C.gAb) + '">' + pct(p) + '</b></td></tr>').join('') + '</tbody></table></div></div></div>';
  }

  /* ---------- conferência e textos ---------- */
  function conferencia(R) {
    const cadR = new Set(R.Q.map(q => q.r)), todos = (CAD && CAD.eq) || {}, P = R.P;
    const coiFora = Object.keys(SIG).filter(r => !todos[r]).map(r => ({ r, v: Object.entries(SIG[r]).filter(([d]) => d.startsWith(F.mes)).reduce((a, [, v]) => a + v, 0) })).filter(x => x.v).sort((a, b) => b.v - a.v);
    const semFis = R.Q.filter(q => q.ar === 'GERE' && !Object.values(FIS).some(d => d.eq[q.r])).map(q => q.r);
    const foraCad = Object.keys(P).filter(r => !cadR.has(r)).sort().map(r => ({ r, v: Object.values(P[r].p).reduce((a, b) => a + b, 0), noCad: !!todos[r] })).filter(x => x.v || !x.noCad);
    const repet = Object.keys(P).filter(r => P[r].arqs.length > 1).sort().map(r => r + ' (' + P[r].arqs.join(' e ') + ')');
    const semPlan = R.Q.filter(q => q.ar === 'GOMAN' && q.tp !== 'DISP' && !q.prod && /[XM]/.test(q.f)).map(q => q.r), semMeta = [...new Set(R.L.filter(l => l.semMeta).map(l => l.q.sub))], semCoi = R.Q.filter(q => q.ar === 'GSTC' && q.tp !== 'DISP' && !q.prod && /[XM]/.test(q.f)).map(q => q.r);
    const it = (t, l, s, cor) => l.length ? '<details class="es-av"><summary><b' + (cor ? ' style="background:' + cor + '"' : '') + '>' + l.length + '</b>' + t + '</summary><p>' + s + '</p><div class="es-ls">' + l.map(r => '<span>' + esc(r) + '</span>').join('') + '</div></details>' : '';
    return it('equipes nas planilhas de produção fora do cadastro do Power BI neste mês', foraCad.map(x => x.r + (x.v ? ' · ' + mil(x.v) : '') + (x.noCad ? ' (sem frequência no mês)' : '')), 'Estes valores das planilhas não entram na conta, como no Power BI: a equipe precisa estar na EQUIPES E FREQUÊNCIA, com frequência no mês. Confira o prefixo (nome digitado errado some com a produção).', '#c8102e') +
      it('equipes que estão em mais de um arquivo', repet, 'O valor é somado, como no Power BI. Confira se não é a mesma produção lançada duas vezes.') +
      it('equipes do cadastro sem planilha de produção no mês', semPlan, 'Têm meta, mas nenhuma planilha enviada traz a produção delas: o realizado fica zero.') +
      it('subtipos sem meta para o mês na planilha METAS', semMeta, 'Sem meta do mês, a meta destas equipes fica zero.') +
      it('equipes da GSTC sem R$ no SIGA (COI) no mês', semCoi, 'Têm meta, mas nenhum serviço com preço no COI salvo no site.') +
      it('prefixos com R$ no COI fora do cadastro', coiFora.map(x => x.r + ' · ' + mil(x.v)), 'Este valor não entra no total.', '#c8102e') +
      it('equipes de fiscalização que não aparecem no FIS do mês', semFis, 'Sem aparecer no FIS, contam como falta: realizado zero.');
  }
  function fontes() {
    if (ocup) return 'Lendo as bases da produção e a escala…';
    const p = [], doMes = PRDS[F.mes], arqs = doMes && doMes.f ? Object.values(doMes.f) : [], u = arqs.map(a => a.em).sort().pop();
    p.push(arqs.length ? '<b>' + pl(arqs.length, 'planilha', 'planilhas') + '</b> de produção de ' + mesTxt(F.mes) + ' (último envio ' + horaDe(u) + ')' : '<b>nenhuma planilha de produção</b> de ' + mesTxt(F.mes) + ' enviada');
    p.push('GSTC pelo SIGA (COI) · Fiscalização com as faltas do GERE'); p.push(CAD ? 'equipes e frequência de ' + horaDe(CAD.em) : '<b>EQUIPES E FREQUÊNCIA não enviada</b>');
    p.push(MET ? 'metas de ' + horaDe(MET.em) : '<b>METAS não enviada</b>');
    p.push(FER ? 'feriados de ' + horaDe(FER.em) : 'feriados do cadastro da Central (a planilha FERIADOS do Power BI não foi enviada)');
    const rj = (CFG && CFG.reaj) || []; p.push(rj.length ? 'reajuste do realizado: ' + rj.map(r => num(r.p) + '% de ' + dataBR(r.de) + (r.ate ? ' a ' + dataBR(r.ate) : ' em diante') + (r.areas ? ' (só ' + r.areas.join(', ') + ')' : '')).join(', ') : '<b>sem reajuste sobre o realizado</b> (o Power BI aplica; cadastre em Atualizar com o SIGA)');
    return 'Bases: ' + p.join(' · ') + '.';
  }
  function faixaEscala(R) {
    if (F.esc !== 'sim') return '<p class="pg-ef">Meta pela escala <b>desligada</b>: os números seguem a frequência do Power BI (X, M e P), sem nenhuma troca.</p>';
    const e = !ESC || !ESC.ligado ? 'A ligação com o <b>Controle de Jornada</b> ainda não está ativa: a meta segue a frequência do Power BI.' : ESC.erro ? 'Não consegui ler a escala agora: a meta segue a frequência do Power BI.' : null;
    if (e) return '<p class="pg-ef">' + e + '</p>';
    const dAte = R.M.mBAc - R.M.mAc, dMes = R.M.mBPj - R.M.mPj, n = R.L.reduce((a, l) => a + l.ds.filter(x => x.e && !x.e.meta && x.mB > 0).length, 0);
    return '<p class="pg-ef"><b>Meta pela escala do Controle de Jornada</b> (lida às ' + (ESC.geradoEm ? new Date(ESC.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }) : '') + '; vale a partir de ' + dSem(ESC.vigencia || SAB_CORTE) + '): ' + (n ? pl(n, 'dia de equipe', 'dias de equipe') + ' de folga, feriado, férias ou afastamento ficaram sem meta no mês. A escala tirou <b>' + brl(Math.max(0, dAte)) + '</b> da meta até ' + dSem(R.D0) + ' e <b>' + brl(Math.max(0, dMes)) + '</b> no mês, em relação ao Power BI.' : 'até agora a escala não tirou meta em relação ao Power BI.') + ' Para ver exatamente o Power BI, desligue em Filtros → "Meta pela escala".</p>';
  }

  /* ---------- tela ---------- */
  /* a área mais atrasada segura a data dos totais: dizer isso na tela */
  function avisoCorte(R) {
    const c = Object.entries(R.corte || {}), depois = c.filter(x => x[1] > R.D0), presas = c.filter(x => x[1] <= R.D0);
    if (!depois.length || !presas.length) return '';
    const nomes = l => l.map(x => AREA_NM[x[0]] || x[0]).join(' e ');
    return '<p class="pg-mt" role="note"><b>Atenção</b>Os totais vão até ' + dSem(R.D0) + ' porque ' + nomes(presas) + (presas.length > 1 ? ' só têm' : ' só tem') + ' dados até essa data. ' + nomes(depois) + (depois.length > 1 ? ' já têm' : ' já tem') + ' dados até ' + dSem(depois.map(x => x[1]).sort().pop()) + ', que ainda não entram.</p>';
  }
  function desenha() {
    if (!sec.isConnected) return; const pg = aqui() || inicial();
    const topo = '<div class="ubar es-bar"><div class="ubar-l"><span class="ubar-ic">' + svg(IC.prd) + '</span><div class="ubar-t"><span class="ubar-tag">PRODUÇÃO CGB · ' + pg.sub.split(' · ')[0].toUpperCase() + '</span><h2>' + pg.t + '</h2><span><b>' + mesTxt(F.mes) + '</b> · visão ' + (F.vis === 'real' ? 'REAL' : 'PREVISTO') + ' · ' + (F.esc === 'sim' ? 'meta pela escala' : 'igual ao Power BI') + '</span>' + (pronto ? '<span>' + atualizadoEm() + '</span>' : '') + '</div></div>' + (pronto && !ocup ? '<div class="ubar-r"><button type="button" class="uprint es-mb" data-pg="novo">' + svg(IC.ref) + '<span>Ler de novo</span></button></div>' : '') + '</div>';
    const manut = '';
    if (erro) { sec.innerHTML = topo + manut + '<div class="dcard"><p>' + esc(erro) + '</p><button type="button" class="btn" data-pg="denovo">Tentar de novo</button></div>'; pintaFil(null); return; }
    if (!pronto) { sec.innerHTML = topo + manut + '<div class="gm-sk" role="status" aria-label="Carregando"><i></i><i></i><i></i><i></i></div>'; return; }
    const R = calcula(), n = el('filtrosN');
    const at = FILT.filter(x => F[x[0]]).map(x => [x[0], x[1], lst(x[0]).map(v => AREA_NM[v] || v).join(', ')]).concat(F.busca ? [['busca', 'Prefixo', F.busca]] : [], F.sit ? [['sit', 'Situação', SIT[F.sit]]] : [], F.de ? [['de', 'A partir de', dSem(F.de)]] : [], F.dia ? [['dia', 'Data', dSem(F.dia)]] : [], F.vis === 'real' ? [['vis', 'Visão', 'REAL']] : [], F.esc === 'nao' ? [['esc', 'Meta', 'igual ao Power BI']] : []);
    if (aqui() && n) { n.hidden = !at.length; n.textContent = at.length; }
    const barra = '<div class="pg-fb"><button type="button" class="pg-fbt" data-pg="filtros"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>Filtros' + (at.length ? '<b>' + at.length + '</b>' : '') + '</button><span>' + mesTxt(F.mes) + ' · até ' + dSem(R.D0) + ' · ' + pl(R.L.length, 'equipe', 'equipes') + '</span></div>' + avisoCorte(R);
    const ch = at.length ? '<div class="ct-fat"><span class="ct-fat-t">Filtros ativos:</span>' + at.map(x => '<button type="button" class="chipf ge-cx" data-pg="tira" data-v="' + x[0] + '" aria-label="Tirar o filtro ' + x[1] + '">' + x[1] + ': ' + esc(x[2]) + '<span class="ge-x"> ✕</span></button>').join('') + '<button type="button" class="btn sm" data-pg="limpa">Limpar filtros</button></div>' : '';
        const corpo = !R.L.length ? '<div class="dcard"><p>' + (CAD && MET ? 'Nenhuma equipe com esses filtros em ' + mesTxt(F.mes) + '.' : 'Envie as bases em <b>Atualizar com o SIGA</b> (planilhas de produção, EQUIPES E FREQUÊNCIA, METAS e FERIADOS) para a produção aparecer.') + '</p></div>' : ({ par: x => window.CGB.cobranca(x, 'par'), rx: x => window.CGB.cobranca(x, 'rx'), rt: x => window.CGB.cobranca(x, 'rt'), cf: x => window.CGB.cobranca(x, 'cf'), res: x => window.CGB.painel ? window.CGB.painel(x) : pagPro(x), eqs: x => window.CGB.equipes(x), sv: x => window.CGB.servicos(x), mon: pagMon, gra: pagGra, tab: pagTab, pai: x => window.CGB.destaques(x) })[pg.v](R);
    sec.innerHTML = topo + abas(pg.id) + barra + manut + (['res', 'eqs', 'pai', 'mon', 'sv', 'par', 'rx', 'rt', 'cf'].includes(pg.v) && pg.id !== ID + '-graf' ? '' : '<p class="ge-nt ge-sit" role="status">' + fontes() + '</p>' + faixaEscala(R) + ch + '<p class="pg-ctx">' + pl(R.L.length, 'equipe', 'equipes') + ' · data escolhida <b>' + dSem(R.D0) + '</b> · troque a data, a visão e os filtros no botão Filtros</p>') + (['res', 'eqs', 'pai', 'mon', 'sv'].includes(pg.v) ? ch : '') + corpo + (pg.v === 'pai' ? '<details class="dcard pg-conf"><summary>Conferência dos dados das planilhas</summary><p class="ge-nt">' + fontes() + '</p>' + pagPai(R) + apontamento(R) + conferencia(R) + '<p class="pg-mais"><a class="btn sm" href="#prod-goman">Tabela meta x real</a> <a class="btn sm" href="#prod-goman-tab">Grade equipe × dia</a> <a class="btn sm" href="#esc-equipes">Calendário das equipes</a></p></details>' : '');
    pintaFil(R);
  }
  function pintaFil(R) {
    const Q = R ? R.Q.filter(q => q.ok) : [], un = f => [...new Set(Q.map(f))].filter(Boolean).sort((a, b) => a.localeCompare(b));
    const outros = k => q => FILT.every(([j]) => j === k || j === 'eq' || bate(j, j === 'base' ? q.b : q[j]));
    const op = { ar: un(q => q.ar), base: un(q => q.b), tp: un(q => q.tp), te: un(q => q.te), co: un(q => q.co), ger: un(q => q.ger), sup: un(q => q.sup), ct: un(q => q.ct), sp: ['Spot BDC', 'Spot STI', 'Demais equipes'], eq: Q.filter(q => outros('eq')(q) || lst('eq').includes(q.r)).map(q => q.r) };
    const a = document.activeElement, fo = a && fil.contains(a) ? a.id : '', D = diasDe(F.mes), D0 = R ? R.D0 : '';
    const sel = (id, t, v, ops) => '<div class="fld"><label for="' + id + '">' + t + '</label><select id="' + id + '">' + ops.map(([k, x]) => '<option value="' + esc(k) + '"' + (k === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>';
    /* mesmo molde dos outros filtros do site: título cinza, um campo por linha e lista com busca e "Selecionar todos" */
    const grupo = t => '<div class="grp">' + t + '</div>';
    const lista = ([k, t, td]) => (k === 'ger' || k === 'sup') && !(op[k] || []).length ? '' : '<div class="fld"><label>' + t + '</label><div class="msel" data-ms="' + k + '" data-todos="' + esc(td) + '" data-nome="marcado(s)"></div></div>';
    const data = (id, t, v, max) => '<div class="fld"><label for="' + id + '">' + t + '</label><input type="date" id="' + id + '" value="' + esc(v || '') + '" min="' + D[0] + '" max="' + (max || '') + '"></div>';
    const de = k => FILT.find(x => x[0] === k);
    const ate = R ? R.D0 : '', volta = n => { const i = D.indexOf(ate); return i < 0 ? '' : D[Math.max(0, i - n + 1)]; };
    const curtos = [['', 'Mês todo'], [volta(1), 'Só o dia'], [volta(7), 'Últimos 7 dias'], [volta(15), 'Últimos 15 dias']].filter(([v], i) => !i || v);
    const meses = Array.from({ length: 12 }, (_, i) => { const x = new Date(+hoje().slice(0, 4), +hoje().slice(5, 7) - 1 - i, 1); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); });
    if (!meses.includes(F.mes)) meses.push(F.mes);
    const rolou = {}; fil.querySelectorAll('.msel[data-ms]').forEach(m => { const l = m.querySelector('.msel-l'); if (l) rolou[m.dataset.ms] = l.scrollTop; });
    fil.innerHTML = '<div style="display:grid;gap:14px">' +
      grupo('Período') + sel('pg-mes', 'Mês', F.mes, meses.map(m => [m, mesTxt(m)])) +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + data('pg-de', 'De', F.de || D[0], D0) + data('pg-dia', 'Até', D0, D[D.length - 1]) + '</div>' +
      sel('pg-atalho', 'Atalho', curtos.some(c => c[0] === (F.de || '')) ? F.de || '' : '-', curtos.concat(curtos.some(c => c[0] === (F.de || '')) ? [] : [['-', 'Datas escolhidas']])) +
      grupo('Equipes') + lista(['eq', 'Prefixo', 'Todos']) +
      '<div class="fld"><label for="pg-busca">Prefixo contém</label><input type="search" id="pg-busca" value="' + esc(F.busca) + '" placeholder="ex.: BCB-O002M" autocomplete="off"></div>' +
      lista(de('ar')) + lista(de('base')) + lista(de('ger')) + lista(de('co')) + lista(de('sup')) + sel('pg-sit', 'Situação', F.sit, [['', 'Todas'], ['ok', SIT.ok], ['no', SIT.no], ['zero', SIT.zero]]) +
      grupo('Tipo') + FILT.filter(x => ['te', 'tp', 'ct', 'sp'].includes(x[0])).map(lista).join('') +
      grupo('Como calcular') + sel('pg-vis', 'Visão', F.vis, [['prev', 'PREVISTO (padrão do Power BI)'], ['real', 'REAL (meta só com X)']]) + sel('pg-esc', 'Meta pela escala', F.esc, [['sim', 'Sim · escala do Controle de Jornada'], ['nao', 'Não · igual ao Power BI']]) +
      grupo('Só para as tabelas antigas') + sel('pg-med', 'Diário Financeiro: mostrar', F.med, MEDS.map(m => [m, m])) + '<div class="fld"><label for="pg-pmin">% do dia a partir de</label><input type="number" id="pg-pmin" inputmode="decimal" value="' + esc(F.pmin) + '" placeholder="ex.: 0"></div><div class="fld"><label for="pg-pmax">% do dia até</label><input type="number" id="pg-pmax" inputmode="decimal" value="' + esc(F.pmax) + '" placeholder="ex.: 99,99"></div></div>';
    fil.querySelectorAll('.msel[data-ms]').forEach(m => {
      const k = m.dataset.ms, st = window.msInit(m); st.sel = new Set(lst(k)); st.setOpts(op[k] || [], k === 'ar' ? v => AREA_NM[v] || v : null);
      m.addEventListener('change', e => { if (e.target !== m) return; msA = k; F[k] = [...st.sel].join('|'); desenha(); });
      if (msA === k) { m.querySelector('.msel-p').hidden = false; m.querySelector('.msel-l').scrollTop = rolou[k] || 0; msA = ''; }
    });
    if (fo && el(fo)) el(fo).focus({ preventScroll: true });
  }

  /* ---------- ações ---------- */
  const AC = {
    ct: v => { F.ct = v; desenha(); }, vg: v => { F.vg = v; desenha(); const b = sec.querySelector('[data-pg="vg"][data-v="' + v + '"]'); if (b) b.focus({ preventScroll: true }); },
    vt: v => { F.vt = v; desenha(); const b = sec.querySelector('[data-pg="vt"][data-v="' + v + '"]'); if (b) b.focus({ preventScroll: true }); },
    xlsx: () => baixar(), novo: () => carrega(true), denovo: () => carrega(false),
    filtros: () => { const b = el('filtrosN'); if (b) b.closest('button').click(); },
    tira: k => { F[k] = k === 'vis' ? 'prev' : k === 'esc' ? 'sim' : ''; desenha(); }, limpa: () => { FILT.forEach(([k]) => { F[k] = ''; }); F.pmin = F.pmax = F.de = F.dia = F.busca = F.sit = ''; F.vis = 'prev'; F.esc = 'sim'; desenha(); }
  };
  sec.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b && AC[b.dataset.pg]) AC[b.dataset.pg](b.dataset.v, b); });
  fil.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'pg-mes') { if (/^\d{4}-\d{2}$/.test(t.value) && t.value !== F.mes) { F.mes = t.value; F.dia = ''; F.de = ''; carrega(false); } return; }
    if ((t.id === 'pg-de' || t.id === 'pg-dia') && t.value && !diasDe(F.mes).includes(t.value)) return;
    const m = { 'pg-atalho': 'de', 'pg-sit': 'sit', 'pg-de': 'de', 'pg-dia': 'dia', 'pg-vis': 'vis', 'pg-esc': 'esc', 'pg-med': 'med', 'pg-pmin': 'pmin', 'pg-pmax': 'pmax', 'pg-busca': 'busca' }[t.id];
    if (t.id === 'pg-atalho' && t.value === '-') return;
    if (m) { F[m] = m === 'busca' ? t.value.trim() : String(t.value).replace(',', '.'); desenha(); return; }
    if (t.dataset.k) { const l = lst(t.dataset.k).filter(x => x !== t.value); if (t.checked) l.push(t.value); F[t.dataset.k] = l.join('|'); desenha(); }
  });
  fil.addEventListener('limpar', () => { if (pronto) AC.limpa(); });

  /* ---------- envio das bases: cartões na tela Atualizar com o SIGA (só administrador) ---------- */
  const avisa = (k, t) => X.envio && X.envio.msg(envP, k, t);
  async function situaEnvio() {
    try {
      const [c, m, fe, cf, p] = await Promise.all([api('doc?c=prd_cad&id=atual'), api('doc?c=prd_metas&id=atual'), api('doc?c=prd_fer&id=atual'), api('doc?c=prd_cfg&id=atual'), api('doc?c=prd_goman&id=' + hoje().slice(0, 7))]);
      const arqs = p.existe ? Object.values(p.dados.f || {}) : [];
      X.envio.st(envP, 'dia', arqs.length ? pl(arqs.length, 'planilha', 'planilhas') + ' de ' + mesTxt(hoje().slice(0, 7)) + ' · último envio ' + horaDe(arqs.map(a => a.em).sort().pop()) : 'Nenhuma planilha do mês enviada');
      X.envio.st(envP, 'cad', c.existe ? 'Enviada em ' + horaDe(c.dados.em) + ' · ' + pl(Object.keys(c.dados.eq || {}).length, 'equipe', 'equipes') : 'Ainda não enviada');
      X.envio.st(envP, 'met', m.existe ? 'Enviada em ' + horaDe(m.dados.em) + ' · ' + pl(Object.keys(m.dados.m || {}).length, 'subtipo', 'subtipos') : 'Ainda não enviada');
      X.envio.st(envP, 'fer', fe.existe ? 'Enviada em ' + horaDe(fe.dados.em) + ' · ' + pl(Object.keys(fe.dados.nac || {}).length, 'feriado', 'feriados') + ' e ' + pl(Object.keys(fe.dados.mun || {}).length, 'feriado municipal', 'feriados municipais') : 'Ainda não enviada (usa os feriados da Central)');
      pintaReaj(cf.existe ? cf.dados : null);
      cadEq = (c.existe && c.dados.eq) || {}; opcoesMeta(); const md = await api('doc?c=prd_meta_dia&id=atual'); pintaMeta((md.existe && md.dados.l) || []);
    } catch (e) { /* sem a situação, o envio continua funcionando */ }
  }
  function pintaReaj(cfg) {
    const box = envP && envP.querySelector('.pg-rj:not(.pg-md)'); if (!box) return; const l = (cfg && cfg.reaj) || [];
    box.querySelector('.pg-rjl').innerHTML = l.length ? l.map((r, i) => '<li><span>' + num(r.p) + '% · de ' + dataBR(r.de) + (r.ate ? ' a ' + dataBR(r.ate) : ' em diante') + (r.spot ? ' · inclui Spot' : ' · fora as Spot') + (r.areas ? ' · só ' + esc(r.areas.join(', ')) : '') + '</span><button type="button" class="btn sm" data-rj="tira" data-i="' + i + '">Tirar</button></li>').join('') : '<li>Nenhum reajuste cadastrado: o realizado entra sem reajuste.</li>';
    box.dataset.l = JSON.stringify(l);
  }
  async function gravaReaj(l) { await api('doc?c=prd_cfg', { body: { id: 'atual', dados: { em: new Date().toISOString(), reaj: l } } }); pintaReaj({ reaj: l }); pronto = false; }
  const NIVEL_NM = { tipo: 'Tipo de equipe', sub: 'Subtipo', pref: 'Equipe (prefixo)' };
  let cadEq = {};
  function pintaMeta(l) {
    const box = envP && envP.querySelector('.pg-md'); if (!box) return; box.dataset.l = JSON.stringify(l);
    box.querySelector('.pg-mdt').innerHTML = l.length ? '<div class="tw"><table><thead><tr><th>Vale para</th><th>Tipo ou prefixo</th><th class="n">Meta por dia</th><th>De</th><th>Até</th><th>Cadastrada em</th><th></th></tr></thead><tbody>' +
      l.map((r, i) => '<tr><td>' + NIVEL_NM[r.nivel] + '</td><td>' + esc(r.chave) + '</td><td class="n">' + brl(r.v) + '</td><td>' + dataBR(r.de) + '</td><td>' + (r.ate ? dataBR(r.ate) : 'em aberto') + '</td><td>' + horaDe(r.em) + '</td><td><button type="button" class="btn sm" data-md="tira" data-i="' + i + '">Tirar</button></td></tr>').join('') + '</tbody></table></div>'
      : '<small>Nenhuma meta por dia cadastrada: vale a planilha METAS.</small>';
  }
  function opcoesMeta() {
    const box = envP && envP.querySelector('.pg-md'); if (!box) return; const n = box.querySelector('.pg-mdn').value, i = { tipo: 2, sub: 3 }[n];
    const l = n === 'pref' ? Object.keys(cadEq) : [...new Set(Object.values(cadEq).map(e => String(e[i] || '').trim()).filter(Boolean))];
    box.querySelector('datalist').innerHTML = l.sort().map(v => '<option value="' + esc(v) + '">').join('');
  }
  const existeChave = (n, k) => n === 'pref' ? Object.keys(cadEq).some(r => limpo(r) === limpo(k)) : Object.values(cadEq).some(e => limpo(e[{ tipo: 2, sub: 3 }[n]]) === limpo(k));
  async function gravaMeta(muda) {
    const j = await api('doc?c=prd_meta_dia&id=atual'), l = muda((j.existe && j.dados.l) || []);
    l.sort((a, b) => a.nivel.localeCompare(b.nivel) || String(a.chave).localeCompare(String(b.chave)) || a.de.localeCompare(b.de));
    await api('doc?c=prd_meta_dia', { body: { id: 'atual', dados: { em: new Date().toISOString(), l } } }); pintaMeta(l); pronto = false;
  }
  /* planilha com as colunas: Vale para · Tipo ou prefixo · Meta por dia · De · Até */
  async function importaMeta(f) {
    const wb = await livro(f), L = aoa(wb.Sheets[wb.SheetNames[0]]), h = L.findIndex(r => r && limpo(r[0]) === 'VALE PARA');
    if (h < 0) throw new Error('Não achei o cabeçalho "Vale para" na primeira coluna.');
    const novas = [], ruins = [];
    L.slice(h + 1).forEach((r, i) => {
      if (!r || !r.some(v => v != null && v !== '')) return;
      const t = limpo(r[0]), n = /PREFIXO|EQUIPE \(/.test(t) || t === 'EQUIPE' ? 'pref' : t === 'SUBTIPO' ? 'sub' : /^TIPO/.test(t) ? 'tipo' : '', k = String(r[1] || '').trim(), v = typeof r[2] === 'number' ? r[2] : Number(String(r[2] || '').replace(/[^\d,]/g, '').replace(',', '.')), de = isoDe(r[3]), ate = r[4] ? isoDe(r[4]) : '';
      if (!n || !existeChave(n, k) || !(v > 0) || !de || (r[4] && !ate) || (ate && ate < de)) ruins.push(h + i + 2);
      else novas.push({ nivel: n, chave: k, v: Math.round(v * 100) / 100, de, ate, em: new Date().toISOString() });
    });
    if (ruins.length) throw new Error('Nada foi gravado. Confira as linhas ' + ruins.join(', ') + ' da planilha.');
    if (!novas.length) throw new Error('A planilha veio sem linhas.');
    await gravaMeta(l => l.filter(a => !novas.some(b => a.nivel === b.nivel && limpo(a.chave) === limpo(b.chave) && a.de === b.de)).concat(novas));
    return novas.length;
  }
  function pintaEnvio() {
    if (!envP || !X.envio) return; const q = X.ehAdm() ? 'a' : ''; envP.hidden = !q; if (!q) { envP.dataset.q = ''; envP.innerHTML = ''; return; }
    if (envP.dataset.q !== q) {
      envP.dataset.q = q; const c = X.envio.card;
      envP.innerHTML = '<div class="phd"><h3>Produção CGB</h3><small>as mesmas planilhas que o Power BI lê · cada cartão salva na hora, para todos</small></div><div class="ba-g">' +
        c({ k: 'dia', t: 'Planilhas de produção', a: 'As planilhas "12. PRODUÇÃO …" da pasta do mês (pode mandar várias de uma vez). Ou a planilha "Produção Todos os contratos" (abas Obras, Custeio, EME e Poda). Cada arquivo substitui o envio anterior do mesmo arquivo', x: '.xlsm,.xlsx,.xls', m: 1, p: 1 }) +
        c({ k: 'cad', t: 'EQUIPES E FREQUÊNCIA', a: 'A planilha do Power BI (Bancos de Dados): cadastro das equipes, frequência e faltas das equipes de disponibilidade', x: '.xlsx,.xlsm' }) +
        c({ k: 'met', t: 'METAS', a: 'A planilha METAS do Power BI (Bancos de Dados): meta do mês por subtipo de equipe', x: '.xlsx,.xlsm' }) +
        c({ k: 'fer', t: 'FERIADOS', a: 'A planilha FERIADOS do Power BI (Bancos de Dados): feriados e feriados municipais por base, usados nos dias úteis', x: '.xlsx,.xlsm' }) + '</div>' +
        '<div class="pg-rj pg-md"><b>Meta por dia</b><small>A meta do mês é a soma da meta de cada dia em que a equipe devia trabalhar. A do prefixo vale antes da do subtipo, e esta antes da do tipo de equipe. Onde não houver cadastro, vale a planilha METAS.</small><div class="pg-mdt"></div>' +
        '<div class="pg-rjf"><label>Vale para <select class="pg-mdn"><option value="tipo">Tipo de equipe</option><option value="sub">Subtipo</option><option value="pref">Equipe (prefixo)</option></select></label><label>Qual <input class="pg-mdk" list="pgMdL" autocomplete="off"><datalist id="pgMdL"></datalist></label><label>Meta por dia (R$) <input type="number" step="0.01" min="0" inputmode="decimal" class="pg-mdv"></label><label>De <input type="date" class="pg-mdde"></label><label>Até (vazio = em aberto) <input type="date" class="pg-mdate"></label><button type="button" class="btn sm primary" data-md="poe">Cadastrar</button></div>' +
        '<div class="pg-rjf"><label>Ou envie uma planilha (Vale para, Tipo ou prefixo, Meta por dia, De, Até) <input type="file" class="pg-mdf" accept=".xlsx,.xlsm,.xls"></label></div><small class="pg-mdm" role="status"></small></div>' +
        '<div class="pg-rj"><b>Reajuste sobre o realizado</b><small>O Power BI aumenta o realizado por um percentual em alguns períodos (coluna REALIZADO AJUSTADO). Nunca vale para equipes de disponibilidade.</small><ul class="pg-rjl"></ul>' +
        '<div class="pg-rjf"><label>De <input type="date" class="pg-rjde"></label><label>Até (vazio = em diante) <input type="date" class="pg-rjate"></label><label>Percentual <input type="number" step="0.001" inputmode="decimal" class="pg-rjp" placeholder="ex.: 2,5"></label><label class="pg-rjc"><input type="checkbox" class="pg-rjs"> vale também para as equipes Spot</label><button type="button" class="btn sm primary" data-rj="poe">Cadastrar</button></div><small class="pg-rjm" role="status"></small></div>';
    }
    situaEnvio();
  }
  async function enviaDiario(fs) {
    const por = {}, sem = []; let n = 0;
    for (const f of fs) {
      avisa('dia', 'Lendo ' + f.name + '…');
      const wb = await livro(f), nome = f.name.replace(/\.(xlsm|xlsx|xls)$/i, ''); n++;
      const c = !wb.Sheets['DIÁRIO'] && lerConsolidado(wb);
      if (c) { for (const ym in c) { for (const e in c[ym]) if (!PREFIXO.test(e)) sem.push(e); (por[ym] = por[ym] || {})[nome] = { em: new Date().toISOString(), consol: true, eq: c[ym] }; } continue; }
      const r = lerDiario(wb, f.name);
      for (const e in r.eq) if (!PREFIXO.test(e)) sem.push(e);
      (por[r.ym] = por[r.ym] || {})[nome] = { em: new Date().toISOString(), eq: r.eq };
    }
    for (const ym in por) { avisa('dia', 'Gravando ' + mesTxt(ym) + '…'); const j = await api('doc?c=prd_goman&id=' + ym), d = j.existe ? j.dados : { f: {} }; d.f = d.f || {}; if (Object.values(por[ym]).some(a => a.consol)) for (const k in d.f) if (d.f[k].consol) delete d.f[k]; Object.assign(d.f, por[ym]); await api('doc?c=prd_goman', { body: { id: ym, dados: d } }); }
    avisa('dia', pl(n, 'planilha gravada', 'planilhas gravadas') + ' (' + Object.keys(por).map(mesTxt).join(', ') + ').' + (sem.length ? ' Linhas sem prefixo de equipe: ' + [...new Set(sem)].join(', ') + '.' : ''));
  }
  async function enviaCad(f) { avisa('cad', 'Lendo ' + f.name + '…'); const r = lerEquipes(await livro(f)); avisa('cad', 'Gravando…'); await api('doc?c=prd_cad', { body: { id: 'atual', dados: Object.assign({ em: new Date().toISOString(), arq: f.name }, r) } }); avisa('cad', pl(Object.keys(r.eq).length, 'equipe gravada', 'equipes gravadas') + ', com a frequência de ' + Object.keys(r.fq).sort().map(mesTxt).join(', ') + '.'); }
  async function enviaMet(f) { avisa('met', 'Lendo ' + f.name + '…'); const m = lerMetas(await livro(f)); avisa('met', 'Gravando…'); await api('doc?c=prd_metas', { body: { id: 'atual', dados: { em: new Date().toISOString(), arq: f.name, m } } }); avisa('met', pl(Object.keys(m).length, 'subtipo gravado', 'subtipos gravados') + '.'); }
  async function enviaFer(f) { avisa('fer', 'Lendo ' + f.name + '…'); const r = lerFeriados(await livro(f)); avisa('fer', 'Gravando…'); await api('doc?c=prd_fer', { body: { id: 'atual', dados: Object.assign({ em: new Date().toISOString(), arq: f.name }, r) } }); avisa('fer', pl(Object.keys(r.nac).length, 'feriado', 'feriados') + ' e ' + pl(Object.keys(r.mun).length, 'feriado municipal', 'feriados municipais') + ' gravados.'); }
  if (envP && X.envio) {
    /* um envio de cada vez: dois envios juntos leriam o mesmo mês e um apagaria o outro */
    let fila = Promise.resolve();
    X.envio.liga(envP, (k, fs) => { fila = fila.then(() => envia(k, fs)); });
    const envia = async (k, fs) => { try { await ({ dia: () => enviaDiario(fs), cad: () => enviaCad(fs[0]), met: () => enviaMet(fs[0]), fer: () => enviaFer(fs[0]) })[k](); pronto = false; situaEnvio(); } catch (e) { avisa(k, e.message); } };
    envP.addEventListener('change', async e => {
      if (e.target.matches('.pg-mdn')) { envP.querySelector('.pg-mdk').value = ''; opcoesMeta(); return; }
      if (!e.target.matches('.pg-mdf') || !e.target.files[0]) return; const msg = envP.querySelector('.pg-mdm'), f = e.target.files[0]; e.target.value = '';
      try { msg.textContent = 'Lendo ' + f.name + '…'; msg.textContent = pl(await importaMeta(f), 'meta gravada', 'metas gravadas') + '.'; } catch (x) { msg.textContent = x.message; }
    });
    envP.addEventListener('click', async e => {
      const t = e.target.closest('[data-md]'); if (!t) return; const box = envP.querySelector('.pg-md'), msg = box.querySelector('.pg-mdm');
      try {
        if (t.dataset.md === 'tira') { const r = JSON.parse(box.dataset.l || '[]')[+t.dataset.i]; await gravaMeta(l => l.filter(a => !(a.nivel === r.nivel && a.chave === r.chave && a.de === r.de && a.em === r.em))); msg.textContent = 'Meta tirada.'; return; }
        const nivel = box.querySelector('.pg-mdn').value, chave = box.querySelector('.pg-mdk').value.trim(), v = Number(String(box.querySelector('.pg-mdv').value).replace(',', '.')), de = box.querySelector('.pg-mdde').value, ate = box.querySelector('.pg-mdate').value;
        if (!existeChave(nivel, chave)) { msg.textContent = 'Escolha um nome da lista.'; return; }
        if (!(v > 0) || !de || (ate && ate < de)) { msg.textContent = 'Preencha a meta por dia e a data de início (a data final, se houver, depois do início).'; return; }
        await gravaMeta(l => l.filter(a => !(a.nivel === nivel && limpo(a.chave) === limpo(chave) && a.de === de)).concat({ nivel, chave, v: Math.round(v * 100) / 100, de, ate, em: new Date().toISOString() })); msg.textContent = 'Meta cadastrada.';
      } catch (x) { msg.textContent = x.message; }
    });
    envP.addEventListener('click', async e => {
      const b = e.target.closest('[data-rj]'); if (!b) return; const box = envP.querySelector('.pg-rj:not(.pg-md)'), msg = box.querySelector('.pg-rjm'), l = JSON.parse(box.dataset.l || '[]');
      try {
        if (b.dataset.rj === 'tira') { l.splice(+b.dataset.i, 1); await gravaReaj(l); msg.textContent = 'Reajuste tirado.'; return; }
        const de = box.querySelector('.pg-rjde').value, ate = box.querySelector('.pg-rjate').value, p = Number(String(box.querySelector('.pg-rjp').value).replace(',', '.'));
        if (!de || !(p > 0 && p < 100) || (ate && ate < de)) { msg.textContent = 'Preencha a data de início e um percentual entre 0 e 100 (a data final, se houver, depois do início).'; return; }
        l.push({ de, ate, p, spot: box.querySelector('.pg-rjs').checked }); l.sort((a, c) => a.de.localeCompare(c.de)); await gravaReaj(l); msg.textContent = 'Reajuste cadastrado.';
      } catch (x) { msg.textContent = x.message; }
    });
    document.addEventListener('farol:envios', pintaEnvio);
  }

  window.CGB = { F, esc, dSem, dataBR, brl, brl0, mil, pct1, AREAS, AREA_NM, duCal, porEquipe, linhasDo, mesTxt, desenha: () => desenha(), viu: (r, dd) => !!(PRES[r] && PRES[r][dd]),
    mesAnterior: ym => { const a = mais(ym + '-01', -1).slice(0, 7); return a.slice(0, 4) === ym.slice(0, 4) ? a : ''; }, temMes: ym => !!PRDS[ym] };
  /* o robô CGB usa as mesmas contas: a tela passa para o mês perguntado e os filtros dela voltam como estavam */
  window.CGB_DADOS = async (mes, ar) => {
    for (let i = 0; i < 100 && ocup; i++) await new Promise(r => setTimeout(r, 200));
    const ant = F.mes; if (mes) F.mes = mes; if (!pronto || carregadoMes !== F.mes) await carrega(false);
    if (erro) { const e = erro; F.mes = ant; throw new Error(e); }
    const g = Object.assign({}, F); FILT.forEach(([k]) => { F[k] = ''; }); F.pmin = F.pmax = F.de = F.dia = F.busca = F.sit = ''; F.vis = 'prev'; F.esc = 'sim'; F.ar = ar || '';
    try { const R = calcula(); return { mes: F.mes, D0: R.D0, D: R.D, L: R.L, corte: R.corte, medidas, porEquipe, AREA_NM }; } finally { Object.assign(F, g); }
  };
  const css = document.createElement('style'); css.textContent = `
.pg-fb{display:flex;flex-wrap:wrap;align-items:center;gap:12px}.pg-fbt{display:inline-flex;align-items:center;gap:9px;min-height:46px;padding:0 24px;border:0;border-radius:99px;font:800 15px/1 inherit;color:#fff;cursor:pointer;background:linear-gradient(120deg,#8c0f2e,#f0133c 70%,#ff6a00);box-shadow:0 6px 18px rgba(240,19,60,.35)}.pg-fbt:hover{filter:brightness(1.08);transform:translateY(-1px)}.pg-fbt svg{width:19px;height:19px;fill:currentColor}.pg-fbt b{min-width:22px;height:22px;border-radius:99px;background:#fff;color:#8c0f2e;display:grid;place-items:center;font-size:12px}.pg-fb span{font-size:13px;color:var(--muted);font-weight:600}
.pg-fc{display:grid;gap:10px;padding:14px;margin-bottom:10px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}.pg-fc h4,.pg-fc>summary{margin:0;font-size:13px;font-weight:900;color:var(--fg);border-left:4px solid #f0133c;padding-left:8px}.pg-fc>summary{cursor:pointer}.pg-fc .fld{margin:0}.pg-fr{font-size:12px;font-weight:700;color:var(--muted)}
.pg-ch{display:flex;flex-wrap:wrap;gap:7px}.pg-ch button,.pg-ch label span{display:inline-flex;align-items:center;min-height:38px;padding:0 14px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--fg);font:700 13px/1 inherit;cursor:pointer}.pg-ch label{position:relative}.pg-ch input{position:absolute;opacity:0;width:1px;height:1px}.pg-ch button[aria-pressed=true],.pg-ch input:checked+span{background:#c8102e;border-color:#c8102e;color:#fff}.pg-ch input:focus-visible+span{outline:2px solid #0a7cff;outline-offset:2px}
.pg-mt{margin:0;padding:10px 14px;border:1px solid #d99100;border-left:6px solid #d99100;border-radius:10px;background:color-mix(in srgb,#d99100 12%,var(--surface));font-size:13px;line-height:1.45}.pg-mt b{display:inline-block;margin-right:8px;padding:1px 8px;border-radius:99px;background:#d99100;color:#1d1416;font-size:12px;letter-spacing:.04em;text-transform:uppercase}
#prdGPag{--pg-ink:#1d1416;--pg-navy:#09124F}html[data-tema="escuro"] #prdGPag{--pg-ink:#f1e9eb;--pg-navy:#6b7bdc}
#prdGPag .ubar{background:radial-gradient(60% 200% at 60% 120%,rgba(90,170,255,.30),transparent 62%),linear-gradient(135deg,#6a1224,#2c0710)}#prdGPag .uprint{min-height:40px}#prdGPag .es-mb{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35)}#prdGPag .es-mb:hover{background:rgba(255,255,255,.24)}
#prdGPag .pg-ef{margin:0;padding:10px 14px;border-left:5px solid #2a78d6;border-radius:10px;background:color-mix(in srgb,#2a78d6 9%,var(--surface));font-size:13px;line-height:1.45}
#prdGPag .pg-abas{display:flex;width:100%;overflow-x:auto;flex-wrap:nowrap}#prdGPag .pg-abas button{white-space:nowrap;min-height:40px}#prdGPag .pg-ctx{margin:0;font-size:12.5px;color:var(--muted)}
#prdGPag .pc{display:grid;gap:10px;min-width:0}#prdGPag .pch h4{margin:0;font-size:15px}#prdGPag .pch small{font-size:12px;color:var(--muted)}
.pg-info{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pg-info span{display:grid;gap:2px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,#6a1224,#3d0a15);color:#fff}.pg-info small{font-size:10.5px;font-weight:800;letter-spacing:.05em;opacity:.8}.pg-info b{font-size:19px;font-variant-numeric:tabular-nums}
.pg-mon{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px}.pg-kv{display:grid;gap:8px}.pg-kv div{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:10px 14px;border:1px solid var(--line);border-left:6px solid #6a1224;border-radius:12px;background:var(--surface)}.pg-kv small{font-size:12.5px;font-weight:700;color:var(--muted)}.pg-kv b{font-size:19px;font-variant-numeric:tabular-nums}
.pg-gs3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pg-gs2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pg-ga{margin:0;padding:8px 6px 10px;border:1px solid var(--line);border-radius:14px;background:var(--surface);text-align:center}.pg-ga svg{width:100%;max-width:240px;height:auto;display:block;margin:auto}.pg-ga figcaption{font-size:12.5px;font-weight:800;letter-spacing:.06em;color:var(--muted)}
.pg-gt{fill:none;stroke:var(--sunken,#e9e2e3);stroke-width:22}.pg-gv{fill:none;stroke-width:22}.pg-gm{stroke:var(--pg-ink);stroke-width:3}.pg-gn{font-size:22px;font-weight:800;text-anchor:middle;fill:var(--fg)}.pg-gs{font-size:10.5px;text-anchor:middle;fill:var(--muted)}
.pg-qn{display:flex;flex-wrap:wrap;gap:6px}.pg-qn span{padding:5px 10px;border-radius:99px;border:1px solid var(--line);background:var(--surface);font-size:12px;font-weight:600}.pg-qn b{margin-left:4px;color:#6a1224}html[data-tema="escuro"] .pg-qn b{color:#ff9fb0}
#prdGPag .tw{overflow:auto;border:1px solid var(--line);border-radius:12px}
.pg-t1{width:100%;border-collapse:collapse;font-size:12.5px}.pg-t1 th,.pg-t1 td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}.pg-t1 thead th{position:sticky;top:0;background:#6a1224;color:#fff;font-size:11.5px;letter-spacing:.03em;z-index:1}.pg-t1 .n{text-align:right;font-variant-numeric:tabular-nums}.pg-t1 tbody th{font-weight:700}
.pg-t1 .pg-ar th,.pg-t1 .pg-ar td{font-weight:800;border-top:2px solid #6a1224;background:var(--sunken)}
.pg-t1 .pg-tt th,.pg-t1 .pg-tt td,.pg-pv .pg-tt th,.pg-pv .pg-tt td{font-weight:800;background:color-mix(in srgb,#6a1224 12%,var(--surface))}
.pg-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;font-weight:600;color:var(--muted)}.pg-lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}.pg-lg i.ln{height:3px;width:16px;vertical-align:3px}
.pg-cv{overflow-x:auto}.pg-cv svg{width:100%;height:auto;display:block}.pg-gl{stroke:var(--line)}.pg-ya{font-size:10.5px;text-anchor:end;fill:var(--muted)}.pg-xa{font-size:10.5px;text-anchor:middle;fill:var(--fg);font-weight:600}.pg-xs{fill:var(--muted);font-weight:500}.pg-xr{text-anchor:end}.pg-bl{font-size:10.5px;text-anchor:middle;fill:var(--fg);font-weight:700}
.pg-ac{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pg-ac div{display:grid;gap:2px;padding:12px 14px;border:1px solid var(--line);border-left:6px solid var(--pg-navy);border-radius:12px;background:var(--surface)}.pg-ac small{font-size:12px;font-weight:700;color:var(--muted)}.pg-ac b{font-size:22px;font-variant-numeric:tabular-nums}
.pg-tot{margin:0;padding:10px 14px;border-radius:10px;background:linear-gradient(135deg,#6a1224,#3d0a15);color:#fff;font-weight:800;font-size:14px}
.pg-pw{max-height:74vh}.pg-pv{border-collapse:separate;border-spacing:0;font-size:12px;width:max-content;min-width:100%}.pg-pv th,.pg-pv td{padding:5px 8px;border-bottom:1px solid var(--line);border-right:1px solid var(--line);text-align:center;white-space:nowrap;background:var(--surface);color:var(--fg);font-variant-numeric:tabular-nums}
.pg-pv thead th{position:sticky;top:0;z-index:2;background:#6a1224;color:#fff;font-size:11px}.pg-pv thead th span{display:block;font-weight:800}.pg-pv thead th small{display:block;font-size:10.5px;opacity:.85}
.pg-pv .pg-eq{position:sticky;left:0;z-index:1;text-align:left;font-weight:700;box-shadow:1px 0 var(--line)}.pg-pv thead .pg-eq{z-index:3}.pg-pv .pg-tt th{position:sticky;left:0}
.pg-pv td.pg-cc{background:var(--c);color:#111;font-weight:700}.pg-pv td.pg-cr{color:#fff}.pg-pv .pg-tc{font-weight:800;background:color-mix(in srgb,#6a1224 8%,var(--surface))}.pg-pv.pg-mr td{font-size:11px;line-height:1.3;text-align:left}.pg-pv td.pg-vz0{background:var(--surface)}
.pg-es{display:inline-block;padding:0 5px;border-radius:5px;background:color-mix(in srgb,#2a78d6 22%,var(--surface));color:#174f9c;font-size:10.5px;font-weight:800}html[data-tema="escuro"] .pg-es{color:#9cc6ff}.pg-cc .pg-es{background:rgba(255,255,255,.7)}
.pg-rs{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;align-items:start}.pg-rsd{display:grid;gap:8px}.pg-wk{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:10px 12px;border:1px solid var(--line);border-left:6px solid #6a1224;border-radius:12px;background:var(--surface);font-size:12.5px}.pg-wk>b{font-size:13px}.pg-wk>small{color:var(--muted);text-align:right}.pg-wk span{grid-column:1/-1;display:flex;justify-content:space-between}
.pg-ve{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.4fr);gap:12px}.pg-vg .pg-ga{border:0}.pg-vgn{margin:0;text-align:center;font-size:12.5px;color:var(--muted);font-weight:600}
.pg-pa{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);gap:12px}.pg-tw2{max-height:60vh}.pg-t2 .pg-jt{white-space:normal;min-width:160px;max-width:320px}
#prdGPag .cg-rt span small{display:block;font-weight:500;font-size:11px;color:var(--muted)}#prdGPag .cg-minis figcaption small{margin-left:8px;font-weight:600;font-size:11px;color:var(--muted)}#prdGPag .cg-bs [data-fil]{cursor:pointer}
#prdGPag .pg-cmd{display:grid;justify-items:center;gap:6px;padding:18px 16px;border-radius:22px;background:linear-gradient(150deg,#8a1630,#3d0a15);color:#fff;text-align:center;box-shadow:0 14px 30px -18px rgba(106,18,36,.8)}
#prdGPag .pg-cmd p{margin:0;font-size:13px}#prdGPag .pg-cmd small{font-size:12px;font-weight:700;opacity:.85}#prdGPag .pg-cmd-v{display:grid;grid-template-columns:1fr 1fr;width:100%;max-width:640px;padding:10px 0 4px;border-top:1px solid rgba(255,255,255,.28)}#prdGPag .pg-cmd-v div{display:grid;gap:2px}#prdGPag .pg-cmd-v div+div{border-left:1px solid rgba(255,255,255,.28)}#prdGPag .pg-cmd-v b{font-size:clamp(18px,3vw,28px);font-variant-numeric:tabular-nums}
#prdGPag .pg-cmd strong{font-size:clamp(44px,8vw,68px);line-height:1;font-variant-numeric:tabular-nums}#prdGPag .pg-cmd-s{padding:4px 14px;border-radius:99px;font-size:12.5px;font-weight:800;text-transform:uppercase}#prdGPag .pg-cmd-s.ok{background:#0f7a3d}#prdGPag .pg-cmd-s.ab{background:#e0143c}
#prdGPag .pg-cmd-b{display:block;width:100%;max-width:640px;height:12px;margin-top:6px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}#prdGPag .pg-cmd-b em{display:block;height:100%;border-radius:99px;background:#3ddc62}
#prdGPag .pg-md{display:grid;align-content:start;border:1px solid var(--line);border-radius:18px;background:var(--surface);padding-bottom:10px;min-width:0}#prdGPag .pg-md .pg-ga{border:0;background:none}#prdGPag .pg-md p{margin:0;text-align:center;font-size:12.5px;color:var(--muted)}#prdGPag .pg-md p b{display:inline-block;color:var(--fg)}
#prdGPag .pg-t1 tr[hidden]{display:none!important}#prdGPag .pg-mais{display:inline-flex;align-items:center;gap:8px;min-height:32px;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}#prdGPag .pg-mais i{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:7px;background:#6a1224;color:#fff;font-style:normal;font-weight:800;font-size:15px;line-height:1}#prdGPag .pg-mais small{font-weight:600;font-size:11px;color:var(--muted)}
#prdGPag .pg-t1 tr.pg-eqr>*{background:color-mix(in srgb,#2a78d6 7%,var(--surface));font-weight:500}#prdGPag .pg-t1 tr.pg-eqr th{padding-left:36px}#prdGPag .pg-eqb{padding:0;border:0;background:none;color:inherit;font:700 12px/1.6 inherit;text-decoration:underline;cursor:pointer}
#prdGPag table.cardz td{white-space:nowrap}#prdGPag .tw:has(.pg-t1){border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 10px 28px -20px rgba(106,18,36,.6)}
#prdGPag .pg-t1 thead th{position:static;border:0}#prdGPag .pg-t1 .pg-gr th{text-align:center;font-size:13px;letter-spacing:.08em;text-transform:uppercase;background:#6a1224}#prdGPag .pg-t1 .pg-gr th:first-child{text-align:left}#prdGPag .pg-t1 .pg-gr th:nth-child(3){background:#8a1630}#prdGPag .pg-t1 .pg-sb th{text-align:right;background:#4d0d1a;font-weight:600;opacity:1}
#prdGPag .pg-t1 td,#prdGPag .pg-t1 tbody th{padding:10px;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}#prdGPag .pg-t1 .pg-g1{border-left:2px solid var(--line)}#prdGPag .pg-t1 tbody tr:hover>*{background:color-mix(in srgb,#c8102e 7%,var(--surface))}
#prdGPag .pg-et{display:inline-block;min-width:74px;padding:4px 9px;border-radius:99px;color:#fff;text-align:center;font-size:12px}#prdGPag .pg-et.ok{background:#0f7a3d}#prdGPag .pg-et.at{background:#8a5200}#prdGPag .pg-et.ab{background:#c0102f}
#prdGPag .pg-cmd,#prdGPag .pg-md{position:relative;overflow:hidden;border-radius:8px 38px 10px 38px}#prdGPag .pg-cmd{padding-bottom:22px}#prdGPag .pg-md{border-radius:6px 30px 8px 30px;padding-bottom:16px}
#prdGPag .pg-cmd::after,#prdGPag .pg-md::after{content:"";position:absolute;left:0;right:0;bottom:0;height:6px;background:var(--c,#3ddc7a)}#prdGPag .pg-md{--c:#10a44c}#prdGPag .pg-md.ab{--c:#e0143c}#prdGPag .pg-md.at{--c:#e8a000}#prdGPag .pg-cmd.ab{--c:#ff5c7a}
/* fundo 1: luz suave nos cantos, sem a rede, só nas telas da Produção */
html:not([data-tema="escuro"]) body:has(#prdGPag:not([hidden])){background:radial-gradient(55% 60% at 0 0,#f1cfd8,transparent 70%),radial-gradient(50% 60% at 100% 100%,#d5e3f7,transparent 70%),#f6f4f5 fixed!important}
html[data-tema="escuro"] body:has(#prdGPag:not([hidden])){background:radial-gradient(55% 60% at 0 0,#3d101c,transparent 70%),radial-gradient(50% 60% at 100% 100%,#10203c,transparent 70%),#141315 fixed!important}
body:has(#prdGPag:not([hidden]))::after,body:has(#prdGPag:not([hidden])) #fundoRede{display:none}
nav.pg-nav.pg-nav.pg-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;width:max-content!important;max-width:100%;margin-inline:auto;justify-self:center;align-self:center;overflow-x:auto;padding:5px;border:1px solid var(--line);border-radius:26px;background:var(--surface);box-shadow:0 8px 24px -14px rgba(106,18,36,.55)}
nav.pg-nav a{display:flex;align-items:center;justify-content:center;min-height:40px;padding:0 18px;border-radius:99px;white-space:nowrap;font-weight:800;font-size:13.5px;text-decoration:none;color:var(--muted);transition:background .2s,color .2s,box-shadow .2s}
nav.pg-nav a:hover{color:var(--fg);background:color-mix(in srgb,#c8102e 10%,transparent)}nav.pg-nav a:focus-visible{outline:2px solid #0a7cff;outline-offset:-2px}
nav.pg-nav a[aria-current]{background:linear-gradient(135deg,#c8102e,#6a1224);color:#fff;box-shadow:0 6px 14px -6px rgba(200,16,46,.7)}
@media(max-width:620px){nav.pg-nav.pg-nav.pg-nav{display:grid;grid-template-columns:1fr 1fr;width:100%!important;border-radius:18px}nav.pg-nav a{padding:0 8px;border-radius:13px;white-space:normal;text-align:center;line-height:1.2}}
.pg-ctr{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.pg-conf>summary{cursor:pointer;font-weight:800;min-height:40px}
.pg-cds{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.pg-cd{display:grid;gap:6px;align-content:start;padding:16px;border-radius:16px;background:linear-gradient(150deg,#6a1224,#24060d);color:#fff}.pg-cd>small{font-size:11.5px;font-weight:800;letter-spacing:.06em;opacity:.85;text-transform:uppercase}.pg-cd strong{font-size:30px;font-variant-numeric:tabular-nums}.pg-cd>span{font-size:13px}.pg-cd>span b{color:#fff!important}.pg-cd dl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 0}.pg-cd dt{font-size:11px;opacity:.75}.pg-cd dd{margin:0;font-weight:800;font-size:14.5px}
.pg-bar{position:relative;display:block;height:8px;min-width:90px;border-radius:99px;background:color-mix(in srgb,currentColor 18%,transparent)}.pg-bar i{display:block;height:100%;border-radius:99px}.pg-cd .pg-bar i{filter:brightness(1.6)}.pg-bar u{position:absolute;left:83.3%;top:-3px;bottom:-3px;width:2px;background:currentColor}
.pg-ac3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.pg-ac3 article{display:grid;gap:8px;align-content:start;padding:14px;border:1px solid var(--line);border-top:5px solid #c8102e;border-radius:14px;background:var(--surface)}.pg-ac3 h4{margin:0;font-size:15px}.pg-ac3 small{font-size:12px;color:var(--muted)}.pg-ac3 ol{margin:0;padding-left:20px;display:grid;gap:4px;font-size:12.5px}.pg-ac3 li span{display:block;color:var(--muted)}
.pg-bs td small{display:block;font-size:11px;color:var(--muted)}.pg-rk .pg-bar{margin-top:3px}html[data-tema="escuro"] #prdGPag .pg-t1 b[style]{filter:brightness(1.7)}
@media (max-width:1100px){.pg-ac3{grid-template-columns:minmax(0,1fr)}}
.pg-vz{margin:0;padding:14px;color:var(--muted)}
.pg-md{grid-template-columns:minmax(0,1fr)}.pg-md>*{min-width:0}.pg-mdt .tw{overflow-x:auto}.pg-md table{width:100%;font-size:12.5px}.pg-rjf select,.pg-rjf input:not([type=date]):not([type=number]):not([type=file]):not([type=checkbox]){font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:inherit}
.pg-rj{display:grid;gap:6px;margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}.pg-rj small{font-size:12px;color:var(--muted)}.pg-rjl{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:12.5px}.pg-rjl li{display:flex;justify-content:space-between;align-items:center;gap:8px}.pg-rjf{display:flex;flex-wrap:wrap;gap:8px;align-items:end;font-size:12px}.pg-rjf label{display:grid;gap:2px;font-weight:700}.pg-rjf input[type=date],.pg-rjf input[type=number]{font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:inherit}.pg-rjf .pg-rjc{display:flex;gap:6px;align-items:center}
#prdGPag .es-av{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:4px 18px;font-size:13px}#prdGPag .es-av summary{min-height:40px;display:flex;align-items:center;gap:8px;font-weight:800;cursor:pointer}#prdGPag .es-av summary b{min-width:22px;padding:1px 7px;border-radius:99px;background:#d99100;color:#fff;text-align:center}#prdGPag .es-av p{margin:0 0 8px;color:var(--muted)}#prdGPag .es-ls{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:12px}#prdGPag .es-ls span{padding:3px 8px;border-radius:7px;background:var(--sunken);font-size:12px;font-weight:700}
#prdGPag :is(button,summary):focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
@media (max-width:1100px){.pg-mon,.pg-rs,.pg-ve,.pg-pa{grid-template-columns:minmax(0,1fr)}.pg-info{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.pg-info{grid-template-columns:repeat(2,minmax(0,1fr))}.pg-gs3{gap:5px}.pg-gs3 .pg-ga{padding:6px 2px 8px}.pg-ac{grid-template-columns:minmax(0,1fr)}#prdGPag .es-bar .ubar-r{width:100%}#prdGPag .es-bar .uprint{flex:1;justify-content:center}.pg-kv b{font-size:15px}}`;
  document.head.appendChild(css);

  /* só começa depois do login, quando o cadastro do site já foi lido */
  let espera = 0; const vai = () => { clearTimeout(espera); if (!aqui()) return; if (!X.cadastro().cfgBase) { espera = setTimeout(vai, 400); return; } if ((!pronto || carregadoMes !== F.mes) && !ocup) carrega(false); else desenha(); };
  window.addEventListener('hashchange', vai); new MutationObserver(() => { if (!sec.hidden) vai(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  X.mostrar(); if (!sec.hidden) vai();
})();
