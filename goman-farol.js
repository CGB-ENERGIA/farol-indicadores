/* =========================================================
   Central de Indicadores · GOMAN: Jornada em Campo (17/12/2026)
   Início do turno, 1ª atividade e tempo de execução de todas as equipes da GOMAN, com metas ajustáveis.
   Fonte: relatórios MAN e OBRAS do SIGA já salvos no site (coleção "banco"). Metas: config/goman (só o administrador altera).
   Equipe, base, estrutura e jornada: cadastro de prefixos. Só entram prefixos cadastrados na GOMAN.
   ========================================================= */
(function () {
  'use strict';
  const X = window.FAROL_EXT, sec = document.getElementById('gomPag'), fil = document.getElementById('fGom'); if (!X || !sec || !fil) return;
  const { PAGINAS, GRUPO_ICO, GRUPO_SUB, pag, esc, dataBR, toast } = X, G = 'Jornada em Campo', ID = 'gom-jornada';
  { const i = PAGINAS.findIndex(p => p.g === 'Administração'); PAGINAS.splice(i < 0 ? PAGINAS.length : i, 0, { id: ID, nm: 'Jornada em Campo', sub: 'Início do turno e execução', ic: 'sono', g: 'Produção CGB', fora: true }); GRUPO_SUB[G] = 'Início do turno e tempo de execução'; }

  /* ---------- área ---------- */
  /* GOMAN, GSTC e GERE usam a mesma tela; muda o relatório do SIGA e as equipes. Meta de execução só existe na GOMAN. */
  const AREAS = { GOMAN: ['MAN', 'OBRAS'], GSTC: ['COI'], GERE: ['FIS'] }, CACHE = {};
  let AR = 'GOMAN';
  const temMeta = () => AR === 'GOMAN';

  /* ---------- metas ---------- */
  const TIPOS = ['Construção', 'Construção Spot', 'Linha viva', 'Poda', 'Manutenção TAT', 'Qualidade'];
  /* sugestão até alguém salvar outra: o que os 25% melhores turnos de cada tipo fizeram em dez/2026, arredondado */
  const PADRAO = { lim: 15, tol: 30, plan: 480, exec: { 'Construção': 390, 'Construção Spot': 345, 'Linha viva': 315, 'Poda': 270, 'Manutenção TAT': 255, 'Qualidade': 165 } };
  let M = JSON.parse(JSON.stringify(PADRAO)), mSalva = null;
  const MAXEX = 720; // mais de 12h de serviço num turno: lançamento esquecido aberto, fica fora das médias
  const COR = { ok: '#2a8f30', tol: '#d99100', fora: '#c8102e', nd: '#8a7f82' };
  const PARTE = [['sv', 'Serviço', '#2a8f30'], ['ds', 'Deslocamento lançado', '#2a78d6'], ['al', 'Almoço', '#e2a52b'], ['ck', 'Checklist', '#8a63c9'], ['rb', 'Retorno à base', '#3aa6b5'], ['id', 'Indisponibilidade', '#eb6834'], ['sr', 'Intervalo sem lançamento', '#8a7f82']];
  const ST = { ok: 'No horário', tol: 'Na tolerância', fora: 'Atrasado', ind: 'Indisponível', sem: 'Sem registro', hor: 'Horário a cadastrar' };

  /* ---------- ajuda ---------- */
  const el = id => document.getElementById(id), num = v => numBR(Number(v || 0));
  const hm = m => m == null || isNaN(m) ? '–' : String(Math.floor(Math.round(m) / 60) % 24).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
  const dur = m => { if (m == null || isNaN(m)) return '–'; m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const pc = (a, b, n) => b && a != null ? (a / b * 100).toLocaleString('pt-BR', { minimumFractionDigits: n == null ? 1 : n, maximumFractionDigits: n == null ? 1 : n }) + '%' : '–';
  const pl = (n, s, p) => num(n) + ' ' + (n === 1 ? s : p);
  const med = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null, soma = (l, f) => l.reduce((a, x) => a + (f(x) || 0), 0);
  const limpo = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const titulo = s => String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Do|Da|De)\b/g, x => x.toLowerCase());
  const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], ds = d => new Date(d + 'T12:00:00Z').getUTCDay(), dSem = d => d ? dataBR(d) + ' ' + SEM[ds(d)] : '', dC = d => d.slice(8) + '/' + d.slice(5, 7);
  const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const svg = p => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = { rel: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', bar: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', alvo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>', foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>', baixa: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>' };
  async function api(u, b) { const r = await fetch('/api/' + u, Object.assign({ credentials: 'same-origin' }, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : {})), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não foi possível falar com o servidor.'); return j; }
  const ungz = async b => { const a = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };

  /* ---------- leitura do SIGA ---------- */
  let DIAS = CACHE.GOMAN = {}; // dia -> { f: fontes que existem, r: { equipe: [atividade] } }
  const hora = s => { const m = /(\d+):(\d+)(?::\d+)?\s*(AM|PM)?/i.exec(s || ''); if (!m) return null; let h = +m[1]; if (m[3]) { h %= 12; if (/pm/i.test(m[3])) h += 12; } return h * 60 + +m[2]; }, minu = s => { const m = /(\d+):(\d+)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : 0; };
  const TIPO = { 'CHECKLIST INICIO DO TURNO': 'ck', 'INTERVALO PARA ALMOCO': 'al', 'RETORNO A BASE': 'rb', 'INDISPONIBILIDADE': 'id' };
  /* serviço de campo: nas equipes de obras só o tipo Obras (mesma regra do site da Equatorial); nas demais, tudo menos carga e descarga de material */
  const vale = (r, t) => /^MA-[A-Z]{3}-O/.test(r) ? t === 'OBRAS' : !/CARGA E DESCARGA/.test(t);
  async function leDia(d) {
    const o = { f: [], r: {}, p: {} };
    /* hoje (em andamento): nada conta depois de agora; serviço iniciado vai até agora, não até o fim planejado */
    const AG = d === hoje() ? (() => { const x = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' })); return x.getHours() * 60 + x.getMinutes(); })() : null;
    await Promise.all(AREAS[AR].map(async f => {
      const le = async k => { const j = await api('doc?c=banco&id=' + f + '_' + d + '_' + k); return j.existe ? j.dados : null; }, p0 = await le(0); if (!p0) return; o.f.push(f);
      const P = [p0].concat(await Promise.all(Array.from({ length: (p0.nk || 1) - 1 }, (_, k) => le(k + 1))));
      for (const x of P) {
        if (!x) continue; const C = x.cols || p0.cols, i = n => C.indexOf(n), c = { r: i('Recurso'), st: i('Status da Atividade'), a: i('Início'), b: i('Fim'), d: i('Duração'), v: i('Tempo de Deslocamento'), t: i('Tipo de Atividade (2)'), m: i('Tipo de Indisponibilidade'), o: i('Observação'), id: i('ID da Atividade'), ci: i('Cidade'), nt: i('Número da Nota'), os: i('Ordem de Serviço') };
        for (const l of JSON.parse(x.z ? await ungz(x.z) : x.j)) {
          const a = hora(l[c.a]), st = limpo(l[c.st]), tp = limpo(l[c.t]), eq = String(l[c.r] || '').replace(/\s/g, '').toUpperCase();
          if (!TIPO[tp] && !/CANCEL/.test(st) && vale(eq, tp)) (o.p[eq] = o.p[eq] || {})[String(l[c.id] || '') || l[c.a] + tp] = /^CONCLU/.test(st) ? 1 : 0;
          if (a == null || /CANCEL|PENDENTE|NAO INICI/.test(st)) continue;
          const D = minu(l[c.d]); let b = hora(l[c.b]); if (b == null) b = a + D; else if (b < a) b += 1440;
          if (AG != null) { if (a > AG) continue; b = Math.min(b, AG); }
          const nt = l[c.t] || '', r = eq;
          (o.r[r] = o.r[r] || []).push({ k: TIPO[limpo(nt)] || 'sv', t: nt, a, b, v: minu(l[c.v]), m: l[c.m] || '', o: l[c.o] || '', ci: l[c.ci] || '', id: String(l[c.id] || ''), s: /^CONCLU/.test(st) ? 'ok' : /NAO CONCLU/.test(st) ? 'fora' : 'tol', nt: String(l[c.nt] || l[c.os] || '') });
        }
      }
    }));
    /* a mesma atividade pode vir nos dois relatórios: conta uma vez */
    for (const r in o.r) { const v = new Set(); o.r[r] = o.r[r].filter(x => { const k = x.id || x.a + x.t; if (v.has(k)) return false; v.add(k); return true; }).sort((x, y) => x.a - y.a || x.b - y.b); }
    return o;
  }
  async function trazDias(de, ate) {
    const L = []; for (let d = de; d <= ate; d = mais(d, 1)) if (!DIAS[d]) L.push(d);
    const anda = async () => { while (L.length) { const d = L.shift(); DIAS[d] = await leDia(d); } };
    await Promise.all(Array.from({ length: 6 }, anda));
  }

  /* ---------- cadastro ---------- */
  const prefixos = () => { const { cad, cfgBase } = X.cadastro(); return Object.assign({}, cfgBase && cfgBase.prefixos, cad && cad.prefixos); };
  function equipes() {
    const P = prefixos(), o = {};
    for (const r in P) { const p = P[r]; if (!p || p.g !== AR || X.ehNaoCgb(r)) continue; o[r] = { r, b: p.b || '', e: p.e || '', j: p.j || [], ini: Number.isFinite(p.ini) ? p.ini : null, t: AR !== 'GOMAN' ? titulo(p.e) : NO_STI.includes(r) ? 'Construção Spot' : tipoDe(r, p.e), ct: contrato(r, p.e) }; }
    return o;
  }
  /* o tipo sai da letra do prefixo (O, P, G, V, T, Q); o contrato Spot, da estrutura cadastrada */
  function tipoDe(r, e) { const l = (/^MA-[A-Z]{3}-([A-Z])/.exec(r) || [])[1], E = limpo(e); return l === 'O' || /CONSTRU/.test(E) ? /SPOT/.test(E) ? 'Construção Spot' : 'Construção' : l === 'P' || l === 'G' || /PODA/.test(E) ? 'Poda' : l === 'V' || /LINHA VIVA/.test(E) ? 'Linha viva' : l === 'Q' || /QUALIDADE/.test(E) ? 'Qualidade' : 'Manutenção TAT'; }
  /* horário que o SIGA prevê para estas equipes; o horário salvo em Cadastros vale mais */
  const HORA = { 'MA-BDC-O006M': 450, 'MA-BDC-O007M': 450 };
  /* contrato: cada Spot é cobrado separado. A regra fica no index.html (spotDe) e vale também para Disponibilidade e Início das atividades */
  const CONTR = ['Spot BDC', 'Spot STI', 'Demais equipes'];
  const contrato = X.spotDe, NO_STI = X.spotSti;
  function feriado(b, d) { const { cad, cfgBase } = X.cadastro(), B = limpo(b), m = cad && cad.feriadosMun; return !!((cfgBase && cfgBase.feriados && cfgBase.feriados[d]) || (cad && cad.feriados && cad.feriados[d]) || m && Object.keys(m).some(k => k.endsWith('|' + d) && limpo(k.split('|')[0]) === B)); }
  function folga(q, d) { const { cad, cfgBase } = X.cadastro(), m = o => o && Object.keys(o).some(k => { const p = k.split('|'); return p[2] === d && limpo(p[0]) === limpo(q.b) && limpo(q.e).startsWith(limpo(p[1])); }); return !!(m(cfgBase && cfgBase.folgas) || m(cad && cad.folgas)); }

  /* equipe de outro horário (tarde, por exemplo) sem o horário no cadastro: fica fora da conta de atraso até cadastrarem, em vez de aparecer atrasada todo dia */
  function outroHorario(q) {
    if (q.ini != null) return null; const l = [];
    for (const d in DIAS) { const a = (DIAS[d].r[q.r] || []).find(x => x.k === 'ck'); if (a && ds(d) % 6) l.push(a.a); }
    if (l.length < 3) return null; l.sort((a, b) => a - b); const m = l[Math.floor(l.length / 2)]; return m > M.plan + 120 ? m : null;
  }

  /* ---------- contas de um turno ---------- */
  function turno(q, d) {
    const A = (DIAS[d] && DIAS[d].r[q.r]) || [], jd = q.j[(ds(d) + 6) % 7] || 0, prev = jd > 0 && !feriado(q.b, d) && !folga(q, d);
    /* no sábado e no domingo só conta a equipe que trabalhou */
    if (!A.length) return prev && ds(d) % 6 ? { q, r: q.r, d, prev, st: 'sem', A } : null;
    const de = k => A.filter(x => x.k === k), sv = de('sv'), ck = de('ck'), plan = q.ini != null ? q.ini : HORA[q.r] || M.plan, np = Object.values(DIAS[d].p[q.r] || {});
    const un = L => { let t = 0, f = -1; for (const x of L.slice().sort((a, b) => a.a - b.a)) { const a = Math.max(x.a, f); if (x.b > a) { t += x.b - a; f = x.b; } } return t; }; // atividades ao mesmo tempo contam uma vez só
    const x = { q, r: q.r, d, prev, A, semCk: !ck.length, ini: ck.length ? ck[0].a : sv.length ? sv[0].a - sv[0].v : null, ps: null, n: sv.length, sv: un(sv), ck: un(ck), al: un(de('al')), rb: un(de('rb')), id: un(de('id')), ds: soma(A, y => y.v), pv: Math.max(1, np.length), cc: soma(np, y => y) };
    /* atendimento de madrugada não é a 1ª atividade do turno: vale a primeira depois do checklist */
    { const y = sv.filter(z => vale(q.r, limpo(z.t))), w = y.find(z => z.a >= x.ini) || y[0]; if (w) x.ps = w.a; }
    /* indisponibilidade ou interjornada antes do início explica a demora: não é atraso */
    const parou = de('id').some(y => x.ini == null || y.a <= x.ini + M.lim || x.ps != null && y.a < x.ps);
    if (x.ini == null) x.st = 'ind'; else if (q.out != null) x.st = 'hor'; else { x.df = x.ini - plan; x.ad = x.df < -M.tol; x.st = x.df <= M.lim ? 'ok' : parou ? 'ind' : x.df <= M.tol ? 'tol' : 'fora'; }
    const fim = Math.max(...(A.length > ck.length ? A.filter(y => y.k !== 'ck') : A).map(y => y.b)); // um 2º checklist à noite já é do turno seguinte
    x.tot = x.ini == null ? 0 : fim - x.ini; x.sr = Math.max(0, x.tot - x.sv - x.ck - x.al - x.rb - x.id - x.ds);
    x.dt = 0; if (x.ini != null) { let f = null; for (const y of A) { if (f != null && y.a > f && f >= x.ini && y.a <= fim) x.dt += y.a - f; if (y.k === 'rb' && y.a >= x.ini) x.dt += Math.max(0, y.b - Math.max(y.a, f || 0)); f = f == null ? y.b : Math.max(f, y.b); } } // deslocamento: do fim de uma atividade ao início da outra, mais o retorno à base, até o fim do turno
    { const u = sv.length ? Math.max(...sv.map(y => y.b)) : null; x.us = u == null || x.ini == null ? null : Math.max(0, x.ini + x.tot - u); }
    x.conf = x.sv > MAXEX || x.tot > 1080; x.meta = temMeta() ? (M.exec[q.t] || 0) * (jd ? jd / Math.max(...q.j) : 1) : null; x.ex = x.n && prev && !x.conf ? x.sv : null; x.eq = x.sv + x.ck + x.rb;
    return x;
  }
  function conta(L) {
    const p = L.filter(x => x.prev), c = { l: L, n: p.length, ok: 0, tol: 0, fora: 0, ind: 0, sem: 0, hor: 0 }; for (const x of p) c[x.st]++;
    c.hr = c.ok + c.tol; c.av = c.hr + c.fora; c.lg = p.filter(x => x.A.length && !x.semCk).length; c.ad = p.filter(x => x.ad).length; c.pv = soma(L, x => x.pv); c.cc = soma(L, x => x.cc); c.cp = c.pv ? c.cc / c.pv : null; const av = p.filter(x => ['ok', 'tol', 'fora'].includes(x.st)); c.ini = med(av.map(x => x.ini)); c.atraso = med(av.map(x => Math.max(0, x.df)));
    const e = L.filter(x => x.ex != null); c.ne = e.length; c.ex = med(e.map(x => x.ex)); c.meta = med(e.map(x => x.meta)); c.pm = c.ne && temMeta() ? soma(e, x => x.ex) / soma(e, x => x.meta) : null; if (!temMeta()) c.meta = null; c.bat = temMeta() ? e.filter(x => x.ex >= x.meta).length : 0;
    const u = p.filter(x => x.ps != null && x.ini != null && x.ps >= x.ini && !x.conf && !x.semCk); c.ps = med(u.map(x => x.ps)); c.ate = med(u.map(x => x.ps - x.ini)); c.conf = p.filter(x => x.conf).length; c.ss = p.filter(x => !x.n && x.st !== 'sem').length;
    const t = p.filter(x => x.n && !x.conf && x.tot > 0); c.nt = t.length; c.dt = med(t.map(x => x.dt)); c.pt = Object.fromEntries(PARTE.map(k => [k[0], med(t.map(x => x[k[0]])) || 0])); return c;
  }

  /* ---------- estado ---------- */
  let F = { de: '', ate: '', sem: '', ct: '', base: '', tipo: '', eq: '' }, ULT = '', HJ = '', pronto = false, ocup = false, erro = '', R = null, por = 'b', vis = 'tab', mt = 'ini', busca = '', ord = { k: 'fora', d: -1 }, foto = '', msA = '';
  const lst = k => F[k] ? F[k].split('|') : [], bate = (k, v) => { const l = lst(k); return !l.length || l.includes(v); };
  const FILT = [['sem', 'Dia da semana', 'Todos', x => x], ['ct', 'Contrato', 'Todos', x => x], ['base', 'Base', 'Todas', titulo], ['tipo', 'Tipo de equipe', 'Todos', x => x], ['eq', 'Equipe', 'Todas', x => x]], Q_EQ = 'Equipes para acompanhar', Q_DIA = 'Dia a dia';
  const grupo = (L, f) => { const o = {}; for (const x of L) (o[f(x)] = o[f(x)] || []).push(x); return o; };
  function calcula() {
    const E = equipes(), P = prefixos(), Q = Object.values(E), L = [], dias = []; for (let d = F.de; d <= F.ate; d = mais(d, 1)) if (DIAS[d] && DIAS[d].f.length && bate('sem', SEM[ds(d)])) dias.push(d);
    for (const q of Q) q.out = outroHorario(q);
    for (const q of Q) if (bate('ct', q.ct) && bate('base', q.b) && bate('tipo', q.t) && bate('eq', q.r)) for (const d of dias) { const x = turno(q, d); if (x) L.push(x); }
    const fora = new Set(); for (const d of dias) for (const r in DIAS[d].r) if (!P[r] && !X.ehNaoCgb(r) && (/^MA-[A-Z]{3}-[OPGVTQ]\d{3}/.test(r) || NO_STI.includes(r))) fora.add(r);
    const g = grupo(L, x => x.r); R = { Q, L, dias, c: conta(L), eqs: Object.keys(g).map(r => ({ r, q: E[r], c: conta(g[r]) })), out: Q.filter(q => q.out != null && L.some(x => x.q === q)), fora: [...fora].sort(), falta: dias.filter(d => DIAS[d].f.length < 2) };
  }

  /* ---------- telas ---------- */
  const quadro = (ic, t, s, corpo, dir) => '<div class="dcard gm-q' + (t === Q_DIA ? ' gm-dia' : '') + '" data-q="' + t + '"><div class="dch"><span class="dch-i">' + svg(IC[ic]) + '</span><div class="gm-tt"><h4>' + t + '</h4><small>' + s + '</small></div>' + (dir ? '<div class="gm-dir">' + dir + '</div>' : '') + '</div>' + corpo + '</div>';
  const seg = (ac, l, v, r) => '<div class="seg sm" role="group" aria-label="' + r + '">' + l.map(x => '<button type="button" data-gm="' + ac + '" data-v="' + x[0] + '" aria-pressed="' + (x[0] === v) + '">' + x[1] + '</button>').join('') + '</div>';
  const leg = l => '<div class="gm-lg">' + l.map(x => '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>').join('') + '</div>';
  const medidor = p => { const c = Math.PI * 84, v = Math.max(0, Math.min(1, p || 0)), an = Math.PI * (1 - v); return '<svg class="gc-med" viewBox="0 0 200 112" aria-hidden="true"><path d="M16 102A84 84 0 0 1 184 102" class="t"/><path d="M16 102A84 84 0 0 1 184 102" class="v" stroke-dasharray="' + c * v + ' ' + c + '"' + (v ? '' : ' style="opacity:0"') + '/><circle cx="' + (100 + 84 * Math.cos(an)).toFixed(1) + '" cy="' + (102 - 84 * Math.sin(an)).toFixed(1) + '" r="8" class="b"/></svg>'; };
  const corM = p => p == null ? COR.nd : p >= .995 ? COR.ok : p >= .85 ? COR.tol : COR.fora, txM = p => p == null ? 'var(--muted)' : p >= .995 ? 'var(--ate)' : p >= .85 ? 'var(--par)' : 'var(--nao)';
  /* barra com a marca da meta: a régua vai até 125% da meta */
  const bala = (v, m) => v == null || !m ? '' : '<div class="gm-bl"><i style="width:' + Math.min(100, v / (m * 1.25) * 100).toFixed(1) + '%;background:' + corM(v / m) + '"></i><b title="Meta: ' + dur(m) + '"></b></div>';

  function atencao() {
    const b = Object.entries(grupo(R.L, x => x.q.b)).map(([k, l]) => [k, conta(l)]).filter(x => x[1].av >= 5), e = R.eqs.filter(x => x.c.av >= 3), o = [];
    const b1 = b.slice().sort((x, y) => x[1].hr / x[1].av - y[1].hr / y[1].av)[0], e1 = e.slice().sort((x, y) => y.c.fora - x.c.fora || y.c.atraso - x.c.atraso)[0], e2 = R.eqs.filter(x => x.c.ne >= 3).sort((x, y) => x.c.pm - y.c.pm)[0];
    if (b1 && b.length > 1 && b1[1].hr < b1[1].av) o.push('<button type="button" data-gm="so" data-k="base" data-v="' + esc(b1[0]) + '"><small>Base com menos turnos no prazo</small><b>' + esc(titulo(b1[0])) + '</b><span>' + b1[1].hr + ' de ' + b1[1].av + ' turnos (' + pc(b1[1].hr, b1[1].av, 0) + ')</span></button>');
    if (e1 && e1.c.fora) o.push('<button type="button" data-gm="eq" data-v="' + e1.r + '"><small>Equipe com mais atrasos</small><b>' + e1.r + '</b><span>' + e1.c.fora + ' de ' + e1.c.av + ' turnos atrasados mais de ' + M.tol + ' min</span></button>');
    if (e2 && e2.c.pm != null && e2.c.pm < 1) o.push('<button type="button" data-gm="eq" data-v="' + e2.r + '"><small>Equipe mais longe da meta de execução</small><b>' + e2.r + '</b><span>média de ' + dur(e2.c.ex) + ', meta de ' + dur(e2.c.meta) + '</span></button>');
    return o.length ? '<section class="ge-rs" aria-label="Merece atenção"><h3>Merece <br>atenção</h3>' + o.join('') + '</section>' : '';
  }
  function cartoes() {
    const c = R.c, cart = (h, t, b) => '<article class="gc' + h + '"><h4>' + t + '</h4>' + b + '</article>', lin = (k, v, cor) => '<div class="gc-p">' + (cor ? '<i style="background:' + cor + '"></i>' : '') + '<span>' + k + '</span><b>' + v + '</b></div>', dif = c.ex == null ? null : c.ex - c.meta;
    return '<div class="gcs k gm-k">' +
      cart(' h', 'Início no prazo (até ' + M.tol + ' min)', '<div class="gc-mw">' + medidor(c.av ? c.hr / c.av : 0) + '<strong>' + pc(c.hr, c.av) + '</strong></div><div class="gc-2 gm-3"><span><b>' + num(c.ok) + '</b>até ' + M.lim + ' min</span><span><b>' + num(c.tol) + '</b>' + (M.lim + 1) + ' a ' + M.tol + ' min</span><span><b>' + num(c.fora) + '</b>atrasados</span></div>') +
      cart('', 'Do início à 1ª atividade', '<div class="gm-v"><strong>' + dur(c.ate) + '</strong><em>1ª atividade às ' + hm(c.ps) + '</em></div><div>' + lin('Horário médio de início', hm(c.ini)) + lin('Turnos com checklist de início', num(c.lg) + ' de ' + num(c.n)) + lin('Adiantados mais de ' + M.tol + ' min', num(c.ad)) + '</div>') +
      cart('', 'Execução média por turno', '<div class="gm-v"><strong>' + dur(c.ex) + '</strong>' + (dif == null || !c.meta ? '' : '<em style="color:' + txM(c.pm) + '">' + (dif < 0 ? 'faltam ' + dur(-dif) : 'meta batida') + '</em>') + '</div>' + bala(c.ex, c.meta) + '<div>' + (temMeta() ? lin('Meta média das equipes', dur(c.meta)) + lin('Turnos que bateram a meta', num(c.bat) + ' de ' + num(c.ne)) : lin('Turnos com serviço', num(c.ne)) + lin('Meta de execução', 'não definida')) + '</div>') +
      cart('', 'Atividades concluídas', '<div class="gm-v"><strong>' + pc(c.cc, c.pv) + '</strong><em>' + num(c.cc) + ' de ' + num(c.pv) + ' previstas</em></div><div>' + lin('Turnos sem nenhum serviço', num(c.ss)) + lin('Turnos sem registro no SIGA', num(c.sem)) + lin('Indisponíveis no início', num(c.ind)) + '</div>') + '</div>';
  }
  function composicao() {
    const f = { b: x => x.q.b, t: x => x.q.t, c: x => x.q.ct }[por], g = Object.entries(grupo(R.L, f)).map(([k, l]) => ({ k, c: conta(l) })).filter(x => x.c.nt).sort((a, b) => b.c.pm - a.c.pm); if (g.length > 1) g.unshift({ k: '', c: R.c });
    const larg = c => soma(PARTE, p => c.pt[p[0]]), mx = Math.max(1, ...g.map(x => larg(x.c)));
    return quadro('bar', 'Para onde vai o turno', 'Tempo médio de cada parte, por ' + { b: 'base', t: 'tipo de equipe', c: 'contrato' }[por] + '. Só turnos com serviço.', leg(PARTE.map(p => [p[1], p[2]])) +
      '<div class="gm-cp">' + g.map(x => { const t = larg(x.c); return '<div class="gm-cl' + (x.k ? '' : ' tot') + '"><span><b>' + esc(x.k ? por === 'b' ? titulo(x.k) : x.k : AR) + '</b><small>' + pl(x.c.nt, 'turno', 'turnos') + '</small></span><div class="gm-br" style="width:' + (t / mx * 100).toFixed(1) + '%">' + PARTE.map(p => { const v = x.c.pt[p[0]]; return v >= 1 ? '<i style="flex:' + v.toFixed(1) + ';background:' + p[2] + '" title="' + p[1] + ': ' + dur(v) + ' (' + pc(v, t, 0) + ')">' + (v / mx > .11 ? dur(v) : '') + '</i>' : ''; }).join('') + '</div><em>' + (temMeta() ? '<b style="color:' + txM(x.c.pm) + '">' + pc(x.c.pm, 1, 0) + '</b><small>da meta</small>' : '<b>' + dur(x.c.ex) + '</b><small>serviço</small>') + '</em></div>'; }).join('') + '</div>', seg('por', [['b', 'Bases'], ['t', 'Tipos']].concat(temMeta() ? [['c', 'Contratos']] : []), por, 'Agrupar por'));
  }
  function diario() {
    const g = grupo(R.L, x => x.d), T = R.dias.filter(d => g[d]).map(d => ({ d, c: conta(g[d]) })).filter(x => x.c.n), D = T.slice(-31), mx = Math.max(1, ...D.map(x => x.c.ex || 0), ...D.map(x => x.c.meta || 0)) * 1.1;
    return quadro('cal', Q_DIA, 'Em cima, como os turnos começaram. Embaixo, a execução média' + (temMeta() ? '; o traço é a meta.' : '.') + (T.length > 31 ? ' Últimos 31 dias.' : ''), leg([['Até ' + M.lim + ' min', COR.ok], [(M.lim + 1) + ' a ' + M.tol + ' min', COR.tol], ['Atrasado', COR.fora], ['Indisponível ou sem registro', COR.nd]]) +
      '<div class="tw"><div class="gm-dd" style="--n:' + D.length + '">' + D.map(x => { const c = x.c; return '<button type="button" data-gm="dia" data-v="' + x.d + '" title="' + dSem(x.d) + ': ver as equipes"><em>' + pc(c.hr, c.av, 0) + '</em><span class="gm-d1">' + [['ok', c.ok], ['tol', c.tol], ['fora', c.fora], ['nd', c.ind + c.sem + c.hor]].map(p => p[1] ? '<i style="flex:' + p[1] + ';background:' + COR[p[0]] + '"></i>' : '').join('') + '</span><b>' + dC(x.d) + '<small>' + SEM[ds(x.d)] + '</small></b><span class="gm-d2"><i style="height:' + ((c.ex || 0) / mx * 100).toFixed(1) + '%;background:' + (c.pm >= .995 ? COR.ok : '#a3203c') + '"></i>' + (c.meta ? '<u style="bottom:' + (c.meta / mx * 100).toFixed(1) + '%"></u>' : '') + '</span><em>' + (c.ex == null ? '–' : dur(c.ex)) + '</em></button>'; }).join('') + '</div></div>');
  }
  const COLS = [['r', 'Equipe'], ['q', 'Tipo'], ['ini', 'Início médio'], ['ok', 'Início no prazo'], ['fora', 'Atrasos'], ['ps', '1ª atividade'], ['ex', 'Execução média'], ['pm', 'Da meta'], ['cp', 'Atividades'], ['ds', 'Deslocamento']];
  const val = (x, k) => ({ r: x.r, q: x.q.t, ini: x.c.ini, ok: x.c.av ? x.c.hr / x.c.av : null, cp: x.c.cp, fora: x.c.av ? x.c.fora + x.c.fora / x.c.av / 10 : null, ps: x.c.ps, ex: x.c.ex, pm: x.c.pm, ds: x.c.dt, sr: x.c.nt ? x.c.pt.sr : null })[k];
  function lista() { const b = limpo(busca); return R.eqs.filter(x => !b || limpo(x.r + ' ' + x.q.b + ' ' + x.q.t).includes(b)).sort((a, b) => { const p = val(a, ord.k), q = val(b, ord.k); if (p == null || q == null) return p == null ? q == null ? 0 : 1 : -1; return (typeof p === 'string' ? p.localeCompare(q) : p - q) * ord.d || a.r.localeCompare(b.r); }); }
  function tabela() {
    const L = lista(), nm = x => '<th scope="row"><button type="button" class="gm-eq" data-gm="eq" data-v="' + x.r + '">' + x.r + '</button><small>' + esc(titulo(x.q.b)) + '</small></th>'; let h;
    if (!L.length) h = '<p class="ge-nt">Nenhuma equipe encontrada.</p>';
    else if (vis === 'tab') h = '<div class="tw"><table class="gm-tb"><thead><tr>' + COLS.map(c => '<th' + (c[0] === 'r' || c[0] === 'q' ? '' : ' class="n"') + ' aria-sort="' + (ord.k === c[0] ? ord.d > 0 ? 'ascending' : 'descending' : 'none') + '"><button type="button" data-gm="ord" data-v="' + c[0] + '">' + c[1] + (ord.k === c[0] ? ord.d > 0 ? ' ↑' : ' ↓' : '') + '</button></th>').join('') + '</tr></thead><tbody>' + L.map(x => { const c = x.c, p = c.av ? c.hr / c.av : null; return '<tr>' + nm(x) + '<td>' + x.q.t + '</td><td class="n">' + hm(c.ini) + '</td><td class="n">' + (p == null ? '–' : '<span class="pct ' + (p >= .8 ? 'ate' : p >= .5 ? 'par' : 'nao') + '">' + pc(p, 1, 0) + '</span>') + '</td><td class="n">' + (c.av ? '<span><b' + (c.fora ? ' class="gm-r"' : '') + '>' + c.fora + '</b> de ' + c.av + '</span>' : '–') + '</td><td class="n">' + hm(c.ps) + '</td><td class="n gm-x"><div><b>' + dur(c.ex) + '</b>' + bala(c.ex, c.meta || 1) + '</div></td><td class="n"><b style="color:' + txM(c.pm) + '">' + pc(c.pm, 1, 0) + '</b></td><td class="n" title="' + num(c.cc) + ' de ' + num(c.pv) + ' atividades previstas">' + pc(c.cc, c.pv, 0) + '</td><td class="n" title="Lançado no SIGA: ' + dur(c.nt ? c.pt.ds : null) + '">' + dur(c.dt) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    else {
      const ini = mt === 'ini', D = R.dias.filter(d => L.some(x => x.c.l.some(y => y.d === d)));
      h = leg(ini ? [['Até ' + M.lim + ' min de atraso', COR.ok], ['De ' + (M.lim + 1) + ' a ' + M.tol + ' min', '#f2b63c'], ['Mais de ' + M.tol + ' min', COR.fora], ['ind. = indisponível, s/r = sem registro', COR.nd]] : [['Meta batida', COR.ok], ['85% ou mais da meta', '#f2b63c'], ['Abaixo de 85%', COR.fora], ['0 = sem serviço, s/r = sem registro, conf. = conferir', COR.nd]]) + '<div class="tw"><table class="gm-tb gm-mp"><thead><tr><th>Equipe</th>' + D.map(d => '<th class="n">' + (F.de.slice(0, 7) === F.ate.slice(0, 7) ? d.slice(8) : dC(d)) + '<small>' + SEM[ds(d)] + '</small></th>').join('') + '<th class="n">Média</th></tr></thead><tbody>' + L.map(x => {
        const m = Object.fromEntries(x.c.l.map(y => [y.d, y])); return '<tr>' + nm(x) + D.map(d => {
          const y = m[d]; if (!y) return '<td class="n v">·</td>'; let k, t;
          if (ini) { k = y.prev ? y.st : 'ex'; t = y.st === 'sem' ? 's/r' : y.ini == null ? 'ind.' : hm(y.ini); }
          else { k = !y.prev || !y.meta && y.n ? 'ex' : y.conf || !y.n ? 'nd' : y.ex >= y.meta ? 'ok' : y.ex >= y.meta * .85 ? 'tol' : 'fora'; t = y.st === 'sem' ? 's/r' : y.conf ? 'conf.' : y.n ? Math.floor(y.sv / 60) + 'h' + String(y.sv % 60).padStart(2, '0') : '0'; }
          return '<td class="n"><button type="button" class="gm-c ' + k + '" data-gm="tur" data-v="' + x.r + '|' + d + '" title="' + x.r + ' · ' + dSem(d) + '">' + t + '</button></td>';
        }).join('') + '<td class="n"><b>' + (ini ? hm(x.c.ini) : dur(x.c.ex)) + '</b></td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    return quadro('lista', Q_EQ, vis === 'tab' ? 'Médias por turno. Clique na equipe para ver o que ela fez em cada dia.' : 'Clique no dia para ver as atividades daquele turno.', h, '<input type="search" id="gm-bs" placeholder="Buscar equipe…" aria-label="Buscar equipe" value="' + esc(busca) + '">' + (vis === 'mapa' ? seg('mt', [['ini', 'Início'], ['ex', 'Execução']], mt, 'O que mostrar') : '') + seg('vis', [['tab', 'Médias'], ['mapa', 'Dia a dia']], vis, 'Formato') + '<button type="button" class="btn sm" data-gm="xls">' + svg(IC.baixa) + 'Excel</button>');
  }
  function avisos() {
    const a = [], c = R.c; if (c.conf) a.push('<b>' + pl(c.conf, 'turno', 'turnos') + ' para conferir:</b> mais de 12 horas de serviço ou turno acima de 18 horas, sinal de atividade esquecida aberta. ' + (c.conf === 1 ? 'Fica' : 'Ficam') + ' fora das médias de execução: ' + R.L.filter(x => x.conf).map(x => x.r + ' em ' + dC(x.d)).join(', ') + '.');
    if (R.out.length) a.push('<b>Horário a cadastrar:</b> ' + R.out.map(q => q.r + ' costuma começar às ' + hm(q.out)).join(', ') + '. Sem o horário em Cadastros, ' + (R.out.length === 1 ? 'a equipe fica' : 'as equipes ficam') + ' fora da conta de atraso.');
    if (AREAS[AR].length > 1 && R.falta.length) a.push('<b>Falta um dos relatórios (MAN ou OBRAS)</b> em ' + R.falta.map(dSem).join(', ') + '. Nesses dias pode aparecer equipe sem registro a mais.');
    if (temMeta() && R.fora.length) a.push('<b>' + pl(R.fora.length, 'prefixo aparece', 'prefixos aparecem') + ' no SIGA e não ' + (R.fora.length === 1 ? 'está' : 'estão') + ' em Cadastros:</b> ' + R.fora.join(', ') + '. Não entram nas contas. Os que forem da CGB passam a contar quando forem cadastrados na ' + AR + '.');
    return a.length ? '<details class="gm-av"><summary>Para conferir <b>' + a.length + '</b></summary>' + a.map(x => '<p>' + x + '</p>').join('') + '</details>' : '';
  }
  const regra = () => '<p class="ge-nt gm-nt">Início é a hora do checklist de início do turno, comparada com o horário da equipe no cadastro (' + hm(M.plan) + ' quando não há horário). No prazo: até ' + M.tol + ' min. Quem estava indisponível no início não conta como no prazo nem como atraso. Deslocamento é todo o tempo entre o fim de uma atividade e o início da próxima, até o fim do turno. A 1ª atividade é o primeiro serviço em campo: carga de material não conta. Atividades concluídas são as concluídas entre as previstas e não canceladas; turno sem serviço conta uma prevista não feita. Execução soma só o tempo em serviço; a conta do site da Equatorial soma também o checklist e o retorno à base. Sábado tem meta proporcional à jornada e só conta para quem trabalhou. Domingos, folgas e feriados não entram nas médias.</p>';
  function desenha() {
    const topo = '<div class="ubar gm-bar"><div class="ubar-l"><span class="ubar-ic">' + svg(IC.rel) + '</span><div class="ubar-t"><span class="ubar-tag">' + AR + '</span><h2>Jornada em Campo</h2><span>' + (F.de ? '<b>' + dSem(F.de) + '</b> a <b>' + dSem(F.ate) + '</b>' : 'Início do turno e tempo de execução') + '</span></div></div>' + (foto || !pronto ? '' : '<div class="ubar-r">' + (temMeta() ? '<button type="button" class="uprint gm-mb" data-gm="metas">' + svg(IC.alvo) + '<span>Metas</span></button>' : '') + '<button type="button" class="uprint" data-gm="foto">' + svg(IC.foto) + '<span>Print / Enviar</span></button></div>') + '</div>';
    const nav = (window.CGB_ABAS ? window.CGB_ABAS(ID) : '') + '<div class="gm-area">' + seg('area', Object.keys(AREAS).map(a => [a, a]), AR, 'Área') + '</div>';
    sec.classList.toggle('gm-sm', !temMeta());
    if (erro) { sec.innerHTML = topo + nav + '<div class="dcard"><p>' + esc(erro) + '</p><button type="button" class="btn" data-gm="denovo">Tentar de novo</button></div>'; return; }
    if (!pronto) { sec.innerHTML = topo + nav + '<div class="gm-sk" role="status" aria-label="Carregando"><i></i><i></i><i></i><i></i></div>'; return; }
    calcula(); const at = FILT.filter(x => F[x[0]]), n = el('filtrosN'); if (pag().id === ID) { n.hidden = !at.length; n.textContent = at.length; }
    const ch = at.length ? '<div class="ct-fat"><span class="ct-fat-t">Filtros ativos:</span>' + at.map(x => '<button type="button" class="chipf ge-cx" data-gm="tira" data-v="' + x[0] + '" aria-label="Tirar o filtro ' + x[1] + '">' + x[1] + ': ' + esc(lst(x[0]).map(x[3]).join(', ')) + '<span class="ge-x"> ✕</span></button>').join('') + '<button type="button" class="btn sm" data-gm="limpa">Limpar filtros</button></div>' : '';
    const sit = '<p class="ge-nt ge-sit" role="status">' + (ocup ? 'Lendo o SIGA…' : 'SIGA até <b>' + dSem(ULT) + '</b>' + (HJ ? ' e hoje parcial' : '') + ' · ' + (HJ && F.ate === HJ ? '<b>dia em andamento</b>: os turnos de hoje ainda não terminaram, os números mudam a cada envio do SIGA (30 min) · ' : '') + (!temMeta() ? 'horário do cadastro e tolerância iguais aos da GOMAN, <b>a confirmar</b>; sem meta de execução' : mSalva ? 'metas definidas pelo administrador' : 'tolerância do site da Equatorial; <b>meta de execução sugerida</b>')) + '.</p>';
    sec.innerHTML = topo + nav + sit + ch + (R.L.length ? atencao() + cartoes() + '<div class="gm-2">' + composicao() + diario() + '</div>' + tabela() + avisos() + regra() : '<div class="dcard"><p>Não há lançamentos da ' + AR + ' neste período com esses filtros.</p></div>');
    pintaFil();
  }
  function pintaFil() {
    const Q = R ? R.Q : [], un = f => [...new Set(Q.map(f))].filter(Boolean).sort((a, b) => a.localeCompare(b)), m1 = ULT.slice(0, 8) + '01', ma = mais(m1, -1), at = (a, b) => F.de === a && F.ate === b, op = { sem: SEM.slice(1).concat(SEM[0]), ct: CONTR, base: un(q => q.b), tipo: temMeta() ? TIPOS.filter(t => Q.some(q => q.t === t)) : un(q => q.t), eq: Q.filter(q => bate('ct', q.ct) && bate('base', q.b) && bate('tipo', q.t) || lst('eq').includes(q.r)).map(q => q.r).sort() };
    const a = document.activeElement, fo = a && fil.contains(a) ? a.id : '', y = fil.querySelector('.ge-ms[open] .ge-op'), sc = y ? y.scrollTop : 0;
    fil.innerHTML = '<div class="grp">Período</div><div class="seg sm" role="group" aria-label="Período rápido">' + (HJ ? [['hoje', 'Hoje (em andamento)', at(HJ, HJ)]] : []).concat([['ult', 'Último dia', at(ULT, ULT)], ['sete', '7 dias', at(mais(ULT, -6), ULT)], ['mes', 'Mês atual', at(m1, ULT)], ['ant', 'Mês anterior', at(ma.slice(0, 8) + '01', ma)]]).map(x => '<button type="button" data-gm="per" data-v="' + x[0] + '" aria-pressed="' + x[2] + '">' + x[1] + '</button>').join('') + '</div><div class="fld"><label for="gm-de">De</label><input type="date" id="gm-de" max="' + (HJ || ULT) + '" value="' + F.de + '"></div><div class="fld"><label for="gm-ate">Até</label><input type="date" id="gm-ate" max="' + (HJ || ULT) + '" value="' + F.ate + '"></div>' +
      FILT.filter(x => temMeta() || x[0] !== 'ct').map(([k, t, td, f]) => { const l = lst(k); return (k === (temMeta() ? 'ct' : 'base') ? '<div class="grp">Equipes</div>' : '') + '<div class="fld"><span class="ge-fr" id="gml-' + k + '">' + t + (l.length > 1 ? ' <b class="ge-msn">' + l.length + '</b>' : '') + '</span><details class="ge-ms" data-k="' + k + '"' + (msA === k ? ' open' : '') + '><summary id="gms-' + k + '" aria-labelledby="gml-' + k + ' gmv-' + k + '"><span id="gmv-' + k + '">' + esc(l.length ? l.map(f).join(', ') : td) + '</span></summary><div class="ge-op" role="group" aria-labelledby="gml-' + k + '">' + op[k].map((v, i) => '<label><input type="checkbox" id="gmc-' + k + '-' + i + '" data-k="' + k + '" value="' + esc(v) + '"' + (l.includes(v) ? ' checked' : '') + '><span>' + esc(f(v)) + '</span></label>').join('') + '</div></details></div>'; }).join('');
    const z = fil.querySelector('.ge-ms[open] .ge-op'); if (z) z.scrollTop = sc; if (fo && el(fo)) el(fo).focus({ preventScroll: true });
  }

  /* ---------- janelas ---------- */
  const dlg = document.createElement('div'); dlg.className = 'modal'; dlg.id = 'modalGm'; dlg.hidden = true; document.body.appendChild(dlg); let volta = null, pilha = [];
  function janela(t, corpo, troca) { if (dlg.hidden) { volta = document.activeElement; pilha = []; } else if (!troca) pilha.push(dlg.innerHTML); dlg.innerHTML = '<div class="modal-c gm-md" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="modal-hd">' + (pilha.length ? '<button type="button" class="btn sm" data-gm="volta">‹ Voltar</button>' : '') + '<h3>' + esc(t) + '</h3><button class="fecha" type="button" data-gm="fecha" aria-label="Fechar">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="modal-bd">' + corpo + '</div></div>'; dlg.hidden = false; dlg.querySelector('.fecha').focus(); }
  function fecha() { dlg.hidden = true; dlg.innerHTML = ''; pilha = []; if (volta && volta.isConnected) volta.focus(); }
  const etq = x => '<span class="gm-c ' + (x.prev ? x.st : 'ex') + '">' + (x.prev ? ST[x.st] : 'Fora da escala') + '</span>';
  const linD = (x, a, b) => '<tr><th scope="row"><button type="button" class="gm-eq" data-gm="tur" data-v="' + x.r + '|' + x.d + '">' + a + '</button>' + (b ? '<small>' + b + '</small>' : '') + '</th><td>' + etq(x) + '</td><td class="n">' + hm(x.ini) + '</td><td class="n">' + (x.df == null ? '–' : x.df > 0 ? '+' + x.df + ' min' : x.df < 0 ? '−' + -x.df + ' min' : 'em ponto') + '</td><td class="n">' + hm(x.ps) + '</td><td class="n gm-x"><div><b>' + (x.conf ? 'conferir' : x.n ? dur(x.sv) : x.st === 'sem' ? '–' : 'sem serviço') + '</b>' + (x.ex != null ? bala(x.ex, x.meta) : '') + '</div></td><td class="n">' + dur(x.A.length ? x.dt : null) + '</td><td class="n">' + num(x.n) + '</td></tr>';
  const tabD = (a, l) => '<div class="tw"><table class="gm-tb"><thead><tr><th>' + a + '</th><th>Situação do início</th><th class="n">Início</th><th class="n">Diferença</th><th class="n">1ª atividade</th><th class="n">Execução</th><th class="n">Deslocamento</th><th class="n">Serviços</th></tr></thead><tbody>' + l + '</tbody></table></div>';
  const nums = l => '<div class="gm-nm">' + l.map(x => '<div><small>' + x[0] + '</small><b>' + x[1] + '</b></div>').join('') + '</div>';
  /* a equipe abre como na Produção do dia: escolhe o dia e vê tudo o que ela fez, em ordem de horário */
  const semCor = x => !x.prev ? 'ex' : x.st === 'ok' || x.st === 'tol' || x.st === 'fora' ? x.st : 'nd';
  function verEq(r, b) { const x = R.eqs.find(y => y.r === r); if (x) verTur(r + '|' + x.c.l.reduce((a, y) => y.d > a ? y.d : a, ''), b); }
  function verTur(v, b) {
    const [r, d, m] = v.split('|'), eq = R.eqs.find(y => y.r === r); if (!eq) return; const troca = !!(b && b.dataset && b.dataset.tr), L = eq.c.l.slice().sort((a, z) => a.d.localeCompare(z.d)), i = L.findIndex(y => y.d === d), x = L[i]; if (!x) return;
    const ir = (y, t, n) => '<button type="button" class="btn sm" data-gm="tur" data-tr="1" data-v="' + (y ? r + '|' + y.d : '') + '"' + (y ? '' : ' disabled') + ' aria-label="' + n + '">' + t + '</button>';
    const topo = '<p class="ge-nt gm-ets">' + x.q.t + ' · ' + esc(x.q.ct) + ' · ' + dSem(F.de) + ' a ' + dSem(F.ate) + '</p><div class="seg sm" role="group" aria-label="O que mostrar">' + [['', 'O que fez no dia'], ['r', 'Resumo do período']].map(z => '<button type="button" data-gm="tur" data-tr="1" data-v="' + r + '|' + d + '|' + z[0] + '" aria-pressed="' + ((m || '') === z[0]) + '">' + z[1] + '</button>').join('') + '</div>';
    if (m === 'r') { const c = eq.c; janela(r + ' · ' + titulo(x.q.b), topo + nums([['Início médio', hm(c.ini)], ['Início no prazo', c.hr + ' de ' + c.av], ['Atrasos', num(c.fora)], ['Execução média', dur(c.ex)], ['Meta de execução', dur(M.exec[x.q.t])], ['1ª atividade', hm(c.ps)], ['Deslocamento médio', dur(c.dt)], ['Atividades feitas', c.cc + ' de ' + c.pv]]) + tabD('Dia', L.slice().reverse().map(y => linD(y, dSem(y.d))).join('')), troca); return; }
    const dias = '<div class="gm-ds"><div class="gm-dn">' + ir(L[i - 1], '‹', 'Dia anterior') + '<b>' + dSem(d) + '</b>' + ir(L[i + 1], '›', 'Próximo dia') + '</div><div class="gm-df" role="group" aria-label="Escolher o dia">' + L.map(y => '<button type="button" class="' + semCor(y) + '" data-gm="tur" data-tr="1" data-v="' + r + '|' + y.d + '" aria-pressed="' + (y.d === d) + '" title="' + dSem(y.d) + ' · ' + (y.prev ? ST[y.st] : 'Fora da escala') + '">' + (F.de.slice(0, 7) === F.ate.slice(0, 7) ? y.d.slice(8) : dC(y.d)) + '<small>' + SEM[ds(y.d)] + '</small></button>').join('') + '</div></div>';
    janela(r + ' · ' + titulo(x.q.b), topo + dias + (x.A.length ? oDia(x) : '<p>Turno previsto, sem nenhum lançamento no SIGA neste dia.</p>'), troca);
    const at = dlg.querySelector('.gm-df [aria-pressed="true"]'); if (at) { const f = at.parentNode; f.scrollLeft = at.offsetLeft - f.offsetLeft - f.clientWidth / 2 + 20; if (troca) at.focus({ preventScroll: true }); }
  }
  function oDia(x) {
    const nm = Object.fromEntries(PARTE.map(p => [p[0], p])), i0 = Math.min(...x.A.map(a => a.a - a.v)), f0 = Math.max(...x.A.map(a => a.b), i0 + 1), W = f0 - i0, ps = (a, b, c, t) => b > a ? '<i style="left:' + ((a - i0) / W * 100).toFixed(2) + '%;width:' + ((b - a) / W * 100).toFixed(2) + '%;background:' + c + '" title="' + esc(t) + '"></i>' : '', hs = []; for (let h = Math.ceil((i0 + W * .02) / 60); h * 60 <= f0 - W * .02; h += W > 900 || innerWidth < 700 ? 2 : 1) hs.push(h);
    const pm = x.prev && x.meta && !x.conf && x.n ? x.sv / x.meta : null, ult = x.A.reduce((a, y, i) => y.k === 'sv' ? i : a, -1), lin = []; let fim = null, ac = 0, ate = -1;
    x.A.forEach((a, i) => {
const vz = fim == null ? 0 : a.a - fim, sl = vz - a.v;
      const fora = x.ini == null || fim < x.ini || a.a > x.ini + x.tot;
      if (vz >= 1 && fora) lin.push('<tr class="gm-vz" data-fora="1"><td class="gm-h">' + hm(fim) + '</td><td class="n">' + hm(a.a) + '</td><td class="n">' + dur(vz) + '</td><td class="gm-at" colspan="4">Intervalo fora do turno</td></tr>');
      else if (vz >= 1) lin.push('<tr class="gm-vz"><td class="gm-h" style="box-shadow:inset 4px 0 0 ' + nm.ds[2] + '">' + hm(fim) + '</td><td class="n">' + hm(a.a) + '</td><td class="n"><b>' + dur(vz) + '</b></td><td class="gm-at" colspan="4"><b>Deslocamento ' + ({ al: 'até o almoço', rb: 'até o retorno à base', id: 'até a indisponibilidade', ck: 'até o checklist' }[a.k] || 'até a próxima atividade') + '</b><small>' + (a.v ? dur(a.v) + ' lançados no SIGA' : vz >= 30 ? '<em>Nada lançado no SIGA</em>' : 'Nada lançado no SIGA') + (sl >= 30 && a.v ? ' · <em>' + dur(sl) + ' sem lançamento</em>' : '') + '</small></td></tr>');
      if (a.k === 'sv') { const q = Math.max(a.a, ate); if (a.b > q) { ac += a.b - q; ate = a.b; } }
      const mt = i === ult && pm != null ? ' <span style="color:' + txM(pm) + '">' + (pm >= .995 ? '✔' : pm >= .85 ? '●' : '✖') + ' ' + pc(pm, 1, 0) + ' da meta</span>' : '';
      lin.push('<tr><td class="gm-h" style="box-shadow:inset 4px 0 0 ' + nm[a.k][2] + '"><b>' + hm(a.a) + '</b></td><td class="n">' + hm(a.b) + '</td><td class="n">' + dur(a.b - a.a) + '</td><td class="gm-at"><b>' + esc(a.t) + '</b>' + (a.m ? '<small>Motivo: ' + esc(a.m) + '</small>' : '') + (a.ci ? '<small>' + esc(titulo(a.ci)) + '</small>' : '') + (a.o ? '<small class="o">' + esc(a.o) + '</small>' : '') + '</td><td>' + esc(a.nt || '–') + '</td><td>' + (a.k === 'sv' ? '<span class="gm-c ' + a.s + '">' + { ok: 'Concluída', fora: 'Não concluída', tol: 'Em aberto' }[a.s] + '</span>' : '') + '</td><td class="n">' + (a.k === 'sv' ? '<b>' + dur(ac) + mt + '</b>' : '') + '</td></tr>');
      fim = fim == null ? a.b : Math.max(fim, a.b);
    });
    return nums([['Início · ' + (x.prev ? ST[x.st] : 'Fora da escala'), hm(x.ini)], ['1ª atividade', hm(x.ps)], ['Fim do turno', hm(x.ini == null ? null : x.ini + x.tot)], ['Execução', x.n ? dur(x.sv) : 'sem serviço'], ['Meta de execução', dur(x.meta)], ['Atividades feitas', x.cc + ' de ' + x.pv], ['Deslocamento no dia', dur(x.dt)], ['Último serviço ao fim', dur(x.us)]]) +
      (x.conf ? '<p class="gm-cf"><b>Para conferir:</b> este turno tem atividade longa demais e ficou fora das médias.</p>' : '') + leg(PARTE.map(p => [p[1], p[0] === 'sr' ? '#a9c8ee' : p[2]])) +
      '<div class="gm-tl"><div>' + x.A.map((a, i) => { const f = i ? Math.max(...x.A.slice(0, i).map(y => y.b)) : a.a; return ps(f, a.a, '#a9c8ee', 'Intervalo: ' + hm(f) + ' a ' + hm(a.a)); }).join('') + x.A.map(a => ps(a.a - a.v, a.a, nm.ds[2], 'Deslocamento: ' + dur(a.v)) + ps(a.a, a.b, nm[a.k][2], a.t + ': ' + hm(a.a) + ' a ' + hm(a.b))).join('') + '</div><p>' + hs.map(h => '<span style="left:' + ((h * 60 - i0) / W * 100).toFixed(2) + '%">' + String(h % 24).padStart(2, '0') + 'h</span>').join('') + '</p></div>' +
      '<div class="tw"><table class="gm-tb gm-fz"><thead><tr><th>Início</th><th class="n">Fim</th><th class="n">Duração</th><th>Atividade</th><th>Nota / OS</th><th>Situação</th><th class="n">Execução somada</th></tr></thead><tbody>' + lin.join('') + '</tbody></table></div>';
  }
  function verDia(d) { const L = R.L.filter(x => x.d === d), c = conta(L), o = { fora: 0, sem: 1, ind: 2, hor: 3, tol: 4, ok: 5 }; janela('Equipes em ' + dSem(d), nums([['Turnos previstos', num(c.n)], ['Início no prazo', c.hr + ' de ' + c.av], ['Atrasados', num(c.fora)], ['Sem registro', num(c.sem)], ['Atividades feitas', c.cc + ' de ' + c.pv], ['Execução média', dur(c.ex)]]) + tabD('Equipe', L.sort((a, b) => o[a.st] - o[b.st] || (b.df || 0) - (a.df || 0)).map(y => linD(y, y.r, esc(titulo(y.q.b)) + ' · ' + y.q.t)).join(''))); }
  function verMetas() {
    const ad = X.ehAdm(), g = grupo(R.L, x => x.q.t), dz = ad ? '' : ' disabled', tp = TIPOS.filter(t => R.Q.some(q => q.t === t));
    janela('Metas da GOMAN', '<form class="gm-fm"><p class="ge-nt">' + (mSalva ? 'Metas em uso, salvas em ' + dSem(String(mSalva.em || '').slice(0, 10)) + '.' : 'A tolerância de 30 minutos e o início às 08:00 são os do site da Equatorial. O site não tem meta de tempo de execução: a daqui é uma sugestão, o que os 25% melhores turnos de cada tipo fizeram em dezembro de 2026.') + '</p><div class="gm-f3"><label>Início previsto do turno<input type="time" name="plan" value="' + hm(M.plan) + '"' + dz + ' required></label><label>No horário até (minutos de atraso)<input type="number" name="lim" min="0" max="120" value="' + M.lim + '"' + dz + ' required></label><label>Tolerância até (minutos de atraso)<input type="number" name="tol" min="0" max="240" value="' + M.tol + '"' + dz + ' required></label></div>' +
      '<div class="tw"><table class="gm-tb"><thead><tr><th>Execução por turno</th><th class="n">Média no período</th><th class="n">25% melhores</th><th class="n">Meta (horas:min)</th></tr></thead><tbody>' + tp.map(t => { const e = (g[t] || []).filter(x => x.ex != null).map(x => x.ex).sort((a, b) => a - b); return '<tr><th scope="row">' + t + '</th><td class="n">' + dur(med(e)) + '</td><td class="n">' + (e.length ? dur(e[Math.floor((e.length - 1) * .75)]) : '–') + '</td><td class="n"><input type="time" name="ex" data-t="' + t + '" aria-label="Meta de ' + t + ', em horas e minutos" value="' + hm(M.exec[t]) + '"' + dz + ' required></td></tr>'; }).join('') + '</tbody></table></div>' + (ad ? '<p class="gm-er" role="alert"></p><button type="submit" class="btn primary">Salvar metas para todos</button>' : '<p class="ge-nt">Só o administrador altera as metas.</p>') + '</form>');
  }
  async function salvaMetas(f) {
    const h = v => { const m = /^(\d+):(\d+)/.exec(v); return m ? +m[1] * 60 + +m[2] : 0; }, er = t => { dlg.querySelector('.gm-er').textContent = t; }, n = { plan: h(f.plan.value), lim: +f.lim.value, tol: +f.tol.value, exec: Object.assign({}, M.exec) };
    f.querySelectorAll('[name=ex]').forEach(i => { n.exec[i.dataset.t] = h(i.value); }); if (n.tol < n.lim) return er('A tolerância precisa ser igual ou maior que o limite de atraso.'); if (Object.values(n.exec).some(v => !v)) return er('Preencha a meta de execução de todos os tipos.');
    const b = f.querySelector('[type=submit]'); b.disabled = true; try { const s = window.FAROL_CONTA && window.FAROL_CONTA.sessao, d = Object.assign({ em: new Date().toISOString(), por: s && s.usuario || '' }, n); await api('doc?c=config', { id: 'goman', dados: d }); usa(d); fecha(); desenha(); toast('Metas salvas para todos.'); } catch (e) { b.disabled = false; er(e.message); }
  }
  function usa(d) { mSalva = d; M = { lim: d.lim, tol: d.tol, plan: d.plan, exec: Object.assign({}, PADRAO.exec, d.exec) }; }

  /* ---------- Excel e print ---------- */
  function excel() {
    if (typeof XLSX === 'undefined') return toast('O gerador de Excel ainda está carregando. Tente de novo.'); const r1 = v => v == null ? '' : Math.round(v), L = lista(), ok = new Set(L.map(x => x.r));
    const A = [['Equipe', 'Base', 'Tipo', 'Contrato', 'Turnos avaliados', 'No horário', 'Na tolerância', 'Atrasado', 'Sem registro', 'Atividades previstas', 'Atividades concluídas', 'Início médio', '1ª atividade', 'Execução média (min)', 'Meta (min)', 'Deslocamento (min)', 'Deslocamento lançado no SIGA (min)'], ...L.map(x => [x.r, x.q.b, x.q.t, x.q.ct, x.c.av, x.c.ok, x.c.tol, x.c.fora, x.c.sem, x.c.pv, x.c.cc, hm(x.c.ini), hm(x.c.ps), r1(x.c.ex), M.exec[x.q.t], r1(x.c.dt), x.c.nt ? r1(x.c.pt.ds) : ''])];
    const B = [['Data', 'Dia', 'Equipe', 'Base', 'Tipo', 'Contrato', 'Situação do início', 'Início', 'Diferença (min)', '1ª atividade', 'Atividades previstas', 'Atividades concluídas', 'Execução (min)', 'Meta (min)', 'Deslocamento (min)', 'Deslocamento lançado no SIGA (min)', 'Almoço (min)', 'Indisponibilidade (min)', 'Conferir'], ...R.L.filter(x => ok.has(x.r)).sort((a, b) => a.d.localeCompare(b.d) || a.r.localeCompare(b.r)).map(x => [dataBR(x.d), SEM[ds(x.d)], x.r, x.q.b, x.q.t, x.q.ct, x.prev ? ST[x.st] : 'Fora da escala', hm(x.ini), x.df == null ? '' : x.df, hm(x.ps), x.pv || 0, x.cc || 0, x.n ? x.sv : '', M.exec[x.q.t], x.A.length ? x.dt : '', x.A.length ? x.ds : '', x.A.length ? x.al : '', x.A.length ? x.id : '', x.conf ? 'sim' : ''])];
    const wb = XLSX.utils.book_new(); for (const [n, l] of [['Equipes', A], ['Turnos', B]]) { const ws = XLSX.utils.aoa_to_sheet(l); ws['!cols'] = l[0].map(h => ({ wch: Math.max(12, h.length + 2) })); XLSX.utils.book_append_sheet(wb, ws, n); } XLSX.writeFile(wb, 'Jornada em Campo ' + AR + ' ' + F.de + ' a ' + F.ate + '.xlsx');
  }
  async function tira() {
    if (foto) return; const y = scrollY, cv = [], rot = []; X.printAbre(); document.body.classList.add('ge-foto');
    try {
      for (const p of ['Resumo', 'Equipes']) {
        if (el('modalPrint').hidden) throw 0; foto = p; X.printMsg('Gerando ' + p.toLowerCase() + '…'); desenha();
        for (const x of [...sec.children]) if (!x.matches('.ubar,.ct-fat')) x.hidden = x.matches('.gm-av') || (p === 'Equipes') !== (x.dataset.q === Q_EQ);
        sec.querySelectorAll('[hidden]').forEach(x => { x.style.display = 'none'; }); if (innerWidth > 1000) sec.style.width = '1400px';
        const s = Math.max(0, ...[...sec.querySelectorAll('.tw')].map(t => t.scrollWidth - t.clientWidth)); if (s) sec.style.width = sec.offsetWidth + s + 'px';
        cv.push(await X.foto(sec)); rot.push('Jornada em Campo · ' + p); sec.style.width = '';
      }
      await X.print(cv, rot, 'Print separado em 2 partes. Copie cada parte e cole no grupo (Ctrl+V), ou baixe todas.');
    } catch (e) { X.printFecha(); if (e !== 0) toast(e && e.message || 'Não foi possível gerar o print.'); }
    finally { foto = ''; sec.style.width = ''; document.body.classList.remove('ge-foto'); desenha(); scrollTo(0, y); }
  }

  /* ---------- ações ---------- */
  async function periodo(de, ate) { if (!de || !ate) return; if (de > ate) [de, ate] = [ate, de]; if (HJ && de <= HJ && ate >= HJ) delete DIAS[HJ]; /* hoje: lê de novo, o SIGA chega a cada 30 min */ F.de = de; F.ate = ate; ocup = true; desenha(); try { await trazDias(de, ate); } catch (e) { toast(e.message); } ocup = false; desenha(); }
  const AC = {
    area: v => { if (ocup || v === AR) return; AR = v; DIAS = CACHE[v] || (CACHE[v] = {}); F = { de: '', ate: '', sem: '', ct: '', base: '', tipo: '', eq: '' }; ULT = HJ = ''; pronto = false; R = null; por = 'b'; busca = ''; abrir(); },
    por: v => { por = v; desenha(); }, vis: v => { vis = v; desenha(); }, mt: v => { mt = v; desenha(); }, ord: v => { ord = { k: v, d: ord.k === v ? -ord.d : ['r', 'q', 'ok', 'ex', 'pm', 'cp'].includes(v) ? 1 : -1 }; desenha(); },
    so: (v, b) => { F[b.dataset.k] = v; desenha(); }, tira: v => { F[v] = ''; desenha(); }, limpa: () => { F.sem = F.ct = F.base = F.tipo = F.eq = ''; desenha(); }, eq: verEq, dia: verDia, tur: verTur, metas: verMetas, xls: excel, foto: tira, fecha,
    volta: () => { const h = pilha.pop(); if (h) { dlg.innerHTML = h; dlg.querySelector('.fecha').focus(); } }, denovo: () => { erro = ''; abrir(); },
    per: v => { const m1 = ULT.slice(0, 8) + '01', ma = mais(m1, -1); periodo(...({ hoje: [HJ, HJ], ult: [ULT, ULT], sete: [mais(ULT, -6), ULT], mes: [m1, ULT], ant: [ma.slice(0, 8) + '01', ma] })[v]); }
  };
  for (const z of [sec, fil, dlg]) z.addEventListener('click', e => {
    if (z === dlg && e.target === dlg) return fecha(); const b = e.target.closest('[data-gm]'); if (!b || !AC[b.dataset.gm]) return; const k = b.dataset.gm, v = b.dataset.v; AC[k](v, b);
    if (z === sec && ['por', 'vis', 'mt', 'ord'].includes(k)) { const n = sec.querySelector('[data-gm="' + k + '"][data-v="' + v + '"]'); if (n) n.focus({ preventScroll: true }); }
  });
  /* na tabela de médias, a linha inteira abre a equipe, como na Produção do dia */
  sec.addEventListener('click', e => { const t = e.target.closest('.gm-tb:not(.gm-mp) tbody tr'); if (t && !e.target.closest('button')) { const b = t.querySelector('.gm-eq'); if (b) { b.focus({ preventScroll: true }); verEq(b.dataset.v); } } });
  dlg.addEventListener('submit', e => { e.preventDefault(); salvaMetas(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden && el('modalPrint').hidden) fecha(); });
  sec.addEventListener('input', e => { if (e.target.id !== 'gm-bs') return; busca = e.target.value; const p = e.target.selectionStart; sec.querySelector('[data-q="' + Q_EQ + '"]').outerHTML = tabela(); const i = el('gm-bs'); i.focus(); i.setSelectionRange(p, p); });
  fil.addEventListener('change', e => { const t = e.target; if (t.id === 'gm-de' || t.id === 'gm-ate') return periodo(el('gm-de').value, el('gm-ate').value); if (t.dataset.k) { const l = lst(t.dataset.k).filter(x => x !== t.value); if (t.checked) l.push(t.value); F[t.dataset.k] = l.join('|'); desenha(); } });
  fil.addEventListener('toggle', e => { const d = e.target; if (!d.matches('.ge-ms') || !d.isConnected) return; if (d.open) { msA = d.dataset.k; fil.querySelectorAll('.ge-ms[open]').forEach(x => { if (x !== d) x.open = false; }); } else if (msA === d.dataset.k) msA = ''; }, true);
  fil.addEventListener('limpar', () => { if (pronto) AC.limpa(); });

  async function abrir() {
    if (ocup) return; if (pronto) { desenha(); return; } ocup = true; erro = ''; desenha();
    try {
      const m = await api('doc?c=config&id=goman'); if (m.existe && m.dados && m.dados.exec) usa(m.dados);
      /* vai até ontem: o dia de hoje ainda está em andamento e puxaria as médias para baixo */
      let a = mais(hoje(), -1); for (let i = 0; i < 4 && !ULT; i++) { const b = mais(a, -9); await trazDias(b, a); for (let d = a; d >= b; d = mais(d, -1)) if (DIAS[d].f.length) { ULT = d; break; } a = mais(b, -1); }
      if (!ULT) throw new Error('Não encontrei os relatórios ' + AREAS[AR].join(' e ') + ' dos últimos 40 dias.');
      F.de = ULT.slice(0, 8) + '01'; F.ate = ULT; await trazDias(F.de, ULT);
      /* hoje (parcial): fica num botão próprio, as médias do mês continuam só com dias fechados */
      const h = hoje(); await trazDias(h, h); if (DIAS[h].f.length) HJ = h;
      pronto = true;
    } catch (e) { erro = e.message; }
    ocup = false; desenha();
  }

  /* resumo dos turnos de uma equipe GOMAN, para o Raio-X da Produção (mesmas contas desta tela) */
  let metaLida = false;
  window.GOMJ = async (r, de, ate) => {
    const C = CACHE.GOMAN || (CACHE.GOMAN = {});
    if (!metaLida) { metaLida = true; const m = await api('doc?c=config&id=goman'); if (m.existe && m.dados && m.dados.exec) usa(m.dados); }
    const falta = []; for (let d = de; d <= ate; d = mais(d, 1)) if (!C[d]) falta.push(d);
    const anda = async () => { while (falta.length) { const d = falta.shift(), a = AR; AR = 'GOMAN'; const p = leDia(d); AR = a; C[d] = await p; } };
    await Promise.all(Array.from({ length: 6 }, anda));
    /* daqui em diante não há espera: troca para GOMAN, calcula e devolve como estava */
    const a = AR, D = DIAS; AR = 'GOMAN'; DIAS = C;
    try {
      const q = equipes()[r]; if (!q) return null; q.out = outroHorario(q); const L = [];
      for (let d = de; d <= ate; d = mais(d, 1)) if (C[d] && C[d].f.length) { const x = turno(q, d); if (x) L.push(x); }
      const c = conta(L), m = f => { const l = L.map(f).filter(v => v != null); return l.length ? med(l) : null; };
      return { turnos: L.filter(x => x.n).length, ok: c.hr, atr: c.fora, sem: c.sem, ini: m(x => x.ini), ps: m(x => x.ps), ex: c.ex, meta: c.meta, semCk: L.filter(x => x.n && x.semCk).length, pt: c.pt, partes: PARTE, nt: c.nt, hm, dur };
    } finally { AR = a; DIAS = D; }
  };

  /* o robô CGB usa os mesmos turnos e contas desta tela; a área e o período abertos nela não mudam */
  window.GOM_DADOS = async (area, de, ate) => {
    const C = CACHE[area] || (CACHE[area] = {});
    if (!metaLida) { metaLida = true; const m = await api('doc?c=config&id=goman'); if (m.existe && m.dados && m.dados.exec) usa(m.dados); }
    const traz = async (x, y) => { const f = []; for (let d = x; d <= y; d = mais(d, 1)) if (!C[d]) f.push(d); const anda = async () => { while (f.length) { const d = f.shift(), a = AR; AR = area; const p = leDia(d); AR = a; C[d] = await p; } }; await Promise.all(Array.from({ length: 6 }, anda)); };
    let ult = '', a0 = mais(hoje(), -1); for (let i = 0; i < 4 && !ult; i++) { const b = mais(a0, -9); await traz(b, a0); for (let d = a0; d >= b; d = mais(d, -1)) if (C[d].f.length) { ult = d; break; } a0 = mais(b, -1); }
    if (!ult) return null; const x = de || ult.slice(0, 8) + '01', y = ate && ate < ult ? ate : ult; await traz(x, y);
    const a = AR, D = DIAS; AR = area; DIAS = C;
    try {
      const L = [], tm = temMeta(); for (const q of Object.values(equipes())) { q.out = outroHorario(q); for (let d = x; d <= y; d = mais(d, 1)) if (C[d] && C[d].f.length) { const t = turno(q, d); if (t) L.push(t); } }
      return { ult, de: x, ate: y, L, hm, dur, meta: tm, conta: l => { const g = AR; AR = area; try { return conta(l); } finally { AR = g; } } };
    } finally { AR = a; DIAS = D; }
  };

  const css = document.createElement('style'); css.textContent = `
#gomPag .gm-area{display:flex;justify-content:center}#gomPag.gm-sm .gm-tb:not(.gm-mp) :is(th,td):nth-child(8){display:none}#modalGm .gm-tb :is(th,td){}body.ge-foto #gomPag :is(.pg-nav,.gm-area){display:none}
#gomPag .ubar{background:radial-gradient(60% 200% at 60% 120%,rgba(255,120,110,.34),transparent 62%),linear-gradient(135deg,#6a1224,#2c0710)}#gomPag .uprint{min-height:40px}#gomPag .gm-mb{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35)}#gomPag .gm-mb:hover{background:rgba(255,255,255,.24)}
.gm-k .gc{justify-content:space-between}.gm-k .gc-2.gm-3{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;font-size:12.5px}.gm-3 span b{display:block;font-size:19px}.gm-v{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}.gm-v strong{font-size:38px;white-space:nowrap}.gm-v em{font-style:normal;font-size:13px;font-weight:700;color:var(--muted)}
.gm-bl{position:relative;height:9px;border-radius:5px;background:var(--sunken);min-width:60px}.gm-bl i{display:block;height:100%;border-radius:5px}.gm-bl b{position:absolute;left:80%;top:-3px;bottom:-3px;width:3px;margin-left:-1px;border-radius:2px;background:var(--fg);box-shadow:0 0 0 1.5px var(--surface)}
.gm-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px}.gm-tt{flex:1;min-width:0}.gm-dir{flex:none;max-width:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}.gm-dir input{min-height:36px;width:170px;padding:6px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--fg);font:inherit;font-size:13px}.gm-dir .btn{display:inline-flex;width:auto;flex:none;align-items:center;gap:7px}.gm-dir .ico{width:16px;height:16px}
.gm-lg{display:flex;flex-wrap:wrap;gap:5px 14px;font-size:12px;font-weight:600;color:var(--muted)}.gm-lg i,.gm-pt{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
.gm-cp{display:grid;gap:12px}.gm-cl{display:grid;grid-template-columns:124px minmax(0,1fr) 54px;gap:12px;align-items:center}.gm-cl>span b{display:block;font-size:13px;line-height:1.2}.gm-cl small{font-size:11px;color:var(--muted);font-weight:600}.gm-cl em{font-style:normal;text-align:right}.gm-cl em b{display:block;font-size:15px;font-weight:900}.gm-br{display:flex;gap:2px;height:30px;border-radius:8px;overflow:hidden}.gm-br i{min-width:2px;display:grid;place-items:center;overflow:hidden;font-style:normal;font-size:11px;font-weight:800;color:#fff;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.45)}.gm-cl.tot{padding-bottom:12px;border-bottom:1px solid var(--line)}.gm-cl.tot .gm-br{height:38px}
.gm-dd{display:grid;grid-template-columns:repeat(var(--n),minmax(31px,1fr));gap:4px;min-height:290px}.gm-dd button{display:grid;grid-template-rows:auto 92px auto minmax(92px,1fr) auto;gap:5px;justify-items:center;border:0;background:none;color:var(--fg);font:inherit;padding:4px 0;border-radius:9px;cursor:pointer}.gm-dd button:hover{background:var(--accent-soft)}.gm-dd em{font-style:normal;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}.gm-dd b{font-size:11.5px;line-height:1.2}.gm-dd b small{display:block;font-size:10.5px;font-weight:600;color:var(--muted)}#gomPag .gm-dia{display:flex;flex-direction:column}#gomPag .gm-dia>.tw{flex:1;display:grid}#gomPag .gm-dia .gm-dd{height:100%}.gm-d1{width:78%;max-width:30px;display:flex;flex-direction:column;gap:1px;border-radius:6px;overflow:hidden}.gm-d2{position:relative;width:100%;max-width:38px;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--line)}.gm-d2 i{width:78%;max-width:30px;border-radius:6px 6px 0 0}.gm-d2 u{position:absolute;left:0;right:0;height:2px;background:var(--fg)}
.gm-tb{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}.gm-tb th,.gm-tb td{padding:8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.gm-tb .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.gm-tb thead th{position:sticky;top:0;z-index:2;background:var(--surface);font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;vertical-align:bottom}.gm-tb thead button{border:0;background:none;padding:4px 0;color:inherit;font:inherit;text-transform:inherit;letter-spacing:inherit;cursor:pointer;text-align:inherit}.gm-tb thead small,.gm-tb tbody small{display:block;font-size:11px;font-weight:500;color:var(--muted);text-transform:none;letter-spacing:0}.gm-tb tbody tr:hover>*{background:var(--accent-soft)}.gm-eq{border:0;background:none;padding:3px 0;font:inherit;font-weight:800;color:var(--accent);cursor:pointer;white-space:nowrap}html[data-tema="escuro"] .gm-eq{color:var(--fg)}.gm-eq:hover{text-decoration:underline}.gm-x{min-width:128px}.gm-x>div{min-width:108px}.gm-x .gm-bl{margin-top:5px}.gm-r{color:var(--nao)}.gm-q .tw{max-height:640px;overflow:auto}
.gm-c{display:inline-block;border:0;border-radius:7px;padding:4px 7px;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums;background:var(--nd-soft);color:color-mix(in srgb,var(--fg) 80%,transparent)}button.gm-c{width:100%;min-width:46px;min-height:30px;cursor:pointer}button.gm-c:hover{filter:brightness(1.08);box-shadow:0 0 0 2px var(--fg)}.gm-c.ok{background:#2a8f30;color:#fff}.gm-c.tol{background:#f2b63c;color:#2b1c00}.gm-c.fora{background:#c8102e;color:#fff}.gm-c.ex{background:none;box-shadow:inset 0 0 0 1px var(--line);color:var(--muted)}.gm-mp th,.gm-mp td{padding:4px 3px}.gm-mp thead th.n{text-align:center}.gm-mp tr>:first-child{position:sticky;left:0;z-index:1;background:var(--surface);padding-right:10px}.gm-mp thead tr>:first-child{z-index:3}.gm-mp td.v{text-align:center;color:var(--soft)}
.gm-av{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:4px 18px;font-size:13px;line-height:1.5}.gm-av summary{min-height:40px;display:flex;align-items:center;gap:8px;font-weight:800;cursor:pointer}.gm-av summary b{min-width:22px;padding:1px 7px;border-radius:99px;background:#eb6834;color:#1c0a02;text-align:center;font-size:12px}.gm-av p{margin:0 0 12px;max-width:120ch}#gomPag .ge-nt{color:color-mix(in srgb,var(--fg) 78%,transparent)}#gomPag .gm-nt{max-width:none}#gomPag .ge-sit{max-width:none}
.gm-md{width:min(1080px,95vw);max-width:95vw}.gm-md .modal-hd{display:flex;gap:10px;align-items:center}.gm-md .modal-hd h3{flex:1;min-width:0}.gm-md .modal-bd{display:grid;gap:16px;align-content:start;grid-auto-rows:max-content}.gm-md .modal-bd>*{min-width:0}.gm-nm{display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:8px}.gm-nm div{display:flex;flex-direction:column;justify-content:space-between;padding:10px 12px;border-radius:12px;background:var(--sunken)}.gm-nm small{display:block;font-size:11.5px;color:var(--muted);font-weight:600}.gm-nm b{font-size:19px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}.gm-cf{margin:0;padding:10px 14px;border-radius:10px;background:var(--par-soft);font-size:13px}
.gm-tl>div{position:relative;height:38px;border-radius:9px;overflow:hidden;background:var(--sunken)}.gm-tl i{position:absolute;top:0;bottom:0;min-width:2px;box-shadow:inset -1px 0 var(--surface)}.gm-tl p{position:relative;height:18px;margin:4px 0 0;font-size:11px;color:var(--muted);font-weight:600}.gm-tl p span{position:absolute;translate:-50% 0}
#gomPag .gm-tb:not(.gm-mp) tbody tr{cursor:pointer}.gm-ets{margin:0}.gm-md .seg{justify-self:start}.gm-ds{display:grid;gap:10px}.gm-dn{display:flex;align-items:center;gap:10px}.gm-dn b{min-width:128px;text-align:center;font-size:15px}.gm-dn .btn{min-width:38px;min-height:36px;font-size:19px;line-height:1}.gm-df{display:flex;gap:5px;overflow-x:auto;padding:3px}.gm-df button{flex:1 0 44px;max-width:64px;min-height:44px;padding:4px 2px;border:0;border-radius:9px;font:inherit;font-size:13px;font-weight:800;line-height:1.15;cursor:pointer;background:var(--nd-soft);color:color-mix(in srgb,var(--fg) 80%,transparent)}.gm-df small{display:block;font-size:10.5px;font-weight:700}.gm-df .ok{background:#267f2b;color:#fff}.gm-df .tol{background:#f2b63c;color:#2b1c00}.gm-df .fora{background:#c8102e;color:#fff}.gm-df .ex{background:none;box-shadow:inset 0 0 0 1px var(--line)}.gm-df [aria-pressed="true"]{outline:3px solid var(--fg);outline-offset:0}
.gm-fz .gm-h{padding-left:14px;white-space:nowrap}.gm-fz .gm-at{min-width:190px}.gm-fz .gm-at .o{max-width:56ch;white-space:normal}.gm-fz .gm-vz td{background:color-mix(in srgb,#2a78d6 11%,var(--surface));padding-block:5px;font-size:12.5px}.gm-fz .gm-vz em{font-style:normal;font-weight:800;color:var(--nao)}
.gm-fm{display:grid;gap:16px}.gm-fm>*{min-width:0}.gm-f3{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}.gm-f3 label{display:grid;gap:6px;font-size:12.5px;font-weight:700;align-content:end}.gm-fm input{min-height:40px;padding:6px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--fg);font:inherit;font-size:14px}.gm-fm .btn{justify-self:start;min-height:40px}.gm-er{margin:0;color:var(--nao);font-weight:700;font-size:13px}.gm-er:empty{display:none}
.gm-sk{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.gm-sk i{height:190px;border-radius:24px 24px 24px 6px;background:linear-gradient(100deg,var(--surface) 30%,var(--sunken) 50%,var(--surface) 70%) 0/300% 100%;animation:gm-sk 1.3s linear infinite}@keyframes gm-sk{from{background-position:100% 0}to{background-position:0 0}}@media (prefers-reduced-motion:reduce){.gm-sk i{animation:none}}
#gomPag :is(button,input,summary):focus-visible,#modalGm :is(button,input):focus-visible{outline:2px solid #1f86e0;outline-offset:2px}body.ge-foto #gomPag .gm-dir{display:none}body.ge-foto #gomPag .tw{max-height:none;overflow:visible}
@media (max-width:1250px){.gm-2{grid-template-columns:minmax(0,1fr)}}@media (max-width:760px){#gomPag .gm-bar .ubar-r{width:100%}#gomPag .gm-bar .uprint{flex:1;justify-content:center}#gomPag .gm-bar .uprint span{display:inline}.gm-q .dch{flex-wrap:wrap}.gm-dir{width:100%;justify-content:flex-start}.gm-dir input{width:100%}.gm-cl{grid-template-columns:minmax(0,1fr) auto;gap:5px 10px}.gm-cl>.gm-br{grid-column:1/-1;grid-row:2}.gm-sk{grid-template-columns:1fr 1fr}.gm-tb tr>:first-child{position:sticky;left:0;z-index:1;background:var(--surface)}.gm-tb thead tr>:first-child{z-index:3}}`;
  document.head.appendChild(css);

  /* só começa depois do login, quando o cadastro do site já foi lido */
  let espera = 0; const vai = () => { clearTimeout(espera); if (pag().id !== ID) return; if (!X.cadastro().cfgBase) { espera = setTimeout(vai, 400); return; } abrir(); };
  window.addEventListener('hashchange', vai); new MutationObserver(() => { if (!sec.hidden && !pronto && !erro) vai(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  X.mostrar(); if (!sec.hidden) vai(); // o menu foi montado antes desta tela existir
})();
