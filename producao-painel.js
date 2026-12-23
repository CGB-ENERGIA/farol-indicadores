/* Central de Indicadores · Produção CGB · Painel e Equipes, para coordenador e supervisor (22/12/2026)
   Só desenha: as contas são as mesmas de producao-farol.js (window.CGB), para os números nunca divergirem. */
(function () {
  'use strict';
  const G = window.CGB; if (!G) return;
  const { F, esc, dSem, dataBR, brl, brl0, mil, pct1, AREAS, AREA_NM, duCal } = G;
  const sec = document.getElementById('prdGPag');
  const soma = (L, k) => L.reduce((a, x) => a + x[k], 0), div = (a, b) => b ? a / b : 0, curto = r => r.replace(/^MA-/, '');
  const rs = v => 'R$ ' + (v >= 999500 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: v < 10000 ? 1 : 0 }) + ' mil' : Math.round(v).toLocaleString('pt-BR'));
  const tom = p => p >= 0.99999 ? 'ok' : p >= 0.9 ? 'at' : 'ab', COR = { ok: '#10b453', at: '#ffa800', ab: '#f0133c' };
  const sinal = p => '<b class="cg-' + tom(p) + '">' + (p >= 0.99999 ? '▲ ' : '▼ ') + pct1(p) + '</b>';
  const dm = d => d.slice(8) + '/' + d.slice(5, 7);
  const box = (t, sub, corpo, larg) => '<section class="cg-bx' + (larg ? ' cg-2' : '') + '"><h4>' + t + '</h4>' + (sub ? '<small>' + sub + '</small>' : '') + corpo + '</section>';
  /* barra deitada com a marca da meta em 100% (a escala vai até 130%) */
  const bala = (rot, p, det, attr) => '<div class="cg-bl"' + (attr || '') + '><span>' + rot + '</span><i><em style="width:' + Math.min(100, Math.max(0, p) / 1.3 * 100).toFixed(1) + '%;background:' + COR[tom(p)] + '"></em><u></u></i>' + sinal(p) + (det ? '<small>' + det + '</small>' : '') + '</div>';
  const barras = (ls, fmt) => { const mx = Math.max(1, ...ls.map(x => x[1])); return ls.length ? ls.map(x => '<div class="cg-bl cg-v"><span title="' + esc(x[0]) + '">' + esc(x[0]) + '</span><i><em style="width:' + (x[1] / mx * 100).toFixed(1) + '%"></em></i><b>' + fmt(x) + '</b></div>').join('') : '<p class="cg-vz">Sem dados.</p>'; };

  /* colunas por dia com a linha da meta */
  function colunas(dias, meta, real, aria) {
    if (!dias.length) return '<p class="cg-vz">Sem dias no período.</p>';
    const W = 760, H = 240, pl = 72, pb = 34, pt = 10, mx = Math.max(1, ...meta, ...real) * 1.08, cw = (W - pl - 6) / dias.length, y = v => pt + (H - pt - pb) * (1 - Math.max(0, v) / mx);
    let s = ''; for (let i = 0; i <= 4; i++) { const v = mx / 1.08 * i / 4; s += '<line class="cg-gl" x1="' + pl + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="cg-ey" x="' + (pl - 5) + '" y="' + (y(v) + 4) + '">' + rs(v) + '</text>'; }
    dias.forEach((d, i) => { const x = pl + i * cw, fds = [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay());
      s += '<g><title>' + esc(dSem(d) + ' · realizado ' + brl(real[i]) + ' · meta ' + brl(meta[i])) + '</title><rect x="' + (x + cw * .14) + '" y="' + y(real[i]) + '" width="' + cw * .72 + '" height="' + Math.max(0, y(0) - y(real[i])) + '" rx="2" fill="' + (meta[i] ? (real[i] >= meta[i] - 0.5 ? COR.ok : COR.ab) : '#8a7f82') + '"/><rect x="' + x + '" y="' + pt + '" width="' + cw + '" height="' + (H - pt - pb) + '" fill="transparent"/></g><text class="cg-ex' + (fds ? ' cg-fds' : '') + '" x="' + (x + cw / 2) + '" y="' + (H - 18) + '">' + d.slice(8) + '</text>'; });
    s += '<path class="cg-meta" d="' + meta.map((v, i) => (i ? 'L' : 'M') + (pl + i * cw + cw / 2) + ' ' + y(v)).join('') + '"/>';
    return '<div class="cg-svg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(aria) + '">' + s + '</svg></div><p class="cg-lg"><span><i style="background:' + COR.ok + '"></i>bateu a meta</span><span><i style="background:' + COR.ab + '"></i>abaixo</span><span><i class="ln"></i>meta do dia</span></p>';
  }
  /* acumulado: meta do mês inteiro, realizado até a data e projeção no ritmo atual */
  function curva(D, D0, meta, real) {
    const W = 760, H = 240, pl = 72, pb = 24, pt = 10; let a = 0, b = 0; const mA = meta.map(v => a += v), rA = real.map((v, i) => D[i] <= D0 ? b += v : null);
    const k = D.filter(d => d <= D0).length - 1, proj = k >= 0 && mA[k] ? rA[k] / mA[k] * mA[mA.length - 1] : 0;
    const mx = Math.max(1, mA[mA.length - 1], proj) * 1.08, x = i => pl + i * (W - pl - 10) / (D.length - 1), y = v => pt + (H - pt - pb) * (1 - v / mx);
    let s = ''; for (let i = 0; i <= 4; i++) { const v = mx / 1.08 * i / 4; s += '<line class="cg-gl" x1="' + pl + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="cg-ey" x="' + (pl - 5) + '" y="' + (y(v) + 4) + '">' + rs(v) + '</text>'; }
    D.forEach((d, i) => { if (!(i % 3)) s += '<text class="cg-ex" x="' + x(i) + '" y="' + (H - 6) + '">' + d.slice(8) + '</text>'; });
    const linha = vs => vs.map((v, i) => v == null ? '' : (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
    s += '<path class="cg-meta" d="' + linha(mA) + '"/><path d="' + linha(rA) + '" fill="none" stroke="#c8102e" stroke-width="3.5"/>';
    if (k >= 0 && k < D.length - 1) s += '<path d="M' + x(k) + ' ' + y(rA[k]) + 'L' + x(D.length - 1) + ' ' + y(proj) + '" fill="none" stroke="#c8102e" stroke-width="2" stroke-dasharray="3 5"/><circle cx="' + x(D.length - 1) + '" cy="' + y(proj) + '" r="4" fill="#c8102e"/>';
    return '<div class="cg-svg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Acumulado do mês">' + s + '</svg></div><p class="cg-lg"><span><i style="background:#c8102e"></i>realizado</span><span><i class="ln"></i>meta</span><span>pontilhado: se seguir no mesmo ritmo, fecha em <b>' + mil(proj) + '</b> de ' + mil(mA[mA.length - 1]) + '</span></p>';
  }
  /* o que as equipes fizeram: serviços da planilha da GOMAN nos dias escolhidos */
  function servicos(ls, dias) {
    const o = {};
    for (const l of ls) for (const x of l.ds) if (dias(x.d)) for (const [n, q, v] of (l.q.prod && l.q.prod.s && l.q.prod.s[x.d.slice(8)]) || []) { const s = o[n] = o[n] || [n, 0, 0]; s[1] += v; s[2] += q; }
    return Object.values(o).sort((a, b) => b[1] - a[1]);
  }

  /* um quadro por área, com cada frente de trabalho (construção, poda, linha viva...) explicada */
  const FRENTE = { 'CONSTRUÇÃO': 'obras de rede', 'CONSTRUÇÃO SPOT': 'obras pontuais (SPOT)', LV: 'linha viva: serviço com a rede energizada', PODA: 'poda de árvores', TAT: 'turma de atendimento', PLANTÃO: 'atendimento de emergência', LGN: 'ligação nova', 'CR/RI': 'corte e religação', SDM: 'substituição de medidor', 'TÉC LEVE': 'técnico leve', INSP: 'fiscalização de campo' };
  const quem = (es, titulo) => es.length ? '<details class="cg-quem"><summary>' + (titulo || 'ver os ' + es.length + ' prefixos') + '</summary><div>' + es.slice().sort((a, b) => div(b.re, b.m) - div(a.re, a.m)).map(e => '<button type="button" data-eq="' + esc(e.r) + '"><i style="background:' + (e.m ? calor(e.re / e.m) : '#8a7f82') + '"></i><b>' + esc(curto(e.r)) + '</b> ' + esc(rs(e.re)) + '</button>').join('') + '</div></details>' : '';
  const agrupa = (E, f) => { const o = {}; for (const e of E) { const k = f(e); if (!k) continue; const g = o[k] = o[k] || { k, m: 0, re: 0, mm: 0, n: 0, ok: 0 }; g.m += e.m; g.re += e.re; g.mm += e.mMes; g.n++; if (e.m > 0 && e.re >= e.m - 0.5) g.ok++; } return Object.values(o).filter(g => g.m > 0); };
  /* as três áreas lado a lado; uma linha por tipo, que abre os detalhes e os prefixos */
  const cartoesArea = E => '<div class="cg-3a">' + AREAS.map(ar => { const Ea = E.filter(e => e.q.ar === ar), t = agrupa(Ea, e => ar)[0]; if (!t) return '';
    const fr = agrupa(Ea, e => e.q.te).sort((a, b) => b.mm - a.mm);
    return '<section class="cg-bx cg-area"><h4>' + AREA_NM[ar] + ' ' + sinal(div(t.re, t.m)) + '</h4><small><b>' + mil(t.re) + '</b> de ' + mil(t.m) + ' até o dia · meta do mês ' + mil(t.mm) + ' · falta ' + mil(Math.max(0, t.mm - t.re)) + ' · ' + t.ok + ' de ' + t.n + ' equipes na meta</small>' +
      fr.map(g => { const q = div(g.re, g.m), disp = Ea.filter(e => e.q.te === g.k).every(e => e.q.tp === 'DISP');
        return '<details class="cg-tl"><summary><span>' + esc(g.k) + (disp ? ' <em>disp.</em>' : '') + '</span><i><em style="width:' + Math.min(100, Math.max(0, q) / 1.3 * 100).toFixed(1) + '%;background:' + COR[tom(q)] + '"></em><u></u></i>' + sinal(q) + '</summary><p>' + (FRENTE[g.k] ? FRENTE[g.k] + ' · ' : '') + mil(g.re) + ' de ' + mil(g.m) + ' · ' + g.ok + ' de ' + g.n + ' equipes na meta' + (disp ? ' · <b>disponibilidade: meta menos faltas, não é produção medida</b>' : '') + '</p>' + quem(Ea.filter(e => e.q.te === g.k && e.m > 0)).replace('<details', '<details open') + '</details>'; }).join('') + '</section>'; }).join('') + '</div>';

  /* ---------- gráficos que respondem perguntas diferentes ---------- */
  const PAL = ['#0a7cff', '#8b3ff0', '#00b3c4'];
  const svg = (W, H, s, aria, min) => '<div class="cg-svg"><svg viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + (min || 520) + 'px" role="img" aria-label="' + esc(aria) + '">' + s + '</svg></div>';
  const txt = (x, y, t, cls, anc) => '<text x="' + x + '" y="' + y + '" class="' + (cls || 'cg-ex') + '"' + (anc ? ' style="text-anchor:' + anc + '"' : '') + '>' + esc(t) + '</text>';
  /* cascata: o que levou da meta ao realizado */
  function cascata(gs) {
    const ls = gs.map(g => [g.k, g.re - g.m]).filter(l => Math.abs(l[1]) >= .5).sort((a, b) => b[1] - a[1]), zerados = gs.filter(g => Math.abs(g.re - g.m) < .5).map(g => g.k);
    if (!ls.length) return '<p class="cg-vz">Tudo exatamente na meta.</p>';
    const neg = Math.max(0, ...ls.map(l => -l[1])), pos = Math.max(0, ...ls.map(l => l[1])), sob = gs.reduce((a, g) => a + g.re - g.m, 0);
    return '<p class="cg-lg"><b>No total, ' + (sob >= 0 ? 'sobrou ' : 'faltou ') + mil(Math.abs(sob)) + ' em relação à meta até o dia.</b></p><div class="cg-sf" style="--n:' + Math.max(neg, pos * .02).toFixed(0) + 'fr;--p:' + Math.max(pos, neg * .02).toFixed(0) + 'fr">' + ls.map(l => { const up = l[1] > 0, w = (Math.abs(l[1]) / (up ? Math.max(pos, neg * .02) : Math.max(neg, pos * .02)) * 100).toFixed(1); return '<div><span>' + esc(l[0]) + '</span><i>' + (up ? '' : '<em style="width:' + w + '%;background:' + COR.ab + '"></em>') + '</i><i>' + (up ? '<em style="width:' + w + '%;background:' + COR.ok + '"></em>' : '') + '</i><b>' + (up ? '+' : '−') + rs(Math.abs(l[1])) + '</b></div>'; }).join('') + '</div>' + (zerados.length ? '<p class="cg-lg">Exatamente na meta: ' + esc(zerados.join(', ')) + '.</p>' : '');
  }
  /* ritmo: quanto a média por dia útil mudou, do maior ganho à maior perda */
  function mudanca(linhas, na, nb) {
    if (!linhas.length) return '<p class="cg-vz">Falta o mês anterior.</p>';
    const ls = linhas.map(l => [l[0], l[1], l[2], l[2] - l[1]]).sort((a, b) => b[3] - a[3]), mx = Math.max(1, ...ls.map(l => Math.abs(l[3])));
    return '<div class="cg-sf cg-rt" style="--n:1fr;--p:1fr">' + ls.map(l => { const up = l[3] >= 0, w = (Math.abs(l[3]) / mx * 100).toFixed(1), barra = '<em style="width:' + w + '%;background:' + (up ? COR.ok : COR.ab) + '"></em>'; return '<div title="' + esc(l[0] + ': ' + brl(l[1]) + ' → ' + brl(l[2]) + ' por dia útil') + '"><span>' + esc(l[0]) + '<small>' + rs(l[1]) + ' → ' + rs(l[2]) + '</small></span><i>' + (up ? '' : barra) + '</i><i>' + (up ? barra : '') + '</i><b class="cg-' + (up ? 'ok' : 'ab') + '">' + (up ? '▲ +' : '▼ −') + rs(Math.abs(l[3])) + '</b></div>'; }).join('') + '</div><p class="cg-lg">Média por dia útil: ' + na + ' → ' + nb + '. Verde = passou a produzir mais por dia; vermelho = menos.</p>';
  }
  /* pontos: constância x resultado, com quadrantes */
  function pontos(es) {
    if (!es.length) return '<p class="cg-vz">Sem equipes.</p>';
    const W = 760, H = 340, x = v => 46 + Math.min(1, v) * 690, y = v => 14 + 290 * (1 - Math.min(2, v) / 2);
    let s = ''; for (const v of [0, .5, 1, 1.5, 2]) s += '<line class="cg-gl" x1="46" x2="736" y1="' + y(v) + '" y2="' + y(v) + '"/>' + txt(40, y(v) + 4, v * 100 + '%', 'cg-ey');
    for (const v of [0, .25, .5, .75, 1]) s += txt(x(v), 322, v * 100 + '%');
    s += '<line class="cg-meta" x1="46" x2="736" y1="' + y(1) + '" y2="' + y(1) + '"/><line class="cg-meta" x1="' + x(.8) + '" x2="' + x(.8) + '" y1="14" y2="304"/>' + txt(730, 26, 'constante e acima da meta', 'cg-ey') + txt(730, 298, 'constante, mas rende pouco', 'cg-ey') + txt(52, 26, 'rende muito em poucos dias', 'cg-ey', 'start') + txt(52, 298, 'falha e não bate a meta', 'cg-ey', 'start');
    s += es.map(e => { const c = e.util ? e.com / e.util : 0, q = e.re / e.m; return '<circle class="cg-pt" data-eq="' + esc(e.r) + '" cx="' + x(c).toFixed(1) + '" cy="' + y(q).toFixed(1) + '" r="5" fill="' + COR[tom(q)] + '"><title>' + esc(curto(e.r) + ' · ' + pct1(q) + ' da meta · produziu em ' + e.com + ' de ' + e.util + ' dias') + '</title></circle>'; }).join('');
    return svg(W, H + 8, s + txt(391, 340, 'dias com produção (dos dias com meta)'), 'Constância e atingimento de cada equipe') + [['constantes e acima da meta', 1, 1], ['constantes, mas rendem pouco', 1, 0], ['rendem muito em poucos dias', 0, 1], ['falham e não batem a meta', 0, 0]].map(([t, c, m]) => { const g = es.filter(e => (e.util ? e.com / e.util : 0) >= .8 === !!c && e.re >= e.m - .5 === !!m); return quem(g, t + ': ' + g.length + ' prefixos'); }).join('');
  }
  /* Pareto: poucas equipes explicam quanto do que falta? */
  function pareto(es) {
    const ls = es.filter(e => e.re < e.m - .5).map(e => [curto(e.r), e.m - e.re, e.r]).sort((a, b) => b[1] - a[1]); if (!ls.length) return '<p class="cg-vz">Nenhuma equipe abaixo da meta.</p>';
    const tot = ls.reduce((a, l) => a + l[1], 0), top = ls.slice(0, 20), W = 760, H = 300, cw = 690 / top.length, mx = top[0][1]; let ac = 0, linha = '';
    const bs = top.map((l, i) => { ac += l[1]; const x = 46 + i * cw, h = l[1] / mx * 190, py = 14 + 190 * (1 - ac / tot); linha += (i ? 'L' : 'M') + (x + cw / 2).toFixed(1) + ' ' + py.toFixed(1); return '<rect class="cg-pt" data-eq="' + esc(l[2]) + '" x="' + (x + cw * .15) + '" y="' + (204 - h) + '" width="' + cw * .7 + '" height="' + h + '" rx="2" fill="#c8102e"><title>' + esc(l[0] + ': faltam ' + brl(l[1])) + '</title></rect><text transform="translate(' + (x + cw / 2 + 4) + ' 216) rotate(-55)" class="cg-ex" style="text-anchor:end">' + esc(l[0]) + '</text>'; }).join('');
    return '<p class="cg-lg"><b>' + top.length + ' equipes somam ' + pct1(ac / tot) + ' de tudo o que falta (' + mil(ac) + ' de ' + mil(tot) + ').</b></p>' + svg(W, H, bs + '<path d="' + linha + '" fill="none" stroke="var(--fg)" stroke-width="2"/>' + txt(40, 18, '100%', 'cg-ey') + txt(40, 208, '0', 'cg-ey'), 'Pareto do que falta para a meta') + '<p class="cg-lg"><span><i style="background:#c8102e"></i>falta de cada equipe</span><span>linha: soma acumulada (%)</span></p>';
  }
  /* histograma: como as equipes se espalham */
  function histograma(es) {
    const F5 = [['<60%', 0, .6], ['60-70', .6, .7], ['70-80', .7, .8], ['80-90', .8, .9], ['90-100', .9, .99999], ['100-110', .99999, 1.1], ['110-120', 1.1, 1.2], ['120-140', 1.2, 1.4], ['>140%', 1.4, 1e9]];
    const n = F5.map(([, a, b]) => es.filter(e => { const q = e.re / e.m; return q >= a && q < b; }).length), mx = Math.max(1, ...n), W = 760, H = 256, cw = W / F5.length;
    return svg(W, H, F5.map((f, i) => { const h = n[i] / mx * 190; return '<rect x="' + (i * cw + 3) + '" y="' + (214 - h) + '" width="' + (cw - 6) + '" height="' + h + '" rx="3" fill="' + (f[1] >= .99 ? COR.ok : f[1] >= .9 ? COR.at : COR.ab) + '"><title>' + n[i] + ' equipes</title></rect>' + txt(i * cw + cw / 2, 208 - h, String(n[i])) + txt(i * cw + cw / 2, 232, f[0]) + txt(i * cw + cw / 2, 247, rs(es.filter(e => { const q = e.re / e.m; return q >= f[1] && q < f[2]; }).reduce((a, e) => a + e.re, 0)), 'cg-ey', 'middle'); }).join(''), 'Quantas equipes em cada faixa da meta') + '<p class="cg-lg">Em cima: quantidade de equipes. Embaixo: faixa da meta e quanto elas produziram.</p>' + F5.map(([t, a, b]) => { const g = es.filter(e => { const q = e.re / e.m; return q >= a && q < b; }); return quem(g, t + ' da meta: ' + g.length + ' prefixos'); }).join('');
  }
  /* um mini gráfico por tipo de equipe, todos na mesma escala */
  function minis(L, dias) {
    const tipos = [...new Set(L.map(l => l.q.te))].sort();
    return '<div class="cg-minis">' + tipos.map(t => { const v = dias.map(d => { let m = 0, r = 0; for (const l of L) if (l.q.te === t) for (const x of l.ds) if (x.d === d) { m += x.m; r += x.r; } return [m, r, d]; }).filter(z => z[0] > 0 && ![0, 6].includes(new Date(z[2] + 'T12:00:00Z').getUTCDay())); if (v.length < 2) return '';
      const x = i => 4 + i / (v.length - 1) * 192, y = q => 6 + 58 * (1 - Math.max(.4, Math.min(1.6, q)) / 1.2 + .4 / 1.2), tm = v.reduce((a, z) => a + z[0], 0), tr = v.reduce((a, z) => a + z[1], 0), u = v[v.length - 1];
      return '<figure><figcaption><b>' + esc(t) + '</b><b>' + rs(tr) + '</b></figcaption><figcaption>' + sinal(tr / tm) + '<small>dia ' + dm(v[0][2]) + ' a ' + dm(u[2]) + '</small></figcaption><svg viewBox="0 0 200 70" role="img" aria-label="' + esc(t + ', por dia útil') + '"><line class="cg-meta" x1="4" x2="196" y1="' + y(1) + '" y2="' + y(1) + '"/><path d="' + v.map((z, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(z[1] / z[0]).toFixed(1)).join('') + '" fill="none" stroke="' + COR[tom(tr / tm)] + '" stroke-width="2.5"/><circle cx="196" cy="' + y(u[1] / u[0]) + '" r="3.5" fill="' + COR[tom(u[1] / u[0])] + '"/></svg></figure>'; }).join('') + '</div><p class="cg-lg">Linha = % da meta em cada dia útil · tracejado = 100%.</p>';
  }

  /* ---------- estilo shadcn: área empilhada, meia-lua e radar ---------- */
  function areaDias(L, D, D0, simples) {
    const dias = D.filter(d => d <= D0); if (!dias.length) return '<p class="cg-vz">Sem dias.</p>';
    const ars = AREAS.filter(a => L.some(l => l.q.ar === a));
    const v = dias.map(d => { let m = 0, r = 0; const por = ars.map(() => 0); for (const l of L) for (const x of l.ds) if (x.d === d) { m += x.m; r += x.r; const k = ars.indexOf(l.q.ar); if (k >= 0) por[k] += x.r; } return { d, m, r, por }; });
    const mx = Math.max(1, ...v.map(z => Math.max(z.m, z.r))) * 1.08, W = 760, H = 286, cw = 744 / dias.length, y = n => 232 - n / mx * 190;
    let s = '';
    const sem = d => new Date(d + 'T12:00:00Z').getUTCDay(), SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const tipo = d => sem(d) === 0 ? 0 : sem(d) === 6 ? 6 : 1, antes = v.map((z, i) => v.slice(0, i).filter(a => tipo(a.d) === tipo(z.d)).pop());
    s += v.map((z, i) => { const x = 8 + i * cw, q = z.m ? z.r / z.m : null, fds = sem(z.d) % 6 === 0;
      const a = antes[i], dif = a ? z.r - a.r : 0, topo = z.m ? Math.min(y(z.r), y(z.m)) : y(z.r);
      const seta = !a || !dif ? '' : '<text x="' + (x + cw / 2) + '" y="' + (topo - 19) + '" class="cg-st ' + (dif > 0 ? 'sobe' : 'cai') + '">' + (dif > 0 ? '▲' : '▼') + '</text>';
      return (fds ? '<rect class="cg-fds" x="' + x + '" y="2" width="' + cw + '" height="274"/>' : '') + seta + '<rect x="' + (x + cw * .18) + '" y="' + y(z.r) + '" width="' + cw * .64 + '" height="' + (232 - y(z.r)) + '" rx="3" fill="' + (q == null ? '#8a7f82' : COR[tom(q)]) + '"/>' + (z.m ? '<line class="cg-mt" x1="' + (x + cw * .06) + '" x2="' + (x + cw * .94) + '" y1="' + y(z.m) + '" y2="' + y(z.m) + '"/>' : '') + txt(x + cw / 2, 252, z.d.slice(8)) + txt(x + cw / 2, 268, SEM[sem(z.d)], 'cg-dw') + (q == null ? '' : txt(x + cw / 2, Math.min(y(z.r), y(z.m)) - 6, (q < 0.99999 ? Math.floor(q * 100) : Math.round(q * 100)) + '%', 'cg-pc2')) +
        '<rect class="cg-hv" x="' + x + '" y="10" width="' + cw + '" height="222" data-tip="' + esc([dSem(z.d), 'Feito: ' + brl(z.r), 'Meta: ' + brl(z.m) + (q == null ? '' : ' (' + pct1(q) + ')')].concat(a && dif ? [(dif > 0 ? 'Subiu ' : 'Caiu ') + brl(Math.abs(dif)) + ' sobre ' + dSem(a.d)] : []).concat(ars.map((a, k) => AREA_NM[a] + ': ' + brl(z.por[k]))).join('|')) + '"/>'; }).join('');
    /* resumo do mês em cima das colunas */
    const ut = v.filter(z => sem(z.d) % 6 !== 0 && z.m > 0), com = v.filter(z => z.r > 0), dia = z => SEM[sem(z.d)] + ' ' + dm(z.d), saldo = v.reduce((a, z) => a + z.r - z.m, 0);
    const best = com.slice().sort((a, b) => b.r - a.r)[0], worst = ut.slice().sort((a, b) => a.r - b.r)[0];
    const k = (t, n, d, cls) => '<div class="' + (cls || '') + '"><small>' + t + '</small><strong>' + n + '</strong><span>' + d + '</span></div>';
    const resumo = '<div class="cg-rs">' + (ut.length ? k('Média por dia útil', mil(ut.reduce((a, z) => a + z.r, 0) / ut.length), 'meta ' + mil(ut.reduce((a, z) => a + z.m, 0) / ut.length)) : '') + (best ? k('Melhor dia', mil(best.r), dia(best)) : '') + (worst ? k('Pior dia útil', mil(worst.r), dia(worst) + ' · ' + pct1(worst.r / worst.m) + ' da meta') : '') + k('Saldo no mês', (saldo >= 0 ? '+ ' : '− ') + mil(Math.abs(saldo)), saldo >= 0 ? 'acima do previsto' : 'abaixo do previsto', saldo >= 0 ? 'ok' : 'ab') + '</div>';
    const linha = simples ? '<p class="cg-lg">' + (best ? '<span>Melhor dia: <b>' + mil(best.r) + '</b> (' + dia(best) + ')</span>' : '') + (worst ? '<span>Pior dia útil: <b>' + mil(worst.r) + '</b> (' + dia(worst) + ')</span>' : '') + (ut.length ? '<span>Média por dia útil: <b>' + mil(ut.reduce((a, z) => a + z.r, 0) / ut.length) + '</b></span>' : '') + '</p>' : '';
    return (simples ? linha : resumo) + svg(W, H, s, 'Produção de cada dia contra a meta do próprio dia') + '<p class="cg-lg"><span><i style="background:' + COR.ok + '"></i>bateu a meta</span><span><i style="background:' + COR.at + '"></i>perto</span><span><i style="background:' + COR.ab + '"></i>abaixo</span><span>▲ subiu · ▼ caiu (contra o dia anterior do mesmo tipo) · número = % da meta do dia · traço = meta · faixa cinza = fim de semana · toque para ver por área</span></p>';
  }
  function meiaLua(E) {
    const gs = agrupa(E, e => e.q.ar), meta = soma(E, 'mMes'), feito = soma(E, 're'); if (!meta) return '<p class="cg-vz">Sem meta.</p>';
    const tot = Math.max(meta, feito); let a = 0;
    const arco = gs.map((g, i) => { const f = g.re / tot * 50, s = '<circle class="cg-hv" cx="150" cy="150" r="110" fill="none" stroke="' + PAL[i % 3] + '" stroke-width="44" pathLength="100" stroke-dasharray="' + f.toFixed(2) + ' 100" stroke-dashoffset="' + (-a).toFixed(2) + '" transform="rotate(180 150 150)" data-tip="' + esc(AREA_NM[g.k] + '|' + brl(g.re)) + '"/>'; a += f; return s; }).join('');
    return '<div class="cg-meia"><svg viewBox="0 0 300 185" role="img" aria-label="Quanto da meta do mês já foi feito"><path d="M40 150A110 110 0 0 1 260 150" fill="none" stroke="var(--sunken)" stroke-width="44"/>' + arco + txt(150, 128, rs(feito), 'cg-ct') + txt(150, 148, pct1(feito / meta) + ' da meta do mês') + txt(150, 178, meta > feito ? 'falta ' + rs(meta - feito) : 'meta do mês batida') + '</svg></div><p class="cg-lg">' + gs.map((g, i) => '<span><i style="background:' + PAL[i % 3] + '"></i>' + AREA_NM[g.k] + ' ' + rs(g.re) + '</span>').join('') + '</p>';
  }
  function radar(E) {
    const gs = agrupa(E, e => e.q.b).sort((a, b) => b.re / b.m - a.re / a.m); if (!gs.length) return '<p class="cg-vz">Sem bases.</p>';
    const mx = Math.max(1.2, ...gs.map(g => g.re / g.m));
    return '<div class="cg-bs">' + gs.map(g => { const q = g.re / g.m; return '<div class="cg-hv2" data-fil="base" data-v="' + esc(g.k) + '" role="button" tabindex="0" data-tip="' + esc(g.k + '|' + brl(g.re) + ' de ' + brl(g.m) + '|' + pct1(q) + ' da meta') + '"><b>' + esc(g.k) + '</b><i><em style="width:' + (q / mx * 100).toFixed(1) + '%;background:' + COR[tom(q)] + '"></em><u style="left:' + (100 / mx).toFixed(1) + '%"></u></i><span><b>' + pct1(q) + '</b><small>' + rs(g.re) + '</small></span></div>'; }).join('') + '</div><p class="cg-lg">Traço = 100% da meta. Da melhor base para a mais fraca.</p>';
  }

  /* ---------- painéis visuais ---------- */
  /* placar: um anel por área e um grande para a CGB */
  function anel(rot, re, m, mm, extra, attr) {
    const p = div(re, m), c = { ok: '#3ddc62', at: '#ffb31a', ab: '#ff3b55' }[tom(p)], arco = v => (Math.min(1, v) * 100).toFixed(1) + ' 100';
    return '<figure class="cg-anel"' + (attr || '') + '><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(rot + ': ' + pct1(p) + ' da meta') + '"><circle cx="60" cy="60" r="50" class="cg-tr"/><circle cx="60" cy="60" r="50" pathLength="100" class="cg-ar" stroke="' + c + '" stroke-dasharray="' + arco(p) + '" transform="rotate(-90 60 60)"/>' + (p > 1 ? '<circle cx="60" cy="60" r="38" pathLength="100" class="cg-ar cg-ex2" stroke="#fff" stroke-dasharray="' + arco(p - 1) + '" transform="rotate(-90 60 60)"/>' : '') + '<text x="60" y="60" class="cg-an">' + esc(rs(re)) + '</text><text x="60" y="78" class="cg-an2">' + Math.round(p * 100) + '% da meta</text></svg><figcaption><b>' + esc(rot) + '</b><span>' + mil(re) + ' de ' + mil(m) + '</span><span>falta no mês: ' + mil(Math.max(0, mm - re)) + '</span>' + (extra ? '<span>' + extra + '</span>' : '') + '</figcaption></figure>';
  }
  function placar(E) {
    const t = e => ({ re: soma(e, 're'), m: soma(e, 'm'), mm: soma(e, 'mMes'), n: e.filter(x => x.m > 0).length, ok: e.filter(x => x.m > 0 && x.re >= x.m - .5).length }), g = t(E);
    return '<section class="cg-placar cg-2"><!--topo-->' + anel('CGB', g.re, g.m, g.mm, g.ok + ' de ' + g.n + ' equipes na meta') + AREAS.map(a => { const x = t(E.filter(e => e.q.ar === a)); return x.m ? anel(AREA_NM[a], x.re, x.m, x.mm, x.ok + ' de ' + x.n + ' equipes na meta') : ''; }).join('') + '</section>';
  }
  /* parede: cada equipe é um quadrado; a cor diz como está */
  const calor = q => q >= 1.2 ? '#00893a' : q >= .99999 ? '#12c25a' : q >= .9 ? '#ffb800' : q >= .7 ? '#ff6a00' : '#f4002f';
  /* parede: escolhe a área e a situação; abre em quem está abaixo da meta, do maior valor que falta para o menor */
  let parA = '', parS = 'ab';
  function parede(E, L, corte) {
    const linhas = new Map((L || []).map(l => [l.q.r, l]));
    const com = E.filter(e => e.m > 0), falta = e => Math.max(0, e.m - e.re), ok = e => e.re >= e.m - .5;
    const ars = AREAS.filter(a => com.some(e => e.q.ar === a)); if (!ars.includes(parA)) parA = '';
    const bt = (k, v, t, on) => '<button type="button" ' + k + '="' + esc(v) + '" aria-pressed="' + on + '">' + t + '</button>';
    const grade = (a, s) => { const es = com.filter(e => (!a || e.q.ar === a) && ok(e) === (s === 'ok')); if (!es.length) return '<p>Nenhuma equipe ' + (s === 'ok' ? 'na meta' : 'abaixo da meta') + ' aqui.</p>';
      const soma = x => x.reduce((t, e) => t + (s === 'ok' ? e.re - e.m : falta(e)), 0), bs = [...new Set(es.map(e => e.q.b))].sort((x, y) => soma(es.filter(e => e.q.b === y)) - soma(es.filter(e => e.q.b === x)));
      return bs.map(b => { const x = es.filter(e => e.q.b === b).sort((m, n) => s === 'ok' ? n.re / n.m - m.re / m.m : falta(n) - falta(m));
        return '<div class="cg-pb"><h5>' + esc(b) + ' <small>' + x.length + (s === 'ok' ? ' na meta · sobram ' : ' abaixo · faltam ') + '<b>' + mil(soma(x)) + '</b></small></h5><div>' + x.map(e => { const q = e.re / e.m;
          /* pista até a meta; tocando, abre o calor de cada dia do mês */
          const l = linhas.get(e.r), dias = l ? l.ds.filter(d => d.d <= corte) : [], pos = Math.min(100, q / 1.3 * 100).toFixed(1), pc = (q < 0.99999 ? Math.floor(q * 100) : Math.round(q * 100)) + '%', bons = dias.filter(d => d.m && d.r >= d.m - .5).length, uteis = dias.filter(d => d.m).length;
          return '<details class="cg-pc" data-nm="' + esc(curto(e.r).toLowerCase()) + '" style="--c:' + calor(q) + '"><summary><span class="cg-enm"><b>' + esc(curto(e.r)) + '</b><em>' + esc(e.q.te) + '</em></span><i class="cg-pista"><u style="width:' + pos + '%"></u><s></s><em style="left:' + pos + '%"></em></i><strong>' + pc + '</strong><span class="cg-efa">' + (s === 'ok' ? 'sobram ' + mil(e.re - e.m) : 'faltam ' + mil(falta(e))) + '</span></summary>' +
            '<div class="cg-calor"><p>' + mil(e.re) + ' de ' + mil(e.m) + ' · bateu a meta em <b>' + bons + ' de ' + uteis + '</b> dias</p><div>' + dias.map(d => { const z = d.m ? d.r / d.m : null; return '<button type="button" data-eq="' + esc(e.r) + '" data-dia="' + esc(d.d) + '" class="' + (z == null ? 'vz' : '') + '"' + (z == null ? '' : ' style="background:' + calor(z) + ';color:' + (z >= .9 && z < 1 ? '#1d1416' : '#fff') + '"') + ' title="' + esc(dSem(d.d) + ' · ' + brl(d.r) + ' de ' + brl(d.m)) + '"><small>' + d.d.slice(8) + '</small>' + (d.r ? esc(rs(d.r)) : '–') + '</button>'; }).join('') + '</div><p>Toque num dia para ver os horários e as atividades daquele dia.</p><button type="button" class="cg-ger" data-eq="' + esc(e.r) + '" data-dia="geral">Detalhes gerais</button></div></details>'; }).join('') + '</div></div>'; }).join(''); };
    const op = [''].concat(ars), n = (a, s) => com.filter(e => (!a || e.q.ar === a) && ok(e) === (s === 'ok')).length;
    const piores = com.filter(e => !ok(e)).sort((a, b) => falta(b) - falta(a)).slice(0, 3), total = com.reduce((t, e) => t + falta(e), 0);
    const topo = piores.length ? '<div class="cg-cob"><div><small>Falta nas equipes abaixo</small><strong>' + mil(total) + '</strong></div>' + piores.map((e, i) => '<button type="button" data-eq="' + esc(e.r) + '"><small>Cobrar ' + (i + 1) + 'º</small><strong>' + esc(curto(e.r)) + '</strong><span>faltam ' + mil(falta(e)) + '</span></button>').join('') + '</div>' : '';
    return '<div class="cg-par">' + topo + '<input type="search" class="cg-bsc" placeholder="Buscar prefixo…" aria-label="Buscar prefixo">' + '<div class="cg-abas" role="group" aria-label="Área">' + op.map(a => bt('data-para', a, a ? esc(AREA_NM[a]) : 'Todas', a === parA)).join('') + '</div>' +
      op.map(a => '<div data-parv="' + esc(a) + '"' + (a === parA ? '' : ' hidden') + '><div class="cg-abas" role="group" aria-label="Situação">' + [['ab', 'Abaixo da meta'], ['ok', 'Na meta']].map(([s, t]) => bt('data-pars', s, t + ' · ' + n(a, s), s === parS)).join('') + '</div>' +
        ['ab', 'ok'].map(s => '<div data-parg="' + s + '"' + (s === parS ? '' : ' hidden') + '>' + grade(a, s) + '</div>').join('') + '</div>').join('') +
      '</div><p class="cg-lg">' + [['120% ou mais', 1.3], ['bateu a meta', 1], ['90 a 99%', .95], ['70 a 89%', .8], ['abaixo de 70%', .5]].map(([t, q]) => '<span><i style="background:' + calor(q) + '"></i>' + t + '</span>').join('') + '<span>cor = % da meta · toque na equipe para abrir o dia</span></p>';
  }
  document.addEventListener('input', ev => {
    const i = ev.target.closest && ev.target.closest('#prdGPag .cg-bsc'); if (!i) return; const t = i.value.trim().toLowerCase();
    i.closest('.cg-par').querySelectorAll('.cg-pb').forEach(b => { let n = 0; b.querySelectorAll('.cg-pc').forEach(x => { x.hidden = !!t && !x.dataset.nm.includes(t); if (!x.hidden) n++; }); b.hidden = !n; });
  });
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('#prdGPag [data-para]'), s = ev.target.closest && ev.target.closest('#prdGPag [data-pars]'); if (!a && !s) return;
    if (a) parA = a.dataset.para; else parS = s.dataset.pars; const cx = (a || s).closest('.cg-par');
    cx.querySelectorAll('[data-para]').forEach(x => x.setAttribute('aria-pressed', x.dataset.para === parA)); cx.querySelectorAll('[data-pars]').forEach(x => x.setAttribute('aria-pressed', x.dataset.pars === parS));
    cx.querySelectorAll('[data-parv]').forEach(x => x.hidden = x.dataset.parv !== parA); cx.querySelectorAll('[data-parg]').forEach(x => x.hidden = x.dataset.parg !== parS);
  });
  /* calendário: o mês inteiro, cada dia colorido pelo resultado */
  /* o mesmo calendário para a CGB e para cada área, trocado por botões */
  let calA = '';
  function calendarios(L, D, D0, porDia) {
    const ars = AREAS.filter(a => L.some(l => l.q.ar === a));
    if (ars.length < 2) return calendario(D, D0, porDia);
    if (!ars.includes(calA)) calA = '';
    const de = a => D.map(d => { let m = 0, r = 0; for (const l of L) if (l.q.ar === a) for (const x of l.ds) if (x.d === d) { m += x.m; r += x.r; } return [m, r]; });
    const op = [['', 'Todas']].concat(ars.map(a => [a, AREA_NM[a]]));
    return '<div class="cg-abas" role="group" aria-label="Área do calendário">' + op.map(([a, n]) => '<button type="button" data-cal="' + esc(a) + '" aria-pressed="' + (a === calA) + '">' + esc(n) + '</button>').join('') + '</div>' +
      op.map(([a]) => '<div data-calv="' + esc(a) + '"' + (a === calA ? '' : ' hidden') + '>' + calendario(D, D0, a ? de(a) : porDia) + '</div>').join('');
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('#prdGPag [data-cal]'); if (!b) return;
    calA = b.dataset.cal; const cx = b.closest('.cg-bx');
    cx.querySelectorAll('[data-cal]').forEach(x => x.setAttribute('aria-pressed', x === b)); cx.querySelectorAll('[data-calv]').forEach(x => x.hidden = x.dataset.calv !== calA);
  });
  /* um gráfico completo só, com um botão para cada tipo de equipe */
  let tipoA = '';
  function porTipoEq(L, D, D0) {
    const tps = AREAS.flatMap(a => [...new Set(L.filter(l => l.q.ar === a).map(l => l.q.te))].sort()); if (!tps.length) return '';
    if (!tps.includes(tipoA)) tipoA = tps[0];
    const um = t => { const ls = L.filter(l => l.q.te === t); let m = 0, r = 0, n = 0, ok = 0; for (const l of ls) { let a = 0, b = 0; for (const x of l.ds) if (x.d <= D0) { a += x.m; b += x.r; } m += a; r += b; if (a > 0) { n++; if (b >= a - .5) ok++; } }
      const k = (nm, v) => '<span><small>' + nm + '</small>' + v + '</span>';
      return '<div class="cg-tn">' + k('Atingimento', m ? sinal(r / m) : '<b>—</b>') + k('Realizado', '<b>' + mil(r) + '</b>') + k('Meta até o dia', '<b>' + mil(m) + '</b>') + k(r >= m ? 'Sobrou' : 'Faltou', '<b>' + mil(Math.abs(r - m)) + '</b>') + k('Equipes na meta', '<b>' + ok + ' de ' + n + '</b>') + '</div>' + areaDias(ls, D, D0, 1).replace('toque para ver por área', 'toque na coluna para ver os valores'); };
    return '<div class="cg-abas cg-abt" role="group" aria-label="Tipo de equipe">' + tps.map(t => '<button type="button" data-tpe="' + esc(t) + '" aria-pressed="' + (t === tipoA) + '">' + esc(t) + '</button>').join('') + '</div>' + tps.map(t => '<div data-tpv="' + esc(t) + '"' + (t === tipoA ? '' : ' hidden') + '>' + um(t) + '</div>').join('');
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('#prdGPag [data-tpe]'); if (!b) return;
    tipoA = b.dataset.tpe; const cx = b.closest('.cg-bx');
    cx.querySelectorAll('[data-tpe]').forEach(x => x.setAttribute('aria-pressed', x === b)); cx.querySelectorAll('[data-tpv]').forEach(x => x.hidden = x.dataset.tpv !== tipoA);
  });
  function calendario(D, D0, porDia) {
    const ini = new Date(D[0] + 'T12:00:00Z').getUTCDay(), vazios = (ini + 6) % 7;
    return '<div class="cg-cal">' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(d => '<b>' + d + '</b>').join('') + '<i></i>'.repeat(vazios) + D.map((d, i) => { const [m, r] = porDia[i], passou = d <= D0, q = m ? r / m : null;
      return '<div class="cg-dia' + (passou ? '' : ' cg-fut') + '"' + (passou && q != null ? ' style="background:' + calor(q) + ';color:' + (q >= .9 && q < 1 ? '#1d1416' : '#fff') + '"' : '') + ' title="' + esc(dSem(d) + (passou ? ' · ' + brl(r) + ' de ' + brl(m) : ' · meta ' + brl(m))) + '"><em>' + d.slice(8) + '</em><strong>' + (passou ? (r ? rs(r) : '–') : (m ? rs(m) : '–')) + '</strong><small>' + (passou ? (q != null ? (q < 0.99999 ? Math.floor(q * 100) : Math.round(q * 100)) + '%' : 'sem meta') : 'meta') + '</small></div>'; }).join('') + '</div><p class="cg-lg">' + [['120% ou mais', 1.3], ['bateu a meta', 1], ['90 a 99%', .95], ['70 a 89%', .8], ['abaixo de 70%', .5]].map(([t, q]) => '<span><i style="background:' + calor(q) + '"></i>' + t + '</span>').join('') + '<span>apagado = dia que ainda vem (mostra a meta)</span></p>';
  }
  /* pódio */
  function podio(es, rot, fmt) {
    if (es.length < 3) return '';
    return '<div class="cg-pod">' + [[1, '2º'], [0, '1º'], [2, '3º']].map(([i, n]) => '<button type="button" class="cg-p' + i + '" data-eq="' + esc(es[i].r) + '"><strong>' + esc(curto(es[i].r)) + '</strong><span>' + fmt(es[i]) + '</span><small>' + esc(es[i].q.te + ' · ' + es[i].q.b) + '</small><i>' + n + '</i></button>').join('') + '</div>';
  }

  /* ---------- Destaques e avisos ---------- */
  function destaques(R) {
    const E = G.porEquipe(R), comp = E.filter(e => e.m > 0 && e.q.tp !== 'DISP' && e.util >= 3), pc = e => e.re / e.m, med = e => e.com ? e.re / e.com : 0;
    const lista = (ls, f, n) => ls.length ? '<div class="cg-ls">' + ls.slice(0, n || 10).map((e, i) => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + (i + 1) + 'º ' + esc(curto(e.r)) + '</b><span>' + esc(e.q.te + ' · ' + e.q.b) + '</span><b>' + f(e) + '</b></button>').join('') + '</div>' : '<p class="cg-vz">Sem equipes.</p>';
    const top = comp.slice().sort((a, b) => pc(b) - pc(a)), pior = top.slice().reverse(), vol = comp.slice().sort((a, b) => b.re - a.re), media = comp.slice().sort((a, b) => med(b) - med(a));
    const ars = agrupa(E, e => e.q.ar).sort((a, b) => div(b.re, b.m) - div(a.re, a.m)), bs = agrupa(E, e => e.q.b).sort((a, b) => div(b.re, b.m) - div(a.re, a.m));
    const kp = (t, e, v) => e ? '<button type="button" class="cg-kp" data-eq="' + esc(e.r) + '"><small>' + t + '</small><strong>' + esc(curto(e.r)) + '</strong><span>' + v + '</span></button>' : '';
    const sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal);
    const devem = E.filter(e => e.m > 0 && e.re < e.m - .5), tot = devem.reduce((a, e) => a + e.m - e.re, 0), maiores = devem.slice().sort((a, b) => (b.m - b.re) - (a.m - a.re)).slice(0, 3);
    const frase = devem.length ? '<p class="cg-fr cg-b-at"><b>' + devem.length + ' equipes</b> abaixo da meta somam <b>' + mil(tot) + '</b> de falta. Cobrar primeiro: <b>' + maiores.map(e => esc(curto(e.r))).join(', ') + '</b>.</p>' : '<p class="cg-fr cg-b-ok">Todas as equipes estão na meta.</p>';
    return frase + '<div class="cg-kps cg-4">' + kp('Melhor atingimento', top[0], top[0] ? mil(top[0].re) + ' · ' + pct1(pc(top[0])) + ' da meta' : '') + kp('Maior produção', vol[0], vol[0] ? mil(vol[0].re) : '') + kp('Maior média por dia', media[0], media[0] ? mil(med(media[0])) + ' por dia' : '') + kp('Mais distante da meta', pior[0], pior[0] ? 'faltam ' + mil(pior[0].m - pior[0].re) + ' · ' + pct1(pc(pior[0])) : '') + '</div><div class="cg-grid">' + box('Pódio do mês', 'Quem mais passou da meta', podio(top, 'meta', e => mil(e.re) + '<small>' + pct1(pc(e)) + ' da meta</small>'), 1) + box('Pódio de produção', 'Quem mais produziu em valor', podio(vol, 'valor', e => mil(e.re)), 1) +
      box('Constância × resultado', 'Cada ponto é uma equipe; toque para abrir', pontos(comp), 1) +
      box('Onde está o que falta', 'As 20 maiores faltas e quanto elas somam', pareto(comp), 1) +
      box('Como as equipes se espalham', 'Faixas da meta até o dia', histograma(comp), 1) +
      box('10 melhores', 'Pelo % da meta até o dia', lista(top, e => rs(e.re) + ' · ' + pct1(pc(e)))) + box('10 piores', 'Toque para ver o dia a dia', lista(pior, e => rs(e.re) + ' · ' + pct1(pc(e)))) +
      box('Quem mais produziu', 'Valor realizado no mês', lista(vol, e => mil(e.re))) + box('Maior média por dia', 'Só dias em que houve produção', lista(media, e => mil(med(e)))) +
      AREAS.map(ar => box('Melhores: ' + AREA_NM[ar], 'Pelo % da meta', lista(top.filter(e => e.q.ar === ar), e => rs(e.re) + ' · ' + pct1(pc(e)), 5)) ).join('') +
      box('Ranking das áreas', '', ars.map(g => bala(AREA_NM[g.k], div(g.re, g.m), mil(g.re) + ' de ' + mil(g.m))).join('')) + box('Ranking das bases', '', bs.map(g => bala(esc(g.k), div(g.re, g.m), mil(g.re) + ' de ' + mil(g.m))).join('')) +
      box('Aviso: trabalhou e não apontou', 'GOMAN: aparece no SIGA e não tem valor na planilha', lista(sa, e => e.semApont.length + ' dia(s)', 8)) + box('Aviso: meta sem sinal da equipe', 'Sem SIGA e sem produção: conferir se era folga', lista(ss, e => e.semSinal + ' dia(s)', 8)) +
      '</div><p class="cg-lg">Equipes de disponibilidade e com menos de 3 dias de meta ficam fora dos rankings.</p>';
  }

  function ritmo(R, dias) {
    const ant = G.mesAnterior(F.mes); if (!ant || !G.temMes(ant)) return mudanca([]);
    const A = G.linhasDo(ant, false), du = ds => ds.reduce((a, d) => a + duCal(d), 0), soDe = (LL, t, f) => { let r = 0; for (const l of LL) if (l.q.te === t) for (const x of l.ds) if (f(x.d)) r += x.r; return r; };
    const da = du(A.D), db = du(dias), D0 = R.D0; if (!da || !db) return mudanca([]);
    return mudanca([...new Set(R.L.map(l => l.q.te))].filter(t => t !== 'PODA').map(t => [t, soDe(A.L, t, () => true) / da, soDe(R.L, t, d => d <= D0) / db]).filter(l => l[1] && l[2]), G.mesTxt(ant), G.mesTxt(F.mes));
  }

  function painel(R) {
    const E = G.porEquipe(R), D0 = R.D0, L = R.L, D = R.D;
    if (!L.length) return '<div class="dcard"><p>Nenhuma equipe com essa escolha.</p></div>';
    const m = soma(E, 'm'), re = soma(E, 're'), mm = soma(E, 'mMes'), p = div(re, m), resta = D.filter(d => d > D0).reduce((a, d) => a + duCal(d), 0), falta = Math.max(0, mm - re);
    const dias0 = D.filter(d => d <= D0), porDia = D.map(d => { let mt = 0, r = 0; for (const l of L) for (const x of l.ds) if (x.d === d) { mt += x.m; r += x.r; } return [mt, r]; });
    const comM = E.filter(e => e.m > 0), ok = comM.filter(e => e.re >= e.m - 0.5).length;
    const kpi = (t, v, d, cls) => '<div class="cg-kp ' + (cls || '') + '"><small>' + t + '</small><strong>' + v + '</strong><span>' + d + '</span></div>';
    const frase = '<p class="cg-fr cg-b-' + tom(p) + '">' + (p >= 0.99999 ? 'Na meta: ' : 'Abaixo da meta: ') + '<b>' + pct1(p) + '</b> do previsto até ' + dSem(D0) + (mm ? ' (<b>' + pct1(re / mm) + '</b> do mês inteiro)' : '') + (falta && resta ? '. Para fechar o mês faltam <b>' + mil(falta) + '</b>, ou <b>' + mil(falta / resta) + ' por dia útil</b>.' : '. A meta do mês já foi alcançada.') + '</p>';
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
    const dist = '<div class="cg-dist">' + faixas.filter(f => f.es.length).map(f => '<i style="flex:' + f.es.length + ';background:' + f.c + '" title="' + f.t + ': ' + f.es.length + ' equipes"></i>').join('') + '</div><div class="cg-kps cg-4">' + faixas.map(f => '<div class="cg-kp" style="border-top:4px solid ' + f.c + '"><small>' + f.t + '</small><strong>' + f.es.length + '</strong><span>equipes · ' + mil(soma(f.es, 're')) + '</span></div>').join('') + '</div>' + faixas.map(f => quem(f.es, f.t + ': ' + f.es.length + ' prefixos')).join('');
    /* mapa base × dia */
    const bases = [...new Set(L.map(l => l.q.b))].filter(Boolean).sort(), dias = D.filter(d => d <= D0);
    const mapa = '<div class="cg-mapa"><table class="bk-t"><thead><tr><th>Base</th>' + dias.map(d => '<th>' + d.slice(8) + '</th>').join('') + '</tr></thead><tbody>' + bases.map(b => '<tr><th>' + esc(b) + '</th>' + dias.map(d => { let mt = 0, r = 0; for (const l of L) if (l.q.b === b) for (const x of l.ds) if (x.d === d) { mt += x.m; r += x.r; } const q = div(r, mt); return mt ? '<td class="cg-c-' + tom(q) + '" title="' + esc(b + ' · ' + dSem(d) + ' · ' + brl(r) + ' de ' + brl(mt) + ' · ' + pct1(q)) + '">' + esc(rs(r).replace('R$ ', '')) + '</td>' : '<td title="' + esc(b + ' · ' + dSem(d) + ' · sem meta') + '">·</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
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
    const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
    const uteis = dias0.filter(util), bateu = uteis.filter(d => { const z = porDia[D.indexOf(d)]; return z[1] >= z[0] - .5; }).length;
    const basesAb = grupo(e => e.q.b).filter(g => g.re < g.m - .5).map(g => g.k);
    const tDias = uteis.length ? bateu + ' de ' + uteis.length + ' dias úteis bateram a meta' : 'Cada dia contra a meta';
    const tBases = !basesAb.length ? 'Todas as bases estão na meta' : lista(basesAb) + (basesAb.length > 1 ? ' estão' : ' está') + ' abaixo da meta';
    const tMes = mm ? pct1(re / mm) + ' da meta do mês já foi feita' : 'Meta do mês';
    const porTipo = agrupa(E, e => e.q.te), pior = porTipo.filter(g => g.re < g.m - .5).sort((a, b) => (a.re - a.m) - (b.re - b.m)).slice(0, 3).map(g => g.k);
    const tSobra = pior.length ? lista(pior) + (pior.length > 1 ? ' são os que mais devem' : ' é o que mais deve') : 'Todos os tipos de equipe estão na meta';
    const abaixo = comM.filter(e => e.re < e.m - 0.5).sort((a, b) => (a.re - a.m) - (b.re - b.m));
    const chamar = (ls, f) => ls.length ? '<div class="cg-ls">' + ls.slice(0, 8).map(e => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + esc(curto(e.r)) + '</b><span>' + f(e) + '</span></button>').join('') + '</div>' : '<p class="cg-vz">Nada a cobrar.</p>';
    const sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal);
    return '<div class="cg-grid">' + placar(E).replace('<!--topo-->', '<header class="cg-ph cg-b-' + tom(p) + '">' + frase.replace(/^<p[^>]*>|<\/p>$/g, '') + '<small>Meta do mês <b>' + mil(mm) + '</b> · ' + (re >= m ? 'sobram ' : 'faltam ') + '<b>' + mil(Math.abs(re - m)) + '</b> sobre o previsto até o dia</small></header>') + box(tDias, 'Coluna = produção do dia; traço = meta do próprio dia', areaDias(L, D, D0), 1) + box(tMes, 'Quanto cada área já fez e quanto falta', meiaLua(E)) + box(tBases, '% da meta até o dia · toque para ver só a base', radar(E)) + box('O mês num olhar', 'Cada quadro é um dia', calendarios(L, D, D0, porDia), 1) + cartoesArea(E) +
      box(tSobra, 'Quanto cada tipo de equipe sobrou (verde) ou faltou (vermelho) até o dia', cascata(porTipo)) + box('Por coordenador', 'Toque para ver só a carteira dele', balas(grupo(e => e.q.co), k => k, 'co')) +
      box('Tendência de cada tipo de equipe', 'Escolha o tipo: produção de cada dia contra a meta', porTipoEq(L, D, D0), 1) +
      box('Quem acelerou e quem caiu', 'Média por dia útil de cada tipo de equipe, contra o mês anterior (sem poda)', ritmo(R, dias), 1) +
      box('Acumulado do mês', 'Onde estamos e onde vamos fechar', curva(D, D0, porDia.map(x => x[0]), porDia.map(x => x[1])), 1) + dia +
      box('Base × dia', 'Número = R$ produzido no dia · verde bateu a meta, amarelo perto, vermelho longe', mapa, 1) +
      box('Mês anterior × este mês', 'Comparação justa, pela média por dia útil', mensal, 1) +
      box('O que mais rendeu no mês (GOMAN)', 'Serviços por valor apontado', barras(mes.slice(0, 10), x => mil(x[1]))) +
      box('O que mais se fez no mês (GOMAN)', 'Serviços por quantidade', barras(mes.slice().sort((a, b) => b[2] - a[2]).slice(0, 10).map(x => [x[0], x[2]]), x => x[1].toLocaleString('pt-BR', { maximumFractionDigits: 0 }))) +
      '</div>';
  }

  /* ---------- Equipes: um cartão por equipe, com o risquinho dos últimos dias ---------- */
  function dica(ev) {
    let t = document.getElementById('cgTip'); const a = ev.target.closest && ev.target.closest('[data-tip]');
    if (!a) { if (t) t.hidden = true; return; }
    if (!t) { t = document.createElement('div'); t.id = 'cgTip'; document.body.appendChild(t); }
    const l = a.getAttribute('data-tip').split('|'); t.innerHTML = '<b>' + esc(l[0]) + '</b>' + l.slice(1).map(esc).join('<br>'); t.hidden = false;
    t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, ev.clientX + 14)) + 'px'; t.style.top = Math.max(8, ev.clientY - t.offsetHeight - 12) + 'px';
  }
  document.addEventListener('mousemove', dica); addEventListener('scroll', () => { const t = document.getElementById('cgTip'); if (t) t.hidden = true; }, true);

  function equipes(R) {
    const D0 = R.D0, de = F.de && F.de <= D0 ? F.de : '', Rp = de ? Object.assign({}, R, { L: R.L.map(l => Object.assign({}, l, { ds: l.ds.filter(x => x.d >= de) })) }) : R, E = G.porEquipe(Rp);
    const ls = E.filter(e => e.m > 0 || e.re > 0).sort((a, b) => div(a.re, a.m || 1) - div(b.re, b.m || 1));
    const comM = E.filter(e => e.m > 0), bat = comM.filter(e => e.re >= e.m - .5).length;
    return '<p class="cg-fr cg-b-' + tom(div(bat, comM.length) >= .5 ? 1 : .9) + '"><b>' + bat + ' de ' + comM.length + '</b> equipes bateram a meta até ' + dSem(D0) + '; <b>' + (comM.length - bat) + '</b> estão abaixo.</p><p class="cg-lg">Período: <b>' + dSem(de || R.D[0]) + '</b> até <b>' + dSem(D0) + '</b></p><div class="cg-bar"><button type="button" class="btn sm" data-pg="xlsx">Baixar em Excel</button><span>' + ls.length + ' equipes no período</span></div>' + box('Parede das equipes', 'Todas de uma vez, por área e base, da melhor para a pior', parede(E, R.L, D0), 1);
  }

  /* ---------- ficha da equipe ---------- */
  let dlg = null;
  /* horários de cada atividade do dia, direto do banco do SIGA (mesma fonte da Produção do dia) */
  let vigia;
  async function horarios(b) {

    const cx = b.nextElementSibling; cx.hidden = false; b.hidden = true;
    if (cx.dataset.ok) return; cx.textContent = 'Carregando os horários…';
    let A; try { A = await window.FAROL_EXT.atividades(b.dataset.r, b.dataset.hr); } catch (e) { cx.textContent = 'Não consegui ler o SIGA agora.'; b.hidden = false; return; }
    cx.dataset.ok = 1;
    if (!A.length) { const q = window.CGB.atual(b.dataset.r), s = (q && q.q.prod && q.q.prod.s && q.q.prod.s[b.dataset.hr.slice(8)]) || []; cx.innerHTML = '<p>Este dia não tem atividades dessa equipe no banco do SIGA.</p>' + (s.length ? '<ul>' + s.map(z => '<li>' + esc(z[0]) + ' <small>' + z[1].toLocaleString('pt-BR') + ' un · ' + brl(z[2]) + '</small></li>').join('') + '</ul>' : ''); return; }
    const hm = t => t == null ? '–' : String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), tempo = n => n >= 60 ? Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + String(n % 60).padStart(2, '0') : '') : n + ' min';
    /* GSTC: valor de cada atividade, pela mesma regra de preços da Produção do dia */
    const gstc = b.dataset.ar === 'GSTC', fis = b.dataset.ar === 'FISCALIZACAO' || b.dataset.ar === 'FISCALIZAÇÃO';
    let P = []; if (gstc) try { P = await window.FAROL_EXT.precos(b.dataset.r, b.dataset.hr); } catch (e) { P = []; }
    const chave = (ini, os) => ini + '|' + (os || ''), valor = new Map(P.map(x => [chave(x.ini, x.os), x]));
    const min = t => { const m = String(t || '').match(/^(\d+):(\d\d)/); return m ? +m[1] * 60 + +m[2] : 0; };
    let fimAnt = null, parado = 0, desl = 0, acum = 0, comValor = 0, feitas = 0, naoFeitas = 0, linhas = '';
    const inis = A.map(x => x.ini).filter(v => v != null), fins = A.map(x => x.fim == null ? null : x.fim < x.ini ? x.fim + 1440 : x.fim).filter(v => v != null);
    const dado = (t, v, cls) => v ? '<span class="' + (cls || '') + '"><small>' + t + '</small>' + v + '</span>' : '';
    for (const x of A) {
      let antes = 0; if (fimAnt != null && x.ini != null && x.ini - fimAnt >= 15) { antes = x.ini - fimAnt; parado += antes; linhas += '<li class="par">Sem atividade registrada · ' + tempo(antes) + '</li>'; }
      const st = String(x.st || '').toLowerCase(), nc = /cancel|não conclu/.test(st), fim = x.fim == null ? null : x.fim < x.ini ? x.fim + 1440 : x.fim, pr = valor.get(chave(x.ini, x.os)), v = pr ? pr.v || 0 : 0;
      const cls = nc ? 'ab' : st === 'concluído' ? (gstc && pr && !pr.nao && !v ? 'at' : 'ok') : 'at', sit = nc ? 'Não concluída' : st === 'concluído' ? (gstc && pr && !pr.nao && !v ? 'Sem valor' : 'Concluída') : x.st || 'Sem situação';
      if (nc) naoFeitas++; else if (st === 'concluído') feitas++; desl += min(x.desl); acum += v; if (v > 0) comValor++;
      linhas += '<li class="' + cls + '"><time>' + hm(x.ini) + '<small>' + hm(x.fim) + '</small></time><div><p><b>' + esc(x.tipo || 'Sem tipo') + '</b><i>' + esc(sit) + '</i></p><div class="cg-dd">' +
        dado('Duração', fim == null || x.ini == null ? '' : tempo(fim - x.ini)) + dado('Deslocamento', min(x.desl) ? tempo(min(x.desl)) : '') + dado(gstc ? 'Ordem de serviço' : 'Ordem / nota', esc(x.os)) +
        dado('Local', [x.end, x.bai, x.cid].filter(Boolean).map(esc).join(' · ')) + dado('Conclusão', esc(x.conc)) + (gstc && pr && !pr.nao ? dado('Valor', brl(v), 'vl') + dado('Acumulado', brl(acum), 'vl') : '') +
        dado('Justificativa', pr && pr.just ? esc(pr.just) : '') + dado('Observação', esc(x.obs)) + '</div></div></li>';
      if (fim != null) fimAnt = Math.max(fimAnt || 0, fim);
    }
    const k = (t, v) => '<div><small>' + t + '</small><b>' + v + '</b></div>', meta = +b.dataset.m, real = +b.dataset.v;
    const L = window.CGB.atual && window.CGB.atual(b.dataset.r), disp = L && L.q.tp === 'DISP', dd = b.dataset.hr.slice(8), sv = (L && L.q.prod && L.q.prod.s && L.q.prod.s[dd]) || [];
    const porTipo = new Map(); for (const x of A) { const t = x.tipo || 'Sem tipo', o = porTipo.get(t) || porTipo.set(t, { n: 0, t: 0, v: 0, nc: 0 }).get(t), fim = x.fim == null || x.ini == null ? 0 : (x.fim < x.ini ? x.fim + 1440 : x.fim) - x.ini, pr = valor.get(chave(x.ini, x.os)); o.n++; o.t += fim; o.v += pr ? pr.v || 0 : 0; if (/cancel|não conclu/.test(String(x.st || '').toLowerCase())) o.nc++; }
    const tab = (tit, cab, ls) => '<h6 class="cg-sub">' + tit + '</h6><div class="cg-tb"><table><thead><tr>' + cab.map(t => '<th>' + t + '</th>').join('') + '</tr></thead><tbody>' + ls.map(l => '<tr>' + l.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    const extra = (disp ? '<p class="cg-av">Equipe de disponibilidade: o valor do dia é a meta menos as faltas, não a soma das atividades.</p>' : '') +
      tab(fis ? 'Fiscalizações e atividades por tipo' : 'O dia por tipo de atividade', ['Tipo', 'Quantidade', 'Tempo', 'Não concluídas'].concat(gstc ? ['Valor'] : []), [...porTipo].sort((x, y) => y[1].t - x[1].t).map(([t, o]) => [esc(t), o.n, tempo(o.t), o.nc].concat(gstc ? [brl(o.v)] : []))) +
      (sv.length ? tab('Serviços apontados na planilha', ['Serviço', 'Quantidade', 'Valor', 'Cidade'], sv.slice().sort((x, y) => y[2] - x[2]).map(s => [esc(s[0]), s[1].toLocaleString('pt-BR'), brl(s[2]), esc(s[3] || '—')])) : '') + '<h6 class="cg-sub">Horário a horário</h6>';
    cx.innerHTML = '<div class="cg-tk">' + k('Meta do dia', brl(meta)) + k('Realizado', brl(real)) + k('% da meta', meta ? pct1(real / meta) : '—') + k('Começou', hm(inis.length ? Math.min(...inis) : null)) + k('Terminou', hm(fins.length ? Math.max(...fins) : null)) +
      k(fis ? 'Inspeções e atividades' : 'Atividades', A.length) + k('Concluídas', feitas) + k('Não concluídas', naoFeitas) + (gstc ? k('Atividades com valor', comValor) : '') + k('Deslocamento', desl ? tempo(desl) : '—') + k('Sem atividade', parado ? tempo(parado) : '—') + '</div>' + extra + '<ol class="cg-tlh">' + linhas + '</ol>' +
      (b.dataset.ar === 'GOMAN' ? '<p class="cg-lg">GOMAN: o valor vem da planilha de apontamento e está por serviço na tabela acima, não por horário.</p>' : fis ? '<p class="cg-lg">Fiscalização: conta a disponibilidade da equipe, não o valor por atividade.</p>' : '');
  }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.cg-dlg [data-hr]'); if (b) horarios(b); });
  /* detalhes gerais: todos os dias da equipe somados */
  async function geral(R, r) {
    window.CGB.atual = p => R.L.find(x => x.q.r === p);
    const l = R.L.find(x => x.q.r === r); if (!l) return; const D0 = R.D0, ds = l.ds.filter(x => x.d <= D0 && (x.m || x.r));
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'cg-dlg'; document.body.appendChild(dlg); dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-x]')) dlg.close(); }); }
    if (vigia) vigia.disconnect();
    const m = ds.reduce((t, x) => t + x.m, 0), re = ds.reduce((t, x) => t + x.r, 0), com = ds.filter(x => x.m), ok = com.filter(x => x.r >= x.m - .5).length;
    const k = (t, v) => '<div><small>' + t + '</small><b>' + v + '</b></div>', tab = (tit, cab, ls) => '<h6 class="cg-sub">' + tit + '</h6><div class="cg-tb"><table><thead><tr>' + cab.map(t => '<th>' + t + '</th>').join('') + '</tr></thead><tbody>' + ls.join('') + '</tbody></table></div>', tr = v => '<tr>' + v.map(x => '<td>' + x + '</td>').join('') + '</tr>';
    const sv = new Map(); for (const x of ds) for (const s of (l.q.prod && l.q.prod.s && l.q.prod.s[x.d.slice(8)]) || []) { const o = sv.get(s[0]) || sv.set(s[0], [0, 0, 0]).get(s[0]); o[0] += s[1]; o[1] += s[2]; o[2]++; }
    dlg.innerHTML = '<header><div><h3>' + esc(r) + '</h3><small>' + esc(AREA_NM[l.q.ar] + ' · ' + l.q.b + ' · ' + l.q.sub + (l.q.co ? ' · coordenação ' + l.q.co : '')) + '</small></div><button type="button" data-x aria-label="Fechar">✕</button></header><div class="cg-dc">' +
      '<h5>Detalhes gerais até ' + dSem(D0) + '</h5><div class="cg-tk">' + k('Meta', brl(m)) + k('Realizado', brl(re)) + k('% da meta', m ? pct1(re / m) : '—') + k(re >= m ? 'Sobrou' : 'Faltou', brl(Math.abs(re - m))) + k('Dias na meta', ok + ' de ' + com.length) + k('Média por dia com meta', com.length ? brl(re / com.length) : '—') + '</div>' +
      areaDias([l], R.D, D0, 1).replace('toque para ver por área', 'toque na coluna para ver os valores') +
      tab('Dia por dia · toque na data para abrir', ['Dia', 'Meta', 'Realizado', '% da meta', 'Sobrou / faltou'], ds.slice().reverse().map(x => tr(['<button type="button" class="cg-ld" data-geraldia="' + x.d + '">' + dSem(x.d) + '</button>', brl(x.m), brl(x.r), x.m ? sinal(x.r / x.m) : '—', x.m ? (x.r >= x.m ? '+' : '−') + brl(Math.abs(x.r - x.m)) : '—']))) +
      (sv.size ? tab('Serviços feitos no período', ['Serviço', 'Quantidade', 'Valor', 'Dias'], [...sv].sort((a, b) => b[1][1] - a[1][1]).map(([n, o]) => tr([esc(n), o[0].toLocaleString('pt-BR'), brl(o[1]), o[2]]))) : '') +
      '<div class="cg-gat"><p>Somando as atividades do SIGA…</p></div></div>';
    dlg.querySelectorAll('[data-geraldia]').forEach(b => b.addEventListener('click', () => ficha(R, r, b.dataset.geraldia)));
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
    const alvo = dlg.querySelector('.cg-gat'), tipos = new Map(); let n = 0;
    const tempo = v => v >= 60 ? Math.floor(v / 60) + ' h' + (v % 60 ? ' ' + String(v % 60).padStart(2, '0') : '') : v + ' min';
    try {
      for (const x of ds) { const A = await window.FAROL_EXT.atividades(r, x.d); if (!alvo.isConnected) return;
        for (const a of A) { const t = a.tipo || 'Sem tipo', o = tipos.get(t) || tipos.set(t, { n: 0, t: 0, nc: 0, d: new Set() }).get(t); o.n++; n++; o.d.add(x.d); if (a.ini != null && a.fim != null) o.t += (a.fim < a.ini ? a.fim + 1440 : a.fim) - a.ini; if (/cancel|não conclu/.test(String(a.st || '').toLowerCase())) o.nc++; } }
      alvo.innerHTML = n ? tab('Atividades do SIGA no período · ' + n, ['Tipo', 'Quantidade', 'Tempo total', 'Tempo médio', 'Não concluídas', 'Dias'], [...tipos].sort((a, b) => b[1].t - a[1].t).map(([t, o]) => tr([esc(t), o.n, tempo(o.t), tempo(Math.round(o.t / o.n)), o.nc, o.d.size]))) : '<p>Sem atividades dessa equipe no banco do SIGA no período.</p>';
    } catch (e) { alvo.innerHTML = '<p>Não consegui ler o SIGA agora.</p>'; }
  }
  function ficha(R, r, dia) {
    if (dia === 'geral') return geral(R, r);
    window.CGB.atual = p => R.L.find(x => x.q.r === p);
    const l = R.L.find(x => x.q.r === r); if (!l) return; const e = G.porEquipe(Object.assign({}, R, { L: [l] }))[0], D0 = dia || R.D0, dias = R.D.filter(d => d <= D0);
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'cg-dlg'; document.body.appendChild(dlg); dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-x]')) dlg.close(); }); }
    const xs = dias.map(d => l.ds.find(x => x.d === d));
    const linhas = xs.slice().reverse().filter(x => x.d === D0 && (x.m || x.r)).map(x => { const dd = x.d.slice(8), sv = (l.q.prod && l.q.prod.s && l.q.prod.s[dd]) || [], viu = G.viu(r, dd);
      return '<li><div><b>' + dSem(x.d) + '</b><span>' + brl0(x.r) + ' <small>de ' + brl0(x.m) + '</small></span>' + (x.m ? sinal(x.r / x.m) : '') + '</div>' +
        (x.j ? '<p>Justificativa: ' + esc(x.j) + '</p>' : '') + (l.q.ar === 'GOMAN' && l.q.tp !== 'DISP' && viu && !x.pv ? '<p class="cg-ab">Apareceu no SIGA e não tem apontamento.</p>' : '') + '<button type="button" class="cg-hr" data-hr="' + x.d + '" data-r="' + esc(r) + '" data-ar="' + esc(l.q.ar) + '" data-m="' + x.m + '" data-v="' + x.r + '" aria-expanded="false" hidden>◷ Tentar de novo</button><div class="cg-tm" hidden></div></li>'; }).join('');
    dlg.innerHTML = '<header><div><h3>' + esc(r) + '</h3><small>' + esc(AREA_NM[l.q.ar] + ' · ' + l.q.b + ' · ' + l.q.sub + (l.q.co ? ' · coordenação ' + l.q.co : '')) + '</small></div><button type="button" data-x aria-label="Fechar">✕</button></header><div class="cg-dc">' +
      '<h5>O dia ' + dSem(D0) + '</h5>' + (linhas ? '<ol class="cg-dl">' + linhas + '</ol>' : '<p>Sem meta e sem produção neste dia.</p>') + '</div>';
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
    if (vigia) vigia.disconnect();
    vigia = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { vigia.unobserve(e.target); horarios(e.target.querySelector('[data-hr]')); } }, { root: dlg, rootMargin: '200px 0px' });
    dlg.querySelectorAll('.cg-dl>li').forEach(li => vigia.observe(li));
  }
  let ULT = null;
  sec.addEventListener('click', ev => {
    dica(ev);
    const q = ev.target.closest('[data-eq]'); if (q && ULT) { ficha(ULT, q.dataset.eq, q.dataset.dia); return; }
    const f = ev.target.closest('[data-fil]'); if (f) { F[f.dataset.fil] = F[f.dataset.fil] === f.dataset.v ? '' : f.dataset.v; G.desenha(); }
  });
  sec.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-fil]')) { ev.preventDefault(); ev.target.click(); } });

  G.usa = R => { ULT = R; };
  G.painel = R => { ULT = R; return painel(R); };
  G.destaques = R => { ULT = R; return destaques(R); };
  G.equipes = R => { ULT = R; return equipes(R); };

  const css = document.createElement('style'); css.textContent = `
.cg-bar input{display:none}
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
.cg-ct{font-size:19px;font-weight:900;text-anchor:middle;fill:var(--fg)}.cg-pt{cursor:pointer}.cg-pt:hover{stroke:var(--fg);stroke-width:2}
.cg-rosca{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center}.cg-rosca svg{width:200px;height:200px}.cg-rosca ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.cg-rosca li{font-size:14px}.cg-rosca i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px}.cg-rosca small{display:block;margin-left:18px;color:var(--muted)}
.cg-minis{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}.cg-minis figure{margin:0;padding:8px 10px;border:1px solid var(--line);border-radius:12px}.cg-minis figcaption{display:flex;justify-content:space-between;font-size:12.5px}.cg-minis svg{display:block;width:100%;height:auto}
.cg-placar{display:grid;grid-template-columns:1.35fr 1fr 1fr 1fr;gap:10px;padding:18px;border-radius:20px;color:#fff;background:radial-gradient(70% 120% at 15% 0,rgba(255,80,100,.45),transparent 60%),radial-gradient(60% 120% at 95% 100%,rgba(90,170,255,.3),transparent 60%),linear-gradient(135deg,#6a1224,#1c040a)}
.cg-placar.cg-placar{border-radius:8px 40px 10px 40px;background:linear-gradient(155deg,#83162c,#43091a);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 18px 36px -24px rgba(67,9,26,.9)}.cg-placar .cg-ar{filter:none}
.cg-ph{grid-column:1/-1;display:block;text-align:center;font-size:18px;line-height:1.45;padding:2px 8px 16px;border-bottom:1px solid rgba(255,255,255,.18);margin-bottom:6px}.cg-ph small{display:block;margin-top:6px;font-size:13px;opacity:.85}
@media (max-width:900px){.cg-ph{font-size:15px}}
.cg-anel{min-width:0;margin:0;display:grid;justify-items:center;gap:6px;text-align:center}.cg-anel svg{width:100%;max-width:170px;height:auto}.cg-anel:first-of-type svg{max-width:220px}.cg-tr{fill:none;stroke:rgba(255,255,255,.13);stroke-width:11}.cg-ar{fill:none;stroke-width:11;stroke-linecap:round;filter:drop-shadow(0 0 5px currentColor);animation:cg-arco 1.1s cubic-bezier(.2,.7,.2,1) both}.cg-ex2{stroke-width:4;opacity:.85}.cg-an{fill:#fff;font-size:27px;font-weight:900;text-anchor:middle}.cg-an{font-size:17px}.cg-an2{fill:#fff;font-size:10px;font-weight:700;text-anchor:middle;opacity:.9}.cg-anel figcaption{display:grid;gap:1px;font-size:11.5px}.cg-anel figcaption b{font-size:14px;letter-spacing:.06em}.cg-anel figcaption span{opacity:.82}
.cg-par{display:grid;gap:14px}.cg-par h5{margin:0 0 6px}.cg-par h5 small{color:var(--muted);font-weight:600}.cg-par-l{display:grid;grid-template-columns:42px 1fr;gap:8px;align-items:start;margin-bottom:4px}.cg-par-l>span{font-size:11.5px;font-weight:900;color:var(--muted);padding-top:8px}.cg-par-l>div{display:flex;flex-wrap:wrap;gap:4px}.cg-par button{white-space:nowrap;width:96px;height:42px;border:0;border-radius:8px;color:#fff;font:800 11px/1 inherit;cursor:pointer;animation:cg-surge .35s ease-out both;animation-delay:calc(var(--i) * 12ms)}.cg-par button:hover,.cg-par button:focus-visible{transform:scale(1.35);box-shadow:0 4px 14px rgba(0,0,0,.45);position:relative;z-index:1}
.cg-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.cg-cal>b{font-size:11px;text-transform:uppercase;color:var(--muted);text-align:center}.cg-dia{display:grid;gap:1px;padding:8px 6px;border-radius:12px;background:var(--sunken);min-height:66px;align-content:space-between;animation:cg-surge .4s ease-out both}.cg-dia em{font-style:normal;font-size:11px;font-weight:800;opacity:.85}.cg-dia strong{font-size:18px;line-height:1.1;text-align:center}.cg-dia small{font-size:10.5px;text-align:center;opacity:.9}.cg-fut{background:transparent;border:1px dashed var(--line);color:var(--muted)}.cg-fut strong{font-size:13px}
.cg-pod{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;max-width:720px;width:100%;margin:0 auto}.cg-pod button{display:grid;gap:3px;justify-items:center;font:inherit;color:#fff;border:0;border-radius:14px 14px 6px 6px;padding:14px 6px 8px;cursor:pointer;animation:cg-sobe .6s cubic-bezier(.2,.8,.2,1) both}.cg-pod strong{font-size:15px}.cg-pod span{font-size:19px;font-weight:900}.cg-pod small{font-size:11px;opacity:.85}.cg-pod i{font-style:normal;font-size:34px;font-weight:900;opacity:.55}.cg-p0{min-height:200px;background:linear-gradient(180deg,#e8a915,#8a5a00)}.cg-p1{min-height:168px;background:linear-gradient(180deg,#8d99a6,#4b535c)}.cg-p2{min-height:146px;background:linear-gradient(180deg,#c0703a,#6e3715)}
.cg-bl em{animation:cg-larga .8s ease-out both}.cg-bx{animation:cg-surge .45s ease-out both}.cg-bx:hover{box-shadow:0 8px 26px rgba(106,18,36,.16)}
.cg-rs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:10px}.cg-rs>div{display:grid;gap:2px;padding:11px 14px;border:1px solid var(--line);border-bottom:4px solid #6a1224;border-radius:6px 24px 8px 24px;background:var(--surface)}.cg-rs small{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}.cg-rs strong{font-size:22px;font-variant-numeric:tabular-nums}.cg-rs span{font-size:12px;color:var(--muted)}.cg-rs>.ok{border-bottom-color:#10b453}.cg-rs>.ab{border-bottom-color:#f0133c}
.cg-fds{fill:rgba(128,128,128,.12)}.cg-st{font-size:13px;text-anchor:middle}.cg-st.sobe{fill:#0a8f3f}.cg-st.cai{fill:#d40f33}.cg-dw{font-size:10.5px;fill:var(--muted);text-anchor:middle}.cg-pc2{font-size:9.5px;font-weight:800;fill:var(--fg);text-anchor:middle}@media (max-width:900px){.cg-rs{grid-template-columns:repeat(2,minmax(0,1fr))}.cg-rs strong{font-size:18px}}
#prdGPag .cg-placar .cg-anel{align-content:start}#prdGPag .cg-placar .cg-anel svg{height:200px}#prdGPag .cg-placar .cg-anel figcaption{display:grid;width:100%;max-width:260px;font-size:12px}#prdGPag .cg-placar .cg-anel figcaption b{padding-bottom:7px;font-size:14px}#prdGPag .cg-placar .cg-anel figcaption span{padding:6px 0;border-top:1px solid rgba(255,255,255,.22)}
@media (max-width:900px){#prdGPag .cg-placar .cg-anel svg{height:auto}#prdGPag .cg-placar .cg-anel figcaption{font-size:10.5px}#prdGPag .cg-placar .cg-anel figcaption b{font-size:11.5px}}
.cg-abas{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:2px;width:max-content;max-width:100%;margin:-38px 0 10px auto;padding:3px;border:1px solid var(--line);border-radius:99px;background:var(--surface);box-shadow:0 8px 20px -16px rgba(106,18,36,.7)}.cg-abas button{min-height:30px;padding:0 12px;border:0;border-radius:99px;background:none;color:var(--muted);font:800 11.5px/1 inherit;letter-spacing:.02em;cursor:pointer;transition:background .2s,color .2s}.cg-abas button:hover{color:var(--fg)}.cg-abas button[aria-pressed=true]{background:linear-gradient(155deg,#83162c,#43091a);color:#fff}
@media (max-width:600px){.cg-abas{border-radius:16px;margin-top:0}.cg-abas button{min-height:36px;padding:0 9px;font-size:11px}}
.cg-3a{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:stretch}.cg-3a>.cg-bx{align-content:start;border-radius:8px 30px 10px 30px;min-width:0}
.cg-tl{border-top:1px solid var(--line)}.cg-tl>summary{display:grid;grid-template-columns:12px minmax(70px,118px) minmax(0,1fr) 62px;gap:8px;align-items:center;min-height:40px;cursor:pointer;list-style:none;font-size:12px}.cg-tl>summary::-webkit-details-marker{display:none}.cg-tl>summary::before{content:"▸";color:var(--muted)}.cg-tl[open]>summary::before{content:"▾"}.cg-tl summary span{font-weight:800;line-height:1.2}.cg-tl summary span em{font-style:normal;font-weight:600;font-size:10px;color:var(--muted)}.cg-tl summary>b{text-align:right;white-space:nowrap}
.cg-tl summary i{position:relative;height:10px;border-radius:99px;background:var(--sunken)}.cg-tl summary i em{display:block;height:100%;border-radius:99px}.cg-tl summary i u{position:absolute;left:76.9%;top:-3px;bottom:-3px;width:2px;background:var(--fg)}.cg-tl>p{margin:2px 0 8px;font-size:11.5px;color:var(--muted)}
@media (max-width:1100px){.cg-3a{grid-template-columns:minmax(0,1fr)}}
.cg-hr{margin-top:8px;min-height:34px;padding:0 14px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--fg);font:800 12px/1 inherit;cursor:pointer}.cg-hr[aria-expanded=true]{background:linear-gradient(155deg,#83162c,#43091a);color:#fff;border-color:transparent}.cg-dl>li>div.cg-tm:not([hidden]){display:block;margin-top:10px;font-size:12.5px}
.cg-tk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.cg-tk>div{display:grid;gap:1px;padding:8px 10px;border:1px solid var(--line);border-bottom:4px solid #6a1224;border-radius:5px 18px 6px 18px}.cg-tk small{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em}.cg-tk b{font-size:16px}
.cg-dl .cg-tlh{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}.cg-tlh li{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;border-radius:5px 16px 6px 16px;background:var(--sunken);border-left:5px solid #10b453}.cg-tlh li.at{border-left-color:#ffa800}.cg-tlh li.ab{border-left-color:#f0133c}.cg-tlh time{display:grid;font-weight:800;font-variant-numeric:tabular-nums}.cg-tlh small{display:block;font-weight:500}.cg-tlh em{font-style:normal;font-weight:800;white-space:nowrap}.cg-tlh li.par{display:block;text-align:center;background:none;border:1px dashed var(--line);color:var(--muted)}
@media (max-width:600px){.cg-tk{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cg-tk{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))!important}.cg-tlh li{grid-template-columns:52px minmax(0,1fr)!important;align-items:start!important}.cg-tlh p{display:flex;justify-content:space-between;gap:8px;margin:0 0 6px}.cg-tlh p i{font-style:normal;font-size:10.5px;font-weight:800;text-transform:uppercase;padding:3px 9px;border-radius:99px;white-space:nowrap;background:#0f7a3d;color:#fff}.cg-tlh li.at p i{background:#8a5200}.cg-tlh li.ab p i{background:#c0102f}
.cg-dd{display:flex;flex-wrap:wrap;gap:6px 18px}.cg-dd span{display:grid;gap:1px;font-weight:700;min-width:0}.cg-dd small{font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700}.cg-dd .vl{color:var(--fg);font-weight:900}
.cg-dlg h6.cg-sub{margin:14px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.05em}.cg-tb{overflow-x:auto;border:1px solid var(--line);border-radius:6px 18px 8px 18px}.cg-tb table{width:100%;border-collapse:collapse;font-size:12px}.cg-tb th{background:#6a1224;color:#fff;font-size:11px;text-align:right;padding:7px 10px}.cg-tb td{padding:7px 10px;border-top:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}.cg-tb th:first-child,.cg-tb td:first-child{text-align:left;font-weight:700}.cg-av{margin:12px 0 0;padding:8px 12px;border:1px dashed var(--line);border-radius:12px}
.cg-dlg .cg-tk{display:flex!important;flex-wrap:wrap;gap:8px 22px;padding:10px 14px;border:1px solid var(--line);border-left:5px solid #6a1224;border-radius:6px 18px 8px 18px}.cg-dlg .cg-tk>div{display:flex;align-items:baseline;gap:6px;padding:0;border:0;border-radius:0}.cg-dlg .cg-tk b{font-size:14px}
#prdGPag .cg-abas.cg-abt{margin:0 0 12px auto;justify-content:flex-end;border-radius:18px}
.cg-tn{display:flex;flex-wrap:wrap;gap:8px 28px;margin:0 0 12px}.cg-tn span{display:grid;gap:1px;font-size:18px;font-variant-numeric:tabular-nums}.cg-tn small{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
#prdGPag .cg-par .cg-abas{margin:0 0 8px auto;justify-content:flex-end}#prdGPag .cg-par .cg-abas button{width:auto;height:auto;min-height:34px;box-shadow:none;animation:none;border-radius:99px}#prdGPag .cg-par .cg-abas button:not([aria-pressed=true]){background:none;color:var(--muted)}
.cg-cob{display:grid;grid-template-columns:1.2fr repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px;padding:14px;border-radius:8px 34px 10px 34px;background:linear-gradient(155deg,#83162c,#43091a);color:#fff}.cg-cob>div,#prdGPag .cg-par .cg-cob button{display:grid;gap:2px;align-content:center;justify-items:start;width:auto;height:auto;padding:10px 14px;border:0;border-radius:6px 22px 8px 22px;background:rgba(255,255,255,.1);color:#fff;font:inherit;text-align:left;cursor:pointer}.cg-cob small{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;opacity:.8}.cg-cob strong{font-size:22px}.cg-cob span{font-size:12px}
.cg-bsc{width:min(280px,100%);min-height:40px;margin-bottom:8px;padding:0 16px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--fg);font:inherit}
.cg-pb[hidden],.cg-pb .cg-pc[hidden]{display:none!important}.cg-pb h5{margin:18px 0 8px;padding-bottom:6px;border-bottom:2px solid #6a1224;font-size:15px}.cg-pb h5 small{color:var(--muted);font-weight:600}.cg-pb>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}
#prdGPag .cg-par .cg-pb>div{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.cg-pc{border-radius:6px 20px 8px 20px;border:1px solid var(--line);background:var(--surface)}.cg-pc[open]{border-color:var(--c);box-shadow:0 14px 28px -20px rgba(67,9,26,.8)}.cg-pc>summary{display:grid;grid-template-columns:minmax(120px,170px) minmax(0,1fr) 62px 118px;gap:14px;align-items:center;min-height:46px;padding:4px 14px;cursor:pointer;list-style:none}.cg-pc>summary::-webkit-details-marker{display:none}
.cg-pc .cg-enm{display:grid;line-height:1.2}.cg-pc .cg-enm b{font-size:13px}.cg-pc .cg-enm em{font-style:normal;font-size:9.5px;font-weight:800;color:var(--muted);text-transform:uppercase}.cg-pc summary>strong{font-size:19px;text-align:right;font-variant-numeric:tabular-nums}.cg-pc .cg-efa{font-size:12px;font-weight:700;color:var(--muted);text-align:right}
.cg-pista{position:relative;display:block;height:12px;margin:0 11px 0 0;border-radius:99px;background:var(--sunken)}.cg-pista u{display:block;height:100%;border-radius:99px;background:var(--c);text-decoration:none}.cg-pista s{position:absolute;left:76.9%;top:-12px;bottom:-12px;border-left:2px dashed var(--fg);opacity:.55}.cg-pista em{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:var(--c);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.cg-calor{padding:4px 14px 14px;border-top:1px solid var(--line)}.cg-calor p{margin:8px 0;font-size:12.5px}.cg-calor>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:5px}#prdGPag .cg-par .cg-calor>div button{width:auto;height:auto;border:0;font-family:inherit;cursor:pointer;line-height:1.3;min-height:44px}#prdGPag .cg-par .cg-calor>div button:hover{filter:brightness(1.12);transform:translateY(-2px)}.cg-calor>div button{display:grid;justify-items:center;padding:5px 2px;border-radius:9px;font-size:11px;font-weight:800;white-space:nowrap}#prdGPag .cg-par .cg-calor>div button.vz{background:var(--sunken);color:var(--muted)}.cg-calor small{font-size:9.5px;opacity:.85}
.cg-cob{}@media (max-width:700px){.cg-cob{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cg-pc>summary{grid-template-columns:minmax(0,1fr) auto;row-gap:6px;padding:8px 12px}.cg-pc .cg-pista{grid-column:1/-1;order:3}.cg-pc .cg-efa{order:4;text-align:left}}
#prdGPag .cg-par .cg-calor button.cg-ger{width:auto;height:auto;margin-top:4px;min-height:40px;padding:0 18px;border:0;border-radius:99px;background:linear-gradient(155deg,#83162c,#43091a);color:#fff;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}.cg-dlg button.cg-ld{width:auto;height:auto;padding:4px 10px;border:1px solid var(--line);border-radius:99px;background:none;color:var(--fg);font:inherit;font-weight:800;cursor:pointer}.cg-dlg .cg-dc{min-width:0}.cg-dlg .cg-tb{max-width:100%;overflow-x:auto}
@keyframes cg-arco{from{stroke-dasharray:0 100}}@keyframes cg-surge{from{opacity:0;transform:translateY(8px)}}@keyframes cg-larga{from{width:0}}@keyframes cg-sobe{from{opacity:0;transform:translateY(40px)}}
@media (prefers-reduced-motion:reduce){#prdGPag *{animation:none!important}}
@media print{#prdGPag *{animation:none!important}}
.cg-quem summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--muted);padding:3px 0}.cg-quem>div{display:flex;flex-wrap:wrap;gap:5px;padding:4px 0 8px}.cg-quem button{font:inherit;font-size:12px;background:var(--sunken);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:4px 8px;cursor:pointer}.cg-quem i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}
.cg-par button b{display:block;font-size:11px}.cg-par button span{display:block;font-size:10px;font-weight:600;opacity:.92}
.cg-hv{fill:transparent;cursor:pointer}.cg-dot{cursor:pointer;stroke:var(--fg);stroke-width:1}circle.cg-hv[r="110"]{fill:none}rect.cg-hv:hover{fill:rgba(128,128,128,.16)}.cg-meia svg,.cg-radar svg{display:block;width:100%;max-width:420px;margin:0 auto;height:auto}
#cgTip[hidden]{display:none}#cgTip{position:fixed;z-index:60;pointer-events:none;background:#1d0a10;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:8px 11px;font-size:12.5px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,.35);white-space:nowrap}#cgTip b{display:block}
/* acabamento moderno */
.cg-bx{position:relative;overflow:hidden;border-top:0;padding-top:20px;box-shadow:0 2px 14px rgba(20,10,14,.07)}.cg-bx::before{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,#8c0f2e,#f0133c 35%,#ff9500 68%,#0a7cff)}
.cg-bx h4{font-weight:900;letter-spacing:-.01em}.cg-bx:hover{box-shadow:0 12px 32px rgba(240,19,60,.14)}
.cg-kp{box-shadow:0 2px 12px rgba(20,10,14,.06);background:linear-gradient(160deg,var(--surface) 55%,rgba(240,19,60,.07))}
.cg-bl em,.cg-bl i b:not([class]){filter:saturate(1.35) brightness(1.04)}.cg-bl i{height:14px}
#prdGPag .cg-svg rect[fill]{rx:5px}#prdGPag .cg-svg rect[fill],#prdGPag .cg-pt{filter:drop-shadow(0 2px 4px rgba(0,0,0,.18))}
.cg-par button,.cg-dia:not(.cg-fut){background-image:linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,0) 55%,rgba(0,0,0,.12));box-shadow:0 2px 6px rgba(0,0,0,.14)}
.cg-dot{filter:drop-shadow(0 0 5px rgba(0,0,0,.3))}
.cg-mt{stroke:var(--fg);stroke-width:2.5}.cg-bs{display:grid;gap:10px}.cg-bs>div{display:grid;grid-template-columns:40px minmax(0,1fr) 84px;gap:10px;align-items:center;cursor:pointer;font-size:13px}.cg-bs i{position:relative;height:18px;border-radius:99px;background:var(--sunken)}.cg-bs em{position:absolute;left:0;top:0;bottom:0;border-radius:99px;animation:cg-larga .8s ease-out both}.cg-bs u{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--fg)}.cg-bs span{display:grid;line-height:1.2}.cg-bs small{font-size:11px;color:var(--muted)}
.cg-sf{display:grid;gap:6px}.cg-sf>div{display:grid;grid-template-columns:minmax(64px,120px) minmax(0,var(--n)) minmax(0,var(--p)) 78px;align-items:center;font-size:12px}.cg-sf span{font-weight:800;padding-right:6px}.cg-sf i{display:flex;height:16px}.cg-sf i:first-of-type{justify-content:flex-end;border-right:2px solid var(--fg)}.cg-sf em{display:block;min-width:3px;border-radius:0 4px 4px 0}.cg-sf i:first-of-type em{border-radius:4px 0 0 4px}.cg-sf b{text-align:right;white-space:nowrap}
.cg-vz{margin:0;color:var(--muted);font-size:12.5px}
@media (max-width:600px){.cg-bl.cg-v{grid-template-columns:minmax(0,1fr) auto}.cg-v>span{grid-column:1/-1;white-space:normal}.cg-kp strong{font-size:20px}}
@media (max-width:900px){.cg-grid{grid-template-columns:minmax(0,1fr)}.cg-4{grid-template-columns:repeat(2,minmax(0,1fr))}.cg-fr{font-size:15px}.cg-placar{grid-template-columns:repeat(3,minmax(0,1fr))}.cg-placar>.cg-anel:first-of-type{grid-column:1/-1}.cg-anel figcaption b{font-size:11.5px;letter-spacing:0}.cg-an{font-size:17px}.cg-an2{fill:#fff;font-size:10px;font-weight:700;text-anchor:middle;opacity:.9}.cg-anel figcaption{font-size:10.5px}.cg-cal{gap:3px}.cg-dia{padding:5px 2px;min-height:52px}.cg-dia strong{font-size:9.5px;white-space:nowrap;letter-spacing:-.02em}.cg-dia small{display:none}.cg-fut strong{font-size:8.5px}.cg-pod strong{font-size:12px}.cg-pod span{font-size:14px}}`;
  document.head.appendChild(css);
  if (!sec.hidden) G.desenha();
})();
