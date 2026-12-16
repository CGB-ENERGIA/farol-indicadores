/* =========================================================
   Central de Indicadores · GERE: Kaizen e Indisponibilidade (15/12/2026)
   Uma área só, com três botões. As visões usam os mesmos dados e os mesmos filtros:
   - equipes, horários e paradas: relatório FIS do SIGA já salvo no site (/api/gere);
   - base: cadastro de prefixos; supervisor e coordenador: Equipes ativas (Cadastros) ou, na falta, a base de equipes da Função Medição;
   - serviços manuais (formulário do Google, fora do SIGA): coleção gere_manual;
   - justificativas que não estão no SIGA: coleção gere_faltas (planilha FALTAS ou registro manual).
   ========================================================= */
(function () {
  'use strict';
  const sec = document.getElementById('gerePag'), fil = document.getElementById('fGere'), X = window.FAROL_EXT; if (!sec || !fil || !X) return;
  const { pag, esc, dataBR, toast } = X;
  /* equipes que não contam nos outros indicadores ("não CGB" em Cadastros), mas são da GERE: prefixo e a base cujo supervisor responde por ela */
  const DA_GERE = { 'MA-BCB-J101M': 'PRESIDENTE DUTRA' }, ehNaoCgb = r => !DA_GERE[r] && X.ehNaoCgb(r);
  let cad = {}, cfgBase = null, HIER = null; // cadastros do site, relidos a cada cálculo
  const META = 510;          // 08:30, meta do controle Kaizen (a mesma folga de 30 min do "Início das atividades")
  const JANELA = 15;         // equipe prevista: trabalhou nos últimos 15 dias
  const COR = { ok: '#2a8f30', atr: '#c8102e', nao: '#8a7f82', falta: '#c8102e', ind: '#eb6834', pla: '#2a78d6' };
  const el = id => document.getElementById(id);
  const hm = m => m == null ? '–' : String(Math.floor(Math.round(m) / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
  const num = v => Number(v || 0).toLocaleString('pt-BR');
  const perc = (a, b) => b ? (a / b * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '–';
  const pl = (n, s, p) => num(n) + ' ' + (n === 1 ? s : p);
  const limpo = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const titulo = s => String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Do|Da|De)\b/g, x => x.toLowerCase());
  const guarda = f => { const M = new Map(); return (a, b) => { const k = b === undefined ? a : a + '|' + b; let v = M.get(k); if (v === undefined) { v = f(a, b); M.set(k, v); } return v; }; }; // contas de data se repetem muito: cada uma é feita uma vez só
  const mais = guarda((d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); });
  const diaSem = guarda(d => new Date(d + 'T12:00:00Z').getUTCDay());
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const dSem = d => d ? dataBR(d) + '\u00a0' + SEM[diaSem(d)] : ''; // data sempre com o dia da semana
  const curto = r => r; // prefixo completo, igual ao cadastro
  const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
  const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const svg = p => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = { rel: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', pes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M17 9l5 5M22 9l-5 5"/>', band: '<path d="M5 21V4h13l-3 4 3 4H5"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', mapa: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', al: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', mais: '<path d="M12 5v14M5 12h14"/>', dow: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>' };

  /* ---------- classificação dos motivos ---------- */
  const GRUPOS = { FALTA: 'Falta', IND: 'Indisponibilidade', PLA: 'Projeto PLA / folga', PROD: 'Trabalhou' };
  const MOTIVOS = [['Falta de colaborador', 'FALTA'], ['Saúde', 'IND'], ['Motivo pessoal', 'IND'], ['Treinamento', 'IND'], ['Medida disciplinar', 'IND'], ['Exame (ASO)', 'IND'], ['Férias', 'IND'], ['Desligamento', 'IND'], ['Veículo', 'IND'], ['Sem serviço', 'IND'], ['Sem motivo informado', 'IND'], ['Outros motivos', 'IND'], ['Projeto PLA / folga', 'PLA']];
  const GR_DE = Object.fromEntries(MOTIVOS);
  function classifica(txt) {
    const t = limpo(txt), r = (m, g) => ({ m, g: g || GR_DE[m] });
    if (!t || t === '.') return r('Sem motivo informado');
    if (/SEM (REALIZAR )?SERVI|^0 SERVI/.test(t)) return r('Sem serviço');
    if (/\d+ (SERVI|COD)|EXECUTOU|ATENDEU|ATENDIMENTO DE NR|ATENDENDO NR/.test(t)) return r('Trabalhou (baixa produção)', 'PROD');
    if (/\bPLA\b|FOLGA|COMPENSA|BATEU A META|META BATIDA/.test(t)) return r('Projeto PLA / folga');
    if (/DISCIP|DISCPI|SUSPENS|DESCUMPR/.test(t)) return r('Medida disciplinar');
    if (/FERIAS/.test(t)) return r('Férias');
    if (/DESLIG|DEMIT|DEMISS/.test(t)) return r('Desligamento');
    if (/\bASO\b|EXAME/.test(t)) return r('Exame (ASO)');
    if (/LUTO|FALEC|PESSOA|PARTICULAR|FILH|ESPOSA|\bMAE\b|\bPAI\b/.test(t)) return r('Motivo pessoal');
    if (/SAUDE|DOENT|ATESTADO|HOSPITAL|LICENCA|MEDICO|MEDICA\b|CONSULTA|ACIDENT/.test(t)) return r('Saúde');
    if (/TRE?I?NAMENTO|TREIN|\bPGS\b|DIRECAO DEF|TRILHA|\bCIPA\b|ESCADA|SIGS|REUNIAO|PALESTRA|INTEGRACAO/.test(t)) return r('Treinamento');
    if (/MECANIC|VEICULO|CARRO|OFICINA|PNEU/.test(t)) return r('Veículo');
    if (/FALTA|NAO (SE )?APRESENT|SEM APRESENT|SEM COLABORADOR|AUSEN|NAO COMPARE/.test(t) && !/FALTA DE (MATERIAL|ENERGIA|VEIC|SERVI)/.test(t)) return r('Falta de colaborador');
    return r('Outros motivos');
  }

  /* ---------- estado ---------- */
  let V = 'kaizen', F = { de: '', ate: '', base: '', eq: '', sup: '', coo: '', dsem: '', mn: '', kf: '', ks: '', it: '', im: '', io: '', is: '', af: '', ad: '' }, DIA = '', DIAS = {}, LIDO = [], JUST = {}, MAN = {}, MANI = null, EQP = null, ULT = '', carregado = false, carregando = false, erro = '', busca = '', filtroG = '', filtroD = '', limite = 20, ordem = { k: 'r', d: 1 }, confAberto = false, R = null, VD = '', modoT = 'base', modoA = 'base', alvoL = 'r', perL = 'p', alvoR = 'eq', critR = 'p', todosR = false, alvoA = 'r', listaA = 'n', limA = 9, ordA = 'base', todosA = false, ccAberto = false, exp = '', foto = null; /* exp: quadro aberto em tela cheia; foto: parte do print em montagem */ const fechadas = new Set();
  try { V = ['indisp', 'aprov'].find(x => x === localStorage.getItem('gere.v')) || 'kaizen'; } catch (e) {}

  /* ---------- dados ---------- */
  async function api(u, o) {
    const r = await fetch('/api/' + u, Object.assign({ credentials: 'same-origin' }, o && o.body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}));
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não foi possível falar com o servidor.'); return j;
  }
  async function trazDias(de, ate, forca) {
    if (!forca && LIDO.some(x => x[0] <= de && x[1] >= ate)) return;
    const P = []; for (let a = de; a <= ate;) { let b = mais(a, 45); if (b > ate) b = ate; P.push([a, b]); a = mais(b, 1); }
    for (const r of await Promise.all(P.map(p => api('gere?de=' + p[0] + '&ate=' + p[1])))) { juntaManual(r.dias); Object.assign(DIAS, r.dias); }
    LIDO.push([de, ate]);
  }
  async function trazJust() { const j = await api('doc?c=gere_faltas'); JUST = {}; for (const d of j.docs || []) JUST[d.id] = d.dados; }
  async function abrir() {
    if (carregando) return;
    if (carregado) { desenha(); confere(); return; }
    carregando = true; erro = ''; desenha();
    try {
      const h = hoje(); VER = null; const ver = api('gere-versao?de=' + mais(h, -60)).catch(() => null); await trazManual();
      await Promise.all([trazDias(mais(h, -60), h), trazJust(), api('doc?c=fm_equipes&id=atual').then(j => { EQP = j.existe ? JSON.parse(j.dados.json || '[]') : []; }).catch(() => { EQP = []; })]);
      ULT = Object.keys(DIAS).sort().pop() || '';
      if (ULT && !F.de) { F.de = ULT.slice(0, 8) + '01'; F.ate = ULT; DIA = ULT; }
      VER = await ver; carregado = true;
    } catch (e) { erro = e.message; }
    carregando = false; desenha();
  }

  /* ---------- serviços manuais: feitos em campo, mas fora do SIGA (respostas do formulário do Google) ----------
     Guardados por mês em gere_manual: { 'PREFIXO|data': [[início, fim, código], ...] }, sem cliente nem instalação.
     Entram nos dias do SIGA assim que são lidos, então as três visões contam do mesmo jeito. e[10] guarda a lista e o que veio só do SIGA. */
  async function trazManual() { const j = await api('doc?c=gere_manual'); MAN = {}; MANI = null; for (const d of j.docs || []) { Object.assign(MAN, JSON.parse(d.dados.j || '{}')); if (!MANI || (d.dados.arqEm || '') > (MANI.em || '')) MANI = { em: d.dados.arqEm, ate: d.dados.ate }; } }
  function prefixosOk() { const c = X.cadastro(), P = Object.assign({}, c.cfgBase && c.cfgBase.prefixos, c.cad && c.cad.prefixos), s = new Set(Object.keys(P).filter(r => P[r])); for (const d in DIAS) for (const r in DIAS[d].eq) s.add(r); return s; }
  function juntaManual(dias) {
    const ok = prefixosOk(); for (const d in dias) for (const r in dias[d].eq) ok.add(r);
    for (const k in MAN) {
      const [r, d] = k.split('|'), D = dias[d]; if (!D || !ok.has(r)) continue;
      const e = (D.eq[r] || [null, 0, null, 0, null, 0, null, [], '', []]).slice(), L = MAN[k], h = L.map(x => x[0]).filter(x => x != null), m = h.length ? Math.min(...h) : null, menor = (a, b) => a == null ? b : b == null ? a : Math.min(a, b);
      const H = L.filter(x => x[0] != null && x[1] != null), Q = e[9] || [];
      /* mesmo serviço já concluído como fiscalização no SIGA (mais da metade do tempo coincide): não soma de novo */
      const ja = H.filter(x => Q.some(y => y[0] === 0 && y[4] && Math.min(y[2], x[1]) - Math.max(y[1], x[0]) > (x[1] - x[0]) / 2)).length, n = L.length - ja;
      e[10] = { l: L, fs: e[0], n: e[3], ja }; e[0] = menor(e[0], m); e[1] += n; e[2] = menor(e[2], m); e[3] += n;
      /* pré-inspeção ou outro lançamento aberto enquanto a equipe fazia o serviço manual: aquele trecho é do serviço. O que sobra de uma pré-inspeção longa continua "a conferir" (y[5]) */
      let S = Q; for (const x of H) S = S.flatMap(y => y[0] !== 1 && y[0] !== 2 || y[2] <= x[0] || y[1] >= x[1] ? [y] : [[y[0], y[1], x[0], y[3], y[4], y[5] || y[2] - y[1] > PI_MAX], [y[0], x[1], y[2], 0, y[4], y[5] || y[2] - y[1] > PI_MAX]].filter(z => z[2] > z[1]));
      e[9] = S.concat(H.map(x => [0, x[0], x[1], 0, 1])).sort((a, b) => a[1] - b[1]); D.eq[r] = e;
    }
  }
  /* o horário de início do dia veio do serviço manual */
  const fsMan = x => !!(x.e && x.e[10] && x.fs != null && x.e[10].fs !== x.fs), nMan = x => x.e && x.e[10] ? x.e[10].l.length : 0;
  function leManual(wb) {
    const ok = prefixosOk();
    for (const n of wb.SheetNames) {
      const A = XLSX.utils.sheet_to_json(wb.Sheets[n] || {}, { header: 1, raw: true, defval: null }), hi = A.slice(0, 10).findIndex(l => l.some(x => /PREFIXO/.test(limpo(x))) && l.some(x => limpo(x) === 'DATA') && l.some(x => /HORA.*INICI/.test(limpo(x)))); if (hi < 0) continue;
      const H = A[hi].map(limpo), c = f => H.findIndex(x => f.test(x)), cC = c(/CARIMBO/), cP = c(/PREFIXO/), cD = c(/^DATA$/), cS = c(/^COD/), cI = c(/INSTALACAO/), cN = c(/MEDIDOR INSTALADO/), cA = c(/HORA.*INICI/), cB = c(/HORA.*FI(M|N)/);
      const out = {}, visto = new Set(), ruim = [], z = { n: 0, rep: 0, tarde: 0, inv: 0, semH: 0 }, dia = v => typeof v === 'number' && v > 40000 ? new Date(Math.floor(v - 25569) * 864e5).toISOString().slice(0, 10) : '';
      const hora = v => { if (typeof v === 'number') return Math.round((v % 1) * 1440); const m = /^\s*(\d{1,2}):(\d{2})/.exec(String(v == null ? '' : v)); return m ? +m[1] * 60 + +m[2] : null; };
      for (let i = hi + 1; i < A.length; i++) {
        const l = A[i]; if (!l || l[cP] == null && l[cD] == null) continue; z.n++;
        /* prefixo digitado à mão (BCB F11, Pdt 004, STI-FOO7M): vira o do cadastro só quando ele existe */
        const p0 = String(l[cP] == null ? '' : l[cP]).trim().toUpperCase(), t = p0.replace(/[^A-Z0-9]/g, '').replace(/O(?=O*\d)/g, '0'), m = /(BCB|PDS|PDT|STI|ITM|BDC)F?0*(\d{1,3})M?A?$/.exec(t); let r = p0;
        if (!/^MA-[A-Z]{3}-[FJ]\d{3}[A-Z]$/.test(p0)) { r = m ? 'MA-' + m[1] + '-F' + m[2].padStart(3, '0') + 'M' : ''; if (!ok.has(r)) { ruim.push([i + 1, 'prefixo “' + (p0 || 'vazio') + '” não existe no cadastro']); continue; } }
        /* ano digitado errado (0026, 2025): vale o ano do envio, se o dia bater */
        const ev = dia(l[cC]); let d = dia(l[cD]); if (!d) { const q = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(String(l[cD] || '')); if (q) d = '2000-' + q[1].padStart(2, '0') + '-' + q[2].padStart(2, '0'); }
        const dif = x => Math.abs(new Date(x) - new Date(ev)) / 864e5; if (d && ev && dif(d) > 31) d = [0, -1].map(a => +ev.slice(0, 4) + a + d.slice(4)).sort((a, b) => dif(a) - dif(b))[0];
        if (!d || ev && !(dif(d) <= 31)) { ruim.push([i + 1, 'data não reconhecida']); continue; }
        /* hora da tarde digitada como madrugada (03:50 por 15:50; ninguém começa antes das 06:00); 00:00 nos dois é hora não informada; fim antes do início vale só o início */
        let a = cA < 0 ? null : hora(l[cA]), b = cB < 0 ? null : hora(l[cB]); if (!a && !b) a = b = null; if (a && a < 360) { a += 720; if (b != null && b < a && b < 720) b += 720; z.tarde++; } if (a != null && a < 360) a = null; if (a == null) { z.semH++; b = null; } else if (b == null || b <= a) { if (b != null) z.inv++; b = null; }
        const s = x => String(x == null ? '' : x).trim().toUpperCase(), k = r + '|' + d, u = [k, s(l[cS]), s(l[cI]), s(l[cN])].join('|') + (/[1-9]\d{4}/.test(s(l[cI])) ? '' : '|' + a); if (visto.has(u)) { z.rep++; continue; } visto.add(u);
        const cod = /^\d{1,3}/.exec(s(l[cS])); (out[k] = out[k] || []).push([a, b, cod && !/^\d{4}/.test(s(l[cS])) ? cod[0] : '']);
      }
      const ds = Object.keys(out).map(k => k.split('|')[1]).sort(); if (!ds.length) continue;
      for (const k in out) out[k].sort((x, y) => (x[0] == null ? 9e9 : x[0]) - (y[0] == null ? 9e9 : y[0]));
      z.ok = Object.values(out).reduce((q, x) => q + x.length, 0); return { out, ruim, z, de: ds[0], ate: ds[ds.length - 1] };
    }
    throw new Error('Não achei as colunas de prefixo, data e hora de início. Baixe a planilha SERVIÇOS MANUAIS em Excel e envie sem alterar.');
  }
  /* troca só os dias que a planilha cobre: mandar de novo não duplica */
  async function salvaManual(m, nome, av) {
    const M = {}, ant = {}; for (const k in m.out) { const q = k.split('|')[1].slice(0, 7); (M[q] = M[q] || {})[k] = m.out[k]; }
    for (const d of (await api('doc?c=gere_manual')).docs || []) { ant[d.id] = JSON.parse(d.dados.j || '{}'); if (d.id >= m.de.slice(0, 7) && d.id <= m.ate.slice(0, 7)) M[d.id] = M[d.id] || {}; }
    const em = new Date().toISOString();
    for (const q of Object.keys(M).sort()) { if (av) av(q); const g = ant[q] || {}; for (const k in g) { const d = k.split('|')[1]; if (d >= m.de && d <= m.ate) delete g[k]; } await api('doc?c=gere_manual', { body: { id: q, dados: { j: JSON.stringify(Object.assign(g, M[q])), arq: nome, arqEm: em, ate: m.ate } } }); }
    if (carregado) { DIAS = {}; LIDO = []; await trazManual(); const a = F.de ? mais(F.de, -JANELA) : mais(hoje(), -60), b = mais(hoje(), -60); await trazDias(a < b ? a : b, hoje()); desenha(); }
  }
  const resumoManual = m => pl(m.z.ok, 'serviço manual', 'serviços manuais') + ', de ' + dSem(m.de) + ' a ' + dSem(m.ate);
  async function importaManual(arq) {
    const msg = t => { if (el('ge-mmsg')) el('ge-mmsg').textContent = t; }; msg('Lendo “' + arq.name + '”…'); await new Promise(r => setTimeout(r, 60));
    try {
      if (typeof XLSX === 'undefined') throw new Error('O leitor de Excel ainda está carregando. Tente de novo em instantes.');
      const m = leManual(XLSX.read(await arq.arrayBuffer(), { type: 'array' })), z = m.z; await salvaManual(m, arq.name, q => msg('Salvando ' + q.slice(5) + '/' + q.slice(0, 4) + '…')); toast('Serviços manuais atualizados.');
      const li = [z.rep && pl(z.rep, 'resposta repetida contada', 'respostas repetidas contadas') + ' uma vez', z.tarde && pl(z.tarde, 'hora da tarde digitada', 'horas da tarde digitadas') + ' como madrugada (03:50 virou 15:50)', z.inv && pl(z.inv, 'serviço', 'serviços') + ' com a hora final igual ou antes da inicial: o serviço conta, o tempo não', z.semH && pl(z.semH, 'serviço', 'serviços') + ' sem hora: conta o serviço, não o horário'].filter(Boolean);
      janela('Serviços manuais atualizados', '<p class="dt-f">' + resumoManual(m) + '.</p>' + (li.length ? '<ul class="ge-ul">' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '') + (m.ruim.length ? '<h5 class="ap-h5">' + pl(m.ruim.length, 'linha ficou de fora', 'linhas ficaram de fora') + '</h5><p class="ge-nt">Corrija na planilha do formulário e envie de novo.</p><ul class="ge-ul">' + m.ruim.slice().reverse().slice(0, 40).map(x => '<li><b>Linha ' + x[0] + '</b>: ' + esc(x[1]) + '</li>').join('') + '</ul>' : ''));
    } catch (e) { msg('Não foi possível enviar: ' + e.message); }
  }
  /* a mesma planilha também pode ir pela tela Enviar relatórios */
  window.FAROL_MANUAIS = { ler: leManual, salvar: salvaManual, resumo: resumoManual };
  /* ---------- SIGA do dia: envio pela própria tela e atualização sozinha ---------- */
  const horaDe = t => new Date(t).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const sigaAte = () => ULT && DIAS[ULT] ? 'SIGA até <b>' + dSem(ULT) + '</b>' + (DIAS[ULT].em ? ', enviado em ' + horaDe(DIAS[ULT].em) : '') + '. A tela se atualiza sozinha.' : '';
  async function enviaSiga(arq) {
    const msg = t => { if (el('ge-smsg')) el('ge-smsg').textContent = t; }, bt = sec.querySelector('[data-ge="impSiga"]'); msg('Lendo “' + arq.name + '”…'); if (bt) bt.disabled = true; enviando = true; await new Promise(r => setTimeout(r, 60));
    try {
      if (typeof XLSX === 'undefined') throw new Error('o leitor de Excel ainda está carregando. Tente de novo em instantes.');
      if (/COI|OBRAS|MA-MAN|-MAN/i.test(arq.name)) throw new Error('este arquivo não é da fiscalização. Escolha o relatório FIS.');
      const b = await X.lerFis(arq), d = hoje(), L = b && b.dias[d]; if (!b) throw new Error('não encontrei as colunas do SIGA neste arquivo.');
      if (!L) { const o = Object.keys(b.dias).sort(); throw new Error('o arquivo não tem atividades de hoje (' + dSem(d) + ')' + (o.length ? '. Ele é de ' + dSem(o[0]) + (o.length > 1 ? ' a ' + dSem(o[o.length - 1]) : '') : '') + '.'); }
      msg('Salvando ' + pl(L.length, 'atividade', 'atividades') + '…'); await api('gere-siga', { body: { data: d, arquivo: arq.name, cols: b.cols, linhas: L } });
      enviando = false; await confere(true); toast('SIGA de hoje atualizado: ' + pl(L.length, 'atividade', 'atividades') + '.');
    } catch (e) { msg('Não foi possível enviar: ' + e.message); if (bt) bt.disabled = false; }
    enviando = false;
  }
  /* a cada 30 s pergunta o que mudou e baixa só aqueles dias. Espera se a pessoa está com uma janela aberta ou digitando, e para depois de 15 min sem uso */
  let VER = null, enviando = false, conferindo = false, usoEm = Date.now();
  const deVer = () => LIDO.map(x => x[0]).sort()[0] || mais(hoje(), -60);
  async function confere(forca) {
    if (!carregado || carregando || conferindo || enviando || sec.hidden || foto) return;
    const at = document.activeElement; if (!forca && (document.hidden || Date.now() - usoEm > 9e5 || !dlg.hidden || !el('modalPrint').hidden || at && at.matches('input,select,textarea') && (sec.contains(at) || fil.contains(at)))) return;
    conferindo = true;
    try {
      const n = await api('gere-versao?de=' + deVer()), v = VER; if (!v) { VER = n; if (!forca) return; }
      const a = v || { dias: {} }, ds = Object.keys(n.dias).filter(d => n.dias[d] !== a.dias[d] && (a.dias[d] || !DIAS[d] || forca && d === hoje())), some = Object.keys(a.dias).filter(d => !n.dias[d] && d >= deVer()), man = v && n.manual !== a.manual, fal = v && n.faltas !== a.faltas;
      if (!ds.length && !some.length && !man && !fal) { VER = Object.assign(n, { dias: Object.assign({}, a.dias, n.dias) }); return; }
      if (fal) await trazJust();
      if (man) { const L = LIDO; DIAS = {}; LIDO = []; await trazManual(); for (const x of L) await trazDias(x[0], x[1] < hoje() ? x[1] : hoje(), true); }
      else { some.forEach(d => { delete DIAS[d]; }); ds.sort(); for (let i = 0; i < ds.length;) { let k = i; while (k + 1 < ds.length && ds[k + 1] === mais(ds[k], 1)) k++; const r = await api('gere?de=' + ds[i] + '&ate=' + ds[k]); juntaManual(r.dias); Object.assign(DIAS, r.dias); i = k + 1; } }
      VER = n; const ant = ULT, novo = Object.keys(DIAS).sort().pop() || ''; ULT = novo;
      if (novo && !F.de) { F.de = novo.slice(0, 8) + '01'; F.ate = novo; DIA = novo; }
      else if (novo > ant && F.ate === ant) { if (F.de === ant) F.de = novo; F.ate = novo; if (DIA === ant) DIA = novo; }
      if (dlg.hidden && !foto) { const y = scrollY; desenha(); scrollTo(0, y); }
    } catch (e) { /* sem internet: tenta de novo no próximo ciclo */ }
    finally { conferindo = false; }
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(v => window.addEventListener(v, () => { const p = Date.now() - usoEm > 9e5; usoEm = Date.now(); if (p) confere(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { usoEm = Date.now(); confere(); } });
  setInterval(confere, 30000);
  const barraManual = () => foto ? '' : '<div class="ge-ac ge-mb">' + (podeEditar() ? '<button type="button" class="btn primary" data-ge="impSiga" title="Relatório FIS de hoje, baixado do SIGA em Excel ou CSV. Pode enviar quantas vezes quiser: o último substitui o anterior">' + svg(IC.up) + 'Atualizar SIGA de hoje</button><input type="file" id="ge-sarq" accept=".xlsx,.xls,.csv" hidden>' : '') + '<span class="ge-nt" id="ge-smsg" role="status">' + sigaAte() + '</span></div><div class="ge-ac ge-mb">' + (podeEditar() ? '<button type="button" class="btn" data-ge="impMan" title="Planilha do formulário SERVIÇOS MANUAIS, baixada em Excel. Pode enviar inteira: não duplica">' + svg(IC.up) + 'Enviar serviços manuais</button><input type="file" id="ge-marq" accept=".xlsx,.xlsm,.xls" hidden>' : '') + '<span class="ge-nt" id="ge-mmsg" role="status">' + (MANI && MANI.ate ? 'Serviços manuais até <b>' + dSem(MANI.ate) + '</b>, enviados em ' + new Date(MANI.em).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Serviços manuais ainda não enviados.') + '</span></div>';

  /* ---------- cadastro único das equipes (o que já existe no site) ---------- */
  let CADK = '', BASE_COD = {}, SUP_BASE = {};
  function cadastro() {
    ({ cad, cfgBase, HIER } = X.cadastro());
    const k = Object.keys(cad.prefixos || {}).length + '|' + (EQP || []).length + '|' + (cfgBase ? 1 : 0); if (k === CADK) return; CADK = k;
    const c = {}, s = {}, top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
    const P = Object.assign({}, cfgBase && cfgBase.prefixos, cad.prefixos);
    for (const p in P) { const q = p.split('-')[1], b = P[p] && P[p].b; if (q && b) { c[q] = c[q] || {}; c[q][b] = (c[q][b] || 0) + 1; } }
    BASE_COD = {}; for (const q in c) BASE_COD[q] = top(c[q]);
    for (const x of fiscais()) { if (!x.sup || !x.sec || /^(PLA|0)$/.test(x.sup)) continue; const b = limpo(x.sec), v = x.sup + '|' + (x.coord || ''); s[b] = s[b] || {}; s[b][v] = (s[b][v] || 0) + 1; }
    SUP_BASE = {}; for (const b in s) SUP_BASE[b] = top(s[b]).split('|');
  }
  /* colaboradores da fiscalização: processo FISCALIZAÇÃO, ativos, centro de custo de inspeção; cada chapa uma vez */
  function fiscais() { const v = new Set(); return (EQP || []).filter(x => { if (limpo(x.p) !== 'FISCALIZACAO' || x.sit !== 'ATIVO' || !/INSPE/.test(limpo(x.cc)) || !x.c || v.has(x.c)) return false; v.add(x.c); return true; }); }
  const fisF = () => { const b = bate('base'), s = bate('sup'), c = bate('coo'); return fiscais().filter(x => b(limpo(x.sec)) && s(limpo(x.sup)) && c(limpo(x.coord))); };
  function equipe(r) {
    const h = HIER && HIER.itens && HIER.itens[r], p = (cad.prefixos || {})[r], b = limpo((h && h.b) || (p && p.b) || BASE_COD[r.split('-')[1]] || r.split('-')[1]), s = SUP_BASE[DA_GERE[r] || b] || [];
    return { r, b, sup: limpo((h && h.sup) || s[0] || ''), coo: limpo((h && h.coo) || s[1] || '') };
  }
  const ehFeriado = (d, b) => !!((cad.feriados || {})[d] || (cfgBase && cfgBase.feriados && cfgBase.feriados[d]) || (cad.feriadosMun || {})[d + '|' + b]);

  /* ocorrência da equipe no dia: registro manual vale sobre a planilha, que vale sobre o SIGA. Conta uma vez só. */
  function ocorrencia(r, d, e) {
    const it = (JUST[d.slice(0, 7)] || {}).itens || {}, L = [], pre = r + '|' + d;
    for (const k in it) if (k === pre || k.startsWith(pre + '|')) L.push(Object.assign({ k }, it[k]));
    const man = L.filter(x => x.o === 'M'), pla = L.find(x => x.o === 'P'), si = ((e && e[7]) || []).map(x => ({ o: 'S', t: x[2], i: x[0], f: x[1] })).sort((a, b) => (b.t ? 1 : 0) - (a.t ? 1 : 0))[0];
    const p = man[0] || pla || si; if (!p) return null;
    const c = p.o === 'M' ? { m: p.m, g: GR_DE[p.m] || 'IND' } : classifica(p.t), cs = si && si.t && p.o !== 'S' ? classifica(si.t) : null;
    return { o: p.o, t: p.t || '', m: c.m, g: c.g, k: p.k || '', man, siga: si ? si.t || '(sem motivo)' : '', div: cs && p.o === 'P' && cs.m !== c.m && c.g !== 'PROD' ? cs.m : '', ini: si ? si.i : null };
  }
  /* trocar de tela, filtro ou ordem não muda os dados: a conta de cada equipe em cada dia é reaproveitada. Envio, lançamento, período novo ou cadastro novo refazem tudo */
  let BASE = null, reusa = false;
  function calcula() {
    const ch = F.de + '|' + F.ate, q = X.cadastro();
    if (!(reusa && BASE && BASE.ch === ch && BASE.dias === DIAS && BASE.just === JUST && BASE.eqp === EQP && BASE.cad === q.cad && BASE.cfg === q.cfgBase && BASE.hier === q.HIER)) BASE = Object.assign(linhasBase(), { ch, dias: DIAS, just: JUST, eqp: EQP, cad, cfg: cfgBase, hier: HIER });
    return recorta(BASE);
  }
  function linhasBase() {
    cadastro();
    const todos = Object.keys(DIAS).sort(), ult = {}, L = [], prim = todos[0], trab = e => e && (e[3] || e[5]);
    const nomes = new Set(); for (const d of todos) for (const r in DIAS[d].eq) if (trab(DIAS[d].eq[r])) nomes.add(r);
    for (const m in JUST) for (const k in JUST[m].itens || {}) { const r = k.split('|')[0]; if (/^MA-[A-Z]{3}-[FJ]\d{3}[A-Z]$/.test(r)) nomes.add(r); }
    const eqs = [...nomes].sort().map(equipe).filter(x => !ehNaoCgb(x.r));
    /* a base começa em "prim": nos primeiros dias olha para a frente, senão nenhuma equipe estaria prevista */
    for (const e of eqs) { const p = todos.find(d => trab(DIAS[d].eq[e.r])); if (p && p <= mais(prim, JANELA)) ult[e.r] = prim; }
    for (const d of todos) {
      const D = DIAS[d].eq, sab = diaSem(d) === 6 || diaSem(d) === 0;
      for (const q of eqs) {
        const e = D[q.r], oc = ocorrencia(q.r, d, e), fs = e ? e[0] : null, serv = e ? e[3] : 0, pi = e ? e[5] : 0;
        if (trab(e)) ult[q.r] = d;
        if (d < F.de || d > F.ate) continue;
        const ativa = ult[q.r] && ult[q.r] >= mais(d, -JANELA), livre = sab || ehFeriado(d, q.b);
        const perdeu = !!oc && !serv && (oc.g === 'FALTA' || oc.g === 'IND'), pla = !!oc && !serv && oc.g === 'PLA';
        /* prevista: dia útil com a equipe em atividade. Sábado, domingo e feriado: só quem trabalhou ou teve falta/parada registrada */
        const prev = !pla && (livre ? serv > 0 || perdeu : ativa || perdeu);
        const st = !prev ? (pla ? 'PLA' : 'FORA') : fs != null ? (fs <= META ? 'OK' : 'ATR') : perdeu ? 'IND' : serv ? 'OUT' : pi ? 'PI' : 'SEM';
        if (st === 'FORA' && !oc) continue;
        L.push({ r: q.r, b: q.b, sup: q.sup, coo: q.coo, d, fs, serv, pi, chk: e ? e[6] : null, e, cid: e ? e[8] : '', oc, prev, perdeu, st });
      }
    }
    return { L, eqs, todos };
  }
  /* cada filtro aceita mais de uma opção: em F ficam separadas por | ; nada marcado = todas */
  const lst = k => F[k] ? F[k].split('|') : [], bate = k => { const S = new Set(lst(k)); return v => !S.size || S.has(v); };
  function recorta({ L, eqs, todos }) {
    const ds = F.dsem ? F.dsem.split(',').map(Number) : null, naSem = d => !ds || ds.includes(diaSem(d));
    const fb = bate('base'), fe = bate('eq'), fs = bate('sup'), fc = bate('coo'), ok = x => fb(x.b) && fe(x.r) && fs(x.sup) && fc(x.coo) && naSem(x.d);
    const T0 = L.filter(ok), mots = [...new Set(T0.filter(x => x.perdeu).map(x => x.oc.m))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [Lf, T] = filtraTela(T0);
    let dias = todos.filter(d => d >= F.de && d <= F.ate && naSem(d));
    if ((V === 'kaizen' || V === 'aprov') && F.mn || V === 'aprov' && F.ad) { const tem = new Set(Lf.map(x => x.d)); dias = dias.filter(d => tem.has(d)); }
    return { L: Lf, T, eqs, dias, mots };
  }
  /* filtros próprios de cada tela. Desempenho e situação escolhem a EQUIPE (com todos os dias dela), para o percentual continuar valendo.
     Na Indisponibilidade, motivo, tipo e origem escolhem o que conta como perda; os dias previstos não mudam. Devolve [filtrado, o mesmo recorte com todas as ocorrências] */
  function filtraTela(L) {
    const fx = (p, a, b) => (p = Math.round(p * 100)) >= a ? 'v' : p >= b ? 'm' : 'r', porEq = (M, f) => { const g = agrupa(M, x => x.r); return new Set(Object.keys(g).filter(k => f(g[k]))); }, so = S => { L = L.filter(x => S.has(x.r)); };
    if (V === 'serv' || V === 'valor') return [L, L];
    const bk = bate('kf'), bf = bate('af'), bm = bate('mn'), bt = bate('it'), bi = bate('im'), bo = bate('io');
    if (V !== 'indisp' && F.mn) L = L.filter(x => bm(nMan(x) > 0 ? 'sim' : 'nao'));
    if (V === 'kaizen') {
      if (F.kf) so(porEq(L, l => { const c = conta(l); return c.ini && bk(fx(c.ok / c.ini, 80, 50)); }));
      if (F.ks) so(porEq(L, l => { const c = conta(l); return lst('ks').some(k => k === 'atr' ? c.atr : k === 'nao' ? c.nao : c.prev && c.ok === c.prev); }));
    } else if (V === 'aprov') {
      if (F.ad) { const S = new Set(prepara(L).filter(x => lst('ad').some(k => k === 'N' ? x.ap.m.N > 60 : x.ap.m[k] > 0))); L = L.filter(x => S.has(x)); }
      if (F.af) so(porEq(L, l => { const c = somaA(prepara(l)); return c.n && bf(fx(c.p, 60, 40)); }));
    } else {
      const vale = x => bt(x.oc.g) && bi(x.oc.m) && bo(x.oc.o);
      let M = F.it || F.im || F.io ? L.map(x => !x.oc || vale(x) ? x : Object.assign({}, x, { oc: null, perdeu: false, fora: 1 })).filter(x => x.prev || x.oc) : L;
      if (F.is) { const S = porEq(M, l => { const n = l.filter(x => x.perdeu).length; return lst('is').some(k => k === 'zero' ? !n && l.some(x => x.prev) : n >= +k); }); M = M.filter(x => S.has(x.r)); so(S); }
      return [M, L];
    }
    return [L, L];
  }
  const conta = L => { const o = { prev: 0, ini: 0, ok: 0, atr: 0, ind: 0, out: 0, sem: 0, falta: 0, indisp: 0, hs: [] }; for (const x of L) { if (!x.prev) continue; o.prev++; if (x.fs != null) { o.ini++; o.hs.push(x.fs); x.fs <= META ? o.ok++ : o.atr++; } else if (x.st === 'IND') o.ind++; else if (x.st === 'SEM') o.sem++; else o.out++; if (x.perdeu) x.oc.g === 'FALTA' ? o.falta++ : o.indisp++; } o.nao = o.prev - o.ini; return o; };
  const supM = l => { const n = {}; let m = l[0].sup; for (const x of l) { n[x.sup] = (n[x.sup] || 0) + 1; if (n[x.sup] > (n[m] || 0)) m = x.sup; } return m; };
  const agrupa = (L, f) => { const m = {}; for (const x of L) (m[f(x)] = m[f(x)] || []).push(x); return m; };

  const naPag = () => { try { return /^gere(-sv)?$/.test(pag().id); } catch (e) { return false; } };
  /* ---------- peças ---------- */
  const IMG = '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>';
  const cab = (ic, t, s, dir) => '<div class="dch"><span class="dch-i">' + svg(IC[ic]) + '</span><div><h4>' + t + '</h4><small>' + (foto ? s.split(' · ').filter(x => !/^clique/i.test(x)).join(' · ') : s) + '</small></div><div class="ge-dir">' + (dir || '') + '<span class="ge-fx"><button type="button" class="ct-pb" data-ge="fotoQ" data-v="' + t + '" title="Gerar o print deste quadro" aria-label="Print do quadro ' + t + '">' + svg(IMG) + '</button>' +
    (exp === t ? '<button type="button" class="btn sm ge-fecha" data-ge="exp" data-v="">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + 'Fechar</button>' : '<button type="button" class="ct-pb" data-ge="exp" data-v="' + t + '" title="Expandir em tela cheia" aria-label="Expandir o quadro ' + t + '">' + svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') + '</button>') + '</span></div></div>';
  /* no print e na tela cheia as listas saem inteiras; na tela cheia as tabelas por dia vão até 92 dias */
  const Q_TAB = 'Horário da 1ª atividade', Q_RANK = 'Ranking de pontualidade', Q_TRI = 'Equipes com mais dias perdidos', Q_HIST = 'Histórico de ocorrências', Q_LIN = 'Linha do dia', Q_QUEM = 'Quem aproveita melhor', Q_MAI = 'Maiores paradas e lançamentos a conferir', Q_NI = 'Aguardando início da 1ª atividade', Q_TMS = 'Tempo médio por serviço', Q_TMC = 'Tempo médio por código e equipe';
  const inteiro = t => !!foto || exp === t, nDias = t => exp === t ? 92 : 31;
  /* cartões da GERE: cada um tem a sua figura */
  const cart = (cls, t, corpo, ac) => '<article class="gc ' + cls + '"' + (ac ? ' tabindex="0" role="button" data-ge="det" data-v="' + ac + '" aria-label="' + t + ': ver detalhes"' : '') + '><h4>' + t + (ac ? '<span class="gc-v2" title="Ver detalhes">›</span>' : '') + '</h4>' + corpo + '</article>';
  const par = (a, b, cor) => '<div class="gc-p">' + (cor ? '<i style="background:' + cor + '"></i>' : '') + '<span>' + a + '</span><b>' + b + '</b></div>';
  function medidor(p) { const c = Math.PI * 84, v = Math.max(0, Math.min(1, p)), an = Math.PI * (1 - v), q = (a, d) => (100 + d * Math.cos(a)).toFixed(1) + ' ' + (102 - d * Math.sin(a)).toFixed(1); return '<svg class="gc-med" viewBox="0 0 200 112" aria-hidden="true"><path d="M16 102A84 84 0 0 1 184 102" class="t"/><path d="M16 102A84 84 0 0 1 184 102" class="v" stroke-dasharray="' + c * v + ' ' + c + '"' + (v ? '' : ' style="opacity:0"') + '/>' + [0, .25, .5, .75, 1].map(k => '<path d="M' + q(Math.PI * (1 - k), 64) + 'L' + q(Math.PI * (1 - k), 69) + '" class="m"/>').join('') + '<circle cx="' + q(an, 84).split(' ')[0] + '" cy="' + q(an, 84).split(' ')[1] + '" r="8" class="b"/></svg>'; }
  /* relógio: ponteiros no horário médio e, sombreado, quanto passou da meta */
  function relogio(m) {
    const P = (g, d) => (60 + d * Math.sin(g * Math.PI / 180)).toFixed(1) + ' ' + (60 - d * Math.cos(g * Math.PI / 180)).toFixed(1), at = m == null ? 0 : Math.round(m) - META, g0 = META % 60 * 6, g1 = g0 + at * 6;
    return '<svg class="gc-rel" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55" class="f"/>' + (at > 0 && at < 60 ? '<path d="M60 60L' + P(g0, 48) + 'A48 48 0 ' + (at > 30 ? 1 : 0) + ' 1 ' + P(g1, 48) + 'Z" class="a"/>' : '') + Array.from({ length: 12 }, (_, i) => '<path d="M' + P(i * 30, i % 3 ? 49 : 46) + 'L' + P(i * 30, 52) + '" class="k"/>').join('') + '<path d="M60 60L' + P(g0, 50) + '" class="mt"/>' + (m == null ? '' : '<path d="M60 60L' + P(m / 2, 27) + '" class="h"/><path d="M60 60L' + P(Math.round(m) % 60 * 6, 42) + '" class="h n"/>') + '<circle cx="60" cy="60" r="4.5" class="c"/></svg>';
  }
  const degrau = (t, v, mx, cor, txt) => '<div class="gc-d"><span>' + t + '</span><div><i style="width:calc((100% - 96px) * ' + (v / Math.max(1, mx)).toFixed(4) + ');background:' + cor + '"></i><b>' + num(v) + '</b>' + (txt ? '<small>' + txt + '</small>' : '') + '</div></div>';
  const leg = (L, t) => '<div class="dleg">' + (t ? '<b>' + t + '</b>' : '') + L.map(x => '<span><i' + (x[2] ? ' class="' + x[2] + '"' : '') + ' style="' + (x[0] ? 'background:' + x[0] : '') + '"></i>' + x[1] + '</span>').join('') + '</div>';
  const legP = (a, b, t) => leg([['var(--ate)', a + '% ou mais'], ['var(--par)', b + '% a ' + (a - 1) + '%'], ['var(--nao)', 'abaixo de ' + b + '%']], t);
  const legFI = () => leg([[COR.falta, 'Falta'], [COR.ind, 'Indisponível']]), legOA = () => leg([[COR.ok, 'No horário'], [COR.atr, 'Atrasadas']]);
  const mq = c => '<i class="ge-mq" style="background:' + c + '"></i>';
  const opts = (l, v, t, f) => '<option value="">' + t + '</option>' + l.map(x => '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(f ? f(x) : x) + '</option>').join('');
  const un = (l, k) => [...new Set(l.map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const FXK = [['v', '80% ou mais no horário'], ['m', '50% a 79% no horário'], ['r', 'Abaixo de 50% no horário']], FXA = [['v', '60% ou mais'], ['m', '40% a 59%'], ['r', 'Abaixo de 40%']];
  const FILT = [['base', 'Base', titulo], ['eq', 'Equipe', x => x], ['sup', 'Supervisor', titulo], ['coo', 'Coordenador', titulo], ['dsem', 'Dia da semana', v => v === '1,2,3,4,5' ? 'segunda a sexta' : v.split(',').map(x => SEM[x]).join(', ')],
    ['kf', 'Desempenho da equipe', FXK, 'kaizen', 'Todas'], ['ks', 'Situação da equipe', [['atr', 'Com algum atraso'], ['nao', 'Com dia sem iniciar'], ['pont', 'Sempre no horário']], 'kaizen', 'Todas'],
    ['it', 'Tipo de perda', [['FALTA', 'Falta'], ['IND', 'Indisponibilidade']], 'indisp', 'Falta e indisponibilidade'], ['im', 'Motivo', () => [...new Set(R.mots.concat(lst('im')))].map(x => [x, x]), 'indisp', 'Todos'], ['io', 'Origem do registro', [['M', 'Lançado no site'], ['P', 'Planilha de faltas'], ['S', 'SIGA']], 'indisp', 'Todas'], ['is', 'Situação da equipe', [['1', 'Com algum dia perdido'], ['2', 'Com 2 dias perdidos ou mais'], ['3', 'Com 3 dias perdidos ou mais'], ['zero', 'Sem nenhum dia perdido']], 'indisp', 'Todas'],
    ['af', 'Desempenho da equipe', FXA, 'aprov', 'Todas'], ['ad', 'Mostrar só os dias com', [['N', 'Mais de 1h parada sem registro'], ['I', 'Parada registrada no SIGA'], ['T', 'Fim do dia sem registro'], ['C', 'Pré-inspeção acima de 1h']], 'aprov', 'Todos os dias'],
    ['mn', 'Serviço manual', [['sim', 'Só dias com serviço manual'], ['nao', 'Só dias sem serviço manual']], 'kaizen aprov', 'Todos os dias']];
  const daTela = x => !x[3] || x[3].includes(V), opF = x => typeof x[2] === 'function' && x[3] ? x[2]() : x[2], nomF = (x, v) => x[3] ? (opF(x).find(y => y[0] === v) || ['', v])[1] : x[2](v), rotF = x => { if (x[0] === 'dsem') return x[2](F.dsem); const l = lst(x[0]).map(v => nomF(x, v)); return l.slice(0, 3).join(', ') + (l.length > 3 ? ' e mais ' + (l.length - 3) : ''); }, filtAt = () => FILT.filter(x => F[x[0]] && daTela(x));
  /* lista de marcar: abre no lugar, sem cobrir os outros filtros; uma aberta por vez */
  let msA = '';
  function marca(k, t, todas, O) {
    const l = lst(k), x = FILT.find(y => y[0] === k);
    return '<div class="fld"><span class="ge-fr" id="gl-' + k + '">' + t + (l.length > 1 ? ' <b class="ge-msn">' + l.length + '</b>' : '') + '</span><details class="ge-ms" data-k="' + k + '"' + (msA === k ? ' open' : '') + '><summary id="gs-' + k + '" aria-labelledby="gl-' + k + ' gv-' + k + '"><span id="gv-' + k + '">' + esc(l.length ? rotF(x) : todas) + '</span></summary><div class="ge-op" role="group" aria-labelledby="gl-' + k + '">' +
      O.map((y, i) => '<label><input type="checkbox" id="gm-' + k + '-' + i + '" data-k="' + k + '" value="' + esc(y[0]) + '"' + (l.includes(y[0]) ? ' checked' : '') + '><span>' + esc(y[1]) + '</span></label>').join('') + (l.length ? '<button type="button" class="btn sm" data-ge="tira" data-v="' + k + '">Desmarcar</button>' : '') + '</div></details></div>';
  }
  function pintaFil() { // redesenhar não pode fechar a lista, rolar para o topo nem tirar o cursor do lugar
    const a = document.activeElement, id = a && fil.contains(a) ? a.id : '', q = () => fil.querySelector('.ge-ms[open] .ge-op'), y = q() ? q().scrollTop : 0;
    fil.innerHTML = filtros(); if (q()) q().scrollTop = y; if (id && el(id)) el(id).focus({ preventScroll: true });
  }
  function filtros() {
    const e = R ? R.eqs : [], pb = bate('base'), ps = bate('sup'), pc = bate('coo'), fb = e.filter(x => pb(x.b) && ps(x.sup) && pc(x.coo)), ops = (l, f) => l.map(x => [x, f ? f(x) : x]);
    const m1 = ULT.slice(0, 8) + '01', ma = mais(m1, -1), at = (a, b) => F.de === a && F.ate === b;
    return '<div class="grp">Período</div><div class="seg sm" role="group" aria-label="Período rápido">' + [['ult', 'Último dia', at(ULT, ULT)], ['sete', '7 dias', at(mais(ULT, -6), ULT)], ['mes', 'Mês atual', at(m1, ULT)], ['ant', 'Mês anterior', at(ma.slice(0, 8) + '01', ma)], ['tri', '90 dias', at(mais(ULT, -89), ULT)], ['tudo', 'Tudo', at('2026-03-02', ULT)]].map(x => '<button type="button" data-ge="per" data-v="' + x[0] + '" aria-pressed="' + x[2] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<div class="fld"><label for="ge-de">De</label><input type="date" id="ge-de" min="2026-03-02" max="' + ULT + '" value="' + F.de + '"></div><div class="fld"><label for="ge-ate">Até</label><input type="date" id="ge-ate" min="2026-03-02" max="' + ULT + '" value="' + F.ate + '"></div><div class="fld"><span class="ge-fr" id="ge-dsr">Dia da semana</span><div class="seg sm ge-ds" role="group" aria-labelledby="ge-dsr">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button type="button" id="ge-ds' + d + '" data-ge="dsem" data-v="' + d + '" aria-label="' + DIAX[d] + '" aria-pressed="' + F.dsem.split(',').includes(String(d)) + '">' + SEM[d] + '</button>').join('') + '</div></div>' + (FILT.some(x => x[3] && daTela(x)) ? '<div class="grp">' + NV[V] + '</div>' : '') +
      FILT.filter(x => x[3] && daTela(x)).map(x => marca(x[0], x[1], x[4], opF(x))).join('') + '<div class="grp">Equipes</div>' +
      marca('base', 'Base', 'Todas', ops(un(e, 'b'), titulo)) + marca('eq', 'Equipe', 'Todas', ops([...new Set(fb.map(x => x.r).concat(lst('eq')))].sort())) + marca('sup', 'Supervisor', 'Todos', ops(un(e, 'sup'), titulo)) + marca('coo', 'Coordenador', 'Todos', ops(un(e, 'coo'), titulo));
  }
  /* o que está filtrado continua à vista na tela, e sai com um clique */
  function ativos() {
    const L = filtAt(), b = el('filtrosN');
    if (naPag()) { b.hidden = !L.length; b.textContent = L.length; }
    return L.length ? '<div class="ct-fat"><span class="ct-fat-t">Filtros ativos:</span>' + L.map(x => '<button type="button" class="chipf ge-cx" data-ge="tira" data-v="' + x[0] + '" aria-label="Tirar o filtro ' + x[1] + '">' + x[1] + ': ' + esc(rotF(x)) + '<span class="ge-x"> ✕</span></button>').join('') + '<button type="button" class="btn sm" data-ge="limpa">Limpar filtros</button></div>' : '';
  }
  /* colunas por dia; períodos longos viram semana ou mês */
  function pontos(L) {
    const n = R.dias.length, modo = n <= 45 ? 'd' : n <= 130 ? 's' : 'm', ch = d => modo === 'd' ? d : modo === 'm' ? d.slice(0, 7) : mais(d, -((diaSem(d) + 6) % 7)), g = agrupa(L, x => ch(x.d));
    return { modo, P: [...new Set(R.dias.map(ch))].map(k => ({ k, l: g[k] || [], c: conta(g[k] || []), rot: modo === 'd' ? k.slice(8) + '/' + k.slice(5, 7) : modo === 'm' ? ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+k.slice(5) - 1] : k.slice(8) + '/' + k.slice(5, 7), sub: modo === 'd' ? SEM[diaSem(k)] : modo === 's' ? 'semana' : k.slice(0, 4) })).filter(p => p.c.prev) };
  }

  /* ================= KAIZEN ================= */
  const CEL = matchMedia('(max-width:700px)'); CEL.addEventListener('change', () => { if (carregado && !sec.hidden) desenha(); });
  const ST_TXT = { IND: '', OUT: 'só outros serviços', PI: 'só pré-inspeção', SEM: 'sem registro no SIGA' };
  /* onda: % das saídas no horário; embaixo de cada dia, quantas equipes iniciaram das previstas */
  const rotD = p => p.rot + (p.sub === 'semana' ? '' : ' ' + p.sub);
  function ondaK(L, O) {
    const { modo, P } = pontos(L), n = P.length; if (!n) return '<div class="empty">Sem dados no período.</div>';
    const cel = CEL.matches, W = Math.max(cel ? 320 : 1000, n * (cel ? 50 : 44)), passo = W / n, x = i => passo * (i + .5), y = v => 168 - v * 1.3, T = P.map((p, i) => ({ p, i, v: O ? O.v(p) : p.c.ini ? p.c.ok / p.c.ini * 100 : null })), Q = T.filter(t => t.v != null);
    let d = ''; Q.forEach((t, k) => { if (!k) { d = 'M' + x(t.i) + ' ' + y(t.v); return; } const a = Q[k - 1], c = (x(a.i) + x(t.i)) / 2; d += ' C' + c + ' ' + y(a.v) + ' ' + c + ' ' + y(t.v) + ' ' + x(t.i) + ' ' + y(t.v); });
    return '<div class="tw"><svg class="ge-onda" viewBox="0 0 ' + W + ' 238" style="min-width:' + (W > 1000 || cel ? W : 0) + 'px" role="group" aria-label="' + (O ? O.a : 'Percentual das saídas no horário ao longo do período') + '"><defs><linearGradient id="ge-gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ge-s1"/><stop offset="1" class="ge-s2"/></linearGradient></defs>' +
      [0, 50, 100].map(v => '<line x1="0" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="ge-gr"/>').join('') +
      T.filter(t => t.p.k === DIA).map(t => '<rect x="' + (x(t.i) - passo / 2 + 2) + '" y="2" width="' + (passo - 4) + '" height="234" rx="10" class="ge-sel"/>').join('') +
      (Q.length > 1 ? '<path d="' + d + ' L' + x(Q[Q.length - 1].i) + ' 168 L' + x(Q[0].i) + ' 168Z" fill="url(#ge-gr)"/><path d="' + d + '" class="ge-h"/><path d="' + d + '" class="ge-l"/>' : '') +
      T.map(t => { const c = t.p.c, txt = O ? rotD(t.p) + ': ' + O.t(t.p) : rotD(t.p) + ': ' + perc(c.ok, c.ini) + ' no horário · ' + c.ok + ' no horário, ' + c.atr + (c.atr === 1 ? ' atrasada, ' : ' atrasadas, ') + c.nao + (c.nao === 1 ? ' não iniciou' : ' não iniciaram'); return '<g' + ' class="ge-od" tabindex="0" role="button" ' + det('per|' + t.p.k) + ' aria-label="' + txt + '"><title>' + txt + '</title><rect x="' + (x(t.i) - passo / 2) + '" y="0" width="' + passo + '" height="238" fill="transparent"/>' + (t.v == null ? '' : '<circle cx="' + x(t.i) + '" cy="' + y(t.v) + '" r="5" class="ge-p"/><text x="' + x(t.i) + '" y="' + (y(t.v) - 12) + '" class="ge-v">' + Math.round(t.v) + '%</text>') + '<text x="' + x(t.i) + '" y="189" class="ge-d">' + t.p.rot + '</text><text x="' + x(t.i) + '" y="204" class="ge-n">' + t.p.sub + '</text><text x="' + x(t.i) + '" y="223" class="ge-n">' + (O ? O.s(t.p) : num(c.ini) + '/' + num(c.prev)) + '</text></g>'; }).join('') + '</svg></div>';
  }
  /* um ponto por equipe prevista no dia */
  function pontosDia(L) {
    const g = { OK: 0, ATR: 1 }, D = L.filter(x => x.d === DIA && x.prev).sort((a, b) => (g[a.st] == null ? 2 : g[a.st]) - (g[b.st] == null ? 2 : g[b.st]) || (a.fs || 0) - (b.fs || 0) || a.r.localeCompare(b.r));
    return '<div class="ge-pts">' + D.map(x => { const t = x.r + ' · ' + (x.fs != null ? hm(x.fs) : 'não iniciou'); return '<button type="button" class="' + (x.st === 'OK' ? 'ok' : x.st === 'ATR' ? 'atr' : 'nao') + '" data-ge="eq" data-v="' + x.r + '" title="' + t + '" aria-label="' + t + '"></button>'; }).join('') + '</div>';
  }
  const atrM = c => media(c.hs.filter(h => h > META).map(h => h - META));
  function barrasK(L, f, rot) {
    const g = agrupa(L.filter(x => f(x)), f), E = Object.entries(g).map(([k, l]) => ({ k, c: conta(l) })).filter(x => x.c.ini).sort((a, b) => b.c.ok / b.c.ini - a.c.ok / a.c.ini);
    return '<div class="ge-bs">' + E.map(x => { const p = x.c.ok / x.c.ini * 100; return '<button type="button" class="ge-br" ' + det(rot + '|' + x.k) + '><span>' + esc(titulo(x.k)) + '<small class="ge-sb">' + x.c.ok + ' de ' + x.c.ini + ' saídas</small></span><span class="ge-tr tx">' + (x.c.ok ? '<i style="width:' + p + '%;background:' + COR.ok + '" title="' + pl(x.c.ok, 'saída', 'saídas') + ' no horário"><em>' + x.c.ok + '<u> no horário</u></em></i>' : '') + (x.c.atr ? '<i style="width:' + (100 - p) + '%;background:' + COR.atr + '" title="' + pl(x.c.atr, 'saída atrasada', 'saídas atrasadas') + ', em média ' + dur(atrM(x.c)) + ' depois da meta"><em>' + x.c.atr + '<u> ' + (x.c.atr === 1 ? 'atrasada' : 'atrasadas') + '</u><s> · +' + dur(atrM(x.c)) + ' em média</s></em></i>' : '') + '</span><b>' + Math.round(p) + '%</b><small>média ' + hm(media(x.c.hs)) + '</small></button>'; }).join('') + '</div>';
  }
  function linhasK(L) {
    return Object.entries(agrupa(L, x => x.r)).map(([r, l]) => { const c = conta(l); return { r, l, c, b: l[0].b, sup: l[0].sup, coo: l[0].coo, m: media(c.hs), p: c.ini ? c.ok / c.ini : -1, n: c.nao }; }).filter(x => x.c.prev);
  }
  /* ranking: classifica quem iniciou em pelo menos metade dos dias previstos; empate decide no outro critério e depois em nº de saídas */
  function rankDados(L) {
    const D = Object.entries(agrupa(L.filter(x => x.prev), x => alvoR === 'b' ? x.b : x.r)).map(([k, l]) => {
      const c = conta(l), p = c.ini ? c.ok / c.ini : 0, S = l.filter(x => x.fs != null).sort((a, b) => a.d < b.d ? -1 : 1); let seq = 0;
      for (let i = S.length - 1; i >= 0 && S[i].fs <= META; i--) seq++;
      return { k, l, c, p, m: media(c.hs), seq, b: l[0].b, sup: supM(l), n: c.ini };
    });
    const cmp = (a, b) => (critR === 'm' ? Math.round(a.m) - Math.round(b.m) || b.p - a.p : b.p - a.p || a.m - b.m) || b.n - a.n || a.k.localeCompare(b.k);
    return { T: D.filter(x => x.n && x.n >= x.c.prev / 2).sort(cmp), fora: D.filter(x => !x.n || x.n < x.c.prev / 2).sort((a, b) => a.k.localeCompare(b.k)) };
  }
  function rankTela(L) {
    const { T, fora } = rankDados(L), bs = alvoR === 'b', nome = x => esc(bs ? titulo(x.k) : curto(x.k)), sub = x => esc(bs ? titulo(x.sup) : titulo(x.b)), val = x => critR === 'm' ? hm(x.m) : Math.round(x.p * 100) + '%', out = x => critR === 'm' ? Math.round(x.p * 100) + '% no horário' : 'média ' + hm(x.m), ac = x => bs ? det('base|' + x.k) : 'data-ge="eq" data-v="' + x.k + '"';
    const tom = p => (p = Math.round(p * 100)) >= 80 ? 'v' : p >= 50 ? 'm' : 'r', sg = (a, v, op) => '<div class="seg sm" role="group" aria-label="' + a[1] + '">' + op.map(o => '<button type="button" data-ge="' + a[0] + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
    /* últimos dias: por equipe, a situação do dia; por base, o % do dia */
    const forma = x => { const g = agrupa(x.l, y => y.d), ds = Object.keys(g).sort().slice(-8); return '<span class="rk-fo">' + ds.map(d => { const c = conta(g[d]), q = c.ini ? c.ok / c.ini : null, t = bs ? (q == null ? 'ninguém iniciou' : Math.round(q * 100) + '% no horário') : g[d][0].fs == null ? 'não iniciou' : hm(g[d][0].fs); return '<i class="' + (q == null ? 'n' : tom(q)) + '" title="' + dSem(d) + ' · ' + t + '"></i>'; }).join('') + '</span>'; };
    const sq = x => bs ? pl(new Set(x.l.map(y => y.r)).size, 'equipe', 'equipes') : x.seq > 1 ? x.seq + ' seguidas no horário' : x.seq === 1 ? 'última no horário' : 'última fora do horário';
    const pod = (x, i) => '<button type="button" class="rk-p p' + (i + 1) + '" ' + ac(x) + '><span class="rk-m">' + (i + 1) + 'º</span><b>' + nome(x) + '</b><small>' + sub(x) + '</small><strong>' + val(x) + '</strong><em>' + out(x) + '</em>' + forma(x) + '<span class="rk-s">' + num(x.c.ok) + ' de ' + num(x.n) + ' saídas</span></button>';
    const mm = T.map(x => x.m), m0 = Math.min(...mm), m1 = Math.max(...mm), larg = x => critR === 'm' ? (m1 > m0 ? 100 - (x.m - m0) / (m1 - m0) * 92 : 100) : x.p * 100, ini = T.length >= 3 ? 3 : 0;
    return sg(['alvoR', 'Classificar'], alvoR, [['eq', 'Equipes'], ['b', 'Bases']]) + sg(['critR', 'Critério'], critR, [['p', '% no horário'], ['m', 'Horário médio']]) + '<span class="ge-nt">' + num(T.length) + ' na classificação</span></div><div class="ge-lgs">' + (bs ? '' : leg([[COR.ok, 'No horário', 'pt'], [COR.atr, 'Atrasada', 'pt'], ['', 'Não iniciou', 'pt vz']], 'Bolinhas')) + legP(80, 50, (bs ? 'Cor das bolinhas e barras' : 'Cor das barras') + ': % no horário') + '</div>' +
      (!T.length ? '<div class="empty">Ninguém com saídas suficientes para classificar neste período.</div>' :
        (ini ? '<div class="rk-pod">' + [1, 0, 2].map(i => pod(T[i], i)).join('') + '</div>' : '') +
        (T.length > ini ? '<div class="rk-l" role="list"><div class="rk-r rk-h" aria-hidden="true"><span>Pos.</span><span>' + (bs ? 'Base' : 'Equipe') + '</span><span>Últimos dias</span><span>' + (critR === 'm' ? 'Horário médio' : 'No horário') + '</span><span>' + (critR === 'm' ? 'No horário' : 'Média') + '</span><span>Saídas</span></div>' +
          T.slice(ini, todosR || inteiro(Q_RANK) ? T.length : 10).map((x, i) => '<button type="button" role="listitem" class="rk-r" ' + ac(x) + '><span class="rk-n">' + (i + ini + 1) + '</span><span class="rk-e"><b>' + nome(x) + '</b><small>' + sub(x) + '</small></span><span class="rk-f">' + forma(x) + '<small>' + sq(x) + '</small></span><span class="rk-b ' + tom(x.p) + '"><i><u style="width:' + larg(x) + '%"></u></i><b>' + val(x) + '</b></span><span class="rk-o">' + (critR === 'm' ? Math.round(x.p * 100) + '%' : hm(x.m)) + '</span><span class="rk-o">' + num(x.c.ok) + '/' + num(x.n) + '</span></button>').join('') + '</div>' + (T.length > 10 && !inteiro(Q_RANK) ? '<button type="button" class="btn rk-t" data-ge="todosR" aria-expanded="' + todosR + '">' + (todosR ? 'Mostrar só os 10 primeiros' : 'Ver todos os ' + T.length) + '</button>' : '') : '')) +
      (fora.length ? '<div class="rk-x"><b>Fora da classificação</b> iniciaram em menos da metade dos dias previstos: ' + fora.map(x => '<button type="button" class="ge-chip" ' + ac(x) + '>' + nome(x) + ' <small>' + num(x.n) + ' de ' + num(x.c.prev) + ' dias</small></button>').join('') + '</div>' : '') +
      '<p class="ge-nt">' + (critR === 'm' ? 'Vence quem tem o horário médio mais cedo; empate decide pelo percentual no horário.' : 'Vence quem tem o maior percentual de saídas até 08:30; empate decide pelo horário médio mais cedo.') + ' As bolinhas vão do dia mais antigo ao mais recente.' + '</p>';
  }
  /* tabela de horários: equipe x dia, agrupada por base */
  function tabelaK(L) {
    const modos = '<div class="seg sm" role="group" aria-label="Organizar">' + [['base', 'Tabela'], ['rank', 'Ranking']].map(x => '<button type="button" data-ge="modo" data-v="' + x[0] + '" aria-pressed="' + (modoT === x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
    if (modoT === 'rank') return '<div class="ge-tf">' + modos + rankTela(L) ;
    const ds = []; for (let d = F.ate < ULT ? F.ate : ULT; d >= F.de && ds.length < nDias(Q_TAB); d = mais(d, -1)) ds.unshift(d);
    const dd = d => ds.length > 31 ? '<span class="ge-dm">' + d.slice(8) + '/' + d.slice(5, 7) + '</span>' : d.slice(8), T = linhasK(L), k = ordem.k, N = ds.length + 3, vz = v => v == null ? 9e9 : v;
    T.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : vz(a[k]) - vz(b[k])) * ordem.d || a.r.localeCompare(b.r));
    const th = (c, t, cl) => '<th class="' + cl + '" aria-sort="' + (k === c ? (ordem.d > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-ge="ord" data-v="' + c + '">' + t + (k === c ? (ordem.d > 0 ? ' ↑' : ' ↓') : '') + '</button></th>';
    const pctg = c => c.ini ? Math.round(c.ok / c.ini * 100) : null, tom = p => p == null ? 'n' : p >= 80 ? 'v' : p >= 50 ? 'm' : 'r';
    const cel = (q, d) => {
      const c = d === DIA ? ' dia' : ''; if (!q || q.st === 'FORA') return '<td class="z' + c + '"></td>';
      const k = det('ed|' + q.r + '|' + d); if (q.fs != null) { const a = q.fs - META; return '<td class="' + c + '"><span ' + k + ' class="' + (a <= 0 ? 'ok' : 'a2') + '" title="' + dSem(d) + ' · ' + (a <= 0 ? 'dentro do horário' : 'fora do horário, ' + a + ' min depois das 08:30') + (fsMan(q) ? ' · serviço manual' : '') + '">' + hm(q.fs) + (fsMan(q) ? '<sup class="ge-mn">M</sup>' : '') + '</span></td>'; }
      const t = q.st === 'PLA' ? 'Projeto PLA / folga' : q.st === 'IND' ? q.oc.m : ST_TXT[q.st];
      return '<td class="' + c + '"><span ' + k + ' class="' + (q.st === 'PLA' ? 'pla' : q.st === 'IND' ? (q.oc.g === 'FALTA' ? 'fal' : 'ind') : 'nao') + '" title="' + dSem(d) + ' · ' + esc(t) + '">' + { PLA: 'PLA', IND: q.oc && q.oc.g === 'FALTA' ? 'Falta' : 'Indisp.', OUT: 'Outro', PI: 'Só PI', SEM: '–' }[q.st] + '</span></td>';
    };
    const fim = (c, m, anel) => { const p = pctg(c), t = p == null ? '–' : p + '%'; return '<td class="kp ' + tom(p) + '">' + (anel ? '<div class="ge-an" style="--p:' + (p || 0) + '"><b>' + t + '</b></div>' : '<b>' + t + '</b><i><u style="width:' + (p || 0) + '%"></u></i>') + '</td><td class="km">' + hm(m) + '</td>'; };
    const linha = (x, sb) => { const i = Object.fromEntries(x.l.map(q => [q.d, q])); return '<tr><th scope="row"><button type="button" class="ge-lk" data-ge="eq" data-v="' + x.r + '">' + curto(x.r) + '</button>' + (x.sup && x.sup !== sb ? '<small class="ge-sd" title="Supervisor desta equipe">' + esc(titulo(x.sup)) + '</small>' : '') + '</th>' + ds.map(d => cel(i[d], d)).join('') + fim(x.c, x.m) + '</tr>'; };
    const g = agrupa(T, x => x.b), corpo = Object.keys(g).sort().map(b => {
      const l = g[b], todas = l.flatMap(x => x.l), c = conta(todas), dia = agrupa(todas, x => x.d), ab = !fechadas.has(b);
      return '<tr class="gr"><th scope="rowgroup"><button type="button" data-ge="dobra" data-v="' + esc(b) + '" aria-expanded="' + ab + '">' + svg('<path d="M6 9l6 6 6-6"/>') + '<span>' + esc(titulo(b)) + '<small>' + esc(titulo(supM(l))) + '</small></span></button></th>' + ds.map(d => { const p = pctg(conta(dia[d] || [])); return '<td class="' + (d === DIA ? 'dia ' : '') + tom(p) + '"' + (p == null ? '' : ' ' + det('bd|' + b + '|' + d)) + '>' + (p == null ? '' : '<em>' + p + '%</em><s><u style="height:' + p + '%"></u></s>') + '</td>'; }).join('') + fim(c, media(c.hs), 1) + '</tr>' + (ab ? l.map(x => linha(x, supM(l))).join('') : '');
    }).join('');
    return '<div class="ge-tf">' + modos + '<div class="ge-lt"><span class="ok">até 08:30</span><span class="a2">fora do horário</span><span class="fal">falta</span><span class="ind">indisponível</span><span class="pla">PLA / folga</span><span class="nao">não iniciou</span><b class="ge-ml"><sup class="ge-mn">M</sup> horário de serviço manual</b></div>' + legP(80, 50, '% no horário') + '</div>' +
      (T.length ? '<div class="tw ge-mw' + (T.length * 32 + Object.keys(g).length * 56 > 900 && !fechadas.size ? ' alta' : '') + '"><table class="bk-t ge-tb" style="min-width:' + (296 + ds.length * 46) + 'px"><thead><tr>' + th('r', 'Equipe', 'q1') + ds.map(d => '<th class="' + (d === DIA ? 'dia' : '') + (diaSem(d) === 0 ? ' dom' : '') + '">' + (R.dias.includes(d) ? '<button type="button" data-ge="dia" data-v="' + d + '" aria-label="Ver o resumo de ' + dSem(d) + '"><b>' + dd(d) + '</b>' + SEM[diaSem(d)] + '</button>' : '<span><b>' + dd(d) + '</b>' + SEM[diaSem(d)] + '</span>') + '</th>').join('') + th('p', 'No horário', 'kp') + th('m', 'Média', 'km') + '</tr></thead><tbody>' + corpo + '</tbody></table></div>' : '<div class="empty">Nenhuma equipe prevista com os filtros atuais.</div>') +
      (R.dias.length && F.de < ds[0] ? '<p class="ge-nt">A tabela mostra os últimos ' + ds.length + ' dias do período.' + (exp || foto ? '' : ' Use Expandir para ver mais.') + ' O percentual e a média são do período inteiro.</p>' : '');
  }
  /* ---------- previstas no dia que ainda não têm a 1ª atividade: saem daqui sozinhas quando o registro entra no SIGA ---------- */
  const navDia = () => { const i = R.dias.indexOf(DIA); return '<button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i - 1] || '') + '"' + (i > 0 ? '' : ' disabled') + ' aria-label="Dia anterior">‹</button><b class="ge-dia">' + dataBR(DIA) + '<small>' + SEM[diaSem(DIA)] + '</small></b><button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i + 1] || '') + '"' + (i >= 0 && i < R.dias.length - 1 ? '' : ' disabled') + ' aria-label="Próximo dia">›</button>'; };
  const semInicio = L => L.filter(x => x.d === DIA && x.prev && x.fs == null).sort((a, b) => (a.st === 'IND') - (b.st === 'IND') || a.b.localeCompare(b.b) || a.r.localeCompare(b.r));
  const sitNI = x => x.st === 'IND' ? (x.oc.g === 'FALTA' ? 'Falta: ' : 'Indisponível: ') + x.oc.m : x.st === 'PI' ? 'Só pré-inspeção no SIGA' : x.st === 'OUT' ? 'Só outro serviço no SIGA' : x.chk != null ? 'Fez o checklist às ' + hm(x.chk) : 'Sem nenhum registro no SIGA';
  /* a espera vai até a hora do último envio do SIGA: depois disso a equipe pode ter começado e o site ainda não sabe */
  const envioNI = () => { const em = DIAS[DIA] && DIAS[DIA].em; if (DIA !== hoje() || !em) return null; const p = new Date(em), z = { timeZone: 'America/Sao_Paulo' }; if (p.toLocaleDateString('en-CA', z) !== DIA) return null; const [h, m] = p.toLocaleTimeString('en-GB', Object.assign({ hour: '2-digit', minute: '2-digit' }, z)).split(':'); return +h * 60 + +m; };
  function aguardando(L) {
    const N = semInicio(L), C = N.filter(x => x.st !== 'IND'), pv = L.filter(x => x.d === DIA && x.prev).length, ref = envioNI(), esp = ref == null ? null : ref - META, hj = hoje(), g = agrupa(C, x => x.b);
    const card = x => '<button type="button" class="ni-c' + (x.st === 'IND' ? ' jus' : '') + '" ' + det('ed|' + x.r + '|' + x.d) + '><span class="ni-s"><i></i>Não iniciou' + (x.st === 'IND' ? ' · justificada' : '') + '</span><b>' + x.r + '</b><small>' + esc(titulo(x.b)) + (x.sup ? ' · ' + esc(titulo(x.sup)) : '') + '</small><span class="ni-h"><span>Previsto até <b>' + hm(META) + '</b></span>' + (esp == null || x.st === 'IND' ? '' : esp > 0 ? '<span>Espera <b>' + dur(esp) + '</b></span>' : '<span>ainda no prazo</span>') + '</span><em>' + esc(sitNI(x)) + '</em></button>';
    return '<div class="dcard ni">' + cab('rel', Q_NI, 'Equipes previstas em ' + dSem(DIA) + ' sem a 1ª atividade no SIGA · clique na equipe para ver o dia', (C.length && !foto ? '<button type="button" class="btn sm" data-ge="cobra">Copiar lista para cobrar</button>' : '') + '<span class="ge-sp"></span><span class="ni-d">' + navDia() + '</span>') +
      (ULT < hj && DIA === ULT && diaSem(hj) ? '<p class="ni-a">O SIGA de hoje (' + dSem(hj) + ') ainda não foi enviado. Estas são as equipes do último dia enviado.</p>' : '') +
      '<div class="ge-plc"><span><b>' + num(C.length) + '</b>para cobrar</span>' + (N.length > C.length ? '<span><b>' + num(N.length - C.length) + '</b>com falta ou parada registrada</span>' : '') + '<span><b>' + num(pv) + '</b>previstas no dia</span>' + (ref != null ? '<em class="ge-nt">Situação do SIGA enviado às ' + hm(ref) + '</em>' : '') + '</div>' +
      (C.length && Object.keys(g).length > 1 ? '<p class="ge-nt ni-b">' + Object.entries(g).sort((a, b) => b[1].length - a[1].length).map(x => esc(titulo(x[0])) + ' <b>' + x[1].length + '</b>').join(' · ') + '</p>' : '') +
      (N.length ? '<div class="ni-g">' + N.map(card).join('') + '</div>' : '<div class="empty">' + (pv ? 'Todas as equipes previstas já iniciaram a 1ª atividade.' : 'Nenhuma equipe prevista neste dia.') + '</div>') + '</div>';
  }
  async function copiaNI() {
    const C = semInicio(R.L).filter(x => x.st !== 'IND'), g = agrupa(C, x => x.b), ref = envioNI(), t = '*Equipes sem a 1ª atividade* · ' + dSem(DIA) + (ref == null ? '' : ' · SIGA das ' + hm(ref)) + '\n' + Object.keys(g).sort().map(b => '\n*' + titulo(b) + '*\n' + g[b].map(x => '• ' + x.r + ': ' + sitNI(x)).join('\n')).join('\n');
    try { await navigator.clipboard.writeText(t); toast('Lista copiada. Cole no grupo com Ctrl+V.'); } catch (e) { toast('Não foi possível copiar neste navegador.'); }
  }
  function kaizen(L) {
    const c = conta(L), cd = conta(L.filter(x => x.d === DIA)), hs = c.hs.slice().sort((a, b) => a - b), med = hs.length ? hs[Math.floor(hs.length / 2)] : null, i = R.dias.indexOf(DIA), p = c.ini ? c.ok / c.ini : 0, env = DIAS[DIA] && DIAS[DIA].em;
    const atr = c.hs.length ? Math.round(media(c.hs)) - META : 0;
    return '<div class="gcs k">' +
      cart('h', 'No horário até 08:30', '<div class="gc-mw">' + medidor(p) + '<strong>' + perc(c.ok, c.ini) + '</strong></div><div class="gc-2"><span><b>' + num(c.ok) + '</b>no horário</span><span><b>' + num(c.atr) + '</b>atrasadas</span></div>', 'tudo|') +
      cart('', 'Horário médio', '<div class="gc-rw">' + relogio(media(c.hs)) + '<div><strong>' + hm(media(c.hs)) + '</strong><em class="' + (atr > 0 ? 'ruim' : 'bom') + '">' + (!c.hs.length ? 'sem saídas' : atr > 0 ? mq('color-mix(in srgb,' + COR.atr + ' 22%,transparent)') + atr + ' min após a meta' : atr < 0 ? -atr + ' min antes da meta' : 'na meta') + '</em></div></div>' + par('Metade saiu até', hm(med)) + par('Saíram depois das 10:00', num(c.hs.filter(x => x > 600).length)), 'tudo|') +
      cart('', 'Das previstas ao horário', '<div class="gc-ds">' + degrau('Previstas', c.prev, c.prev, 'var(--soft)', '') + degrau('Iniciaram', c.ini, c.prev, 'var(--accent)', perc(c.ini, c.prev)) + degrau('No horário', c.ok, c.prev, COR.ok, perc(c.ok, c.prev)) + '</div>', 'tudo|') +
      cart('', 'Não iniciaram', '<div class="gc-n"><strong>' + num(c.nao) + '</strong><span>' + perc(c.nao, c.prev) + ' das previstas</span></div><div class="gc-f">' + [[c.ind, COR.ind], [c.out, COR.nao], [c.sem, COR.atr]].map(x => x[0] ? '<i style="flex:' + x[0] + ';background:' + x[1] + '"></i>' : '').join('') + '</div>' + par('Falta ou indisponibilidade', num(c.ind), COR.ind) + par('Só outros serviços ou pré-inspeção', num(c.out), COR.nao) + par('Sem registro no SIGA', num(c.sem), COR.atr), 'nao|') + '</div>' +
      (modoT === 'rank' ? '<div class="dcard ge-dest">' + cab('band', 'Ranking de pontualidade', dSem(F.de) + ' a ' + dSem(F.ate) + ' · clique para ver o histórico', '<button type="button" class="btn sm" data-ge="xk">' + svg(IC.dow) + 'Excel</button>') + tabelaK(L) + '</div>' :
      '<div class="dcard ge-dest">' + cab('rel', 'Horário da 1ª atividade', 'Cada equipe em cada dia · clique na equipe para ver o histórico ou no dia para ver o resumo', '<button type="button" class="btn sm" data-ge="xk">' + svg(IC.dow) + 'Excel</button><span class="ge-sp"></span><button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i - 1] || '') + '"' + (i > 0 ? '' : ' disabled') + ' aria-label="Dia anterior">‹</button><b class="ge-dia">' + dataBR(DIA) + '<small>' + SEM[diaSem(DIA)] + '</small></b><button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i + 1] || '') + '"' + (i >= 0 && i < R.dias.length - 1 ? '' : ' disabled') + ' aria-label="Próximo dia">›</button>') +
      '<div class="ge-plc"><span><b>' + cd.prev + '</b>previstas</span><span><b>' + cd.ini + '</b>iniciaram</span><span style="--c:' + COR.ok + '"><i class="ge-mp" style="background:' + COR.ok + '"></i><b>' + cd.ok + '</b>no horário</span><span style="--c:' + COR.atr + '"><i class="ge-mp" style="background:' + COR.atr + '"></i><b>' + cd.atr + '</b>atrasadas</span><span style="--c:' + COR.nao + '"><i class="ge-mp vz"></i><b>' + cd.nao + '</b>não iniciaram</span>' + (DIA === hoje() ? '<em class="ge-nt">Dia em andamento' + (env ? ', SIGA enviado em ' + new Date(env).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '</em>' : '') + '</div>' + pontosDia(L) + fatosDiaK(L) + tabelaK(L) + '</div>') + aguardando(L) +
      '<div class="dcard">' + cab('mapa', 'Ritmo do período', 'Percentual das saídas até 08:30 · embaixo, equipes que iniciaram / previstas · clique no dia para ver detalhes') + ondaK(L) + fatosRitmo(L) + '</div>' +
      '<div class="ge-g2"><div class="dcard">' + cab('mapa', 'Por base', 'Saídas no horário e horário médio · clique para ver detalhes', legOA()) + barrasK(L, x => x.b, 'base') + fatosGrupoK(L, x => x.b, 'base') + '</div><div class="dcard">' + cab('pes', 'Por supervisor', 'Saídas no horário e horário médio · clique para ver detalhes', legOA()) + barrasK(L, x => x.sup, 'sup') + fatosGrupoK(L, x => x.sup, 'sup') + '</div></div>' +
      comoCalc(['<b>1ª atividade:</b> primeira fiscalização concluída ou iniciada no SIGA, entre 05:00 e 23:00, ou o primeiro serviço manual, o que começar antes. Checklist, pré-inspeção, almoço e retorno à base não contam.', '<b>No horário:</b> 1ª atividade até 08:30.', '<b>Equipe prevista:</b> trabalhou nos últimos ' + JANELA + ' dias. Em sábado, domingo e feriado, só conta quem trabalhou ou teve falta ou parada registrada.', '<b>Não iniciou:</b> equipe prevista sem 1ª atividade válida no SIGA. Não entra no horário médio nem no percentual no horário, e sai da lista quando o registro aparece.']);
  }

  /* ================= INDISPONIBILIDADE ================= */
  function espelho(L) {
    const { modo, P } = pontos(L), ma = Math.max(1, ...P.map(p => p.c.falta)), mb = Math.max(1, ...P.map(p => p.c.indisp)), px = 170 / (ma + mb); if (!P.length) return '<div class="empty">Sem dados no período.</div>';
    return '<div class="tw"><div class="ge-esp" style="min-width:' + P.length * 42 + 'px;--a:' + (ma * px + 22) + 'px;--b:' + (mb * px + 22) + 'px">' + P.map(p => '<button type="button" class="ge-ec' + (p.k === filtroD ? ' on' : '') + '"' + ' ' + det('per|' + p.k) + ' aria-label="' + rotD(p) + ': ' + p.c.falta + ' faltas e ' + p.c.indisp + ' indisponíveis"><span class="ge-e1">' + (p.c.falta ? '<b>' + p.c.falta + '</b><i style="height:' + p.c.falta * px + 'px;background:' + COR.falta + '"></i>' : '') + '</span><em>' + p.rot + '<small>' + p.sub + '</small></em><span class="ge-e2">' + (p.c.indisp ? '<i style="height:' + p.c.indisp * px + 'px;background:' + COR.ind + '"></i><b>' + p.c.indisp + '</b>' : '') + '</span></button>').join('') + '</div></div>';
  }
  function motivos(O) {
    const g = agrupa(O.filter(x => x.perdeu), x => x.oc.m), E = Object.entries(g).map(([m, l]) => ({ m, n: l.length, g: l[0].oc.g, eq: new Set(l.map(x => x.r)).size, bs: Object.entries(agrupa(l, x => x.b)).sort((a, b) => b[1].length - a[1].length)[0][0] })).sort((a, b) => b.n - a.n), mx = Math.max(1, ...E.map(x => x.n)), t = E.reduce((a, x) => a + x.n, 0);
    return E.length ? '<div class="ge-bs">' + E.map(x => '<button type="button" class="ge-br mo" ' + det('mot|' + x.m) + '><span>' + esc(x.m) + '<small class="ge-sb">' + pl(x.eq, 'equipe', 'equipes') + (x.eq > 1 ? ', mais em ' : ', em ') + esc(titulo(x.bs)) + '</small></span>' + (mx <= 40 ? '<span class="ge-blc" style="--n:' + mx + '">' + ('<i style="background:' + (x.g === 'FALTA' ? COR.falta : COR.ind) + '"></i>').repeat(x.n) + '</span>' : '<span class="ge-tr"><i style="width:' + x.n / mx * 100 + '%;background:' + (x.g === 'FALTA' ? COR.falta : COR.ind) + '"></i></span>') + '<b>' + num(x.n) + '</b><small>' + perc(x.n, t) + '</small></button>').join('') + '</div>' : '<div class="empty">Nenhuma falta ou parada de dia inteiro no período.</div>';
  }
  function impacto(L) {
    const E = Object.entries(agrupa(L, x => x.b)).map(([b, l]) => ({ b, c: conta(l), mo: Object.entries(agrupa(l.filter(x => x.perdeu), x => x.oc.m)).sort((a, q) => q[1].length - a[1].length)[0] })).filter(x => x.c.prev).sort((a, b) => b.c.ind / b.c.prev - a.c.ind / a.c.prev), mx = Math.max(.01, ...E.map(x => (x.c.falta + x.c.indisp) / x.c.prev));
    return '<div class="ge-imp">' + E.map(x => '<button type="button" ' + det('base|' + x.b) + '><b>' + esc(titulo(x.b)) + '</b><strong>' + perc(x.c.falta + x.c.indisp, x.c.prev) + '</strong><span class="ge-tr"><i style="width:' + x.c.falta / x.c.prev / mx * 100 + '%;background:' + COR.falta + '"></i><i style="width:' + x.c.indisp / x.c.prev / mx * 100 + '%;background:' + COR.ind + '"></i></span><small>' + pl(x.c.falta, 'falta', 'faltas') + ' · ' + pl(x.c.indisp, 'indisponível', 'indisponíveis') + ' em ' + num(x.c.prev) + ' previstas</small>' + (x.mo ? '<small>Principal: ' + esc(x.mo[0]) + ' (' + x.mo[1].length + ')</small>' : '') + '</button>').join('') + '</div>';
  }
  function trilha(L) {
    const ds = R.dias.slice(-nDias(Q_TRI)), lg = ds.length > 31, T = Object.entries(agrupa(L, x => x.r)).map(([r, l]) => ({ r, l, c: conta(l) })).filter(x => x.c.falta + x.c.indisp).sort((a, b) => b.c.falta + b.c.indisp - a.c.falta - a.c.indisp || a.r.localeCompare(b.r)).slice(0, inteiro(Q_TRI) ? 99 : 12);
    if (!T.length) return '<div class="empty">Nenhuma equipe com ocorrência de dia inteiro.</div>';
    return '<div class="tw"><div class="ge-tl" style="--n:' + ds.length + ';min-width:' + (190 + ds.length * (lg ? 38 : 28)) + 'px"><span></span>' + ds.map(d => '<em>' + d.slice(8) + (lg ? '/' + d.slice(5, 7) : '') + '<small>' + SEM[diaSem(d)] + '</small></em>').join('') + '<em>dias</em>' + T.map(x => { const i = Object.fromEntries(x.l.map(q => [q.d, q])); return '<button type="button" class="ge-lk" data-ge="eq" data-v="' + x.r + '">' + x.r + '</button>' + ds.map(d => { const q = i[d], c = !q ? '' : q.perdeu ? (q.oc.g === 'FALTA' ? COR.falta : COR.ind) : q.st === 'PLA' ? COR.pla : q.serv ? 'var(--line)' : ''; return '<i' + ' class="cl" ' + det('ed|' + x.r + '|' + d) + ' style="background:' + (c || 'transparent') + '" title="' + dSem(d) + (q && q.oc ? ' · ' + esc(q.oc.m) : q && q.serv ? ' · trabalhou' : q && q.fora ? ' · parada que não entra no filtro' : ' · sem serviço') + '"></i>'; }).join('') + '<b>' + (x.c.falta + x.c.indisp) + '</b>'; }).join('') + '</div></div>';
  }
  const ORIG = { M: 'Registro manual', P: 'Planilha', S: 'SIGA' };
  const tipoOc = x => x.perdeu ? GRUPOS[x.oc.g] : x.oc.g === 'PLA' ? GRUPOS.PLA : x.oc.g === 'PROD' ? 'Trabalhou' : 'Parcial (' + (x.oc.g === 'FALTA' ? 'falta' : 'indisp.') + ')';
  function listaOc(O) {
    const q = limpo(busca);
    return O.filter(x => (!filtroG || (filtroG === 'PARC' ? !x.perdeu && x.serv && x.oc.g !== 'PROD' && x.oc.g !== 'PLA' : filtroG === 'PLA' ? x.oc.g === 'PLA' : x.perdeu && (x.oc.g === filtroG || x.oc.m === filtroG))) && (!filtroD || x.d === filtroD) && (!q || limpo([x.r, x.b, x.sup, x.oc.t, x.oc.m, x.oc.man.map(m => m.c).join(' ')].join(' ')).includes(q))).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.r.localeCompare(b.r));
  }
  /* cartão de ocorrência: pequeno mostra situação, equipe, motivo e base; ao clicar, amplia com responsável e números */
  const iniciais = n => { const p = limpo(n).split(' ').filter(Boolean); return p.length ? p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '') : '–'; };
  function cartaoOc(x, ed) {
    const tp = x.perdeu ? x.oc.g : x.oc.g === 'PLA' ? 'PLA' : 'PARC', cor = { FALTA: COR.falta, IND: COR.ind, PLA: COR.pla, PARC: COR.nao }[tp], nomes = x.oc.man.map(m => esc(titulo(m.c))).filter(Boolean).join(', '), dias = R.L.filter(y => y.r === x.r && y.perdeu).length;
    const quad = (v, t, c) => '<div class="' + c + '"><b>' + v + '</b><span>' + t + '</span></div>', li = (a, b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>';
    return '<details class="ge-o" style="--c:' + cor + '"><summary><span class="ge-oe">' + (tp === 'PARC' ? x.oc.g === 'PROD' ? 'Trabalhou' : 'Parcial' : { FALTA: 'Falta', IND: 'Indisponível', PLA: 'PLA / folga' }[tp]) + '</span>' + svg('<path d="M6 9l6 6 6-6"/>') + '<b>' + curto(x.r) + '</b><span class="ge-om">' + esc(x.oc.m) + '</span><small>' + esc(titulo(x.b)) + '</small></summary><div class="ge-ob">' +
      (x.oc.t && !limpo(x.oc.m).includes(limpo(x.oc.t).replace(/\.$/, '')) ? '<p>' + esc(x.oc.t) + '</p>' : '') +
      '<div class="ge-or"><i aria-hidden="true">' + esc(iniciais(x.sup)) + '</i><div><span>Supervisor</span><b>' + (esc(titulo(x.sup)) || 'não informado') + '</b></div><em>' + dataBR(x.d).slice(0, 5) + ' ' + SEM[diaSem(x.d)] + '</em></div>' +
      '<div class="ge-oq">' + quad(x.fs == null ? '–' : hm(x.fs), '1ª fiscalização', x.fs == null ? 'n' : x.fs <= META ? 'v' : 'r') + quad(num(x.serv), x.serv === 1 ? 'serviço no dia' : 'serviços no dia', x.serv ? 'v' : 'n') + quad(num(dias), dias === 1 ? 'dia perdido no período' : 'dias perdidos no período', dias ? 'r' : 'n') + '</div>' +
      '<dl>' + li('Coordenador', esc(titulo(x.coo)) || '–') + li('Colaborador', nomes || 'não informado') + li('Origem', ORIG[x.oc.o] + (x.oc.o !== 'S' && x.oc.siga ? ', também no SIGA' : '')) + '</dl><div class="ge-oa"><button type="button" class="btn primary" data-ge="eq" data-v="' + x.r + '">Ver histórico da equipe</button>' + (ed ? '<button type="button" class="btn" data-ge="edita" data-v="' + x.r + '|' + x.d + '">' + (x.oc.o === 'M' ? 'Editar' : 'Corrigir') + '</button>' : '') + '</div></div></details>';
  }
  function tabelaOc(O) {
    const T = listaOc(O), ed = podeEditar(), lim = Math.max(limite, inteiro(Q_HIST) ? 120 : 0);
    return '<div class="ge-fb2"><div class="seg sm" role="group" aria-label="Tipo">' + [['', 'Todas'], ['FALTA', 'Faltas'], ['IND', 'Indisponíveis'], ['PARC', 'Parciais'], ['PLA', 'PLA / folga']].map(x => '<button type="button" data-ge="fg" data-v="' + x[0] + '" aria-pressed="' + (filtroG === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' +
      (GR_DE[filtroG] && filtroG !== 'PLA' ? '<button type="button" class="chipf" data-ge="fg" data-v="">' + esc(filtroG) + ' ✕</button>' : '') + (filtroD ? '<button type="button" class="chipf" data-ge="fd" data-v="">' + dSem(filtroD) + ' ✕</button>' : '') +
      '<input type="search" id="ge-q" placeholder="Buscar equipe, motivo ou colaborador" aria-label="Buscar ocorrência" value="' + esc(busca) + '"><span class="ge-nt">' + pl(T.length, 'ocorrência', 'ocorrências') + '</span></div>' +
      (T.length ? Object.entries(agrupa(T.slice(0, lim), x => x.d)).sort((a, b) => a[0] < b[0] ? 1 : -1).map(([d, l]) => '<div class="ge-od2"><h5>' + dataBR(d) + ' <span>' + SEM[diaSem(d)] + ' · ' + pl(T.filter(x => x.d === d).length, 'ocorrência', 'ocorrências') + '</span></h5><div class="ge-os">' + l.map(x => cartaoOc(x, ed)).join('') + '</div></div>').join('') + (T.length > lim ? foto ? '<p class="ge-nt">Mostrando as ' + lim + ' mais recentes de ' + num(T.length) + '.</p>' : '<button type="button" class="btn" data-ge="mais">Mostrar mais ' + Math.min(100, T.length - lim) + '</button>' : '') : '<div class="empty">Nenhuma ocorrência com esses filtros.</div>');
  }
  function conferir(L) {
    const S = L.filter(x => x.st === 'SEM'), D = L.filter(x => x.oc && x.oc.div), T = L.filter(x => x.oc && x.oc.o === 'P' && x.serv && (x.oc.g === 'FALTA' || x.oc.g === 'IND')), n = S.length + D.length + T.length, ed = podeEditar();
    if (!n) return '';
    const b = (t, l, f) => l.length ? '<div><h5>' + t + ' <span>' + num(l.length) + '</span></h5>' + l.slice().reverse().slice(0, 30).map(x => '<div class="ge-cf"><b>' + dCurto(x.d) + ' · ' + x.r + '</b><span>' + f(x) + '</span>' + (ed ? '<button type="button" class="btn sm" data-ge="edita" data-v="' + x.r + '|' + x.d + '">Registrar</button>' : '') + '</div>').join('') + (l.length > 30 ? '<p class="ge-nt">e mais ' + num(l.length - 30) + '. Reduza o período para ver.</p>' : '') + '</div>' : '';
    return '<div class="dcard">' + cab('al', 'Para conferir', 'Estes casos não são somados como falta automaticamente', '<button type="button" class="btn sm" data-ge="conf" aria-expanded="' + confAberto + '">' + (confAberto ? 'Recolher' : 'Ver ' + num(n)) + '</button>') + (confAberto ? '<div class="ge-cg">' + b('Sem serviço e sem justificativa', S, x => 'prevista, sem nada no SIGA') + b('Motivo diferente entre planilha e SIGA', D, x => 'planilha: ' + esc(x.oc.m) + ' · SIGA: ' + esc(x.oc.div)) + b('Planilha diz parada, mas houve serviço', T, x => esc(x.oc.m) + ' · ' + pl(x.serv, 'serviço', 'serviços') + (nMan(x) ? ', ' + pl(nMan(x), 'manual', 'manuais') : ' no SIGA')) + '</div>' : '') + '</div>';
  }
  function indisp(L) {
    const c = conta(L), O = L.filter(x => x.oc), parc = O.filter(x => !x.perdeu && x.serv && (x.oc.g === 'FALTA' || x.oc.g === 'IND')).length, col = fisF().length;
    const id = new Set(), comNome = O.filter(x => x.oc.man.filter(m => { if (m.c) id.add(m.ch || m.c); return m.c; }).length).length, per = c.falta + c.indisp, pla = O.filter(x => x.oc.g === 'PLA').length, cq = c.prev ? Math.round(per / c.prev * 100) : 0, cf = per ? Math.round(cq * c.falta / per) : 0, ci = cq - cf, planilha = Object.values(JUST).map(d => d.arqEm).filter(Boolean).sort().pop();
    return (podeEditar() ? '<div class="ge-ac"><button type="button" class="btn primary" data-ge="lanca">' + svg(IC.cal) + 'Lançar falta ou ocorrência</button>' + (X.ehAdm() ? '<button type="button" class="btn" data-ge="importa" title="Só para o histórico. As faltas novas são lançadas aqui no site">' + svg(IC.up) + 'Enviar planilha de faltas (histórico)</button><input type="file" id="ge-arq" accept=".xlsx,.xlsm,.xls" hidden>' : '') + '<span class="ge-nt" id="ge-msg">' + (planilha ? 'Histórico da planilha enviado em ' + new Date(planilha).toLocaleString('pt-BR') : 'Mostrando o que está no SIGA e o que foi lançado aqui.') + '</span></div>' : '') +
      '<div class="gcs i">' +
      cart('h', 'Indisponibilidade total', '<div class="gc-cw"><div class="gc-c" aria-hidden="true">' + Array.from({ length: 100 }, (_, i) => '<i' + (i < cf ? ' class="f"' : i < cf + ci ? ' class="d"' : '') + '></i>').join('') + '</div><div><strong>' + perc(per, c.prev) + '</strong><p>' + num(per) + ' de ' + num(c.prev) + ' dias de equipe previstos</p><p class="gc-lg"><span><i class="f"></i>falta</span><span><i class="d"></i>indisponível</span></p></div></div>', 'tudo|') +
      cart('', 'Faltas e indisponíveis', '<div class="gc-v"><span><strong style="color:var(--nao)">' + num(c.falta) + '</strong>' + (c.falta === 1 ? 'falta' : 'faltas') + '<small>' + mq(COR.falta) + perc(c.falta, c.prev) + '</small></span><span><strong style="color:var(--par)">' + num(c.indisp) + '</strong>' + (c.indisp === 1 ? 'indisponível' : 'indisponíveis') + '<small>' + mq(COR.ind) + perc(c.indisp, c.prev) + '</small></span></div><div class="gc-f">' + (c.falta ? '<i style="flex:' + c.falta + ';background:' + COR.falta + '"></i>' : '') + (c.indisp ? '<i style="flex:' + c.indisp + ';background:' + COR.ind + '"></i>' : '') + '</div>' + par('Equipes com falta', num(new Set(O.filter(x => x.perdeu && x.oc.g === 'FALTA').map(x => x.r)).size)), 'tudo|') +
      cart('', 'Fora da conta', '<div class="gc-b"><span style="--c:' + COR.ind + '"><strong>' + num(parc) + '</strong></span><p><b>Paradas parciais</b>A equipe trabalhou em parte do dia</p></div><div class="gc-b"><span style="--c:' + COR.pla + '"><strong>' + num(pla) + '</strong></span><p><b>PLA e folga</b>Não entram no percentual</p></div>', 'fora|') +
      cart('', 'Colaboradores', '<div class="gc-n"><strong>' + num(col) + '</strong><span>na fiscalização' + (F.eq ? '<br>(sem cadastro por equipe)' : '') + '</span></div><div class="gc-f"><i style="flex:' + comNome + ';background:var(--accent)"></i><i style="flex:' + Math.max(0, O.length - comNome) + ';background:color-mix(in srgb,var(--fg) 14%,var(--surface))"></i></div>' + par('Ocorrências com nome', num(comNome), 'var(--accent)') + par('Ocorrências sem nome', num(O.length - comNome), 'color-mix(in srgb,var(--fg) 14%,var(--surface))') + par('Pessoas identificadas', num(id.size)), 'col|') + '</div>' +
      '<div class="dcard ge-dest">' + cab('mapa', 'Faltas e indisponibilidade no período', 'Equipes paradas o dia inteiro · clique no dia para ver detalhes', leg([[COR.falta, 'Faltas (acima)'], [COR.ind, 'Indisponíveis (abaixo)']])) + espelho(L) + fatosPerdas(L) + '</div>' +
      '<div class="ge-g2"><div class="dcard">' + cab('lista', 'Motivos', 'Cada bloco é um dia de equipe perdido · clique para ver detalhes', legFI()) + motivos(O) + fatosMotivos(O) + '</div><div class="dcard">' + cab('mapa', 'Impacto por base', 'Parte dos dias previstos que foi perdida · clique para ver detalhes', legFI()) + impacto(L) + '</div></div>' +
      '<div class="dcard">' + cab('cal', 'Equipes com mais dias perdidos', R.dias.length > nDias(Q_TRI) ? 'Quadros dos últimos ' + nDias(Q_TRI) + ' dias · total do período à direita · clique no quadro para ver o dia' : 'Cada quadro é um dia · clique para ver o que houve', leg([[COR.falta, 'Falta'], [COR.ind, 'Indisponível'], [COR.pla, 'PLA / folga'], ['var(--line)', 'Trabalhou'], ['', 'Sem serviço no dia', 'vz']])) + trilha(L) + fatosTrilha(L) + '</div>' +
      conferir(L) + '<div class="dcard" id="ge-hist">' + cab('lista', 'Histórico de ocorrências', 'Clique no cartão para ver os detalhes · cada equipe conta uma vez por dia', '<button type="button" class="btn sm" data-ge="xi">' + svg(IC.dow) + 'Excel</button>') + '<div id="ge-oc">' + tabelaOc(O) + '</div></div>' +
      comoCalc(['<b>Falta:</b> ausência sem outro motivo.', '<b>Indisponibilidade:</b> saúde, treinamento, medida disciplinar, exame, férias, veículo e sem serviço.', '<b>Parcial:</b> a equipe fez algum serviço no dia. Aparece no histórico, mas não soma no percentual.', '<b>Serviço manual:</b> conta como serviço feito, então o dia não é perdido.', '<b>Projeto PLA e folga:</b> ficam fora da conta.']);
  }

  /* ---------- tela ---------- */
  const podeEditar = () => X.ehAdm() || !!((window.FAROL_CONTA && window.FAROL_CONTA.sessao || {}).pode_campo); // administrador ou nível Equipes em Campo
  const VS = ['kaizen', 'indisp', 'aprov'];
  /* ---------- aproveitamento da jornada ----------
     Cada minuto do dia da equipe cai em uma parte só: F fiscalização, P pré-inspeção, O outro serviço, D deslocamento e preparo,
     C pré-inspeção acima de 1 h (a conferir: não conta como produzida nem como parada), A almoço, I parada registrada no SIGA, N parado sem registro, T sem registro no fim do dia (até fechar a jornada).
     A jornada vem do cadastro de prefixos (o mesmo da Disponibilidade): 8 h em dia útil e 4 h no sábado. */
  const AP = { F: ['Fiscalização', '#2a8f30'], P: ['Pré-inspeção', '#7cc47f'], O: ['Outros serviços', '#1f8a8a'], D: ['Deslocamento e preparo', '#2a78d6'], C: ['A conferir', '#d18a10'], I: ['Parada registrada', '#eb6834'], N: ['Parado sem registro', '#c8102e'], T: ['Sem registro no fim do dia', '#8a7f82'], A: ['Almoço', '#c9bfb4'] };
  const PI_MAX = 60; // definido pelo setor em 15/12/2026: o normal é de 1 a 10 min, raramente até 1 h
  const ORD = ['F', 'P', 'O', 'D', 'C', 'I', 'N', 'T'], ALM = 120, PREP = 10;
  const LONGO = { F: 120, C: 1, O: 120, D: 120 }; // lançamento acima disso vai para a lista "a conferir"
  const dur = m => { m = Math.round(m || 0); return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const jornada = (r, d) => { const p = (cad.prefixos || {})[r] || (cfgBase && cfgBase.prefixos && cfgBase.prefixos[r]), w = (diaSem(d) + 6) % 7; return p && p.j && Number.isFinite(p.j[w]) ? p.j[w] : w < 5 ? 480 : w === 5 ? 240 : 0; };
  /* tira dos vãos o que cai dentro de [a, b], até o limite de minutos, e lança em B com o tipo dado */
  function corta(V0, a, b, lim, tipo, B) {
    let t = 0; const o = [];
    for (const v of V0) {
      const i = Math.max(v[0], a), f = Math.min(v[1], b, i + lim - t);
      if (f <= i) { o.push(v); continue; }
      t += f - i; B.push([tipo, i, f]);
      if (i > v[0]) o.push([v[0], i, v[2]]);
      if (v[1] > f) o.push([f, v[1], v[2]]);
    }
    V0.splice(0, V0.length, ...o.sort((x, y) => x[0] - y[0])); return t;
  }
  function linhaDia(x) {
    const e = x.e, q = (e && e[9]) || [], S = q.filter(y => y[0] < 3); if (!S.length) return null;
    if (S.some(y => y[2] < y[1])) return { erro: 1 };
    const ind = (e[7] || []).filter(y => y[0] != null).map(y => [y[0], y[1] == null || y[1] < y[0] ? 1440 : y[1]]);
    const alm = q.filter(y => y[0] === 3).map(y => [y[1], y[2] < y[1] ? y[1] + ALM : y[2]]).filter(y => y[1] > y[0]).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0], ret = q.filter(y => y[0] === 4).map(y => y[1]);
    const ini = Math.min(S[0][1], e[6] == null ? 9e9 : e[6], ...ind.map(y => y[0])), B = [], V0 = []; let p = ini;
    for (const y of S) {
      const a = Math.max(p, y[1]), f = Math.max(a, y[2]), k = Math.max(p, a - y[3]);
      if (k > p) V0.push([p, k]);
      if (a > k) B.push(['D', k, a]);
      if (f > a) B.push([y[0] === 1 && (y[5] || f - a > PI_MAX) ? 'C' : 'FPO'[y[0]], a, f]);
      p = f;
    }
    const fim = Math.max(p, ...ret, alm ? alm[0] + Math.min(ALM, alm[1] - alm[0]) : 0); if (fim > p) V0.push([p, fim]);
    let a = alm ? corta(V0, alm[0], alm[1], ALM, 'A', B) : 0, pres = false;
    /* sem almoço lançado em dia cheio: o maior vão entre 11:00 e 15:00, até 2 h, é tratado como almoço */
    if (!alm && fim - ini > 360) {
      const m = V0.map(v => [Math.max(v[0], 660), Math.min(v[1], 900)]).sort((u, v) => v[1] - v[0] - u[1] + u[0])[0];
      if (m && m[1] - m[0] >= 30) { a = corta(V0, m[0], m[1], ALM, 'A', B); pres = true; }
    }
    const real = fim - ini - a, jor = x.d === hoje() || ehFeriado(x.d, x.b) ? 0 : jornada(x.r, x.d), base = Math.max(jor, real); if (!base) return null;
    if (jor > real) V0.push([fim, fim + jor - real, 1]);
    for (const y of ind) corta(V0, y[0], y[1], 1440, 'I', B);
    for (const v of V0) B.push([v[2] ? 'T' : v[1] - v[0] <= PREP ? 'D' : 'N', v[0], v[1]]);
    const m = { F: 0, P: 0, O: 0, D: 0, C: 0, I: 0, N: 0, T: 0, A: 0 }; for (const y of B) m[y[0]] += y[2] - y[1];
    return { B: B.sort((u, v) => u[1] - v[1]), m, base, jor, ini, fim, pres, nF: S.filter(y => y[0] === 0).length, long: B.filter(y => LONGO[y[0]] && y[2] - y[1] >= LONGO[y[0]]) };
  }
  function somaA(L) {
    const o = { n: 0, base: 0, nF: 0, m: { F: 0, P: 0, O: 0, D: 0, C: 0, I: 0, N: 0, T: 0, A: 0 } };
    for (const x of L) { const a = x.ap; if (!a || a.erro) continue; o.n++; o.base += a.base; o.nF += a.nF; for (const k in o.m) o.m[k] += a.m[k]; }
    o.pr = o.m.F + o.m.P + o.m.O; o.pa = o.m.I + o.m.N + o.m.T; o.p = o.base ? o.pr / o.base : null; return o;
  }
  /* dia enviado no próprio dia ainda está em andamento: fica fora */
  const DBR = new Map(), diaBR = em => { if (!DBR.has(em)) DBR.set(em, new Date(em).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })); return DBR.get(em); };
  function prepara(L) {
    for (const x of L) if (x.ap === undefined) { const D = DIAS[x.d], mesmo = D && D.em && diaBR(D.em) === x.d; x.ap = mesmo ? null : linhaDia(x); }
    return L.filter(x => x.ap && !x.ap.erro);
  }
  const barra = c => '<span class="ge-tr tx tp">' + ORD.filter(k => c.m[k] > 0).map(k => '<i style="width:' + c.m[k] / c.base * 100 + '%;background:' + AP[k][1] + '" title="' + AP[k][0] + ': ' + dur(c.m[k] / c.n) + ' por dia (' + Math.round(c.m[k] / c.base * 100) + '%)"><em' + (k === 'P' ? ' class="es"' : '') + '>' + dur(c.m[k] / c.n) + '</em></i>').join('') + '</span>';
  /* leitura simples do dia: serviços seguidos (com até 10 min entre eles) viram um bloco só de trabalho.
     W trabalhando, D em deslocamento, N parada (com ou sem registro), A almoço, T sem registro até fechar a jornada */
  const SIM = { W: 'Trabalhando', D: 'Deslocamento', N: 'Parada', C: 'A conferir', A: 'Almoço', T: 'Sem registro no fim do dia' };
  function blocosA(a) {
    const o = [];
    for (const y of a.B) {
      const s = 'FPO'.includes(y[0]), k = s ? 'W' : y[0] === 'I' ? 'N' : y[0], u = o[o.length - 1], d = y[2] - y[1];
      if (u && u.f === y[1] && (u.k === k || (u.k === 'W' && k === 'D' && d <= PREP))) { u.f = y[2]; if (s) { u.n++; u.s += d; u.L.push(y); } if (y[0] === 'I') u.reg = 1; continue; }
      /* preparo curto antes do serviço entra no bloco do serviço */
      if (u && u.f === y[1] && s && u.k === 'D' && u.f - u.i <= PREP) { u.k = 'W'; u.f = y[2]; u.n = 1; u.s = d; u.L = [y]; const t = o[o.length - 2]; if (t && t.k === 'W' && t.f === u.i) { t.f = u.f; t.n++; t.s += d; t.L.push(y); o.pop(); } continue; }
      o.push({ k, i: y[1], f: y[2], n: s ? 1 : 0, s: s ? d : 0, L: s ? [y] : [], reg: y[0] === 'I' ? 1 : 0 });
    }
    return o;
  }
  const txtB = (b, a) => SIM[b.k] + (b.k === 'N' ? (b.reg ? ' registrada no SIGA' : ' sem registro') : b.k === 'A' && a.pres ? ' (não lançado, estimado)' : '') + ' · ' + hm(b.i) + ' às ' + hm(b.f) + ' · ' + dur(b.f - b.i);
  const pistas = (a, h0, h1) => blocosA(a).map(b => {
    const i = Math.max(b.i, h0), f = Math.min(b.f, h1); if (f <= i) return '';
    return '<i class="b' + b.k + (b.reg ? ' rg' : '') + '" style="left:' + (i - h0) / (h1 - h0) * 100 + '%;width:' + (f - i) / (h1 - h0) * 100 + '%" title="' + txtB(b, a) + '"><em>' + dur(b.f - b.i) + '</em></i>';
  }).join('');
  const regua = (h0, h1) => { let o = ''; for (let h = h0; h <= h1; h += 60) o += '<span style="left:' + (h - h0) / (h1 - h0) * 100 + '%">' + h / 60 + 'h</span>'; return '<div class="ap-l ap-rg"><span></span><div>' + o + '</div><b class="ap-f"><span>Trabalhando</span><span>Parada</span><u>%</u></b></div>'; };
  const legS = '<div class="ap-lg">' + ['W', 'D', 'N', 'C', 'A', 'T'].map(k => '<span><i class="b' + k + '"></i>' + SIM[k] + '</span>').join('') + '<span><i class="bN rg"></i>Parada registrada no SIGA</span></div>';
  /* fecho da linha: tempo em serviço, tempo parado e aproveitamento (média por equipe quando soma várias) */
  const fecho = c => '<b class="ap-f"><span class="v" title="Fiscalização, pré-inspeção e outros serviços">' + dur(c.pr / c.n) + '<small>trabalhando</small></span><span class="r" title="Parada registrada, sem registro e fim do dia sem registro">' + dur(c.pa / c.n) + '<small>parada</small></span><u class="' + tomA(c.p) + '">' + Math.round(c.p * 100) + '%</u></b>';
  const linhaA = (x, h0, h1, tag, nome, sub, at) => { const c = somaA([x]); return '<' + tag + ' class="ap-l"' + (tag === 'button' ? ' type="button" ' + (at ? 'data-atd="' + x.d + '" title="Ver as atividades deste dia"' : 'data-ge="apeq" data-v="' + x.r + '"') : '') + '><span>' + nome + '<small>' + sub + '</small></span><div class="ap-t">' + pistas(x.ap, h0, h1) + '</div>' + fecho(c) + '</' + tag + '>'; };
  const tomA = p => (p = Math.round(p * 100)) >= 60 ? 'v' : p >= 40 ? 'm' : 'r', legA = () => leg(ORD.concat('A').map(k => ['', AP[k][0], 't' + k])), legB = () => leg(ORD.map(k => [AP[k][1], AP[k][0]]));
  const faixaH = X => [Math.min(420, ...X.map(x => Math.floor(x.ap.ini / 60) * 60)), Math.min(1380, Math.max(1080, ...X.map(x => Math.ceil(x.ap.fim / 60) * 60)))];
  /* ranking de aproveitamento, no mesmo desenho do ranking de pontualidade: do período ou só do dia escolhido */
  const modosA = () => '<div class="seg sm" role="group" aria-label="Organizar">' + [['base', 'Linha do dia'], ['rank', 'Ranking']].map(x => '<button type="button" data-ge="modoA" data-v="' + x[0] + '" aria-pressed="' + (modoA === x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
  function rankADados(L) {
    const bs = alvoL === 'b', so = perL === 'd', Y = so ? L.filter(x => x.d === DIA) : L, D = Object.entries(agrupa(Y, x => bs ? x.b : x.r)).map(([k, l]) => { const c = somaA(l); return { k, l, c, b: l[0].b, sup: supM(l), pv: l.filter(x => x.prev).length }; }).filter(x => x.c.n);
    const T = D.filter(x => so || x.c.n >= x.pv / 2).sort((a, b) => b.c.p - a.c.p || a.c.pa / a.c.n - b.c.pa / b.c.n || a.k.localeCompare(b.k)); return { T, fora: D.filter(x => !T.includes(x)).sort((a, b) => a.k.localeCompare(b.k)) };
  }
  function rankA(L) {
    const { T, fora } = rankADados(L), bs = alvoL === 'b', so = perL === 'd', ini = T.length >= 3 ? 3 : 0, cheio = todosR || inteiro(Q_LIN), nome = x => esc(bs ? titulo(x.k) : curto(x.k)), sub = x => esc(titulo(bs ? x.sup : x.b)), ac = x => bs ? det('base|' + x.k) : 'data-ge="apeq" data-v="' + x.k + '"', val = x => Math.round(x.c.p * 100) + '%', dias = x => bs ? pl(new Set(x.l.map(y => y.r)).size, 'equipe', 'equipes') : pl(x.c.n, 'dia', 'dias');
    const sg = (a, n, v, op) => '<div class="seg sm" role="group" aria-label="' + n + '">' + op.map(o => '<button type="button" data-ge="' + a + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
    const forma = x => { const g = agrupa(x.l, y => y.d); return '<span class="rk-fo">' + Object.keys(g).sort().slice(-8).map(d => { const c = somaA(g[d]); return '<i class="' + (c.n ? tomA(c.p) : 'n') + '" title="' + dSem(d) + ' · ' + (c.n ? Math.round(c.p * 100) + '% de aproveitamento' : 'sem serviço') + '"></i>'; }).join('') + '</span>'; };
    const pod = (x, i) => '<button type="button" class="rk-p p' + (i + 1) + '" ' + ac(x) + '><span class="rk-m">' + (i + 1) + 'º</span><b>' + nome(x) + '</b><small>' + sub(x) + '</small><strong>' + val(x) + '</strong><em>' + dur(x.c.pr / x.c.n) + ' produzidas</em>' + forma(x) + '<span class="rk-s">' + dur(x.c.pa / x.c.n) + ' paradas</span></button>';
    return sg('alvoL', 'Classificar', alvoL, [['r', 'Equipes'], ['b', 'Bases']]) + sg('perL', 'Dias do ranking', perL, [['p', 'Período todo'], ['d', 'Só este dia']]) + '<span class="ge-nt">' + num(T.length) + ' na classificação · ' + (so ? dSem(DIA) : dSem(F.de) + ' a ' + dSem(F.ate)) + '</span></div><div class="ge-lgs">' + legP(60, 40, 'Cor das bolinhas e barras: aproveitamento') + '</div>' +
      (!T.length ? '<div class="empty">Ninguém com serviço suficiente para classificar ' + (so ? 'neste dia' : 'neste período') + '.</div>' :
        (ini ? '<div class="rk-pod">' + [1, 0, 2].map(i => pod(T[i], i)).join('') + '</div>' : '') +
        (T.length > ini ? '<div class="rk-l" role="list"><div class="rk-r rk-h" aria-hidden="true"><span>Pos.</span><span>' + (bs ? 'Base' : 'Equipe') + '</span><span>Últimos dias</span><span>Aproveitamento</span><span>Produz.</span><span>Parada</span></div>' +
          T.slice(ini, cheio ? T.length : 10).map((x, i) => '<button type="button" role="listitem" class="rk-r" ' + ac(x) + '><span class="rk-n">' + (i + ini + 1) + '</span><span class="rk-e"><b>' + nome(x) + '</b><small>' + sub(x) + '</small></span><span class="rk-f">' + forma(x) + '<small>' + dias(x) + '</small></span><span class="rk-b ' + tomA(x.c.p) + '"><i><u style="width:' + x.c.p * 100 + '%"></u></i><b>' + val(x) + '</b></span><span class="rk-o">' + dur(x.c.pr / x.c.n) + '</span><span class="rk-o">' + dur(x.c.pa / x.c.n) + '</span></button>').join('') + '</div>' + (T.length > 10 && !inteiro(Q_LIN) ? '<button type="button" class="btn rk-t" data-ge="todosR" aria-expanded="' + todosR + '">' + (todosR ? 'Mostrar só os 10 primeiros' : 'Ver todos os ' + T.length) + '</button>' : '') : '')) +
      (fora.length ? '<div class="rk-x"><b>Fora da classificação</b> trabalharam em menos da metade dos dias previstos: ' + fora.map(x => '<button type="button" class="ge-chip" ' + ac(x) + '>' + nome(x) + ' <small>' + num(x.c.n) + ' de ' + num(x.pv) + ' dias</small></button>').join('') + '</div>' : '') +
      '<p class="ge-nt">Vence quem tem o maior aproveitamento da jornada; empate decide por menos tempo parado. Produzidas e paradas são a média por equipe por dia.</p>';
  }
  function linhaDoDia(X) {
    const D = X.filter(x => x.d === DIA); if (!D.length) return '<div class="empty">Nenhuma equipe com serviço neste dia.</div>';
    const [h0, h1] = faixaH(D), g = agrupa(D, x => x.b), lin = x => linhaA(x, h0, h1, 'button', curto(x.r), ordA === 'base' ? hm(x.ap.ini) + ' às ' + hm(x.ap.fim) : esc(titulo(x.b)));
    return '<div class="ge-mw' + (X.length > 24 ? ' alta' : '') + '"><div class="ap-g" style="--h:' + (h1 - h0) / 60 + '">' + regua(h0, h1) + (ordA === 'base' ? Object.keys(g).sort().map(b => { const c = somaA(g[b]); return '<div class="ap-b"><b>' + esc(titulo(b)) + '</b><span>' + pl(c.n, 'equipe', 'equipes') + (c.n > 1 ? ' · média por equipe' : '') + '</span>' + fecho(c) + '</div>' + g[b].sort((x, y) => x.r.localeCompare(y.r)).map(lin).join(''); }).join('') : D.map(x => [x, somaA([x])]).sort((a, b) => ordA === 'pa' ? b[1].pa - a[1].pa : b[1].p - a[1].p).map(x => lin(x[0])).join('')) + '</div></div>';
  }
  /* em cada meia hora do dia útil, o que as equipes estavam fazendo */
  function horas(X) {
    const D = X.filter(x => x.ap.jor >= 400); if (!D.length) return '<div class="empty">Sem dias úteis no período.</div>';
    const Q = [];
    for (let h = 450; h < 1080; h += 30) { const m = {}; let t = 0; for (const x of D) for (const y of x.ap.B) { const v = Math.min(y[2], h + 30) - Math.max(y[1], h); if (v > 0) { m[y[0]] = (m[y[0]] || 0) + v; t += v; } } Q.push({ h, m, t }); }
    const pr = q => q.t ? ((q.m.N || 0) + (q.m.I || 0) + (q.m.T || 0)) / q.t : 0, pior = Q.filter(q => q.h >= 510 && q.h < 1020).sort((a, b) => pr(b) - pr(a))[0];
    return '<div class="tw"><div class="ap-h" role="group" aria-label="O que as equipes fazem em cada meia hora">' + Q.map(q => '<div tabindex="0" role="button" ' + det('hora|' + q.h) + ' title="' + hm(q.h) + ' às ' + hm(q.h + 30) + '\n' + ORD.concat('A').filter(k => q.m[k]).map(k => AP[k][0] + ': ' + Math.round(q.m[k] / q.t * 100) + '%').join('\n') + '"><em>' + Math.round(pr(q) * 100) + '%</em><s>' + ['T', 'N', 'I', 'C', 'A', 'D', 'O', 'P', 'F'].filter(k => q.m[k]).map(k => '<i class="t' + k + '" style="height:' + q.m[k] / q.t * 100 + '%"></i>').join('') + '</s><small>' + (q.h % 60 ? '' : q.h / 60 + 'h') + '</small></div>').join('') + '</div></div>' + legA() + fatosHoras(Q) + '<p class="ge-nt">O número em cima é a parte do tempo parada. Antes das 08:30 é a espera pela primeira saída. Depois disso, o pior momento é das ' + hm(pior.h) + ' às ' + hm(pior.h + 30) + ', com ' + Math.round(pr(pior) * 100) + '% do tempo parado.</p>';
  }
  function porAlvo(X) {
    const E = Object.entries(agrupa(X.filter(x => x[alvoA]), x => x[alvoA])).map(([k, l]) => ({ k, c: somaA(l) })).sort((a, b) => b.c.p - a.c.p), eq = alvoA === 'r';
    return '<div class="ge-bs">' + E.slice(0, todosA || inteiro(Q_QUEM) ? E.length : 10).map((x, i) => '<button type="button" class="ge-br ap-r" ' + (eq ? 'data-ge="apeq"' : '') + (eq ? ' data-v="' + esc(x.k) + '"' : det((alvoA === 'b' ? 'base' : 'sup') + '|' + x.k)) + '><em>' + (i + 1) + '</em><span>' + esc(eq ? curto(x.k) : titulo(x.k)) + '</span>' + barra(x.c) + '<b class="' + tomA(x.c.p) + '">' + Math.round(x.c.p * 100) + '%</b><small>' + dur(x.c.pr / x.c.n) + ' produzidas</small><small>' + dur(x.c.pa / x.c.n) + ' paradas</small></button>').join('') + '</div>' + (E.length > 10 && !inteiro(Q_QUEM) ? '<button type="button" class="btn rk-t" data-ge="todosA" aria-expanded="' + todosA + '">' + (todosA ? 'Mostrar só as 10 primeiras' : 'Ver todas as ' + E.length) + '</button>' : '');
  }
  const maiorA = (a, b) => b.f - b.i - a.f + a.i;
  function maiores(X) {
    const N = X.flatMap(x => x.ap.B.filter(y => (y[0] === 'N' || y[0] === 'I') && y[2] - y[1] >= 60).map(y => ({ x, k: y[0], i: y[1], f: y[2] }))).sort(maiorA), G = X.flatMap(x => x.ap.long.map(y => ({ x, k: y[0], i: y[1], f: y[2] }))).sort(maiorA), L = listaA === 'n' ? N : G;
    const Z = G.filter(q => q.k === 'C').reduce((t, q) => t + q.f - q.i, 0), c = somaA(X);
    const lim = Math.max(limA, exp === Q_MAI ? 60 : foto ? 30 : 0);
    return '<div class="seg sm ap-sg" role="group" aria-label="Mostrar">' + [['n', 'Paradas de 1h ou mais (' + num(N.length) + ')'], ['s', 'Lançamentos a conferir (' + num(G.length) + ')']].map(o => '<button type="button" data-ge="listaA" data-v="' + o[0] + '" aria-pressed="' + (listaA === o[0]) + '">' + o[1] + '</button>').join('') + '</div>' +
      (listaA === 's' && G.length ? '<p class="ge-nt">Pré-inspeção acima de 1h e fiscalização, outro serviço ou deslocamento de 2h ou mais: podem ter ficado abertos no SIGA por esquecimento.' + (Z ? ' As pré-inspeções desta lista somam ' + num(Math.round(Z / 60)) + 'h e não entram no aproveitamento. Se contassem, ele iria de ' + perc(c.pr, c.base) + ' para ' + perc(c.pr + Z, c.base) + '. Os outros lançamentos da lista continuam na conta.' : '') + '</p>' : '') +
      fatosMaiores(L) + (L.length ? '<div class="ap-p">' + L.slice(0, lim).map(q => '<button type="button" ' + edx(q.x) + ' style="--c:' + AP[q.k][1] + '"><strong>' + dur(q.f - q.i) + '</strong><span><b>' + curto(q.x.r) + '</b><small>' + esc(titulo(q.x.b)) + ' · ' + dSem(q.x.d) + '</small></span><span class="ap-q"><b>' + hm(q.i) + ' às ' + hm(q.f) + '</b><small>' + AP[q.k][0] + '</small></span></button>').join('') + '</div>' + (L.length > lim ? foto ? '<p class="ge-nt">Mostrando as ' + lim + ' maiores de ' + num(L.length) + '.</p>' : '<button type="button" class="btn rk-t" data-ge="maisA">Ver mais</button>' : '') : '<div class="empty">Nada neste período.</div>');
  }
  const fita = (c, K) => '<div class="gc-f">' + K.filter(k => c.m[k]).map(k => '<i style="flex:' + c.m[k] + ';background:' + AP[k][1] + '"></i>').join('') + '</div>';
  function aprov(L) {
    const X = prepara(L), c = somaA(X), err = L.filter(x => x.ap && x.ap.erro).length, pres = X.filter(x => x.ap.pres).length;
    if (!c.n) return '<div class="panel"><div class="empty">Nenhum serviço com horário neste período.</div></div>';
    const md = k => c.m[k] / c.n, i = R.dias.indexOf(DIA), cd = somaA(X.filter(x => x.d === DIA)), h = m => num(Math.round(m / 60)) + 'h', cheios = Math.round(c.p * 24);
    return '<div class="gcs a">' +
      cart('h', 'Aproveitamento da jornada', '<div class="ap-bt" aria-hidden="true">' + Array.from({ length: 24 }, (_, n) => '<i' + (n < cheios ? ' class="c"' : '') + '></i>').join('') + '</div><strong class="ap-n">' + perc(c.pr, c.base) + '</strong><p>' + dur(c.pr / c.n) + ' em serviço, de ' + dur(c.base / c.n) + ' de jornada, por equipe por dia</p>', 'tudo|') +
      cart('', 'Horas produzidas', '<div class="gc-n"><strong>' + h(c.pr) + '</strong><span>de ' + h(c.base) + ' de jornada</span></div>' + fita(c, ['F', 'P', 'O']) + ['F', 'P', 'O'].map(k => par(AP[k][0], h(c.m[k]), AP[k][1])).join('') + (c.m.C ? par('A conferir, fora da conta', h(c.m.C), AP.C[1]) : ''), 'tudo|') +
      cart('', 'Parado, por equipe por dia', '<div class="gc-n"><strong class="ruim">' + dur(c.pa / c.n) + '</strong><span>' + perc(c.pa, c.base) + '<br>da jornada</span></div>' + fita(c, ['N', 'T', 'I']) + [['N', 'Durante o dia, sem registro'], ['T', 'No fim do dia, sem registro'], ['I', 'Parada registrada']].map(k => par(k[1], dur(md(k[0])), AP[k[0]][1])).join(''), 'parte|N') +
      cart('', 'Ritmo de serviço', '<div class="gc-v"><span><strong>' + (c.nF / c.n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</strong>fiscalizações<small>por equipe por dia</small></span><span><strong>' + Math.round(c.nF ? c.m.F / c.nF : 0) + '</strong>minutos<small>em cada fiscalização</small></span></div>' + par('Deslocamento e preparo por dia', dur(md('D')), AP.D[1]), 'parte|F') + '</div>' +
      '<div class="dcard">' + cab('rel', 'O dia médio de uma equipe', 'Para onde vão as ' + dur(c.base / c.n) + ' de jornada · média de ' + pl(c.n, 'dia de equipe', 'dias de equipe') + ' · clique na parte para ver detalhes') + '<div class="ap-m">' + ORD.filter(k => md(k) >= 1).map(k => '<div style="flex:' + Math.max(md(k), c.base / c.n * .07) + ' 1 0;--c:' + AP[k][1] + '" tabindex="0" role="button" ' + det('parte|' + k) + '><i></i><b>' + dur(md(k)) + '</b><small>' + AP[k][0] + '</small></div>').join('') + '</div>' + fatosMedio(X) + '</div>' +
      '<div class="dcard ge-dest">' + cab('lista', 'Linha do dia', modoA === 'rank' ? 'Ranking de aproveitamento da jornada · clique para ver o histórico' : 'O dia de cada equipe, das 7h em diante · o número no bloco é a duração · clique na equipe para ver o passo a passo', '<button type="button" class="btn sm" data-ge="xa">' + svg(IC.dow) + 'Excel</button>' + (modoA === 'rank' && perL === 'p' ? '' : '<span class="ge-sp"></span><button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i - 1] || '') + '"' + (i > 0 ? '' : ' disabled') + ' aria-label="Dia anterior">‹</button><b class="ge-dia">' + dataBR(DIA) + '<small>' + SEM[diaSem(DIA)] + '</small></b><button type="button" class="btn sm" data-ge="dia" data-v="' + (R.dias[i + 1] || '') + '"' + (i >= 0 && i < R.dias.length - 1 ? '' : ' disabled') + ' aria-label="Próximo dia">›</button>')) +
      (modoA === 'rank' ? '<div class="ge-tf">' + modosA() + rankA(L) + '</div>' : (cd.n ? '<div class="ge-plc"><span><b>' + cd.n + '</b>' + (cd.n === 1 ? 'equipe' : 'equipes') + '</span><span><b>' + Math.round(cd.p * 100) + '%</b>aproveitamento</span><span style="--c:' + COR.ok + '"><b>' + dur(cd.pr / cd.n) + '</b>produzidas por equipe</span><span style="--c:' + COR.atr + '"><b>' + dur(cd.pa / cd.n) + '</b>paradas por equipe</span></div>' + fatosLinha(X) : '') + '<div class="ge-tf">' + modosA() + '<div class="seg sm" role="group" aria-label="Ordenar">' + [['base', 'Por base'], ['pa', 'Mais paradas primeiro'], ['p', 'Melhores primeiro']].map(o => '<button type="button" data-ge="ordA" data-v="' + o[0] + '" aria-pressed="' + (ordA === o[0]) + '">' + o[1] + '</button>').join('') + '</div>' + legS + legP(60, 40, 'Aproveitamento') + '</div>' + linhaDoDia(X) + '</div>') +
      '<div class="dcard">' + cab('band', 'Quem aproveita melhor', 'Do maior para o menor aproveitamento · médias por dia trabalhado · clique para ver detalhes', '<div class="seg sm" role="group" aria-label="Comparar">' + [['r', 'Equipes'], ['b', 'Bases'], ['sup', 'Supervisores']].map(o => '<button type="button" data-ge="alvoA" data-v="' + o[0] + '" aria-pressed="' + (alvoA === o[0]) + '">' + o[1] + '</button>').join('') + '</div>') + '<div class="ge-lgs">' + legB() + legP(60, 40, 'Aproveitamento') + '</div>' + porAlvo(X) + fatosQuem(X) + '</div>' +
      '<div class="dcard">' + cab('mapa', 'Em que horário o dia se perde', 'Dias úteis · parte do tempo das equipes em cada meia hora · clique na coluna para ver detalhes') + horas(X) + '</div>' +
      '<div class="dcard">' + cab('mapa', 'Evolução do aproveitamento', 'Horas em serviço ÷ jornada · embaixo, horas produzidas por equipe · clique no dia para ver detalhes') + ondaK(X, { a: 'Aproveitamento da jornada ao longo do período', v: p => { const q = somaA(p.l); return q.p == null ? null : q.p * 100; }, t: p => { const q = somaA(p.l); return perc(q.pr, q.base) + ' de aproveitamento · ' + dur(q.pr / Math.max(1, q.n)) + ' produzidas por equipe'; }, s: p => { const q = somaA(p.l); return q.n ? dur(q.pr / q.n) : ''; } }) + fatosEvol(X) + '</div>' +
      '<div class="dcard" id="ge-conf">' + cab('al', 'Maiores paradas e lançamentos a conferir', 'Para conversar com a equipe ou corrigir o lançamento no SIGA') + maiores(X) + '</div>' +
      '<div class="dcard">' + cab('rel', Q_TMS, 'Duração real de cada lançamento, do início ao fim · clique no serviço para ver as ocorrências') + '<div data-tm="s">' + tmCorpo('s') + '</div></div><div class="dcard">' + cab('band', Q_TMC, 'Quais códigos e equipes levam mais e menos tempo · clique para ver as ocorrências') + '<div data-tm="c">' + tmCorpo('c') + '</div></div>' +
      comoCalc(['<b>Aproveitamento:</b> tempo em fiscalização, pré-inspeção e outros serviços ÷ jornada.', '<b>Jornada:</b> 8h em dia útil e 4h no sábado, do cadastro do site. Quem passou disso conta o tempo real.', '<b>Dias que entram:</b> só aqueles em que a equipe trabalhou. Dia perdido por falta ou parada fica em Indisponibilidade.', '<b>Almoço:</b> fora da conta, até 2h; o que passar vira parado.' + (pres ? ' Em ' + pl(pres, 'dia de equipe', 'dias de equipe') + ' ele não foi lançado e vale o maior intervalo entre 11h e 15h.' : ''), '<b>Serviço manual:</b> entra como fiscalização quando tem hora de início e de fim, mesmo que uma pré-inspeção estivesse aberta no SIGA naquele horário.', '<b>Preparo:</b> intervalos de até 10 minutos entre serviços.', '<b>A conferir:</b> pré-inspeção acima de 1h. Não conta como hora produzida nem como parada.', '<b>Parado sem registro:</b> não há nada no SIGA naquele horário. Pode ser falta de lançamento.', err ? pl(err, 'dia de equipe ficou', 'dias de equipe ficaram') + ' de fora por serviço com fim antes do início no SIGA.' : '']);
  }
  function linhaEquipe(r) {
    const X = prepara(R.L.filter(x => x.r === r)).sort((a, b) => a.d < b.d ? 1 : -1), q = R.eqs.find(x => x.r === r); if (!q || !X.length) return;
    const c = somaA(X), [h0, h1] = faixaH(X), h = X.some(x => x.d === DIA);
    janela(r, '<p class="ge-nt">' + esc(titulo(q.b)) + (q.sup ? ' · supervisor ' + esc(titulo(q.sup)) : '') + '</p><div class="ge-plc"><span><b>' + Math.round(c.p * 100) + '%</b>aproveitamento no período</span><span><b>' + dur(c.pr / c.n) + '</b>produzidas por dia</span><span><b>' + dur(c.pa / c.n) + '</b>paradas por dia</span><span><b>' + (c.nF / c.n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</b>fiscalizações por dia</span></div>' + caixaAtv(r, h ? DIA : X[0].d) + '<h5 class="ap-h5">Todos os dias do período</h5>' + legS + legP(60, 40, 'Aproveitamento') + '<div class="ap-g" style="--h:' + (h1 - h0) / 60 + '">' + regua(h0, h1) + X.map(x => linhaA(x, h0, h1, 'button', x.d.slice(8) + '/' + x.d.slice(5, 7) + ' ' + SEM[diaSem(x.d)], hm(x.ap.ini) + ' às ' + hm(x.ap.fim), 1)).join('') + '</div>');
  }
  const excelA = () => baixa('Aproveitamento GERE', 'Aproveitamento', [['Data', 'Dia da semana', 'Equipe', 'Base', 'Supervisor', 'Início', 'Último registro', 'Jornada (min)', 'Aproveitamento %', 'Em serviço (min)', 'Fiscalização (min)', 'Pré-inspeção (min)', 'Outros serviços (min)', 'Deslocamento e preparo (min)', 'A conferir: pré-inspeção acima de 1h (min)', 'Parada registrada (min)', 'Parado sem registro (min)', 'Sem registro no fim do dia (min)', 'Almoço (min)', 'Almoço lançado no SIGA', 'Fiscalizações']].concat(prepara(R.L).map(x => { const a = x.ap, m = a.m, p = m.F + m.P + m.O; return [dataBR(x.d), DIAX[diaSem(x.d)], x.r, titulo(x.b), titulo(x.sup), hm(a.ini), hm(a.fim), a.base, Math.round(p / a.base * 1000) / 10, p, m.F, m.P, m.O, m.D, m.C, m.I, m.N, m.T, m.A, a.pres ? 'Não (estimado)' : m.A ? 'Sim' : 'Não', a.nF]; })));
  /* ---------- leitura de cada gráfico: fatos sempre à vista; com ac, o fato abre o detalhe ---------- */
  const det = v => 'data-ge="det" data-v="' + esc(v) + '"';
  const fatos = I => (I = I.filter(Boolean)).length ? '<div class="ge-ft">' + I.map(([rot, forte, txt, ac]) => (ac ? '<button type="button" ' + ac + '>' : '<div>') + '<small>' + rot + '</small><b>' + forte + '</b><span>' + txt + '</span>' + (ac ? '</button>' : '</div>')).join('') + '</div>' : '';
  const DIAX = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], dCurto = d => dataBR(d).slice(0, 5) + ' ' + SEM[diaSem(d)], p100 = v => Math.round(v * 100);
  const modoP = () => R.dias.length <= 45 ? 'd' : R.dias.length <= 130 ? 's' : 'm', chaveP = (d, m) => m === 'd' ? d : m === 'm' ? d.slice(0, 7) : mais(d, -((diaSem(d) + 6) % 7));
  const nomeP = k => k.length === 7 ? 'Mês ' + k.slice(5) + '/' + k.slice(0, 4) : modoP() === 's' ? 'Semana de ' + dataBR(k) : dataBR(k) + ', ' + DIAX[diaSem(k)];
  const grupoDe = (L, f, c) => Object.entries(agrupa(L.filter(f), f)).map(([k, l]) => ({ k, l, c: c(l) }));
  const meio = (L, c) => { const ds = [...new Set(L.map(x => x.d))].sort(), m = ds[Math.floor(ds.length / 2)]; return ds.length < 6 ? null : [c(L.filter(x => x.d < m)), c(L.filter(x => x.d >= m))]; };
  const tend = (a, b) => p100(a) === p100(b) ? 'sem mudança da 1ª para a 2ª metade do período' : (b > a ? 'subiu ' : 'caiu ') + Math.abs(p100(b) - p100(a)) + ' pontos da 1ª para a 2ª metade do período';
  const dif = (a, b, o) => { const d = p100(a) - p100(b); return d ? Math.abs(d) + (Math.abs(d) === 1 ? ' ponto ' : ' pontos ') + (d > 0 ? 'acima' : 'abaixo') + ' ' + o + ' (' + p100(b) + '%)' : 'igual ' + o.replace(/^da /, 'à ') + ' (' + p100(b) + '%)'; };

  function fatosDiaK(L) {
    const D = L.filter(x => x.d === DIA && x.prev), S = D.filter(x => x.fs != null).sort((a, b) => a.fs - b.fs), N = D.filter(x => x.fs == null), u = S[S.length - 1], M = Object.entries(agrupa(N, pqNao)).sort((a, b) => b[1].length - a[1].length)[0], at = S.filter(x => x.fs > META);
    return fatos([S.length && ['Primeira a começar', S[0].r, 'às ' + hm(S[0].fs) + ' · ' + esc(titulo(S[0].b)), det('ed|' + S[0].r + '|' + DIA)], S.length > 1 && ['Última a começar', u.r, 'às ' + hm(u.fs) + (u.fs > META ? ' · ' + dur(u.fs - META) + ' depois da meta' : ''), det('ed|' + u.r + '|' + DIA)], at.length && ['Atraso médio de quem atrasou', dur(media(at.map(x => x.fs - META))), pl(at.length, 'equipe', 'equipes') + ' no dia', det('per|' + DIA + '|d')], N.length && ['Principal motivo de não iniciar', esc(M[0]), num(M[1].length) + ' de ' + pl(N.length, 'equipe', 'equipes'), det('nao|' + DIA)]]);
  }
  const pqNao = x => x.st === 'IND' ? x.oc.m : x.st === 'OUT' ? 'Só outros serviços' : x.st === 'PI' ? 'Só pré-inspeção' : 'Sem registro no SIGA';
  function fatosRitmo(L) {
    const D = grupoDe(L, x => x.d, conta).filter(x => x.c.ini >= 3).sort((a, b) => b.c.ok / b.c.ini - a.c.ok / a.c.ini), W = grupoDe(L, x => String(diaSem(x.d)), conta).filter(x => x.c.ini >= 5).sort((a, b) => a.c.ok / a.c.ini - b.c.ok / b.c.ini), h = meio(L, conta), m = D[0], p = D[D.length - 1];
    return fatos([m && ['Melhor dia', dCurto(m.k), m.c.ok + ' de ' + m.c.ini + ' saíram até 08:30', det('per|' + m.k + '|d')], D.length > 1 && ['Pior dia', dCurto(p.k), p.c.atr + ' de ' + p.c.ini + ' saíram atrasadas', det('per|' + p.k + '|d')], W.length > 1 && ['Dia da semana que mais atrasa', DIAX[W[0].k], p100(W[0].c.ok / W[0].c.ini) + '% no horário, média ' + hm(media(W[0].c.hs)), det('sem|' + W[0].k)], h && h[0].ini && h[1].ini && ['Tendência', p100(h[0].ok / h[0].ini) + '% → ' + p100(h[1].ok / h[1].ini) + '%', tend(h[0].ok / h[0].ini, h[1].ok / h[1].ini)]]);
  }
  function fatosGrupoK(L, f, tipo) {
    const T = conta(L), G = grupoDe(L, f, conta).filter(x => x.c.ini), A = G.slice().sort((a, b) => b.c.atr - a.c.atr)[0], at = L.filter(x => x.prev && x.fs > META), C = G.map(x => ({ k: x.k, m: media(x.l.filter(y => y.prev && y.fs > META).map(y => y.fs - META)) })).filter(x => x.m != null).sort((a, b) => b.m - a.m)[0];
    return fatos([A && A.c.atr && ['Onde está a maior parte dos atrasos', esc(titulo(A.k)), A.c.atr + ' dos ' + T.atr + ' atrasos (' + perc(A.c.atr, T.atr) + ')', det(tipo + '|' + A.k)], C && ['Atraso mais longo, em média', esc(titulo(C.k)), dur(C.m) + ' depois da meta; geral ' + dur(media(at.map(x => x.fs - META))), det(tipo + '|' + C.k)]]);
  }
  const perd = c => c.falta + c.indisp;
  function fatosPerdas(L) {
    const D = grupoDe(L, x => x.d, conta).filter(x => x.c.prev), P = D.slice().sort((a, b) => perd(b.c) - perd(a.c))[0], W = grupoDe(L, x => String(diaSem(x.d)), conta).filter(x => x.c.prev >= 10).sort((a, b) => perd(b.c) / b.c.prev - perd(a.c) / a.c.prev)[0], z = D.filter(x => !perd(x.c)).length, h = meio(L, conta); if (!P || !perd(P.c)) return '';
    const M = Object.entries(agrupa(P.l.filter(x => x.perdeu), x => x.oc.m)).sort((a, b) => b[1].length - a[1].length)[0];
    return fatos([['Dia com mais equipes paradas', dCurto(P.k), pl(perd(P.c), 'equipe', 'equipes') + '; motivo principal: ' + esc(M[0]), det('per|' + P.k + '|d')], W && perd(W.c) && ['Dia da semana mais afetado', DIAX[W.k], perc(perd(W.c), W.c.prev) + ' das equipes previstas paradas', det('sem|' + W.k)], ['Dias sem nenhuma perda', z + ' de ' + D.length, 'todas as equipes previstas disponíveis'], h && h[0].prev && h[1].prev && ['1ª metade → 2ª metade', num(perd(h[0])) + ' → ' + num(perd(h[1])), 'dias de equipe perdidos no período']]);
  }
  function fatosMotivos(O) {
    const P = O.filter(x => x.perdeu), E = Object.entries(agrupa(P, x => x.r)).sort((a, b) => b[1].length - a[1].length), s = P.filter(x => !limpo(x.oc.t) || /SEM MOTIVO/.test(limpo(x.oc.m))).length; if (!P.length) return '';
    const t = E.slice(0, 3), n = t.reduce((a, x) => a + x[1].length, 0);
    return fatos([E.length > 3 && ['Concentração', '3 equipes somam ' + num(n) + ' de ' + num(P.length) + ' dias', t.map(x => x[0]).join(', ')], ['Equipes atingidas', num(E.length), pl(E.filter(x => x[1].length > 1).length, 'equipe', 'equipes') + ' com 2 dias ou mais'], s && ['Sem descrição do motivo', num(s), 'dias perdidos sem explicação escrita']]);
  }
  function fatosTrilha(L) {
    const G = grupoDe(L, x => x.r, conta).filter(x => x.c.prev), Z = G.filter(x => !perd(x.c)).length; let b = null;
    for (const g of G) { let n = 0, i = ''; for (const x of g.l.filter(y => y.prev || y.perdeu).sort((a, c) => a.d < c.d ? -1 : 1)) { if (x.perdeu) { if (!n) i = x.d; n++; if (!b || n > b.n) b = { r: g.k, n, i, f: x.d }; } else n = 0; } }
    const re = G.filter(x => perd(x.c) > 1).length;
    return fatos([b && b.n > 1 && !F.dsem && ['Maior sequência parada', b.r, b.n + ' dias previstos seguidos, de ' + dCurto(b.i) + ' a ' + dCurto(b.f), 'data-ge="eq" data-v="' + b.r + '"'], ['Equipes que se repetem', num(re), 'perderam 2 dias ou mais'], ['Equipes sem nenhuma perda', Z + ' de ' + G.length, 'disponíveis em todos os dias previstos']]);
  }
  const parT = x => x.ap.B.filter(y => y[0] === 'N' || y[0] === 'I').sort((a, b) => b[2] - b[1] - a[2] + a[1])[0];
  function fatosMedio(X) {
    const D = X.filter(x => x.ap.jor >= 400), c = somaA(X), k = ORD.filter(q => !'FPO'.includes(q)).sort((a, b) => c.m[b] - c.m[a])[0];
    return fatos([['De cada hora de jornada', Math.round(c.p * 60) + ' min em serviço', Math.round(c.pa / c.base * 60) + ' min parados'], ['Onde mais se perde', AP[k][0], dur(c.m[k] / c.n) + ' por dia, ' + perc(c.m[k], c.base) + ' da jornada', det('parte|' + k)], D.length && ['Dia útil começa e termina', hm(media(D.map(x => x.ap.ini))) + ' às ' + hm(media(D.map(x => x.ap.fim))), 'primeiro e último registro no SIGA, em média']]);
  }
  function fatosLinha(X) {
    const D = X.filter(x => x.d === DIA).map(x => ({ x, c: somaA([x]) })).sort((a, b) => b.c.p - a.c.p); if (!D.length) return '';
    const m = D[0], p = D.slice().sort((a, b) => b.c.pa - a.c.pa)[0], q = D.map(y => ({ x: y.x, b: parT(y.x) })).filter(y => y.b).sort((a, b) => b.b[2] - b.b[1] - a.b[2] + a.b[1])[0], ed = x => det('ed|' + x.r + '|' + x.d);
    return fatos([['Melhor do dia', m.x.r, p100(m.c.p) + '% de aproveitamento, ' + dur(m.c.pr) + ' em serviço', ed(m.x)], D.length > 1 && ['Mais tempo parada', p.x.r, dur(p.c.pa) + ' no total do dia', ed(p.x)], q && ['Maior parada sem interrupção', dur(q.b[2] - q.b[1]), q.x.r + ', das ' + hm(q.b[1]) + ' às ' + hm(q.b[2]), ed(q.x)]]);
  }
  function fatosQuem(X) {
    const G = grupoDe(X, x => x.r, somaA), mx = Math.max(...G.map(x => x.c.n)), E = G.filter(x => x.c.n >= mx / 2).sort((a, b) => b.c.p - a.c.p); if (E.length < 2) return '';
    const a = E[0], z = E[E.length - 1], f = E.slice().sort((x, y) => y.c.nF / y.c.n - x.c.nF / x.c.n)[0], ap = x => 'data-ge="apeq" data-v="' + x.k + '"';
    return fatos([['Distância entre a melhor e a pior', p100(a.c.p) - p100(z.c.p) + ' pontos', a.k + ' (' + p100(a.c.p) + '%) e ' + z.k + ' (' + p100(z.c.p) + '%)'], ['Equipes abaixo de 40%', E.filter(x => p100(x.c.p) < 40).length + ' de ' + E.length, 'com pelo menos metade dos dias trabalhados'], ['Mais fiscalizações por dia', f.k, (f.c.nF / f.c.n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' por dia; média geral ' + (somaA(X).nF / X.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 }), ap(f)]]);
  }
  function fatosHoras(Q) {
    const pr = q => q.t ? ((q.m.N || 0) + (q.m.I || 0) + (q.m.T || 0)) / q.t : 0, sv = q => q.t ? ((q.m.F || 0) + (q.m.P || 0) + (q.m.O || 0)) / q.t : 0, U = Q.filter(q => q.h >= 510 && q.h < 1020), p = U.slice().sort((a, b) => pr(b) - pr(a))[0], m = U.slice().sort((a, b) => sv(b) - sv(a))[0], f = Q[Q.length - 1], fx = q => hm(q.h) + ' às ' + hm(q.h + 30);
    return fatos([['Horário com mais parada', fx(p), p100(pr(p)) + '% do tempo das equipes', det('hora|' + p.h)], ['Horário mais produtivo', fx(m), p100(sv(m)) + '% do tempo em serviço', det('hora|' + m.h)], ['Fim do dia, ' + fx(f), p100((f.m.T || 0) / (f.t || 1)) + '% já sem registro', 'equipes que encerraram antes de fechar a jornada', det('hora|' + f.h)]]);
  }
  function fatosEvol(X) {
    const D = grupoDe(X, x => x.d, somaA).filter(x => x.c.n >= 3).sort((a, b) => b.c.p - a.c.p), W = grupoDe(X, x => String(diaSem(x.d)), somaA).filter(x => x.c.n >= 5).sort((a, b) => a.c.p - b.c.p), h = meio(X, somaA), m = D[0], p = D[D.length - 1];
    return fatos([m && ['Melhor dia', dCurto(m.k), p100(m.c.p) + '% de aproveitamento, ' + dur(m.c.pr / m.c.n) + ' por equipe', det('per|' + m.k + '|d')], D.length > 1 && ['Pior dia', dCurto(p.k), p100(p.c.p) + '% de aproveitamento, ' + dur(p.c.pa / p.c.n) + ' paradas por equipe', det('per|' + p.k + '|d')], W.length > 1 && ['Dia da semana mais fraco', DIAX[W[0].k], p100(W[0].c.p) + '% de aproveitamento', det('sem|' + W[0].k)], h && h[0].n && h[1].n && ['Tendência', p100(h[0].p) + '% → ' + p100(h[1].p) + '%', tend(h[0].p, h[1].p)]]);
  }
  function fatosMaiores(N) {
    if (!N.length) return ''; const s = N.reduce((t, q) => t + q.f - q.i, 0), E = Object.entries(agrupa(N, q => q.x.r)).sort((a, b) => b[1].length - a[1].length)[0], H = Object.entries(agrupa(N, q => Math.floor(q.i / 60))).sort((a, b) => b[1].length - a[1].length)[0];
    return fatos([['Somadas', num(Math.round(s / 60)) + 'h', 'em ' + pl(N.length, 'registro', 'registros') + ' desta lista'], ['Equipe que mais aparece', E[0], pl(E[1].length, 'vez', 'vezes') + ', ' + dur(E[1].reduce((t, q) => t + q.f - q.i, 0)) + ' ao todo', 'data-ge="apeq" data-v="' + E[0] + '"'], ['Costumam começar', 'entre ' + H[0] + 'h e ' + (+H[0] + 1) + 'h', num(H[1].length) + ' de ' + num(N.length)]]);
  }

  /* ---------- janelas de detalhe ---------- */
  const fig = L => '<div class="ge-plc dt-k">' + L.map(x => '<span' + (x[2] ? ' style="--c:' + x[2] + '"' : '') + '><b>' + x[0] + '</b>' + x[1] + '</span>').join('') + '</div>';
  const bloco = (t, s, c, w) => c ? '<section class="dt-s' + (w ? ' w' : '') + '"><h5>' + t + (s ? ' <small>' + s + '</small>' : '') + '</h5>' + c + '</section>' : '';
  const linD = x => '<' + (x.ac ? 'button type="button" ' + x.ac : 'div') + ' class="dt-r"><span>' + x.n + '</span><span class="ge-tr">' + x.seg.map(q => q[0] > 0 ? '<i style="width:' + q[0] + '%;background:' + q[1] + '"></i>' : '').join('') + '</span><b>' + x.v + '</b><small>' + x.s + '</small></' + (x.ac ? 'button' : 'div') + '>';
  const linhas = (E, mx) => E.length ? '<div class="dt-b">' + E.slice(0, mx || 12).map(linD).join('') + '</div>' + (E.length > (mx || 12) ? '<p class="ge-nt">e mais ' + num(E.length - (mx || 12)) + '</p>' : '') : '';
  const itens = (E, mx) => E.length ? '<div class="dt-l">' + E.slice(0, mx || 60).map(x => '<button type="button" ' + x.ac + ' style="--c:' + x.c + '"' + (x.v ? '' : ' class="sv"') + '>' + (x.v ? '<strong>' + x.v + '</strong>' : '') + '<span><b>' + x.t + '</b><small>' + x.s + '</small></span></button>').join('') + '</div>' + (E.length > (mx || 60) ? '<p class="ge-nt">Mostrando ' + (mx || 60) + ' de ' + num(E.length) + '.</p>' : '') : '';
  const edx = x => det('ed|' + x.r + '|' + x.d);
  function corpoK(L, por, geral) {
    const c = conta(L), T = conta(R.L), S = L.filter(x => x.prev && x.fs != null), N = L.filter(x => x.prev && x.fs == null), at = S.filter(x => x.fs > META).sort((a, b) => b.fs - a.fs), um = new Set(L.map(x => x.d)).size === 1, p = c.ini ? c.ok / c.ini : 0;
    const FX = [['até 08:00', 0, 480], ['08:01 a 08:30', 481, 510], ['08:31 a 09:00', 511, 540], ['09:01 a 10:00', 541, 600], ['depois das 10:00', 601, 9999]].map((q, i) => ({ q, i, n: S.filter(x => x.fs >= q[1] && x.fs <= q[2]).length })), mx = Math.max(1, ...FX.map(x => x.n));
    const G = (f, t, nm) => grupoDe(L, f, conta).filter(x => x.c.ini).sort((a, b) => a.c.ok / a.c.ini - b.c.ok / b.c.ini || b.c.atr - a.c.atr).map(x => ({ n: nm(x.k), seg: [[x.c.ok / x.c.ini * 100, COR.ok], [x.c.atr / x.c.ini * 100, COR.atr]], v: p100(x.c.ok / x.c.ini) + '%', s: x.c.ok + ' de ' + x.c.ini + ' · ' + hm(media(x.c.hs)), ac: t ? t(x.k) : '' }));
    const W = grupoDe(L, x => String(diaSem(x.d)), conta).filter(x => x.c.ini).sort((a, b) => a.k - b.k);
    return (c.ini ? '<p class="dt-f">' + num(c.ok) + ' de ' + num(c.ini) + ' saídas foram até 08:30 (' + perc(c.ok, c.ini) + ')' + (geral ? '' : ', ' + dif(p, T.ini ? T.ok / T.ini : 0, 'da média do período')) + '.' + (at.length ? ' Quem atrasou saiu em média ' + dur(media(at.map(x => x.fs - META))) + ' depois da meta.' : '') + '</p>' : '<p class="dt-f">Nenhuma equipe iniciou fiscalização neste recorte.</p>') +
      fig([[num(c.prev), um ? 'previstas' : 'saídas previstas'], [num(c.ok), 'no horário', COR.ok], [num(c.atr), 'atrasadas', COR.atr], [num(c.nao), 'não iniciaram'], [hm(media(c.hs)), 'horário médio']]) + '<div class="dt-g">' +
      bloco('Em que horário saíram', 'verde até 08:30, vermelho depois', S.length ? linhas(FX.map(x => ({ n: x.q[0], seg: [[x.n / mx * 100, x.i < 2 ? COR.ok : COR.atr]], v: num(x.n), s: perc(x.n, c.ini) }))) : '') +
      (por === 'r' ? bloco('Equipes', 'da que mais atrasa para a melhor', linhas(G(x => x.r, k => 'data-ge="eq" data-v="' + k + '"', k => k).concat(grupoDe(L, x => x.r, conta).filter(x => x.c.prev && !x.c.ini).map(x => ({ n: x.k, seg: [], v: '–', s: 'não iniciou em ' + pl(x.c.prev, 'dia', 'dias'), ac: 'data-ge="eq" data-v="' + x.k + '"' }))), 40)) : bloco('Por base', 'da que mais atrasa para a melhor', linhas(G(x => x.b, k => det('base|' + k), k => esc(titulo(k)))))) +
      (W.length > 1 ? bloco('Por dia da semana', '', linhas(W.map(x => ({ n: DIAX[x.k], seg: [[x.c.ok / x.c.ini * 100, COR.ok], [x.c.atr / x.c.ini * 100, COR.atr]], v: p100(x.c.ok / x.c.ini) + '%', s: 'média ' + hm(media(x.c.hs)) })))) : '') +
      bloco('Por que não iniciaram', N.length ? pl(N.length, um ? 'equipe' : 'caso', um ? 'equipes' : 'casos') : '', linhas(motivosNao(N))) +
      bloco(um ? 'Equipes atrasadas' : 'Maiores atrasos', 'clique para ver o dia', itens(at.map(x => ({ v: hm(x.fs), t: x.r, s: '+' + dur(x.fs - META) + ' · ' + (um ? esc(titulo(x.b)) : dCurto(x.d)), c: COR.atr, ac: edx(x) })), um ? 60 : 24), 1) +
      (um ? bloco('Equipes que não iniciaram', '', itens(N.map(itemNao)), 1) : '') + '</div>';
  }
  const corNao = x => x.st === 'IND' ? COR.ind : x.st === 'SEM' ? COR.atr : COR.nao;
  const motivosNao = N => { const E = Object.entries(agrupa(N, pqNao)).sort((a, b) => b[1].length - a[1].length); return E.map(([m, l]) => ({ n: esc(m), seg: [[l.length / E[0][1].length * 100, corNao(l[0])]], v: num(l.length), s: perc(l.length, N.length) })); };
  const itemNao = (x, i, l) => ({ v: l && l.every(y => y.d === x.d) ? '' : dCurto(x.d), t: x.r, s: esc(pqNao(x)) + ' · ' + esc(titulo(x.b)), c: corNao(x), ac: edx(x) });
  const itemOc = (x, i, l) => ({ v: l && l.every(y => y.d === x.d) ? '' : dCurto(x.d), t: x.r + ' · ' + esc(x.oc.m), s: esc(titulo(x.b)) + (x.oc.t && limpo(x.oc.t) !== limpo(x.oc.m) ? ' · ' + esc(x.oc.t) : '') + (x.oc.man.some(m => m.c) ? ' · ' + x.oc.man.map(m => esc(titulo(m.c))).filter(Boolean).join(', ') : ''), c: x.oc.g === 'FALTA' ? COR.falta : x.oc.g === 'PLA' ? COR.pla : COR.ind, ac: edx(x) });
  function corpoI(L, por, geral, mot) {
    const c = conta(L), T = conta(R.L), P = L.filter(x => x.perdeu).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.r.localeCompare(b.r)), n = P.length, O = L.filter(x => x.oc && !x.perdeu), E = new Set(P.map(x => x.r)).size, tot = perd(T);
    const G = (f, t, nm) => { const g = grupoDe(P, f, l => ({ f: l.filter(x => x.oc.g === 'FALTA').length, i: l.filter(x => x.oc.g !== 'FALTA').length })).sort((a, b) => b.l.length - a.l.length), mx = Math.max(1, ...g.map(x => x.l.length)); return g.map(x => ({ n: nm(x.k), seg: [[x.c.f / mx * 100, COR.falta], [x.c.i / mx * 100, COR.ind]], v: num(x.l.length), s: perc(x.l.length, n), ac: t ? t(x.k) : '' })); };
    return '<p class="dt-f">' + (n ? mot ? pl(n, 'dia de equipe perdido', 'dias de equipe perdidos') + ' por este motivo, ' + perc(n, tot) + ' de tudo o que foi perdido no período. ' + (E === 1 ? 'Só uma equipe foi atingida.' : num(E) + ' equipes foram atingidas.') : pl(n, 'dia de equipe perdido', 'dias de equipe perdidos') + ' de ' + num(c.prev) + ' previstos (' + perc(n, c.prev) + ')' + (geral ? '' : '; no período inteiro a perda é de ' + perc(tot, T.prev)) + '.' : 'Nenhuma equipe ficou parada o dia inteiro neste recorte.') + '</p>' +
      fig([[num(n), n === 1 ? 'dia perdido' : 'dias perdidos']].concat(mot ? [] : [[num(c.falta), c.falta === 1 ? 'falta' : 'faltas', COR.falta], [num(c.indisp), c.indisp === 1 ? 'indisponível' : 'indisponíveis', COR.ind]]).concat([[num(E), E === 1 ? 'equipe atingida' : 'equipes atingidas']])) + (n ? leg([[COR.falta, 'Falta'], [COR.ind, 'Indisponível']]) : '') + '<div class="dt-g">' +
      (mot ? '' : bloco('Por motivo', '', linhas(G(x => x.oc.m, k => det('mot|' + k), k => esc(k))))) + (por === 'r' || mot ? bloco('Por equipe', '', linhas(G(x => x.r, k => 'data-ge="eq" data-v="' + k + '"', k => k))) : '') + (por === 'r' ? '' : bloco('Por base', '', linhas(G(x => x.b, k => det('base|' + k), k => esc(titulo(k)))))) +
      (new Set(P.map(x => x.d)).size > 1 ? bloco('Por dia da semana', '', linhas(G(x => String(diaSem(x.d)), null, k => DIAX[k]))) : '') +
      bloco('Ocorrências', 'clique para ver o dia', itens(P.map(itemOc)), 1) + (mot ? '' : bloco('Fora da conta', 'paradas parciais, PLA e folga', itens(O.map(itemOc), 24), 1)) + '</div>';
  }
  const partes = (c, T) => linhas(ORD.filter(k => c.m[k] > 0).map(k => ({ n: AP[k][0], seg: [[c.m[k] / c.base * 100, AP[k][1]]], v: dur(c.m[k] / c.n), s: p100(c.m[k] / c.base) + '%' + (T ? ' · geral ' + p100(T.m[k] / T.base) + '%' : ''), ac: det('parte|' + k) })));
  const grupoA = (X, f, t, nm, mx) => linhas(grupoDe(X, f, somaA).sort((a, b) => a.c.p - b.c.p).map(x => ({ n: nm(x.k), seg: ORD.map(k => [x.c.m[k] / x.c.base * 100, AP[k][1]]), v: p100(x.c.p) + '%', s: dur(x.c.pa / x.c.n) + ' paradas', ac: t ? t(x.k) : '' })), mx);
  const paradas = X => X.flatMap(x => x.ap.B.filter(y => (y[0] === 'N' || y[0] === 'I') && y[2] - y[1] >= 30).map(y => ({ x, k: y[0], i: y[1], f: y[2] }))).sort(maiorA).map(q => ({ v: dur(q.f - q.i), t: q.x.r + ' · ' + dCurto(q.x.d), s: hm(q.i) + ' às ' + hm(q.f) + ' · ' + AP[q.k][0], c: AP[q.k][1], ac: edx(q.x) }));
  function corpoA(L, por, geral) {
    const X = prepara(L), c = somaA(X), T = somaA(prepara(R.L)); if (!c.n) return '<p class="dt-f">Nenhum serviço com horário neste recorte.</p>';
    const um = new Set(X.map(x => x.d)).size === 1, W = new Set(X.map(x => diaSem(x.d))).size;
    return '<p class="dt-f">Em média, ' + dur(c.pr / c.n) + ' em serviço de ' + dur(c.base / c.n) + ' de jornada (' + p100(c.p) + '%)' + (geral ? '' : ', ' + dif(c.p, T.p, 'da média do período')) + '. Ficaram paradas ' + dur(c.pa / c.n) + ' por dia.</p>' +
      fig([[p100(c.p) + '%', 'aproveitamento'], [dur(c.pr / c.n), 'produzidas por dia', COR.ok], [dur(c.pa / c.n), 'paradas por dia', COR.atr], [(c.nF / c.n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }), 'fiscalizações por dia'], [num(c.n), um ? 'equipes' : 'dias de equipe']]) + '<div class="dt-g">' +
      bloco('Para onde foi o tempo', 'média por dia', partes(c, geral ? null : T)) + (por === 'r' ? bloco('Equipes', 'da que menos para a que mais aproveita', grupoA(X, x => x.r, k => um ? det('ed|' + k + '|' + X[0].d) : 'data-ge="apeq" data-v="' + k + '"', k => k, 40)) : bloco('Por base', 'da que menos para a que mais aproveita', grupoA(X, x => x.b, k => det('base|' + k), k => esc(titulo(k))))) +
      (W > 1 ? bloco('Por dia da semana', '', grupoA(X, x => String(diaSem(x.d)), null, k => DIAX[k])) : '') + (um && por !== 'r' ? bloco('Equipes do dia', 'da que menos para a que mais aproveita', grupoA(X, x => x.r, k => det('ed|' + k + '|' + X[0].d), k => k, 40)) : '') +
      bloco('Maiores paradas', 'clique para ver o dia', itens(paradas(X), 24), 1) + '</div>';
  }
  const EXPL = { F: 'Tempo com a fiscalização aberta no SIGA e em serviço manual com início e fim.', P: 'Pré-inspeção de até 1h, que conta como serviço.', O: 'Outros serviços lançados no SIGA que não são fiscalização.', D: 'Deslocamento lançado no SIGA e preparo de até 10 minutos entre serviços.', C: 'Pré-inspeção acima de 1h: pode ter ficado aberta por esquecimento. Não conta como produzida nem como parada.', I: 'Parada lançada no SIGA com horário.', N: 'Não há nada lançado no SIGA nesse horário. Pode ser parada ou falta de lançamento.', T: 'Do último registro até fechar a jornada.' };
  function corpoParte(k) {
    const X = prepara(R.L), c = somaA(X), C = X.filter(x => x.ap.m[k] > 0), G = (f, t, nm, mn) => { const g = grupoDe(X, f, somaA).filter(x => x.c.n >= (mn || 1) && x.c.m[k]).sort((a, b) => b.c.m[k] / b.c.n - a.c.m[k] / a.c.n), mx = g.length ? g[0].c.m[k] / g[0].c.n : 1; return linhas(g.map(x => ({ n: nm(x.k), seg: [[x.c.m[k] / x.c.n / mx * 100, AP[k][1]]], v: dur(x.c.m[k] / x.c.n), s: p100(x.c.m[k] / x.c.base) + '% da jornada', ac: t(x.k) }))); };
    const H = []; for (let h = 420; h < 1080; h += 60) { let t = 0; for (const x of C) for (const y of x.ap.B) if (y[0] === k) t += Math.max(0, Math.min(y[2], h + 60) - Math.max(y[1], h)); H.push({ h, t }); } const mh = Math.max(1, ...H.map(x => x.t)), mn = Math.max(...grupoDe(X, x => x.r, l => l.length).map(x => x.c)) / 2;
    return '<p class="dt-f">' + EXPL[k] + '</p>' + fig([[dur(c.m[k] / c.n), 'por equipe por dia', AP[k][1]], [perc(c.m[k], c.base), 'da jornada'], [num(Math.round(c.m[k] / 60)) + 'h', 'no período'], [num(C.length) + ' de ' + num(X.length), 'dias de equipe com isso']]) + '<div class="dt-g">' +
      bloco('Equipes com mais tempo', 'média por dia', G(x => x.r, q => 'data-ge="apeq" data-v="' + q + '"', q => q, mn)) + bloco('Por base', 'média por dia', G(x => x.b, q => det('base|' + q), q => esc(titulo(q)))) +
      bloco('Em que horário acontece', 'horas somadas no período', linhas(H.filter(x => x.t).map(x => ({ n: x.h / 60 + 'h às ' + (x.h / 60 + 1) + 'h', seg: [[x.t / mh * 100, AP[k][1]]], v: num(Math.round(x.t / 60)) + 'h', s: perc(x.t, c.m[k]) })))) +
      bloco('Maiores registros', 'clique para ver o dia', itens(C.flatMap(x => x.ap.B.filter(y => y[0] === k).map(y => ({ x, i: y[1], f: y[2] }))).sort(maiorA).map(q => ({ v: dur(q.f - q.i), t: q.x.r + ' · ' + dCurto(q.x.d), s: hm(q.i) + ' às ' + hm(q.f) + ' · ' + esc(titulo(q.x.b)), c: AP[k][1], ac: edx(q.x) })), 18), 1) + '</div>';
  }
  function corpoHora(h) {
    const X = prepara(R.L).filter(x => x.ap.jor >= 400), so = l => { const m = {}; let t = 0; for (const x of l) for (const y of x.ap.B) { const v = Math.min(y[2], h + 30) - Math.max(y[1], h); if (v > 0) { m[y[0]] = (m[y[0]] || 0) + v; t += v; } } return { m, t, n: l.length, pa: (m.N || 0) + (m.I || 0) + (m.T || 0), sv: (m.F || 0) + (m.P || 0) + (m.O || 0) }; }, c = so(X);
    const G = (f, t, nm, mn) => linhas(grupoDe(X, f, so).filter(x => x.c.t && x.c.n >= (mn || 1)).sort((a, b) => b.c.pa / b.c.t - a.c.pa / a.c.t).map(x => ({ n: nm(x.k), seg: ORD.concat('A').map(k => [(x.c.m[k] || 0) / x.c.t * 100, AP[k][1]]), v: p100(x.c.pa / x.c.t) + '%', s: 'do tempo parada', ac: t ? t(x.k) : '' }))), mn = Math.max(...grupoDe(X, x => x.r, l => l.length).map(x => x.c)) / 2;
    return '<p class="dt-f">Neste horário, ' + p100(c.pa / c.t) + '% do tempo das equipes foi parado e ' + p100(c.sv / c.t) + '% em serviço. Só dias úteis.</p>' + fig([[p100(c.sv / c.t) + '%', 'em serviço', COR.ok], [p100(c.pa / c.t) + '%', 'parado', COR.atr], [p100((c.m.D || 0) / c.t) + '%', 'deslocamento e preparo', AP.D[1]], [p100((c.m.A || 0) / c.t) + '%', 'almoço']]) + '<div class="dt-g">' +
      bloco('O que as equipes faziam', 'parte do tempo', linhas(ORD.concat('A').filter(k => c.m[k]).map(k => ({ n: AP[k][0], seg: [[c.m[k] / c.t * 100, AP[k][1]]], v: p100(c.m[k] / c.t) + '%', s: num(Math.round(c.m[k] / 60)) + 'h no período', ac: k === 'A' ? '' : det('parte|' + k) })))) + bloco('Equipes mais paradas neste horário', '', G(x => x.r, k => 'data-ge="apeq" data-v="' + k + '"', k => k, mn)) +
      bloco('Por base', '', G(x => x.b, k => det('base|' + k), k => esc(titulo(k)))) + bloco('Por dia da semana', '', G(x => String(diaSem(x.d)), null, k => DIAX[k])) + '</div>';
  }
  /* serviços iguais do mesmo quadro aparecem uma vez, com a quantidade e os horários de cada um */
  const svBloco = (b, L) => {
    const D = (L || []).filter(a => !SO_APOIO(a) && fechada(a) && a.i != null && a.i >= b.i && (a.i < b.f || a.i === b.f && a.f === a.i)), g = agrupa(D.length ? D : b.L.map(y => ({ tp: AP[y[0]][0], i: y[1], f: y[2] })), a => a.tp);
    return Object.keys(g).map(t => { const x = g[t], q = t + ' (' + x.length + ')', h = x.slice(0, 4).map(a => '<span>' + hm(a.i) + (a.f == null ? '' : ' às ' + hm(a.f % 1440)) + '</span>').join('') + (x.length > 4 ? '<span>e mais ' + (x.length - 4) + '</span>' : ''); return D.length ? '<button type="button" class="ap-sv" data-atf="s|' + esc(t) + '" data-vai title="Mostrar só este serviço na lista"><b>' + esc(q) + '</b>' + h + '</button>' : '<span class="ap-sv"><b>' + esc(q) + '</b>' + h + '</span>'; }).join('');
  };
  const passos = (a, L) => '<div class="ap-st">' + blocosA(a).map(b => '<div class="s' + b.k + '"><strong>' + dur(b.f - b.i) + '</strong><b>' + SIM[b.k] + '</b><small>' + hm(b.i) + ' às ' + hm(b.f) + (b.k === 'W' ? '<br>' + dur(b.s) + ' em serviço' + svBloco(b, L) : b.k === 'N' ? '<br>' + (b.reg ? 'registrada no SIGA' : 'sem registro no SIGA') : b.k === 'A' && a.pres ? '<br>estimado' : '') + '</small></div>').join('') + '</div>';
  /* o que houve com a equipe naquele dia: motivo, de onde veio e se já aconteceu antes */
  function ocED(x) {
    if (!x.oc) return ''; const P = R.T.filter(y => y.r === x.r && y.perdeu), mm = P.filter(y => y.oc.m === x.oc.m && y.d !== x.d), nm = x.oc.man.map(m => m.c).filter(Boolean).join(', ');
    return '<div class="dt-g">' + bloco('O que houve', tipoOc(x), '<dl class="dt-o"><dt>Motivo</dt><dd>' + esc(x.oc.m) + '</dd>' + (x.oc.t ? '<dt>Descrição</dt><dd>' + esc(x.oc.t) + '</dd>' : '') + (nm ? '<dt>Colaborador</dt><dd>' + esc(titulo(nm)) + '</dd>' : '') + '<dt>Origem</dt><dd>' + ORIG[x.oc.o] + (x.oc.siga && x.oc.o !== 'S' ? '. No SIGA: ' + esc(x.oc.siga) : '') + '</dd></dl>') +
      bloco('A equipe no período', '', '<dl class="dt-o"><dt>Dias perdidos</dt><dd>' + num(P.length) + '</dd><dt>Mesmo motivo</dt><dd>' + (mm.length ? 'também em ' + mm.slice(0, 8).map(y => dCurto(y.d)).join(', ') + (mm.length > 8 ? ' e mais ' + (mm.length - 8) : '') : 'só neste dia') + '</dd></dl>') + '</div>';
  }
  /* serviços do dia que não estão no SIGA */
  const blocoMan = x => nMan(x) ? '<div class="dt-g">' + bloco('Serviços manuais', 'do formulário' + (x.e[10].ja ? ' · ' + pl(x.e[10].ja, 'também está concluído', 'também estão concluídos') + ' no SIGA e conta uma vez' : ''), '<dl class="dt-o">' + x.e[10].l.map(y => '<dt>' + (y[0] == null ? 'Sem hora' : hm(y[0]) + (y[1] == null ? '' : ' às ' + hm(y[1]))) + '</dt><dd>' + (y[2] ? 'Código ' + esc(y[2]) : 'Sem código') + (y[1] == null ? '' : ' · ' + dur(y[1] - y[0])) + '</dd>').join('') + '</dl>', 1) + '</div>' : '';
  function corpoED(r, d) {
    const x = R.T.find(y => y.r === r && y.d === d); if (!x) return '<p class="dt-f">Esta equipe não tinha serviço previsto neste dia e não há nada registrado no SIGA.</p><div class="dt-ac"><button type="button" class="btn" data-ge="eq" data-v="' + r + '">Ver histórico da equipe</button></div>';
    prepara([x]); const a = x.ap && !x.ap.erro ? x.ap : null, c = a && somaA([x]), m = media(R.T.filter(y => y.r === r && y.prev && y.fs != null).map(y => y.fs)), z = x.fs == null ? null : x.fs - META;
    return '<p class="dt-f">' + (x.fs != null ? 'Começou a fiscalizar às ' + hm(x.fs) + (fsMan(x) ? ' (serviço manual' + (x.e[10].fs == null ? '; nada no SIGA' : '; no SIGA, ' + hm(x.e[10].fs)) + ')' : '') + ', ' + (z > 0 ? dur(z) + ' depois da meta' : 'dentro da meta') + '. A média dela no período é ' + hm(m) + '.' : 'Não iniciou fiscalização: ' + esc(x.st === 'PLA' ? 'projeto PLA ou folga' : x.st === 'FORA' ? 'fora da escala' : pqNao(x).toLowerCase()) + '.') + (x.oc ? ' Ocorrência: ' + esc(x.oc.m) + (x.oc.t && limpo(x.oc.t) !== limpo(x.oc.m) ? ' (' + esc(x.oc.t) + ')' : '') + '.' : '') + '</p>' +
      fig([[hm(x.chk), 'checklist'], [hm(x.fs), '1ª fiscalização', z == null ? '' : z > 0 ? COR.atr : COR.ok], [num(x.serv), x.serv === 1 ? 'serviço' : 'serviços']].concat(c ? [[p100(c.p) + '%', 'aproveitamento'], [dur(c.pr), 'em serviço', COR.ok], [dur(c.pa), 'paradas', COR.atr]] : [])) +
      '<p class="ge-nt">' + esc(titulo(x.b)) + (x.sup ? ' · supervisor ' + esc(titulo(x.sup)) : '') + (x.coo ? ' · coordenador ' + esc(titulo(x.coo)) : '') + (x.cid ? ' · ' + esc(titulo(x.cid)) : '') + '</p>' + ocED(x) + blocoMan(x) + (DIAS[d] ? caixaAtv(r, d, 1) : '');
  }
  function corpoCol() {
    const C = fisF(), G = k => { const g = Object.entries(agrupa(C, x => limpo(x[k]) || 'NÃO INFORMADO')).sort((a, b) => b[1].length - a[1].length); return linhas(g.map(([n, l]) => ({ n: esc(titulo(n)), seg: [[l.length / g[0][1].length * 100, 'var(--accent)']], v: num(l.length), s: perc(l.length, C.length) }))); };
    return '<p class="dt-f">' + pl(C.length, 'pessoa ativa', 'pessoas ativas') + ' na fiscalização, pela base de equipes da Função Medição.</p>' + (C.length ? '<div class="dt-g">' + bloco('Por base', '', G('sec')) + bloco('Por supervisor', '', G('sup')) + '</div>' : '');
  }
  /* v = tipo|valor. Cada visão conta a história com os seus números */
  function detalhe(v) {
    const [t, k, d] = v.split('|'), corpo = V === 'kaizen' ? corpoK : V === 'indisp' ? corpoI : corpoA, bt = (ac, txt) => '<button type="button" class="btn" ' + ac + '>' + txt + '</button>', pe = L => L ? '<div class="dt-ac">' + L + '</div>' : '', tela = NV[V];
    const filt = (c, val, nm) => bt('data-ge="fil" data-k="' + c + '" data-v="' + esc(val) + '"', F[c] === val ? 'Tirar o filtro de ' + nm : 'Filtrar o painel por ' + nm);
    let T, C, B = '';
    if (t === 'ed') { T = k + ' · ' + dCurto(d); C = corpoED(k, d); B = bt('data-ge="' + (V === 'aprov' ? 'apeq' : 'eq') + '" data-v="' + k + '"', 'Ver histórico da equipe') + (R.dias.includes(d) && V !== 'indisp' ? bt('data-ge="irDia" data-v="' + d + '"', 'Ver o dia de todas as equipes') : ''); }
    else if (t === 'per') { const m = d === 'd' ? 'd' : modoP(); const L = R.L.filter(x => chaveP(x.d, m) === k || x.d === k && m === 'd'); T = (m === 'd' ? dataBR(k) + ', ' + DIAX[diaSem(k)] : nomeP(k)); C = corpo(L, ''); if (m === 'd') B = V === 'indisp' ? bt('data-ge="fdI" data-v="' + k + '"', filtroD === k ? 'Tirar este dia da lista' : 'Mostrar só este dia no histórico') : bt('data-ge="irDia" data-v="' + k + '"', V === 'aprov' ? 'Abrir na linha do dia' : 'Destacar na tabela'); }
    else if (t === 'sem') { T = (+k && +k < 6 ? 'Todas as ' : 'Todos os ') + DIAX[k] + 's do período'; C = corpo(R.L.filter(x => diaSem(x.d) === +k), ''); }
    else if (t === 'base') { T = titulo(k); C = corpo(R.L.filter(x => x.b === k), 'r'); B = filt('base', k, titulo(k)); }
    else if (t === 'sup') { T = 'Supervisor ' + titulo(k); C = corpo(R.L.filter(x => x.sup === k), 'r'); B = filt('sup', k, titulo(k)); }
    else if (t === 'bd') { T = titulo(k) + ' · ' + dCurto(d); C = corpo(R.L.filter(x => x.b === k && x.d === d), 'r'); }
    else if (t === 'mot') { T = k; C = corpoI(R.L.filter(x => x.perdeu && x.oc.m === k), '', 0, 1); B = bt('data-ge="fm" data-v="' + esc(k) + '"', filtroG === k ? 'Tirar o filtro do histórico' : 'Mostrar só este motivo no histórico'); }
    else if (t === 'nao') { const N = R.L.filter(x => x.prev && x.fs == null && (!k || x.d === k)).sort((a, b) => a.d < b.d ? 1 : -1), P = N.length ? grupoDe(N, x => x.r, l => l.length).sort((a, b) => b.c - a.c) : [], pv = R.L.filter(x => x.prev && (!k || x.d === k)).length; T = 'Equipes que não iniciaram' + (k ? ' em ' + dSem(k) : ''); C = '<p class="dt-f">' + num(N.length) + ' de ' + num(pv) + ' saídas previstas não tiveram fiscalização (' + perc(N.length, pv) + ').</p>' + fig([[num(N.length), 'não iniciaram'], [num(P.length), P.length === 1 ? 'equipe' : 'equipes']]) + '<div class="dt-g">' + bloco('Motivos', '', linhas(motivosNao(N))) + (k ? '' : bloco('Equipes que mais deixam de iniciar', '', linhas(P.map(x => ({ n: x.k, seg: [[x.c / P[0].c * 100, COR.nao]], v: num(x.c), s: x.c === 1 ? 'dia' : 'dias', ac: 'data-ge="eq" data-v="' + x.k + '"' }))))) + bloco('Cada caso', 'clique para ver o dia', itens(N.map(itemNao)), 1) + '</div>'; }
    else if (t === 'fora') { const O = R.L.filter(x => x.oc && !x.perdeu).sort((a, b) => a.d < b.d ? 1 : -1), Pa = O.filter(x => x.serv && (x.oc.g === 'FALTA' || x.oc.g === 'IND')), Pl = O.filter(x => x.oc.g === 'PLA'); T = 'Paradas parciais, PLA e folga'; C = '<p class="dt-f">Não entram no percentual: na parada parcial a equipe ainda trabalhou, e PLA e folga são combinados.</p>' + fig([[num(Pa.length), 'paradas parciais', COR.ind], [num(Pl.length), 'PLA e folga', COR.pla]]) + '<div class="dt-g">' + bloco('Paradas parciais', 'clique para ver o dia', itens(Pa.map(itemOc), 40), 1) + bloco('PLA e folga', '', itens(Pl.map(itemOc), 40), 1) + '</div>'; }
    else if (t === 'col') { T = 'Colaboradores da fiscalização'; C = corpoCol(); }
    else if (t === 'parte') { T = AP[k][0]; C = corpoParte(k); B = k === 'C' ? bt('data-ge="irConf"', 'Ver lançamentos a conferir') : ''; }
    else if (t === 'hora') { T = 'Das ' + hm(+k) + ' às ' + hm(+k + 30); C = corpoHora(+k); }
    else { T = { kaizen: 'Saídas no período', indisp: 'Dias perdidos no período', aprov: 'Aproveitamento no período' }[V]; C = corpo(R.L, '', 1); }
    janela(T, '<p class="ge-nt dt-t">' + tela + ' · ' + dSem(F.de) + ' a ' + dSem(F.ate) + filtAt().map(x => ' · ' + esc(rotF(x))).join('') + '</p>' + C + pe(B), 'dt');
  }
  /* o que merece atenção, em até três frases; cada uma leva ao detalhe */
  function resumo(L) {
    const I = [], it = (rot, forte, txt, ac) => I.push((ac ? '<button type="button" ' + ac + '>' : '<div>') + '<small>' + rot + '</small><b>' + forte + '</b><span>' + txt + '</span>' + (ac ? '</button>' : '</div>'));
    const base = b => 'data-ge="fil" data-k="base" data-v="' + esc(b) + '"', vb = lst('base').length !== 1 && !F.eq, ve = lst('eq').length !== 1;
    if (V === 'kaizen') {
      const B = Object.entries(agrupa(L, x => x.b)).map(([k, l]) => ({ k, c: conta(l) })).filter(x => x.c.ini).sort((a, b) => a.c.ok / a.c.ini - b.c.ok / b.c.ini), E = linhasK(L).filter(x => x.c.ini >= x.c.prev / 2).sort((a, b) => a.p - b.p || b.m - a.m), N = linhasK(L).filter(x => x.c.nao > 1).sort((a, b) => b.c.nao - a.c.nao);
      if (vb && B.length > 1) it('Base com menos saídas no horário', esc(titulo(B[0].k)), B[0].c.ok + ' de ' + B[0].c.ini + ' até 08:30 (' + Math.round(B[0].c.ok / B[0].c.ini * 100) + '%)', base(B[0].k));
      if (ve && E.length > 1) it('Equipe que mais atrasa', E[0].r, E[0].c.atr + ' de ' + E[0].c.ini + ' saídas depois das 08:30', 'data-ge="eq" data-v="' + E[0].r + '"');
      if (ve && N.length) it('Equipe com mais dias sem fiscalização', N[0].r, N[0].c.nao + ' de ' + N[0].c.prev + ' dias previstos', 'data-ge="eq" data-v="' + N[0].r + '"');
    } else if (V === 'indisp') {
      const P = L.filter(x => x.prev && x.perdeu), M = Object.entries(agrupa(P, x => x.oc.m)).sort((a, b) => b[1].length - a[1].length), B = Object.entries(agrupa(L, x => x.b)).map(([k, l]) => ({ k, c: conta(l) })).filter(x => x.c.falta + x.c.indisp).sort((a, b) => (b.c.falta + b.c.indisp) / b.c.prev - (a.c.falta + a.c.indisp) / a.c.prev), E = Object.entries(agrupa(P, x => x.r)).sort((a, b) => b[1].length - a[1].length);
      if (M.length) it('Motivo que mais tirou equipe', esc(M[0][0]), num(M[0][1].length) + ' de ' + pl(P.length, 'dia perdido', 'dias perdidos'));
      if (vb && B.length > 1) it('Base mais afetada', esc(titulo(B[0].k)), perc(B[0].c.falta + B[0].c.indisp, B[0].c.prev) + ' dos dias previstos', base(B[0].k));
      if (ve && E.length > 1 && E[0][1].length > 1) it('Equipe com mais dias perdidos', E[0][0], pl(E[0][1].length, 'dia', 'dias') + ' no período', 'data-ge="eq" data-v="' + E[0][0] + '"');
    } else {
      const X = prepara(L), gr = k => Object.entries(agrupa(X, x => x[k])).map(([q, l]) => ({ q, c: somaA(l) })), B = gr('b').sort((a, b) => a.c.p - b.c.p), T = gr('r'), mx = Math.max(0, ...T.map(x => x.c.n)), E = T.filter(x => x.c.n >= mx / 2).sort((a, b) => b.c.pa / b.c.n - a.c.pa / a.c.n), Z = X.reduce((t, x) => t + x.ap.m.C, 0), n = X.filter(x => x.ap.m.C).length;
      if (vb && B.length > 1) it('Base com menor aproveitamento', esc(titulo(B[0].q)), Math.round(B[0].c.p * 100) + '% da jornada em serviço', base(B[0].q));
      if (ve && E.length > 1) it('Equipe que mais fica parada', E[0].q, dur(E[0].c.pa / E[0].c.n) + ' por dia, em média', 'data-ge="apeq" data-v="' + E[0].q + '"');
      if (Z) it('Lançamentos para conferir', num(Math.round(Z / 60)) + 'h em pré-inspeção', 'acima de 1h, em ' + pl(n, 'dia de equipe', 'dias de equipe'), 'data-ge="irConf"');
    }
    return I.length ? '<section class="ge-rs" aria-label="Merece atenção"><h3>Merece <br>atenção</h3>' + I.join('') + '</section>' : '';
  }
  const comoCalc = L => '<details class="ge-cc"' + (ccAberto ? ' open' : '') + '><summary>' + svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>') + 'Como é calculado</summary><ul>' + L.filter(Boolean).map(x => '<li>' + x + '</li>').join('') + '</ul></details>';
  /* prefixos da GERE que estão em Cadastros mas nunca apareceram no SIGA lido: não entram nas contas, e a tela diz quais são */
  /* prefixo retirado em Cadastros que voltou a aparecer no SIGA: avisa o administrador no alto da tela */
  function voltaram() {
    if (!X.ehAdm() || foto) return '';
    const P = cad.prefixos || {}, o = {};
    for (const d of Object.keys(DIAS).sort()) for (const r in DIAS[d].eq) if (P[r] === null && !ehNaoCgb(r)) (o[r] = o[r] || []).push(d);
    return Object.keys(o).sort().map(r => '<div class="ge-av" role="status">' + svg(IC.al) + '<p><b>' + esc(r) + '</b> foi retirado do cadastro, mas apareceu no SIGA em ' + pl(o[r].length, 'dia', 'dias') + ' (último: ' + dSem(o[r][o[r].length - 1]) + '). Se a equipe existe, cadastre de novo. Se foi erro de digitação, corrija no SIGA.</p><a class="btn sm" href="#conferencia">Abrir Conferência</a></div>').join('');
  }
  function semSiga() {
    const P = Object.assign({}, cfgBase && cfgBase.prefixos, cad.prefixos), tem = new Set(R.eqs.map(x => x.r));
    const l = !X.ehAdm() || foto || F.eq || F.sup || F.coo ? [] : Object.keys(P).filter(r => P[r] && P[r].g === 'GERE' && !tem.has(r) && !ehNaoCgb(r) && bate('base')(limpo(P[r].b))).sort();
    return l.length ? '<p class="ge-nt">' + (l.length === 1 ? 'Prefixo da GERE cadastrado no site, mas sem registro no SIGA nos dias lidos: ' : 'Prefixos da GERE cadastrados no site, mas sem registro no SIGA nos dias lidos: ') + '<b>' + l.map(esc).join(', ') + '</b>. ' + (l.length === 1 ? 'Não entra' : 'Não entram') + ' nas contas. Se não existem mais, retire em Cadastros. (Só o administrador vê este aviso.)</p>' : '';
  }
  function desenha() {
    svTroca(); const S2 = ehSv(); sec.toggleAttribute('data-sv', S2);
    const bt = (v, ic, t, s) => '<button type="button" role="tab" data-ge="v" data-v="' + v + '" aria-selected="' + (V === v) + '">' + svg(IC[ic]) + '<span><b>' + t + '</b><small>' + s + '</small></span></button>';
    let h = '<div class="ubar ge-bar"><div class="ubar-l"><span class="ubar-ic">' + svg(IC.pes) + '</span><div class="ubar-t"><span class="ubar-tag">GERE</span><h2>' + (S2 ? 'Serviços e Valores' : 'Equipes em Campo') + '</h2><span>' + (S2 ? 'Equipes em Campo' : 'Fiscalização') + (ULT && F.de ? ' · <b>' + dSem(F.de) + '</b> a <b>' + dSem(F.ate) + '</b>' : '') + '</span></div></div>' + (foto ? '<div class="ge-pt"><b>' + NV[V] + '</b><small>' + foto.parte + '</small></div></div>' : '<div class="ge-ub"><div class="ge-tg' + (VD && VD !== V ? ' mv' : '') + '" style="--i:' + (S2 ? SVS : VS).indexOf(V) + ';--de:' + Math.max(0, (S2 ? SVS : VS).indexOf(VD)) + '" role="tablist" aria-label="Indicador">' + (S2 ? bt('serv', 'lista', 'Serviços', 'Quantidades') + bt('valor', 'mapa', 'Valores', 'Em reais') : bt('kaizen', 'rel', 'Kaizen', 'Início do turno') + bt('indisp', 'pes', 'Indisponibilidade', 'Faltas e paradas') + bt('aprov', 'mapa', 'Aproveitamento', 'Horas produzidas')) + '</div>' + (carregado && !carregando && !erro && ULT ? '<button type="button" class="uprint" data-ge="foto" title="Gerar o print do painel para enviar" aria-label="Print / Enviar">' + svg(IMG) + '<span>Print / Enviar</span></button>' : '') + '</div></div>');
    if (erro) h += '<div class="panel"><div class="empty">' + esc(erro) + '<br><button type="button" class="btn" data-ge="denovo" style="margin-top:10px">Tentar de novo</button></div></div>';
    else if (!carregado || carregando) h += '<div class="panel"><div class="empty">Carregando o SIGA da fiscalização…</div></div>';
    else if (!ULT) h += '<div class="panel"><div class="empty">Ainda não há relatório FIS do SIGA salvo no site.</div></div>';
    else { R = calcula(); if (!R.dias.includes(DIA)) DIA = R.dias[R.dias.length - 1] || F.ate; pintaFil(); h += voltaram() + ativos() + barraManual() + (R.dias.length && R.L.length ? S2 ? (tmFalta().length ? '<div class="panel"><div class="empty" data-tm="s"><p class="ge-nt" role="status">Lendo os lançamentos do SIGA…</p></div></div>' : V === 'serv' ? servicos() : valores()) + semSiga() : resumo(R.L) + (V === 'kaizen' ? kaizen(R.L) : V === 'aprov' ? aprov(R.L) : indisp(R.L)) + semSiga() : '<div class="panel"><div class="empty">' + (filtAt().length ? 'Nada encontrado com esses filtros. Tire um deles acima ou clique em Limpar filtros.' : 'Nenhum dia com SIGA neste período.') + '</div></div>'); }
    const foco = document.activeElement && (sec.contains(document.activeElement) || fil.contains(document.activeElement)) ? document.activeElement.id : '', rol = VD === V ? [...sec.querySelectorAll('.tw')].map(x => [x.scrollLeft, x.scrollTop]) : []; VD = V;
    sec.innerHTML = h;
    sec.querySelectorAll('.tw').forEach((x, i) => { x.scrollLeft = rol[i] ? rol[i][0] : x.querySelector('.utab') ? 0 : 99999; if (rol[i]) x.scrollTop = rol[i][1]; });
    if (foco && el(foco)) el(foco).focus();
    cheia(); if (!S2) tmVigia(); else if (carregado && !carregando && !erro && ULT && R && tmFalta().length && !foto) tmCarrega();
  }
  const quadro = t => [...sec.querySelectorAll('.dcard')].find(x => x.querySelector('h4').textContent === t);
  function cheia() {
    const q = exp && !foto ? quadro(exp) : null; if (exp && !foto && !q) exp = '';
    document.documentElement.classList.toggle('ge-trava', !!q); if (!q) return;
    q.classList.add('ge-cheia'); q.setAttribute('role', 'dialog'); q.setAttribute('aria-modal', 'true'); q.setAttribute('aria-label', exp);
    for (let x = q; x !== sec; x = x.parentNode) for (const y of x.parentNode.children) if (y !== x) y.inert = true;
  }
  /* ---------- print: cada parte sai numa imagem, com a mesma janela dos outros indicadores ---------- */
  const NV = { kaizen: 'Kaizen', indisp: 'Indisponibilidade', aprov: 'Aproveitamento', serv: 'Serviços', valor: 'Valores' };
  const PARTES = { kaizen: [['Resumo'], [Q_TAB, () => { modoT = 'base'; }], [Q_RANK, () => { modoT = 'rank'; }], [Q_NI]], indisp: [['Resumo'], [Q_TRI], [Q_HIST]], aprov: [['Resumo'], [Q_LIN], [Q_QUEM], [Q_MAI], [Q_TMS], [Q_TMC]], serv: [['Resumo'], ['O que os números mostram'], ['Comparação com o período anterior'], ['Serviços feitos'], ['Equipes e processos'], ['Equipes e serviços, lado a lado'], ['Dia da semana'], ['Horário de início'], ['Serviços por dia']], valor: [['Resumo'], ['O que os números mostram'], ['Comparação com o período anterior'], ['Controle de faltas'], ['Produção e faltas por equipe'], ['Valor por serviço'], ['Valor por processo'], ['Faltas por motivo'], ['Onde e por que se perde'], ['Faltas por dia da semana'], ['Valor por dia']] };
  const SO_TELA = ['Para conferir'];
  async function fotografa(L, msg) {
    if (foto) return; const g = { modoT, y: scrollY }, cvs = [], rot = []; X.printAbre(); document.body.classList.add('ge-foto');
    try {
      if ((ehSv() || V === 'aprov' && L.some(x => x[0] === Q_TMS || x[0] === Q_TMC)) && tmFalta().length) { X.printMsg('Lendo os lançamentos do SIGA…'); await tmCarrega(); }
      if (ehSv()) await svAntes().p;
      for (const [t, antes] of L) {
        if (el('modalPrint').hidden) throw 0; /* fechou a janela: cancela */
        if (antes) antes(); foto = { parte: t }; X.printMsg('Gerando ' + (cvs.length + 1) + ' de ' + L.length + ': ' + t + '…'); desenha();
        const q = quadro(t), donos = PARTES[V].map(x => x[0]).concat(SO_TELA);
        if (t !== 'Resumo' && !q) continue;
        if (t === 'Histórico de ocorrências' && !q.querySelector('.ge-o') || t === Q_TRI && !q.querySelector('.ge-tl')) continue;
        for (const x of [...sec.children]) if (!x.matches('.ubar,.ct-fat')) x.hidden = q ? !x.contains(q) : x.matches('.dcard') && donos.includes(x.querySelector('h4').textContent);
        if (q && q.parentNode !== sec) { for (const x of q.parentNode.children) x.hidden = x !== q; q.parentNode.style.gridTemplateColumns = 'minmax(0,1fr)'; }
        sec.querySelectorAll('.ge-dest').forEach(x => { if (x.hidden) x.style.display = 'none'; });
        /* largura própria do print; tabelas mais largas que isso aparecem inteiras */
        if (innerWidth > 1000) sec.style.width = '1400px';
        const sobra = Math.max(0, ...[...sec.querySelectorAll('.tw,.ge-mw')].map(x => x.scrollWidth - x.clientWidth)); if (sobra) sec.style.width = sec.offsetWidth + sobra + 'px';
        cvs.push(await X.foto(sec)); rot.push(NV[V] + ' · ' + t); sec.style.width = '';
      }
      if (el('modalPrint').hidden) throw 0;
      if (!cvs.length) throw new Error('Não há dados para o print neste período.');
      await X.print(cvs, rot, cvs.length > 1 ? 'Print separado em ' + cvs.length + ' partes. Copie cada parte e cole no grupo (Ctrl+V), ou baixe todas.' : 'Print pronto. Copie e cole no grupo (Ctrl+V) ou baixe o arquivo.');
    } catch (e) { X.printFecha(); if (e !== 0) toast(e && e.message ? e.message : 'Não foi possível gerar o print.'); }
    finally { foto = null; modoT = g.modoT; sec.style.width = ''; document.body.classList.remove('ge-foto'); desenha(); scrollTo(0, g.y); }
  }
  async function fotoJanela() {
    const c = dlg.querySelector('.modal-bd'), t = dlg.querySelector('h3').textContent, p = document.createElement('div'); if (!c) return;
    p.className = 'ge-jt'; p.innerHTML = '<b>' + esc(t) + '</b><span>' + NV[V] + ' · ' + dSem(F.de) + ' a ' + dSem(F.ate) + filtAt().map(x => ' · ' + esc(rotF(x))).join('') + '</span>'; X.printAbre(); c.prepend(p); document.body.classList.add('ge-foto');
    try { const cv = await X.foto(c); await X.print([cv], [NV[V] + ' · ' + t], 'Print pronto. Copie e cole no grupo (Ctrl+V) ou baixe o arquivo.'); }
    catch (e) { X.printFecha(); toast(e && e.message ? e.message : 'Não foi possível gerar o print.'); }
    finally { p.remove(); document.body.classList.remove('ge-foto'); }
  }
  async function periodo(de, ate) {
    if (!de || !ate) return; if (de > ate) [de, ate] = [ate, de];
    F.de = de; F.ate = ate; filtroD = ''; limite = 20;
    const ini = mais(de, -JANELA - 5);
    if (!LIDO.some(x => x[0] <= ini && x[1] >= ate)) { carregando = true; desenha(); try { await trazDias(ini, ate); } catch (e) { erro = e.message; } carregando = false; }
    desenha();
  }

  /* ---------- janela: histórico da equipe e registro ---------- */
  const dlg = document.createElement('div'); dlg.className = 'modal'; dlg.id = 'modalGe'; dlg.hidden = true; document.body.appendChild(dlg);
  let volta = null;
  let pilha = [];
  function janela(t, corpo, cls) { if (dlg.hidden) { volta = document.activeElement; pilha = []; } else { const c = dlg.querySelector('.modal-bd'); pilha.push([dlg.innerHTML, c ? c.scrollTop : 0]); } dlg.innerHTML = '<div class="modal-c ge-md' + (cls ? ' ' + cls : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="modal-hd">' + (pilha.length ? '<button type="button" class="btn sm ge-vt" data-gv>‹ Voltar</button>' : '') + '<h3>' + esc(t) + '</h3>' + (/ge-plc|dt-f/.test(corpo) ? '<button type="button" class="btn sm ge-jp" data-gfoto>' + svg(IMG) + 'Print</button>' : '') + '<button class="fecha" type="button" data-gx aria-label="Fechar">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="modal-bd">' + corpo + '</div></div>'; dlg.hidden = false; dlg.querySelector('.fecha').focus(); ligaAtv(); }
  function fecha() { pilha = []; dlg.hidden = true; dlg.innerHTML = ''; if (volta && volta.focus) volta.focus(); }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !el('modalPrint').hidden) return; if (!dlg.hidden) fecha(); else if (exp && !sec.hidden) A.exp(''); });
  /* ---------- atividades da equipe: lançamento por lançamento do SIGA, no mesmo formato da janela da Produção do dia ---------- */
  const FIS = {}; // dia -> { em, p }: o relatório é baixado só quando alguém abre a janela
  async function fisDia(d) {
    const le = async k => { const j = await api('doc?c=banco&id=FIS_' + d + '_' + k); return j.existe ? j.dados : null; }, o = [], L = [await le(0)];
    if (L[0] && L[0].nk > 1) L.push(...await Promise.all(Array.from({ length: L[0].nk - 1 }, (_, k) => le(k + 1))));
    for (const x of L) {
      if (!x) continue; const c = x.cols || [], i = n => c.indexOf(n), iR = i('Recurso'), q = { st: i('Status da Atividade'), tp: i('Tipo de Atividade (2)'), i: i('Início'), f: i('Fim'), k: i('Tempo de Deslocamento'), os: i('Ordem de Serviço'), ob: i('Observação'), ci: i('Cidade'), ba: i('Bairro'), ir: i('Irregularidade Encontrada'), cd: i('Code'), id: i('ID da Atividade') };
      const T = JSON.parse(await new Response(new Blob([Uint8Array.from(atob(x.z), y => y.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
      for (const l of T) { const a = { r: String(l[iR] || '').replace(/\s+/g, '').toUpperCase() }; for (const k in q) a[k] = q[k] < 0 || l[q[k]] == null ? '' : String(l[q[k]]).trim(); o.push(a); }
    }
    return o;
  }
  const minA = v => { const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?/i.exec(v); if (!m) return null; let h = +m[1]; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); return h * 60 + +m[2]; };
  const fisP = d => { const D = DIAS[d], em = D ? D.em : ''; if (!FIS[d] || FIS[d].em !== em) { const g = FIS[d] = { em, p: fisDia(d).then(L => { g.v = agrupa(L, a => a.r); }) }; g.p.catch(() => { if (FIS[d] === g) delete FIS[d]; }); } return FIS[d].p; };
  const atividades = async (r, d) => { await fisP(d); return atvDe(r, d); };
  function atvDe(r, d) {
    const D = DIAS[d], visto = new Set();
    const L = ((FIS[d].v || {})[r] || []).filter(a => { if (!['concluído', 'não concluído', 'iniciado', 'deslocamento', 'suspenso'].includes(a.st.toLowerCase())) return false; if (!a.id) return true; const k = [a.id, a.st, a.tp, a.i, a.f].join('|'); if (visto.has(k)) return false; visto.add(k); return true; }).map(a => {
      const st = a.st.toLowerCase(), fez = st === 'concluído' || st === 'não concluído', i = minA(a.i), f = fez ? minA(a.f) : null;
      return { r, d, i, f: i != null && f != null && f < i ? f + 1440 : f, ok: i != null && f != null && f >= i, k: minA(a.k) || 0, g: a.tp === 'Fiscalização' ? 'f' : a.tp === 'Pré-Inspeção' ? 'p' : a.tp === 'Indisponibilidade' ? 'i' : 'o', ap: /^(Checklist|Intervalo|Retorno|Indisponibilidade)/.test(a.tp), tp: a.tp || 'Sem tipo', st, os: a.os, ob: a.tp === 'Indisponibilidade' ? a.ob : '', loc: [a.ba, a.ci].filter(Boolean).map(titulo).join(' · '), ir: a.ir, cd: a.cd };
    });
    const e = D && D.eq[r], Q = L.filter(a => a.g === 'f' && a.ok);
    if (e && e[10]) for (const y of e[10].l) { const ok = y[0] != null && y[1] != null && y[1] >= y[0]; L.push({ r, d, i: y[0], f: y[1], ok, ja: ok && y[1] > y[0] && Q.some(a => Math.min(a.f, y[1]) - Math.max(a.i, y[0]) > (y[1] - y[0]) / 2), k: 0, g: 'm', tp: 'Serviço manual', st: 'manual', os: y[2] ? 'Código ' + y[2] : '', ob: '', loc: '', ir: '', cd: '' }); }
    L.sort((a, b) => (a.i == null ? 1e9 : a.i) - (b.i == null ? 1e9 : b.i) || (a.f == null ? 1e9 : a.f) - (b.f == null ? 1e9 : b.f));
    /* deslocamento que cabe no vão antes do serviço: o resto do informado se sobrepõe ao serviço anterior */
    let u = null; for (const a of L) { if (u != null && a.i != null && a.i > u) a.kr = Math.min(a.k, a.i - u); if (a.f != null) u = Math.max(u || 0, a.f); }
    return L;
  }
  const tmin = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') + ' min' : '') : m + ' min';
  function linhasAtv(L, fi) {
    let u = null, o = '';
    for (const a of L) {
      if (!bateF(a, fi)) continue;
      /* vão entre dois lançamentos: o deslocamento informado no SIGA não é parada (mesma conta do Aproveitamento) */
      if (!fi && u != null && a.i != null && a.i > u) { const v = a.i - u, k = Math.min(a.k, v); const vao = (c, t, i, f) => '<tr class="' + c + '"><td class="nw">' + hm(i % 1440) + '</td><td class="nw">' + hm(f % 1440) + '</td><td class="n nw">' + (f - i) + ' min</td><td></td><td colspan="4">' + t + ' · ' + tmin(f - i) + '</td></tr>'; if (v - k > PREP) o += vao('ptl-gap', '⏱ Sem atividade registrada', u, a.i - k); if (k > PREP) o += vao('at-ds', 'Deslocamento', a.i - k, a.i); }
      const al = /^Intervalo para alm/.test(a.tp) && a.f != null && a.f - a.i > ALM, c = al ? '#c8102e' : a.g === 'i' ? AP.I[1] : a.ap ? '#8a7f82' : a.st === 'manual' ? AP.O[1] : a.st === 'concluído' ? AP.F[1] : a.st === 'não concluído' ? '#c8102e' : AP.C[1];
      const s = al ? 'Almoço acima de 2h' : a.st === 'manual' ? 'Do formulário' : a.st === 'concluído' ? (a.ap ? '' : 'Concluída') : a.st === 'não concluído' ? 'Não concluída' : a.st === 'suspenso' ? 'Suspensa' : 'Em andamento';
      const m = /^(\d+)\s+(.+)$/.exec(a.ir), ir = m ? m[2] : a.ir;
      o += '<tr style="--c:' + c + '" class="at-l' + (al ? ' al' : '') + '"><td class="nw"><b>' + hm(a.i) + '</b></td><td class="nw"><b>' + (a.f == null ? '–' : hm(a.f % 1440)) + '</b></td><td class="n nw">' + (a.i == null || a.f == null ? '–' : a.f - a.i + ' min') + '</td><td class="n nw">' + (a.k ? a.k + ' min' : '–') + '</td><td>' + esc(a.tp) + (a.ob ? '<small class="ge-sb">Motivo: ' + esc(a.ob) + '</small>' : '') + (a.loc ? '<small class="ge-sb">' + esc(a.loc) + '</small>' : '') + '</td><td class="nw">' + esc(a.os || '–') + '</td><td>' + (ir ? esc(ir.charAt(0).toUpperCase() + ir.slice(1).toLowerCase()) + (m ? '<small class="ge-sb">código ' + m[1] + '</small>' : '') : '–') + '</td><td>' + (s ? '<span class="pill at-s">' + s + '</span>' : '') + '</td></tr>';
      if (a.f != null) u = Math.max(u || 0, a.f); else if (a.i != null) u = Math.max(u || 0, a.i);
    }
    return o;
  }
  /* ---------- tempo médio por serviço e por código: sempre dos lançamentos do SIGA, com hora de início e de fim ---------- */
  const SO_APOIO = a => a.ap || a.tp === 'Sem tipo', codIr = a => { if (a.st === 'manual') { const n = a.os.replace(/^Código\s*/, ''); return n ? [n, 'código do formulário'] : null; } if (!a.ir) return null; const m = /^(\d+)\s+(.+)$/.exec(a.ir); return m ? [m[1], m[2].charAt(0) + m[2].slice(1).toLowerCase()] : [a.ir, '']; };
  const bateF = (a, f) => { if (!f) return true; const [t, x, y] = f.split('|'); if (t === 's') return a.tp === x; if (t === 'r') return a.r === x && a.tp === 'Fiscalização'; if (a.tp !== x) return false; if (t === 'cd') return a.cd === y; const c = codIr(a); return !!c && c[0] === y; };
  const nomeF = (f, L) => { const [t, x, y] = f.split('|'); if (t === 's') return x; if (t === 'r') return 'Fiscalização · ' + x; if (t === 'cd') return 'Code ' + y + ' · ' + x; const a = L.find(z => bateF(z, f)), c = a && codIr(a); return 'Código ' + y + (c && c[1] ? ' · ' + c[1] : ''); };
  /* entra na média: concluída, não concluída ou do formulário, com início e fim válidos. Serviço manual que também está no SIGA conta uma vez */
  const fechada = a => a.st === 'concluído' || a.st === 'não concluído' || a.st === 'manual';
  function medias(L) {
    const g = { s: {}, ir: {}, cd: {}, r: {} }, o = { exec: 0, desl: 0, alm: 0, ind: 0, apo: 0, semH: 0, n: 0 };
    const por = (m, k, x, t) => { const y = m[k] || (m[k] = Object.assign({ k, n: 0, t: 0, min: 1e9, max: 0 }, x)); y.n++; y.t += t; y.min = Math.min(y.min, t); y.max = Math.max(y.max, t); };
    for (const a of L) {
      if (!fechada(a) || a.ja) continue; o.desl += a.kr || 0;
      if (!a.ok) { if (!SO_APOIO(a)) o.semH++; continue; } const t = a.f - a.i;
      if (SO_APOIO(a)) { o[a.g === 'i' ? 'ind' : /^Intervalo/.test(a.tp) ? 'alm' : 'apo'] += t; continue; }
      o.exec += t; o.n++; por(g.s, 's|' + a.tp, { nome: a.tp, g: a.g }, t);
      const c = codIr(a); if (c) por(g.ir, 'ir|' + a.tp + '|' + c[0], { nome: c[0], sub: c[1], sv: a.tp }, t);
      if (a.cd) por(g.cd, 'cd|' + a.tp + '|' + a.cd, { nome: a.cd, sub: '', sv: a.tp }, t);
      if (a.tp === 'Fiscalização') por(g.r, 'r|' + a.r, { nome: a.r, sub: titulo(equipe(a.r).b), sv: a.tp }, t);
    }
    for (const k in g) { g[k] = Object.values(g[k]); g[k].forEach(x => { x.m = x.t / x.n; }); g[k].sort((a, b) => b.m - a.m || b.n - a.n || a.nome.localeCompare(b.nome)); }
    return Object.assign(o, { g });
  }
  const mmin = v => v >= 99.5 ? dur(v) : (v < 10 ? v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(v)) + ' min', corSv = x => x.g === 'f' ? AP.F[1] : x.g === 'p' ? AP.P[1] : AP.O[1];
  let codK = 'ir', TMX = null;
  function tmServicos(M, ac) {
    const S = M.g.s, mx = Math.max(1, ...S.map(x => x.m)), so = c => S.filter(c).reduce((s, x) => s + x.t, 0);
    const P = [['Fiscalização', so(x => x.g === 'f'), AP.F[1]], ['Pré-inspeção', so(x => x.g === 'p'), AP.P[1]], ['Outros serviços e manuais', so(x => x.g !== 'f' && x.g !== 'p'), AP.O[1]], ['Deslocamento', M.desl, AP.D[1]], ['Almoço', M.alm, AP.A[1]], ['Indisponibilidade', M.ind, AP.I[1]]].filter(x => x[1] > 0), tt = P.reduce((s, x) => s + x[1], 0);
    if (!S.length) return '<div class="empty">Nenhum serviço com hora de início e de fim aqui.</div>';
    return '<h5 class="tm-h">Para onde foi o tempo lançado</h5><div class="tm-d" role="img" aria-label="' + P.map(x => x[0] + ' ' + perc(x[1], tt)).join(', ') + '">' + P.map(x => '<i style="flex:' + x[1] + ' 1 0;background:' + x[2] + '" title="' + x[0] + ': ' + dur(x[1]) + ' (' + perc(x[1], tt) + ')"></i>').join('') + '</div><div class="dleg tm-l">' + P.map(x => '<span><i style="background:' + x[2] + '"></i>' + x[0] + ' <b>' + dur(x[1]) + '</b> ' + perc(x[1], tt) + '</span>').join('') + '</div>' +
      '<h5 class="tm-h">Serviços, do maior para o menor tempo médio</h5><div class="tm-t"><div class="tm-r tm-c" aria-hidden="true"><span>Serviço</span><span>Tempo médio</span><span>Vezes</span><span>Menor</span><span>Maior</span><span>Do tempo</span></div>' +
      S.map((x, i) => '<button type="button" class="tm-r" ' + ac(x.k) + ' title="Ver cada uma das ocorrências"><span class="tm-n"><em>' + (i + 1) + '</em><b>' + esc(x.nome) + '</b></span><span class="tm-b"><i><u style="width:' + x.m / mx * 100 + '%;background:' + corSv(x) + '"></u></i><strong>' + mmin(x.m) + '</strong></span><span data-t="Vezes">' + num(x.n) + '</span><span data-t="Menor">' + mmin(x.min) + '</span><span data-t="Maior">' + mmin(x.max) + '</span><span data-t="Do tempo">' + perc(x.t, M.exec) + '</span></button>').join('') + '</div>' +
      '<p class="ge-nt">"Do tempo" é a parte do serviço no tempo total em execução (' + dur(M.exec) + '), sem deslocamento nem almoço.' + (M.semH ? ' ' + pl(M.semH, 'lançamento sem hora válida ficou', 'lançamentos sem hora válida ficaram') + ' fora da média.' : '') + '</p>';
  }
  function tmCodigos(M, ac, uma, sel) {
    const op = [['ir', 'Código do resultado'], ['cd', 'Code do SIGA']].concat(uma ? [] : [['r', 'Equipe']]), q = uma && codK === 'r' ? 'ir' : codK, T = M.g[q], min = uma ? 1 : 3, C = T.filter(x => x.n >= min), mx = Math.max(1, ...T.map(x => x.m)), tn = T.reduce((s, x) => s + x.n, 0), md = tn ? T.reduce((s, x) => s + x.t, 0) / tn : 0, nm = q === 'r' ? ['equipe', 'equipes'] : ['código', 'códigos'];
    const lin = x => '<button type="button" class="tm-k" ' + ac(x.k) + ' title="Ver cada uma das ocorrências"><span><b>' + esc(x.nome) + '</b><small>' + esc([x.sub, q === 'r' ? '' : x.sv].filter(Boolean).join(' · ')) + '</small></span><i><u style="width:' + x.m / mx * 100 + '%"></u></i><strong>' + mmin(x.m) + '</strong><em>' + pl(x.n, 'vez', 'vezes') + '</em></button>';
    const dif = x => { const v = Math.round(x.m - md); return v === 0 ? 'na média' : (v > 0 ? '+' : '−') + Math.abs(v) + ' min'; };
    const L = C.length > 10 ? [['Maiores tempos médios', C.slice(0, 5)], ['Menores tempos médios', C.slice(-5).reverse()]] : [['Do maior para o menor tempo médio', C]];
    return '<div class="ge-tf"><div class="seg sm" role="group" aria-label="Classificar por">' + op.map(x => '<button type="button" ' + sel(x[0]) + ' aria-pressed="' + (q === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' + (T.length ? '<span class="ge-nt">' + pl(T.length, nm[0], nm[1]) + ' · média geral ' + mmin(md) + (q === 'r' ? ' · só fiscalização' : '') + '</span>' : '') + '</div>' +
      (!T.length ? '<div class="empty">Nenhum lançamento com código aqui.</div>' : (C.length ? '<div class="tm-2' + (L.length > 1 ? '' : ' um') + '">' + L.map(x => '<div><h5 class="tm-h">' + x[0] + '</h5>' + x[1].map(lin).join('') + '</div>').join('') + '</div>' : '') + (min > 1 ? '<p class="ge-nt">Entra na classificação ' + (q === 'r' ? 'a equipe' : 'o código') + ' com pelo menos ' + min + ' execuções. Na lista completa aparecem todos.</p>' : '') +
        '<details class="tm-x"><summary>Comparar ' + (T.length > 1 ? (q === 'r' ? 'todas as ' : 'todos os ') + T.length + ' ' + nm[1] : nm[0]) + '</summary><div class="tw"><table class="utab"><thead><tr><th>' + (q === 'r' ? 'Equipe' : 'Código') + '</th><th>' + (q === 'r' ? 'Base' : 'Descrição') + '</th><th>Serviço</th><th class="n">Vezes</th><th class="n">Tempo médio</th><th class="n">Menor</th><th class="n">Maior</th><th class="n">Contra a média geral</th></tr></thead><tbody>' + T.map(x => '<tr><td><button type="button" class="ge-lk" ' + ac(x.k) + '>' + esc(x.nome) + '</button></td><td>' + esc(x.sub || '–') + '</td><td>' + esc(x.sv) + '</td><td class="n">' + num(x.n) + '</td><td class="n"><b>' + mmin(x.m) + '</b></td><td class="n">' + mmin(x.min) + '</td><td class="n">' + mmin(x.max) + '</td><td class="n">' + dif(x) + '</td></tr>').join('') + '</tbody></table></div></details>');
  }
  /* quadros da tela de Aproveitamento: os dias do período são baixados quando a pessoa chega neles */
  const tmDias = () => [...new Set(R.L.map(x => x.d))].filter(d => DIAS[d]).sort(), tmFalta = () => tmDias().filter(d => !(FIS[d] && FIS[d].v && FIS[d].em === DIAS[d].em));
  function tmLista() { if (TMX && TMX.R === R) return TMX.L; const L = R.L.flatMap(x => DIAS[x.d] ? atvDe(x.r, x.d) : []); TMX = { R, L, M: medias(L) }; return L; }
  let tmIndo = null;
  function tmCarrega() {
    return tmIndo || (tmIndo = (async () => {
      const t0 = tmFalta(); let n = 0;
      for (let i = 0; i < t0.length; i += 6) { await Promise.all(t0.slice(i, i + 6).map(fisP)); n = Math.min(t0.length, i + 6); sec.querySelectorAll('[data-tm] [role=status]').forEach(x => { x.textContent = 'Lendo os lançamentos do SIGA… ' + n + ' de ' + t0.length + ' dias'; }); }
    })().then(() => { tmIndo = null; if (ehSv() && carregado && !carregando && !foto) desenha(); else if (V === 'aprov' && carregado && !carregando) tmFalta().length ? tmVigia() : tmPinta(); }, () => { tmIndo = null; sec.querySelectorAll('[data-tm]').forEach(x => { x.innerHTML = '<div class="empty">Não foi possível ler os lançamentos. <button type="button" class="btn sm" data-ge="tmde">Tentar de novo</button></div>'; }); }));
  }
  const tmCorpo = q => { if (!R.L.length) return ''; if (tmFalta().length) return '<p class="ge-nt" role="status">Lendo os lançamentos do SIGA…</p>'; tmLista(); const ac = k => 'data-ge="tmv" data-v="' + esc(k) + '"'; return q === 's' ? tmServicos(TMX.M, ac) : tmCodigos(TMX.M, ac, false, k => 'data-ge="codK" data-v="' + k + '"'); };
  const tmPinta = () => sec.querySelectorAll('[data-tm]').forEach(x => { x.innerHTML = tmCorpo(x.dataset.tm); });
  const tmOlho = new IntersectionObserver(E => { if (E.some(e => e.isIntersecting)) { tmOlho.disconnect(); tmCarrega(); } }, { rootMargin: '500px' });
  function tmVigia() { tmOlho.disconnect(); const L = sec.querySelectorAll('[data-tm]'); if (L.length && tmFalta().length) L.forEach(x => tmOlho.observe(x)); }
  /* as ocorrências que formam a média */
  let TMV = null;
  function tmVer(f) {
    const L = tmLista().filter(a => fechada(a) && !a.ja && bateF(a, f)).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.r.localeCompare(b.r) || a.i - b.i), V0 = L.filter(a => a.ok), t = V0.map(a => a.f - a.i), s = t.reduce((x, y) => x + y, 0), nm = nomeF(f, L);
    const g = agrupa(V0, a => a.r), E = Object.keys(g).map(r => ({ r, n: g[r].length, m: g[r].reduce((x, a) => x + a.f - a.i, 0) / g[r].length })).sort((a, b) => b.m - a.m); TMV = { nm, L };
    janela(nm, '<p class="ge-nt dt-t">' + dSem(F.de) + ' a ' + dSem(F.ate) + '</p>' + (t.length ? fig([[num(t.length), t.length === 1 ? 'ocorrência' : 'ocorrências'], [mmin(s / t.length), 'tempo médio'], [mmin(t.reduce((x, y) => Math.min(x, y))), 'menor'], [mmin(t.reduce((x, y) => Math.max(x, y))), 'maior']]) : '') + (L.length > t.length ? '<p class="ge-nt">' + pl(L.length - t.length, 'ocorrência está sem hora válida e não entra', 'ocorrências estão sem hora válida e não entram') + ' na média.</p>' : '') +
      (E.length > 1 ? '<h5 class="ap-h5">Por equipe, do maior para o menor tempo</h5><div class="tm-e">' + E.map(x => '<button type="button" data-ge="apeq" data-v="' + x.r + '"><b>' + x.r + '</b><small>' + esc(titulo(equipe(x.r).b)) + ' · ' + pl(x.n, 'vez', 'vezes') + '</small><strong>' + mmin(x.m) + '</strong></button>').join('') + '</div>' : '') +
      '<h5 class="ap-h5">Cada ocorrência</h5>' + (L.length > 300 ? '<p class="ge-nt">Mostrando as 300 mais recentes de ' + num(L.length) + '. O Excel traz todas.</p>' : '') + '<div class="tw md-t at-p"><table class="utab"><thead><tr><th>Data</th><th>Equipe</th><th>Início</th><th>Fim</th><th class="n">Duração</th><th class="n">Deslocamento</th><th>Atividade</th><th>Ordem de serviço</th><th>Resultado</th></tr></thead><tbody>' + L.slice(0, 300).map(a => '<tr><td class="nw">' + dSem(a.d) + '</td><td class="nw">' + a.r + '</td><td class="nw"><b>' + hm(a.i) + '</b></td><td class="nw"><b>' + (a.f == null ? '–' : hm(a.f % 1440)) + '</b></td><td class="n nw">' + (a.ok ? a.f - a.i + ' min' : 'sem hora') + '</td><td class="n nw">' + (a.k ? a.k + ' min' : '–') + '</td><td>' + esc(a.tp) + (a.st === 'não concluído' ? '<small class="ge-sb">não concluída</small>' : '') + '</td><td class="nw">' + esc(a.os || '–') + '</td><td>' + esc(a.ir || '–') + '</td></tr>').join('') + '</tbody></table></div><div class="dt-ac"><button type="button" class="btn" data-ge="xtm">' + svg(IC.dow) + 'Baixar em Excel</button></div>', 'dt tmw');
  }
  const diasAtv = r => R.T.filter(x => x.r === r && DIAS[x.d]).map(x => x.d).sort();
  /* fixo = janela de um dia só: sem troca de dia */
  const caixaAtv = (r, d, fixo) => '<section class="at" data-r="' + r + '" data-d="' + d + '" data-m="d" data-f=""' + (fixo ? ' data-fixo' : '') + '></section>';
  const qtA = L => [['f', 'fiscalização', 'fiscalizações'], ['p', 'pré-inspeção', 'pré-inspeções'], ['m', 'serviço manual', 'serviços manuais']].map(x => [L.filter(a => a.g === x[0]).length, x]).filter(x => x[0]).map(x => pl(x[0], x[1][1], x[1][2])).join(' · ');
  async function pintaAtv(b) {
    const r = b.dataset.r, d = b.dataset.d, per = b.dataset.m === 'p', fixo = 'fixo' in b.dataset, Ds = fixo ? [d] : diasAtv(r), k = Ds.indexOf(d), vez = b.vez = {}, vivo = () => b.vez === vez && b.isConnected;
    const nav = fixo ? '' : '<div class="at-n"><div class="seg" role="group" aria-label="Quanto mostrar"><button type="button" data-atm="d" aria-pressed="' + !per + '">Um dia</button><button type="button" data-atm="p" aria-pressed="' + per + '">Período todo</button></div>' + (per ? '' : '<span class="at-g"><button type="button" class="btn sm" data-atd="' + (Ds[k - 1] || '') + '"' + (k > 0 ? '' : ' disabled') + ' aria-label="Dia anterior">‹</button><select data-ats aria-label="Dia">' + Ds.slice().reverse().map(x => '<option value="' + x + '"' + (x === d ? ' selected' : '') + '>' + dSem(x) + '</option>').join('') + '</select><button type="button" class="btn sm" data-atd="' + (Ds[k + 1] || '') + '"' + (k < Ds.length - 1 ? '' : ' disabled') + ' aria-label="Próximo dia">›</button></span>') + '</div>';
    const x = per ? null : R.T.find(y => y.r === r && y.d === d); let topo = '', a = null;
    if (x) { prepara([x]); const ap = x.ap && !x.ap.erro ? x.ap : null; a = fixo || V === 'aprov' ? ap : null; const c = !fixo && ap && somaA([x]); if (c) topo = fig([[p100(c.p) + '%', 'aproveitamento'], [dur(c.pr), 'em serviço', COR.ok], [dur(c.pa), 'paradas', COR.atr], [hm(x.fs), '1ª fiscalização', x.fs == null ? '' : x.fs > META ? COR.atr : COR.ok]]); }
    const cabL = L => nav + topo + (a ? '<h5 class="ap-h5">Passo a passo ' + (fixo ? 'do dia' : 'de ' + dSem(d)) + '</h5>' + passos(a, L) : '') + '<h5 class="ap-h5 at-tb">Atividades realizadas ' + (per ? 'de ' + dSem(Ds[0]) + ' a ' + dSem(Ds[Ds.length - 1]) : 'em ' + dSem(d)) + '</h5>', cab = cabL(), aviso = t => '<p class="ge-nt" role="status">' + t + '</p>'; let P = [];
    if (!b.firstChild) b.innerHTML = cab + aviso('Carregando as atividades…'); else { b.setAttribute('aria-busy', 'true'); }
    try {
      const Q = per ? Ds.slice().reverse() : [d];
      for (let i = 0; i < Q.length; i += 6) { P.push(...await Promise.all(Q.slice(i, i + 6).map(async y => [y, await atividades(r, y)]))); if (!vivo()) return; if (Q.length > 6) { const s = b.querySelector('[role=status]'); if (s) s.textContent = 'Carregando as atividades… ' + P.length + ' de ' + Q.length + ' dias'; else b.insertAdjacentHTML('afterbegin', aviso('Carregando as atividades…')); } }
    } catch (e) { if (vivo()) { b.removeAttribute('aria-busy'); b.innerHTML = cab + aviso('Não foi possível carregar as atividades. Verifique a internet e tente de novo.') + '<div class="dt-ac"><button type="button" class="btn" data-atm="' + b.dataset.m + '">Tentar de novo</button></div>'; } return; }
    const T = P.flatMap(y => y[1]); if (b.dataset.f && !T.some(y => bateF(y, b.dataset.f))) b.dataset.f = ''; const fi = b.dataset.f, gt = agrupa(T, y => y.tp), pe = t => ({ f: 0, p: 1, m: 2, i: 4 })[gt[t][0].g] ?? (gt[t][0].ap ? 5 : 3);
    const bf = (v, n, q) => '<button type="button" class="btn sm" data-atf="' + esc(v) + '" aria-pressed="' + (fi === v) + '">' + esc(n) + ' <b>(' + num(q) + ')</b></button>';
    const chips = T.length ? '<div class="at-c" role="group" aria-label="Tipo de atividade">' + bf('', 'Todos', T.length) + Object.keys(gt).sort((y, z) => pe(y) - pe(z) || gt[z].length - gt[y].length).map(y => bf('s|' + y, y, gt[y].length)).join('') + (fi && !fi.startsWith('s|') ? bf(fi, nomeF(fi, T), T.filter(y => bateF(y, fi)).length) : '') + '</div>' : '';
    const corpo = P.map(y => { const h = linhasAtv(y[1], fi); return !per ? h : h ? '<tr class="at-d"><td colspan="8"><b>' + dSem(y[0]) + '</b> · ' + (qtA(y[1]) || 'sem fiscalização') + '</td></tr>' + h : ''; }).join('');
    b.removeAttribute('aria-busy');
    const M = medias(T), acA = k => 'data-atf="' + esc(k) + '" data-vai', aberto = !!b.querySelector('.tm-x[open]');
    b.innerHTML = cabL(per ? null : T) + (T.length ? chips + '<div class="tw md-t' + (per ? ' at-p' : '') + '"><table class="utab"><thead><tr><th>Início</th><th>Fim</th><th class="n">Duração</th><th class="n">Deslocamento</th><th>Atividade</th><th>Ordem de serviço</th><th>Resultado</th><th>Situação</th></tr></thead><tbody>' + corpo + '</tbody></table></div>' : aviso('Nenhuma atividade desta equipe no SIGA ' + (per ? 'neste período.' : 'neste dia.'))) +
      (M.n ? '<section class="tm-j"><h5 class="ap-h5">Tempo médio por serviço</h5>' + tmServicos(M, acA) + '<h5 class="ap-h5">Tempo médio por código</h5>' + tmCodigos(M, acA, true, k => 'data-atk="' + k + '"') + '</section>' : ''); if (aberto) { const q = b.querySelector('.tm-x'); if (q) q.open = true; }
  }
  const ligaAtv = () => dlg.querySelectorAll('.at').forEach(pintaAtv);
  function cliqueAtv(e) {
    const q = e.target.closest('[data-atd],[data-atm],[data-atf],[data-atk]'); if (!q) return false; const b = dlg.querySelector('.at'), D = q.dataset; if (!b || q.disabled) return true;
    const dentro = b.contains(q), c = dentro ? D.atm ? '[data-atm="' + D.atm + '"]' : D.atf != null ? '[data-atf="' + D.atf + '"]' : '[aria-label="' + q.getAttribute('aria-label') + '"]' : '';
    if (D.atk) { codK = D.atk; pintaAtv(b).then(() => { const f = b.querySelector('[data-atk="' + codK + '"]'); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } }); return true; }
    if ('vai' in D) { b.dataset.f = b.dataset.f === D.atf ? '' : D.atf; pintaAtv(b).then(() => { const h = b.querySelector('.at-tb'), f = b.querySelector('.at-c [aria-pressed=true]'); if (f) f.focus({ preventScroll: true }); if (h) h.scrollIntoView({ block: 'start' }); }); return true; }
    if (D.atm) b.dataset.m = D.atm; else if (D.atf != null) b.dataset.f = D.atf; else { b.dataset.d = D.atd; b.dataset.m = 'd'; }
    pintaAtv(b).then(() => { const f = c && b.querySelector(c); if (f && !f.disabled && (document.activeElement === document.body || !document.activeElement)) f.focus({ preventScroll: true }); }); if (!dentro) b.scrollIntoView({ block: 'start' }); return true;
  }
  function verEquipe(r) {
    const l = R.T.filter(x => x.r === r).sort((a, b) => a.d < b.d ? 1 : -1), c = conta(l), q = R.eqs.find(x => x.r === r); if (!q) return;
    janela(r, '<p class="ge-nt">' + esc(titulo(q.b)) + (q.sup ? ' · supervisor ' + esc(titulo(q.sup)) : '') + (q.coo ? ' · coordenador ' + esc(titulo(q.coo)) : '') + '</p><div class="ge-plc"><span><b>' + perc(c.ok, c.ini) + '</b>no horário</span><span><b>' + hm(media(c.hs)) + '</b>horário médio</span><span><b>' + c.falta + '</b>' + (c.falta === 1 ? 'falta' : 'faltas') + '</span><span><b>' + c.indisp + '</b>' + (c.indisp === 1 ? 'dia indisponível' : 'dias indisponíveis') + '</span></div>' +
      caixaAtv(r, l.some(x => x.d === DIA) ? DIA : (l.find(x => DIAS[x.d]) || l[0] || { d: ULT }).d) + '<h5 class="ap-h5">Todos os dias do período</h5>' +
      leg([['var(--ate)', 'até 08:30'], ['var(--nao)', 'depois das 08:30']], '1ª fiscalização') + '<div class="tw"><table class="utab"><thead><tr><th>Data</th><th>Checklist</th><th>1ª fiscalização</th><th>Cidade</th><th class="n">Serviços</th><th>Ocorrência</th></tr></thead><tbody>' + l.map(x => '<tr><td class="nw">' + (DIAS[x.d] ? '<button type="button" class="at-b" data-atd="' + x.d + '" title="Ver as atividades deste dia">' + dSem(x.d) + '</button>' : dSem(x.d)) + '</td><td>' + hm(x.chk) + '</td><td>' + (x.fs != null ? '<span class="pill ' + (x.fs <= META ? 'ate' : 'nao') + '">' + hm(x.fs) + '</span>' + (fsMan(x) ? ' <small>manual</small>' : '') : '<span class="pill nd">' + (x.st === 'PLA' ? 'PLA / folga' : x.st === 'FORA' ? 'fora da escala' : 'não iniciou') + '</span>') + '</td><td>' + esc(titulo(x.cid)) + '</td><td class="n">' + x.serv + (nMan(x) ? '<small class="ge-sb">' + pl(nMan(x), 'manual', 'manuais') + '</small>' : '') + '</td><td>' + (x.oc ? esc(x.oc.m) + (x.oc.t && limpo(x.oc.t) !== limpo(x.oc.m) ? '<small class="ge-sb">' + esc(x.oc.t) + '</small>' : '') : x.st === 'SEM' ? 'sem registro no SIGA' : x.st === 'PI' ? 'só pré-inspeção' : '') + '</td></tr>').join('') + '</tbody></table></div>');
  }
  /* uma porta só: a pessoa escolhe dentro da janela se vai lançar o dia ou um caso avulso */
  const T_LANCA = 'Lançar falta ou ocorrência', escolhe = (v, d) => '<div class="seg ld-m" role="group" aria-label="O que você quer lançar" data-d="' + d + '">' + [['dia', 'Faltas do dia', 'várias equipes de uma vez'], ['uma', 'Uma equipe só', 'caso avulso, em qualquer data']].map(x => '<button type="button" data-lq="' + x[0] + '" aria-pressed="' + (v === x[0]) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div>';
  function reabre(f) { pilha = []; if (dlg.hidden) return f(); const v = volta; dlg.hidden = true; f(); volta = v; }
  function formulario(chave, dia) {
    const [r, d] = (chave || '|').split('|'), it = d ? (JUST[d.slice(0, 7)] || {}).itens || {} : {}, M = Object.keys(it).filter(k => k.startsWith(r + '|' + d + '|')), x = M[0] ? it[M[0]] : null, at = R.T.find(y => y.r === r && y.d === d), oc = at && at.oc;
    const m = x ? x.m : oc && GR_DE[oc.m] ? oc.m : 'Falta de colaborador', P = fiscais().sort((a, b) => a.eq.localeCompare(b.eq, 'pt-BR'));
    janela(x ? 'Editar ocorrência' : chave ? 'Corrigir ocorrência' : T_LANCA, (chave ? '' : escolhe('uma', dia || ULT)) + '<form id="ge-form" class="ge-form" data-k="' + esc(M[0] || '') + '"><div class="fld"><label for="gf-r">Equipe</label><select id="gf-r" required' + (r ? ' disabled' : '') + '>' + opts(R.eqs.map(y => y.r), r, 'Escolha') + '</select></div><div class="fld"><label for="gf-d">Data <span id="gf-s">' + SEM[diaSem(d || dia || ULT)] + '</span></label><input type="date" id="gf-d" required max="' + hoje() + '" min="2026-03-02" value="' + (d || dia || ULT) + '"' + (d ? ' disabled' : '') + '></div>' +
      '<div class="fld"><label for="gf-m">Motivo</label><select id="gf-m">' + ['FALTA', 'IND', 'PLA'].map(g => '<optgroup label="' + GRUPOS[g] + (g === 'PLA' ? ' (não conta)' : '') + '">' + MOTIVOS.filter(y => y[1] === g).map(y => '<option' + (y[0] === m ? ' selected' : '') + '>' + y[0] + '</option>').join('') + '</optgroup>').join('') + '</select></div>' +
      '<div class="fld"><label for="gf-c">Colaborador (opcional)</label><input type="text" id="gf-c" list="gf-cl" autocomplete="off" placeholder="Nome ou chapa" value="' + (x && x.c ? esc(x.c + (x.ch ? ' · ' + x.ch : '')) : '') + '"><datalist id="gf-cl">' + P.map(y => '<option value="' + esc(y.eq + ' · ' + y.c) + '">').join('') + '</datalist></div>' +
      '<div class="fld ge-lg"><label for="gf-t">Observação</label><input type="text" id="gf-t" maxlength="160" value="' + esc(x ? x.t : oc ? oc.t : '') + '"></div><p class="ge-nt ge-lg">Este registro vale sobre a planilha e o SIGA para esta equipe neste dia.</p><div class="ge-ac ge-lg"><button class="btn primary" type="submit">Salvar</button>' + (x ? '<button class="btn" type="button" data-gdel>Excluir registro</button>' : '') + '<span class="ge-nt" id="gf-e" role="alert"></span></div></form>');
  }
  /* ---------- lançamento do dia: o site lista quem não trabalhou e a pessoa só escolhe o motivo ---------- */
  function ldLinha(r, d) {
    const D = DIAS[d], e = D && D.eq[r], oc = ocorrencia(r, d, e), q = equipe(r), man = oc && oc.o === 'M', m = oc && GR_DE[oc.m] ? oc.m : '', p = man ? oc.man[0] : null;
    const diz = e && e[3] ? 'fez ' + pl(e[3], 'serviço', 'serviços') + ' neste dia' : man ? 'lançado no site' + (p.por ? ' por ' + p.por : '') : oc ? (oc.o === 'P' ? 'na planilha' : 'no SIGA') + ': ' + (oc.t || 'sem motivo') : e && e[5] ? 'só fez pré-inspeção' : D ? 'nada registrado no SIGA' : 'relatório deste dia ainda não enviado';
    return '<div class="ld-r' + (oc ? ' tem' : '') + '" data-r="' + r + '" data-k="' + esc(man ? oc.k : '') + '"><div class="ld-e"><b>' + r + '</b><small>' + esc(titulo(q.b)) + ' · ' + esc(diz) + '</small></div>' +
      '<select data-l="m" aria-label="Motivo de ' + r + '"><option value="">' + (man ? 'Apagar lançamento' : oc ? 'Manter como está' : 'Sem lançamento') + '</option>' + ['FALTA', 'IND', 'PLA'].map(g => '<optgroup label="' + GRUPOS[g] + (g === 'PLA' ? ' (não conta)' : '') + '">' + MOTIVOS.filter(y => y[1] === g).map(y => '<option' + (man && y[0] === m ? ' selected' : '') + '>' + y[0] + '</option>').join('') + '</optgroup>').join('') + '</select>' +
      '<input type="text" data-l="c" list="ld-cl" autocomplete="off" placeholder="Colaborador (opcional)" aria-label="Colaborador de ' + r + '" value="' + (p && p.c ? esc(p.c + (p.ch ? ' · ' + p.ch : '')) : '') + '">' +
      '<input type="text" data-l="t" maxlength="160" placeholder="Observação" aria-label="Observação de ' + r + '" value="' + esc(p ? p.t || '' : '') + '"></div>';
  }
  const ldVal = x => [...x.querySelectorAll('[data-l]')].map(y => y.value.trim()).join('|');
  const ldMudou = () => [...dlg.querySelectorAll('.ld-r')].filter(x => ldVal(x) !== x.dataset.ini);
  function lancaDia(d) {
    const todos = Object.keys(DIAS).sort(), min = todos[0] || d, D = DIAS[d], trab = e => e && (e[3] || e[5]), jan = todos.filter(x => x <= d && x >= mais(d, -JANELA)), livre = q => diaSem(d) === 6 || diaSem(d) === 0 || ehFeriado(d, q.b);
    const Q = R.eqs.filter(q => { const e = D && D.eq[q.r]; return (!e || !e[3]) && (ocorrencia(q.r, d, e) || D && !livre(q) && jan.some(x => trab(DIAS[x].eq[q.r]))); }).sort((a, b) => a.b.localeCompare(b.b) || a.r.localeCompare(b.r)), ja = new Set(Q.map(q => q.r));
    const P = fiscais().sort((a, b) => a.eq.localeCompare(b.eq, 'pt-BR')), nt = !D ? 'O FIS deste dia ainda não foi enviado. Você já pode lançar escolhendo a equipe abaixo. O lançamento aparece no painel quando o FIS entrar.' : Q.length ? pl(Q.length, 'equipe não fez serviço', 'equipes não fizeram serviço') + ' neste dia. Escolha o motivo só de quem faltou ou ficou indisponível.' : 'Nenhuma equipe ficou sem serviço neste dia.';
    reabre(janelaDia);
    function janelaDia() {
      janela(T_LANCA, escolhe('dia', d) + '<form id="ge-dia" class="ld" data-d="' + d + '"><div class="ld-t"><button type="button" class="btn sm" data-ld="' + mais(d, -1) + '"' + (d <= min ? ' disabled' : '') + ' aria-label="Dia anterior">‹</button><input type="date" id="ld-d" aria-label="Dia" value="' + d + '" min="' + min + '" max="' + hoje() + '"><button type="button" class="btn sm" data-ld="' + mais(d, 1) + '"' + (d >= hoje() ? ' disabled' : '') + ' aria-label="Próximo dia">›</button><b>' + SEM[diaSem(d)] + '</b></div><p class="ge-nt">' + nt + '</p>' +
        '<div class="ld-l">' + Q.map(q => ldLinha(q.r, d)).join('') + '</div><datalist id="ld-cl">' + P.map(y => '<option value="' + esc(y.eq + ' · ' + y.c) + '">').join('') + '</datalist>' +
        '<div class="ld-a"><select id="ld-n" aria-label="Incluir outra equipe">' + opts(R.eqs.map(q => q.r).filter(r => !ja.has(r)), '', '+ Incluir outra equipe') + '</select></div><div class="ld-p"><button class="btn primary" type="submit" disabled>Salvar</button><span class="ge-nt" id="ld-e" role="status">Nada alterado ainda.</span></div></form>', 'ldm');
      dlg.querySelectorAll('.ld-r').forEach(x => { x.dataset.ini = ldVal(x); });
    }
  }
  const ldConta = () => { const n = ldMudou().length; dlg.querySelector('#ge-dia [type=submit]').disabled = !n; el('ld-e').textContent = n ? pl(n, 'equipe alterada', 'equipes alteradas') + ', falta salvar.' : 'Nada alterado ainda.'; };
  const ldVai = d => { if (ldMudou().length) { el('ld-e').textContent = 'Salve este dia antes de mudar de data.'; el('ld-d').value = el('ge-dia').dataset.d; return; } if (d && d >= el('ld-d').min && d <= hoje()) lancaDia(d); else el('ld-d').value = el('ge-dia').dataset.d; };
  dlg.addEventListener('input', e => { if (e.target.closest('.ld-r')) ldConta(); });
  dlg.addEventListener('change', e => {
    if (e.target.matches('[data-ats]')) { const b = e.target.closest('.at'); b.dataset.d = e.target.value; pintaAtv(b).then(() => { const q = b.querySelector('[data-ats]'); if (q) q.focus({ preventScroll: true }); }); return; }
    if (e.target.id === 'gf-d') { el('gf-s').textContent = e.target.value ? SEM[diaSem(e.target.value)] : ''; return; }
    if (e.target.id === 'ld-d') return ldVai(e.target.value);
    if (e.target.id === 'ld-n' && e.target.value) { const r = e.target.value, L = dlg.querySelector('.ld-l'); L.insertAdjacentHTML('beforeend', ldLinha(r, el('ge-dia').dataset.d)); const x = L.lastElementChild; x.dataset.ini = ldVal(x); e.target.querySelector('option[value="' + r + '"]').remove(); e.target.value = ''; x.querySelector('select').focus(); }
  });
  async function salvaDia(fm) {
    const d = fm.dataset.d, L = ldMudou(), bt = fm.querySelector('[type=submit]'), v = (x, k) => x.querySelector('[data-l=' + k + ']').value.trim(), sem = L.find(x => !v(x, 'm') && !x.dataset.k);
    if (sem) { el('ld-e').textContent = 'Escolha o motivo de ' + sem.dataset.r + '.'; sem.querySelector('select').focus(); return; }
    bt.disabled = true; el('ld-e').textContent = 'Salvando…';
    const por = (window.FAROL_CONTA && window.FAROL_CONTA.sessao || {}).nome || '', em = new Date().toISOString();
    try {
      await gravaMes(d.slice(0, 7), M => { for (const x of L) { if (x.dataset.k) delete M.itens[x.dataset.k]; const m = v(x, 'm'); if (!m) continue; const [c, ch] = v(x, 'c').split(' · ').map(y => y.trim()); M.itens[x.dataset.r + '|' + d + '|' + (ch || limpo(c) || 'equipe').replace(/\|/g, ' ')] = { o: 'M', m, t: v(x, 't'), c: c || '', ch: ch || '', por, em }; } });
      desenha(); lancaDia(d); el('ld-e').textContent = pl(L.length, 'equipe salva', 'equipes salvas') + ' em ' + dSem(d) + '.' + (DIAS[d] ? '' : ' Aparece no painel quando o FIS deste dia entrar.'); toast('Lançamento salvo.');
    } catch (er) { el('ld-e').textContent = 'Não foi possível salvar: ' + er.message; bt.disabled = false; }
  }
  /* grava no mês, sempre relendo antes para não apagar o que outra pessoa salvou */
  async function gravaMes(m, f) { const j = await api('doc?c=gere_faltas&id=' + m), d = j.existe ? j.dados : { itens: {} }; d.itens = d.itens || {}; f(d); await api('doc?c=gere_faltas', { body: { id: m, dados: d } }); JUST[m] = d; }
  dlg.addEventListener('click', async e => {
    if (e.target.closest('[data-gfoto]')) { fotoJanela(); return; }
    if (e.target.closest('[data-gv]')) { const [h, y] = pilha.pop(); dlg.innerHTML = h; const c = dlg.querySelector('.modal-bd'); if (c) c.scrollTop = y; dlg.querySelector('.fecha').focus({ preventScroll: true }); ligaAtv(); return; }
    if (cliqueAtv(e)) return;
    const g = e.target.closest('[data-ge]'); if (g) { const a = g.dataset.ge; if (!['det', 'eq', 'apeq', 'xtm', 'svd', 'xsv'].includes(a)) fecha(); A[a](g.dataset.v, g); return; }
    if (e.target === dlg || e.target.closest('[data-gx]')) return fecha();
    const lq = e.target.closest('[data-lq]'); if (lq) {
      if (lq.getAttribute('aria-pressed') === 'true') return; const dq = lq.parentNode.dataset.d, uma = lq.dataset.lq === 'uma';
      if (uma && ldMudou().length) { el('ld-e').textContent = 'Salve este dia antes de trocar.'; return; }
      if (uma) reabre(() => formulario('', dq)); else lancaDia(dq); dlg.querySelector('[data-lq="' + lq.dataset.lq + '"]').focus(); return;
    }
    const nd = e.target.closest('[data-ld]'); if (nd) return ldVai(nd.dataset.ld);
    const b = e.target.closest('[data-gdel]'); if (!b) return;
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar exclusão'; return; }
    const k = el('ge-form').dataset.k; b.disabled = true;
    try { await gravaMes(k.split('|')[1].slice(0, 7), d => { delete d.itens[k]; }); fecha(); desenha(); toast('Registro excluído.'); } catch (er) { el('gf-e').textContent = er.message; b.disabled = false; }
  });
  dlg.addEventListener('submit', async e => {
    e.preventDefault(); if (e.target.id === 'ge-dia') return salvaDia(e.target); if (e.target.id === 'sv-form') return svSalva(e.target);
    const r = el('gf-r').value, d = el('gf-d').value, [c, ch] = el('gf-c').value.split(' · ').map(x => x.trim()), ant = e.target.dataset.k, bt = e.target.querySelector('[type=submit]');
    if (!r || !d) { el('gf-e').textContent = 'Escolha a equipe e a data.'; return; }
    bt.disabled = true; const k = r + '|' + d + '|' + (ch || limpo(c) || 'equipe').replace(/\|/g, ' ');
    try { await gravaMes(d.slice(0, 7), x => { if (ant) delete x.itens[ant]; x.itens[k] = { o: 'M', m: el('gf-m').value, t: el('gf-t').value.trim(), c: c || '', ch: ch || '', por: (window.FAROL_CONTA && window.FAROL_CONTA.sessao || {}).nome || '', em: new Date().toISOString() }; }); fecha(); desenha(); toast('Ocorrência salva.'); } catch (er) { el('gf-e').textContent = er.message; bt.disabled = false; }
  });

  /* ---------- planilha de faltas: só a aba de justificativas, reconhecida pelas colunas ---------- */
  function leJust(buf) {
    const nomes = XLSX.read(buf, { type: 'array', bookSheets: true }).SheetNames, alvo = nomes.filter(n => /^JUSTIFICATIVAS?$/.test(limpo(n))), usa = alvo.length ? alvo : nomes.filter(n => /JUSTIF|FALTA|OCORR/.test(limpo(n)));
    if (!usa.length) throw new Error('Não achei a aba JUSTIFICATIVAS nesta planilha.');
    const wb = XLSX.read(buf, { type: 'array', sheets: usa, cellFormula: false, cellHTML: false, cellStyles: false });
    for (const n of usa) {
      const A = XLSX.utils.sheet_to_json(wb.Sheets[n] || {}, { header: 1, raw: true, defval: '' }), hi = A.slice(0, 15).findIndex(l => l.some(x => /^PREFIXOS?$|^EQUIPE$|^RECURSO$/.test(limpo(x))) && l.some(x => limpo(x) === 'DATA') && l.some(x => /^JUSTIFICATIVAS?$|^MOTIVO$/.test(limpo(x))));
      if (hi < 0) continue;
      const H = A[hi].map(limpo), p = H.findIndex(x => /^PREFIXOS?$|^EQUIPE$|^RECURSO$/.test(x)), dt = H.indexOf('DATA'), j = H.findIndex(x => /^JUSTIFICATIVAS?$|^MOTIVO$/.test(x)), out = {}; let rep = 0, inv = 0;
      for (const l of A.slice(hi + 1)) {
        const r = String(l[p] || '').replace(/\s+/g, '').toUpperCase(), v = l[dt]; if (!r && !v) continue;
        let d = ''; if (typeof v === 'number' && v > 40000) d = new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10); else { const m = /^(\d{2})\/(\d{2})\/(\d{2,4})/.exec(String(v)); if (m) d = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2] + '-' + m[1]; }
        if (!/^MA-[A-Z]{3}-[FJ]\d{3}[A-Z]$/.test(r) || !d || !String(l[j] || '').trim()) { inv++; continue; }
        const k = r + '|' + d; if (out[k]) rep++; out[k] = { o: 'P', t: String(l[j]).trim().slice(0, 160) };
      }
      if (Object.keys(out).length) return { out, rep, inv };
    }
    throw new Error('A aba precisa ter as colunas PREFIXOS, DATA e JUSTIFICATIVAS preenchidas.');
  }
  async function importa(arq) {
    const msg = t => { if (el('ge-msg')) el('ge-msg').textContent = t; };
    msg('Lendo “' + arq.name + '”… arquivos grandes podem levar alguns segundos.'); await new Promise(r => setTimeout(r, 60));
    try {
      if (typeof XLSX === 'undefined') throw new Error('O leitor de Excel ainda está carregando. Tente de novo em instantes.');
      const { out, rep, inv } = leJust(await arq.arrayBuffer()), M = {}; for (const k in out) { const m = k.split('|')[1].slice(0, 7); (M[m] = M[m] || {})[k] = out[k]; }
      const ms = Object.keys(M).sort();
      for (const m of ms) { msg('Salvando ' + m.slice(5) + '/' + m.slice(0, 4) + '…'); await gravaMes(m, d => { for (const k in d.itens) if (d.itens[k].o === 'P') delete d.itens[k]; Object.assign(d.itens, M[m]); d.arq = arq.name; d.arqEm = new Date().toISOString(); }); }
      desenha(); msg(pl(Object.keys(out).length, 'justificativa salva', 'justificativas salvas') + ', de ' + ms[0].slice(5) + '/' + ms[0].slice(0, 4) + ' a ' + ms[ms.length - 1].slice(5) + '/' + ms[ms.length - 1].slice(0, 4) + (rep ? ' · ' + pl(rep, 'repetida contada', 'repetidas contadas') + ' uma vez' : '') + (inv ? ' · ' + pl(inv, 'linha incompleta ignorada', 'linhas incompletas ignoradas') : '') + '.');
    } catch (e) { msg('Não foi possível enviar: ' + e.message); }
  }
  function baixa(nome, aba, A) { if (typeof XLSX === 'undefined') return toast('O Excel ainda está carregando.'); const ws = XLSX.utils.aoa_to_sheet(A), wb = XLSX.utils.book_new(); ws['!cols'] = A[0].map((h, i) => ({ wch: Math.min(40, Math.max(10, ...A.slice(0, 200).map(l => String(l[i] == null ? '' : l[i]).length + 2))) })); XLSX.utils.book_append_sheet(wb, ws, aba); XLSX.writeFile(wb, nome + ' ' + F.de + ' a ' + F.ate + '.xlsx'); }

  /* ---------- Serviços e Valores: página própria, logo abaixo de Equipes em Campo no menu. Mesmos dados e filtros ----------
     Serviços: só quantidades. Valores: só R$. O único valor usado é o da falta (gere_faltas, documento "cfg"), cadastrado no site:
     - faltas: as da planilha FALTAS ou lançadas no site, em dia útil (PLA, folga, sábado, domingo e feriado não contam), uma por equipe por dia;
     - produção: dia útil com serviço e sem falta vale o mesmo valor, dividido entre os serviços do dia pelo tempo de cada um. */
  const SVS = ['serv', 'valor'], Q_SV = 'Serviços feitos', Q_SP = 'Equipes e processos', Q_SD = 'Serviços por dia', Q_VC = 'Controle de faltas', Q_VE = 'Produção e faltas por equipe', Q_VS = 'Valor por serviço', Q_VP = 'Valor por processo', Q_VM = 'Faltas por motivo', Q_VD = 'Valor por dia';
  const naSv = () => { try { return pag().id === 'gere-sv'; } catch (e) { return false; } }, ehSv = () => SVS.includes(V), VPROD = '#2a8f30', VFAL = '#c8102e';
  const PROC = [['f', 'Fiscalização', AP.F[1]], ['p', 'Pré-inspeção', AP.P[1]], ['m', 'Serviço manual', AP.D[1]], ['o', 'Outros serviços', AP.O[1]]], nomePr = k => PROC.find(x => x[0] === k)[1];
  const brl = v => v == null ? '–' : 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), brl0 = v => 'R$ ' + num(Math.round(v)), dec = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const vFalta = () => { const v = JUST.cfg && +JUST.cfg.valor; return v > 0 ? v : null; };
  const util = x => diaSem(x.d) > 0 && diaSem(x.d) < 6 && !ehFeriado(x.d, x.b);
  const ehFalta = x => !!x.oc && util(x) && (x.oc.g === 'FALTA' || x.oc.g === 'IND') && (x.oc.o === 'P' || x.oc.o === 'M' && !x.serv);
  let SVM = null, alvoS = 'r', todosS = {}, mesC = '', SVX = null;
  function svTroca() { if (naSv() === ehSv()) return; let g = ''; try { g = localStorage.getItem(naSv() ? 'gere.sv' : 'gere.v'); } catch (e) {} const L = naSv() ? SVS : VS; V = L.includes(g) ? g : L[0]; exp = ''; }
  function svDados() {
    if (SVM && SVM.R === R) return SVM;
    const vf = vFalta(), S = tmLista().filter(a => fechada(a) && !a.ja && !SO_APOIO(a)), desc = {}, T = new Map(R.L.map(x => [x.r + '|' + x.d, x])), D = [], E = [];
    for (const a of S) { const c = codIr(a); if (c && c[1] && a.st !== 'manual' && !desc[c[0]]) desc[c[0]] = c[1]; }
    const G = agrupa(S, a => a.r + '|' + a.d);
    for (const a of S) { const c = codIr(a); a.b = T.get(a.r + '|' + a.d).b; a.pr = 'fpm'.includes(a.g) ? a.g : 'o'; a.sk = c ? c[0] : '~' + a.tp; a.sn = c ? desc[c[0]] || (/^\d+$/.test(c[0]) ? 'Código ' + c[0] : c[0]) : a.g === 'p' ? 'Pré-inspeção' : a.tp + ' sem código'; a.sc = c && /^\d+$/.test(c[0]) ? c[0] : ''; a.v = 0; }
    for (const x of R.L) {
      const l = G[x.r + '|' + x.d] || [], f = ehFalta(x), p = !f && l.length > 0 && util(x); if (f) E.push(x);
      D.push({ x, r: x.r, b: x.b, d: x.d, n: l.length, f, p, vp: p && vf ? vf : 0, vf: f && vf ? vf : 0, sj: util(x) && x.prev && !l.length && !f });
      if (p && vf) { const w = l.map(a => a.ok ? Math.max(1, a.f - a.i) : 1), t = w.reduce((s, y) => s + y, 0); l.forEach((a, i) => { a.v = vf * w[i] / t; }); }
    }
    const soma = (l, k) => l.reduce((s, y) => s + y[k], 0);
    return SVM = { R, S, D, E, vf, soma, vp: soma(D, 'vp'), vfl: soma(D, 'vf'), dc: D.filter(y => y.n).length, sj: D.filter(y => y.sj).length };
  }
  const svAc = k => 'data-ge="svd" data-v="' + esc(k) + '"', porS = (S, k) => Object.entries(agrupa(S, a => a[k])).map(([q, l]) => ({ q, l }));
  const svCart = (cls, t, corpo, k) => cart(cls, t, corpo, k).replace('data-ge="det"', 'data-ge="svd"');
  /* linha de classificação: nome, barra com o valor principal e até 4 colunas */
  const svCab = (a, b, C) => '<div class="tm-r tm-c sv-r sv-c1" style="--n:' + C.length + '" aria-hidden="true"><span>' + a + '</span><span>' + b + '</span>' + C.map(c => '<span>' + c + '</span>').join('') + '</div>';
  const svLin = (i, x, C) => '<button type="button" class="tm-r sv-r" style="--n:' + C.length + '" ' + x.ac + '><span class="tm-n"><em>' + (i + 1) + '</em><b>' + esc(x.n) + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</b></span><span class="tm-b"><i>' + x.seg.filter(q => q[0]).map(q => '<u style="width:' + q[0] + '%;background:' + q[1] + '" title="' + esc(q[2] || '') + '"></u>').join('') + '</i><strong>' + x.v + '</strong></span>' + x.c.map((c, k) => '<span data-t="' + C[k] + '">' + c + '</span>').join('') + '</button>';
  const svLista = (q, a, b, C, L) => !L.length ? '<div class="empty">Nada neste período.</div>' : '<div class="tm-t">' + svCab(a, b, C) + L.slice(0, todosS[q] || inteiro(q) ? L.length : 10).map((x, i) => svLin(i, x, C)).join('') + '</div>' + (L.length > 10 && !inteiro(q) ? '<button type="button" class="btn sm sv-m" data-ge="todosS" data-v="' + q + '">' + (todosS[q] ? 'Mostrar menos' : 'Ver todos (' + L.length + ')') + '</button>' : '');
  const svAlvo = () => '<div class="seg sm" role="group" aria-label="Comparar">' + [['r', 'Equipes'], ['b', 'Bases']].map(o => '<button type="button" data-ge="alvoS" data-v="' + o[0] + '" aria-pressed="' + (alvoS === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
  const svEq = k => alvoS === 'b' ? titulo(k) : k, svSub = k => alvoS === 'b' ? '' : titulo(equipe(k).b), svCod = a => [a.sc && a.sn !== 'Código ' + a.sc ? 'código ' + a.sc : ''];
  const svSubS = l => svCod(l[0]).concat([...new Set(l.map(a => a.pr))].map(nomePr)).filter(x => x && x !== l[0].sn).join(' · ');
  /* colunas no tempo: por dia; período longo vira semana ou mês. Clique na coluna abre os registros */
  function svColunas(L, seg, rot) {
    const ds = R.dias, n = ds.length, modo = n <= 31 ? 'd' : n <= 130 ? 's' : 'm', ch = d => modo === 'd' ? d : modo === 'm' ? d.slice(0, 7) : mais(d, -((diaSem(d) + 6) % 7)), g = agrupa(L, x => ch(x.d)), K = [...new Set(ds.map(ch))], P = K.map(k => ({ k, s: seg(g[k] || []).filter(q => q[0]) })), tot = p => p.s.reduce((a, b) => a + b[0], 0), mx = Math.max(1, ...P.map(tot));
    return '<div class="tw"><div class="sv-g" style="min-width:' + K.length * 46 + 'px">' + P.map(p => {
      const t = tot(p), nm = modo === 'm' ? p.k.slice(5) + '/' + p.k.slice(0, 4) : (modo === 's' ? 'semana de ' : '') + dSem(p.k);
      return '<button type="button" ' + svAc((modo === 'd' ? 'd|' : 'D' + modo + '|') + p.k) + (t ? '' : ' disabled') + ' aria-label="' + esc(nm + ': ' + rot(t)) + '" title="' + esc(nm + ' · ' + p.s.map(q => q[2] + ': ' + rot(q[0])).join(' · ')) + '"><b>' + (t ? rot(t, 1) : '') + '</b><span style="height:' + (t / mx * 150).toFixed(1) + 'px">' + p.s.map(q => '<i style="flex:' + q[0] + ' 1 0;background:' + q[1] + '"></i>').reverse().join('') + '</span><small>' + (modo === 'm' ? p.k.slice(5) + '/' + p.k.slice(2, 4) : p.k.slice(8) + '/' + p.k.slice(5, 7) + '<em>' + (modo === 's' ? 'semana' : SEM[diaSem(p.k)]) + '</em>') + '</small></button>';
    }).join('') + '</div></div>';
  }
  /* ---------- análise: leitura do período, comparação com o período anterior e cruzamentos. Tudo sai dos mesmos registros ---------- */
  const Q_SL = 'O que os números mostram', Q_SC = 'Comparação com o período anterior', Q_SX = 'Equipes e serviços, lado a lado', Q_SW = 'Dia da semana', Q_SH = 'Horário de início', Q_VX = 'Onde e por que se perde', Q_VW = 'Faltas por dia da semana';
  let sCod = 's', sOrd = 'n', vOrd = 'p', svS = '', SVP = null;
  const svSeg = (ac, v, L, r) => '<div class="seg sm" role="group" aria-label="' + r + '">' + L.map(o => '<button type="button" data-ge="' + ac + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
  const svT = l => { const t = l.filter(a => a.ok); return t.length ? t.reduce((s, a) => s + a.f - a.i, 0) / t.length : null; }, svNc = l => l.filter(a => a.st === 'não concluído').length, lista3 = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
  const svLeitura = L => '<div class="dcard">' + cab('band', Q_SL, 'Leitura automática do período e dos filtros escolhidos · clique para ver os registros') + (L.length ? '<div class="sv-i">' + L.map(x => '<' + (x[2] ? 'button type="button" ' + svAc(x[2]) : 'div') + '><b>' + x[0] + '</b><span>' + x[1] + '</span></' + (x[2] ? 'button' : 'div') + '>').join('') + '</div>' : '<div class="empty">Poucos dados para uma leitura.</div>') + '</div>';
  const svSem = (L, v) => { const n = {}; R.dias.forEach(d => { n[diaSem(d)] = (n[diaSem(d)] || 0) + 1; }); const g = agrupa(L, x => diaSem(x.d)); return [1, 2, 3, 4, 5, 6, 0].filter(k => n[k]).map(k => ({ k, n: n[k], l: g[k] || [], m: v(g[k] || []) / n[k] })); };
  function svLerS(M) {
    const S = M.S, n = S.length, o = [], C = porS(S, 'sk').sort((a, b) => b.l.length - a.l.length), P3 = C.slice(0, 3), E = porS(S, 'r').map(x => ({ q: x.q, l: x.l, m: x.l.length / new Set(x.l.map(a => a.d)).size, dt: new Set(x.l.map(a => a.d)).size })).filter(x => x.dt >= Math.min(3, R.dias.length)).sort((a, b) => b.m - a.m), md = n / M.dc, nc = svNc(S);
    if (C.length > 3) o.push(['Onde está o volume', lista3(P3.map(c => esc(c.l[0].sn))) + ' somam <b>' + perc(P3.reduce((s, c) => s + c.l.length, 0), n) + '</b> de tudo o que foi feito.', 's|' + C[0].q]);
    if (E.length > 2) { const a = E[0], z = E[E.length - 1]; o.push(['Maior ritmo', '<b>' + a.q + '</b> faz ' + dec(a.m) + ' serviços por dia. A média das equipes é ' + dec(md) + '.', 'r|' + a.q], ['Menor ritmo', '<b>' + z.q + '</b> faz ' + dec(z.m) + ' por dia, ' + perc(md - z.m, md) + ' abaixo da média.', 'r|' + z.q]); }
    const N = C.filter(c => c.l.length >= 10).map(c => ({ c, p: svNc(c.l) / c.l.length })).sort((a, b) => b.p - a.p)[0]; if (N && N.p > nc / n) o.push(['Onde mais não se conclui', '<b>' + esc(N.c.l[0].sn) + '</b>: ' + perc(svNc(N.c.l), N.c.l.length) + ' não concluídos. No geral são ' + perc(nc, n) + '.', 's|' + N.c.q]);
    const T = C.filter(c => c.l.filter(a => a.ok).length >= 10).map(c => ({ c, t: svT(c.l) })).sort((a, b) => b.t - a.t)[0]; if (T) o.push(['Serviço mais demorado', '<b>' + esc(T.c.l[0].sn) + '</b> leva ' + mmin(T.t) + ' em média. A média geral é ' + mmin(svT(S)) + '.', 's|' + T.c.q]);
    const W = svSem(S, l => l.length).filter(w => w.n > 1 && w.k && w.k < 6).sort((a, b) => b.m - a.m); if (W.length > 2) o.push(['Dia da semana mais forte', '<b>' + DIAX[W[0].k] + '</b>, com ' + num(Math.round(W[0].m)) + ' serviços por dia. O mais fraco é ' + DIAX[W[W.length - 1].k] + ', com ' + num(Math.round(W[W.length - 1].m)) + '.', 'w|' + W[0].k]);
    return svLeitura(o);
  }
  function svLerV(M) {
    const E = M.E, n = E.length, o = [], g = Object.entries(agrupa(E, x => x.r)).sort((a, b) => b[1].length - a[1].length), t3 = g.slice(0, 3), s3 = t3.reduce((s, x) => s + x[1].length, 0), eq = new Set(M.D.filter(y => y.p || y.f).map(y => y.r)).size, mt = Object.entries(agrupa(E, x => x.oc.m)).sort((a, b) => b[1].length - a[1].length)[0], dd = Object.entries(agrupa(E, x => x.d)).sort((a, b) => b[1].length - a[1].length)[0];
    if (n) {
      o.push(['Tamanho da perda', 'De cada R$ 100 possíveis, <b>R$ ' + (M.vfl / (M.vp + M.vfl) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</b> foram perdidos com faltas.', 'f|t|']);
      if (g.length > 3) o.push(['Onde se concentra', lista3(t3.map(x => x[0])) + ' somam <b>' + perc(s3, n) + '</b> das faltas: ' + brl0(s3 * M.vf) + '.', 'f|r|' + t3[0][0]]);
      o.push(['Principal motivo', '<b>' + esc(mt[0]) + '</b>, com ' + pl(mt[1].length, 'falta', 'faltas') + ' e ' + brl0(mt[1].length * M.vf) + ' (' + perc(mt[1].length, n) + ').', 'f|m|' + mt[0]]);
      if (R.dias.length > 1) o.push(['Pior dia', '<b>' + dSem(dd[0]) + '</b>, com ' + pl(dd[1].length, 'falta', 'faltas') + ' e ' + brl0(dd[1].length * M.vf) + ' perdidos.', 'f|d|' + dd[0]]);
    }
    if (eq > 1) o.push(['Equipes sem falta', '<b>' + num(eq - g.length) + '</b> de ' + num(eq) + ' equipes não tiveram nenhuma falta no período.']);
    const e = (JUST[mesC] || {}).eqtl || {}, df = e.c == null || F.base || F.eq || F.sup || F.coo || F.dsem ? null : e.c - E.filter(x => x.d.startsWith(mesC)).length; if (df != null) o.push(['Fechamento com a EQTL', df ? 'Ficou <b>' + dec(Math.abs(df)) + ' ' + (df < 0 ? 'abaixo' : 'acima') + '</b> do nosso controle de ' + mesN(mesC) + ': ' + brl0(Math.abs(df) * M.vf) + '.' : 'Igual ao nosso controle de ' + mesN(mesC) + '.']);
    return svLeitura(o);
  }
  /* período anterior: do dia 1 em diante compara com os mesmos dias do mês anterior; outro recorte, com a mesma quantidade de dias logo antes */
  function svPer() {
    const fim = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate(), n = Math.round((Date.parse(F.ate) - Date.parse(F.de)) / 864e5) + 1;
    if (F.de.slice(8) === '01' && F.de.slice(0, 7) === F.ate.slice(0, 7)) { const u = mais(F.de, -1), m = u.slice(0, 8), k = +F.ate.slice(8); return [m + '01', k === fim(F.ate) ? u : m + String(Math.min(k, fim(u))).padStart(2, '0')]; }
    return [mais(F.de, -n), mais(F.de, -1)];
  }
  const svK = () => [F.de, F.ate, F.base, F.eq, F.sup, F.coo, F.dsem, vFalta()].join('|');
  /* faz a conta em outro período sem mexer no que está na tela */
  function svEm(de, ate, f) { const g = [R, TMX, SVM, F.de, F.ate]; try { F.de = de; F.ate = ate; R = recorta(linhasBase()); TMX = SVM = null; return f(); } finally { [R, TMX, SVM, F.de, F.ate] = g; } }
  const svMed = () => { const M = svDados(), S = M.S, n = S.length, ud = new Set(M.D.filter(y => y.p).map(y => y.d)).size, td = M.D.filter(y => y.p || y.f).length, ds = new Set(S.map(a => a.d)).size; return { n, ds, dia: n / Math.max(1, ds), rit: n / Math.max(1, M.dc), eq: new Set(S.map(a => a.r)).size, t: svT(S), nc: n ? svNc(S) / n * 100 : null, vp: M.vp, vfl: M.vfl, nf: M.E.length, vd: M.vp / Math.max(1, ud), tx: td ? M.E.length / td * 100 : null, ef: new Set(M.E.map(x => x.r)).size }; };
  function svAntes() {
    const k = svK(); if (SVP && SVP.k === k && SVP.b === DIAS && SVP.j === JUST) return SVP; const [de, ate] = svPer(), P = SVP = { k, b: DIAS, j: JUST, de, ate, v: null, ok: false };
    const pronto = () => { P.ok = true; if (SVP === P && ehSv() && !foto) sec.querySelectorAll('[data-cmp]').forEach(x => { x.innerHTML = svCmpT(x.dataset.cmp); }); };
    P.p = (async () => {
      await new Promise(r => setTimeout(r, 60)); const ds = de < '2026-03-02' ? [] : svEm(de, ate, () => R.L.length ? [tmDias(), tmFalta()] : []); if (!ds.length || !ds[0].length) return pronto();
      for (let i = 0; i < ds[1].length; i += 6) { await Promise.all(ds[1].slice(i, i + 6).map(fisP)); if (SVP !== P) return; }
      P.v = svEm(de, ate, svMed); pronto();
    })().catch(() => { P.er = 1; pronto(); });
    return P;
  }
  function svCmpT(q) {
    const P = svAntes(); if (!P.ok) return '<p class="ge-nt" role="status">Comparando com ' + dSem(P.de) + ' a ' + dSem(P.ate) + '…</p>'; if (!P.v) return '<div class="empty">' + (P.er ? 'Não foi possível ler o período anterior.' : 'Não há dados do período anterior para comparar.') + '</div>';
    const a = svMed(), b = P.v, min = v => mmin(v), pc = v => dec(v) + '%';
    /* nome, campo, formato, sentido: 1 subir é bom, -1 subir é ruim, 0 só informa; p = diferença em pontos */
    const L = q === 'serv' ? [['Total de serviços', 'n', num, 1], ['Dias com serviço', 'ds', num, 0], ['Serviços por dia', 'dia', dec, 1], ['Por equipe, por dia', 'rit', dec, 1], ['Equipes com serviço', 'eq', num, 1], ['Tempo médio', 't', min, 0], ['Não concluídos', 'nc', pc, -1, 1]] : [['Valor da produção', 'vp', brl0, 1], ['Produção por dia útil', 'vd', brl0, 1], ['Valor das faltas', 'vfl', brl0, -1], ['Faltas', 'nf', num, -1], ['Faltas a cada 100 dias de equipe', 'tx', dec, -1, 1], ['Equipes com falta', 'ef', num, -1]];
    return '<div class="sv-cp"><div aria-hidden="true"><span></span><span>Agora</span><span>Antes</span><span>Mudança</span></div>' + L.map(([t, k, f, s, p]) => { const x = a[k], y = b[k], d = x == null || y == null ? null : p ? x - y : y ? (x - y) / y * 100 : null, z = d != null && Math.abs(d) < .05; return '<div><span>' + t + '</span><b>' + (x == null ? '–' : f(x)) + '</b><span>' + (y == null ? '–' : f(y)) + '</span><em class="' + (d == null || z || !s ? '' : d * s > 0 ? 'bom' : 'ruim') + '">' + (d == null ? '–' : z ? 'igual' : (d > 0 ? '▲ ' : '▼ ') + dec(Math.abs(d)) + (p ? '' : '%')) + '</em></div>'; }).join('') + '</div><p class="ge-nt">Antes: ' + dSem(P.de) + ' a ' + dSem(P.ate) + ', com os mesmos filtros.' + (q === 'valor' && !b.nf ? ' Não há falta registrada nesse período. Se a planilha dele não foi enviada, a comparação das faltas não vale.' : '') + '</p>';
  }
  const svCmp = () => '<div class="dcard">' + cab('mapa', Q_SC, 'O que melhorou e o que piorou') + '<div data-cmp="' + V + '">' + svCmpT(V) + '</div></div>';
  /* tabela cruzada: quanto mais forte a cor, maior o número. Clique na casa abre os registros */
  function svMat(q, c1, L, C, val, fmt, ac, cor) {
    const m = L.map(l => C.map(c => val(l, c))), mx = Math.max(1, ...m.flat()), N = todosS[q] || inteiro(q) ? L.length : 12;
    return '<div class="sv-rl"><table class="sv-mt"><thead><tr><th>' + c1 + '</th>' + C.map(c => '<th>' + esc(c.n) + (c.s ? '<small>' + esc(c.s) + '</small>' : '') + '</th>').join('') + '<th>Total</th></tr></thead><tbody>' + L.slice(0, N).map((l, i) => '<tr><th>' + esc(l.n) + '</th>' + C.map((c, j) => '<td>' + (m[i][j] ? '<button type="button" ' + svAc(ac(l, c)) + ' style="background:color-mix(in srgb,' + cor + ' ' + Math.round(14 + m[i][j] / mx * 62) + '%,var(--surface))" aria-label="' + esc(l.n + ', ' + c.n + ': ' + fmt(m[i][j])) + '">' + fmt(m[i][j]) + '</button>' : '<i>–</i>') + '</td>').join('') + '<td><b>' + fmt(l.t) + '</b></td></tr>').join('') + '</tbody></table></div>' + (L.length > 12 && !inteiro(q) ? '<button type="button" class="btn sm sv-m" data-ge="todosS" data-v="' + q + '">' + (todosS[q] ? 'Mostrar menos' : 'Ver todos (' + L.length + ')') + '</button>' : '');
  }
  function svCruzaS(M) {
    const C = porS(M.S, 'sk').sort((a, b) => b.l.length - a.l.length), top = C.slice(0, 8).map(c => ({ q: c.q, n: c.l[0].sn, s: c.l[0].sc && c.l[0].sn !== 'Código ' + c.l[0].sc ? 'cód. ' + c.l[0].sc : '' })), L = porS(M.S, alvoS).map(x => ({ q: x.q, n: svEq(x.q), t: x.l.length, g: agrupa(x.l, a => a.sk) })).sort((a, b) => b.t - a.t);
    return '<div class="dcard">' + cab('mapa', Q_SX, 'Quantas vezes cada um fez cada serviço' + (C.length > 8 ? ', nos 8 serviços mais feitos' : '') + ' · clique no número para ver os registros', svAlvo()) + svMat(Q_SX, alvoS === 'b' ? 'Base' : 'Equipe', L, top, (l, c) => (l.g[c.q] || []).length, num, (l, c) => 'x' + alvoS + '|' + l.q + '|' + c.q, AP.F[1]) + (C.length > 8 ? '<p class="ge-nt">O total soma todos os serviços, inclusive os que não aparecem nas colunas.</p>' : '') + '</div>';
  }
  function svCruzaV(M) {
    if (!M.E.length) return ''; const C = Object.entries(agrupa(M.E, x => x.oc.m)).sort((a, b) => b[1].length - a[1].length).map(x => ({ q: x[0], n: x[0] })), L = Object.entries(agrupa(M.E, x => x[alvoS])).map(([q, l]) => ({ q, n: svEq(q), t: l.length * M.vf, g: agrupa(l, x => x.oc.m) })).sort((a, b) => b.t - a.t);
    return '<div class="dcard">' + cab('pes', Q_VX, 'Valor perdido em cada motivo · clique no valor para ver as faltas', svAlvo()) + svMat(Q_VX, alvoS === 'b' ? 'Base' : 'Equipe', L, C, (l, c) => (l.g[c.q] || []).length * M.vf, brl0, (l, c) => 'f|x' + alvoS + '|' + l.q + '~' + c.q, VFAL) + '</div>';
  }
  const svBar = (L, cor, v, s, ac) => { const mx = Math.max(1, ...L.map(x => x.m)); return '<div class="sv-b">' + linhas(L.map(x => ({ n: x.nm, seg: [[x.m / mx * 100, cor]], v: v(x), s: s(x), ac: x.l.length ? svAc(ac + x.k) : '' })), 24) + '</div>'; };
  const svTempos = M => { const h = agrupa(M.S.filter(a => a.ok), a => Math.floor(a.i / 60)), H = Object.keys(h).map(Number).sort((a, b) => a - b).map(k => ({ k, nm: String(k).padStart(2, '0') + 'h às ' + String(k + 1).padStart(2, '0') + 'h', l: h[k], m: h[k].length })), t = H.reduce((s, x) => s + x.m, 0);
    return '<div class="sv-2"><div class="dcard">' + cab('cal', Q_SW, 'Média de serviços em cada dia · clique para ver os registros') + svBar(svSem(M.S, l => l.length).map(w => Object.assign(w, { nm: DIAX[w.k] })), AP.F[1], x => num(Math.round(x.m)), x => num(x.l.length) + ' em ' + pl(x.n, 'dia', 'dias'), 'w|') + '</div><div class="dcard">' + cab('rel', Q_SH, 'Em que hora os serviços começam · clique para ver os registros') + svBar(H, AP.F[1], x => num(x.m), x => perc(x.m, t), 'h|') + '</div></div>'; };

  function servicos() {
    const M = svDados(), S = M.S, n = S.length; if (!n) return '<div class="panel"><div class="empty">Nenhum serviço lançado neste período.</div></div>';
    const eq = new Set(S.map(a => a.r)).size, nc = S.filter(a => a.st === 'não concluído').length, dias = new Set(S.map(a => a.d)).size, C = porS(S, 'sk').sort((a, b) => b.l.length - a.l.length), mx = C[0].l.length, cod = C.find(c => c.l[0].sc) || C[0], P = PROC.map(p => [p, S.filter(a => a.pr === p[0]).length]).filter(x => x[1]);
    if (svS && !C.some(c => c.q === svS)) svS = '';
    const svSel = foto ? '' : '<select id="sv-sel" class="sv-sl" aria-label="Escolher o serviço do ranking"><option value="">Todos os serviços</option>' + C.map(c => '<option value="' + esc(c.q) + '"' + (c.q === svS ? ' selected' : '') + '>' + esc((c.l[0].sc ? c.l[0].sc + ' · ' : '') + c.l[0].sn) + '</option>').join('') + '</select>', SE = svS ? S.filter(a => a.sk === svS) : S;
    const E = porS(SE, alvoS).map(x => ({ q: x.q, l: x.l, dt: new Set(x.l.map(a => a.r + a.d)).size })).sort((a, b) => b.l.length - a.l.length), mE = E[0].l.length, lg = leg(P.map(x => [x[0][2], x[0][1]]));
    const tempo = l => { const t = svT(l); return t == null ? '–' : mmin(t); }, CC = sCod === 'c' ? C.filter(c => c.l[0].sc) : C.slice(), nC = CC.reduce((s, c) => s + c.l.length, 0), ve = c => sOrd === 't' ? svT(c.l) || 0 : sOrd === 'x' ? svNc(c.l) / c.l.length : c.l.length, segs = (l, m) => PROC.map(p => { const k = l.filter(a => a.pr === p[0]).length; return [k / m * 100, p[2], p[1] + ': ' + num(k)]; }).filter(q => q[0]);
    return '<div class="gcs a sv-k">' +
      svCart('h', 'Total de serviços', '<strong class="ap-n">' + num(n) + '</strong><div class="gc-f">' + P.map(x => '<i style="flex:' + x[1] + ';background:' + x[0][2] + '"></i>').join('') + '</div><p>' + num(n - nc) + ' concluídos e ' + num(nc) + ' não concluídos, em ' + pl(dias, 'dia', 'dias') + '</p>', 'tudo|') +
      svCart('', 'Por processo', '<div class="gc-ds">' + P.map(x => par(x[0][1], num(x[1]) + ' <small>' + perc(x[1], n) + '</small>', x[0][2])).join('') + '</div>') +
      svCart('', 'Ritmo das equipes', '<div class="gc-v"><span><strong>' + dec(n / M.dc) + '</strong>serviços<small>por equipe por dia</small></span><span><strong>' + num(eq) + '</strong>' + (eq === 1 ? 'equipe' : 'equipes') + '<small>com serviço no período</small></span></div>') +
      svCart('', 'Serviço com código mais feito', '<div class="gc-n"><strong>' + num(cod.l.length) + '</strong><span>vezes<br>' + perc(cod.l.length, n) + ' do total</span></div>' + par(esc(cod.l[0].sn), cod.l[0].sc ? 'cód. ' + cod.l[0].sc : ''), 's|' + cod.q) + '</div>' +
      '<div class="sv-2">' + svLerS(M) + svCmp() + '</div>' +
      '<div class="dcard">' + cab('lista', Q_SV, (sCod === 'c' ? 'Ranking dos códigos' : 'Ranking dos serviços') + (sOrd === 't' ? ', do mais demorado para o mais rápido' : sOrd === 'x' ? ', do que mais fica sem concluir para o que menos fica' : ', do mais feito para o menos feito') + ' · clique para ver cada ocorrência', svSeg('sCod', sCod, [['s', 'Serviços'], ['c', 'Códigos']], 'Classificar') + svSeg('sOrd', sOrd, [['n', 'Quantidade'], ['t', 'Tempo'], ['x', 'Não concluídos']], 'Ordenar por')) + lg + svLista(Q_SV, sCod === 'c' ? 'Código' : 'Serviço', 'Quantidade', ['Média por dia', 'Equipes', 'Tempo médio', 'Não concluídos', sCod === 'c' ? 'Dos códigos' : 'Do total'], CC.sort((a, b) => ve(b) - ve(a) || b.l.length - a.l.length).map(c => ({ n: sCod === 'c' ? c.l[0].sc : c.l[0].sn, s: sCod === 'c' ? [c.l[0].sn.startsWith('Código ') ? '' : c.l[0].sn].concat([...new Set(c.l.map(a => a.pr))].map(nomePr)).filter(Boolean).join(' · ') : svSubS(c.l), ac: svAc('s|' + c.q), v: num(c.l.length), seg: segs(c.l, mx), c: [dec(c.l.length / dias), num(new Set(c.l.map(a => a.r)).size), tempo(c.l), perc(svNc(c.l), c.l.length), perc(c.l.length, nC)] }))) + (sCod === 'c' ? '<p class="ge-nt">' + num(nC) + ' de ' + num(n) + ' serviços têm código. Pré-inspeção e os demais sem código ficam no botão Serviços.</p>' : '') + '</div>' +
      '<div class="dcard">' + cab('band', Q_SP, (svS ? 'Ranking de quem mais fez este serviço' : 'Ranking por quantidade, com a divisão por processo') + ' · clique para ver cada ocorrência', svSel + svAlvo()) + (foto && svS ? '<p class="ge-nt">Serviço: <b>' + esc(SE[0].sn) + '</b></p>' : '') + lg + svLista(Q_SP, alvoS === 'b' ? 'Base' : 'Equipe', 'Quantidade', ['Média por dia', 'Dias com serviço', 'Tempo médio', 'Não concluídos', 'Do total'], E.map(x => ({ n: svEq(x.q), s: svSub(x.q), ac: svAc(svS ? 'x' + alvoS + '|' + x.q + '|' + svS : alvoS + '|' + x.q), v: num(x.l.length), seg: segs(x.l, mE), c: [dec(x.l.length / new Set(x.l.map(a => a.d)).size), num(new Set(x.l.map(a => a.d)).size), tempo(x.l), perc(svNc(x.l), x.l.length), perc(x.l.length, SE.length)] }))) + '</div>' +
      svCruzaS(M) + svTempos(M) +
      '<div class="dcard">' + cab('mapa', Q_SD, 'Quantidade em cada dia · clique no dia para ver os serviços') + lg + svColunas(S, l => PROC.map(p => [l.filter(a => a.pr === p[0]).length, p[2], p[1]]), t => num(t)) + '</div>' +
      comoCalc(['<b>Serviço:</b> lançamento concluído ou não concluído no SIGA, ou do formulário de serviços manuais.', '<b>Sem repetir:</b> serviço manual que também está no SIGA conta uma vez.', '<b>Fora da conta:</b> checklist, almoço, retorno à base e indisponibilidade.', '<b>Por dia, na lista de serviços:</b> total ÷ dias com serviço. <b>Média por dia, na lista de equipes ou bases:</b> total ÷ dias em que ela fez serviço.', '<b>Tempo médio:</b> só serviços com hora de início e de fim.', '<b>Valores em R$</b> ficam só no botão Valores.']);
  }
  /* controle de faltas no formato da planilha: a semana começa no dia em que o mês começa */
  const svMeses = () => [...new Set(R.dias.map(d => d.slice(0, 7)))].sort(), mesN = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' }) + ' de ' + m.slice(0, 4);
  function svCal(M) {
    const u = new Date(Date.UTC(+mesC.slice(0, 4), +mesC.slice(5), 0)).getUTCDate(), n1 = diaSem(mesC + '-01'), E = M.E.filter(x => x.d.startsWith(mesC)), g = agrupa(R.L.filter(x => x.oc && x.d.startsWith(mesC)), x => x.d), lido = new Set(R.dias), ab = r => r.replace(/^MA-|M$/g, '');
    const cel = k => {
      const d = mesC + '-' + String(k).padStart(2, '0'), ds = diaSem(d), l = g[d] || [], F0 = l.filter(ehFalta), fer = ehFeriado(d, '') || !!F.base && lst('base').every(b => ehFeriado(d, b)), fol = ds === 0 || fer, pla = l.filter(x => x.oc.g === 'PLA').length, mt = Object.entries(agrupa(F0, x => x.oc.m)).sort((a, b) => b[1].length - a[1].length), h = '<h6>' + String(k).padStart(2, '0') + '/' + mesC.slice(5) + '</h6>';
      if (!lido.has(d) && !fol) return '<div class="vz">' + h + '<p>' + (d > ULT ? '' : 'Fora do período') + '</p></div>';
      if (F0.length) return '<button type="button" class="fa" ' + svAc('f|d|' + d) + ' aria-label="' + dSem(d) + ': ' + pl(F0.length, 'falta', 'faltas') + '">' + h + '<strong>' + F0.length + '</strong><p>' + mt.map(([m, x]) => '<span>' + x.map(y => '<u>' + ab(y.r) + '</u>').join(' / ') + ' <b>(' + esc(m) + ')</b></span>').join('') + '</p></button>';
      return '<div class="' + (fol ? 'fo' : 'ok') + '">' + h + '<strong>' + (fol ? 'Folga' : 0) + '</strong><p>' + (fol ? fer ? 'Feriado' : '' : pla ? pl(pla, 'equipe de folga', 'equipes de folga') + ' (PLA), não conta' : 'Sem faltas') + '</p></div>';
    };
    const e = (JUST[mesC] || {}).eqtl || {}, filt = F.base || F.eq || F.sup || F.coo || F.dsem, c = (t, v, k) => '<div' + (k ? ' class="' + k + '"' : '') + '><h6>' + t + '</h6><strong>' + v + '</strong></div>', q = v => v == null ? '–' : num(v), rs = v => v == null || !M.vf ? '–' : brl(v * M.vf);
    return '<div class="sv-ct"><div class="sv-rl"><div class="sv-cal">' + Array.from({ length: 7 }, (_, k) => '<h5>' + SEM[(n1 + k) % 7] + '</h5>').join('') + Array.from({ length: u }, (_, k) => cel(k + 1)).join('') + '</div></div><aside class="sv-la">' +
      c('Total de faltas', num(E.length), 'fa') + c('Faltas em R$', M.vf ? brl(E.length * M.vf) : '–', 'fa') + c('Faltas pela EQTL', q(e.f)) + c('Apontado pela EQTL em R$', rs(e.f)) + c('Fechamento CGB/EQTL', q(e.c)) + c('Fechamento CGB/EQTL em R$', rs(e.c)) + (filt ? '<p class="ge-nt">O total de faltas segue os filtros. Os números da EQTL são do mês inteiro, de todas as equipes.</p>' : '') + (X.ehAdm() && !foto ? '<button type="button" class="btn sm" data-ge="svcfg">Preencher EQTL e valor</button>' : '') + '</aside></div>';
  }
  function valores() {
    const M = svDados(), ms = svMeses(), nf = M.E.length, tt = M.vp + M.vfl; if (!ms.includes(mesC)) mesC = ms[ms.length - 1]; const im = ms.indexOf(mesC), mb = (k, s, t) => '<button type="button" class="btn sm" data-ge="mesC" data-v="' + (ms[k] || '') + '"' + (ms[k] ? '' : ' disabled') + ' aria-label="' + t + '">' + s + '</button>';
    const imp = podeEditar() && !foto ? '<div class="ge-ac"><button type="button" class="btn" data-ge="lanca">' + svg(IC.cal) + 'Lançar falta ou ocorrência</button>' + (X.ehAdm() ? '<button type="button" class="btn" data-ge="importa" title="Planilha FALTAS, aba JUSTIFICATIVAS. Pode enviar quantas vezes quiser: não duplica">' + svg(IC.up) + 'Enviar planilha de faltas</button><input type="file" id="ge-arq" accept=".xlsx,.xlsm,.xls" hidden>' : '') + '<span class="ge-nt" id="ge-msg"></span></div>' : '';
    const cal = '<div class="dcard">' + cab('cal', Q_VC, 'Equipes GERE · ' + mesN(mesC) + ' · clique no dia para ver as equipes', ms.length > 1 ? mb(im - 1, '‹', 'Mês anterior') + '<b class="ge-dia">' + mesN(mesC) + '</b>' + mb(im + 1, '›', 'Próximo mês') : '') + svCal(M) + '</div>';
    if (!M.vf) return '<div class="ge-av" role="status">' + svg(IC.al) + '<p><b>Falta cadastrar o valor da falta.</b> Sem ele, a tela mostra só a quantidade de faltas.</p>' + (X.ehAdm() ? '<button type="button" class="btn sm" data-ge="svcfg">Cadastrar valor</button>' : '') + '</div>' + imp + cal;
    const G = Object.entries(agrupa(M.D, x => x[alvoS])).map(([q, l]) => ({ q, p: M.soma(l, 'vp'), f: M.soma(l, 'vf'), np: l.filter(y => y.p).length, nf: l.filter(y => y.f).length })).filter(x => x.p + x.f).sort((a, b) => b.p - a.p || a.f - b.f), mG = Math.max(1, ...G.map(x => x.p + x.f));
    const SV = M.S.filter(a => a.v), tv = l => l.reduce((s, a) => s + a.v, 0), C = porS(SV, 'sk').map(x => ({ q: x.q, l: x.l, v: tv(x.l) })).sort((a, b) => b.v - a.v), P = PROC.map(p => { const l = SV.filter(a => a.pr === p[0]); return { p, l, v: tv(l) }; }).filter(x => x.v).sort((a, b) => b.v - a.v), T = Object.entries(agrupa(M.E, x => x.oc.m)).sort((a, b) => b[1].length - a[1].length), fe = G.slice().sort((a, b) => b.f - a.f)[0], un1 = k => Math.max(1, new Set(M.D.filter(y => y.p).map(y => y[k])).size);
    if (vOrd === 'f') G.sort((a, b) => b.f - a.f || a.p - b.p); else if (vOrd === 'a') G.sort((a, b) => a.p / (a.p + a.f) - b.p / (b.p + b.f) || b.f - a.f);
    return imp + '<div class="gcs a sv-k">' +
      svCart('h', 'Valor da produção', '<strong class="ap-n">' + brl(M.vp) + '</strong><div class="gc-f"><i style="flex:' + M.vp + ';background:#fff"></i><i style="flex:' + M.vfl + ';background:#ff6b5e"></i></div><p>' + perc(M.vp, tt) + ' de ' + brl0(tt) + ', que é a produção mais as faltas</p>', 'P|') +
      svCart('', 'Valor das faltas', '<strong class="sv-n ruim">' + brl(M.vfl) + '</strong>' + par('Faltas no período', num(nf), VFAL) + par('Valor de cada falta', brl(M.vf)), nf ? 'f|t|' : '') +
      svCart('', 'Médias da produção', par('Por dia útil, todas as equipes', brl0(M.vp / un1('d'))) + par('Por equipe, no período', brl0(M.vp / un1('r'))) + par('Por serviço', brl(M.vp / Math.max(1, SV.length)))) +
      svCart('', alvoS === 'b' ? 'Base que mais perdeu com faltas' : 'Equipe que mais perdeu com faltas', fe && fe.f ? '<strong class="sv-n ruim">' + brl0(fe.f) + '</strong>' + par(esc(svEq(fe.q)), pl(fe.nf, 'falta', 'faltas'), VFAL) + par('Parte do total das faltas', perc(fe.f, M.vfl)) : '<div class="gc-n"><span>Nenhuma falta no período</span></div>', fe && fe.f ? 'f|' + alvoS + '|' + fe.q : '') + '</div><div class="sv-2">' + svLerV(M) + svCmp() + '</div>' + cal +
      '<div class="dcard">' + cab('band', Q_VE, 'Ranking de ' + (vOrd === 'f' ? 'quem mais perdeu com faltas' : vOrd === 'a' ? 'quem menos aproveitou os dias úteis' : 'quem mais produziu') + ' · clique para ver os registros', svSeg('vOrd', vOrd, [['p', 'Produção'], ['f', 'Perda'], ['a', 'Aproveitamento']], 'Ordenar por') + svAlvo()) + leg([[VPROD, 'Produção'], [VFAL, 'Faltas']]) + svLista(Q_VE, alvoS === 'b' ? 'Base' : 'Equipe', 'Produção', ['Dias produzidos', 'Faltas', 'Faltas em R$', 'Aproveitado', 'Da produção'], G.map(x => ({ n: svEq(x.q), s: svSub(x.q), ac: svAc((alvoS === 'b' ? 'vb|' : 'vr|') + x.q), v: brl0(x.p), seg: [[x.p / mG * 100, VPROD, 'Produção: ' + brl(x.p)], [x.f / mG * 100, VFAL, 'Faltas: ' + brl(x.f)]], c: [num(x.np), num(x.nf), x.f ? brl0(x.f) : '–', perc(x.p, x.p + x.f), perc(x.p, M.vp)] }))) + '</div>' +
      '<div class="dcard">' + cab('lista', Q_VS, 'Valor da produção dividido por atividade · clique no serviço para ver cada ocorrência') + svLista(Q_VS, 'Serviço', 'Valor', ['Quantidade', 'Média de cada', 'Equipes', 'Da produção'], C.map(c => ({ n: c.l[0].sn, s: svSubS(c.l), ac: svAc('s|' + c.q), v: brl0(c.v), seg: [[c.v / C[0].v * 100, VPROD, brl(c.v)]], c: [num(c.l.length), brl(c.v / c.l.length), num(new Set(c.l.map(a => a.r)).size), perc(c.v, M.vp)] }))) + '</div>' +
      '<div class="sv-2"><div class="dcard">' + cab('mapa', Q_VP, 'Parte de cada processo na produção · clique para ver os serviços') + svLista(Q_VP, 'Processo', 'Valor', ['Serviços', 'Da produção'], P.map(x => ({ n: x.p[1], s: '', ac: svAc('p|' + x.p[0]), v: brl0(x.v), seg: [[x.v / P[0].v * 100, x.p[2], brl(x.v)]], c: [num(x.l.length), perc(x.v, M.vp)] }))) + '</div>' +
      '<div class="dcard">' + cab('pes', Q_VM, 'O que mais custou no período · clique para ver as equipes') + svLista(Q_VM, 'Motivo', 'Valor', ['Faltas', 'Do total'], T.map(([m, l]) => ({ n: m, s: '', ac: svAc('f|m|' + m), v: brl0(l.length * M.vf), seg: [[l.length / T[0][1].length * 100, VFAL, brl(l.length * M.vf)]], c: [num(l.length), perc(l.length, nf)] }))) + '</div></div>' +
      svCruzaV(M) + (nf ? '<div class="dcard">' + cab('cal', Q_VW, 'Total perdido em cada dia da semana · clique para ver as faltas') + svBar(svSem(M.E, l => l.length).filter(w => w.k && w.k < 6).map(w => Object.assign(w, { nm: DIAX[w.k], m: w.l.length })), VFAL, x => brl0(x.m * M.vf), x => pl(x.m, 'falta', 'faltas') + ' em ' + pl(x.n, 'dia', 'dias'), 'f|w|') + '</div>' : '') +
      '<div class="dcard">' + cab('mapa', Q_VD, 'Só dias úteis têm valor · clique no dia para ver os registros') + leg([[VPROD, 'Produção'], [VFAL, 'Faltas']]) + svColunas(M.D.filter(y => y.p || y.f), l => [[M.soma(l, 'vp'), VPROD, 'Produção'], [M.soma(l, 'vf'), VFAL, 'Faltas']], (t, c) => c ? dec(t / 1000) + ' mil' : brl0(t)) + '</div>' +
      comoCalc(['<b>Falta:</b> equipe parada em dia útil, pela planilha de faltas ou lançada no site. Conta uma por equipe por dia. Sábado, domingo, feriado, folga e PLA não contam.', '<b>Valor das faltas:</b> faltas × ' + brl(M.vf) + '.', '<b>Aproveitado:</b> produção ÷ (produção + faltas).', '<b>Valor da produção:</b> cada dia útil com serviço e sem falta vale os mesmos ' + brl(M.vf) + ' por equipe. Serviço de sábado, domingo e feriado aparece na quantidade, mas não soma valor.', '<b>Valor por serviço e por processo:</b> o valor do dia da equipe é dividido entre os serviços daquele dia, pelo tempo de cada um.', M.sj ? '<b>Fora da conta:</b> ' + pl(M.sj, 'dia de equipe', 'dias de equipe') + ' sem serviço e sem falta registrada.' : '']);
  }
  /* registros que formam cada número */
  const DIV = 'Data,Dia da semana,Equipe,Base'.split(',');
  function svAbre(k) {
    const M = svDados(), [t, q, z] = k.split('|'), val = V === 'valor', per = { d: d => d === q, Ds: d => mais(d, -((diaSem(d) + 6) % 7)) === q, Dm: d => d.startsWith(q) }[t], ord = l => l.slice().sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.r.localeCompare(b.r) || (a.i || 0) - (b.i || 0));
    const tabF = l => '<div class="tw md-t at-p"><table class="utab"><thead><tr><th>Data</th><th>Equipe</th><th>Base</th><th>Motivo</th><th>Descrição</th><th>Origem</th><th class="n">Valor</th></tr></thead><tbody>' + ord(l).map(x => '<tr><td class="nw">' + dSem(x.d) + '</td><td class="nw"><b>' + x.r + '</b></td><td>' + esc(titulo(x.b)) + '</td><td>' + esc(x.oc.m) + '</td><td>' + esc(x.oc.t || '–') + '</td><td class="nw">' + ORIG[x.oc.o] + '</td><td class="n nw">' + brl(M.vf) + '</td></tr>').join('') + '</tbody></table></div>';
    const bx = '<div class="dt-ac"><button type="button" class="btn" data-ge="xsv">' + svg(IC.dow) + 'Baixar em Excel</button></div>', cabP = '<p class="ge-nt dt-t">' + (t === 'd' ? dSem(q) : t === 'f' && q === 'd' ? dSem(z) : t === 'Ds' ? 'Semana de ' + dSem(q) : t === 'Dm' ? mesN(q) : dSem(F.de) + ' a ' + dSem(F.ate)) + '</p>';
    if (t === 'f') {
      const l = M.E.filter(x => q === 't' || (q === 'w' ? String(diaSem(x.d)) : q[0] === 'x' ? x[q[1]] + '~' + x.oc.m : q === 'm' ? x.oc.m : x[q]) === z);
      SVX = ['Faltas GERE', 'Faltas', [DIV.concat('Motivo', 'Descrição', 'Origem', 'Valor (R$)')].concat(ord(l).map(x => [dataBR(x.d), DIAX[diaSem(x.d)], x.r, titulo(x.b), x.oc.m, x.oc.t, ORIG[x.oc.o], M.vf || '']))];
      return janela(q === 't' ? 'Faltas do período' : q === 'd' ? 'Faltas do dia' : 'Faltas · ' + (q === 'b' ? titulo(z) : q === 'w' ? DIAX[z] : q[0] === 'x' ? (q === 'xb' ? titulo(z.split('~')[0]) : z.split('~')[0]) + ' · ' + z.split('~')[1] : z), cabP + fig([[num(l.length), l.length === 1 ? 'falta' : 'faltas', VFAL]].concat(M.vf ? [[brl(l.length * M.vf), 'no total', VFAL], [brl(M.vf), 'cada uma']] : [])) + tabF(l) + bx, 'dt tmw');
    }
    const deQ = { s: a => a.sk === q, p: a => a.pr === q, r: a => a.r === q, vr: a => a.r === q, b: a => a.b === q, vb: a => a.b === q, xr: a => a.r === q && a.sk === z, xb: a => a.b === q && a.sk === z, w: a => String(diaSem(a.d)) === q, h: a => a.ok && Math.floor(a.i / 60) === +q }[t] || (per ? a => per(a.d) : () => true);
    const L = ord(M.S.filter(a => deQ(a) && (!val || a.v))), l = val ? M.E.filter(x => t === 'vr' ? x.r === q : t === 'vb' ? x.b === q : per ? per(x.d) : false) : [], sv = L.reduce((s, a) => s + a.v, 0);
    const nm = t === 'xr' || t === 'xb' ? (t === 'xb' ? titulo(q) : q) + ' · ' + (L[0] ? L[0].sn : z) : t === 'w' ? 'Serviços · ' + DIAX[q] : t === 'h' ? 'Serviços que começaram entre ' + q + 'h e ' + (+q + 1) + 'h' : t === 's' ? (L[0] ? L[0].sn : q) : t === 'p' ? nomePr(q) : t === 'r' || t === 'vr' ? q : t === 'b' || t === 'vb' ? titulo(q) : val ? 'Valor da produção' : 'Serviços', sit = a => a.st === 'manual' ? 'Formulário' : a.st === 'concluído' ? 'Concluído' : 'Não concluído', r2 = v => Math.round(v * 100) / 100;
    SVX = [val ? 'Valores GERE' : 'Serviços GERE', 'Registros', [DIV.concat('Processo', 'Código', 'Serviço', 'Início', 'Fim', 'Ordem de serviço', 'Situação', val ? ['Produção (R$)', 'Falta (R$)'] : [])].concat(L.map(a => [dataBR(a.d), DIAX[diaSem(a.d)], a.r, titulo(a.b), nomePr(a.pr), a.sc, a.sn, hm(a.i), a.f == null ? '' : hm(a.f % 1440), a.st === 'manual' ? '' : a.os, sit(a)].concat(val ? [r2(a.v), ''] : [])), ord(l).map(x => [dataBR(x.d), DIAX[diaSem(x.d)], x.r, titulo(x.b), 'Falta', '', x.oc.m, '', '', '', ORIG[x.oc.o], '', M.vf || '']))];
    const outra = /^(r|vr)$/.test(t) ? 'sk' : 'r', E = t === 'xr' ? [] : porS(L, outra).map(x => ({ q: x.q, n: x.l.length, v: x.l.reduce((s, a) => s + a.v, 0), nm: outra === 'r' ? x.q : x.l[0].sn })).sort((a, b) => val ? b.v - a.v : b.n - a.n), mE = E.length ? Math.max(1, val ? E[0].v : E[0].n) : 1;
    janela(nm, cabP + fig([[num(L.length), L.length === 1 ? 'serviço' : 'serviços']].concat(val ? [[brl(sv), 'de produção', VPROD]].concat(l.length ? [[brl(l.length * M.vf), 'em ' + pl(l.length, 'falta', 'faltas'), VFAL]] : []) : [[num(new Set(L.map(a => a.r)).size), new Set(L.map(a => a.r)).size === 1 ? 'equipe' : 'equipes'], [num(new Set(L.map(a => a.d)).size), new Set(L.map(a => a.d)).size === 1 ? 'dia' : 'dias']])) +
      (E.length > 1 ? '<h5 class="ap-h5">' + (outra === 'r' ? 'Por equipe' : 'Por serviço') + '</h5>' + linhas(E.map(x => ({ n: esc(x.nm), seg: [[(val ? x.v : x.n) / mE * 100, val ? VPROD : AP.F[1]]], v: val ? brl0(x.v) : num(x.n), s: val ? pl(x.n, 'serviço', 'serviços') : perc(x.n, L.length), ac: svAc((outra === 'r' ? (val ? 'vr|' : 'r|') : 's|') + x.q) })), 12) : '') + (l.length ? '<h5 class="ap-h5">Faltas</h5>' + tabF(l) : '') +
      (L.length ? '<h5 class="ap-h5">Cada serviço</h5>' + (L.length > 300 ? '<p class="ge-nt">Mostrando os 300 mais recentes de ' + num(L.length) + '. O Excel traz todos.</p>' : '') + '<div class="tw md-t at-p"><table class="utab"><thead><tr><th>Data</th><th>Equipe</th><th>Início</th><th>Fim</th><th>Processo</th><th>Serviço</th><th>Ordem de serviço</th><th>Situação</th>' + (val ? '<th class="n">Valor</th>' : '') + '</tr></thead><tbody>' + L.slice(0, 300).map(a => '<tr><td class="nw">' + dSem(a.d) + '</td><td class="nw"><b>' + a.r + '</b></td><td class="nw">' + hm(a.i) + '</td><td class="nw">' + (a.f == null ? '–' : hm(a.f % 1440)) + '</td><td>' + nomePr(a.pr) + '</td><td>' + esc(a.sn) + (a.sc ? '<small class="ge-sb">código ' + a.sc + '</small>' : '') + '</td><td class="nw">' + esc(a.st === 'manual' ? '–' : a.os || '–') + '</td><td>' + sit(a) + '</td>' + (val ? '<td class="n nw">' + brl(a.v) + '</td>' : '') + '</tr>').join('') + '</tbody></table></div>' : '') + bx, 'dt tmw');
  }
  /* valor da falta e números da EQTL: só o administrador */
  function svCfg() {
    if (!X.ehAdm()) return; const m = mesC, e = (JUST[m] || {}).eqtl || {}, cp = (id, t, v, p) => '<div class="fld"><label for="' + id + '">' + t + '</label><input id="' + id + '" inputmode="decimal" autocomplete="off" value="' + (v == null ? '' : String(v).replace('.', ',')) + '" placeholder="' + p + '"></div>';
    janela('Valor da falta e números da EQTL', '<form id="sv-form" data-m="' + m + '">' + cp('sv-v', 'Valor de cada falta (R$)', vFalta(), 'ex.: 1500,00') + '<p class="ge-nt">Vale para todos os meses.</p><h5 class="ap-h5">' + mesN(m) + '</h5>' + cp('sv-f', 'Faltas pela EQTL', e.f, 'deixe vazio se ainda não veio') + cp('sv-c', 'Fechamento CGB/EQTL (faltas)', e.c, 'deixe vazio se ainda não fechou') + '<p class="ge-nt" id="sv-e" role="alert"></p><button type="submit" class="btn primary">Salvar</button></form>');
  }
  const svN = (id, meia) => { const t = el(id).value.trim(); if (!t) return null; const v = +t.replace(/R\$|\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); if (!(v >= 0) || meia && v * 2 % 1) throw new Error('Confira os números digitados.'); return v; };
  async function svSalva(fm) {
    const bt = fm.querySelector('[type=submit]');
    try {
      const v = svN('sv-v'), f = svN('sv-f', 1), c = svN('sv-c', 1), m = fm.dataset.m, e = (JUST[m] || {}).eqtl || {}; if (!v) throw new Error('Preencha o valor da falta.'); bt.disabled = true;
      if (v !== vFalta()) await gravaMes('cfg', d => { d.valor = v; });
      if (f !== (e.f == null ? null : e.f) || c !== (e.c == null ? null : e.c)) await gravaMes(m, d => { d.eqtl = { f, c }; });
      fecha(); desenha(); toast('Valores salvos.');
    } catch (er) { el('sv-e').textContent = er.message; bt.disabled = false; }
  }

  /* ---------- cliques ---------- */
  const A = {
    sCod: v => { sCod = v; desenha(); }, sOrd: v => { sOrd = v; desenha(); }, vOrd: v => { vOrd = v; desenha(); }, svd: svAbre, svcfg: svCfg, xsv: () => baixa(...SVX), alvoS: v => { alvoS = v; desenha(); }, todosS: v => { todosS[v] = !todosS[v]; desenha(); }, mesC: v => { if (v) { mesC = v; desenha(); } },
    v: v => { V = v; try { localStorage.setItem(ehSv() ? 'gere.sv' : 'gere.v', v); } catch (e) {} desenha(); const b = sec.querySelector('[data-ge="v"][aria-selected="true"]'); if (b) b.focus({ preventScroll: true }); },
    per: v => { const m1 = ULT.slice(0, 8) + '01', ma = mais(m1, -1); periodo(...({ ult: [ULT, ULT], sete: [mais(ULT, -6), ULT], mes: [m1, ULT], ant: [ma.slice(0, 8) + '01', ma], tri: [mais(ULT, -89), ULT], tudo: ['2026-03-02', ULT] })[v]); },
    limpa: () => { FILT.forEach(x => { F[x[0]] = ''; }); limite = 20; desenha(); }, dsem: v => { const S = new Set(F.dsem ? F.dsem.split(',') : []); S.has(v) ? S.delete(v) : S.add(v); F.dsem = S.size === 7 ? '' : [...S].sort().join(','); limite = 20; desenha(); }, denovo: () => abrir(), tira: v => { F[v] = ''; desenha(); },
    dia: v => { if (v) { DIA = v; desenha(); } }, eq: verEquipe, fil: (v, b) => { const k = b.dataset.k; F[k] = F[k] === v ? '' : v; F.eq = ''; desenha(); },
    modo: v => { modoT = v; desenha(); }, alvoR: v => { alvoR = v; desenha(); }, todosR: () => { todosR = !todosR; desenha(); }, critR: v => { critR = v; desenha(); }, dobra: v => { fechadas.has(v) ? fechadas.delete(v) : fechadas.add(v); desenha(); },
    det: detalhe, cobra: copiaNI, tmv: tmVer, codK: v => { codK = v; tmPinta(); const b = sec.querySelector('[data-ge=codK][data-v=' + v + ']'); if (b) b.focus({ preventScroll: true }); }, tmde: () => { if (ehSv()) return desenha(); tmPinta(); tmCarrega(); }, xtm: () => baixa('Tempo por serviço', 'Ocorrências', [['Data', 'Dia da semana', 'Equipe', 'Base', 'Serviço', 'Início', 'Fim', 'Duração (min)', 'Deslocamento (min)', 'Ordem de serviço', 'Resultado', 'Code', 'Situação']].concat(TMV.L.map(a => [dataBR(a.d), DIAX[diaSem(a.d)], a.r, titulo(equipe(a.r).b), a.tp, hm(a.i), a.f == null ? '' : hm(a.f % 1440), a.ok ? a.f - a.i : '', a.k || '', a.os, a.ir, a.cd, a.st]))), fdI: v => { exp = ''; A.fd(v); el('ge-hist').scrollIntoView({ block: 'start' }); }, irDia: v => { exp = ''; DIA = v; desenha(); const q = sec.querySelector('.ge-dest'); if (q) q.scrollIntoView({ block: 'start' }); },
    foto: () => { exp = ''; fotografa(PARTES[V]); }, fotoQ: v => fotografa([[v]]),
    exp: v => { const t = exp || v; exp = v; desenha(); const q = quadro(t), b = q && q.querySelector('.ge-fx [data-ge="exp"]'); if (b) b.focus({ preventScroll: true }); },
    todosA: () => { todosA = !todosA; desenha(); }, irConf: () => { listaA = 's'; desenha(); el('ge-conf').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    apeq: linhaEquipe, modoA: v => { modoA = v; desenha(); }, alvoL: v => { alvoL = v; desenha(); }, perL: v => { perL = v; desenha(); }, xa: () => modoA === 'rank' ? baixa('Ranking Aproveitamento', 'Ranking', [['Posição', alvoL === 'b' ? 'Base' : 'Equipe', 'Base', 'Supervisor', '% de aproveitamento', 'Produzidas por dia', 'Paradas por dia', 'Dias de equipe']].concat(rankADados(R.L).T.map((x, i) => [i + 1, alvoL === 'b' ? titulo(x.k) : x.k, titulo(x.b), titulo(x.sup), Math.round(x.c.p * 1000) / 10, dur(x.c.pr / x.c.n), dur(x.c.pa / x.c.n), x.c.n]))) : excelA(), ordA: v => { ordA = v; desenha(); }, alvoA: v => { alvoA = v; desenha(); }, listaA: v => { listaA = v; limA = 9; desenha(); }, maisA: () => { limA = Math.max(limA, exp === Q_MAI ? 60 : 0) + 24; desenha(); },
    ord: v => { ordem = { k: v, d: ordem.k === v ? -ordem.d : 1 }; desenha(); },
    fd: v => { filtroD = filtroD === v ? '' : v; limite = 20; desenha(); }, fg: v => { filtroG = v; limite = 20; desenha(); }, fm: v => { filtroG = filtroG === v ? '' : v; limite = 20; desenha(); if (filtroG) el('ge-hist').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    mais: () => { limite = Math.max(limite, exp === Q_HIST ? 120 : 0) + 100; desenha(); }, conf: () => { confAberto = !confAberto; desenha(); }, lanca: v => lancaDia(v || ULT), edita: formulario, importa: () => el('ge-arq').click(), impMan: () => el('ge-marq').click(), impSiga: () => el('ge-sarq').click(),
    xk: () => modoT === 'rank' ? baixa('Ranking Kaizen', 'Ranking', [['Posição', alvoR === 'b' ? 'Base' : 'Equipe', 'Base', 'Supervisor', '% no horário', 'Horário médio', 'Saídas no horário', 'Saídas', 'Dias previstos']].concat(rankDados(R.L).T.map((x, i) => [i + 1, alvoR === 'b' ? titulo(x.k) : x.k, titulo(x.b), titulo(x.sup), Math.round(x.p * 1000) / 10, hm(x.m), x.c.ok, x.n, x.c.prev]))) : baixa('Kaizen GERE', 'Kaizen', [['Data', 'Dia da semana', 'Equipe', 'Base', 'Supervisor', 'Coordenador', 'Situação', '1ª fiscalização', 'Meta', 'Minutos de atraso', 'Checklist', 'Cidade', 'Serviços', 'Serviços manuais', 'Origem do horário', 'Ocorrência']].concat(R.L.filter(x => x.prev).map(x => [dataBR(x.d), DIAX[diaSem(x.d)], x.r, titulo(x.b), titulo(x.sup), titulo(x.coo), x.fs == null ? 'Não iniciou' : x.fs <= META ? 'No horário' : 'Atrasada', x.fs == null ? '' : hm(x.fs), hm(META), x.fs > META ? x.fs - META : '', x.chk == null ? '' : hm(x.chk), x.cid, x.serv, nMan(x), x.fs == null ? '' : fsMan(x) ? 'Manual' : 'SIGA', x.oc ? x.oc.m : '']))),
    xi: () => baixa('Indisponibilidade GERE', 'Ocorrências', [['Data', 'Dia da semana', 'Equipe', 'Base', 'Supervisor', 'Coordenador', 'Classificação', 'Motivo', 'Descrição', 'Colaborador', 'Origem', 'Serviços no dia']].concat(listaOc(R.L.filter(x => x.oc)).map(x => [dataBR(x.d), DIAX[diaSem(x.d)], x.r, titulo(x.b), titulo(x.sup), titulo(x.coo), tipoOc(x), x.oc.m, x.oc.t, x.oc.man.map(m => m.c).filter(Boolean).join(', '), ORIG[x.oc.o], x.serv])))
  };
  const LEVES = new Set('sCod sOrd vOrd svd alvoS todosS mesC tmv codK cobra v modoA alvoL perL dia irDia ord modo alvoR todosR critR dobra dsem tira limpa fil fd fdI fg fm mais exp alvoA listaA ordA todosA maisA conf'.split(' ')), leve = (a, f) => { reusa = LEVES.has(a); try { f(); } finally { reusa = false; } };
  [sec, fil].forEach(q => q.addEventListener('click', e => { const b = e.target.closest('[data-ge]'); if (b && !b.disabled && A[b.dataset.ge]) leve(b.dataset.ge, () => A[b.dataset.ge](b.dataset.v, b)); }));
  fil.addEventListener('limpar', () => A.limpa());
  fil.addEventListener('toggle', e => { const d = e.target; if (!d.matches('.ge-ms') || !d.isConnected) return; if (d.open) { const nova = msA !== d.dataset.k; msA = d.dataset.k; fil.querySelectorAll('.ge-ms[open]').forEach(x => { if (x !== d) x.open = false; }); if (nova) d.parentNode.scrollIntoView({ block: 'nearest' }); } else if (msA === d.dataset.k) msA = ''; }, true);
  sec.addEventListener('toggle', e => { if (e.target.matches('.ge-cc')) ccAberto = e.target.open; }, true);
  sec.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-ge],th[data-ge],article[data-ge],.ap-m [data-ge],.ap-h [data-ge]')) { e.preventDefault(); A[e.target.dataset.ge](e.target.dataset.v, e.target); } });
  sec.addEventListener('change', e => { if (e.target.id === 'sv-sel') leve('alvoS', () => { svS = e.target.value; todosS[Q_SP] = 0; desenha(); }); });
  [sec, fil].forEach(q => q.addEventListener('change', e => {
    const i = e.target.id;
    if (i === 'ge-sarq') { const f = e.target.files[0]; e.target.value = ''; if (f) enviaSiga(f); return; }
    if (i === 'ge-marq') { const f = e.target.files[0]; e.target.value = ''; if (f) importaManual(f); }
    else if (i === 'ge-arq') { const f = e.target.files[0]; e.target.value = ''; if (f) importa(f); }
    else if (i === 'ge-de' || i === 'ge-ate') periodo(el('ge-de').value, el('ge-ate').value);
    else if (/^gm-/.test(i)) {
      const k = e.target.dataset.k; F[k] = [...fil.querySelectorAll('input[data-k="' + k + '"]:checked')].map(x => x.value).join('|'); limite = 20;
      if (/^(base|sup|coo)$/.test(k) && F.eq) { const b = bate('base'), s = bate('sup'), c = bate('coo'), S = new Set(R.eqs.filter(x => b(x.b) && s(x.sup) && c(x.coo)).map(x => x.r)); F.eq = lst('eq').filter(r => S.has(r)).join('|'); }
      leve('fil', desenha);
    }
  }));
  sec.addEventListener('input', e => { if (e.target.id !== 'ge-q') return; busca = e.target.value; limite = 20; const p = e.target.selectionStart; el('ge-oc').innerHTML = tabelaOc(R.L.filter(x => x.oc)); const q = el('ge-q'); q.focus(); q.setSelectionRange(p, p); });

  const css = document.createElement('style');
  css.textContent = `
section[data-pag="gere"] .ubar{background:linear-gradient(90deg,transparent 0 58%,rgba(255,255,255,.07) 58% 58.25%,transparent 58.25%),radial-gradient(60% 200% at 60% 120%,rgba(255,120,110,.34),transparent 62%),linear-gradient(135deg,#6a1224,#2c0710)}
.ge-tg{position:relative;z-index:1;isolation:isolate;display:grid;grid-template-columns:repeat(3,1fr);padding:5px;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.17));-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:inset 0 1px 1px rgba(255,255,255,.42),inset 0 -1px 1px rgba(255,255,255,.14),inset 0 0 0 1px rgba(255,255,255,.13),0 10px 28px rgba(0,0,0,.3)}
.ge-tg::before{content:"";position:absolute;z-index:-1;inset:5px auto 5px 5px;width:calc((100% - 10px)/3);transform:translateX(calc(var(--i)*100%));border-radius:999px;background:radial-gradient(120% 90% at 50% -20%,rgba(255,255,255,.5),transparent 62%),linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.14));box-shadow:inset 0 1.5px 1px rgba(255,255,255,.85),inset 0 -1.5px 2px rgba(255,255,255,.34),inset 1px 0 1px rgba(255,255,255,.3),inset -1px 0 1px rgba(255,255,255,.3),0 6px 16px rgba(0,0,0,.3)}
.ge-tg.mv::before{animation:ge-vai .46s cubic-bezier(.3,1.25,.45,1)}
@keyframes ge-vai{from{transform:translateX(calc(var(--de)*100%))}45%{scale:1.05 .95}}
.ge-tg button{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:6px 22px 6px 16px;border:0;border-radius:999px;background:none;color:rgba(255,255,255,.8);font:inherit;text-align:left;cursor:pointer;transition:color .2s,transform .2s}.ge-tg button:hover,.ge-tg button[aria-selected="true"]{color:#fff}.ge-tg button:active{transform:scale(.96)}.ge-tg button[aria-selected="true"]{text-shadow:0 1px 3px rgba(60,5,18,.55)}
.ge-tg b{display:block;font-size:13px;font-weight:800;line-height:1.2}.ge-tg small{display:block;font-size:11px;font-weight:600;opacity:.9}#gerePag .ge-tg button:focus-visible{outline:2px solid #fff;outline-offset:-3px}
@media (prefers-reduced-motion:reduce){.ge-tg.mv::before{animation:none}.ge-tg button{transition:none}}@media (prefers-reduced-transparency:reduce){.ge-tg{background:#5b1021;backdrop-filter:none}}
#gerePag button:focus-visible,#gerePag [tabindex]:focus-visible,#modalGe button:focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
.ge-sd{display:block;font-size:10.5px;font-weight:600;line-height:1.2;color:var(--muted)}.ge-ms{border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--fg)}.ge-ms summary{display:flex;align-items:center;gap:10px;min-height:38px;padding:8px 12px;border-radius:9px;font-size:14px;line-height:1.35;cursor:pointer;list-style:none}.ge-ms summary::-webkit-details-marker{display:none}.ge-ms summary span{flex:1;min-width:0;overflow-wrap:anywhere}.ge-ms summary::after{content:"";flex:none;width:7px;height:7px;margin:-4px 3px 0 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.ge-ms[open] summary::after{margin-top:4px;transform:rotate(225deg)}.ge-ms summary:focus-visible{outline:2px solid #1f86e0;outline-offset:2px}.ge-op{display:grid;max-height:264px;overflow:auto;padding:4px;border-top:1px solid var(--line)}.ge-fil .ge-ms .ge-op label{display:flex;align-items:center;gap:10px;min-height:36px;padding:6px 8px;border-radius:7px;font-size:13.5px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--fg);cursor:pointer}.ge-fil .ge-ms .ge-op label:hover{background:color-mix(in srgb,var(--fg) 8%,transparent)}.ge-fil .ge-ms .ge-op label:has(:checked){background:color-mix(in srgb,var(--accent) 16%,transparent);font-weight:700}.ge-fil .ge-ms .ge-op input{padding:0;flex:none;width:17px;height:17px;min-height:0;margin:0;accent-color:var(--accent)}.ge-op .btn{justify-self:start;margin:6px 8px}.ge-msn{display:inline-block;min-width:17px;margin-left:4px;padding:1px 5px;border-radius:99px;background:var(--accent);color:var(--surface);letter-spacing:0;text-align:center}.ge-fil .fld{scroll-margin-bottom:14px}
.ge-fil{display:grid;gap:14px}.ge-fil[hidden]{display:none}.ge-fil .fld input,.ge-fil .fld select{width:100%;min-width:0}.ge-fil .seg{display:grid;grid-template-columns:1fr 1fr}.ge-fil .ge-ds{grid-template-columns:repeat(7,1fr)}.ge-ds button{padding-inline:2px;min-height:38px}.ge-fr{display:block;margin-bottom:6px;font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}.ge-cx{cursor:pointer;font:inherit;font-size:12px;font-weight:700;padding-right:12px}
.gcs{display:grid;gap:16px;grid-template-columns:repeat(4,minmax(0,1fr))}.gcs.k{grid-template-columns:1.05fr 1fr 1.15fr 1fr}.gcs.i{grid-template-columns:1.3fr 1fr 1fr 1fr}
.gcs.a{grid-template-columns:1.25fr 1fr 1fr 1fr}.gc.h>p{margin:0;font-size:12.5px;line-height:1.4;color:rgba(255,255,255,.88)}.ap-n{font-size:38px}.gcs.a .gc-n strong{font-size:38px;white-space:nowrap}.ap-bt{display:flex;gap:3px;height:44px;padding:5px;border-radius:13px;background:rgba(0,0,0,.2);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28)}.ap-bt i{flex:1;border-radius:3px;background:rgba(255,255,255,.13)}.ap-bt i:first-child{border-radius:8px 3px 3px 8px}.ap-bt i:last-child{border-radius:3px 8px 8px 3px}.ap-bt .c{background:linear-gradient(180deg,#fff,#ffd5c9)}
.ap-m{display:flex;gap:4px}.ap-m>div{min-width:0;display:grid;gap:2px;align-content:start}.ap-m i{display:block;height:46px;border-radius:7px;background:var(--c);margin-bottom:7px}.ap-m>:first-child i{border-radius:16px 7px 7px 16px}.ap-m>:last-child i{border-radius:7px 16px 16px 7px}.ap-m b{font-size:19px;font-weight:900;font-variant-numeric:tabular-nums}.ap-m small{font-size:12px;line-height:1.3;color:var(--muted)}
.ap-g{display:grid;gap:4px}.ap-l{display:grid;grid-template-columns:128px minmax(0,1fr) 214px;gap:14px 22px;align-items:center;border:0;background:var(--surface);color:var(--fg);font:inherit;text-align:left;padding:4px 8px;border-radius:14px}button.ap-l{cursor:pointer;transition:background .15s}button.ap-l:hover{background:var(--sunken)}.ap-l>span{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ap-l small{display:block;font-size:11px;font-weight:500;color:var(--muted);line-height:1.35;overflow:hidden;text-overflow:ellipsis}.ap-l>b{text-align:right;white-space:nowrap}.ap-l u{font-size:13px;font-weight:900;text-decoration:none;font-variant-numeric:tabular-nums;line-height:1.15}
.ap-t{position:relative;height:38px;border-radius:12px;background:repeating-linear-gradient(90deg,color-mix(in srgb,var(--fg) 10%,transparent) 0 1px,transparent 1px calc(100%/var(--h)))}.ap-t i{position:absolute;inset-block:3px;min-width:3px;border-radius:9px;display:flex;flex-wrap:wrap;align-content:flex-start;align-items:center;justify-content:center;overflow:hidden;font-style:normal;box-shadow:inset 0 0 0 1px var(--surface)}.ap-t em{display:block;padding-inline:2px;font-style:normal;font-size:11.5px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.bW{background:linear-gradient(180deg,#36a53d,#237a29);color:#fff}.bD{background:#2a78d6;color:#fff}.bN{background:repeating-linear-gradient(135deg,color-mix(in srgb,#c8102e 26%,var(--surface)) 0 5px,color-mix(in srgb,#c8102e 14%,var(--surface)) 5px 10px);color:color-mix(in srgb,#c8102e 62%,var(--fg))}.bC{background:color-mix(in srgb,#d18a10 22%,var(--surface));color:color-mix(in srgb,#d18a10 48%,var(--fg))}.ap-t .bC,.ap-lg .bC{box-shadow:inset 0 0 0 2px #d18a10}.ap-sv{display:block;width:100%;margin:5px 0 0;padding:5px 0 0;border:0;border-top:1px solid color-mix(in srgb,var(--c) 30%,transparent);background:none;font:inherit;color:inherit;text-align:left}button.ap-sv{cursor:pointer}button.ap-sv:hover b{text-decoration:underline}.ap-sv span{display:block}.ap-st .ap-sv b{font-size:11.5px;margin:0;color:var(--fg)}
.at-tb{scroll-margin-top:8px}.tm-h{margin:14px 0 8px;font-size:13px;font-weight:800}.tm-d{display:flex;gap:3px;height:26px}.tm-d i{min-width:3px;border-radius:6px}.tm-l{margin-top:8px}.tm-l b{font-variant-numeric:tabular-nums}
.tm-t{display:grid;gap:6px}.tm-r{display:grid;grid-template-columns:minmax(150px,1.1fr) minmax(170px,2fr) 60px 70px 70px 76px;gap:12px;align-items:center;width:100%;border:0;border-radius:14px;padding:9px 14px 9px 10px;background:color-mix(in srgb,var(--fg) 4%,var(--surface));color:var(--fg);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}.tm-r:not(.tm-c):hover,.tm-k:hover,.tm-e button:hover{background:var(--accent-soft)}.tm-r>span:nth-child(n+3){text-align:right;font-variant-numeric:tabular-nums}.tm-c{background:none;padding-block:0;cursor:default;font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.tm-n{display:flex;align-items:center;gap:10px;min-width:0}.tm-n em{flex:none;width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:var(--surface);font-style:normal;font-weight:800}.tm-n b{font-size:13px;overflow-wrap:anywhere}.tm-b{display:flex;align-items:center;gap:10px}.tm-b i,.tm-k i{flex:1;height:10px;border-radius:6px;background:color-mix(in srgb,var(--fg) 9%,transparent);overflow:hidden}.tm-b u,.tm-k u{display:block;height:100%;border-radius:6px;min-width:3px;background:var(--accent)}.tm-b strong,.tm-k strong{font-size:14px;font-weight:900;min-width:58px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.tm-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 22px}.tm-2.um{grid-template-columns:minmax(0,1fr)}.tm-k{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(50px,1fr) auto 64px;gap:10px;align-items:center;width:100%;border:0;border-bottom:1px solid var(--line);padding:8px 6px;background:none;color:var(--fg);font:inherit;text-align:left;cursor:pointer}.tm-k b{display:block;font-size:13px}.tm-k small,.tm-k em{font-size:11.5px;font-style:normal;color:var(--muted)}.tm-k em{text-align:right}
.tm-x{margin-top:10px}.tm-x summary{cursor:pointer;font-size:13px;font-weight:700;padding:8px 0;color:var(--accent)}.tm-x .tw{max-height:420px;overflow:auto}.tm-j{display:grid;gap:8px;border-top:1px solid var(--line);padding-top:14px;margin-top:14px}.tm-j>*{min-width:0}.tm-j .utab{min-width:700px}.tm-e{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;max-height:230px;overflow:auto}.tm-e button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--surface);color:var(--fg);font:inherit;text-align:left;cursor:pointer}.tm-e b{font-size:12.5px}.tm-e small{grid-row:2;font-size:11.5px;color:var(--muted)}.tm-e strong{grid-row:1/3;grid-column:2;font-size:14px}.ge-md.tmw{width:min(1140px,95vw)}body.ge-foto .tm-x:not([open]){display:none}
.ni{--c:#5d6b7e}.ni-d{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}.ni-a{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:color-mix(in srgb,var(--par) 18%,var(--surface));color:var(--fg);font-size:12.5px;font-weight:600}.ni-b{margin:8px 0 0}.ni-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,212px),1fr));gap:10px;margin-top:12px}.ni-c{display:grid;gap:3px;align-content:start;text-align:left;border:1px dashed color-mix(in srgb,var(--c) 60%,var(--line));border-radius:14px;padding:11px 13px;background:color-mix(in srgb,var(--c) 12%,var(--surface));color:var(--fg);font:inherit;cursor:pointer;min-width:0}.ni-c:hover{background:color-mix(in srgb,var(--c) 20%,var(--surface))}.ni-c.jus{--c:#eb6834}.ni-s{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:800}.ni-s i{width:11px;height:11px;border-radius:50%;box-shadow:inset 0 0 0 2.5px var(--c)}.ni-c>b{font-size:15px;font-weight:900;letter-spacing:-.01em}.ni-c small{font-size:11.5px;color:var(--muted)}.ni-h{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:12px;margin-top:3px;font-variant-numeric:tabular-nums}.ni-c em{font-style:normal;font-size:12px;font-weight:600}
@media (max-width:700px){.tm-c{display:none}.tm-r{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tm-r .tm-n,.tm-r .tm-b{grid-column:1/-1}.tm-r>span:nth-child(n+3){text-align:left}.tm-r>span[data-t]::before{content:attr(data-t);display:block;font-size:10.5px;color:var(--muted)}.tm-2{grid-template-columns:minmax(0,1fr)}.tm-k{grid-template-columns:minmax(0,1fr) auto}.tm-k i{grid-column:1/-1;grid-row:2;width:100%}.tm-k em{display:none}}
.ap-st .sC{--c:#d18a10}.bA{background:var(--sunken);color:var(--muted)}.ap-t .bA,.ap-t .bT{inset-block:11px}.ap-t .bA em,.ap-t .bT em{font-size:10.5px;font-weight:700;line-height:1}.ap-t .bT,.ap-lg .bT{background:none;box-shadow:none;border:1.5px dashed color-mix(in srgb,var(--muted) 60%,transparent);color:var(--muted)}:is(.ap-t,.ap-lg) .bN.rg{box-shadow:inset 0 0 0 2px #eb6834}
.ap-lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;font-weight:600;color:var(--muted)}.ap-lg span{display:flex;align-items:center;gap:7px}.ap-lg .bA{background:color-mix(in srgb,var(--fg) 15%,var(--surface))}.ap-lg i{width:26px;height:14px;border-radius:5px;box-sizing:border-box}
.ap-h5{margin:6px 0 0;font-size:13.5px;font-weight:900;text-transform:uppercase;letter-spacing:.02em}.ap-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}.ap-st>div{--c:#8a7f82;border-radius:14px;padding:10px 12px;background:color-mix(in srgb,var(--c) 12%,var(--surface));border-top:4px solid var(--c)}.ap-st .sW{--c:#2a8f30}.ap-st .sD{--c:#2a78d6}.ap-st .sN{--c:#c8102e}.ap-st strong{display:block;font-size:19px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.ap-st b{display:block;font-size:12.5px;margin-top:2px}.ap-st small{display:block;font-size:11.5px;color:var(--muted);line-height:1.4}
.tF{background:#2a8f30}.tP{background:#7cc47f}.tO{background:#1f8a8a}.tD{background:#2a78d6}.tI{background:#eb6834}.tN{background:#c8102e}.tC{background:#d18a10}.tT{background:repeating-linear-gradient(135deg,#8a7f82 0 3px,color-mix(in srgb,#8a7f82 45%,transparent) 3px 7px)}.tA{background:#c9bfb4}
#gerePag .ge-tb thead :is(button,span){text-transform:uppercase;letter-spacing:.04em;font-size:10.5px}.ge-av{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;background:#fff4dd;color:#7a4b00;box-shadow:inset 4px 0 0 #d98a00}.ge-av p{flex:1 1 260px;margin:0;font-size:13px;line-height:1.45}#gerePag .ge-av .btn{text-decoration:none;color:#7a4b00;background:#fff}.ge-av .ico{flex:none;width:20px;height:20px}.ge-ft{display:flex;flex-wrap:wrap;gap:1px;border-radius:14px;overflow:hidden;background:var(--line);border:1px solid var(--line)}.ge-ft>*{display:block;flex:1 1 190px;min-width:0;border:0;background:var(--surface);color:var(--fg);font:inherit;text-align:left;padding:11px 14px}.ge-ft button{cursor:pointer;transition:background .15s}.ge-ft button:hover{background:var(--accent-soft)}.ge-ft small,.ge-ft span{display:block;font-size:12px;line-height:1.4;color:var(--muted)}.ge-ft b{display:block;font-size:14px;font-weight:900;line-height:1.3;margin:1px 0}.ge-ft button b{color:var(--accent)}html[data-tema="escuro"] .ge-ft button b{color:var(--fg)}
.gc[data-ge]{cursor:pointer;transition:transform .18s,box-shadow .18s}.gc[data-ge]:hover{transform:translateY(-2px);box-shadow:0 12px 26px -12px rgba(60,10,25,.35)}.gc h4{display:flex;justify-content:space-between;gap:8px}.gc-v2{flex:none;width:20px;height:20px;margin:-3px -6px -3px 0;display:grid;place-items:center;border-radius:50%;font-size:15px;line-height:1;background:color-mix(in srgb,currentColor 12%,transparent)}body.ge-foto .gc-v2{display:none}#gerePag :is(.gc,.ap-m>div,.ap-h>div):focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
.ap-m>[data-ge],.ap-h>[data-ge],.ge-tb td>span[data-ge],.ge-tb td[data-ge],.ge-tl i.cl{cursor:pointer}.ap-m>[data-ge]:hover i,.ap-h>[data-ge]:hover s{filter:brightness(1.1)}.ge-tl i.cl:hover{outline:2px solid var(--fg);outline-offset:1px}.ge-br .ge-sb{display:block;text-align:left;font-weight:600}
.ge-md.dt{width:min(1060px,95vw);max-width:95vw}.ge-vt{margin-right:10px;flex:none}.ge-md .modal-hd h3{flex:1;min-width:0}.dt-f{margin:0;font-size:14px;line-height:1.5;font-weight:600}.dt-t{margin:0!important}.dt-g{columns:2;column-gap:14px;margin-bottom:-14px;display:flow-root}.dt-g+*{margin-top:14px}.dt-s{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:14px;break-inside:avoid}.dt-s.w{column-span:all;break-inside:auto}.dt-s h5{margin:0 0 9px;font-size:13px;font-weight:900}.dt-s h5 small{font-size:11.5px;font-weight:600;color:var(--muted);margin-left:4px}
.dt-b{display:grid;gap:2px}.dt-r{display:grid;grid-template-columns:minmax(0,132px) minmax(0,1fr) 46px 112px;gap:10px;align-items:center;border:0;background:none;color:var(--fg);font:inherit;text-align:left;padding:6px;border-radius:8px;width:100%}button.dt-r{cursor:pointer}button.dt-r:hover{background:var(--accent-soft)}.dt-r>span:first-child{font-size:12.5px;font-weight:700;line-height:1.25}.dt-r>b{font-size:13px;text-align:right;font-variant-numeric:tabular-nums}.dt-r>small{font-size:11.5px;color:var(--muted);text-align:right;line-height:1.25}.dt-r .ge-tr{height:10px}
.dt-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:7px}.dt-l button{display:grid;grid-template-columns:auto minmax(0,1fr);gap:11px;align-items:center;border:0;border-radius:11px;padding:9px 12px;background:color-mix(in srgb,var(--c) 11%,var(--surface));color:var(--fg);font:inherit;text-align:left;cursor:pointer}.dt-l button.sv{grid-template-columns:minmax(0,1fr)}.dt-l button:hover{background:color-mix(in srgb,var(--c) 20%,var(--surface))}.dt-l strong{font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}.dt-l b{display:block;font-size:12.5px}.dt-l small{display:block;font-size:11.5px;line-height:1.35;color:var(--muted)}.dt-ac{display:flex;flex-wrap:wrap;gap:8px}body.ge-foto .dt-ac{display:none}
@media (max-width:760px){.dt-g{columns:1}.dt-r{grid-template-columns:minmax(0,1fr) 46px 96px;gap:4px 8px}.dt-r .ge-tr{grid-column:1/-1;grid-row:2}.ge-ft{grid-template-columns:minmax(0,1fr)}}
.ge-dm{font-size:11px;letter-spacing:-.02em}#modalGe{z-index:85}.ge-ub{display:flex;align-items:center;gap:14px;position:relative;z-index:1}.ge-fx{display:inline-flex;align-items:center;gap:6px;margin-left:4px}.ge-fx .ct-pb{width:34px;height:34px}
html.ge-trava{overflow:hidden}html.ge-trava :is(.top,.rail){visibility:hidden}#gerePag .dcard.ge-cheia{position:fixed;inset:14px;z-index:80;margin:0;overflow:auto;align-content:start;box-shadow:0 0 0 100vmax rgba(37,30,32,.55),0 24px 60px rgba(0,0,0,.35)}.ge-cheia .ge-mw{max-height:calc(100vh - 250px);min-height:300px}.ge-cheia>.dch{position:sticky;top:-20px;z-index:6;background:var(--surface);margin-top:-20px;padding-top:14px}
.ge-pt{text-align:right;color:#fff;position:relative;z-index:1}.ge-pt b{display:block;font-size:19px;font-weight:900}.ge-pt small{font-size:12.5px;opacity:.85}.ge-jp{margin-left:auto;margin-right:8px}.ge-jt{display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding-bottom:10px;border-bottom:3px solid #711424}.ge-jt b{font-size:19px;font-weight:900}.ge-jt span{font-size:12.5px;color:var(--muted)}
body.ge-foto :is(#gerePag,.ge-md) *{animation:none!important;transition:none!important}body.ge-foto #gerePag :is(.seg,.ge-o summary .ico,.ge-dir .btn,.ge-fx,.ge-ac,.ge-cc,.rk-t,.ge-x,.ge-fb2,.ct-fat .btn){display:none!important}body.ge-foto .ge-mw,body.ge-foto .ge-md .modal-bd{max-height:none!important;overflow:visible!important}body.ge-foto #gerePag [hidden]{display:none!important}body.ge-foto #gerePag .ge-os{grid-template-columns:repeat(6,minmax(0,1fr))}
.ge-lgs{display:flex;flex-wrap:wrap;gap:8px 28px;margin-bottom:12px}#gerePag .ge-lgs .dleg,#gerePag .ge-tf .dleg,.ge-md .dleg{margin-left:0}#gerePag .dleg,.ge-md .dleg{flex-wrap:wrap;white-space:normal;gap:5px 13px}.dleg>b{font-weight:800;color:var(--fg)}
#gerePag .dleg .pt{border-radius:50%}#gerePag .dleg .vz{background:none;box-shadow:inset 0 0 0 1.5px #8a7f82}.ge-mq{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;flex:none}#gerePag .ge-mp{display:inline-block;width:13px;height:13px;border-radius:50%;margin-right:7px}#gerePag .ge-mp.vz{box-shadow:inset 0 0 0 2px #8a7f82}
.ge-rs{display:grid;grid-template-columns:132px;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border-radius:20px;overflow:hidden;background:var(--surface);border:1px solid var(--line);box-shadow:var(--sh-1)}.ge-rs h3{margin:0;display:flex;align-items:center;padding:14px 20px;font-size:13.5px;line-height:1.15;font-weight:900;color:#fff;background:radial-gradient(120% 160% at 100% 0,rgba(255,120,110,.3),transparent 60%),linear-gradient(150deg,#7d1529,#3a0a16);text-transform:uppercase;letter-spacing:.02em}
.ge-rs>:not(h3){display:block;min-width:0;border:0;background:none;color:var(--fg);font:inherit;text-align:left;padding:14px 20px}.ge-rs>:not(h3)+:not(h3){border-left:1px solid var(--line)}.ge-rs button{cursor:pointer;transition:background .15s}.ge-rs button:hover{background:var(--accent-soft)}.ge-rs small,.ge-rs span{display:block;font-size:12.5px;line-height:1.4;color:var(--muted)}.ge-rs b{display:block;font-size:15px;font-weight:900;letter-spacing:-.01em;line-height:1.25;margin:2px 0}.ge-rs button b{color:var(--accent)}html[data-tema="escuro"] .ge-rs button b{color:var(--fg)}#gerePag>.ge-nt,#gerePag .ge-ac .ge-nt{color:color-mix(in srgb,var(--fg) 78%,transparent)}
.ge-cc summary{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:13px;font-weight:700;cursor:pointer;list-style:none}.ge-cc summary::-webkit-details-marker{display:none}.ge-cc summary:hover{border-color:var(--accent)}.ge-cc summary .ico{width:17px;height:17px}.ge-cc ul{margin:10px 0 0;padding:18px 20px 18px 38px;display:grid;gap:7px;border-radius:18px;background:var(--surface);border:1px solid var(--line);font-size:13px;line-height:1.5;color:var(--muted)}.ge-cc li b{color:var(--fg)}
.ap-f{display:grid;grid-template-columns:82px 66px 50px;gap:8px;align-items:baseline;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.ap-f>span{font-size:13px;font-weight:800}.ap-f .v{color:var(--ate)}.ap-f .r{color:var(--nao)}.ap-f .m{color:var(--par)}.ap-f>span small{display:none}.ap-f u{font-size:13px;font-weight:900;text-decoration:none}.ap-rg .ap-f>*{font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}#gerePag .ap-b{padding-right:8px}.ap-b .ap-f{margin-left:auto}
.ap-rg{position:sticky;top:0;z-index:3;height:24px;border-radius:0}.ap-rg div{position:relative;height:16px}.ap-rg div span{position:absolute;translate:-50% 0;font-size:10.5px;font-weight:700;color:var(--muted)}.ap-b{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 18px;margin:12px 0 2px;padding:9px 16px;border-radius:14px;background:color-mix(in srgb,var(--accent) 9%,var(--surface));font-size:12.5px;color:var(--muted)}.ap-b>b{font-size:13.5px;font-weight:900;color:var(--fg)}.ap-b span b{color:var(--fg);font-size:14px;font-weight:900}.ap-b span b.v,.ap-l u.v{color:var(--ate)}.ap-b span b.m,.ap-l u.m{color:var(--par)}.ap-b span b.r,.ap-l u.r{color:var(--nao)}
.ap-r>.v{color:var(--ate)}.ap-r>.m{color:var(--par)}.ap-r>.r{color:var(--nao)}
.ap-h{display:flex;gap:5px;min-width:620px}.ap-h>div{flex:1;min-width:0;text-align:center}.ap-h em{display:block;font-style:normal;font-size:11px;font-weight:800;margin-bottom:4px;font-variant-numeric:tabular-nums}.ap-h s{display:flex;flex-direction:column;height:190px;border-radius:9px;overflow:hidden;text-decoration:none}.ap-h s i{display:block;flex:none;box-shadow:inset 0 -1.5px 0 var(--surface)}.ap-h small{display:block;height:18px;margin:5px 0 0;font-size:10.5px;font-weight:700;color:var(--muted);text-align:left;white-space:nowrap}
#gerePag .ge-br.ap-r{grid-template-columns:24px minmax(0,130px) minmax(0,1fr) 46px 112px 92px}.ap-r em{font-style:normal;font-size:12px;font-weight:800;color:var(--muted);text-align:right}.ap-r>span:nth-child(2){font-size:13px;font-weight:700}.ap-r .ge-tr{height:16px}
.ap-sg{justify-self:start}.ap-p{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:8px}.ap-p button{display:grid;grid-template-columns:58px minmax(96px,1fr) auto;gap:10px;align-items:center;border:0;border-radius:14px;padding:11px 14px;background:color-mix(in srgb,var(--c) 9%,var(--surface));color:var(--fg);font:inherit;text-align:left;cursor:pointer;transition:transform .15s}.ap-p button:hover{transform:translateY(-2px)}.ap-p strong{font-size:19px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.ap-p b{display:block;font-size:13px;white-space:nowrap}.ap-p small{font-size:11.5px;color:var(--muted)}.ap-q{text-align:right}
@media (max-width:760px){.ap-m{flex-direction:column;gap:7px}.ap-m>div{flex:none!important;grid-template-columns:14px 62px 1fr;align-items:center;gap:8px}.ap-m i,.ap-m>:first-child i,.ap-m>:last-child i{height:14px;border-radius:4px;margin:0}#gerePag .ge-br.ap-r{grid-template-columns:22px minmax(0,1fr) 46px;gap:6px 10px}.ap-r .ge-tr{grid-column:1/-1;grid-row:2}.ap-r small{grid-row:3;grid-column:1/3;text-align:left}.ap-r small+small{grid-column:2/-1;text-align:right}#gerePag .ge-br.ap-r>small{justify-self:start;width:auto;white-space:nowrap}#gerePag .ge-br.ap-r>small+small{justify-self:end}.ge-rs{grid-template-columns:minmax(0,1fr);grid-auto-flow:row}.ge-rs h3{display:block;padding:10px 16px}.ge-rs h3 br{display:none}.ge-rs>:not(h3){padding:11px 16px}.ge-rs>:not(h3)+:not(h3){border-left:0;border-top:1px solid var(--line)}.ap-sg{display:grid}.ap-l{grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:8px 4px}.ap-l>span{font-size:13px}.ap-l>div{grid-column:1/-1;grid-row:2}.ap-l>span small{font-size:10.5px}.ap-l>.ap-f{grid-column:1/-1;grid-row:3}.ap-f{display:flex;justify-content:space-between;gap:10px;width:100%}.ap-f>span small{display:inline;font-size:11.5px;font-weight:500;color:var(--muted);margin-left:5px}.ap-l>span small{display:inline;margin-left:8px}.ap-rg{padding-block:0}.ap-rg>span,.ap-rg>b{display:none}.ap-rg div span:first-child{translate:0 0}.ap-rg div span:last-child{translate:-100% 0}.ap-rg div span:nth-child(even){display:none}}
.gc{min-width:0;display:flex;flex-direction:column;gap:12px;padding:18px 20px;border-radius:24px 24px 24px 6px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--sh-1)}.gc h4{margin:0;font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}.gc strong{font-weight:900;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.gc.h{background:radial-gradient(90% 120% at 100% 0,rgba(255,120,110,.3),transparent 60%),linear-gradient(150deg,#7d1529,#3a0a16);border-color:transparent;color:#fff}.gc.h h4{color:rgba(255,255,255,.86)}
.gc-mw{position:relative;width:min(100%,230px);margin:0 auto}.gc-med{display:block;width:100%}.gc-med path{fill:none;stroke-linecap:round}.gc-med .t{stroke:rgba(255,255,255,.2);stroke-width:13}.gc-med .v{stroke:#fff;stroke-width:13}.gc-med .m{stroke:rgba(255,255,255,.5);stroke-width:2}.gc-med .b{fill:#7d1529;stroke:#fff;stroke-width:4}.gc-mw strong{position:absolute;inset:auto 0 4px;text-align:center;font-size:38px}
.gc-2{display:flex;justify-content:space-around;margin-top:auto;text-align:center;font-size:12px}.gc-2 b{display:block;font-size:19px;font-weight:900}
.gc-rw{display:flex;align-items:center;gap:16px}.gc-rel{width:104px;flex:0 1 104px;min-width:60px}.gc-rw>div{flex:1 0 76px}.gc-rel path{fill:none;stroke-linecap:round}.gc-rel .f{fill:var(--sunken)}.gc-rel .a{fill:#c8102e;opacity:.2}.gc-rel .k{stroke:var(--muted);stroke-width:2}.gc-rel .mt{stroke:#2a8f30;stroke-width:3;stroke-dasharray:1 6}.gc-rel .h{stroke:var(--fg);stroke-width:5}.gc-rel .n{stroke-width:3.2}.gc-rel .c{fill:var(--accent)}.gc-rw strong{display:block;font-size:28px}.gc-rw em{display:block;margin-top:7px;font-style:normal;font-size:12.5px;font-weight:700}.gc .ruim{color:var(--nao)}.gc .bom{color:var(--ate)}
.gc-p{display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:var(--muted)}.gc-p i{width:9px;height:9px;border-radius:3px;flex:none}.gc-p span{flex:1;min-width:0}.gc-p b{color:var(--fg);font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.gc-ds{display:grid;gap:11px;margin-block:auto}.gc-d>span{display:block;font-size:12px;color:var(--muted);font-weight:600;margin-bottom:4px}.gc-d>div{display:flex;align-items:center;gap:9px}.gc-d i{display:block;height:22px;flex:none;border-radius:4px 11px 11px 4px}.gc-d b{font-size:15px;font-weight:900}.gc-d small{font-size:12px;color:var(--muted)}
.gc-n{display:flex;align-items:center;gap:12px}.gc-n strong{font-size:38px}.gc-n span{font-size:12.5px;color:var(--muted);line-height:1.35}.gc-f{display:flex;gap:3px;height:12px}.gc-f i{border-radius:4px}
.gc-cw{display:flex;align-items:center;gap:20px;margin-block:auto}.gc-c{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;width:136px;flex:none}.gc-c i{aspect-ratio:1;border-radius:3px;background:rgba(255,255,255,.17)}.gc .f:not(circle){background:#ff6b5e}.gc .d:not(circle){background:#ffc27a}.gc-cw strong{font-size:38px}.gc-cw p{margin:8px 0 0;font-size:12.5px;line-height:1.4}.gc-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px}.gc-lg{display:flex;flex-wrap:wrap;gap:2px 12px}.gc-lg span{white-space:nowrap}
.gc-v{display:grid;grid-template-columns:1fr 1fr;margin-block:auto}.gc-v span{font-size:12.5px;color:var(--muted);font-weight:600}.gc-v span+span{border-left:1px solid var(--line);padding-left:16px}.gc-v strong{display:block;font-size:38px;margin-bottom:6px}.gc-v small{display:block;font-size:12px;font-weight:500}
.gc-b{display:flex;align-items:center;gap:14px;margin-block:auto}.gc-b>span{width:60px;height:60px;border-radius:50%;border:5px solid var(--c);display:grid;place-items:center;flex:none}.gc-b strong{font-size:19px}.gc-b p{margin:0;font-size:12px;color:var(--muted);line-height:1.35}.gc-b p b{display:block;font-size:13px;color:var(--fg)}
@media (max-width:1250px){.gcs.k,.gcs.i,.gcs.a{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:640px){.gcs.k,.gcs.i,.gcs.a{grid-template-columns:minmax(0,1fr)}}
.ge-dir{margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap}#gerePag .dch{flex-wrap:wrap}.ge-dia{font-size:13.5px;font-variant-numeric:tabular-nums;text-align:center;min-width:88px}.ge-dia small{font-weight:700}
.ge-plc{display:flex;flex-wrap:wrap;gap:8px 26px;align-items:baseline}.ge-plc span{font-size:12.5px;color:var(--muted);font-weight:600}.ge-plc span b{font-size:22px;font-weight:900;color:var(--c,var(--fg));margin-right:6px;font-variant-numeric:tabular-nums}html[data-tema="escuro"] .ge-plc span b{filter:brightness(1.45)}
.ge-gr{stroke:var(--line);stroke-dasharray:2 5}
.ge-onda{display:block;width:100%;height:auto}.ge-onda text{text-anchor:middle;fill:var(--muted);font-size:11px;font-weight:600}.ge-onda .ge-v{fill:var(--fg);font-size:12px;font-weight:800}.ge-onda .ge-d{fill:var(--fg);font-weight:700}.ge-s1{stop-color:var(--accent);stop-opacity:.34}.ge-s2{stop-color:var(--accent);stop-opacity:0}.ge-h{fill:none;stroke:var(--accent);stroke-width:9;opacity:.13;stroke-linecap:round}.ge-l{fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linecap:round}.ge-p{fill:var(--surface);stroke:var(--accent);stroke-width:2.6}.ge-sel{fill:var(--accent-soft)}.ge-od{cursor:pointer}.ge-od:hover .ge-p{fill:var(--accent)}
.ge-ec.on{background:var(--accent-soft)}.ge-ec:disabled{cursor:default}.ge-ec:not(:disabled):hover{background:var(--sunken)}.ge-ec em{font-style:normal;font-size:11px;font-weight:700;white-space:nowrap}
@media (min-width:1000px){.ge-pts{flex-wrap:nowrap!important;gap:5px!important}.ge-pts button{flex:0 1 24px;width:auto!important;height:auto!important;aspect-ratio:1;min-width:0}}
.ge-pts{display:flex;flex-wrap:wrap;gap:8px}.ge-pts button{width:24px;height:24px;border:0;padding:0;border-radius:50%;cursor:pointer;transition:transform .15s}.ge-pts button:hover{transform:scale(1.2)}.ge-pts .ok{background:#2a8f30}.ge-pts .atr{background:#c8102e}.ge-pts .nao{background:none;box-shadow:inset 0 0 0 3px #8a7f82}
.ge-blc{display:grid;grid-template-columns:repeat(var(--n),minmax(0,18px));gap:3px}.ge-blc i{height:16px;border-radius:3px}
.ge-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:16px}
.ge-bs{display:grid;gap:4px}.ge-br{display:grid;grid-template-columns:minmax(0,130px) minmax(0,1fr) 44px 84px;gap:12px;align-items:center;border:0;background:none;color:var(--fg);font:inherit;text-align:left;padding:8px;border-radius:9px;cursor:pointer}.ge-br.mo{grid-template-columns:minmax(0,160px) minmax(0,1fr) 40px 50px}.ge-br:hover{background:var(--sunken)}.ge-br>span:first-child{font-size:13px;font-weight:700}.ge-br>b{text-align:right;font-variant-numeric:tabular-nums}.ge-br small{font-size:11.5px;color:var(--muted);text-align:right}
.ge-tr{display:flex;gap:2px;height:14px;border-radius:7px;overflow:hidden;background:var(--sunken)}.ge-tr i{display:block;height:100%}.ge-tr.tx{height:26px;border-radius:8px}.ge-tr.tp i{min-width:0}.ge-tr.tp em.es{color:#143d17}.ge-tr.tx i{display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;align-items:center;min-width:24px;overflow:hidden}.ge-tr.tx i::before,.ap-t i::before{content:"";width:0;height:100%}.ge-tr.tx em{display:contents;font-style:normal;font-size:11.5px;font-weight:800;color:#fff;white-space:nowrap;font-variant-numeric:tabular-nums}.ge-tr.tx u,.ge-tr.tx s{text-decoration:none;font-weight:600;white-space:pre}.ge-tr.tx.tp i{min-width:0}.ge-tr.tx.tp em{display:block;padding-inline:2px;font-size:11px}.dt-o{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 14px;margin:0;font-size:13px}.dt-o dt{color:var(--muted)}.dt-o dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.ge-sp{width:6px}.ge-tf{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}.ge-lt{display:flex;flex-wrap:wrap;gap:6px}.ge-lt span{font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:8px}
.ge-mw{max-height:min(74vh,760px);overflow:auto;border-radius:16px}body:not(.ge-foto) .ge-mw.alta{height:min(74vh,760px);overflow-x:auto;overflow-y:scroll;contain:strict}body:not(.ge-foto) .ge-cheia .ge-mw.alta{height:auto;contain:none}#gerePag .ge-tb{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;font-variant-numeric:tabular-nums}
#gerePag .ge-tb th,#gerePag .ge-tb td{padding:2px;border:0;background:var(--surface);color:var(--fg);text-align:center;max-width:none;overflow:visible;font-weight:600}
#gerePag .ge-tb thead th{position:sticky;top:0;z-index:3;padding:4px 2px 8px;font-size:10.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}.ge-tb thead button,.ge-tb thead span{display:block;width:100%;border:0;background:none;color:inherit;font:inherit;padding:5px 0;border-radius:10px}.ge-tb thead button{cursor:pointer}.ge-tb thead button:hover{background:var(--sunken);color:var(--fg)}.ge-tb thead b{display:block;font-size:13px;font-weight:800;color:var(--fg);line-height:1.2}.ge-tb thead .dom{opacity:.5}
#gerePag .ge-tb tr>:first-child{position:sticky;left:0;z-index:2;width:152px;text-align:left;padding-left:8px}#gerePag .ge-tb thead tr>:first-child{z-index:4}.ge-tb thead .q1 button{text-align:left}#gerePag .ge-tb thead th.kp{width:84px}#gerePag .ge-tb thead th.km{width:60px}
.ge-tb td>span,.ge-lt span{display:block}.ge-tb td>span{height:30px;line-height:30px;border-radius:9px;font-weight:700;transition:transform .12s}.ge-tb td>span:hover{transform:scale(1.08)}
.ge-tb .ok,.ge-lt .ok{background:color-mix(in srgb,#2a8f30 24%,var(--surface));color:color-mix(in srgb,#2a8f30 46%,var(--fg))}.ge-tb .a2,.ge-lt .a2{background:#c8102e;color:#fff}
.ge-tb .fal,.ge-lt .fal{box-shadow:inset 0 0 0 1.5px #c8102e;color:var(--nao)}.ge-tb .ind,.ge-lt .ind{background:color-mix(in srgb,#eb6834 20%,var(--surface));color:color-mix(in srgb,#eb6834 50%,var(--fg))}.ge-tb .pla,.ge-lt .pla{background:color-mix(in srgb,#2a78d6 16%,var(--surface));color:color-mix(in srgb,#2a78d6 62%,var(--fg))}.ge-tb .nao,.ge-lt .nao{background:var(--sunken);color:var(--muted)}.ge-tb td>span:is(.fal,.ind,.pla,.nao){font-size:11px}
#gerePag .ge-tb .dia{background:color-mix(in srgb,var(--accent) 9%,var(--surface))}#gerePag .ge-tb thead .dia{border-radius:12px 12px 0 0}.ge-tb tbody tr:not(.gr):hover>th{background:var(--sunken)!important}
#gerePag .ge-tb .gr>*{--f:color-mix(in srgb,var(--accent) 10%,var(--surface));padding-block:9px;background:linear-gradient(var(--surface) 8px,var(--f) 8px calc(100% - 4px),var(--surface) calc(100% - 4px));padding-top:16px;padding-bottom:11px}
#gerePag .ge-tb .gr>:first-child{background:radial-gradient(120% 160% at 100% 0,rgba(255,120,110,.25),transparent 60%) 0 8px/100% calc(100% - 12px) no-repeat,linear-gradient(150deg,#7d1529,#3a0a16) 0 8px/100% calc(100% - 12px) no-repeat,var(--surface);}#gerePag .ge-tb .gr>.dia{--f:color-mix(in srgb,var(--accent) 22%,var(--surface))}
.ge-tb .gr button{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;color:#fff;font:inherit;padding:0;cursor:pointer;text-align:left}.ge-tb .gr button span{font-size:13px;font-weight:800;line-height:1.25;white-space:nowrap}.ge-tb .gr small{display:block;font-size:11px;font-weight:500;color:rgba(255,255,255,.82)}.ge-tb .gr .ico{width:15px;height:15px;flex:none;transition:transform .2s}.ge-tb .gr [aria-expanded="false"] .ico{transform:rotate(-90deg)}
.ge-tb .gr em{display:block;font-style:normal;font-size:11px;font-weight:800;line-height:1.2}.ge-tb .gr s{display:flex;align-items:flex-end;width:20px;height:26px;margin:3px auto 0;border-radius:6px;overflow:hidden;background:color-mix(in srgb,var(--fg) 9%,transparent);text-decoration:none}.ge-tb .gr s u{display:block;width:100%;background:currentColor;border-radius:4px 4px 0 0;min-height:2px}
.ge-an{width:44px;height:44px;margin:auto;border-radius:50%;display:grid;place-items:center;background:radial-gradient(closest-side,var(--surface) 76%,transparent 78%),conic-gradient(currentColor calc(var(--p)*1%),color-mix(in srgb,var(--fg) 12%,transparent) 0)}.ge-an b{font-size:11.5px;font-weight:900}
#gerePag .ge-tb td.v{color:var(--ate)}#gerePag .ge-tb td.m{color:var(--par)}#gerePag .ge-tb td.r{color:var(--nao)}#gerePag .ge-tb td.n{color:var(--muted)}#gerePag .ge-tb td.kp{padding-inline:12px}.ge-tb td.kp>b{font-size:12.5px;font-weight:800;line-height:1.2}.ge-tb td.kp i{display:block;height:5px;border-radius:5px;background:var(--sunken);overflow:hidden;margin-top:3px}.ge-tb td.kp i u{display:block;height:100%;border-radius:5px;background:currentColor}#gerePag .ge-tb td.km{color:var(--fg);font-weight:800}
.ge-chip{border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:5px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.ge-chip:hover{border-color:var(--accent)}.ge-chip small{font-weight:500;color:var(--muted)}
.rk-pod{display:grid;grid-template-columns:1fr 1.14fr 1fr;gap:14px;align-items:end;padding-top:20px}.rk-p{--c:#8d97a5;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid color-mix(in srgb,var(--c) 45%,var(--line));border-radius:22px;padding:34px 14px 16px;font:inherit;color:var(--fg);text-align:center;cursor:pointer;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 20%,var(--surface)),var(--surface) 72%);transition:transform .18s cubic-bezier(.2,.8,.3,1),box-shadow .18s}.rk-p:hover{transform:translateY(-3px);box-shadow:0 14px 30px color-mix(in srgb,var(--c) 26%,transparent)}
.rk-p.p3{--c:#b87340}.rk-p.p1{--c:#e5b142;padding:44px 16px 24px;color:#fff;border-color:transparent;background:radial-gradient(90% 80% at 50% 0,rgba(255,170,120,.34),transparent 65%),linear-gradient(165deg,#8a1830,#3a0a16);box-shadow:0 18px 40px rgba(110,18,38,.3)}
.rk-m{position:absolute;top:-20px;left:50%;translate:-50% 0;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:900;color:#2b1a08;background:radial-gradient(circle at 34% 26%,color-mix(in srgb,var(--c) 45%,#fff),var(--c) 68%);box-shadow:0 0 0 4px var(--surface),0 6px 14px rgba(0,0,0,.24)}.p1 .rk-m{width:56px;height:56px;top:-24px;font-size:19px}
.rk-p>b{font-size:15px;font-weight:900;letter-spacing:-.01em}.rk-p>small{font-size:12px;color:var(--muted)}.rk-p>strong{font-size:28px;font-weight:900;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:6px}.rk-p>em{font-style:normal;font-size:12.5px;font-weight:600;color:var(--muted);margin-bottom:9px}.rk-p.p1>b{font-size:19px}.rk-p.p1>strong{font-size:38px}.rk-p.p1 :is(small,em,.rk-s){color:rgba(255,255,255,.84)}.rk-s{font-size:12px;color:var(--muted);margin-top:8px}
.rk-fo{display:inline-flex;gap:4px}.rk-fo i{width:11px;height:11px;border-radius:50%;background:#c8102e}.rk-fo .v{background:#2a8f30}.rk-fo .m{background:#d18a10}.rk-fo .n{background:none;box-shadow:inset 0 0 0 2px #8a7f82}.p1 .rk-fo i{box-shadow:0 0 0 1.5px rgba(255,255,255,.75)}.p1 .rk-fo .n{box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.rk-l{display:grid;gap:6px}.rk-r{display:grid;grid-template-columns:44px minmax(110px,1fr) 170px minmax(150px,1.7fr) 64px 60px;gap:14px;align-items:center;width:100%;border:0;border-radius:14px;padding:8px 14px 8px 8px;background:color-mix(in srgb,var(--fg) 4%,var(--surface));color:var(--fg);font:inherit;text-align:left;cursor:pointer;transition:background .15s,transform .15s}.rk-r:not(.rk-h):hover{background:var(--accent-soft);transform:translateX(3px)}.rk-h{background:none;padding-block:4px 0;cursor:default;font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}.rk-h span:nth-child(n+5){text-align:right}
.rk-n{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;font-size:13px;font-weight:900;background:var(--surface);font-variant-numeric:tabular-nums}.rk-e b{display:block;font-size:13px;font-weight:700;line-height:1.25}.rk-r small{font-size:11.5px;color:var(--muted)}.rk-f .rk-fo{display:flex;margin-bottom:3px}.rk-b{display:flex;align-items:center;gap:12px;color:var(--nao)}.rk-b.v{color:var(--ate)}.rk-b.m{color:var(--par)}.rk-b i{flex:1;height:9px;border-radius:9px;overflow:hidden;background:color-mix(in srgb,var(--fg) 9%,transparent)}.rk-b u{display:block;height:100%;border-radius:9px;background:currentColor}.rk-b b{font-size:13px;font-weight:900;min-width:48px;text-align:right;font-variant-numeric:tabular-nums}.rk-o{text-align:right;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
.rk-t{justify-self:center}.rk-x{display:flex;flex-wrap:wrap;gap:7px;align-items:center;font-size:12.5px;color:var(--muted);border-top:1px dashed var(--line);padding-top:12px}.rk-x>b{color:var(--fg)}
@media (max-width:760px){.rk-p:not(.p1)>b{font-size:13.5px;white-space:nowrap}.rk-p:not(.p1){padding-inline:6px}.rk-pod{grid-template-columns:1fr 1fr;row-gap:34px}.rk-p.p1{grid-column:1/-1;order:-1}.rk-h{display:none}.rk-r{grid-template-columns:36px minmax(0,1fr) auto;gap:6px 10px;padding:10px 12px 10px 8px}.rk-f{text-align:right}.rk-f .rk-fo{display:inline-flex}.rk-f small{display:none}.rk-f .rk-fo i{width:9px;height:9px}.rk-b{grid-column:2/-1}.rk-o{display:none}}@media (prefers-reduced-motion:reduce){.rk-p,.rk-r{transition:none}}
.ge-tb tbody th small{text-transform:none;letter-spacing:0}.ge-tb tbody th>small{display:block;font-size:11px;color:var(--muted);font-weight:500;margin-top:-4px}
.ge-lk{border:0;background:none;padding:4px 0;font:inherit;font-weight:800;color:var(--accent);cursor:pointer;white-space:nowrap;text-align:left}.ge-lk:hover{text-decoration:underline}
.ge-nt{margin:0;font-size:12px;color:var(--muted);font-weight:500;font-style:normal;max-width:110ch}.ge-sb{display:block;font-size:11.5px;color:var(--muted);font-weight:500}
.ge-mn{font-size:.72em;font-weight:900;margin-left:2px;vertical-align:super;line-height:0}.ge-ml{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:var(--muted)}.ge-ml .ge-mn{font-size:10.5px;line-height:1;margin:0}.ge-mb{justify-content:flex-end}.ge-ul{margin:6px 0 12px;padding-left:18px;font-size:13px;line-height:1.6}
.ge-ac{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.ge-ac .btn,.ge-dir .btn{display:inline-flex;align-items:center;gap:7px}.ge-ac .ico,.ge-dir .ico{width:16px;height:16px}
.ge-esp{display:flex;gap:6px}.ge-ec{flex:1;min-width:36px;display:grid;grid-template-rows:var(--a) auto var(--b);border:0;background:none;color:var(--fg);font:inherit;padding:4px 2px;border-radius:9px;cursor:pointer;justify-items:center}.ge-ec em{margin:0;padding:4px 0;width:100%;text-align:center;border-block:1px solid var(--line)}.ge-ec span{width:100%;max-width:30px;display:flex;flex-direction:column;min-height:0;align-items:stretch;text-align:center}.ge-e1{justify-content:flex-end}.ge-ec i{display:block}.ge-e1 i{border-radius:6px 6px 0 0}.ge-e2 i{border-radius:0 0 6px 6px}.ge-ec b{font-size:12px;font-variant-numeric:tabular-nums;line-height:1.4}
.ge-imp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}.ge-imp button{display:grid;gap:5px;text-align:left;border:0;background:var(--sunken);color:var(--fg);border-radius:12px;padding:12px 14px;font:inherit;cursor:pointer}.ge-imp button:hover{background:var(--accent-soft)}.ge-imp b{font-size:12.5px}.ge-imp strong{font-size:19px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.ge-imp .ge-tr{height:8px;background:var(--line)}.ge-imp small{font-size:11.5px;color:var(--muted)}
.ge-tl{display:grid;grid-template-columns:120px repeat(var(--n),minmax(14px,1fr)) 44px;gap:4px;align-items:center}.ge-tl em{font-style:normal;font-size:10.5px;color:var(--muted);text-align:center;font-weight:700}.ge-ec em small,.ge-tl em small{display:block;font-size:10.5px;font-weight:600;color:var(--muted)}.dt-l strong{white-space:nowrap}.ge-tl i{display:block;height:20px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--line)}.ge-tl>b{text-align:center;font-size:13px}.ge-tl .ge-lk{font-size:12px}
.ge-cg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:20px;align-items:start}.ge-cg h5{margin:0 0 8px;font-size:13px}.ge-cg h5 span{color:var(--muted)}.ge-cf{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:12.5px}.ge-cf span{grid-column:1;color:var(--muted)}.ge-cf .btn{grid-column:2;grid-row:1/3}
.ge-fb2{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.ge-fb2 input{flex:1 1 220px;min-width:0;min-height:38px;border:1px solid var(--line);border-radius:9px;padding:7px 11px;background:var(--surface);color:var(--fg);font:inherit}.ge-fb2 .seg{flex-wrap:wrap}.ge-fb2 .chipf{cursor:pointer;padding-right:12px}
.ge-od2{margin-top:16px}.ge-od2 h5{margin:0 0 8px;font-size:13.5px;font-weight:800}.ge-od2 h5 span{font-size:12px;font-weight:600;color:var(--muted)}
.ge-os{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));gap:12px;align-items:start;grid-auto-flow:dense}
.ge-o{min-width:0;border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 15%,var(--surface)),var(--surface) 78%);border:1px solid color-mix(in srgb,var(--c) 26%,var(--line));transition:transform .18s cubic-bezier(.2,.8,.3,1),box-shadow .18s}.ge-o:not([open]):hover{transform:translateY(-2px);box-shadow:0 10px 24px color-mix(in srgb,var(--c) 20%,transparent)}
.ge-o summary{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:center;padding:13px 14px 12px;cursor:pointer;list-style:none;border-radius:18px}.ge-o summary::-webkit-details-marker{display:none}.ge-o summary:focus-visible{outline:2px solid #1f86e0;outline-offset:2px}
.ge-oe{justify-self:start;font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;color:var(--fg);background:color-mix(in srgb,var(--c) 20%,var(--surface));margin-bottom:5px}.ge-o summary .ico{width:16px;height:16px;color:var(--muted);transition:transform .2s;margin-bottom:5px}
.ge-o summary>b,.ge-om,.ge-o summary small{grid-column:1/-1;min-width:0}.ge-o summary>b{font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.15;font-variant-numeric:tabular-nums}.ge-om{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ge-o summary small{font-size:11.5px;color:var(--muted)}
.ge-o[open]{grid-column:span 2;border-color:color-mix(in srgb,var(--c) 60%,var(--line));box-shadow:0 16px 38px color-mix(in srgb,var(--c) 17%,transparent)}.ge-o[open] summary{padding:16px 18px 10px}.ge-o[open] summary>b{font-size:22px}.ge-o[open] summary .ico{transform:rotate(180deg)}.ge-o[open] .ge-om{white-space:normal;font-size:13.5px}
.ge-ob{padding:0 18px 18px;display:grid;gap:13px;animation:ge-abre .24s cubic-bezier(.2,.8,.3,1)}@keyframes ge-abre{from{opacity:0;transform:translateY(-6px)}}.ge-ob p{margin:0;font-size:13px;line-height:1.45;color:var(--muted)}
.ge-or{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--fg) 5%,var(--surface))}.ge-or i{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;flex:none;background:linear-gradient(150deg,#b3203f,#6a1224);color:#fff;font-style:normal;font-weight:800;font-size:13px}.ge-or div{flex:1;min-width:0}.ge-or span{display:block;font-size:11.5px;color:var(--muted)}.ge-or b{font-size:14px;font-weight:800}.ge-or em{font-style:normal;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:var(--surface);white-space:nowrap}
.ge-oq{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ge-oq div{border-radius:14px;padding:11px 6px;text-align:center}.ge-oq b{display:block;font-size:19px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.ge-oq span{display:block;font-size:11px;margin-top:4px;line-height:1.25}.ge-oq .v{background:var(--ate-soft);color:var(--ate)}.ge-oq .r{background:var(--nao-soft);color:var(--nao)}.ge-oq .n{background:color-mix(in srgb,var(--fg) 5%,var(--surface));color:var(--muted)}
.ge-ob dl{margin:0;display:grid;gap:7px}.ge-ob dl div{display:flex;justify-content:space-between;gap:14px;font-size:13px}.ge-ob dt{color:var(--muted)}.ge-ob dd{margin:0;font-weight:700;text-align:right}.ge-oa{display:flex;gap:8px}.ge-oa .btn{min-height:42px;justify-content:center;border-radius:12px}.ge-oa .primary{flex:1}
@media (max-width:480px){.ge-os{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.ge-o summary>b{font-size:15px}}@media (prefers-reduced-motion:reduce){.ge-o,.ge-o summary .ico{transition:none}.ge-ob{animation:none}}
#ge-oc{min-width:0}#ge-oc>.btn{margin-top:12px}
.ge-md{width:min(880px,95vw);max-width:95vw}.ge-md:has(.at){width:min(1140px,95vw)}.at{display:grid;gap:12px;min-width:0;scroll-margin-top:8px;transition:opacity .15s}.at[aria-busy]{opacity:.55}.at-n,.at-c{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.at-n .btn{min-width:40px;min-height:40px;justify-content:center;font-size:15px}.at-n .seg button{min-height:40px}.at-g{display:inline-flex;gap:8px;align-items:center;min-width:0}.at-n select{min-height:40px;width:auto;max-width:100%}.at-c .btn{min-height:36px}.at-c .btn[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}.at .utab{min-width:860px}.at-l td:first-child{box-shadow:inset 4px 0 0 var(--c);padding-left:14px}.at .ptl-gap td:first-child,.at-ds td:first-child{padding-left:14px}.at-l.al td{background:var(--nao-soft)}.at-l.al td:nth-child(3){color:var(--nao);font-weight:800}.pill.at-s{background:color-mix(in srgb,var(--c) 14%,var(--surface));color:color-mix(in srgb,var(--c) 78%,var(--fg));white-space:nowrap}.at-ds td{background:color-mix(in srgb,#2a78d6 12%,var(--surface))!important;color:color-mix(in srgb,#2a78d6 80%,var(--fg));font-weight:700;font-size:12.5px}.at-d td{background:var(--accent-soft)!important;font-size:13px}.at-p{max-height:62vh;overflow:auto}body.ge-foto .at-p{max-height:none}body.ge-foto .at-n,body.ge-foto .at-c{display:none}.at-b{background:none;border:0;padding:6px 0;font:inherit;font-weight:700;color:var(--accent);text-decoration:underline;text-underline-offset:3px;cursor:pointer}.ge-md .modal-bd{display:grid;gap:14px;max-height:74vh;overflow:auto;min-width:0}.seg.ld-m{display:inline-grid;grid-template-columns:1fr 1fr;justify-self:start;max-width:100%}.ld-m button{min-height:52px;display:grid;gap:1px;align-content:center;justify-items:center;text-align:center}.ld-m b{font-size:13.5px}.ld-m small{font-size:11.5px;font-weight:500;opacity:.85}.ge-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.ge-form .ge-lg{grid-column:1/-1}.ge-md.ldm{width:min(1040px,95vw)}.ld{display:grid;gap:12px;min-width:0}.ld input,.ld select{min-height:40px;min-width:0;width:100%}.ld-t{display:flex;align-items:center;gap:8px}.ld .ld-t input{width:170px}.ld-t .btn{min-width:40px;min-height:40px;justify-content:center;font-size:15px}.ld-l{display:grid;gap:8px}.ld-r{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1.1fr) minmax(0,1.1fr) minmax(0,1.1fr);gap:8px 10px;align-items:center;background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:12px;padding:9px 12px}.ld-r.tem{border-left-color:#eb6834}.ld-e b{display:block;font-size:13px;font-weight:800}.ld-e small{display:block;font-size:11.5px;color:var(--muted);overflow-wrap:anywhere}.ld-a select{max-width:280px}.ld-p{position:sticky;bottom:-18px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 18px;margin:0 -18px -18px;background:var(--surface);border-top:1px solid var(--line)}@media (max-width:760px){.ld-r{grid-template-columns:minmax(0,1fr)}.ld-a select{max-width:none}}.ge-form input,.ge-form select{width:100%;min-height:40px}
@media (max-width:760px){.ge-ub{width:100%;flex-wrap:wrap}.ge-ub .uprint{width:100%;justify-content:center}#gerePag .ge-ub .uprint span{display:inline}#gerePag .ubar>*{max-height:none}#gerePag .dcard.ge-cheia{inset:0;border-radius:0}body.ge-foto #gerePag .ge-os{grid-template-columns:repeat(2,minmax(0,1fr))}.ge-dir{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ge-fx{margin-left:auto}#gerePag .ge-tb tr>:first-child{width:142px}.ge-bar{align-items:stretch!important}.ge-tg{width:100%}.ge-tg button{flex:1;min-width:0;padding:6px 8px;gap:7px}.ge-tg small{display:none}.ge-tg b{font-size:11.5px;letter-spacing:0}.ge-tg .ico{display:none}.ge-tg button{justify-content:center;text-align:center}.ge-bar{padding-inline:14px!important}.ge-dir{margin-left:0;width:100%}.ge-br{grid-template-columns:minmax(0,1fr) 44px 84px}.ge-br.mo{grid-template-columns:minmax(0,1fr) 40px 50px}.ge-br .ge-tr,.ge-br .ge-blc{grid-column:1/-1;grid-row:2}.ge-form{grid-template-columns:minmax(0,1fr)}}
#gerePag[data-sv] .ubar{background:linear-gradient(90deg,transparent 0 58%,rgba(250,72,2,.22) 58% 58.4%,transparent 58.4%),radial-gradient(50% 190% at 72% 120%,rgba(250,72,2,.42),transparent 64%),linear-gradient(135deg,#4a0d1a,#1c0a0f)}
#gerePag[data-sv] .ge-tg{grid-template-columns:repeat(2,1fr)}#gerePag[data-sv] .ge-tg::before{width:calc((100% - 10px)/2);background:#FA4802;box-shadow:0 6px 16px rgba(0,0,0,.35)}#gerePag[data-sv] .ge-tg button[aria-selected="true"]{color:#000;text-shadow:none}#gerePag[data-sv] .ge-tg [aria-selected="true"] small{opacity:1}#gerePag[data-sv] .seg button[aria-pressed="true"]{background:#FA4802!important;color:#000!important}
.sv-k .sv-n,.gcs.a.sv-k .ap-n{font-size:28px}.sv-k .gc-p small{font-size:11.5px;font-weight:600;color:var(--muted)}#gerePag[data-sv] .dcard>.dleg{margin:0 0 10px}
.tm-r.sv-r{grid-template-columns:minmax(170px,1.2fr) minmax(190px,1.6fr) repeat(var(--n),minmax(70px,92px))}.sv-r .tm-n small{display:block;font-size:11.5px;font-weight:500;color:var(--muted)}.sv-r .tm-b i{display:flex;gap:1px;height:12px}.sv-r .tm-b u{border-radius:3px}.sv-r .tm-b strong{min-width:84px;white-space:nowrap}.sv-m{margin-top:12px}
.sv-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.sv-2 .tm-r.sv-r{grid-template-columns:minmax(120px,1fr) minmax(150px,1.3fr) repeat(var(--n),62px)}
.sv-g{display:flex;gap:6px;align-items:flex-end;padding-top:6px}.sv-g button{flex:1 1 0;min-width:40px;max-width:90px;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:none;color:var(--fg);font:inherit;padding:4px 2px;border-radius:10px;cursor:pointer}.sv-g button:disabled{cursor:default;opacity:.6}.sv-g button:not(:disabled):hover{background:var(--sunken)}.sv-g b{font-size:11px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}.sv-g span{display:flex;flex-direction:column;gap:1px;width:100%;max-width:34px;border-radius:8px 8px 3px 3px;overflow:hidden}.sv-g i{display:block;min-height:2px}.sv-g small{font-size:11px;line-height:1.25;color:var(--muted);text-align:center}.sv-g em{display:block;font-style:normal;font-weight:700}
.sv-2>.dcard{margin:0;height:100%}.sv-i{display:grid;gap:8px}.sv-i>*{display:grid;gap:3px;border:0;border-left:4px solid #FA4802;border-radius:10px;padding:9px 12px;background:linear-gradient(90deg,color-mix(in srgb,#FA4802 13%,var(--surface)),color-mix(in srgb,var(--fg) 4%,var(--surface)) 70%);color:var(--fg);font:inherit;text-align:left}.sv-i>button{cursor:pointer}.sv-i>button:hover{background:color-mix(in srgb,#FA4802 20%,var(--surface))}.sv-i>*>b{font-size:11.5px;font-weight:700;color:var(--muted)}.sv-i span{font-size:13.5px;line-height:1.4}.sv-i span b{font-weight:800}
.sv-cp>div{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(64px,1fr));gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);font-size:12.5px;font-variant-numeric:tabular-nums}.sv-cp>div>:not(:first-child){text-align:right}.sv-cp>div:first-child{font-size:11.5px;font-weight:700;color:var(--muted);padding-top:0}.sv-cp b{font-size:14px;font-weight:800}.sv-cp em{font-style:normal;font-weight:800;white-space:nowrap;justify-self:end;padding:3px 8px;border-radius:8px}.sv-cp .bom{background:#1f7a2b;color:#fff}.sv-cp .ruim{background:#c8102e;color:#fff}
.sv-mt{width:100%;border-collapse:separate;border-spacing:3px;font-size:12.5px;font-variant-numeric:tabular-nums}.sv-mt th{font-weight:700;text-align:center;padding:6px;font-size:11.5px;line-height:1.25;min-width:76px}.sv-mt thead th{background:linear-gradient(150deg,#7d1529,#3a0a16);color:#fff;border-radius:7px}.sv-mt small{display:block;font-size:10.5px;font-weight:500;color:#ffd9d0}.sv-mt tr>th:first-child{text-align:left;white-space:nowrap;position:sticky;left:0;z-index:1}.sv-mt tbody th{background:var(--surface)}.sv-mt td{padding:0;text-align:center}.sv-mt td button{width:100%;min-height:32px;border:0;border-radius:7px;color:var(--fg);font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}.sv-mt td button:hover{outline:2px solid #FA4802}.sv-mt i{color:var(--muted);font-style:normal}.sv-mt td>b{font-size:13px;white-space:nowrap;padding:0 6px}
.sv-b .dt-r,.tmw .dt-r{grid-template-columns:minmax(0,132px) minmax(0,1fr) 78px 112px}.sv-sl{min-height:34px;max-width:230px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--fg);font:inherit;font-size:12.5px;padding:0 10px}#gerePag[data-sv] .ge-dir{flex-wrap:wrap}
#gerePag[data-sv] .sv-k>.gc:not(.h){--cc:#1f8a8a;border-top:5px solid var(--cc);background:linear-gradient(155deg,color-mix(in srgb,var(--cc) 38%,var(--surface)),color-mix(in srgb,var(--cc) 8%,var(--surface)) 85%)}#gerePag[data-sv] .sv-k>.gc:nth-child(3){--cc:#FA4802}#gerePag[data-sv] .sv-k>.gc:nth-child(4){--cc:#d9a300}
#gerePag[data-sv] .dcard{border-top:4px solid var(--cq,#FA4802)}#gerePag[data-sv] .dcard>.dch .dch-i{background:var(--cq,#FA4802)!important;color:#000!important}#gerePag[data-sv] .sv-2>.dcard:nth-child(2){--cq:#d9a300}
#gerePag[data-sv] .sv-r .tm-n em{background:#7d1529;color:#fff}#gerePag[data-sv] .sv-c1+.sv-r .tm-n em{background:#FA4802;color:#000}
.sv-ct{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:18px;align-items:start}.sv-cal{display:grid;grid-template-columns:repeat(7,minmax(92px,1fr));gap:6px}.sv-rl{min-width:0;overflow-x:auto;padding:2px}.sv-cal u{text-decoration:none;white-space:nowrap}.sv-cal h5{margin:0;padding:7px;border-radius:8px;text-align:center;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;background:linear-gradient(150deg,#7d1529,#3a0a16);color:#fff}
.sv-cal>:is(div,button){--c:#8a7f82;display:flex;flex-direction:column;justify-content:flex-start;gap:5px;min-height:104px;border:0;border-top:3px solid var(--c);border-radius:10px;padding:8px 9px;font:inherit;text-align:left;color:var(--fg);background:color-mix(in srgb,var(--c) 14%,var(--surface))}.sv-cal h6,.sv-la h6{margin:0;font-size:11.5px;font-weight:700;color:var(--muted)}.sv-cal strong{font-size:19px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}.sv-cal p{margin:0;font-size:11px;line-height:1.35;overflow-wrap:anywhere}.sv-cal p span{display:block;margin-bottom:3px}.sv-cal>.ok{--c:#1f8a8a}.sv-cal>.fa{--c:#c8102e}.sv-cal>.fo{--c:#d9a300}.sv-cal>.vz{--c:var(--line);background:none}.sv-cal>button{cursor:pointer}.sv-cal>button:hover{outline:2px solid var(--c)}
.sv-la{display:grid;gap:8px}.sv-la>div{padding:10px 13px;border-radius:12px;background:color-mix(in srgb,var(--fg) 5%,var(--surface))}.sv-la strong{display:block;margin-top:3px;font-size:19px;font-weight:900;font-variant-numeric:tabular-nums}.sv-la>.fa{background:color-mix(in srgb,#c8102e 12%,var(--surface))}#sv-form{display:grid;gap:12px}
@media (max-width:1100px){.sv-2,.sv-ct{grid-template-columns:minmax(0,1fr)}.sv-la{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}}@media (max-width:700px){.sv-b .dt-r,.tmw .dt-r{grid-template-columns:minmax(0,1fr) 78px 96px}.sv-cp>div{grid-template-columns:minmax(0,1.2fr) repeat(3,minmax(56px,1fr));gap:6px;font-size:11.5px}.sv-cal{grid-template-columns:repeat(7,118px)}.tm-r.sv-r,.sv-2 .tm-r.sv-r{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
  document.head.appendChild(css);

  /* só começa depois do login, quando a base do site já foi lida (senão a tela abriria com "Faça login") */
  let espera = 0;
  const vai = () => { clearTimeout(espera); if (!naPag()) return; if (!carregado && !X.cadastro().cfgBase) { espera = setTimeout(vai, 400); return; } abrir(); };
  window.addEventListener('hashchange', () => { if (exp) { exp = ''; if (carregado) desenha(); } vai(); });
  /* a página também é mostrada depois do login, sem mudar o endereço */
  new MutationObserver(() => { if (!sec.hidden && !carregado && !erro) vai(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  if (!sec.hidden) vai();
})();
