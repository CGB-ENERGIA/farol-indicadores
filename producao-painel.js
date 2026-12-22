/* Central de Indicadores · Produção CGB · Painel e Equipes, para coordenador e supervisor (22/12/2026)
   Só desenha: as contas são as mesmas de producao-farol.js (window.CGB), para os números nunca divergirem. */
(function () {
  'use strict';
  const G = window.CGB; if (!G) return;
  const { F, esc, dSem, dataBR, brl, brl0, mil, pct1, AREAS, AREA_NM, duCal } = G;
  const sec = document.getElementById('prdGPag');
  const soma = (L, k) => L.reduce((a, x) => a + x[k], 0), div = (a, b) => b ? a / b : 0, curto = r => r.replace(/^MA-/, '');
  const tom = p => p >= 0.99999 ? 'ok' : p >= 0.9 ? 'at' : 'ab', COR = { ok: '#1f9d3a', at: '#d99100', ab: '#c8102e' };
  const sinal = p => '<b class="cg-' + tom(p) + '">' + (p >= 0.99999 ? '▲ ' : '▼ ') + pct1(p) + '</b>';
  const dm = d => d.slice(8) + '/' + d.slice(5, 7);
  const box = (t, sub, corpo, larg) => '<section class="cg-bx' + (larg ? ' cg-2' : '') + '"><h4>' + t + '</h4>' + (sub ? '<small>' + sub + '</small>' : '') + corpo + '</section>';
  /* barra deitada com a marca da meta em 100% (a escala vai até 130%) */
  const bala = (rot, p, det, attr) => '<div class="cg-bl"' + (attr || '') + '><span>' + rot + '</span><i><em style="width:' + Math.min(100, Math.max(0, p) / 1.3 * 100).toFixed(1) + '%;background:' + COR[tom(p)] + '"></em><u></u></i>' + sinal(p) + (det ? '<small>' + det + '</small>' : '') + '</div>';
  const barras = (ls, fmt) => { const mx = Math.max(1, ...ls.map(x => x[1])); return ls.length ? ls.map(x => '<div class="cg-bl cg-v"><span title="' + esc(x[0]) + '">' + esc(x[0]) + '</span><i><em style="width:' + (x[1] / mx * 100).toFixed(1) + '%"></em></i><b>' + fmt(x) + '</b></div>').join('') : '<p class="cg-vz">Sem dados.</p>'; };

  /* colunas por dia com a linha da meta */
  function colunas(dias, meta, real, aria) {
    if (!dias.length) return '<p class="cg-vz">Sem dias no período.</p>';
    const W = 760, H = 240, pl = 56, pb = 34, pt = 10, mx = Math.max(1, ...meta, ...real) * 1.08, cw = (W - pl - 6) / dias.length, y = v => pt + (H - pt - pb) * (1 - Math.max(0, v) / mx);
    let s = ''; for (let i = 0; i <= 4; i++) { const v = mx / 1.08 * i / 4; s += '<line class="cg-gl" x1="' + pl + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="cg-ey" x="' + (pl - 5) + '" y="' + (y(v) + 4) + '">' + mil(v).replace('R$ ', '') + '</text>'; }
    dias.forEach((d, i) => { const x = pl + i * cw, fds = [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay());
      s += '<g><title>' + esc(dSem(d) + ' · realizado ' + brl(real[i]) + ' · meta ' + brl(meta[i])) + '</title><rect x="' + (x + cw * .14) + '" y="' + y(real[i]) + '" width="' + cw * .72 + '" height="' + Math.max(0, y(0) - y(real[i])) + '" rx="2" fill="' + (meta[i] ? (real[i] >= meta[i] - 0.5 ? COR.ok : COR.ab) : '#8a7f82') + '"/><rect x="' + x + '" y="' + pt + '" width="' + cw + '" height="' + (H - pt - pb) + '" fill="transparent"/></g><text class="cg-ex' + (fds ? ' cg-fds' : '') + '" x="' + (x + cw / 2) + '" y="' + (H - 18) + '">' + d.slice(8) + '</text>'; });
    s += '<path class="cg-meta" d="' + meta.map((v, i) => (i ? 'L' : 'M') + (pl + i * cw + cw / 2) + ' ' + y(v)).join('') + '"/>';
    return '<div class="cg-svg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(aria) + '">' + s + '</svg></div><p class="cg-lg"><span><i style="background:' + COR.ok + '"></i>bateu a meta</span><span><i style="background:' + COR.ab + '"></i>abaixo</span><span><i class="ln"></i>meta do dia</span></p>';
  }
  /* acumulado: meta do mês inteiro, realizado até a data e projeção no ritmo atual */
  function curva(D, D0, meta, real) {
    const W = 760, H = 240, pl = 56, pb = 24, pt = 10; let a = 0, b = 0; const mA = meta.map(v => a += v), rA = real.map((v, i) => D[i] <= D0 ? b += v : null);
    const k = D.filter(d => d <= D0).length - 1, proj = k >= 0 && mA[k] ? rA[k] / mA[k] * mA[mA.length - 1] : 0;
    const mx = Math.max(1, mA[mA.length - 1], proj) * 1.08, x = i => pl + i * (W - pl - 10) / (D.length - 1), y = v => pt + (H - pt - pb) * (1 - v / mx);
    let s = ''; for (let i = 0; i <= 4; i++) { const v = mx / 1.08 * i / 4; s += '<line class="cg-gl" x1="' + pl + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="cg-ey" x="' + (pl - 5) + '" y="' + (y(v) + 4) + '">' + mil(v).replace('R$ ', '') + '</text>'; }
    D.forEach((d, i) => { if (!(i % 3)) s += '<text class="cg-ex" x="' + x(i) + '" y="' + (H - 6) + '">' + d.slice(8) + '</text>'; });
    const linha = vs => vs.map((v, i) => v == null ? '' : (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
    s += '<path class="cg-meta" d="' + linha(mA) + '"/><path d="' + linha(rA) + '" fill="none" stroke="#c8102e" stroke-width="3.5"/>';
    if (k >= 0 && k < D.length - 1) s += '<path d="M' + x(k) + ' ' + y(rA[k]) + 'L' + x(D.length - 1) + ' ' + y(proj) + '" fill="none" stroke="#c8102e" stroke-width="2" stroke-dasharray="3 5"/><circle cx="' + x(D.length - 1) + '" cy="' + y(proj) + '" r="4" fill="#c8102e"/>';
    return '<div class="cg-svg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Acumulado do mês">' + s + '</svg></div><p class="cg-lg"><span><i style="background:#c8102e"></i>realizado</span><span><i class="ln"></i>meta</span><span>pontilhado: se seguir no mesmo ritmo, fecha em <b>' + mil(proj) + '</b> de ' + mil(mA[mA.length - 1]) + '</span></p>';
  }
  function seletores(R, periodo) {
    const Q = R.Q, un = f => [...new Set(Q.map(f))].filter(Boolean).sort();
    const sel = (k, t, todos, ops) => '<label>' + t + '<select data-cg="' + k + '"><option value="">' + todos + '</option>' + ops.map(([v, x]) => '<option value="' + esc(v) + '"' + (F[k] === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>';
    return '<div class="cg-sel">' + sel('ar', 'Área', 'CGB inteira', AREAS.map(a => [a, AREA_NM[a]])) + sel('co', 'Coordenador', 'Todos', un(q => q.co).map(v => [v, v])) + sel('base', 'Base', 'Todas', un(q => q.b).map(v => [v, v])) +
      (periodo ? sel('de', 'De', 'Início do mês', R.D.filter(d => d < R.H).map(d => [d, dSem(d)])) : '') + sel('dia', 'Até o dia', 'Último dia completo', R.D.filter(d => d < R.H).map(d => [d, dSem(d)]).reverse()) + '</div>';
  }
  /* o que as equipes fizeram: serviços da planilha da GOMAN nos dias escolhidos */
  function servicos(ls, dias) {
    const o = {};
    for (const l of ls) for (const x of l.ds) if (dias(x.d)) for (const [n, q, v] of (l.q.prod && l.q.prod.s && l.q.prod.s[x.d.slice(8)]) || []) { const s = o[n] = o[n] || [n, 0, 0]; s[1] += v; s[2] += q; }
    return Object.values(o).sort((a, b) => b[1] - a[1]);
  }

  /* um quadro por área, com cada frente de trabalho (construção, poda, linha viva...) explicada */
  const FRENTE = { 'CONSTRUÇÃO': 'obras de rede', 'CONSTRUÇÃO SPOT': 'obras pontuais (SPOT)', LV: 'linha viva: serviço com a rede energizada', PODA: 'poda de árvores', TAT: 'turma de atendimento', PLANTÃO: 'atendimento de emergência', LGN: 'ligação nova', 'CR/RI': 'corte e religação', SDM: 'substituição de medidor', 'TÉC LEVE': 'técnico leve', INSP: 'fiscalização de campo' };
  const agrupa = (E, f) => { const o = {}; for (const e of E) { const k = f(e); if (!k) continue; const g = o[k] = o[k] || { k, m: 0, re: 0, mm: 0, n: 0, ok: 0 }; g.m += e.m; g.re += e.re; g.mm += e.mMes; g.n++; if (e.m > 0 && e.re >= e.m - 0.5) g.ok++; } return Object.values(o).filter(g => g.m > 0); };
  const cartoesArea = E => AREAS.map(ar => { const Ea = E.filter(e => e.q.ar === ar), t = agrupa(Ea, e => ar)[0]; if (!t) return '';
    const fr = agrupa(Ea, e => e.q.te).sort((a, b) => b.mm - a.mm);
    return '<section class="cg-bx cg-2 cg-area"><h4>' + AREA_NM[ar] + ' ' + sinal(div(t.re, t.m)) + '</h4><small><b>' + mil(t.re) + '</b> de ' + mil(t.m) + ' até o dia · meta do mês ' + mil(t.mm) + ' · falta ' + mil(Math.max(0, t.mm - t.re)) + ' · ' + t.ok + ' de ' + t.n + ' equipes na meta</small>' +
      fr.map(g => bala(esc(g.k), div(g.re, g.m), (FRENTE[g.k] ? FRENTE[g.k] + ' · ' : '') + mil(g.re) + ' de ' + mil(g.m) + ' · ' + g.ok + ' de ' + g.n + ' equipes na meta')).join('') + '</section>'; }).join('');

  /* ---------- Destaques e avisos ---------- */
  function destaques(R) {
    const E = G.porEquipe(R), comp = E.filter(e => e.m > 0 && e.q.tp !== 'DISP' && e.util >= 3), pc = e => e.re / e.m, med = e => e.com ? e.re / e.com : 0;
    const lista = (ls, f, n) => ls.length ? '<div class="cg-ls">' + ls.slice(0, n || 10).map((e, i) => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + (i + 1) + 'º ' + esc(curto(e.r)) + '</b><span>' + esc(e.q.te + ' · ' + e.q.b) + '</span><b>' + f(e) + '</b></button>').join('') + '</div>' : '<p class="cg-vz">Sem equipes.</p>';
    const top = comp.slice().sort((a, b) => pc(b) - pc(a)), pior = top.slice().reverse(), vol = comp.slice().sort((a, b) => b.re - a.re), media = comp.slice().sort((a, b) => med(b) - med(a));
    const ars = agrupa(E, e => e.q.ar).sort((a, b) => div(b.re, b.m) - div(a.re, a.m)), bs = agrupa(E, e => e.q.b).sort((a, b) => div(b.re, b.m) - div(a.re, a.m));
    const kp = (t, e, v) => e ? '<button type="button" class="cg-kp" data-eq="' + esc(e.r) + '"><small>' + t + '</small><strong>' + esc(curto(e.r)) + '</strong><span>' + v + '</span></button>' : '';
    const sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal);
    return seletores(R) + '<div class="cg-kps cg-4">' + kp('Melhor atingimento', top[0], top[0] ? pct1(pc(top[0])) + ' da meta' : '') + kp('Maior produção', vol[0], vol[0] ? mil(vol[0].re) : '') + kp('Maior média por dia', media[0], media[0] ? mil(med(media[0])) + ' por dia' : '') + kp('Mais distante da meta', pior[0], pior[0] ? pct1(pc(pior[0])) + ' da meta' : '') + '</div><div class="cg-grid">' +
      box('10 melhores', 'Pelo % da meta até o dia', lista(top, e => pct1(pc(e)))) + box('10 piores', 'Toque para ver o dia a dia', lista(pior, e => pct1(pc(e)))) +
      box('Quem mais produziu', 'Valor realizado no mês', lista(vol, e => mil(e.re))) + box('Maior média por dia', 'Só dias em que houve produção', lista(media, e => mil(med(e)))) +
      AREAS.map(ar => box('Melhores: ' + AREA_NM[ar], 'Pelo % da meta', lista(top.filter(e => e.q.ar === ar), e => pct1(pc(e)), 5)) ).join('') +
      box('Ranking das áreas', '', ars.map(g => bala(AREA_NM[g.k], div(g.re, g.m), mil(g.re) + ' de ' + mil(g.m))).join('')) + box('Ranking das bases', '', bs.map(g => bala(esc(g.k), div(g.re, g.m), mil(g.re) + ' de ' + mil(g.m))).join('')) +
      box('Aviso: trabalhou e não apontou', 'GOMAN: aparece no SIGA e não tem valor na planilha', lista(sa, e => e.semApont.length + ' dia(s)', 8)) + box('Aviso: meta sem sinal da equipe', 'Sem SIGA e sem produção: conferir se era folga', lista(ss, e => e.semSinal + ' dia(s)', 8)) +
      '</div><p class="cg-lg">Equipes de disponibilidade e com menos de 3 dias de meta ficam fora dos rankings.</p>';
  }

  function painel(R) {
    const E = G.porEquipe(R), D0 = R.D0, L = R.L, D = R.D;
    if (!L.length) return seletores(R) + '<div class="dcard"><p>Nenhuma equipe com essa escolha.</p></div>';
    const m = soma(E, 'm'), re = soma(E, 're'), mm = soma(E, 'mMes'), p = div(re, m), resta = D.filter(d => d > D0).reduce((a, d) => a + duCal(d), 0), falta = Math.max(0, mm - re);
    const dias0 = D.filter(d => d <= D0), porDia = D.map(d => { let mt = 0, r = 0; for (const l of L) for (const x of l.ds) if (x.d === d) { mt += x.m; r += x.r; } return [mt, r]; });
    const comM = E.filter(e => e.m > 0), ok = comM.filter(e => e.re >= e.m - 0.5).length;
    const kpi = (t, v, d, cls) => '<div class="cg-kp ' + (cls || '') + '"><small>' + t + '</small><strong>' + v + '</strong><span>' + d + '</span></div>';
    const frase = '<p class="cg-fr cg-b-' + tom(p) + '">' + (p >= 0.99999 ? 'Na meta: ' : 'Abaixo da meta: ') + '<b>' + pct1(p) + '</b> até ' + dSem(D0) + (falta && resta ? '. Para fechar o mês faltam <b>' + mil(falta) + '</b>, ou <b>' + mil(falta / resta) + ' por dia útil</b>.' : '. A meta do mês já foi alcançada.') + '</p>';
    const kpis = '<div class="cg-kps">' + kpi('Realizado', mil(re), 'meta até o dia: ' + mil(m)) + kpi('Atingimento', sinal(p), (re >= m ? 'sobram ' : 'faltam ') + mil(Math.abs(re - m))) + kpi('Meta do mês', mil(mm), 'falta ' + mil(falta)) + kpi('Equipes na meta', ok + ' de ' + comM.length, (comM.length - ok) + ' abaixo') + '</div>';
    /* o dia escolhido */
    const util = d => ![0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay()) && porDia[D.indexOf(d)][0] > 0, DD = F.dia && F.dia === D0 ? D0 : dias0.filter(util).pop() || D0;
    const doDia = L.map(l => ({ l, x: l.ds.find(y => y.d === DD) })).filter(o => o.x && (o.x.m > 0 || o.x.r > 0)), prod = doDia.filter(o => o.x.r > 0), zer = doDia.filter(o => o.x.r <= 0 && o.x.m > 0), md = porDia[D.indexOf(DD)] || [0, 0];
    const sv = servicos(L, d => d === DD);
    const dia = box('O dia ' + dSem(DD), 'Quem trabalhou, quanto fez e o que foi feito', '<div class="cg-kps cg-4">' + kpi('Equipes com produção', prod.length, 'de ' + doDia.length + ' com meta ou produção') + kpi('Realizado no dia', mil(md[1]), 'meta ' + mil(md[0])) + kpi('Do dia', md[0] ? sinal(div(md[1], md[0])) : '—', md[0] ? '' : 'dia sem meta') + kpi('Zeradas', zer.length, 'com meta e sem produção') + '</div>' +
      (zer.length ? '<p class="cg-chips">' + zer.slice(0, 40).map(o => '<button type="button" data-eq="' + esc(o.l.q.r) + '">' + esc(curto(o.l.q.r)) + '</button>').join('') + (zer.length > 40 ? ' e mais ' + (zer.length - 40) : '') + '</p>' : '') +
      (sv.length ? '<h5>Serviços da GOMAN no dia</h5>' + barras(sv.slice(0, 8), x => mil(x[1]) + ' · ' + x[2].toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' un') : ''), 1);
    /* quem está na meta */
    const grupo = f => { const o = {}; for (const e of E) { const k = f(e); if (!k) continue; const g = o[k] = o[k] || { k, m: 0, re: 0, n: 0 }; g.m += e.m; g.re += e.re; g.n++; } return Object.values(o).filter(g => g.m > 0).sort((a, b) => div(a.re, a.m) - div(b.re, b.m)); };
    const balas = (gs, nome, k) => gs.map(g => bala(esc(nome(g.k)), div(g.re, g.m), mil(g.re) + ' de ' + mil(g.m) + ' · ' + g.n + ' eq.', k ? ' data-fil="' + k + '" data-v="' + esc(g.k) + '" role="button" tabindex="0"' : '')).join('');
    const faixas = [['Abaixo de 70%', 0, .7, COR.ab], ['70% a 90%', .7, .9, '#e2672b'], ['90% a 100%', .9, .99999, COR.at], ['Bateu a meta', .99999, 1e9, COR.ok]].map(([t, a, b, c]) => ({ t, c, es: comM.filter(e => { const q = e.re / e.m; return q >= a && q < b; }) }));
    const dist = '<div class="cg-dist">' + faixas.filter(f => f.es.length).map(f => '<i style="flex:' + f.es.length + ';background:' + f.c + '" title="' + f.t + ': ' + f.es.length + ' equipes"></i>').join('') + '</div><div class="cg-kps cg-4">' + faixas.map(f => '<div class="cg-kp" style="border-top:4px solid ' + f.c + '"><small>' + f.t + '</small><strong>' + f.es.length + '</strong><span>equipes</span></div>').join('') + '</div>';
    /* mapa base × dia */
    const bases = [...new Set(L.map(l => l.q.b))].filter(Boolean).sort(), dias = D.filter(d => d <= D0);
    const mapa = '<div class="cg-mapa"><table class="bk-t"><thead><tr><th>Base</th>' + dias.map(d => '<th>' + d.slice(8) + '</th>').join('') + '</tr></thead><tbody>' + bases.map(b => '<tr><th>' + esc(b) + '</th>' + dias.map(d => { let mt = 0, r = 0; for (const l of L) if (l.q.b === b) for (const x of l.ds) if (x.d === d) { mt += x.m; r += x.r; } const q = div(r, mt); return mt ? '<td class="cg-c-' + tom(q) + '" title="' + esc(b + ' · ' + dSem(d) + ' · ' + brl(r) + ' de ' + brl(mt)) + '">' + Math.round(q * 100) + '</td>' : '<td title="' + esc(b + ' · ' + dSem(d) + ' · sem meta') + '">·</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
    /* mês a mês: média por dia útil, só com os tipos de equipe que têm base nos dois meses */
    const ant = G.mesAnterior(F.mes), temAnt = ant && G.temMes(ant);
    let mensal = '<p class="cg-vz">Falta a produção do mês anterior para comparar.</p>';
    if (temAnt) {
      const A = G.linhasDo(ant, false), du = ds => ds.reduce((a, d) => a + duCal(d), 0);
      const conta = (LL, f, ar) => { let mt = 0, r = 0; for (const l of LL) if (l.q.ar === ar && l.q.te !== 'PODA') for (const x of l.ds) if (f(x.d)) { mt += x.m; r += x.r; } return [mt, r]; };
      const duA = du(A.D), duB = du(dias);
      mensal = '<div class="tw"><table class="cg-tb bk-t"><thead><tr><th>Área</th><th>' + G.mesTxt(ant) + '</th><th>por dia útil</th><th>' + G.mesTxt(F.mes) + ' até ' + dm(D0) + '</th><th>por dia útil</th><th>mudança no ritmo</th></tr></thead><tbody>' + AREAS.map(ar => { const a = conta(A.L, () => true, ar), b = conta(L, d => d <= D0, ar); if (!a[1] && !b[1]) return ''; const va = a[1] / duA, vb = b[1] / duB, dif = va ? vb / va - 1 : 0;
        return '<tr><th>' + AREA_NM[ar] + '</th><td>' + mil(a[1]) + '<small>' + (a[0] ? pct1(a[1] / a[0]) + ' da meta' : '') + '</small></td><td>' + mil(va) + '</td><td>' + mil(b[1]) + '<small>' + (b[0] ? pct1(b[1] / b[0]) + ' da meta' : '') + '</small></td><td>' + mil(vb) + '</td><td><b class="cg-' + (dif >= 0 ? 'ok' : 'ab') + '">' + (dif >= 0 ? '▲ +' : '▼ ') + pct1(dif) + '</b></td></tr>'; }).join('') + '</tbody></table></div><p class="cg-lg">Sem a poda, que ainda não tem a produção do mês anterior enviada.</p>';
    }
    const mes = servicos(L, d => d <= D0);
    const abaixo = comM.filter(e => e.re < e.m - 0.5).sort((a, b) => (a.re - a.m) - (b.re - b.m));
    const chamar = (ls, f) => ls.length ? '<div class="cg-ls">' + ls.slice(0, 8).map(e => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + esc(curto(e.r)) + '</b><span>' + f(e) + '</span></button>').join('') + '</div>' : '<p class="cg-vz">Nada a cobrar.</p>';
    const sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal);
    return seletores(R) + frase + kpis + '<div class="cg-grid">' + cartoesArea(E) +
      box('Produção dia a dia', 'Coluna = realizado · linha = meta', colunas(dias, porDia.slice(0, dias.length).map(x => x[0]), porDia.slice(0, dias.length).map(x => x[1]), 'Realizado e meta por dia'), 1) +
      box('Acumulado do mês', 'Onde estamos e onde vamos fechar', curva(D, D0, porDia.map(x => x[0]), porDia.map(x => x[1])), 1) + dia +
      box('Por base', 'Toque para ver só ela', balas(grupo(e => e.q.b), k => k, 'base')) +
      box('Por coordenador', 'Toque para ver só a carteira dele', balas(grupo(e => e.q.co), k => k, 'co')) + box('Por tipo de equipe', 'Do mais distante da meta para o melhor', balas(grupo(e => e.q.te), k => k)) +
      box('Base × dia', 'Número = % da meta do dia · verde bateu, amarelo perto, vermelho longe', mapa, 1) +
      box('Mês anterior × este mês', 'Comparação justa, pela média por dia útil', mensal, 1) +
      box('O que mais rendeu no mês (GOMAN)', 'Serviços por valor apontado', barras(mes.slice(0, 10), x => mil(x[1]))) +
      box('O que mais se fez no mês (GOMAN)', 'Serviços por quantidade', barras(mes.slice().sort((a, b) => b[2] - a[2]).slice(0, 10).map(x => [x[0], x[2]]), x => x[1].toLocaleString('pt-BR', { maximumFractionDigits: 0 }))) +
      '</div>';
  }

  /* ---------- Equipes: um cartão por equipe, com o risquinho dos últimos dias ---------- */
  function equipes(R) {
    const D0 = R.D0, de = F.de && F.de <= D0 ? F.de : '', Rp = de ? Object.assign({}, R, { L: R.L.map(l => Object.assign({}, l, { ds: l.ds.filter(x => x.d >= de) })) }) : R, E = G.porEquipe(Rp), ult = R.D.filter(d => d <= D0 && d >= de).slice(-14);
    const ls = E.filter(e => e.m > 0 || e.re > 0).sort((a, b) => div(a.re, a.m || 1) - div(b.re, b.m || 1));
    const risco = e => { const l = R.L.find(x => x.q.r === e.r); return '<span class="cg-rs">' + ult.map(d => { const x = l.ds.find(y => y.d === d), q = x && x.m ? x.r / x.m : null; return '<i class="' + (q == null ? (x && x.r ? 'cg-c-ok' : '') : 'cg-c-' + tom(q)) + '" title="' + esc(dSem(d) + ' · ' + brl(x ? x.r : 0)) + '"></i>'; }).join('') + '</span>'; };
    return seletores(R, 1) + '<p class="cg-lg">Período: <b>' + dSem(de || R.D[0]) + '</b> até <b>' + dSem(D0) + '</b></p><div class="cg-bar"><input type="search" id="cg-q" placeholder="Procurar prefixo" aria-label="Procurar equipe"><button type="button" class="btn sm" data-pg="xlsx">Baixar em Excel</button><span>' + ls.length + ' equipes · da mais distante da meta para a melhor · quadradinhos: últimos 14 dias</span></div><div class="cg-eqs">' +
      ls.map(e => { const p = div(e.re, e.m); return '<button type="button" class="cg-eq cg-b-' + (e.m ? tom(p) : 'ok') + '" data-eq="' + esc(e.r) + '"><span><b>' + esc(curto(e.r)) + '</b>' + (e.m ? sinal(p) : '') + '</span><small>' + esc(AREA_NM[e.q.ar] + ' · ' + e.q.b + ' · ' + e.q.te) + '</small><small>' + mil(e.re) + ' de ' + mil(e.m) + '</small>' + risco(e) + '</button>'; }).join('') + '</div>';
  }

  /* ---------- ficha da equipe ---------- */
  let dlg = null;
  function ficha(R, r) {
    const l = R.L.find(x => x.q.r === r); if (!l) return; const e = G.porEquipe(Object.assign({}, R, { L: [l] }))[0], D0 = R.D0, dias = R.D.filter(d => d <= D0);
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'cg-dlg'; document.body.appendChild(dlg); dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-x]')) dlg.close(); }); }
    const xs = dias.map(d => l.ds.find(x => x.d === d));
    const linhas = xs.slice().reverse().filter(x => x.m || x.r).map(x => { const dd = x.d.slice(8), sv = (l.q.prod && l.q.prod.s && l.q.prod.s[dd]) || [], viu = G.viu(r, dd);
      return '<li><div><b>' + dSem(x.d) + '</b><span>' + brl0(x.r) + ' <small>de ' + brl0(x.m) + '</small></span>' + (x.m ? sinal(x.r / x.m) : '') + '</div>' +
        (sv.length ? '<ul>' + sv.slice().sort((a, b) => b[2] - a[2]).map(s => '<li>' + esc(s[0]) + ' <small>' + s[1].toLocaleString('pt-BR') + ' un · ' + brl0(s[2]) + (s[3] ? ' · ' + esc(s[3]) : '') + '</small></li>').join('') + '</ul>' : '') +
        (x.j ? '<p>Justificativa: ' + esc(x.j) + '</p>' : '') + (l.q.ar === 'GOMAN' && l.q.tp !== 'DISP' && viu && !x.pv ? '<p class="cg-ab">Apareceu no SIGA e não tem apontamento.</p>' : '') + '</li>'; }).join('');
    dlg.innerHTML = '<header><div><h3>' + esc(r) + '</h3><small>' + esc(AREA_NM[l.q.ar] + ' · ' + l.q.b + ' · ' + l.q.sub + (l.q.co ? ' · coordenação ' + l.q.co : '')) + '</small></div><button type="button" data-x aria-label="Fechar">✕</button></header><div class="cg-dc">' +
      '<div class="cg-kps cg-4"><div class="cg-kp"><small>Atingimento</small><strong>' + (e.m ? sinal(e.re / e.m) : '—') + '</strong><span>até ' + dm(D0) + '</span></div><div class="cg-kp"><small>Realizado</small><strong>' + mil(e.re) + '</strong><span>de ' + mil(e.m) + '</span></div><div class="cg-kp"><small>Dias com produção</small><strong>' + e.com + '</strong><span>' + e.zero + ' zerados</span></div><div class="cg-kp"><small>Média por dia</small><strong>' + (e.com ? mil(e.re / e.com) : '—') + '</strong><span>nos dias com produção</span></div></div>' +
      colunas(dias, xs.map(x => x.m), xs.map(x => x.r), 'Dia a dia da equipe') + '<h5>Dia a dia' + (l.q.ar === 'GOMAN' ? ' e serviços feitos' : '') + '</h5><ol class="cg-dl">' + linhas + '</ol></div>';
    dlg.showModal(); dlg.scrollTop = 0;
  }
  let ULT = null;
  sec.addEventListener('click', ev => {
    const q = ev.target.closest('[data-eq]'); if (q && ULT) { ficha(ULT, q.dataset.eq); return; }
    const f = ev.target.closest('[data-fil]'); if (f) { F[f.dataset.fil] = F[f.dataset.fil] === f.dataset.v ? '' : f.dataset.v; G.desenha(); }
  });
  sec.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-fil]')) { ev.preventDefault(); ev.target.click(); } });
  sec.addEventListener('change', ev => { const s = ev.target.closest('[data-cg]'); if (s) { F[s.dataset.cg] = s.value; G.desenha(); } });
  sec.addEventListener('input', ev => { if (ev.target.id !== 'cg-q') return; const t = ev.target.value.trim().toUpperCase(); sec.querySelectorAll('.cg-eq').forEach(c => { c.hidden = !c.dataset.eq.includes(t); }); });

  G.painel = R => { ULT = R; return painel(R); };
  G.destaques = R => { ULT = R; return destaques(R); };
  G.equipes = R => { ULT = R; return equipes(R); };

  const css = document.createElement('style'); css.textContent = `
.cg-sel{display:flex;flex-wrap:wrap;gap:10px}.cg-sel label{display:grid;gap:3px;flex:1 1 170px;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}.cg-sel select,.cg-bar input{font:inherit;font-size:14px;font-weight:700;min-height:42px;padding:0 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--fg);text-transform:none;letter-spacing:0}
.cg-fr{margin:0;padding:16px 18px;border-radius:14px;font-size:18px;line-height:1.45;color:#fff;background:linear-gradient(135deg,#6a1224,#2c0710);border-left:10px solid}.cg-fr.cg-b-ok{border-color:#2bd052}.cg-fr.cg-b-at{border-color:#ffb31a}.cg-fr.cg-b-ab{border-color:#ff3b55}
.cg-kps{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.cg-4{grid-template-columns:repeat(4,minmax(0,1fr))}.cg-kp{display:grid;gap:2px;align-content:start;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}.cg-kp small{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}.cg-kp strong{font-size:25px;line-height:1.15;font-variant-numeric:tabular-nums}.cg-kp span{font-size:12px;color:var(--muted)}
#prdGPag .cg-ok,.cg-dlg .cg-ok{color:#13802c}#prdGPag .cg-at,.cg-dlg .cg-at{color:#9a6500}#prdGPag .cg-ab,.cg-dlg .cg-ab{color:#c8102e}html[data-tema="escuro"] :is(#prdGPag,.cg-dlg) .cg-ok{color:#4fe074}html[data-tema="escuro"] :is(#prdGPag,.cg-dlg) .cg-at{color:#ffc14d}html[data-tema="escuro"] :is(#prdGPag,.cg-dlg) .cg-ab{color:#ff7488}
.cg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.cg-bx{display:grid;gap:8px;align-content:start;min-width:0;padding:16px;border:1px solid var(--line);border-top:4px solid #6a1224;border-radius:16px;background:var(--surface)}.cg-2{grid-column:1/-1}.cg-bx h4{margin:0;font-size:16px}.cg-bx>small{font-size:12px;color:var(--muted)}.cg-bx h5,.cg-dlg h5{margin:8px 0 0;font-size:13.5px}
.cg-svg{overflow-x:auto}.cg-svg svg{display:block;width:100%;min-width:520px;height:auto}.cg-gl{stroke:var(--line)}.cg-ey{font-size:11px;text-anchor:end;fill:var(--muted)}.cg-ex{font-size:11px;text-anchor:middle;fill:var(--fg);font-weight:700}.cg-fds{fill:var(--muted);font-weight:500}.cg-meta{fill:none;stroke:var(--fg);stroke-width:2;stroke-dasharray:7 4}
.cg-lg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0;font-size:12px;color:var(--muted)}.cg-lg i{display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:3px}.cg-lg i.ln{height:0;width:16px;border-top:2px dashed var(--fg);vertical-align:3px}
.cg-bl{display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) 74px;gap:2px 10px;align-items:center;font-size:12.5px;padding:3px 4px;border-radius:8px}.cg-bl[role=button]{cursor:pointer}.cg-bl[role=button]:hover{background:var(--sunken)}.cg-bl>span{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cg-bl i{position:relative;height:12px;border-radius:99px;background:var(--sunken)}.cg-bl em{display:block;height:100%;border-radius:99px}.cg-bl u{position:absolute;left:76.9%;top:-3px;bottom:-3px;width:2px;background:var(--fg)}.cg-bl>b{text-align:right;font-variant-numeric:tabular-nums}.cg-bl small{grid-column:2/-1;font-size:11px;color:var(--muted)}.cg-v{grid-template-columns:minmax(120px,1.3fr) minmax(0,1fr) auto}.cg-v em{background:#8c1a30}
.cg-dist{display:flex;gap:2px;height:22px;border-radius:99px;overflow:hidden}
.cg-mapa{overflow:auto}.cg-mapa table{border-collapse:separate;border-spacing:2px;width:100%;font-size:11.5px}.cg-mapa th{padding:4px 6px;font-weight:800;color:var(--muted);background:transparent}.cg-mapa td{min-width:28px;padding:6px 2px;text-align:center;border-radius:5px;font-weight:800;background:var(--sunken);color:var(--muted)}
#prdGPag .cg-mapa td.cg-c-ok,.cg-rs i.cg-c-ok{background:#1f9d3a;color:#fff}#prdGPag .cg-mapa td.cg-c-at,.cg-rs i.cg-c-at{background:#ffb31a;color:#1d1416}#prdGPag .cg-mapa td.cg-c-ab,.cg-rs i.cg-c-ab{background:#c8102e;color:#fff}
.cg-tb{width:100%;border-collapse:collapse;font-size:13px}.cg-tb th,.cg-tb td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left}.cg-tb small{display:block;font-size:11px;color:var(--muted)}
.cg-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0;font-size:12px;align-items:center}.cg-chips button{font:inherit;font-weight:800;min-height:32px;padding:0 10px;border-radius:8px;border:1px solid #c8102e;background:transparent;color:inherit;cursor:pointer}
.cg-area{cursor:default}button.cg-kp{font:inherit;text-align:left;color:var(--fg);cursor:pointer}.cg-ls{display:grid;gap:4px}.cg-ls button{display:flex;justify-content:space-between;gap:10px;min-height:38px;align-items:center;font:inherit;font-size:12.5px;padding:0 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--fg);cursor:pointer}.cg-ls button:hover{border-color:#c8102e}.cg-ls span{color:var(--muted)}
.cg-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:var(--muted)}
.cg-eqs{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:10px}.cg-eq{display:grid;gap:4px;text-align:left;font:inherit;padding:12px;border:1px solid var(--line);border-left:7px solid;border-radius:12px;background:var(--surface);color:var(--fg);cursor:pointer}.cg-eq[hidden]{display:none}.cg-eq.cg-b-ok{border-left-color:#1f9d3a}.cg-eq.cg-b-at{border-left-color:#ffb31a}.cg-eq.cg-b-ab{border-left-color:#c8102e}.cg-eq>span:first-child{display:flex;justify-content:space-between;gap:8px;font-size:14.5px}.cg-eq small{font-size:11.5px;color:var(--muted)}.cg-rs{display:flex;gap:2px}.cg-rs i{flex:1;height:12px;border-radius:3px;background:var(--sunken)}
.cg-dlg{width:min(860px,96vw);max-height:92vh;padding:0;border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--fg)}.cg-dlg::backdrop{background:rgba(10,2,4,.6)}.cg-dlg header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:12px;padding:14px 18px;background:linear-gradient(135deg,#6a1224,#2c0710);color:#fff}.cg-dlg h3{margin:0}.cg-dlg header small{opacity:.85}.cg-dlg header button{width:40px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;cursor:pointer}.cg-dc{display:grid;gap:12px;padding:16px 18px}
.cg-dl{list-style:none;margin:0;padding:0;display:grid;gap:8px}.cg-dl>li{border:1px solid var(--line);border-radius:10px;padding:8px 12px}.cg-dl>li>div{display:grid;grid-template-columns:1.2fr 1fr auto;gap:8px;font-size:13px}.cg-dl ul{margin:6px 0 0;padding-left:18px;font-size:12px}.cg-dl small{color:var(--muted)}.cg-dl p{margin:6px 0 0;font-size:12px}
.cg-vz{margin:0;color:var(--muted);font-size:12.5px}
@media (max-width:600px){.cg-bl.cg-v{grid-template-columns:minmax(0,1fr) auto}.cg-v>span{grid-column:1/-1;white-space:normal}.cg-kp strong{font-size:20px}}
@media (max-width:900px){.cg-grid{grid-template-columns:minmax(0,1fr)}.cg-4{grid-template-columns:repeat(2,minmax(0,1fr))}.cg-fr{font-size:15px}}`;
  document.head.appendChild(css);
  if (!sec.hidden) G.desenha();
})();
