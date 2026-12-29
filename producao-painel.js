/* Central de Indicadores · Produção CGB · Painel e Equipes, para coordenador e supervisor (22/12/2026)
   Só desenha: as contas são as mesmas de producao-farol.js (window.CGB), para os números nunca divergirem. */
(function () {
  'use strict';
  const G = window.CGB; if (!G) return;
  const { F, esc, dSem, dataBR, brl, brl0, mil, pct1, AREAS, AREA_NM, duCal } = G;
  const sec = document.getElementById('prdGPag');
  const soma = (L, k) => L.reduce((a, x) => a + x[k], 0), div = (a, b) => b ? a / b : 0, curto = r => r;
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
    return '<section class="cg-bx cg-area"><h4>' + AREA_NM[ar] + ' ' + sinal(div(t.re, t.m)) + '</h4><small><b>' + mil(t.re) + '</b> de ' + mil(t.m) + ' até o dia · meta do mês ' + mil(t.mm) + ' · falta ' + mil(Math.max(0, t.mm - t.re)) + ' · ' + t.ok + ' de ' + Ea.filter(e => e.m > 0).length + ' equipes na meta</small>' +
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
  /* três grupos: longe, quase lá e na meta */
  function grupos(es) {
    if (!es.length) return '<p class="cg-vz">Sem equipes.</p>';
    const gs = [['Longe', 'menos de 80%', '#ff8095', q => q < .8], ['Quase lá', '80 a 99%', '#f4c15d', q => q >= .8 && q < 1], ['Na meta ou acima', '100% ou mais', '#7fd8a4', q => q >= 1]].map(([t, fx, cor, f]) => ({ t, fx, cor, g: es.filter(e => f(e.re / e.m)).sort((a, b) => a.re / a.m - b.re / b.m) }));
    return '<div class="cx gr">' + gs.map(o => '<details style="--c:' + o.cor + '"><summary><small>' + o.t + ' · ' + o.fx + '</small><strong>' + o.g.length + ' <u>equipes</u></strong><span>' + pct1(o.g.length / es.length) + ' do total</span><em>produziram ' + mil(o.g.reduce((a, e) => a + e.re, 0)) + '</em></summary><div>' + o.g.map(e => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + esc(curto(e.r)) + '</b><span>' + pct1(e.re / e.m) + '</span></button>').join('') + '</div></details>').join('') +
      '<p>' + gs.filter(o => o.g.length).map(o => '<i style="--c:' + o.cor + ';flex:' + o.g.length + '" title="' + esc(o.t + ': ' + o.g.length) + '"></i>').join('') + '</p></div>';
  }
  /* quatro caixas: vem todo dia? bate a meta? */
  function caixas(es) {
    if (!es.length) return '<p class="cg-vz">Sem equipes.</p>';
    const falta = e => Math.max(0, e.m - e.re), dias = e => e.com + ' de ' + e.util + ' dias';
    return '<div class="cx">' + [['Constante e acima da meta', 'Reconhecer', '#7fd8a4', 1, 1], ['Vem todo dia, rende pouco', 'Cobrar produção', '#f6a57a', 1, 0], ['Rende muito em poucos dias', 'Conferir apontamento e presença', '#f4c15d', 0, 1], ['Falha e não bate a meta', 'Cobrar presença', '#ff8095', 0, 0]].map(([t, faz, cor, c, m]) => {
      const g = es.filter(e => (e.util ? e.com / e.util : 0) >= .8 === !!c && e.re >= e.m - .5 === !!m).sort((a, b) => m ? b.re / b.m - a.re / a.m : falta(b) - falta(a)), soma = g.reduce((a, e) => a + falta(e), 0);
      return '<details style="--c:' + cor + '"><summary><small>' + t + '</small><strong>' + g.length + ' <u>equipes</u></strong><span>' + (m || !g.length ? faz : faz + ' · faltam ' + mil(soma)) + '</span><em>' + g.slice(0, 3).map(e => esc(curto(e.r))).join(' · ') + '</em></summary><div>' + g.map(e => '<button type="button" data-eq="' + esc(e.r) + '"><b>' + esc(curto(e.r)) + '</b><span>' + pct1(e.re / e.m) + ' · ' + dias(e) + '</span></button>').join('') + '</div></details>';
    }).join('') + '</div>';
  }
  /* blocos: a área de cada um é o quanto falta */
  function blocos(devem, tot) {
    if (!devem.length) return '<p class="cg-vz">Nenhuma equipe abaixo da meta.</p>';
    const ord = devem.slice().sort((a, b) => (b.m - b.re) - (a.m - a.re)), top = ord.slice(0, 15), fora = ord.slice(15), sobra = fora.reduce((a, e) => a + e.m - e.re, 0);
    const ls = top.map(e => ({ e, v: e.m - e.re }));
    const caixas = [], divide = (l, x, y, w, h) => { if (l.length === 1) { caixas.push([l[0], x, y, w, h]); return; } const t = l.reduce((a, o) => a + o.v, 0); let ac = 0, k = 0; while (k < l.length - 1 && ac + l[k].v / 2 < t / 2) ac += l[k++].v; if (!k) ac = l[k++].v; const f = ac / t; if (w * 2 >= h) { divide(l.slice(0, k), x, y, w * f, h); divide(l.slice(k), x + w * f, y, w * (1 - f), h); } else { divide(l.slice(0, k), x, y, w, h * f); divide(l.slice(k), x, y + h * f, w, h * (1 - f)); } };
    divide(ls, 0, 0, 100, 100);
    const max = ls[0].v, soma = tot - sobra;
    return '<div class="bl"><p><strong>' + mil(tot) + '</strong> de falta · as ' + top.length + ' maiores somam <b>' + pct1(soma / tot) + '</b></p><div class="bl-m">' + caixas.map(([o, x, y, w, h]) => '<button type="button" data-eq="' + esc(o.e.r) + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;width:' + w.toFixed(2) + '%;height:' + h.toFixed(2) + '%;--o:' + (.45 + .55 * o.v / max).toFixed(2) + '" title="' + esc(curto(o.e.r) + ' · faltam ' + mil(o.v)) + '"><i><b>' + esc(curto(o.e.r)) + '</b><span>' + mil(o.v) + '</span></i></button>').join('') + '</div>' +
      (fora.length ? '<details><summary>Outras ' + fora.length + ' equipes · ' + mil(sobra) + '</summary><div>' + fora.map(e => '<button type="button" data-eq="' + esc(e.r) + '">' + esc(curto(e.r)) + ' · ' + mil(e.m - e.re) + '</button>').join('') + '</div></details>' : '') + '</div>';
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
  document.addEventListener('pointerover', ev => { const c = ev.target.closest && ev.target.closest('#prdGPag .dz-pt'), svg = c ? c.ownerSVGElement : document.querySelector('#prdGPag .dz svg'); if (!svg) return; const g = svg.querySelector('.dz-hv'); if (!g) return; if (!c) { g.style.display = 'none'; return; }
    const [l, r, t] = g.children, x = +c.getAttribute('cx'), y = +c.getAttribute('cy') - +c.getAttribute('r'); g.style.display = 'block'; t.textContent = c.dataset.t; const w = t.getComputedTextLength() + 18, cx = Math.min(1000 - w / 2, Math.max(w / 2, x));
    l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', cx); l.setAttribute('y2', 22); r.setAttribute('x', cx - w / 2); r.setAttribute('y', 2); r.setAttribute('width', w); t.setAttribute('x', cx); t.setAttribute('y', 16); });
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
    /* pista: os 10 primeiros, trocando a medida nos botões */
    const pista = ms => '<div class="pst">' + ms.map((m, k) => '<input type="radio" name="pst" id="pst' + k + '"' + (k ? '' : ' checked') + '><label for="pst' + k + '">' + m[0] + '</label>').join('') + ms.map((m, k) => { const [, ls, val, a, b] = m, mx = ls.length ? val(ls[0]) : 1; return '<div class="pst-l" data-k="' + k + '">' + (ls.length ? ls.slice(0, 10).map((e, i) => '<button type="button" data-eq="' + esc(e.r) + '"><em>' + (i + 1) + 'º</em><span><b>' + esc(curto(e.r)) + '</b><small>' + esc(e.q.te + ' · ' + e.q.b) + '</small></span><i><i style="width:' + Math.max(4, val(e) / mx * 100).toFixed(1) + '%"></i></i><span><b>' + a(e) + '</b><small>' + b(e) + '</small></span></button>').join('') : '<p class="cg-vz">Sem equipes.</p>') + '</div>'; }).join('') + '</div>';
    /* topo: linha da meta (uma bolinha por equipe), quem cobrar e placar */
    const t0 = top[0], v0 = vol[0], m0 = media[0], p0 = pior[0];
    // ranking: as 10 que mais devem, uma por linha
    const dez = devem.slice().sort((a, b) => (b.m - b.re) - (a.m - a.re)).slice(0, 10), mxF = dez.length ? dez[0].m - dez[0].re : 1, cor = q => q >= .75 ? '#f4c15d' : '#ff8095';
    const linha = '<div class="dz-rk">' + dez.map((e, i) => '<button type="button" data-eq="' + esc(e.r) + '" style="--c:' + cor(pc(e)) + '"><b>' + (i + 1) + 'º</b><strong>' + esc(curto(e.r)) + '</strong><i><u style="width:' + ((e.m - e.re) / mxF * 100).toFixed(1) + '%"></u></i><em>' + mil(e.m - e.re) + '</em><small>' + pct1(pc(e)) + ' da meta</small></button>').join('') + '</div>';
    const cd = (cor, t, e, v, s) => e ? '<button type="button" style="--c:' + cor + '" data-eq="' + esc(e.r) + '"><small>' + t + '</small><strong>' + v + '</strong><b>' + esc(curto(e.r)) + '</b><span>' + s + '</span></button>' : '';
    return cbQuadroDest(cbDados(R)) + avisoSemMeta(E.filter(e => !e.m && e.re > 0)) + '<section class="dz"><header><div><small>Falta para a meta</small><strong>' + (devem.length ? mil(tot) : 'Nada') + '</strong><span><b>' + devem.length + ' equipes</b> abaixo da meta até o dia, contando as de valor fixo</span></div><p><i style="--c:#ff8095"></i>menos de 75% da meta <i style="--c:#f4c15d"></i>75 a 99%</p></header><small class="dz-t">Quem mais deve · as 10 primeiras</small>' + linha +
      '<div class="dz-pl">' + cd('#7fd8a4', 'Melhor atingimento', t0, t0 ? pct1(pc(t0)) : '', t0 ? mil(t0.re) : '') + cd('#f6a57a', 'Maior produção', v0, v0 ? mil(v0.re) : '', v0 ? pct1(pc(v0)) + ' da meta' : '') + cd('#e9a8d0', 'Maior média por dia', m0, m0 ? mil(med(m0)) : '', m0 ? pct1(pc(m0)) + ' da meta' : '') + cd('#ff8095', 'Mais distante da meta', p0, p0 ? pct1(pc(p0)) : '', p0 ? 'faltam ' + mil(p0.m - p0.re) : '') + '</div></section><div class="cg-grid">' + box('Corrida do mês', 'Os 10 primeiros; escolha o que comparar', pista([['% da meta', top, pc, e => pct1(pc(e)), e => mil(e.re)], ['Produção', vol, e => e.re, e => mil(e.re), e => pct1(pc(e)) + ' da meta'], ['Média por dia', media, med, e => mil(med(e)), e => mil(e.re) + ' no mês']]), 1) +
      box('Constância × resultado', 'Constante = produziu em 80% ou mais dos dias com meta. Toque numa caixa para ver as equipes', caixas(comp), 1) +
      box('Onde está o que falta', 'Cada bloco é uma equipe: quanto maior, mais falta. Toque para abrir', blocos(devem, tot), 1) +
      box('Como as equipes se espalham', 'Meta até o dia. Toque num grupo para ver as equipes', grupos(comp), 1) +
      box('10 piores', 'Toque para ver o dia a dia', lista(pior, e => rs(e.re) + ' · ' + pct1(pc(e)))) +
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
    /* totais: por base (coluna da direita) e por dia (linha de baixo) */
    const somaDe = (b, ds) => { let mt = 0, r = 0; for (const l of L) if (!b || l.q.b === b) for (const x of l.ds) if (ds.includes(x.d)) { mt += x.m; r += x.r; } return [mt, r]; };
    const celT = (nome, [mt, r]) => '<td class="tt' + (mt ? ' cg-c-' + tom(div(r, mt)) : '') + '" title="' + esc(nome + ' · ' + brl(r) + (mt ? ' de ' + brl(mt) + ' · ' + pct1(div(r, mt)) : '')) + '">' + esc(rs(r).replace('R$ ', '')) + '</td>';
    const mapa = '<div class="cg-mapa cg-mt2"><table class="bk-t"><thead><tr><th>Base</th>' + dias.map(d => '<th>' + d.slice(8) + '</th>').join('') + '<th class="tt">Total base</th></tr></thead><tbody>' + bases.map(b => '<tr><th>' + esc(b) + '</th>' + dias.map(d => { let mt = 0, r = 0; for (const l of L) if (l.q.b === b) for (const x of l.ds) if (x.d === d) { mt += x.m; r += x.r; } const q = div(r, mt); return mt ? '<td class="cg-c-' + tom(q) + '" title="' + esc(b + ' · ' + dSem(d) + ' · ' + brl(r) + ' de ' + brl(mt) + ' · ' + pct1(q)) + '">' + esc(rs(r).replace('R$ ', '')) + '</td>' : '<td title="' + esc(b + ' · ' + dSem(d) + ' · sem meta') + '">·</td>'; }).join('') + celT(b + ' no mês', somaDe(b, dias)) + '</tr>').join('') + '</tbody><tfoot><tr><th>Total dia</th>' + dias.map(d => celT(dSem(d), somaDe('', [d]))).join('') + celT('Total do mês', somaDe('', dias)) + '</tr></tfoot></table></div>';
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
    return '<div class="cg-grid">' + placar(E).replace('<!--topo-->', '<header class="cg-ph cg-b-' + tom(p) + '">' + frase.replace(/^<p[^>]*>|<\/p>$/g, '') + '<small>Meta do mês <b>' + mil(mm) + '</b> · ' + (re >= m ? 'sobram ' : 'faltam ') + '<b>' + mil(Math.abs(re - m)) + '</b> sobre o previsto até o dia</small></header>') + box('Produção dia a dia', tDias, diaAlt(R, areaDias(L, D, D0)), 1) + box(tMes, 'Quanto cada área já fez e quanto falta', meiaLua(E)) + box(tBases, '% da meta até o dia · toque para ver só a base', radar(E)) + box('O mês num olhar', 'Cada quadro é um dia', calendarios(L, D, D0, porDia), 1) + cartoesArea(E) +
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
    return '<p class="cg-fr cg-b-' + tom(div(bat, comM.length) >= .5 ? 1 : .9) + '"><b>' + bat + ' de ' + comM.length + '</b> equipes bateram a meta até ' + dSem(D0) + '; <b>' + (comM.length - bat) + '</b> estão abaixo.</p><p class="cg-lg">Período: <b>' + dSem(de || R.D[0]) + '</b> até <b>' + dSem(D0) + '</b></p><div class="cg-bar"><button type="button" class="btn sm" data-pg="xlsx">Baixar em Excel</button><span>' + ls.length + ' equipes no período</span></div>' + box('Parede das equipes', 'Todas de uma vez, por área e base, da melhor para a pior', alterna('eq', 'Parede', parede(E, R.L, D0), 'Diário', svDiarioCx(Rp)), 1);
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

  /* ===== Serviços (volumetria GOMAN): volume contra a meta das planilhas do mês, para cobrar ===== */
  /* meta por equipe de construção e por dia útil (sábado vale meio), igual nas planilhas das bases */
  const SV_TAXA = { POSTES: 1.52, CABOS: 140 }, SV_MAPA = {"RETIRAR CONDUTOR NU ALUMINIO < 1/0 LM":"RET CABOS","RETIRAR POSTE 7 A 9M FECHAR CAVA LM":"RET POSTES","INSTALAR POSTE 7 A 9M LM":"POSTES","INSTALAR JUMPER OU PASSAGEM NEUTRO LM":"INST JUMPER","INSTALAR CONDUTOR ISOLADO BT 3#35(35) LM":"CABOS","INSTALAR ESTRUTURA SECUNDARIA LM":"INST ESTRUTURA","INSTALAR POSTE 10 A 14M LM":"POSTES","INSTALAR ESTAI DE SUBSOLO RD BR LM":"ESTAI","INSTALAR ESTRUT PRIM CRUZETA DUPLA LM":"INST ESTRUTURA","RETIRAR POSTE 10 A 14M FECHAR CAVA LM":"RET POSTES","RETIRAR CONDUTOR NU ALUMINIO = 1/0 LM":"RET CABOS","INSTALAR ESTRUT PRI CRUZETA SIMPLES LM":"INST ESTRUTURA","INSTALAR CONDUTOR NU ALUMINIO = 1/0 LM":"CABOS","INST MEDIDOR ELETRONICO LM":"CLIENTES","INSTALAR ESTRUT TRAFO DIST 2F POSTE LM":"TRAFOS","INSTALAR ESTAI DE ANCORA RD LM":"ESTAI","INSTALAÇÃO DE RAMAL LN":"CABOS","INSTALAR CONDUTOR ISOLADO BT 3#70(70) LM":"CABOS","INSTALAR ESTRUT TRAFO DIST 1F POSTE LM":"TRAFOS","INSTALAR ESTAI DE ANCORA RD 3P LM":"ESTAI","INSTALAR ESTRUTURA RELIGADOR RD LM":"INST RELIGADOR","INSTALAR PARA-RAIOS 4P LV":"INST PARA-RAIOS","TURMA LV INST POSTE EST AMAR 2-3F 4P LV":"DISPONIBILIDADE","INST ESTR CRUZ AMAR DUP 4P LV":"INST ESTRUTURA","INST ESTR CRUZ SUSP DUP 4P LV":"INST ESTRUTURA","INSTALAR CHAVE FUSIVEL 4P LV":"INST CHAVE","INSTALAR TRAFO DIST POSTE LM":"TRAFOS","INSTALAR RELIGADOR RD POSTE LM":"INST RELIGADOR","INSTALAR PARA-RAIOS LM":"INST PARA-RAIOS","INSTALAR PARA-RAIOS BT LM":"INST PARA-RAIOS","INST ESTRUT TRAFO DIST 1F FN POSTE LM":"TRAFOS","INST ESTRUT TRAFO DIST 3F POSTE LM":"TRAFOS","INSTALAR CONDUTOR NU ALUMINIO > 1/0 LM":"CABOS","RETIRAR CONDUTOR NU ALUMINIO > 1/0 LM":"RET CABOS","INST CONDUTOR ISOLADO BT 1#35(35) LM":"CABOS","INSTALAR ESTRUT TRAFO DIST 3F POSTE LM":"TRAFOS","RETIRAR COND ISOLADO AL BT 3#35(35) LM":"RET CABOS","INSTALAR RAMAL CABO MULTIP ATE 16MM² LM":"CABOS","INSTALAR CONDUTOR ISOLADO BT 2#35(35) LM":"CABOS","INST COND COB RD COMPACTA 185MM2 LM":"CABOS","RETIRAR COND ISOLADO AL BT 2#35(35) LM":"RET CABOS","RETIRAR COND ISOLADO AL BT 3#70(70) LM":"RET CABOS","RETIRAR PARA-RAIOS LM":"RET PARA-RAIOS","RETIRAR PARA-RAIO BT LM":"RETI PARA-RAIOS","INST ESTR CRUZ AMAR SIM 4P LV":"INST ESTRUTURA","INSTALAR POSTE 15 A 19M LM":"POSTES","INST RELIGADOR DIST 1F BASE C LM":"INST RELIGADOR","INSTALAR CONDUTOR NU ALUMINIO < 1/0 LM":"CABOS","INST RELIGADOR DIST 1F BASE C LV CADASTRO":"INST RELIGADOR LV","INST RELIGADOR DIST 1F BASE C LV":"INST RELIGADOR LV","INST CONDUTOR ISOLADO BT 3#120(70) LM":"CABOS","INST COND COBERTO RD COMPACTA 35MM2 LM":"CABOS","MONTAGEM DE PADRAO COMPLETO STC":"PADRÃO","INST ESTRUTURA SECUNDARIA LM":"INST ESTRUTURA","RET ESTRUTURA SECUNDARIA LM":"RET ESTRUTURA","INST POSTE CONCRETO ATE 14M LM":"POSTES","INST ESTAI SUBSOLO BASE REFORCADA LM":"ESTAI","INSTALAÇÃO DE MEDIDOR LN":"CLIENTES","INST COND NU ALUMINIO <= 1/0 LM":"CABOS","INST CHAVE FUSIVEL 15/25KV LM":"INST CHAVE","INSTALAR CONDUTOR NU ALUMINIO >1/0 LM":"CABOS","RETIRAR CONDUTOR NU ALUMINIO< 1/0 LM":"RET CABOS","INST COND COB RDC 50MM2 LM":"CABOS","RET COND NU ALUMINIO <= 1/0 LM":"RET CABOS","INST COND 4PLEX BT 3X10(10)-3X120(70) LM":"CABOS","INST ESTR CP TRAFO DT 3F LM":"TRAFOS","INSTALAR RAMAL CABO MULTIP > 16MM² LM":"CABOS","CONECTAR RAMAL LIGACAO 3F LM":"CABOS","DESCONECTAR RAMAL LIGAÇÃO 3F LM":"RET CABOS","INSTALAR ISOLADOR/PINO CONSTRUCAO LM":"INST ISOLADOR","TURMA LM EM ATEND EMERGÊNCIA 6H":"DISPONIBILIDADE","INSTALAR CONDUTOR ISOLADO BT 2#25(25) LM":"CABOS","INSTALAR ISOLADOR PINO/PILAR TAN LM":"INST ISOLADOR","PODAR OU CORTAR ARVORE AREA URBANA LM":"PODA","INST ESTR CP TRAFO DT 2F FF LM":"TRAFOS","INST COND 3PLEX BT 2X10(10)-2X35(35) LM":"CABOS","INST COND NU ALUMINIO <= 1/0 LV":"CABOS LV","INST COND NU ALUMINIO > 1/0 LM":"CABOS","INST COND NU ALUMINIO < 1/0 LM":"CABOS","INST ESTR CP TRAFO DT 1F FN LM":"TRAFOS","INSTALAR POSTE > 19M LM":"POSTES","RETIRAR POSTE 15 A 19M FECHAR CAVA LM":"RET POSTES","RETIRAR POSTE > 19M FECHAR CAVA LM":"RET POSTES","INSTALAR ESPACADOR REDE SECUNDARIA LM":"INST ESPAÇADOR","INST COND COB RD COMPACTA 150MM2 LM":"CABOS","INST COND COB RD COMPACTA 70MM2 LM":"CABOS","INST COND COB RD COMPACTA 95MM2 LM":"CABOS","INST COND COB RDC <= 70MM2 4P LV":"CABOS LV","INST COND COB RDC > 70MM2 4P LV":"CABOS LV","INST COND COB RDC 185MM2 4P LV":"CABOS LV","INST COND COB RDC 50MM2 4P LV":"CABOS LV","INST COND ISOL BT <= 1X25MM² POST MET LM":"CABOS","INST COND ISOL BT <= 2X25MM² POST MET LM":"CABOS","INST COND NU AL < 1/0 OU 50MM² 4P LV":"CABOS LV","INST COND NU AL > 1/0 OU 50MM² 4P LV":"CABOS LV","INST CONDUTOR ISOLADO BT 1#16(16) LM":"CABOS","INST CONDUTOR ISOLADO BT 1#25(25) LM":"CABOS","INSTALAR CONDUTOR ISOLADO BT 3#25(25) LM":"CABOS","INSTALAR CONDUTOR ISOLADO BT 3#50(50) LM":"CABOS","INSTALAR CONDUTOR NU COBRE LM":"CABOS COBRE","RET COND NU AL < 1/0 OU 50MM² 4P LV":"RET CABOS LV","RET COND NU AL > 1/0 OU 50MM² 4P LV":"RET CABOS LV","RET CONDUTOR ISOLADO BT <=1#16(16) LM":"RET CABOS","RETIRAR COND COB RD COMPACTA 150MM LM":"RET CABOS","RETIRAR COND COB RD COMPACTA 185MM LM":"RET CABOS","RETIRAR COND COBERTO RD COMPACTA 35MM LM":"RET CABOS","RETIRAR COND COBERTO RD COMPACTA 70MM LM":"RET CABOS","RETIRAR COND ISOLADO AL BT 2#25(25) LM":"RET CABOS","RETIRAR COND ISOLADO AL BT 3#120(70) LM":"RET CABOS","INSTALAR ESTRUTURA TRAFO PLATAFORMA LM":"TRAFOS","INSTALAR TRAFO 1000KVA PLATAFORMA LM":"TRAFOS","INSTALAR TRAFO 225 A 500KVA PLATAF LM":"TRAFOS","INSTALAR RELIGADOR DIST 1F POSTE LM":"INST RELIGADOR","INST MEDIDOR ELETRONICO":"CLIENTES","RETIRAR RAMAL 10 ATE 95MM² STC":"RET CABOS","INSTALAR ESTAI ANCORA RD 4P LV":"ESTAI ANCORA LV","RETIRAR COND ISOLADO AL BT 3#50(50) LM":"RET CABOS","RETIRAR CONDUTOR NU COBRE < 50MM² LM":"RET CABOS COBRE","RETIRAR CONDUTOR NU COBRE = 50MM² LM":"RET CABOS COBRE","RETIRAR CONDUTOR NU COBRE > 50MM² LM":"RET CABOS COBRE","RETIRAR JUMPER OU PASSAGEM NEUTRO 4P LV":"RET JUMPER LV","INST JUMPER OU PASSAGEM NEUTRO 4P LV":"INST JUMPER LV","INST CHAVE BY-PASS 4P LV":"INST CHAVE","RETIRAR PARA-RAIOS 4P LV":"RETIRAR PARA-RAIOS LV","TURMA LV INST RELIGADOR RD 4P LV":"INST RELIGADOR LV","INSTALAR C/ TALHA TRAFO DIST POSTE LM":"TRAFOS","RETIRAR MEDIDOR ELETRONICO STC":"CLIENTES","TURMA LV INST RELIGADOR RD 3P LV":"INST RELIGADOR LV","INST POSTE CONCRETO 15 A 22M LM":"POSTES","RET POSTE CONCRETO ATE 14M LM":"RET POSTES","RET POSTE CONCRETO 15 A 22M LM":"RET POSTES","INST ESTAI ANCORA LM":"ESTAI","INST ESTR PRI 2/3F SUS/PAS DP CRUZ DP LM":"INST ESTRUTURA","INST ESTR PRI 2/3F SUS/PAS SP CRUZ SP LM":"INST ESTRUTURA","INST ESTR PRI 1F SUSP/PAS DP S/CRUZ LM":"INST ESTRUTURA","RET ESTR PRI 2/3F SUS/PAS SP CRUZ SP LM":"RET ESTRUTURA","INST ISOLADOR PINO/PILAR LM":"INST ISOLADOR","INST COND NU ALUMINIO > 1/0 LV":"CABOS LV","INST COND COBERTO RDC 95-185 MM2 LM":"CABOS","INST COND COBERTO RDC 35-70 MM2 LV":"CABOS LV","INST COND COBERTO RDC 95-185 MM2 LV":"CABOS LV","INST COND COBERTO RDC 35-70 MM2 LM":"CABOS","INST COND 2PLEX BT 1X10(10)-1X35(35) LM":"CABOS","RET COND 2PLEX BT 1X10(10)-1X35(35) LM":"RET CABOS","RET COND 3PLEX BT 2X10(10)-2X35(35) LM":"RET CABOS","RET COND 4PLEX BT 3X10(10)-3X120(70) LM":"RET CABOS","INST COND NU COBRE > 50MM² LM":"CABOS COBRE","INST COND NU COBRE <= 50MM² LM":"CABOS COBRE","RET COND NU ALUMINIO <= 1/0 LV":"RET CABOS LV","RET COND NU ALUMINIO > 1/0 LV":"RET CABOS LV","RET COND COBERTO RDC 95-185 MM2 LM":"RET CABOS","RET COND COBERTO RDC 35-70 MM2 LM":"RET CABOS","RET COND COBERTO RDC 35-70 MM2 LV":"RET CABOS LV","INST JUMPER EM CONDUTOR LM":"INST JUMPER","INST CHAVE FUSIVEL RELIG LM":"INST CHAVE","INST RELIGADOR/SECCIONADOR 3F LM":"INST RELIGADOR","INST ESTR CP TRAFO DT PLATAFORMA LM":"TRAFOS","INST PARA-RAIOS BT LM":"INST PARA-RAIOS","INST PARA-RAIOS MT LM":"INST PARA-RAIOS","INST TRAFO DT POSTE/PLATAF 1/2F LM":"TRAFOS","INST TRAFO DT POSTE/PLATAF 3F LM":"TRAFOS","RET ESTR CP TRAFO DT 2F FF LM":"RET ESTRUTURA","RET PARA-RAIOS MT LM":"RET PARA-RAIOS","RET PARA-RAIOS BT LM":"RET PARA-RAIOS","INST RELIGADOR 1F POSTE LM":"INST RELIGADOR","TURMA LM ATE 36,2KV 5H CAM EM DISP":"DISPONIBILIDADE","TURMA LM 5H CAM EM ATEND EMERGENCIA":"DISPONIBILIDADE","TURMA LV INST POSTE ESTRUT PRIMARIA LV":"INST ESTRUTURA LV","INST ESTR PRI 2/3F ANC/AMA DP CRUZ DP LV":"INST ESTRUTURA LV","INST ESTR PRI 2/3F SUS/PAS DP CRUZ DP LV":"INST ESTRUTURA","INST ESTR PRI 2/3F SUS/PAS SP CRUZ SP LV":"INST ESTRUTURA","RET ESTR PRI 2/3F ANC/AMA DP CRUZ DP LV":"RET ESTRUTURA","RET ESTR PRI 2/3F SUS/PAS SP CRUZ SP LV":"RET ESTRUTURA","INST ISOLADOR PINO/PILAR LV":"INST ISOLADOR LV","RET ISOLADOR PINO/PILAR LV":"RET ISOLADOR","RET COND NU ALUMINIO > 1/0 LM":"RET CABOS","RET COND NU COBRE <= 50MM*2 LM":"RET CABOS COBRE","RET COND NU COBRE":"RET CABOS COBRE","RET COND NU COBRE > 50MM² LM":"RET CABOS COBRE","RET JUMPER EM CONDUTOR LV":"RET JUMPER LV","INST JUMPER EM CONDUTOR LV":"INST JUMPER LV","INST PARA-RAIOS MT LV":"INST PARA-RAIOS","RET CHAVE FUSIVEL 15/25KV LV":"RET CHAVE","INST CHAVE FUSIVEL 15/25KV LV":"INST CHAVE","RET PARA-RAIOS MT LV":"RET PARA-RAIOS LV","TURMA LV INST RELIGADOR/SECCIONAD 3F LV":"INST RELIGADOR LV","TURMA LV ATE 36,2KV 4H CESTO DP EM DISP":"DISPONIBILIDADE","RET ESTR CP TRAFO DT 3F LM":"RET TRAFO","INST TRAFO DT C/ TALHA MANUAL LM":"TRAFOS","INST POSTE CONCRETO MAIOR/IGUAL 23M LM":"POSTES","RET POSTE CONCRETO MAIOR/IGUAL 23M LM":"RET POSTES","INST POSTE DE FIBRA 7 A 19M LM":"POSTES","INST POSTE DE FIBRA DT 7 A 19M LM":"POSTES","INST POSTE MET QUAD 5 OU 7M RD LM":"POSTES","RET POSTE DE FIBRA 7 A 19M LM":"RET POSTES","INST POSTE DE FIBRA MAIOR/IGUAL 20M LM":"POSTES","RET POSTE DE FIBRA MAIOR/IGUAL 20M LM":"RET POSTES","RET POSTE DE MADEIRA LM":"RET POSTES","RET JUMPER EM CONDUTOR LM":"RET JUMPER","INST ESTR PRI 2/3F ANC/AMA SP CRUZ DP LM":"INST ESTRUTURA","INST ESTR PRI 2/3F ANC/AMA DP CRUZ DP LM":"INST ESTRUTURA","RET ESTR PRI 2/3F ANC/AMA DP CRUZ DP LM":"RET ESTRUTURA","INST ESTR PRI 1F ANC/AMA SP S/CRUZ LM":"INST ESTRUTURA","INST ESTR PRI 1F ANC/AMA DP S/CRUZ LM":"INST ESTRUTURA","INST ESTR PRI 2/3F SUS/PAS SP S/CRUZ LM":"INST ESTRUTURA","INST ESTR PRI 2/3F ANC/AMA SP S/CRUZ LM":"INST ESTRUTURA","INST COND ISOL MT ATE 3X185MM²+3/8\" LM":"CABOS","RET COND ISOL MT ATE 3X185MM²+3/8\" LM":"RET CABOS","RET COND ISOL BT <= 1X25MM² POST MET LM":"RET CABOS","RET COND ISOL BT <= 2X25MM² POST MET LM":"RET CABOS","RET MEDIDOR ELETRONICO LM":"CLIENTES","INST/RET BIG JUMPER LM":"INST JUMPER","INST ESTR PRI 1F SUSP/PAS SP S/CRUZ LM":"INST ESTRUTURA","INST RELIGADOR 1F POSTE LV":"INST RELIGADOR LV","INST COND NU COBRE":"CABOS COBRE","RET COND NU COBRE > 50MM² LV":"RET CABOS COBRE LV","INST COND NU COBRE <= 50MM² LV":"CABOS COBRE LV","RET COND NU COBRE <= 50MM² LV":"RET CABOS COBRE LV","RET COND COBERTO RDC 95-185 MM2 LV":"RET CABOS LV","INST/RET BIG JUMPER LV":"INST JUMPER LV","INST RELIGADOR 1F LM":"INST RELIGADOR","INST COND NU COBRE > 50MM*2 LM":"CABOS COBRE","RET COND NU COBRE > 50MM*2 LM":"RET CABOS COBRE","INST COND NU COBRE <= 50MM*2 LM":"CABOS COBRE","INST ESPACAD/AFASTAD REDE PRI/SEC LM BLQ":"INST ESPAÇADOR","INST COND ISOL MT ATE 3X185MM*2+3/8\" LM":"CABOS","RET COND ISOL MT ATE 3X185MM*2+3/8\" LM":"RET CABOS","INST COND ISOL BT <= 1X25MM*2 POST MET L":"CABOS","RET COND ISOL BT <= 1X25MM*2 POST MET LM":"RET CABOS","INST COND ISOL BT <= 2X25MM*2 POST MET L":"CABOS","RET COND ISOL BT <= 2X25MM*2 POST MET LM":"RET CABOS","PODA ARV MED P >6<12M C LAT (2ML) 3P PO":"PODA","PODA ARV PEQ P<=6M CORT REB (2PR) 3P PO":"PODA","TURMA LM 5H CAM ATEND EMERGENCIAL HE25%":"DISPONIBILIDADE","INST COND NU COBRE > 50MM*2 LV":"CABOS COBRE LV","RET COND NU COBRE > 50MM*2 LV":"RET CABOS COBRE LV","INST COND NU COBRE <= 50MM*2 LV":"CABOS COBRE LV","RET COND NU COBRE <= 50MM*2 LV":"RET CABOS COBRE LV"};
  const svNz = s => String(s).toUpperCase().replace(/\s+/g, ' ').trim(), svN = (v, c) => (+v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 0 : c });
  let svHistMes = null;
  function svTela(R) {
    const D0 = R.D0, peso = d => { const w = new Date(d + 'T12:00:00').getDay(); return w === 0 ? 0 : w === 6 ? .5 : 1; };
    const L = R.L.filter(l => l.q.ar === 'GOMAN' && l.q.tp !== 'DISP');
    if (!L.length) return '<div class="dcard"><p>A volumetria é do GOMAN. Tire o filtro de área para ver.</p></div>';
    const [ano, mes] = D0.split('-').map(Number); let resta = 0; for (let i = +D0.slice(8) + 1, u = new Date(ano, mes, 0).getDate(); i <= u; i++) resta += peso(D0.slice(0, 8) + String(i).padStart(2, '0'));
    const grupos = new Map(), eqs = []; let fora = 0;
    for (const l of L) {
      const obra = /CONSTRU/i.test(l.q.te), e = { r: l.q.r, b: l.q.b, te: l.q.te, obra, POSTES: 0, CABOS: 0, dias: 0, d: [] };
      for (const x of l.ds) { if (x.d > D0) continue; if (x.m > 0) e.dias += peso(x.d);
        const sv = (l.q.prod && l.q.prod.s && l.q.prod.s[x.d.slice(8)]) || [], dia = { d: x.d, POSTES: 0, CABOS: 0, s: sv };
        for (const [nome, q, v, cid] of sv) { const g = SV_MAPA[svNz(nome)] || (/^PODA|^ELIMINAR ÁRVORE/.test(svNz(nome)) ? 'PODA' : 'OUTROS'); if (g === 'OUTROS') fora++; if (g === 'POSTES' || g === 'CABOS') { e[g] += q; dia[g] += q; }
          const G1 = grupos.get(g) || grupos.set(g, { q: 0, v: 0, s: new Map() }).get(g); G1.q += q; G1.v += v; const S = G1.s.get(nome) || G1.s.set(nome, { q: 0, v: 0, e: new Map(), c: new Set() }).get(nome); S.q += q; S.v += v; S.e.set(l.q.r, (S.e.get(l.q.r) || 0) + q); if (cid) S.c.add(cid); }
        if (sv.length || x.m > 0) e.d.push(dia); }
      eqs.push(e);
    }
    /* base: Avanço Físico do SGPO (sem poda) + nota MEPE da aba FATURAMENTO (70% R$, 20% postes, 10% cabos) */
    const todas = eqs.filter(e => !/PODA/i.test(e.te));
    for (const e of todas) { const l = L.find(x => x.q.r === e.r); e.M = 0; e.R = 0; e.dm = new Map(); for (const x of l.ds) if (x.d <= D0) { e.M += x.m; e.R += x.r; e.dm.set(x.d, x); }
      e.f = {}; for (const d of e.d) for (const [nome, q, v] of d.s) { const g = SV_MAPA[svNz(nome)] || (/^PODA|^ELIMINAR ÁRVORE/.test(svNz(nome)) ? 'PODA' : 'OUTROS'), o = e.f[g] || (e.f[g] = { q: 0, v: 0, d: new Map(), s: new Map() }); o.q += q; o.v += v; o.d.set(d.d, (o.d.get(d.d) || 0) + q); o.s.set(nome, (o.s.get(nome) || 0) + q); }
      e.peso = new Map(l.ds.filter(x => x.m > 0 && x.d <= D0).map(x => [x.d, peso(x.d)]));
      e.pR = e.M ? e.R / e.M : 0; e.pP = e.dias ? e.POSTES / (SV_TAXA.POSTES * e.dias) : 0; e.pC = e.dias ? e.CABOS / (SV_TAXA.CABOS * e.dias) : 0; e.n = .7 * e.pR + .2 * e.pP + .1 * e.pC; e.cl = svClasse(e.n); }
    SV = { todas, D0, resta };
    const bases = [...new Set(todas.map(e => e.b))].sort(); if (!bases.includes(svBase)) svBase = '';
    return '<div class="sv"><div class="cg-abas sv-bases" role="group" aria-label="Base">' + [''].concat(bases).map(b => '<button type="button" data-svb="' + esc(b) + '" aria-pressed="' + (b === svBase) + '">' + (b ? esc(b) : 'Todas as bases') + '</button>').join('') + '</div><div class="sv-corpo">' + svCorpo() + '</div></div>';
  }
  /* Visões copiadas do SGPO (Produção), mais a nota MEPE da planilha de volumetria */
  let SV = null, svBase = '', svFam = 'POSTES', svVis = 'meta', svHist = null;
  const svClasse = n => n >= .99999 ? 'A' : n >= .95 ? 'B' : n >= .9 ? 'C' : 'D', SV_COR = { A: '#12914a', B: '#5f9e1f', C: '#e59400', D: '#c8102e' };
  const svPc = q => (Math.floor(q * 1000 + .001) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1 }) + '%';
  const svNome = g => g === 'CLIENTES' ? 'MED' : g.replace(/\s+/g, ' ');
  const svK = v => v >= 1e6 ? 'R$ ' + svN(v / 1e6, 2) + ' Mi' : v >= 1000 ? svN(v / 1000) + ' Mil' : svN(v);
  const svDm = d => d.slice(8) + '-' + ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][+d.slice(5, 7) - 1];
  const svSem = d => ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'][new Date(d + 'T12:00:00').getDay()];
  const svCard = (t, corpo, cls) => '<section class="sg-c ' + (cls || '') + '"><h4>' + t + '</h4>' + corpo + '</section>';
  const svBtEq = e => '<button type="button" class="sv-eq" data-eq="' + esc(e.r) + '" data-dia="geral">' + esc(e.r) + '</button>';
  /* coluna em cápsula, como no SGPO: trilho cinza, preenchimento e traço da meta */
  const svCap = (itens, max) => '<div class="sg-caps">' + itens.map(x => '<' + (x.eq ? 'button type="button" data-eq="' + esc(x.eq) + '" data-dia="geral"' : 'div') + ' class="sg-cap" title="' + esc(x.dica || '') + '"><em>' + (x.topo || '') + '</em><span><i style="height:' + Math.min(100, x.v / max * 100).toFixed(1) + '%' + (x.cor ? ';background:' + x.cor : '') + '"></i>' + (x.m ? '<u style="bottom:' + Math.min(100, x.m / max * 100).toFixed(1) + '%"></u>' : '') + '</span><small>' + x.rot + '</small></' + (x.eq ? 'button' : 'div') + '>').join('') + '</div>';
  const svArco = (q, rot, sub) => { const a = Math.PI * (1 - Math.min(q, 1.25) / 1.25), m = Math.PI * (1 - 1 / 1.25), P = (g, r) => (100 + r * Math.cos(g)).toFixed(1) + ' ' + (100 - r * Math.sin(g)).toFixed(1); return '<div class="sg-arco"><svg viewBox="0 0 200 122" role="img" aria-label="' + rot + ' ' + svPc(q) + '"><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--sunken)" stroke-width="22" stroke-linecap="round"/><path d="M20 100A80 80 0 0 1 ' + P(a, 80) + '" fill="none" stroke="' + (q >= .99999 ? '#12914a' : '#c8102e') + '" stroke-width="22" stroke-linecap="round"/><path d="M' + P(m, 66) + 'L' + P(m, 94) + '" stroke="currentColor" stroke-width="3"/><text x="100" y="98" text-anchor="middle" font-size="28" font-weight="900" fill="currentColor">' + svPc(q) + '</text></svg><b>' + rot + '</b><small>' + sub + '</small></div>'; };
  function svDados() {
    const { D0 } = SV, T = SV.todas.filter(e => !svBase || e.b === svBase), ds = []; for (let d = 1; d <= +D0.slice(8); d++) ds.push(D0.slice(0, 8) + String(d).padStart(2, '0'));
    const dia = ds.map(d => T.reduce((a, e) => { const x = e.dm.get(d); if (x) { a.r += x.r; a.m += x.m; } return a; }, { d, r: 0, m: 0 }));
    const M = dia.reduce((t, x) => t + x.m, 0), R = dia.reduce((t, x) => t + x.r, 0), comMeta = dia.filter(x => x.m > 0), uteis = comMeta.reduce((t, x) => t + (svSem(x.d) === 'SÁB' ? .5 : 1), 0), mesM = M + (uteis ? M / uteis * SV.resta : 0);
    return { T, D0, ds, dia, M, R, mesM, proj: M ? R * mesM / M : 0 };
  }
  let svMet = 'POSTES', svMesM = 'POSTES';
  const svBts = (atr, lista, atual) => '<div class="cg-abas" role="group">' + lista.map(([k, t]) => '<button type="button" ' + atr + '="' + k + '" aria-pressed="' + (k === atual) + '">' + t + '</button>').join('') + '</div>';
  const svFamilias = T => { const fam = new Map(); for (const e of T) for (const g in e.f) { const o = e.f[g], F1 = fam.get(g) || fam.set(g, { q: 0, td: 0, d: new Map() }).get(g); F1.q += o.q; F1.td += o.d.size; for (const [d, q] of o.d) F1.d.set(d, (F1.d.get(d) || 0) + q); }
    const fixas = ['POSTES', 'CABOS', 'TRAFOS', 'CLIENTES', 'INST ESTRUTURA', 'INST CHAVE'], pos = g => { const i = fixas.indexOf(g); return i < 0 ? 99 : i; }; return new Map([...fam].sort((a, b) => pos(a[0]) - pos(b[0]) || b[1].q - a[1].q)); };
  /* os quatro números que abrem a tela; tocando, mostra o serviço */
  function svTopo(T, fam) {
    const ob = T.filter(e => /CONSTRU/i.test(e.te) && e.dias > 0), dias = ob.reduce((t, e) => t + e.dias, 0);
    const nums = [['POSTES', 'Postes', '', '#83162c'], ['CABOS', 'Cabos', ' m', '#0a5fd6'], ['TRAFOS', 'Trafos', '', '#6b2fd0'], ['CLIENTES', 'Medidores', '', '#007f86']].map(([g, nome, un, cor]) => {
      const o = fam.get(g) || { q: 0, td: 0 }, meta = SV_TAXA[g] ? SV_TAXA[g] * dias : 0, feito = meta ? ob.reduce((t, e) => t + e[g], 0) : 0, q = meta ? feito / meta : 0;
      return { g, nome, un, cor, o, meta, feito, q }; });
    if (!fam.has(svFam)) svFam = fam.keys().next().value || 'POSTES';
    const s = nums.find(x => x.g === svFam), tot = (fam.get(svFam) || { q: 0 }).q;
    const frase = esc(svNome(svFam)) + ': ' + svN(tot) + (svFam.startsWith('CABOS') ? ' metros' : '') + ' no mês' + (s && s.meta ? ' · construção ' + (s.q >= 1 ? 'acima' : 'abaixo') + ' da meta, com ' + svPc(s.q) : '');
    return { frase, cards: '<div class="vl-top">' + nums.map(x => '<button type="button" data-svk="' + x.g + '" aria-pressed="' + (x.g === svFam) + '" style="--c:' + x.cor + '"><small>' + x.nome + '</small><strong>' + svN(x.o.q) + x.un + '</strong><span>média ' + svN(x.o.td ? x.o.q / x.o.td : 0, 2) + ' por equipe-dia</span>' + (x.meta ? '<i><u style="width:' + Math.min(100, x.q * 100).toFixed(0) + '%"></u></i><em>' + svPc(x.q) + ' da meta · construção fez ' + svN(x.feito) + ', meta ' + svN(x.meta) + '</em>' : '<em class="sem">não entra na nota MEPE</em>') + '</button>').join('') + '</div>' };
  }
  function svCorpo() {
    const X = svDados(); if (!X.T.length) return '<div class="dcard"><p>Nenhuma equipe nesse filtro.</p></div>';
    const fam = svFamilias(X.T), topo = svTopo(X.T, fam);
    const atalhos = '<nav class="vl-ir">' + [['vlServ', 'Serviços feitos'], ['vlMeta', 'Metas e equipes'], ['vlMes', 'Mês a mês']].map(([i, t]) => '<button type="button" data-vlir="' + i + '">' + t + '</button>').join('') + '</nav>';
    const parte = (id, html) => '<div class="vl-p" id="' + id + '">' + html + '</div>';
    return '<header class="vl-man"><h3>' + topo.frase + '</h3><p>Até ' + dSem(X.D0) + ' · só GOMAN, sem as equipes de poda</p></header>' + topo.cards + atalhos +
      parte('vlServ', svServ(X, fam)) + parte('vlMeta', svMepe(X)) + parte('vlMes', svMes(X));
  }
  function svServ({ T, ds }, fam) {
    if (!fam.has(svFam)) svFam = fam.keys().next().value || 'POSTES';
    const lista = '<div class="vl-chips">' + [...fam].map(([g, o]) => { const mx = Math.max(...o.d.values(), 1); return '<button type="button" data-svf="' + esc(g) + '" aria-pressed="' + (g === svFam) + '"><small>' + esc(svNome(g)) + '</small><b>' + svN(o.q) + '</b><span class="sg-mini">' + ds.map(d => '<i style="height:' + ((o.d.get(d) || 0) / mx * 22).toFixed(0) + 'px"></i>').join('') + '</span></button>'; }).join('') + '</div>';
    const Fz = fam.get(svFam) || { d: new Map() }, mxF = Math.max(...Fz.d.values(), 1);
    const es = T.filter(e => e.f[svFam] && e.f[svFam].q).sort((a, b) => b.f[svFam].q - a.f[svFam].q), mxQ = es.length ? es[0].f[svFam].q : 1;
    const mx = '<div class="sg-rol sg-alto"><table class="sg-t sg-mx"><thead><tr><th>Equipe</th><th>Base</th><th>Tipo</th><th>Dias em que fez</th><th>Média por dia</th><th>' + esc(svNome(svFam)) + '</th></tr></thead><tbody>' + es.map(e => { const o = e.f[svFam]; return '<tr><th>' + svBtEq(e) + '</th><td>' + esc(e.b) + '</td><td>' + esc(e.te) + '</td><td>' + o.d.size + '</td><td>' + svN(o.q / o.d.size, 2) + '</td><td style="background:hsl(' + Math.round(8 + 112 * Math.sqrt(o.q / mxQ)) + ' 68% 52%);color:#10070a">' + svN(o.q) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    const pico = [...Fz.d].sort((a, b) => b[1] - a[1])[0];
    return box('Qual serviço você quer ver?', 'Como ler: cada ficha tem o total do mês e o ritmo dia a dia · toque para trocar o gráfico e a ordem das equipes', lista, 1) +
      box(esc(svNome(svFam)) + (pico ? ': melhor dia ' + dSem(pico[0]) + ', com ' + svN(pico[1]) : ''), 'Como ler: cada coluna é a quantidade feita no dia', svCap(ds.map(d => ({ v: Fz.d.get(d) || 0, topo: svN(Fz.d.get(d) || 0), rot: d.slice(8) + '<br>' + svSem(d), dica: dSem(d) })), mxF), 1) +
      box('Quem fez ' + esc(svNome(svFam)) + ': ' + es.length + ' equipes', 'Como ler: quanto mais verde, mais a equipe fez · toque na equipe para abrir', mx, 1);
  }
  function svMes({ D0, T }) {
    setTimeout(svMeses, 0);
    const atual = T.reduce((t, e) => t + ((e.f[svFam] || { q: 0 }).q), 0);
    return box(esc(svNome(svFam)) + ' mês a mês', 'Como ler: cada coluna é o que foi feito no mês · o mês atual ainda está parcial', '<div class="sg-meses" data-atual="' + D0.slice(0, 7) + '" data-v="' + atual + '"></div>', 1);
  }
  async function svMeses() {
    const el = document.querySelector('#prdGPag .sg-meses'); if (!el) return;
    try { if (!svHist) { const r = await fetch('/api/doc?c=volumetria&id=historico', { credentials: 'same-origin' }), j = r.ok ? await r.json() : null; if (j && j.existe) svHist = j.dados.meses; } } catch (e) { svHist = null; }
    const at = el.dataset.atual, H = svHist || {}, nomes = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
    const itens = nomes.map((n, i) => { const k = at.slice(0, 4) + '-' + String(i + 1).padStart(2, '0'), h = H[k], v = k === at ? +el.dataset.v : h ? Object.entries((svBase ? h.bases[svBase] || {} : h).g || {}).reduce((t, [g, q]) => svNome(g) === svNome(svFam) ? t + q : t, 0) : 0; return { v, rot: n + (k === at ? '<br>parcial' : ''), topo: !v ? 'sem dado' : svN(v) }; });
    el.innerHTML = svCap(itens, Math.max(...itens.map(x => x.v), 1)) + '<p class="cg-lg">' + (svHist ? 'Janeiro a agosto: banco de volumetria. Setembro a novembro: apontamentos das equipes. Mês atual: Central, ainda incompleto.' : 'Por enquanto o site só tem o mês atual, ainda incompleto. Os meses anteriores ainda não foram carregados.') + '</p>';
  }
  function svLinhaDia(dia) {
    const mxD = Math.max(...dia.map(x => x.r), 1), W = Math.max(dia.length * 56, 560), pt = (x, i) => (28 + i * (W - 56) / Math.max(dia.length - 1, 1)).toFixed(1) + ' ' + (150 - x.r / mxD * 110).toFixed(1);
    return '<div class="sg-rol"><svg viewBox="0 0 ' + W + ' 196" style="min-width:' + W + 'px" role="img" aria-label="Realizado por dia"><path d="M' + dia.map(pt).join('L') + '" fill="none" stroke="#83162c" stroke-width="3" stroke-linejoin="round"/>' + dia.map((x, i) => { const [a, b] = pt(x, i).split(' '); return '<circle cx="' + a + '" cy="' + b + '" r="5" fill="var(--surface)" stroke="#83162c" stroke-width="3"/><text x="' + a + '" y="' + (b - 12) + '" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">' + svK(x.r) + '</text><text x="' + a + '" y="176" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">' + svSem(x.d) + '</text><text x="' + a + '" y="190" text-anchor="middle" font-size="11" fill="currentColor">' + +x.d.slice(8) + '</text>'; }).join('') + '</svg></div>';
  }
  /* Diário da parede: largura toda e escolha da área */
  let sdAr = '', sdR = null, sdDe = 1, sdAte = 31;
  function svDiarioCx(R) {
    sdR = R; const areas = [...new Set(R.L.map(l => l.q.ar))]; if (!areas.includes(sdAr)) sdAr = '';
    const r = sdAr ? Object.assign({}, R, { L: R.L.filter(l => l.q.ar === sdAr) }) : R;
    return '<div class="sg-cx" data-sdc><div class="sg-ar" role="group" aria-label="Área"><span>Área</span>' + [''].concat(areas).map(a => '<button type="button" data-sda="' + a + '" aria-pressed="' + (a === sdAr) + '">' + (a ? AREA_NM[a] || a : 'Todas') + '</button>').join('') + '</div>' + sdPeriodo(+R.D0.slice(8)) + '<div class="sv">' + svDiario(svBaseGeral(r), sdDe, sdAte) + '</div></div>';
  }
  function sdPeriodo(u) {
    if (sdAte > u) sdAte = u; if (sdDe > sdAte) sdDe = sdAte;
    const mes = sdR.D0.slice(5, 7), op = v => Array.from({ length: u }, (_, i) => '<option value="' + (i + 1) + '"' + (i + 1 === v ? ' selected' : '') + '>' + String(i + 1).padStart(2, '0') + '/' + mes + ' ' + svSem(sdR.D0.slice(0, 8) + String(i + 1).padStart(2, '0')) + '</option>').join('');
    return '<div class="sg-ar" role="group" aria-label="Período"><span>Período</span><label>De <select data-sdp="de">' + op(sdDe) + '</select></label><label>Até <select data-sdp="ate">' + op(sdAte) + '</select></label><button type="button" data-sdp="mes" aria-pressed="' + (sdDe === 1 && sdAte === u) + '">Mês todo</button><button type="button" data-sdp="dia" aria-pressed="' + (sdDe === u && sdAte === u) + '">Último dia</button></div>';
  }
  const sdPinta = el => { const c = el.closest('[data-sdc]'); c.outerHTML = svDiarioCx(sdR); };
  document.addEventListener('change', ev => { const x = ev.target.closest && ev.target.closest('#prdGPag select[data-sdp]'); if (!x) return; if (x.dataset.sdp === 'de') { sdDe = +x.value; if (sdAte < sdDe) sdAte = sdDe; } else { sdAte = +x.value; if (sdDe > sdAte) sdDe = sdAte; } sdPinta(x); });
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#prdGPag button[data-sdp]'); if (!b) return; const u = +sdR.D0.slice(8); sdAte = u; sdDe = b.dataset.sdp === 'dia' ? u : 1; if (b.dataset.sdp === 'mes') sdAte = 31; sdPinta(b); });
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#prdGPag [data-sda]'); if (!b) return; sdAr = b.dataset.sda; b.closest('[data-sdc]').outerHTML = svDiarioCx(sdR); });
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#prdGPag .sg-cx{display:grid;gap:10px;min-width:0}#prdGPag .sg-ar{display:flex;flex-wrap:wrap;align-items:center;gap:6px}#prdGPag .sg-ar span{font-weight:800;color:var(--muted);margin-right:4px}#prdGPag .sg-ar button{min-height:40px;padding:0 18px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--fg);font:inherit;font-weight:800;cursor:pointer}#prdGPag .sg-ar button[aria-pressed=true]{background:#6a1224;border-color:#6a1224;color:#fff}#prdGPag .sg-cx .sg-g31{grid-template-columns:minmax(0,1fr)}#prdGPag .sg-cx .sg-alto{max-height:78vh}#prdGPag .sg-ar select{min-height:40px;padding:0 10px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--fg);font:inherit;font-weight:800}#prdGPag .sg-ar label{display:flex;gap:6px;align-items:center;font-weight:700}#prdGPag .sg-dia .sg-tc{position:sticky;right:0;z-index:2;border-left:3px solid #6a1224}#prdGPag .sg-dia tbody .sg-tc,#prdGPag .sg-dia tfoot .sg-tc{background:var(--surface)}#prdGPag .sg-dia thead .sg-tc{z-index:4}#prdGPag .sg-dia tfoot .sg-tc{z-index:3}#prdGPag .sg-cx .sg-lado{grid-template-columns:minmax(300px,380px) minmax(0,1fr);align-items:stretch;align-content:stretch}#prdGPag .sg-cx .sg-lado>.sg-c{display:flex;flex-direction:column}#prdGPag .sg-cx .sg-lado>.sg-c>:last-child{flex:1;align-content:center}#prdGPag .sg-wks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:stretch}#prdGPag .sg-wk{display:grid;grid-template-rows:auto 1fr;gap:6px}#prdGPag .sg-wk h5{margin:0;font-size:12px}#prdGPag .sg-wk .sg-sem{grid-template-columns:minmax(0,1fr)!important;align-content:center;padding:10px 4px}#prdGPag .sg-wk .sg-sem span{padding:3px}#prdGPag .sg-wk .sg-sem span:last-child{order:-1}#prdGPag .sg-wk .sg-sem span:last-child small{display:none}#prdGPag .sg-wk .sg-sem span:last-child b{font-size:24px!important}#prdGPag .sg-wk .sg-sem small{font-size:10px}#prdGPag .sg-wk .sg-sem b{font-size:13px!important}@media (max-width:900px){#prdGPag .sg-cx .sg-lado{grid-template-columns:minmax(0,1fr)}}' }));
  function svDiario(B, de = 1, ate = 31) {
    const no = d => +d.slice(8) >= de && +d.slice(8) <= ate, ds = B.ds.filter(no), dia = B.dia.filter(x => no(x.d)), { D0, mesM, proj } = B;
    const T = B.T.map(e => ds.reduce((a, d) => { const x = e.dm.get(d); if (x) { a.M += x.m; a.R += x.r; } return a; }, { r: e.r, dm: e.dm, M: 0, R: 0 }));
    const M = dia.reduce((t, x) => t + x.m, 0), R = dia.reduce((t, x) => t + x.r, 0);
    const es = T.filter(e => e.M || e.R).sort((a, b) => a.r < b.r ? -1 : 1);
    const cel = (r, m, tc) => (tc ? '<td class="sg-tc">' : '<td>') + '<span class="' + (!m ? 'sm' : r >= m - .5 ? 'ok' : 'no') + '"><small>Meta: ' + brl0(m) + '</small><b>Real: ' + brl0(r) + '</b></span></td>';
    const tab = '<div class="sg-rol sg-alto"><table class="sg-t sg-dia"><thead><tr><th>Equipe</th>' + ds.map(d => '<th>' + svDm(d) + '<small>' + svSem(d) + '</small></th>').join('') + '<th class="sg-tc">Total<small>' + (ds.length === 1 ? '1 dia' : ds.length + ' dias') + '</small></th></tr></thead><tbody>' + es.map(e => '<tr><th>' + svBtEq(e) + '</th>' + ds.map(d => { const x = e.dm.get(d) || { r: 0, m: 0 }; return cel(x.r, x.m); }).join('') + cel(e.R, e.M, 1) + '</tr>').join('') + '</tbody><tfoot><tr><th>Total</th>' + dia.map(x => cel(x.r, x.m)).join('') + cel(R, M, 1) + '</tr></tfoot></table></div>';
    const sem = []; for (const x of dia) { if (!sem.length || svSem(x.d) === 'SEG') sem.push({ r: 0, m: 0, a: x.d }); const s = sem[sem.length - 1]; s.b = x.d; s.r += x.r; s.m += x.m; }
    return '<div class="sg-g31">' + svCard('Diário', tab) + '<div class="sg-lado">' + svCard('Resultado', '<div class="sg-2a">' + svArco(M ? R / M : 0, 'ACUMULADO', brl0(R) + ' de ' + brl0(M)) + svArco(mesM ? proj / mesM : 0, 'PROJEÇÃO DO MÊS', brl0(proj) + ' de ' + brl0(mesM)) + '</div>') +
      svCard('Por semana', '<div class="sg-wks">' + sem.map((s, i) => '<div class="sg-wk"><h5>' + svDm(s.a) + (s.a === s.b ? '' : ' a ' + svDm(s.b)) + '</h5><div class="sg-sem ' + (s.r >= s.m ? 'ok' : 'no') + '"><span><small>META</small><b>' + brl0(s.m) + '</b></span><span><small>REALIZADO</small><b>' + brl0(s.r) + '</b></span><span><small>%</small><b>' + (s.m ? svPc(s.r / s.m) : '—') + '</b></span></div></div>').join('') + '</div>') + '</div></div>';
  }
  function svMepe({ T }) {
    const g = svFam, nomeS = esc(svNome(g)), meta = SV_TAXA[g], ob = T.filter(e => /CONSTRU/i.test(e.te) && e.dias > 0).sort((a, b) => a.n - b.n);
    const col = g === 'POSTES' ? ['Postes (20%)', 'pP', ''] : g === 'CABOS' ? ['Cabos (10%)', 'pC', ' m'] : null;
    const cel = (q, sub) => '<td><b style="color:' + SV_COR[svClasse(q)] + '">' + svPc(q) + '</b><small>' + sub + '</small></td>';
    let mepe = '';
    if (col && ob.length) {
      const tab = '<div class="sg-rol"><table class="sg-t"><thead><tr><th>Equipe</th><th>Nota</th><th>MEPE</th><th>' + col[0] + '</th></tr></thead><tbody>' + ob.map(e => '<tr><th>' + svBtEq(e) + '</th><td><em class="sv-k" style="background:' + SV_COR[e.cl] + '">' + e.cl + '</em></td><td><b>' + svPc(e.n) + '</b></td>' + cel(e[col[1]], svN(e[g]) + ' de ' + svN(meta * e.dias) + col[2]) + '</tr>').join('') + '</tbody></table></div>';
      const classes = '<div class="sg-cls">' + ['A', 'B', 'C', 'D'].map(k => '<span style="background:' + SV_COR[k] + '">' + k + '<b>' + ob.filter(e => e.cl === k).length + '</b></span>').join('') + '</div>', falta = ob.filter(e => e[col[1]] < .99999).length;
      mepe = box(falta ? falta + ' equipes de construção estão abaixo da meta de ' + nomeS : 'Toda a construção bateu a meta de ' + nomeS, 'Como ler: nota MEPE = 70% produção em R$, 20% postes, 10% cabos · esta coluna mostra ' + nomeS, classes + tab, 1);
    }
    const lista = (meta ? ob : T.filter(e => e.f[g] && e.f[g].q)).map(e => meta ? { e, tot: e[g], dias: e.dias } : { e, tot: e.f[g].q, dias: e.f[g].d.size }).sort((a, b) => b.tot / b.dias - a.tot / a.dias);
    if (!lista.length) return mepe + '<div class="dcard"><p>Ninguém fez ' + nomeS + ' nesse filtro.</p></div>';
    const graf = (t, como, v, m, fmt) => { const mx = Math.max(...lista.map(x => Math.max(v(x), m ? m(x) : 0)), 1); return box(t, como, '<div class="sg-vert">' + svCap(lista.map(x => ({ v: v(x), m: m ? m(x) : 0, eq: x.e.r, cor: m ? SV_COR[svClasse(v(x) / m(x))] : '', topo: fmt(v(x)), rot: esc(curto(x.e.r)), dica: x.e.r + ': ' + fmt(v(x)) + (m ? ' de ' + fmt(m(x)) : '') })), mx) + '</div>', 1); };
    const como = meta ? 'Como ler: verde bateu, laranja perto, vermelho abaixo · traço = meta · toque para abrir' : 'Como ler: cada coluna é uma equipe que fez este serviço · sem meta definida aqui · toque para abrir';
    return mepe + graf(nomeS + ': total por equipe', como, x => x.tot, meta ? x => meta * x.dias : null, v => svN(v)) +
      graf(nomeS + ': média por dia' + (meta ? ' · meta de ' + svN(meta, 2) : ''), como, x => x.tot / x.dias, meta ? () => meta : null, v => svN(v, 2));
  }

  /* os mesmos gráficos em Áreas (linha por dia) e em Equipes (diário), com todas as áreas do filtro */
  function svBaseGeral(R) {
    const D0 = R.D0, ds = []; for (let d = 1; d <= +D0.slice(8); d++) ds.push(D0.slice(0, 8) + String(d).padStart(2, '0'));
    const T = R.L.map(l => { const e = { r: l.q.r, M: 0, R: 0, dm: new Map() }; for (const x of l.ds) if (x.d <= D0) { e.M += x.m; e.R += x.r; e.dm.set(x.d, x); } return e; });
    const dia = ds.map(d => T.reduce((a, e) => { const x = e.dm.get(d); if (x) { a.r += x.r; a.m += x.m; } return a; }, { d, r: 0, m: 0 }));
    const M = dia.reduce((t, x) => t + x.m, 0), Rz = dia.reduce((t, x) => t + x.r, 0), com = dia.filter(x => x.m > 0), peso = d => svSem(d) === 'DOM' ? 0 : svSem(d) === 'SÁB' ? .5 : 1;
    const uteis = com.reduce((t, x) => t + peso(x.d), 0); let resta = 0; const [ano, mes] = D0.split('-').map(Number);
    for (let i = +D0.slice(8) + 1, u = new Date(ano, mes, 0).getDate(); i <= u; i++) resta += peso(D0.slice(0, 8) + String(i).padStart(2, '0'));
    const mesM = M + (uteis ? M / uteis * resta : 0);
    return { T, D0, ds, dia, M, R: Rz, mesM, proj: M ? Rz * mesM / M : 0 };
  }
  /* os cartões do resumo ficam parados; só o gráfico troca entre colunas e linha */
  function diaAlt(R, g) {
    const i = g.indexOf('<div class="cg-svg'); if (i < 0) return g;
    return g.slice(0, i) + alterna('ar', 'Colunas', g.slice(i), 'Linha', '<div class="sv">' + svCard('Realizado por dia', svLinhaDia(svBaseGeral(R).dia)) + '</div>');
  }
  const altSel = {};
  function alterna(k, n0, c0, n1, c1) {
    const v = altSel[k] || 0;
    return '<div class="alt" data-alt="' + k + '"><div class="cg-abas" role="group" aria-label="Tipo de gráfico">' + [n0, n1].map((n, i) => '<button type="button" data-altb="' + i + '" aria-pressed="' + (i === v) + '">' + n + '</button>').join('') + '</div><div data-altv="0"' + (v ? ' hidden' : '') + '>' + c0 + '</div><div data-altv="1"' + (v ? '' : ' hidden') + '>' + c1 + '</div></div>';
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('#prdGPag [data-altb]'); if (!b) return; const cx = b.closest('.alt'), v = +b.dataset.altb; altSel[cx.dataset.alt] = v;
    cx.querySelectorAll(':scope>.cg-abas>[data-altb]').forEach(x => x.setAttribute('aria-pressed', x === b)); cx.querySelectorAll(':scope>[data-altv]').forEach(x => x.hidden = +x.dataset.altv !== v);
  });
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#prdGPag [data-vlir]'); if (b) document.getElementById(b.dataset.vlir)?.scrollIntoView({ behavior: 'smooth' }); });
  const svRedesenha = () => { const c = document.querySelector('#prdGPag .sv-corpo'); if (c) c.innerHTML = svCorpo(); };
  document.addEventListener('click', ev => {
    const q = s => ev.target.closest && ev.target.closest('#prdGPag ' + s), b = q('[data-svb]'), v = q('[data-svv]'), m = q('[data-svf]'), k = q('[data-svk]'), t = q('[data-svt]'), n = q('[data-svn]'); if (!b && !v && !m && !k && !t && !n) return;
    if (b) { svBase = b.dataset.svb; document.querySelectorAll('#prdGPag [data-svb]').forEach(x => x.setAttribute('aria-pressed', x === b)); } else if (v) svVis = v.dataset.svv; else if (k) svFam = k.dataset.svk; else if (t) svMet = t.dataset.svt; else if (n) svMesM = n.dataset.svn; else svFam = m.dataset.svf;
    svRedesenha(); if (k) document.getElementById('vlServ')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.addEventListener('change', ev => { const s = ev.target.closest && ev.target.closest('#prdGPag .sg-sel'); if (s) { svFam = s.value; svRedesenha(); } });

  G.usa = R => { ULT = R; };
  G.servicos = R => { ULT = R; return svTela(R); };
  G.painel = R => { ULT = R; return painel(R); };
  G.destaques = R => { ULT = R; return destaques(R); };
  G.cobranca = (R, v) => { ULT = R; return cobranca(R, v); };
  G.equipes = R => { ULT = R; return equipes(R); };

  /* ---- Destaques em abas: resumo, dias parados, raio-X, precisa por dia e conferência ---- */
  let cbEq = '', cbR = null;
  const cbDia = d => d.slice(8) + ' ' + G.dSem(d).split(' ')[1];
  function cbDados(R) {
    const D0 = R.D0, resta = R.D.filter(d => d > D0).reduce((a, d) => a + G.duCal(d), 0);
    const E = G.porEquipe(R).map((e, i) => {
      const l = R.L[i], ate = l.ds.filter(x => x.d <= D0);
      e.par = e.q.tp === 'DISP' ? [] : ate.filter(x => x.m > 0 && !(x.r > 0)).map(x => ({ d: x.d, m: x.m, viu: G.viu(e.r, x.d.slice(8)) }));
      e.vpar = e.par.reduce((a, x) => a + x.m, 0);
      e.falt = ate.filter(x => x.fal > 0).map(x => x.d);
      e.media = e.com ? e.re / e.com : 0; e.melhor = Math.max(0, ...ate.map(x => x.r));
      e.falta = Math.max(0, e.mMes - e.re); e.porDia = resta ? e.falta / resta : 0;
      return e;
    });
    return { E, D0, resta };
  }
  const cbTopo = (t, n, s) => '<header class="cb-h"><small>' + t + '</small><strong>' + n + '</strong><span>' + s + '</span></header>';
  const cbEqBt = e => '<button type="button" class="cb-eq" data-rx="' + esc(e.r) + '">' + esc(e.r) + '</button>';
  /* calendário: uma linha por equipe, um quadrado por dia; o topo mostra em que dia o problema junta */
  let cbF = 0, cbD = '', cbTodas = false;
  function cbParados({ E, D0 }) {
    const vale = x => !cbF || (cbF === 1 ? !x.viu : x.viu), tem = E.filter(e => e.par.length);
    const todos = tem.flatMap(e => e.par), sem = todos.filter(x => !x.viu), v = L => L.reduce((a, x) => a + x.m, 0);
    const datas = cbR.D.filter(d => d <= D0 && cbR.L.some(l => l.ds.some(x => x.d === d && x.m > 0 && (x.r > 0 || l.q.tp !== 'DISP'))));
    const porDia = datas.map(d => { const L = todos.filter(x => x.d === d && vale(x)); return { d, n: L.length, s: L.filter(x => !x.viu).length, v: v(L) }; });
    const mx = Math.max(1, ...porDia.map(x => x.n)), pior = porDia.slice().sort((a, b) => b.v - a.v).slice(0, 3).filter(x => x.n), totF = v(todos.filter(vale));
    if (cbD && !datas.includes(cbD)) cbD = '';
    const L = tem.map(e => ({ e, p: e.par.filter(vale) })).filter(o => o.p.length && (!cbD || o.p.some(x => x.d === cbD))).map(o => (o.v = v(o.p), o)).sort((a, b) => b.v - a.v);
    const ver = cbTodas ? L : L.slice(0, 20), col = 'grid-template-columns:150px repeat(' + datas.length + ',minmax(0,1fr)) 92px';
    const chip = (k, t, n, val, cls) => '<button type="button" class="' + cls + '" data-cbf="' + k + '" aria-pressed="' + (cbF === k) + '"><small>' + t + '</small><strong>' + mil(val) + '</strong><span>' + n + ' dias de equipe</span></button>';
    const cel = (l, d) => { const x = l.ds.find(y => y.d === d); if (!x || !(x.m > 0 || x.r > 0)) return '<i></i>'; if (x.r > 0) return '<i class="dpc-ok" title="' + esc(cbDia(d) + ' · produziu ' + mil(x.r)) + '"></i>'; const p = { viu: G.viu(l.q.r, d.slice(8)) }; if (cbEspera(l.q.ar, d)) return '<i class="dpc-off" title="' + esc(cbDia(d) + ' · aguardando lançamento') + '"></i>'; return l.q.tp === 'DISP' || !vale(p) ? '<i class="dpc-off"></i>' : '<i class="' + (p.viu ? 'cb-am' : 'cb-vm') + (d === cbD ? ' dpc-sel' : '') + '" title="' + esc(cbDia(d) + ' · zero · meta ' + mil(x.m) + (p.viu ? ' · no SIGA, sem valor lançado' : ' · nada no SGPO nem no SIGA')) + '"></i>'; };
    const linhaDe = new Map(cbR.L.map(l => [l.q.r, l]));
    return cbTopo('Dias parados · meta no dia e produção zero', pior.length ? pior.map(x => cbDia(x.d)).join(', ') : 'Nenhum', pior.length ? (pior.length > 1 ? 'são os dias que mais pesam: ' : 'é o dia que mais pesa: ') + mil(pior.reduce((a, x) => a + x.v, 0)) + ' de ' + mil(totF) : 'nenhum dia parado neste filtro') +
      '<div class="dpc-chips">' + chip(0, 'Tudo', todos.length, v(todos), '') + chip(1, 'Nada no SGPO nem no SIGA · conferir falta', sem.length, v(sem), 'dpc-vm') + chip(2, 'No SIGA, sem valor no SGPO · cobrar lançamento', todos.length - sem.length, v(todos) - v(sem), 'dpc-am') + '</div>' +
      '<div class="dpc-rol"><div class="dpc"><div class="dpc-l dpc-topo" style="' + col + '"><small>Equipes paradas por dia</small>' + porDia.map(x => '<button type="button" data-cbd="' + x.d + '" aria-pressed="' + (x.d === cbD) + '" aria-label="' + cbDia(x.d) + ': ' + x.n + ' equipes paradas"><b>' + (x.n || '') + '</b><i style="height:' + (x.n / mx * 56).toFixed(0) + 'px"><u class="cb-vm" style="height:' + (x.n ? x.s / x.n * 100 : 0).toFixed(0) + '%"></u></i><em>' + x.d.slice(8) + '</em><small>' + G.dSem(x.d).split(' ')[1] + '</small></button>').join('') + '<small>Valor</small></div>' +
      (cbD ? '<p class="dpc-filtro">Mostrando quem parou em ' + cbDia(cbD) + ': ' + L.length + ' equipes <button type="button" data-cbd="' + cbD + '">ver o mês todo</button></p>' : '') +
      ver.map(o => '<div class="dpc-l" style="' + col + '">' + cbEqBt(o.e) + datas.map(d => cel(linhaDe.get(o.e.r), d)).join('') + '<b>' + mil(o.v) + '</b></div>').join('') + '</div></div>' +
      (L.length > 20 ? '<button type="button" class="dpc-mais" data-cbm>' + (cbTodas ? 'Mostrar só as 20 primeiras' : 'Ver as ' + L.length + ' equipes') + '</button>' : '') +
      '<ul class="dpc-leg"><li><i class="cb-vm"></i><span><b>Vermelho: sem nenhum registro.</b> A equipe tinha meta, mas não há produção no SGPO nem sinal no SIGA. Confira se faltou ou se não foi a campo.</span></li><li><i class="cb-am"></i><span><b>Amarelo: trabalhou, mas falta o valor.</b> A equipe aparece no SIGA, mas não há valor lançado. Cobre o lançamento.</span></li><li><i class="dpc-ok"></i><span><b>Verde: produziu.</b> Há valor lançado no dia.</span></li></ul><p class="cb-nt">Toque num dia para ver quem parou; toque no prefixo para abrir o Raio-X. É valor a explicar, não perda confirmada.</p>';
  }
  /* cobrar primeiro: separa o zero que é parada do que parece lançamento junto ou meta já batida */
  let cbFil = 0, cbFilTodas = false;
  function cbFila({ E, D0 }) {
    const linha = new Map(cbR.L.map(l => [l.q.r, l]));
    const L = E.filter(e => e.par.length).map(e => {
      const D = linha.get(e.r).ds.filter(x => x.d <= D0), m = D.reduce((a, x) => a + x.m, 0), r = D.reduce((a, x) => a + x.r, 0);
      const forte = (y, z) => y && y.r > 0 && y.r >= 1.5 * (y.m || z.m);
      const z = D.map((x, i) => x.m > 0 && !(x.r > 0) && !cbEspera(e.q.ar, x.d) ? { d: x.d, m: x.m, colado: forte(D[i - 1], x) || forte(D[i + 1], x) } : null).filter(Boolean);
      const soltos = z.filter(x => !x.colado), col = z.filter(x => x.colado), ok = r >= m, soma1 = a => a.reduce((t, x) => t + x.m, 0);
      const ult = D.slice().reverse().find(x => x.r > 0);
      return { e, D, m, r, z, soltos, ult, v: [ok ? 0 : soma1(soltos), ok ? 0 : soma1(col), ok ? soma1(z) : 0] };
    });
    const soma = k => L.reduce((a, o) => a + o.v[k], 0), qt = k => L.filter(o => o.v[k] > 0).length;
    const G3 = [['Cobrar primeiro', 'abaixo da meta e sem dia forte ao lado', 'dpc-vm'], ['Conferir lançamento', 'o zero está colado num dia muito alto', 'dpc-am'], ['Meta já batida', 'zerou, mas a soma do mês cobre', 'fl-vd']];
    const sel = L.filter(o => o.v[cbFil] > 0).sort((a, b) => b.v[cbFil] - a.v[cbFil]), ver = cbFilTodas ? sel : sel.slice(0, 15);
    const datas = cbR.D.filter(d => d <= D0);
    const frase = o => {
      const n = o.z.length, c = n - o.soltos.length, sab = o.z.filter(x => cbSemDia(x.d) === 'sáb').length;
      return 'Zerou ' + n + (n > 1 ? ' dias' : ' dia') + (sab ? ' (' + sab + ' sábado' + (sab > 1 ? 's' : '') + ')' : '') + (c ? ', ' + c + ' colado' + (c > 1 ? 's' : '') + ' a dia forte' : '') + '. Último dia com produção: ' + (o.ult ? cbDia(o.ult.d) : 'nenhum') + '.';
    };
    const fita = o => {
      const mx = Math.max(1, ...o.D.map(x => Math.max(x.r, x.m)));
      return '<div class="fl-f">' + o.D.map(x => {
        const zz = o.z.find(y => y.d === x.d), mt = x.m > 0 ? '<s style="bottom:' + (x.m / mx * 100).toFixed(0) + '%"></s>' : '';
        const t = esc(cbDia(x.d) + ' · meta ' + (x.m > 0 ? mil(x.m) : 'sem meta') + ' · ' + (x.r > 0 ? 'produziu ' + mil(x.r) : x.m > 0 ? 'ZERO' + (zz && zz.colado ? ', colado a dia forte' : '') : 'folga'));
        return '<i title="' + t + '" class="' + (zz ? (zz.colado ? 'fl-zc' : 'fl-z') : '') + '">' + (x.r > 0 ? '<u class="' + (x.m > 0 && x.r < x.m ? 'fl-ab' : '') + '" style="height:' + Math.max(6, x.r / mx * 100).toFixed(0) + '%"></u>' : '') + mt + '</i>';
      }).join('') + '</div>';
    };
    const eixo = '<div class="fl-l fl-eixo"><span></span><div class="fl-f">' + datas.map(d => '<i class="' + (['sáb', 'dom'].includes(cbSemDia(d)) ? 'fl-fds' : '') + '"><b>' + d.slice(8) + '</b><em>' + cbSemDia(d).charAt(0) + '</em></i>').join('') + '</div><span></span></div>';
    return cbTopo('Cobrar primeiro · quem parou de verdade', mil(soma(0)), qt(0) + ' equipes abaixo da meta com dia zerado que não se explica pelo dia vizinho · o valor é a meta dos dias zerados') +
      '<div class="dpc-chips">' + G3.map((g, k) => '<button type="button" class="' + g[2] + '" data-fil="' + k + '" aria-pressed="' + (cbFil === k) + '"><small>' + g[0] + '</small><strong>' + mil(soma(k)) + '</strong><span>' + qt(k) + ' equipes · ' + g[1] + '</span></button>').join('') + '</div>' +
      '<p class="cb-lg fl-lg"><i class="fl-k1"></i>produziu acima da meta <i class="fl-k2"></i>abaixo da meta <i class="fl-k3"></i>zero a cobrar <i class="fl-k4"></i>zero colado a dia forte <i class="fl-k5"></i>traço: meta do dia</p>' +
      '<div class="vs-rol"><div class="fl">' + eixo + ver.map((o, i) => '<div class="fl-l"><span><em>' + (i + 1) + 'º</em>' + cbEqBt(o.e) + '<small>' + frase(o) + '</small></span>' + fita(o) + '<span class="fl-v"><b>' + mil(o.v[cbFil]) + '</b><small>' + pct1(o.m ? o.r / o.m : 0) + ' da meta até hoje</small></span></div>').join('') + '</div></div>' +
      (sel.length ? '' : '<p class="cb-nt">Nenhuma equipe neste grupo.</p>') +
      (sel.length > 15 ? '<button type="button" class="dpc-mais" data-flm>' + (cbFilTodas ? 'Mostrar só as 15 primeiras' : 'Ver as ' + sel.length + ' equipes') + '</button>' : '') +
      cbNota('Como ler: cada risco em pé é um dia do mês; quanto mais alto, mais a equipe produziu. “Dia forte” é o vizinho que produziu uma vez e meia a meta ou mais. É uma pista para conferir, não prova. Toque no prefixo para abrir o Raio-X.');
  }
  function cbRitmo({ E, resta, D0 }) {
    if (!resta) return cbTopo('Precisa por dia', '–', 'Não há dia útil restante no mês.');
    const L = E.filter(e => e.q.tp !== 'DISP' && e.mMes > 0 && e.falta > .5).map(e => { e.sit = e.porDia <= e.media ? 0 : e.porDia <= e.melhor ? 1 : 2; return e; }).sort((a, b) => b.falta - a.falta);
    const n = [0, 1, 2].map(k => L.filter(e => e.sit === k).length), T = [['cb-vd', 'No ritmo atual dá'], ['cb-am', 'Precisa acelerar'], ['cb-vm', 'Difícil: acima do melhor dia']];
    const lin = e => '<div class="cb-l cb-rt">' + cbEqBt(e) + '<span><small>Falta no mês</small><b>' + mil(e.falta) + '</b></span><span><small>Precisa por dia</small><b>' + mil(e.porDia) + '</b></span><span><small>Faz por dia</small><b>' + mil(e.media) + '</b></span><em class="' + T[e.sit][0] + '">' + T[e.sit][1] + '</em></div>';
    return cbTopo('Precisa por dia para fechar o mês', L.length + ' equipes', 'ainda não fecharam a meta do mês · restam ' + numBR(Math.round(resta * 10) / 10) + ' dias úteis depois de ' + G.dSem(D0)) +
      '<p class="cb-lg"><i class="cb-vd"></i>no ritmo atual dá: ' + n[0] + ' <i class="cb-am"></i>precisa acelerar: ' + n[1] + ' <i class="cb-vm"></i>difícil: ' + n[2] + '</p>' +
      L.slice(0, 15).map(lin).join('') + (L.length > 15 ? '<details class="cb-mais"><summary>Ver as outras ' + (L.length - 15) + ' equipes</summary>' + L.slice(15).map(lin).join('') + '</details>' : '') +
      '<p class="cb-nt">"Faz por dia" é a média dos dias com produção. Difícil = precisa fazer, todo dia, mais que o melhor dia dela no mês.</p>';
  }
  /* quem produziu sem meta cadastrada: segue sem meta, fica o aviso para conferir */
  const avisoSemMeta = sm => sm.length ? '<p class="av-sm" style="margin:0 0 12px;padding:10px 14px;border-radius:12px;border:1px solid #e09b12;background:rgba(244,193,93,.14);font-size:13px">⚠ <b>' + sm.length + (sm.length > 1 ? ' equipes produziram sem meta' : ' equipe produziu sem meta') + ':</b> ' + sm.map(e => esc(e.r) + ' (' + mil(e.re) + ')').join(', ') + '. Falta a meta do tipo na planilha METAS. Entram no total, conferir depois.</p>' : '';
  function cbConf({ E, D0 }) {
    const bloco = (t, como, L, f) => '<details class="cb-cf"' + (L.length ? '' : ' data-ok') + '><summary><strong>' + L.length + '</strong><span><b>' + t + '</b><small>' + como + '</small></span></summary><div>' + L.map(e => '<p>' + cbEqBt(e) + '<span>' + f(e) + '</span></p>').join('') + '</div></details>';
    const sm = E.filter(e => !e.m && e.re > 0), sc = E.filter(e => !e.mMes && !(e.re > 0)), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal), sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length), fx = E.filter(e => e.q.tp === 'DISP');
    return cbTopo('Conferência dos números', String(sm.length + sc.length), 'cadastros a acertar · conferir antes de cobrar · até ' + G.dSem(D0)) +
      avisoSemMeta(sm) +
      bloco('Produziram sem meta', 'Entram no total e sobem o percentual', sm, e => mil(e.re) + ' produzidos') +
      bloco('Sem meta no mês', 'Sem produção: não aparecem em nenhum ranking', sc, () => 'cadastrar meta') +
      bloco('Meta sem registro no SGPO nem no SIGA', 'Pode ser falta não lançada', ss, e => e.semSinal + ' dias · ' + mil(e.rSemSinal)) +
      bloco('Trabalhou e não apontou', 'GOMAN com sinal no SIGA e sem produção', sa, e => e.semApont.length + ' dias') +
      bloco('Valor fixo por dia presente', 'O número mostra presença, não produtividade', fx, e => mil(e.re));
  }
  function cbRaio(X0) {
    const { E, resta, D0 } = X0;
    const L = E.filter(e => e.m > 0).sort((a, b) => (b.m - b.re) - (a.m - a.re));
    const e = L.find(x => x.r === cbEq) || L[0]; if (!e) return '<p>Nenhuma equipe com meta.</p>';
    cbEq = e.r;
    const q = e.re / e.m, dif = e.m - e.re, qd = (t, v, s, ruim) => '<div class="cb-q' + (ruim ? ' cb-ru' : '') + '"><small>' + t + '</small><strong>' + v + '</strong><span>' + s + '</span></div>';
    const sem = e.par.filter(x => !x.viu).length;
    return '<header class="cb-h cb-rxh"><div><small>Raio-X da equipe</small><input class="rx-busca" data-rxs list="rx-eqs" value="' + esc(e.r) + '" aria-label="Buscar equipe pelo prefixo" autocomplete="off" onfocus="this.dataset.v=this.value;this.value=\'\'" onblur="if(!this.value)this.value=this.dataset.v"><datalist id="rx-eqs">' + L.map(x => '<option value="' + esc(x.r) + '">').join('') + '</datalist><span>' + esc(e.q.te + ' · ' + e.q.b) + '</span></div>' +
      '<div><strong>' + pct1(q) + '</strong><span><b>da meta até o dia ' + D0.slice(8) + '</b> · ' + (dif > .5 ? 'faltam ' + mil(dif) : 'sobram ' + mil(-dif)) + ' · ' + mil(e.re) + ' de ' + mil(e.m) + '</span></div></header>' +
      cbDiag(X0, e, resta, D0) +
      '<div class="cb-qs">' +
      qd('Dias parados', e.q.tp === 'DISP' ? 'valor fixo' : String(e.par.length), e.par.length ? mil(e.vpar) + (sem ? ' · ' + sem + ' sem registro' : '') + ' · dias ' + e.par.map(x => x.d.slice(8)).join(', ') : 'nenhum', e.par.length) +
      qd('Faltas lançadas', String(e.falt.length), e.falt.length ? 'dias ' + e.falt.map(d => d.slice(8)).join(', ') : 'nenhuma', e.falt.length) +
      qd('Para fechar o mês, por dia', resta && e.falta > .5 ? mil(e.porDia) : '–', e.falta > .5 ? 'hoje faz ' + mil(e.media) + ' por dia' + (e.porDia > e.melhor ? ' · mais que o melhor dia dela' : '') : 'meta do mês já alcançada', e.porDia > e.media * 1.05) +
      qd('Melhor dia no mês', mil(e.melhor), e.com + ' dias com produção') + '</div>' +
      (e.q.ar === 'GOMAN' ? '<div class="cb-qs" data-rxj="' + esc(e.r) + '"><p class="cb-nt">Lendo a Jornada em Campo…</p></div>' : '<p class="cb-nt">Horários de jornada: nesta visão só há leitura para equipes GOMAN.</p>') +
      '<div class="cb-sv" data-rxv></div>';
  }
  /* diagnóstico: como está, por quê e o que cobrar; as linhas da jornada entram quando ela chega */
  function cbDiag(X0, e, resta, D0) {
    const g = X0.E.filter(x => x.m > 0 && x.q.te === e.q.te).sort((a, b) => b.re / b.m - a.re / a.m), pos = g.findIndex(x => x.r === e.r) + 1, q = e.re / e.m;
    const como = pct1(q) + ' da meta até o dia ' + D0.slice(8) + (g.length > 1 ? ', ' + pos + 'ª de ' + g.length + ' equipes do mesmo tipo' : '') + '.';
    const pq = [], cob = [], sr = e.par.filter(x => !x.viu).length;
    if (e.par.length) { pq.push('Ficou ' + e.par.length + (e.par.length > 1 ? ' dias' : ' dia') + ' sem produzir (' + mil(e.vpar) + ').'); cob.push('Explicar os dias ' + e.par.map(x => x.d.slice(8)).join(', ') + (sr ? ': conferir falta ou saída a campo.' : ': conferir o lançamento.')); }
    if (e.com && q < 1) pq.push('Nos dias em que produz, faz ' + mil(e.media) + ' por dia.');
    if (resta && e.falta > .5) cob.push(e.porDia > e.melhor ? 'A meta do mês pede ' + mil(e.porDia) + ' por dia, acima do melhor dia dela (' + mil(e.melhor) + '): combinar o que dá para recuperar.' : 'Fazer ' + mil(e.porDia) + ' por dia útil até o fim do mês.');
    const bl = (t, L, vz, at) => '<div class="rx-d"><small>' + t + '</small><ul ' + (at || '') + '>' + (L.length ? L.map(x => '<li>' + x + '</li>').join('') : '<li class="rx-vz">' + vz + '</li>') + '</ul></div>';
    return '<div class="rx-diag' + (q < .9 ? ' rx-vm' : q < 1 ? ' rx-am' : ' rx-vd') + '">' + bl('Como está', [como], '') + bl('Por quê', pq, 'Nada fora do comum nos números de produção.', 'data-rxpq') + bl('O que cobrar', cob, 'Manter o ritmo.', 'data-rxcb') + '</div>';
  }
  /* mesmo quadro "como está, por quê, o que cobrar" das telas Precisa por dia, Conferência e Destaques */
  function cbQuadro(cls, como, pq, cob) {
    const bl = (t, L, vz) => '<div class="rx-d"><small>' + t + '</small><ul>' + (L.length ? L.map(x => '<li>' + x + '</li>').join('') : '<li>' + vz + '</li>') + '</ul></div>';
    return '<div class="rx-diag ' + cls + '">' + bl('Como está', como, '–') + bl('Por quê', pq, 'Nada fora do comum.') + bl('O que cobrar', cob, 'Manter o ritmo.') + '</div>';
  }
  const cbNomes = L => L.slice(0, 3).map(e => esc(e.r)).join(', ');
  function cbQuadroRitmo({ E, resta, D0 }) {
    const C = E.filter(e => e.q.tp !== 'DISP' && e.mMes > 0), m = C.reduce((a, e) => a + e.mMes, 0); if (!m) return '';
    const p = C.reduce((a, e) => a + e.re + e.media * resta, 0), q = p / m, F = C.filter(e => e.falta > .5).sort((a, b) => b.falta - a.falta);
    const dif = F.filter(e => e.porDia > e.melhor), ac = F.filter(e => e.porDia > e.media && e.porDia <= e.melhor), pq = [], cob = [];
    const como = ['O mês deve fechar em ' + pct1(q) + ' da meta (' + mil(p) + ' de ' + mil(m) + '), no ritmo atual.'];
    if (!resta) return cbQuadro(q < 1 ? 'rx-am' : 'rx-vd', ['O mês fechou em ' + pct1(q) + ' da meta.'], [], []);
    pq.push(F.length + ' equipes ainda não fecharam a meta do mês, com ' + resta + ' dias úteis pela frente.');
    if (dif.length) { pq.push(dif.length + ' precisam produzir mais por dia do que o próprio melhor dia.'); cob.push('Plano de recuperação com: ' + cbNomes(dif) + '.'); }
    if (ac.length) { pq.push(ac.length + ' precisam acelerar, mas já fizeram esse valor num dia bom.'); cob.push('Cobrar o ritmo do melhor dia de: ' + cbNomes(ac) + '.'); }
    return cbQuadro(q >= 1 ? 'rx-vd' : q >= .9 ? 'rx-am' : 'rx-vm', como, pq, cob);
  }
  function cbQuadroConf({ E, D0 }) {
    const sm = E.filter(e => !e.m && e.re > 0).sort((a, b) => b.re - a.re), sc = E.filter(e => !e.mMes && !(e.re > 0)), ss = E.filter(e => e.semSinal).sort((a, b) => b.rSemSinal - a.rSemSinal), sa = E.filter(e => e.semApont.length).sort((a, b) => b.semApont.length - a.semApont.length);
    const n = sm.length + sc.length, soma = (L, f) => L.reduce((a, e) => a + f(e), 0), pq = [], cob = [];
    if (sm.length) { pq.push(sm.length + ' equipes produziram sem meta (' + mil(soma(sm, e => e.re)) + '): o percentual fica maior do que é.'); cob.push('Cadastrar a meta de: ' + cbNomes(sm) + '.'); }
    if (sa.length) { pq.push(sa.length + ' equipes apareceram no SIGA e não têm valor lançado.'); cob.push('Cobrar o lançamento de: ' + cbNomes(sa) + '.'); }
    if (ss.length) { pq.push(ss.length + ' equipes têm dia de meta sem nada no SGPO nem no SIGA (' + mil(soma(ss, e => e.rSemSinal)) + ').'); cob.push('Conferir falta de: ' + cbNomes(ss) + '.'); }
    return cbQuadro(n || sa.length ? 'rx-am' : 'rx-vd', [n ? n + ' cadastros a acertar antes de cobrar os números.' : 'Cadastros em ordem.', 'Dados até ' + G.dSem(D0) + '.'], pq, cob);
  }
  function cbQuadroDest({ E, D0 }) {
    const C = E.filter(e => e.m > 0 && e.q.tp !== 'DISP' && e.util >= 3), m = C.reduce((a, e) => a + e.m, 0); if (!m) return '';
    const q = C.reduce((a, e) => a + e.re, 0) / m, F = C.filter(e => e.re < e.m - .5).sort((a, b) => (b.m - b.re) - (a.m - a.re)), fr = e => e.util ? e.com / e.util : 0;
    const pouco = F.filter(e => fr(e) >= .8), falha = F.filter(e => fr(e) < .8), falta = L => mil(L.reduce((a, e) => a + e.m - e.re, 0)), pq = [], cob = [];
    if (pouco.length) { pq.push(pouco.length + ' equipes produzem quase todo dia, mas rendem pouco (faltam ' + falta(pouco) + ').'); cob.push('Cobrar produção de: ' + cbNomes(pouco) + '.'); }
    if (falha.length) { pq.push(falha.length + ' equipes falham dias e não batem a meta (faltam ' + falta(falha) + ').'); cob.push('Cobrar presença de: ' + cbNomes(falha) + '.'); }
    return cbQuadro(q >= 1 ? 'rx-vd' : q >= .9 ? 'rx-am' : 'rx-vm', ['As equipes medidas estão em ' + pct1(q) + ' da meta até o dia ' + D0.slice(8) + '.', F.length + ' equipes medidas pela produção estão abaixo da meta (faltam ' + falta(F) + ').'], pq, cob);
  }
  function cbDiagJornada(j) {
    const pq = document.querySelector('#prdGPag [data-rxpq]'), cb = document.querySelector('#prdGPag [data-rxcb]'); if (!pq || !cb) return;
    const poe = (u, t) => { u.querySelectorAll('.rx-vz').forEach(x => x.remove()); u.appendChild(Object.assign(document.createElement('li'), { textContent: t })); };
    if (j.ini != null && j.ps != null && j.ps - j.ini > 90) { poe(pq, 'A 1ª atividade começa às ' + j.hm(j.ps) + ', ' + j.dur(j.ps - j.ini) + ' depois do início do turno.'); poe(cb, 'Sair mais cedo para a primeira obra.'); }
    if (j.meta && j.ex < j.meta) { poe(pq, 'Executa ' + j.dur(j.ex) + ' por turno; a meta é ' + j.dur(j.meta) + '.'); poe(cb, 'Aumentar o tempo de execução: ver deslocamento e almoço no bloco Turno.'); }
    if (j.atr > j.ok) { poe(pq, j.atr + ' turnos começaram atrasados.'); poe(cb, 'Cobrar o horário de início do turno.'); }
  }
  function cbServ(e) {
    const l = cbR.L.find(x => x.q.r === e); if (!l) return '';
    const S = servicos([l], d => d <= cbR.D0).slice(0, 6), mx = S.length ? S[0][1] || 1 : 1;
    return S.length ? '<small class="cb-st">O que mais rendeu no mês</small>' + S.map(o => '<p><span>' + esc(o[0]) + '</span><i><u style="width:' + (o[1] / mx * 100).toFixed(1) + '%"></u></i><b>' + mil(o[1]) + '</b></p>').join('') : '<p class="cb-nt">Sem detalhe de serviços na planilha para esta equipe.</p>';
  }
  async function cbEnche() {
    const s = document.querySelector('#prdGPag [data-rxv]'); if (s) s.innerHTML = cbServ(cbEq);
    const t = document.querySelector('#prdGPag [data-rxt]'); if (t && !t.dataset.ok) cbTurno(t);
    const c = document.querySelector('#prdGPag [data-rxj]'); if (!c || c.dataset.ok) return;
    c.dataset.ok = 1; const r = c.dataset.rxj;
    try {
      const j = window.GOMJ && await window.GOMJ(r, cbR.D0.slice(0, 8) + '01', cbR.D0);
      if (!c.isConnected || c.dataset.rxj !== r) return;
      const qd = (t, v, s, ruim) => '<div class="cb-q' + (ruim ? ' cb-ru' : '') + '"><small>' + t + '</small><strong>' + v + '</strong><span>' + s + '</span></div>';
      if (j && j.turnos) cbDiagJornada(j);
      c.innerHTML = !j || !j.turnos ? '<p class="cb-nt">Sem turnos desta equipe na Jornada em Campo neste período.</p>' :
        qd('Início médio do turno', j.hm(j.ini), j.atr + ' turnos atrasados · ' + j.ok + ' no prazo', j.atr > j.ok) +
        qd('1ª atividade', j.hm(j.ps), j.ini != null && j.ps != null ? j.dur(j.ps - j.ini) + ' depois do início' : 'sem registro', j.ps - j.ini > 90) +
        qd('Execução por turno', j.dur(j.ex), j.meta ? 'meta ' + j.dur(j.meta) : 'sem meta de execução', j.meta && j.ex < j.meta) +
        qd('Sem checklist', String(j.semCk), 'de ' + j.turnos + ' turnos · ' + j.sem + ' previstos sem registro', j.semCk);
    } catch (e) { c.innerHTML = '<p class="cb-nt">Não consegui ler a jornada: ' + esc(e.message) + '</p>'; }
  }
  function cobranca(R, v) {
    cbR = R; const X = cbDados(R);
    setTimeout(cbEnche, 0);
    return '<section class="cb" data-cbv="' + v + '">' + cbTela(v, X) + '</section>';
  }
  /* clicar no prefixo abre o Raio-X dele */
  function cbAbre(r) {
    cbEq = r; const s = document.querySelector('#prdGPag .cb[data-cbv="rx"]');
    if (!s) { location.hash = '#prod-goman-rx'; return; }
    cbPinta();
  }
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#prdGPag [data-rx]'); if (t) cbAbre(t.dataset.rx); });
  document.addEventListener('change', ev => { if (!(ev.target.matches && ev.target.matches('#prdGPag [data-rxs]'))) return; if (!ev.target.value.trim()) return; const v = ev.target.value.trim().toUpperCase(), o = [...ev.target.list.options].map(x => x.value), a = o.find(x => x === v) || o.find(x => x.includes(v) && v); if (a) cbAbre(a); else ev.target.value = cbEq; });
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#prdGPag [data-cbf], #prdGPag [data-cbd], #prdGPag [data-cbm]'); if (!t) return;
    if (t.dataset.cbf != null) cbF = +t.dataset.cbf; else if (t.dataset.cbd) cbD = cbD === t.dataset.cbd ? '' : t.dataset.cbd; else cbTodas = !cbTodas;
    cbPinta(); });
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: [
    '#prdGPag .rx-busca{font:inherit;font-size:22px;font-weight:800;min-height:48px;max-width:100%;padding:4px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--fg)}',
    '#prdGPag .rx-diag{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:8px 0 14px;padding:16px 18px;border:1px solid var(--line);border-radius:14px;border-left:6px solid #1e9e4a;background:var(--surface)}#prdGPag .rx-diag.rx-am{border-left-color:#e09b12}#prdGPag .rx-diag.rx-vm{border-left-color:#c8102e}#prdGPag .rx-d small{font-weight:800;text-transform:uppercase;font-size:12px;color:var(--muted)}#prdGPag .rx-d ul{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:6px;font-size:15px;line-height:1.4;font-weight:600}@media (max-width:760px){#prdGPag .rx-diag{grid-template-columns:1fr}}',
    '#prdGPag .dpc-leg{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}#prdGPag .dpc-leg li{display:flex;gap:10px;align-items:flex-start;line-height:1.4}#prdGPag .dpc-leg i.dpc-ok{background:#12a33c}#prdGPag .dpc-leg i{flex:none;width:16px;height:16px;border-radius:4px;margin-top:2px}',
    '#prdGPag .dpc-chips .fl-vd strong{color:#1e9e4a}#prdGPag .fl{min-width:760px;display:grid}#prdGPag .fl-l{display:grid;grid-template-columns:250px minmax(0,1fr) 130px;gap:14px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}#prdGPag .fl-l>span{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;min-width:0}#prdGPag .fl-l>span em{font-style:normal;font-weight:800;color:var(--muted)}#prdGPag .fl-l>span small{grid-column:1/-1;font-size:12px;color:var(--muted);line-height:1.35}#prdGPag .fl-l>span.fl-v{display:grid;grid-template-columns:1fr;justify-items:end;text-align:right}#prdGPag .fl-v b{font-size:18px}',
    '@media (max-width:760px){#prdGPag .fl{min-width:0}#prdGPag .fl-l{grid-template-columns:minmax(0,1fr) auto;gap:6px 10px}#prdGPag .fl-l>.fl-f{grid-column:1/-1;grid-row:2;gap:1px}#prdGPag .fl-eixo>span{display:none}#prdGPag .fl-eixo .fl-f>i{min-width:0}#prdGPag .fl-eixo .fl-f>i:nth-child(even)>*{visibility:hidden}#prdGPag .fl-eixo b{font-size:8px}#prdGPag .fl-eixo em{font-size:8px}}',
    '#prdGPag .fl .cb-eq{white-space:nowrap}#prdGPag .fl-f{display:flex;gap:2px;height:46px}#prdGPag .fl-f>i{flex:1;position:relative;display:flex;align-items:flex-end;background:rgba(127,127,127,.09);border-radius:3px}#prdGPag .fl-f>i>u{width:100%;background:#1e9e4a;border-radius:3px 3px 0 0;text-decoration:none}#prdGPag .fl-f>i>u.fl-ab{background:#8fcf9f}#prdGPag .fl-f>i>s{position:absolute;left:0;right:0;border-top:2px solid var(--fg);opacity:.45;text-decoration:none}#prdGPag .fl-f>i.fl-z{background:#c8102e}#prdGPag .fl-f>i.fl-zc{background:#e09b12}#prdGPag .fl-f>i.fl-z>s,#prdGPag .fl-f>i.fl-zc>s{border-color:#fff;opacity:.9}',
    '#prdGPag .fl-eixo{border-bottom:2px solid var(--line);padding:2px 0}#prdGPag .fl-eixo .fl-f{height:auto}#prdGPag .fl-eixo .fl-f>i{background:none;display:grid;justify-items:center;font-style:normal}#prdGPag .fl-eixo b{font-size:12px}#prdGPag .fl-eixo em{font-style:normal;font-size:10px;color:var(--muted)}#prdGPag .fl-eixo .fl-fds b,#prdGPag .fl-eixo .fl-fds em{color:#c8102e}#prdGPag .fl-lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin:0 4px 0 12px;vertical-align:-1px}#prdGPag .fl-k1{background:#1e9e4a}#prdGPag .fl-k2{background:#8fcf9f}#prdGPag .fl-k3{background:#c8102e}#prdGPag .fl-k4{background:#e09b12}#prdGPag .cb-lg i.fl-k5{height:2px;background:var(--fg);vertical-align:3px}',
    '#prdGPag .cb{display:grid;gap:14px;color:var(--fg)}',
    '#prdGPag .cb-h{display:grid;gap:2px;margin-bottom:6px}#prdGPag .cb-h small,#prdGPag .cb-st{color:var(--muted);font-weight:800;text-transform:uppercase;font-size:12px}#prdGPag .cb-h strong{font-size:34px;line-height:1.1;font-variant-numeric:tabular-nums}#prdGPag .cb-h span,#prdGPag .cb-nt,#prdGPag .cb-lg{color:var(--muted);margin:0}',
    '#prdGPag .cb-lg i{display:inline-block;width:12px;height:12px;border-radius:4px;margin:0 6px 0 10px}#prdGPag .cb i.cb-vm,#prdGPag .cb em.cb-vm{background:#c8102e;color:#fff}#prdGPag .cb i.cb-am,#prdGPag .cb em.cb-am{background:#e09b12;color:#fff}#prdGPag .cb i.cb-vd,#prdGPag .cb em.cb-vd{background:#1e9e4a;color:#fff}',
    '#prdGPag .cb-l{display:grid;gap:12px;align-items:center;padding:8px 12px;border-radius:12px;background:var(--sunken)}#prdGPag .cb-par{grid-template-columns:160px minmax(0,1fr) 100px}#prdGPag .cb-par p{display:flex;flex-wrap:wrap;gap:4px;margin:0}#prdGPag .cb-par i{font-style:normal;font-weight:800;font-size:12px;padding:4px 8px;border-radius:7px}#prdGPag .cb-par>b{text-align:right}',
    '#prdGPag .cb-rt{grid-template-columns:160px repeat(3,minmax(0,1fr)) 210px}#prdGPag .cb-rt span{display:grid}#prdGPag .cb-rt small{color:var(--muted);font-size:11px}#prdGPag .cb-rt em{font-style:normal;font-weight:800;font-size:12px;padding:5px 8px;border-radius:8px;text-align:center}',
    '#prdGPag .cb-eq{min-height:36px;border:0;background:transparent;color:var(--fg);font:inherit;font-weight:800;text-align:left;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:4px}',
    '#prdGPag .cb-mais summary,#prdGPag .cb-cf summary{cursor:pointer}#prdGPag .cb-mais summary{padding:10px;font-weight:800;color:var(--muted)}#prdGPag .cb-mais .cb-l{margin-bottom:8px}',
    '#prdGPag .cb-cf{border-radius:14px;background:var(--sunken);padding:12px 16px}#prdGPag .cb-cf summary{display:flex;gap:16px;align-items:center;list-style:none}#prdGPag .cb-cf summary strong{font-size:28px;min-width:56px;color:#e09b12}#prdGPag .cb-cf[data-ok] summary strong{color:#1e9e4a}#prdGPag .cb-cf summary span{display:grid}#prdGPag .cb-cf small{color:var(--muted)}#prdGPag .cb-cf>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:4px 16px;margin-top:8px;max-height:320px;overflow:auto}#prdGPag .cb-cf p{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0;border-bottom:1px solid var(--line)}',
    '#prdGPag .cb-rxh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px}#prdGPag .cb-rxh>div{display:grid;gap:4px}#prdGPag .cb-rxh>div+div{text-align:right}#prdGPag .cb-rxh select{font:inherit;font-size:22px;font-weight:800;min-height:44px;padding:0 10px;border-radius:12px;border:1px solid var(--line);background:var(--sunken);color:var(--fg)}',
    '#prdGPag .cb-qs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}#prdGPag .cb-qs>p{grid-column:1/-1}#prdGPag .cb-q{display:grid;gap:4px;align-content:start;padding:14px;border-radius:14px;background:var(--sunken);border-top:4px solid var(--line)}#prdGPag .cb-q.cb-ru{border-top-color:#c8102e}#prdGPag .cb-q small{color:var(--muted);font-weight:800}#prdGPag .cb-q strong{font-size:24px}#prdGPag .cb-q span{color:var(--muted);font-size:12.5px}',
    '#prdGPag .cb-sv{display:grid;gap:4px;margin-top:8px}#prdGPag .cb-sv p{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) 90px;gap:10px;align-items:center;margin:0;font-size:13px}#prdGPag .cb-sv i{height:10px;border-radius:6px;background:var(--sunken);overflow:hidden}#prdGPag .cb-sv u{display:block;height:100%;background:#e09b12}#prdGPag .cb-sv b{text-align:right}',
    '#prdGPag .dpc-chips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#prdGPag .dpc-chips button{display:grid;gap:2px;text-align:left;padding:12px 14px;border:2px solid transparent;border-radius:14px;background:var(--sunken);color:var(--fg);font:inherit;cursor:pointer}#prdGPag .dpc-chips button[aria-pressed=true]{border-color:var(--accent)}#prdGPag .dpc-chips small{font-weight:800;color:var(--muted)}#prdGPag .dpc-chips .dpc-vm small{color:#c8102e}#prdGPag .dpc-chips .dpc-am small{color:#e09b12}#prdGPag .dpc-chips strong{font-size:22px}#prdGPag .dpc-chips span{font-size:12px;color:var(--muted)}',
    '#prdGPag .dpc-rol{overflow-x:auto}#prdGPag .dpc{display:grid;gap:3px;min-width:760px}#prdGPag .dpc-l{display:grid;gap:3px;align-items:center}#prdGPag .dpc-l>i{height:24px;border-radius:5px;background:var(--sunken)}#prdGPag .dpc-l>i.dpc-ok,#prdGPag .cb i.dpc-ok{background:#12a33c}#prdGPag .dpc-l>i.dpc-off{background:var(--line)}#prdGPag .dpc-l>i.dpc-sel{outline:2px solid var(--fg)}#prdGPag .dpc-l>b{text-align:right;font-size:13px}#prdGPag .dpc-l .cb-eq{min-height:28px;font-size:13px}',
    '#prdGPag .dpc-topo{align-items:end;margin-bottom:6px}#prdGPag .dpc-topo>small{color:var(--muted);font-weight:800;font-size:11px}#prdGPag .dpc-topo>small:last-child{text-align:right}#prdGPag .dpc-topo button{display:grid;justify-items:center;align-content:end;gap:2px;padding:4px 0;border:0;border-radius:8px;background:transparent;color:var(--fg);font:inherit;cursor:pointer}#prdGPag .dpc-topo button:hover,#prdGPag .dpc-topo button[aria-pressed=true]{background:var(--line)}#prdGPag .dpc-topo b{font-size:11px}#prdGPag .dpc-topo button>i{width:70%;display:flex;flex-direction:column;justify-content:flex-end;border-radius:4px 4px 0 0;background:#e09b12;overflow:hidden}#prdGPag .dpc-topo u{display:block;background:#c8102e}#prdGPag .dpc-topo em{font-style:normal;font-weight:800;font-size:12px}#prdGPag .dpc-topo button small{color:var(--muted);font-size:10px}',
    '#prdGPag .dpc-filtro{margin:4px 0;color:var(--muted)}#prdGPag .dpc-filtro button,#prdGPag .dpc-mais{min-height:36px;border:1px solid var(--line);border-radius:10px;background:transparent;color:var(--fg);font:inherit;font-weight:800;padding:0 14px;cursor:pointer}',
    '@media(max-width:800px){#prdGPag .dpc-chips{grid-template-columns:1fr}}',
    '@media(max-width:800px){#prdGPag .cb{padding:14px}#prdGPag .cb-par,#prdGPag .cb-rt{grid-template-columns:1fr 1fr 1fr}#prdGPag .cb-par .cb-eq,#prdGPag .cb-rt .cb-eq,#prdGPag .cb-par p,#prdGPag .cb-rt em{grid-column:1/-1}#prdGPag .cb-qs{grid-template-columns:repeat(2,minmax(0,1fr))}}'
  ].join('') }));

  /* ---- várias visões dentro de cada botão ---- */
  const CB_V = { par: ['Calendário', 'Onde para', 'Reincidentes'], rx: ['Resumo', 'Dia a dia', 'Comparação', 'Turno'], rt: ['Lista', 'Mapa de risco', 'Simulador'], cf: ['Lista', 'Impacto', 'Para enviar'] };
  const cbS = { par: 0, rx: 0, rt: 0, cf: 0 }; let cbAc = 0, cbBase = '';
  const cbBarra = (nome, v, max, cor, txt, extra) => '<div class="vs-b"' + (extra || '') + '><span>' + nome + '</span><i><u class="' + cor + '" style="width:' + (max ? Math.min(100, v / max * 100) : 0).toFixed(1) + '%"></u></i><b>' + txt + '</b></div>';
  function cbGrupo(E, chave) {
    const o = {};
    for (const e of E) { if (e.q.tp === 'DISP') continue; const k = chave(e) || 'sem cadastro', g = o[k] = o[k] || { k, v: 0, vs: 0, n: 0, dias: 0, eq: 0 }; g.eq++; g.dias += e.util; g.n += e.par.length; g.v += e.vpar; g.vs += e.par.reduce((a, x) => a + (x.viu ? 0 : x.m), 0); }
    return Object.values(o).filter(x => x.n).sort((a, b) => b.v - a.v);
  }
  function cbOnde({ E }) {
    const bloco = (t, L) => { const mx = L.length ? L[0].v : 0; return '<small class="cb-st">' + t + '</small>' + L.map(x => '<div class="vs-b vs-duplo"><span>' + esc(x.k) + '<em>' + x.n + ' de ' + x.dias + ' dias · ' + pct1(x.dias ? x.n / x.dias : 0) + '</em></span><i><u class="vs-vm" style="width:' + (x.vs / mx * 100).toFixed(1) + '%"></u><u class="vs-am" style="width:' + ((x.v - x.vs) / mx * 100).toFixed(1) + '%"></u></i><b>' + mil(x.v) + '</b></div>').join(''); };
    const b = cbGrupo(E, e => e.q.b);
    return cbTopo('Onde para', b.length ? esc(b[0].k) : 'Nenhum', b.length ? 'é a base com mais valor parado: ' + mil(b[0].v) : '') + bloco('Por base', b) + bloco('Por tipo de equipe', cbGrupo(E, e => e.q.te)) +
      '<p class="cb-lg"><i class="cb-vm"></i>nada no SGPO nem no SIGA <i class="cb-am"></i>no SIGA, sem valor lançado</p><p class="cb-nt">A barra é o valor parado em reais. O percentual é dos dias de equipe com meta que ficaram zerados.</p>';
  }
  function cbReinc({ E, D0 }) {
    const L = E.filter(e => e.par.length > 1).map(e => {
      const l = cbR.L.find(y => y.q.r === e.r); let seq = 0, max = 0;
      for (const x of l.ds) { if (x.d > D0 || !(x.m > 0)) continue; if (x.r > 0) seq = 0; else max = Math.max(max, ++seq); }
      return { e, max, ult: e.par[e.par.length - 1].d, agora: seq };
    }).sort((a, b) => b.agora - a.agora || b.e.par.length - a.e.par.length || b.e.vpar - a.e.vpar);
    const ag = L.filter(o => o.agora > 1).length;
    return cbTopo('Reincidentes', L.length + ' equipes', 'pararam 2 dias ou mais no mês · ' + ag + ' estão paradas há 2 dias de meta seguidos ou mais') +
      '<div class="vs-rol"><table class="vs-t"><thead><tr><th>Equipe</th><th>Dias parados</th><th>Seguidos (máximo)</th><th>Parada agora há</th><th>Último</th><th>Valor</th></tr></thead><tbody>' + L.slice(0, 40).map(o => '<tr><td>' + cbEqBt(o.e) + '</td><td>' + o.e.par.length + '</td><td>' + o.max + '</td><td>' + (o.agora ? '<em class="' + (o.agora > 1 ? 'vs-vm' : 'vs-am') + '">' + o.agora + (o.agora > 1 ? ' dias' : ' dia') + '</em>' : '–') + '</td><td>' + cbDia(o.ult) + '</td><td>' + mil(o.e.vpar) + '</td></tr>').join('') + '</tbody></table></div>' + (L.length > 40 ? '<p class="cb-nt">Mostrando 40 de ' + L.length + '.</p>' : '');
  }
  const cbEscolhida = E => { const L = E.filter(e => e.m > 0); return L.find(x => x.r === cbEq) || L.sort((a, b) => (b.m - b.re) - (a.m - a.re))[0]; };
  function cbRxDia(X) {
    const e = cbEscolhida(X.E), l = cbR.L.find(y => y.q.r === e.r), ds = l.ds.filter(x => x.d <= X.D0 && (x.m > 0 || x.r > 0)), mx = Math.max(1, ...ds.map(x => Math.max(x.r, x.m)));
    const bateu = ds.filter(x => x.m > 0 && x.r >= x.m - .5).length;
    return '<p class="cb-fr">Bateu a meta do dia em <b>' + bateu + '</b> de ' + ds.filter(x => x.m > 0).length + ' dias</p><div class="vs-rol"><div class="vs-dias">' + ds.map(x => { const c = x.r >= x.m - .5 ? 'vs-vd' : x.r > 0 ? 'vs-am' : 'vs-vm'; return '<div title="' + esc(cbDia(x.d) + ' · ' + mil(x.r) + ' de ' + mil(x.m)) + '"><b>' + (x.r ? numBR(Math.round(x.r / 100) / 10) : '0') + '</b><i><u class="' + c + '" style="height:' + (x.r / mx * 100).toFixed(1) + '%"></u><s style="bottom:' + (x.m / mx * 100).toFixed(1) + '%"></s></i><span>' + x.d.slice(8) + '</span><small>' + G.dSem(x.d).split(' ')[1] + '</small></div>'; }).join('') + '</div></div>' +
      '<p class="cb-lg"><i class="cb-vd"></i>bateu <i class="cb-am"></i>produziu abaixo <i class="cb-vm"></i>zero · traço branco = meta do dia · números em mil reais</p>';
  }
  function cbRxComp(X) {
    const e = cbEscolhida(X.E), P = X.E.filter(x => x.m > 0 && x.q.te === e.q.te).sort((a, b) => b.re / b.m - a.re / a.m), pos = P.findIndex(x => x.r === e.r) + 1;
    const med = f => P.reduce((a, x) => a + f(x), 0) / P.length, mx = Math.max(...P.map(x => x.re / x.m));
    const qd = (t, v, m, ruim) => '<div class="cb-q' + (ruim ? ' cb-ru' : '') + '"><small>' + t + '</small><strong>' + v + '</strong><span>média do grupo: ' + m + '</span></div>';
    return '<p class="cb-fr"><b>' + pos + 'º de ' + P.length + '</b> equipes de ' + esc(String(e.q.te).toLowerCase()) + '</p><div class="cb-qs">' +
      qd('Da meta', pct1(e.re / e.m), pct1(med(x => x.re / x.m)), e.re / e.m < med(x => x.re / x.m)) + qd('Faz por dia', mil(e.media), mil(med(x => x.media)), e.media < med(x => x.media)) +
      qd('Dias parados', e.par.length, numBR(Math.round(med(x => x.par.length) * 10) / 10), e.par.length > med(x => x.par.length)) + qd('Melhor dia', mil(e.melhor), mil(med(x => x.melhor)), e.melhor < med(x => x.melhor)) + '</div>' +
      P.map((x, i) => cbBarra((i + 1) + 'º ' + (x.r === e.r ? '<b>' + esc(x.r) + '</b>' : cbEqBt(x)), x.re / x.m, mx, x.r === e.r ? 'vs-br' : x.re >= x.m - .5 ? 'vs-vd' : 'vs-am', pct1(x.re / x.m))).join('');
  }
  function cbRxTurno(X) {
    const e = cbEscolhida(X.E);
    return e.q.ar === 'GOMAN' ? '<div data-rxt="' + esc(e.r) + '"><p class="cb-nt">Lendo a Jornada em Campo…</p></div>' : '<p class="cb-nt">O turno só tem leitura para equipes GOMAN.</p>';
  }
  async function cbTurno(c) {
    c.dataset.ok = 1; const r = c.dataset.rxt;
    try {
      const j = window.GOMJ && await window.GOMJ(r, cbR.D0.slice(0, 8) + '01', cbR.D0); if (!c.isConnected) return;
      if (!j || !j.nt) { c.innerHTML = '<p class="cb-nt">Sem turnos completos desta equipe neste período.</p>'; return; }
      const L = j.partes.map(k => ({ n: k[1], cor: k[2], v: j.pt[k[0]] || 0 })).filter(x => x.v > 0), tot = L.reduce((a, x) => a + x.v, 0), sv = j.pt.sv || 0;
      c.innerHTML = '<p class="cb-fr">De cada turno, <b>' + pct1(sv / tot) + '</b> é serviço: ' + j.dur(sv) + '</p><div class="vs-pt">' + L.map(x => '<i style="flex:' + x.v + ';background:' + x.cor + '" title="' + esc(x.n + ' · ' + j.dur(x.v)) + '"></i>').join('') + '</div>' +
        L.slice().sort((a, b) => b.v - a.v).map(x => '<div class="vs-b"><span>' + esc(x.n) + '</span><i><u style="width:' + (x.v / tot * 100).toFixed(1) + '%;background:' + x.cor + '"></u></i><b>' + j.dur(x.v) + '</b></div>').join('') +
        '<p class="cb-nt">Média de ' + j.nt + ' turnos com serviço no período.</p>';
    } catch (er) { c.innerHTML = '<p class="cb-nt">Não consegui ler a jornada: ' + esc(er.message) + '</p>'; }
  }
  const cbAbertas = E => E.filter(e => e.q.tp !== 'DISP' && e.mMes > 0 && e.falta > .5);
  function cbMapa({ E, resta }) {
    if (!resta) return '<p class="cb-nt">Não há dia útil restante no mês.</p>';
    const L = cbAbertas(E), mxF = Math.max(1, ...L.map(e => e.falta)), X = e => 60 + Math.min(2, e.media / e.porDia) / 2 * 900, Y = e => 390 - Math.sqrt(e.falta / mxF) * 360;
    const risco = L.filter(e => e.media < e.porDia && e.falta > mxF / 4).sort((a, b) => b.falta - a.falta);
    return cbTopo('Mapa de risco', risco.length + ' equipes', 'têm muito a fazer e ritmo abaixo do necessário (canto de cima, à esquerda)') +
      '<div class="vs-rol"><svg class="vs-mapa" viewBox="0 0 1000 430" role="img" aria-label="Falta no mês por ritmo atual"><rect x="60" y="30" width="450" height="180" fill="#c8102e" fill-opacity=".12"/><line x1="510" x2="510" y1="20" y2="390" stroke="currentColor" stroke-dasharray="5 4" stroke-opacity=".6"/><line x1="60" x2="960" y1="390" y2="390" stroke="currentColor" stroke-opacity=".3"/><text x="66" y="46">MUITO A FAZER E RITMO BAIXO</text><text x="60" y="412">parado</text><text x="510" y="412" text-anchor="middle">ritmo atual = necessário</text><text x="960" y="412" text-anchor="end">o dobro ou mais</text><text x="14" y="210" transform="rotate(-90 14 210)" text-anchor="middle">falta no mês</text>' +
      L.map(e => '<circle data-rx="' + esc(e.r) + '" cx="' + X(e).toFixed(1) + '" cy="' + Y(e).toFixed(1) + '" r="6" fill="' + (e.media >= e.porDia ? '#1e9e4a' : e.melhor >= e.porDia ? '#e09b12' : '#c8102e') + '"><title>' + esc(e.r + ' · falta ' + mil(e.falta) + ' · faz ' + mil(e.media) + ', precisa ' + mil(e.porDia)) + '</title></circle>').join('') + '</svg></div>' +
      risco.slice(0, 8).map(e => cbBarra(cbEqBt(e), e.falta, mxF, 'vs-vm', mil(e.falta))).join('');
  }
  function cbSimNum({ E, resta }) {
    const L = E.filter(e => e.q.tp !== 'DISP' && e.mMes > 0), fim = L.map(e => ({ e, p: (e.re + e.media * (1 + cbAc / 100) * resta) / e.mMes }));
    const m = L.reduce((a, e) => a + e.mMes, 0), v = fim.reduce((a, o) => a + o.p * o.e.mMes, 0), ok = fim.filter(o => o.p >= .99999).length;
    const quase = fim.filter(o => o.p < 1 && o.p >= .9).sort((a, b) => b.p - a.p);
    return '<div class="cb-qs"><div class="cb-q"><small>Fecharia o mês com</small><strong>' + pct1(m ? v / m : 0) + '</strong><span>' + mil(v) + ' de ' + mil(m) + '</span></div><div class="cb-q"><small>Equipes na meta</small><strong>' + ok + '</strong><span>de ' + L.length + '</span></div><div class="cb-q"><small>Faltaria</small><strong>' + mil(fim.reduce((a, o) => a + Math.max(0, 1 - o.p) * o.e.mMes, 0)) + '</strong><span>somando quem fica abaixo</span></div><div class="cb-q"><small>Quase lá (90 a 99%)</small><strong>' + quase.length + '</strong><span>as que mais valem um empurrão</span></div></div>' +
      quase.slice(0, 12).map(o => cbBarra(cbEqBt(o.e), o.p, 1, 'vs-am', pct1(o.p))).join('');
  }
  function cbSim(X) {
    return cbTopo('Simulador de fechamento', 'E se acelerar?', 'arraste para aumentar o ritmo diário de todas as equipes · restam ' + numBR(Math.round(X.resta * 10) / 10) + ' dias úteis') +
      '<label class="vs-sl"><span>Ritmo <b data-acv>+' + cbAc + '%</b></span><input type="range" min="0" max="50" step="5" value="' + cbAc + '" data-ac></label><div data-sim>' + cbSimNum(X) + '</div><p class="cb-nt">Supõe produção em todos os dias úteis que restam, na média atual de cada equipe. É estimativa, não garantia.</p>';
  }
  function cbImpacto({ E }) {
    const s = (L, k) => L.reduce((a, e) => a + e[k], 0), pc = L => s(L, 'm') ? s(L, 're') / s(L, 'm') : 0;
    const semMeta = E.filter(e => e.m > 0), semFixo = semMeta.filter(e => e.q.tp !== 'DISP'), semSin = semFixo.map(e => ({ re: e.re, m: e.m - e.rSemSinal }));
    const L = [['Como a tela mostra hoje', pc(E), 'todas as equipes'], ['Sem quem produziu sem meta', pc(semMeta), mil(s(E, 're') - s(semMeta, 're')) + ' sai do total'], ['E sem as de valor fixo', pc(semFixo), 'só quem tem produção medida'], ['E sem meta nos dias sem sinal', pc(semSin), 'se esses dias forem faltas ou folgas']];
    const mx = Math.max(...L.map(x => x[1]));
    return cbTopo('Impacto no percentual', pct1(L[0][1]) + ' → ' + pct1(L[2][1]), 'o percentual muda conforme o que entra na conta') + L.map((x, i) => cbBarra(x[0] + '<em>' + x[2] + '</em>', x[1], mx, i ? 'vs-am' : 'vs-br', pct1(x[1]))).join('') +
      '<p class="cb-nt">É uma simulação para decidir a regra. Nenhuma conta do site foi mudada.</p>';
  }
  function cbTexto({ E, D0 }) {
    const bases = [...new Set(E.filter(e => e.par.length).map(e => e.q.b))].sort(); if (!bases.includes(cbBase)) cbBase = bases[0] || '';
    const L = E.filter(e => e.q.b === cbBase && e.par.length).sort((a, b) => b.vpar - a.vpar);
    const t = 'Base ' + cbBase + ' · dias sem produção até ' + G.dSem(D0) + '\nFavor conferir:\n\n' + L.map(e => e.r + ': ' + e.par.map(x => x.d.slice(8) + '/' + x.d.slice(5, 7) + (x.viu ? ' (conferir apontamento)' : ' (conferir falta)')).join(', ')).join('\n');
    return cbTopo('Para enviar', L.length + ' equipes', 'mensagem pronta por base; copie e mande ao responsável') +
      '<div class="vs-ch">' + bases.map(b => '<button type="button" data-base="' + esc(b) + '" aria-pressed="' + (b === cbBase) + '">' + esc(b) + '</button>').join('') + '</div><textarea class="vs-tx" readonly rows="14" aria-label="Mensagem">' + esc(t) + '</textarea><button type="button" class="vs-cp" data-copiar>Copiar mensagem</button>';
  }
  /* ---- visões detalhadas: todas uma abaixo da outra ---- */
  const cbSemDia = d => G.dSem(d).split(' ')[1];
  const cbNota = t => '<p class="cb-nt">' + t + '</p>';
  const cbTab = (cab, linhas) => '<div class="vs-rol"><table class="vs-t"><thead><tr>' + cab.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' + linhas.map(l => '<tr>' + l.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  /* dias com meta de cada equipe (sem as de valor fixo) */
  const cbDiasMeta = D0 => cbR.L.filter(l => l.q.tp !== 'DISP').flatMap(l => l.ds.filter(x => x.d <= D0 && x.m > 0).map(x => ({ l, x })));
  function cbPareto({ E }) {
    const L = E.filter(e => e.vpar > 0).sort((a, b) => b.vpar - a.vpar), tot = L.reduce((a, e) => a + e.vpar, 0);
    if (!tot) return cbTopo('Quem concentra o valor parado', '–', 'Nenhum dia parado.');
    let ac = 0, meio = 0; const P = L.map((e, i) => { ac += e.vpar; if (!meio && ac >= tot / 2) meio = i + 1; return { e, ac: ac / tot }; });
    return cbTopo('Quem concentra o valor parado', meio + ' equipes', 'somam metade dos ' + mil(tot) + ' parados (de ' + L.length + ' com algum dia zerado) · comece por elas') +
      P.slice(0, 15).map((o, i) => cbBarra((i + 1) + 'º ' + cbEqBt(o.e) + '<em>' + o.e.par.length + ' dias · com os de cima: ' + pct1(o.ac) + ' do total</em>', o.e.vpar, L[0].vpar, i < meio ? 'vs-vm' : 'vs-am', mil(o.e.vpar))).join('') +
      cbNota('Barra = valor parado da equipe em reais. Vermelhas: as equipes que, juntas, somam metade do total; amarelas: as seguintes.');
  }
  function cbSemana({ D0 }) {
    const o = {};
    for (const { x } of cbDiasMeta(D0)) { const k = cbSemDia(x.d), g = o[k] = o[k] || { n: 0, p: 0, v: 0, dt: new Set() }; g.n++; g.dt.add(x.d); if (!(x.r > 0)) { g.p++; g.v += x.m; } }
    const L = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(k => [k, o[k] || o[k + '.']]).filter(a => a[1]);
    if (!L.length) return '';
    const mx = Math.max(.01, ...L.map(a => a[1].p / a[1].n)), pior = L.slice().sort((a, b) => b[1].p / b[1].n - a[1].p / a[1].n)[0];
    return cbTopo('Em que dia da semana mais para', pior[0], 'ficam zerados ' + pct1(pior[1].p / pior[1].n) + ' dos dias de equipe com meta') +
      L.map(a => cbBarra(a[0] + '<em>' + a[1].p + ' de ' + a[1].n + ' dias de equipe · ' + a[1].dt.size + ' datas</em>', a[1].p / a[1].n, mx, a[0] === pior[0] ? 'vs-vm' : 'vs-am', pct1(a[1].p / a[1].n))).join('') +
      cbNota('Sábado alto costuma ser escala: confirme antes de cobrar.');
  }
  function cbEvol({ D0 }) {
    const sem = d => Math.ceil((+d.slice(8) + new Date(d.slice(0, 8) + '01T12:00').getDay()) / 7), o = {}, ss = new Set();
    for (const { l, x } of cbDiasMeta(D0)) { const b = l.q.b || 'sem base', w = sem(x.d); ss.add(w); const g = o[b] = o[b] || {}, c = g[w] = g[w] || { n: 0, p: 0 }; c.n++; if (!(x.r > 0)) c.p++; }
    const W = [...ss].sort((a, b) => a - b), bases = Object.keys(o).sort();
    if (!W.length) return '';
    const tx = w => bases.reduce((a, b) => { const c = o[b][w]; return c ? [a[0] + c.p, a[1] + c.n] : a; }, [0, 0]), pc = w => { const t = tx(w); return t[1] ? t[0] / t[1] : 0; };
    const dias = w => { const d = cbDiasMeta(D0).map(z => z.x.d).filter(d => sem(d) === w).sort(); return d[0].slice(8) + ' a ' + d[d.length - 1].slice(8); };
    const pw = W.slice().sort((a, b) => pc(b) - pc(a))[0];
    return cbTopo('Semana a semana por base', 'Pior: dias ' + dias(pw), pct1(pc(pw)) + ' dos dias de equipe com meta ficaram zerados nessa semana · na tabela, quanto mais vermelho, pior · a última semana ainda está em andamento') +
      cbTab(['Base'].concat(W.map(w => 'Dias ' + dias(w))), bases.map(b => ['<b>' + esc(b) + '</b>'].concat(W.map(w => { const c = o[b][w]; if (!c) return '–'; const q = c.p / c.n; return '<span class="vs-cal" style="background:rgba(200,16,46,' + Math.min(.9, q * 2.2).toFixed(2) + ')" title="' + c.p + ' de ' + c.n + '">' + pct1(q) + '</span>'; }))));
  }
  /* linha acumulada: meta, realizado e projeção no ritmo atual */
  /* valor escrito no próprio gráfico, com um traço até o ponto */
  function rotulos(xr, yr, xp, yp, ar, proj, noFim) {
    const bloco = (px, py, tx, ty, lado, cor, nome, v) => '<line x1="' + px.toFixed(1) + '" y1="' + py.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y2="' + (ty < py ? ty + 20 : ty - 13).toFixed(1) + '" stroke="' + cor + '" stroke-width="1.5"/><circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="' + cor + '"/>' +
      '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + lado + '" style="font-size:11px;font-weight:800;fill:' + cor + '">' + nome + '</text><text x="' + tx.toFixed(1) + '" y="' + (ty + 16).toFixed(1) + '" text-anchor="' + lado + '" style="font-size:16px;font-weight:900;fill:' + cor + '">' + v + '</text>';
    const yR = noFim || yr > 170 ? Math.max(14, yr - 55) : yr + 55, yP = Math.min(225, yp + 65);
    return bloco(xr, yr, noFim ? xr - 40 : xr + 22, yR, noFim ? 'end' : 'start', '#1e9e4a', 'realizado', mil(ar)) + (noFim && xp - xr < 1 ? '' : bloco(xp, yp, xp, yP, 'end', '#c4860a', 'projeção', mil(proj)));
  }
  function cbCurva(linhas, mMes, proj, D0) {
    const D = cbR.D, i0 = D.reduce((a, d, i) => d <= D0 ? i : a, 0); let am = 0, ar = 0;
    const P = D.slice(0, i0 + 1).map(d => { for (const l of linhas) { const x = l.ds.find(y => y.d === d); if (x) { am += x.m; ar += x.r; } } return [am, ar]; });
    const mx = Math.max(1, mMes, proj, ar) * 1.08, X = i => 50 + i / Math.max(1, D.length - 1) * 900, Y = v => 250 - v / mx * 220;
    const pl = k => P.map((p, i) => X(i).toFixed(1) + ',' + Y(p[k]).toFixed(1)).join(' '), fim = X(D.length - 1);
    return '<div class="vs-rol"><svg class="vs-mapa" viewBox="0 0 1000 292" role="img" aria-label="Acumulado do mês: meta, realizado e projeção"><line x1="50" x2="950" y1="250" y2="250" stroke="currentColor" stroke-opacity=".3"/>' +
      '<line x1="50" x2="950" y1="' + Y(mMes).toFixed(1) + '" y2="' + Y(mMes).toFixed(1) + '" stroke="currentColor" stroke-dasharray="3 5" stroke-opacity=".5"/><text x="50" y="' + (Y(mMes) - 6).toFixed(1) + '">meta do mês ' + mil(mMes) + '</text>' +
      '<polyline points="' + pl(0) + '" fill="none" stroke="currentColor" stroke-width="2.5"/><polyline points="' + pl(1) + '" fill="none" stroke="#1e9e4a" stroke-width="4"/>' +
      '<line x1="' + X(i0).toFixed(1) + '" y1="' + Y(ar).toFixed(1) + '" x2="' + fim + '" y2="' + Y(proj).toFixed(1) + '" stroke="#e09b12" stroke-width="3" stroke-dasharray="8 6"/><circle cx="' + fim + '" cy="' + Y(proj).toFixed(1) + '" r="5" fill="#e09b12"/>' + rotulos(X(i0), Y(ar), fim, Y(proj), ar, proj, i0 >= D.length - 3) +
      D.map((d, i) => { const h = i === i0, r = cbDia(d).split(' '), x = X(i).toFixed(1), cor = h ? 'fill:#1e9e4a;' : '';
        return '<line x1="' + x + '" x2="' + x + '" y1="250" y2="255" stroke="currentColor" stroke-opacity=".35"/><text x="' + x + '" y="270" text-anchor="middle" style="font-size:13px;font-weight:800;' + cor + '">' + r[0] + '</text><text x="' + x + '" y="285" text-anchor="middle" style="font-size:11px;' + cor + '">' + (r[1] || '') + '</text>'; }).join('') + '</svg></div>' +
      '<p class="cb-lg"><i style="background:var(--fg)"></i>meta acumulada <i class="cb-vd"></i>realizado ' + mil(ar) + ' <i class="cb-am"></i>projeção ' + mil(proj) + ' (' + pct1(mMes ? proj / mMes : 0) + ')</p>';
  }
  const cbComMeta = E => E.filter(e => e.q.tp !== 'DISP' && e.mMes > 0);
  function cbGeral({ E, resta, D0 }) {
    const L = cbComMeta(E), nomes = new Set(L.map(e => e.r)), m = L.reduce((a, e) => a + e.mMes, 0), p = L.reduce((a, e) => a + e.re + e.media * resta, 0);
    return cbTopo('Como o mês vai fechar', pct1(m ? p / m : 0), 'se cada equipe seguir no ritmo que vem fazendo · só equipes medidas pela produção, sem as de valor fixo') + cbCurva(cbR.L.filter(l => nomes.has(l.q.r)), m, p, D0) + cbNota('Só equipes medidas pela produção. Projeção é estimativa, supondo produção em todos os dias úteis que restam.');
  }
  function cbFaixas({ E, resta }) {
    const F = [['Abaixo de 70%', 0, .7, 'vs-vm'], ['70 a 89%', .7, .9, 'vs-vm'], ['90 a 99%', .9, 1, 'vs-am'], ['100 a 109%', 1, 1.1, 'vs-vd'], ['110% ou mais', 1.1, 1e9, 'vs-vd']];
    const L = cbComMeta(E).map(e => ({ e, p: (e.re + e.media * resta) / e.mMes })), G2 = F.map(f => ({ f, L: L.filter(o => o.p >= f[1] - 1e-9 && o.p < f[2] - 1e-9).sort((a, b) => a.p - b.p) })), mx = Math.max(1, ...G2.map(g => g.L.length));
    const abaixo = L.filter(o => o.p < .99999).length;
    return cbTopo('Em que faixa cada equipe vai terminar', abaixo + ' equipes', 'devem terminar abaixo da meta se nada mudar (de ' + L.length + ')') +
      G2.map(g => '<details class="vs-fx"><summary>' + cbBarra(g.f[0], g.L.length, mx, g.f[3], g.L.length + ' eq.') + '</summary><p>' + (g.L.map(o => cbEqBt(o.e) + ' <small>' + pct1(o.p) + '</small>').join(' · ') || 'nenhuma') + '</p></details>').join('') + cbNota('Toque numa faixa para ver os prefixos.');
  }
  function cbBasesR({ E, resta }) {
    const o = {};
    for (const e of cbComMeta(E)) { const g = o[e.q.b] = o[e.q.b] || { m: 0, re: 0, p: 0, falta: 0, md: 0, n: 0 }; g.n++; g.m += e.mMes; g.re += e.re; g.p += e.re + e.media * resta; g.md += e.media; }
    const L = Object.entries(o).map(([b, g]) => (g.b = b, g.falta = Math.max(0, g.m - g.re), g.pd = resta ? g.falta / resta : 0, g)).sort((a, b) => a.p / a.m - b.p / b.m);
    if (!L.length) return '';
    return cbTopo('Base por base', esc(L[0].b), 'tem a menor projeção: ' + pct1(L[0].p / L[0].m)) +
      cbTab(['Base', 'Equipes', 'Meta do mês', 'Feito', 'Falta', 'Precisa por dia', 'Faz por dia', 'Projeção'], L.map(g => ['<b>' + esc(g.b) + '</b>', g.n, mil(g.m), mil(g.re), mil(g.falta), mil(g.pd), mil(g.md), '<em class="' + (g.p >= g.m ? 'vs-vd' : g.p >= g.m * .9 ? 'vs-am' : 'vs-vm') + '">' + pct1(g.p / g.m) + '</em>']));
  }
  const cbLinhaDe = r => cbR.L.find(y => y.q.r === r);
  function cbRxAcum(X) {
    const e = cbEscolhida(X.E), p = e.re + e.media * X.resta;
    return cbTopo('Acumulado do mês', esc(e.r), e.q.tp === 'DISP' ? 'equipe de valor fixo' : 'no ritmo atual termina com ' + pct1(e.mMes ? p / e.mMes : 0) + ' da meta') + cbCurva([cbLinhaDe(e.r)], e.mMes, p, X.D0);
  }
  function cbRxSem(X) {
    const e = cbEscolhida(X.E), o = {};
    for (const x of cbLinhaDe(e.r).ds) { if (x.d > X.D0 || !(x.m > 0)) continue; const k = cbSemDia(x.d), g = o[k] = o[k] || { n: 0, r: 0, m: 0 }; g.n++; g.r += x.r; g.m += x.m; }
    const L = Object.entries(o).sort((a, b) => b[1].r / b[1].m - a[1].r / a[1].m); if (!L.length) return '';
    const mx = Math.max(.01, ...L.map(a => a[1].r / a[1].m));
    return cbTopo('Rendimento por dia da semana', esc(L[0][0]) + ' é o melhor', 'produzido sobre a meta daquele dia da semana · são poucos dias de cada (veja ao lado do nome): use como pista') + L.map(a => cbBarra(a[0] + '<em>' + a[1].n + ' dias · média ' + mil(a[1].r / a[1].n) + '</em>', a[1].r / a[1].m, mx, a[1].r >= a[1].m - .5 ? 'vs-vd' : 'vs-am', pct1(a[1].r / a[1].m))).join('');
  }
  function cbRxServ(X) {
    const e = cbEscolhida(X.E), l = cbLinhaDe(e.r), S = {}, C = {};
    for (const [dd, lst] of Object.entries((l.q.prod && l.q.prod.s) || {})) { if (+dd > +X.D0.slice(8)) continue; for (const it of lst) { const g = S[it[0]] = S[it[0]] || { q: 0, v: 0, d: new Set() }; g.q += +it[1] || 0; g.v += +it[2] || 0; g.d.add(dd); const c = it[3] || 'sem município'; C[c] = (C[c] || 0) + (+it[2] || 0); } }
    const L = Object.entries(S).sort((a, b) => b[1].v - a[1].v), Lc = Object.entries(C).sort((a, b) => b[1] - a[1]), tot = L.reduce((a, x) => a + x[1].v, 0);
    if (!L.length) return cbTopo('Serviços e municípios', '–', 'A fonte desta equipe não traz o detalhe dos serviços.');
    let ac = 0, n80 = 0; L.forEach((x, i) => { ac += x[1].v; if (!n80 && ac >= tot * .8) n80 = i + 1; });
    return cbTopo('Serviços e municípios', n80 + ' serviços', 'fazem 80% do valor desta equipe (de ' + L.length + ' serviços diferentes)') +
      cbTab(['Serviço', 'Quantidade', 'Dias', 'Valor', 'Parte'], L.slice(0, 20).map(x => [esc(x[0]), numBR(Math.round(x[1].q * 10) / 10), x[1].d.size, mil(x[1].v), pct1(x[1].v / tot)])) +
      '<small class="cb-st">Onde trabalhou</small>' + Lc.slice(0, 8).map(c => cbBarra(esc(c[0]), c[1], Lc[0][1], 'vs-am', mil(c[1]))).join('');
  }
  function cbFora({ D0 }) {
    const L = cbDiasMeta(D0).filter(o => o.x.r > o.x.m * 2.5).map(o => ({ r: o.l.q.r, d: o.x.d, v: o.x.r, m: o.x.m, q: o.x.r / o.x.m })).sort((a, b) => b.q - a.q);
    return cbTopo('Lançamentos fora do comum', String(L.length), 'dias em que a equipe lançou mais de 2,5 vezes a meta do dia · vale conferir quantidade e prefixo') +
      (L.length ? cbTab(['Equipe', 'Dia', 'Lançado', 'Meta do dia', 'Vezes a meta'], L.slice(0, 25).map(o => [cbEqBt(o), cbDia(o.d), mil(o.v), mil(o.m), numBR(Math.round(o.q * 10) / 10) + 'x'])) : cbNota('Nenhum dia fora do comum.'));
  }
  function cbAtraso({ E, D0 }) {
    const datas = cbR.D.filter(d => d <= D0), L = datas.map(d => ({ d, n: E.filter(e => e.semApont.includes(d.slice(8))).length })), mx = Math.max(1, ...L.map(x => x.n)), tot = L.reduce((a, x) => a + x.n, 0);
    return cbTopo('Quando faltou apontamento', String(tot), 'dias de equipe GOMAN com sinal no SIGA e nada lançado · os últimos dias costumam ser atraso') +
      '<div class="vs-rol"><div class="vs-dias">' + L.map(x => '<div title="' + esc(cbDia(x.d) + ' · ' + x.n + ' equipes') + '"><b>' + (x.n || '') + '</b><i><u class="vs-am" style="height:' + (x.n / mx * 100).toFixed(1) + '%;min-height:' + (x.n ? 4 : 0) + 'px"></u></i><span>' + x.d.slice(8) + '</span><small>' + cbSemDia(x.d) + '</small></div>').join('') + '</div></div>';
  }
  function cbFontes({ D0 }) {
    const o = {};
    for (const l of cbR.L) { if (l.q.tp === 'DISP') continue; const g = o[l.q.ar] = o[l.q.ar] || {}; for (const x of l.ds) if (x.d <= D0 && x.r > 0) g[x.d] = (g[x.d] || 0) + 1; }
    const L = Object.entries(o).map(([a, g]) => { const ds = Object.keys(g).sort(), u = ds[ds.length - 1], ant = ds.slice(-8, -1).map(d => g[d]).sort((p, q) => p - q), tip = ant[Math.floor(ant.length / 2)] || 0; return [a, u, g[u] || 0, tip]; }).filter(x => x[1]);
    return cbTopo('Os dados estão completos?', 'Último dia', 'compara o último dia lançado de cada área com o normal dos dias anteriores') +
      cbTab(['Área', 'Último dia com produção', 'Equipes nesse dia', 'Normal', 'Situação'], L.map(x => ['<b>' + esc(x[0]) + '</b>', cbDia(x[1]), x[2], x[3], x[2] < x[3] * .7 ? '<em class="vs-am">parece incompleto</em>' : 'ok']));
  }
  function cbPorBase({ E }) {
    const o = {};
    for (const e of E) { const g = o[e.q.b] = o[e.q.b] || [0, 0, 0, 0]; if (!e.m && e.re > 0) g[0]++; g[1] += e.semSinal || 0; g[2] += e.semApont.length; if (e.q.tp === 'DISP') g[3]++; }
    return cbTopo('Pendências por base', 'Quem acertar', 'o que cada base precisa conferir') +
      cbTab(['Base', 'Equipes sem meta', 'Dias sem sinal', 'Dias sem apontamento', 'Equipes de valor fixo'], Object.entries(o).sort((a, b) => (b[1][1] + b[1][2]) - (a[1][1] + a[1][2])).map(([b, g]) => ['<b>' + esc(b) + '</b>', g[0], g[1], g[2], g[3]]));
  }
  const cbSec = (id, h) => h ? '<article class="vs-sec" id="vs-' + id + '">' + h + '</article>' : '';
  /* Dias parados por área: cada uma com o seu nome para o dia zerado */
  let cbArea = '', cbLim = '';
  const cbEspera = (ar, d) => ar === 'GOMAN' && !!cbLim && d > cbLim;
  const DPA = [['', 'Todas'], ['GOMAN', 'GOMAN · falta apontamento'], ['GSTC', 'GSTC · ausente'], ['GERE', 'Fiscalização · falta']];
  const TERMOS = {
    GOMAN: [['Dias parados · meta no dia e produção zero', 'Falta apontamento · meta no dia e nada lançado'], ['quem parou de verdade', 'quem está sem apontamento'], ['Equipes paradas por dia', 'Equipes sem apontamento por dia'], ['ver quem parou', 'ver quem está sem apontamento'], ['quem parou', 'quem está sem apontamento'], ['nenhum dia parado', 'nenhum dia sem apontamento'], ['Dias parados', 'Dias sem apontamento'], ['dias parados', 'dias sem apontamento'], ['dia parado', 'dia sem apontamento'], ['equipes paradas', 'equipes sem apontamento'], ['Zerou ', 'Sem apontamento em '], ['paradas há', 'sem apontamento há'], ['Parada agora há', 'Sem apontamento há'], ['valor parado', 'valor sem apontamento'], ['VALOR PARADO', 'VALOR SEM APONTAMENTO'], ['mil parados', 'mil sem apontamento'], ['zero a cobrar', 'apontamento a cobrar']],
    GSTC: [['Dias parados · meta no dia e produção zero', 'Ausente · meta no dia e nada registrado'], ['quem parou de verdade', 'quem ficou ausente'], ['Equipes paradas por dia', 'Equipes ausentes por dia'], ['ver quem parou', 'ver quem ficou ausente'], ['quem parou', 'quem ficou ausente'], ['nenhum dia parado', 'nenhuma ausência'], ['Dias parados', 'Dias ausentes'], ['dias parados', 'dias ausentes'], ['dia parado', 'dia ausente'], ['equipes paradas', 'equipes ausentes'], ['Zerou ', 'Ausente em '], ['paradas há', 'ausentes há'], ['Parada agora há', 'Ausente há'], ['valor parado', 'valor ausente'], ['mil parados', 'mil ausentes'], ['zero a cobrar', 'ausência a cobrar']]
  };
  const cbTermos = h => (TERMOS[cbArea] || []).reduce((t, x) => t.split(x[0]).join(x[1]), h);
  const cbAreaBt = () => '<nav class="vs-nav" aria-label="Área">' + DPA.map(a => '<button type="button" data-dpa="' + a[0] + '" aria-pressed="' + (cbArea === a[0]) + '">' + a[1] + '</button>').join('') + '</nav>';
  /* fiscalização é valor fixo: o dia parado é a falta que o site já recebe */
  function cbFaltasGere(E, D0) {
    const linha = new Map(cbR.L.map(l => [l.q.r, l]));
    const L = E.map(e => { const d = linha.get(e.r).ds.filter(x => x.d <= D0 && x.fal > 0); return { e, d, v: d.reduce((a, x) => a + Math.max(0, x.m - x.r), 0) }; }).filter(o => o.d.length).sort((a, b) => b.v - a.v);
    return cbTopo('Faltas · lançadas no site', mil(L.reduce((a, o) => a + o.v, 0)), L.length + ' equipes com falta até ' + G.dSem(D0)) +
      (L.length ? cbTab(['Equipe', 'Faltas em', 'Dias com falta', 'Valor que deixou de contar'], L.map(o => [cbEqBt(o.e), o.d.map(x => x.d.slice(8)).join(', '), o.d.length, mil(o.v)])) : cbNota('Nenhuma falta lançada.'));
  }
  function cbDiasArea(X) {
    const d = new Date(X.D0 + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 3); cbLim = d.toISOString().slice(0, 10);
    const todos = cbR, E0 = X.E.filter(e => !cbArea || e.q.ar === cbArea);
    if (cbArea === 'GERE') return cbAreaBt() + cbSec(0, cbFaltasGere(E0, X.D0));
    let n = 0, v = 0;
    const E = E0.map(e => { if (e.q.ar !== 'GOMAN') return e; const esp = e.par.filter(x => x.d > cbLim); n += esp.length; v += esp.reduce((a, x) => a + x.m, 0); return Object.assign({}, e, { par: e.par.filter(x => x.d <= cbLim) }); });
    try {
      cbR = Object.assign({}, todos, { L: todos.L.filter(l => !cbArea || l.q.ar === cbArea) });
      const Y = Object.assign({}, X, { E }), L = [['Cobrar primeiro', cbFila], ['Calendário', cbParados], ['Onde para', cbOnde], ['Quem concentra', cbPareto], ['Dia da semana', cbSemana], ['Semana a semana', cbEvol], ['Reincidentes', cbReinc]].map(a => [a[0], a[1](Y)]).filter(a => a[1]);
      return cbAreaBt() + (n ? cbNota('GOMAN: ' + n + ' dias de equipe dos últimos 3 dias (' + mil(v) + ') estão aguardando lançamento e não entram na cobrança.') : '') +
        cbTermos('<nav class="vs-nav" aria-label="Ir para">' + L.map((a, k) => '<button type="button" data-vsj="' + k + '">' + a[0] + '</button>').join('') + '</nav>' + L.map((a, k) => cbSec(k, a[1])).join(''));
    } finally { cbR = todos; }
  }
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#prdGPag [data-dpa]'); if (!t) return; cbArea = t.dataset.dpa; cbD = ''; cbTodas = false; cbFilTodas = false; cbPinta(); });
  function cbTela(v, X) {
    if (v === 'par') return cbDiasArea(X);
    cbLim = '';
    let L;
    if (v === 'rx') {
      const r = cbRaio(X), cab = r.split('<div class="cb-qs">')[0];
      if (!X.E.some(e => e.m > 0)) return r;
      L = [['Resumo', r], ['Turno', cbTopo('Turno', esc(cbEq), 'para onde vai o tempo, pela Jornada em Campo') + cbRxTurno(X)], ['Dia a dia', cbTopo('Dia a dia', esc(cbEq), 'o que a equipe fez em cada dia, contra a meta') + cbRxDia(X)], ['Acumulado', cbRxAcum(X)], ['Dia da semana', cbRxSem(X)], ['Serviços', cbRxServ(X)], ['Comparação', cbTopo('Comparação com o grupo', esc(cbEq), 'contra as equipes do mesmo tipo') + cbRxComp(X)]];
    } else L = {
      rt: [['Fechamento', cbGeral], ['Faixas', cbFaixas], ['Bases', cbBasesR], ['Lista', cbRitmo], ['Mapa de risco', cbMapa], ['Simulador', cbSim]],
      cf: [['Lista', cbConf], ['Completude', cbFontes], ['Fora do comum', cbFora], ['Sem apontamento', cbAtraso], ['Por base', cbPorBase], ['Impacto', cbImpacto], ['Para enviar', cbTexto]] }[v].map(a => [a[0], a[1](X)]);
    L = L.filter(a => a[1]);
    return (v === 'rt' ? cbQuadroRitmo(X) : v === 'cf' ? cbQuadroConf(X) : '') + '<nav class="vs-nav" aria-label="Ir para">' + L.map((a, k) => '<button type="button" data-vsj="' + k + '">' + a[0] + '</button>').join('') + '</nav>' + L.map((a, k) => cbSec(k, a[1])).join('');
  }
  function cbPinta() { const s = document.querySelector('#prdGPag .cb[data-cbv]'); if (!s) return; s.innerHTML = cbTela(s.dataset.cbv, cbDados(cbR)); cbEnche(); }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('#prdGPag [data-vsj], #prdGPag [data-base], #prdGPag [data-copiar]'); if (!t) return;
    if (t.dataset.vsj != null) { document.getElementById('vs-' + t.dataset.vsj).scrollIntoView({ behavior: 'smooth', block: 'start' }); } else if (t.dataset.base != null) { cbBase = t.dataset.base; cbPinta(); }
    else { const x = document.querySelector('#prdGPag .vs-tx'); navigator.clipboard.writeText(x.value).then(() => t.textContent = 'Copiado', () => { x.select(); t.textContent = 'Selecionado: aperte Ctrl+C'; }); }
  });
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#prdGPag [data-fil], #prdGPag [data-flm]'); if (!t) return; if (t.dataset.fil != null) { cbFil = +t.dataset.fil; cbFilTodas = false; } else cbFilTodas = !cbFilTodas; cbPinta(); });
  document.addEventListener('input', ev => { if (!(ev.target.matches && ev.target.matches('#prdGPag [data-ac]'))) return; cbAc = +ev.target.value; document.querySelector('#prdGPag [data-acv]').textContent = '+' + cbAc + '%'; document.querySelector('#prdGPag [data-sim]').innerHTML = cbSimNum(cbDados(cbR)); });
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: [
    '#prdGPag .vs-nav,#prdGPag .vs-ch{display:flex;flex-wrap:wrap;gap:6px}#prdGPag .vs-nav{margin-bottom:8px;padding-bottom:12px;border-bottom:1px solid var(--line)}#prdGPag .vs-nav button,#prdGPag .vs-ch button{min-height:40px;padding:0 18px;border:1px solid var(--line);border-radius:99px;background:transparent;color:var(--muted);font:inherit;font-weight:800;cursor:pointer}#prdGPag .vs-nav button[aria-pressed=true],#prdGPag .vs-ch button[aria-pressed=true]{background:#6a1224;border-color:#6a1224;color:#fff}',
    '#prdGPag .vs-b{display:grid;grid-template-columns:minmax(150px,230px) minmax(0,1fr) 90px;gap:12px;align-items:center;min-height:30px}#prdGPag .vs-b>span{display:flex;flex-wrap:wrap;gap:0 8px;align-items:center}#prdGPag .vs-b em{font-style:normal;font-size:11.5px;color:var(--muted);flex-basis:100%}#prdGPag .vs-b>i{display:flex;height:14px;border-radius:8px;background:var(--sunken);overflow:hidden}#prdGPag .vs-b u{display:block;height:100%}#prdGPag .vs-b>b{text-align:right;font-variant-numeric:tabular-nums}#prdGPag .vs-b .cb-eq{min-height:28px}',
    '#prdGPag .cb .vs-vm{background:#c8102e}#prdGPag .cb .vs-am{background:#e09b12}#prdGPag .cb .vs-vd{background:#1e9e4a}#prdGPag .cb .vs-br{background:#6a1224}#prdGPag .cb em.vs-vm,#prdGPag .cb em.vs-am{font-style:normal;font-weight:800;color:#fff;border-radius:7px;padding:2px 8px}',
    '#prdGPag .vs-rol{overflow-x:auto;min-height:max-content}#prdGPag .vs-t{width:100%;border-collapse:collapse;min-width:640px}#prdGPag .vs-t th,#prdGPag .vs-t td{padding:6px 10px;text-align:left;background:transparent;color:var(--fg);border-bottom:1px solid var(--line)}#prdGPag .vs-t th{color:var(--muted);font-size:12px}',
    '#prdGPag .cb-fr{margin:4px 0;font-size:18px}#prdGPag .vs-dias{display:flex;gap:4px;min-width:700px}#prdGPag .vs-dias>div{flex:1;display:grid;justify-items:center;gap:3px}#prdGPag .vs-dias b{font-size:11px}#prdGPag .vs-dias i{position:relative;display:flex;align-items:flex-end;width:100%;height:180px;border-radius:6px;background:var(--sunken)}#prdGPag .vs-dias u{width:100%;min-height:4px;border-radius:6px}#prdGPag .vs-dias s{position:absolute;left:0;right:0;height:2px;background:var(--fg)}#prdGPag .vs-dias span{font-size:12px;font-weight:800}#prdGPag .vs-dias small{font-size:10px;color:var(--muted)}',
    '#prdGPag .vs-pt{display:flex;gap:2px;height:34px;border-radius:10px;overflow:hidden}#prdGPag .vs-mapa{display:block;width:100%;min-width:640px;height:auto}#prdGPag .vs-mapa text{fill:var(--muted);font-size:13px;font-weight:700}#prdGPag .vs-mapa circle{cursor:pointer}#prdGPag .vs-mapa circle:hover{stroke:var(--fg);stroke-width:3}',
    '#prdGPag .vs-sl{display:grid;gap:6px;padding:14px;border-radius:14px;background:var(--sunken);font-weight:800}#prdGPag .vs-sl b{font-size:24px}#prdGPag .vs-sl input{width:100%;min-height:44px;accent-color:#c8102e}#prdGPag [data-sim]{display:grid;gap:8px}',
    '#prdGPag .vs-tx{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--sunken);color:var(--fg);font:13px/1.6 inherit;resize:vertical}#prdGPag .vs-cp{min-height:44px;border:0;border-radius:12px;background:#6a1224;color:#fff;font:inherit;font-weight:800;cursor:pointer}',
    '#prdGPag .vs-sec{display:grid;gap:10px;align-content:start;min-width:0;padding:16px 18px;background:var(--surface);border:1px solid var(--line);border-top:3px solid #2a0a11;border-radius:var(--r-lg,16px);box-shadow:var(--sh-1);scroll-margin-top:90px}#prdGPag .cb .cb-h:not(.cb-rxh){grid-template-columns:40px minmax(0,1fr);column-gap:12px;align-items:start}#prdGPag .cb .cb-h:not(.cb-rxh)::before{content:"";grid-row:1/span 3;width:40px;height:40px;border-radius:12px;background:linear-gradient(#fff,#fff) 12px 21px/4px 8px no-repeat,linear-gradient(#fff,#fff) 18px 13px/4px 16px no-repeat,linear-gradient(#fff,#fff) 24px 17px/4px 12px no-repeat,linear-gradient(135deg,#8c0f2e,#4a0b16)}#prdGPag .cb .cb-h small,#prdGPag .cb .cb-st{color:var(--fg);font-weight:900;font-size:14px}#prdGPag .cb .cb-h strong{font-size:30px}#prdGPag .cb .vs-nav{background:var(--surface);border:1px solid var(--line);border-radius:26px;padding:5px;margin:0;box-shadow:var(--sh-1)}#prdGPag .cb .vs-nav button{border:0}#prdGPag .cb .vs-nav button[aria-pressed=true],#prdGPag .cb .vs-nav button:hover{background:#6a1224;color:#fff}#prdGPag .vs-sec>*{min-width:0}#prdGPag .vs-cal{display:inline-block;min-width:64px;padding:4px 8px;border-radius:7px;font-weight:800;text-align:center}#prdGPag .vs-fx summary{list-style:none;cursor:pointer}#prdGPag .vs-fx p{margin:4px 0 10px;line-height:2}#prdGPag .vs-fx small{color:var(--muted)}',
    '@media(max-width:700px){#prdGPag .vs-b{grid-template-columns:1fr 80px}#prdGPag .vs-b>i{grid-column:1/-1;grid-row:2}}'
  ].join('') }));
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
.sv{display:grid;gap:14px;min-width:0}.sv>*{min-width:0}.sv-top{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:14px;border-radius:8px 34px 10px 34px;background:linear-gradient(155deg,#83162c,#43091a);color:#fff}
.sv-q{display:grid;gap:6px;padding:16px;border-radius:6px 24px 8px 24px;background:rgba(255,255,255,.1)}.sv-q>small{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;opacity:.85}.sv-q>strong{font-size:44px;line-height:1;font-variant-numeric:tabular-nums}.sv-q em{font-style:normal;font-size:18px;opacity:.8}.sv-q span{font-size:13px}
.sv-b{display:block;height:10px;border-radius:99px;background:var(--sunken);overflow:hidden}.sv-q .sv-b{background:rgba(255,255,255,.18);height:12px}.sv-b u{display:block;height:100%;border-radius:99px;text-decoration:none}
.sv-eqs,.sv-tipos{display:grid;gap:5px}.sv-e,.sv-t{border:1px solid var(--line);border-left:6px solid var(--c,#6a1224);border-radius:6px 20px 8px 20px;background:var(--surface);min-width:0}.sv summary{cursor:pointer;list-style:none}.sv summary::-webkit-details-marker{display:none}
.sv-e>summary{display:grid;grid-template-columns:minmax(130px,1fr) minmax(0,2fr) minmax(0,2fr) minmax(120px,1.2fr);gap:14px;align-items:center;padding:9px 14px}.sv-n{display:grid}.sv-n small{font-size:10px;font-weight:800;color:var(--muted);text-transform:uppercase}.sv-f{font-size:12px;font-weight:800;text-align:right}
.sv-l{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:8px;align-items:center;font-size:12px}.sv-l small{color:var(--muted);font-weight:700}.sv-l b{white-space:nowrap;font-variant-numeric:tabular-nums}.sv-d{padding:0 14px 14px;min-width:0}.sv .cg-tb{overflow-x:auto}
.sv-ba{display:grid;grid-template-columns:70px minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
.sv-t>summary{display:grid;grid-template-columns:minmax(0,1fr) 110px 140px;gap:10px;padding:10px 14px}.sv-t>summary span{text-align:right;font-variant-numeric:tabular-nums}.sv-t>div{padding:0 14px 10px}.sv-s>summary{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--line);font-size:12.5px}
#prdGPag .sv .sv-s p button{width:auto;height:auto;margin:0 6px 6px 0;padding:5px 12px;border:1px solid var(--line);border-radius:99px;background:none;color:var(--fg);font:inherit;font-size:12px;cursor:pointer}#prdGPag .sv button.sv-bt{width:auto;height:auto;margin-top:10px;min-height:40px;padding:0 18px;border:0;border-radius:99px;background:linear-gradient(155deg,#83162c,#43091a);color:#fff;font:inherit;font-weight:800;cursor:pointer}
.sv-col{display:flex;gap:4px;overflow-x:auto;padding:4px 0 8px}.sv-col>div{flex:1 0 34px;display:grid;justify-items:center;gap:3px;align-content:end}.sv-col>div i{display:block;width:70%;border-radius:8px 8px 3px 3px;background:linear-gradient(180deg,#a11d38,#5a0f20)}.sv-col b{font-size:10.5px;white-space:nowrap}.sv-col small{font-size:9.5px;color:var(--muted);writing-mode:vertical-rl;transform:rotate(180deg);height:66px}#prdGPag .sv .sv-col>button{flex:1 0 34px;display:grid;justify-items:center;gap:3px;width:auto;height:auto;padding:0;border:0;background:none;color:var(--fg);font:inherit;cursor:pointer}.sv-col span{position:relative;display:flex;align-items:flex-end;justify-content:center;width:100%;height:180px}.sv-col span i{display:block;width:72%;border-radius:8px 8px 3px 3px}.sv-col span u{position:absolute;left:8%;right:8%;height:3px;border-radius:3px;background:var(--fg);text-decoration:none}
@media (max-width:800px){.sv-top{grid-template-columns:minmax(0,1fr)}.sv-e>summary{grid-template-columns:minmax(0,1fr)}.sv-f{text-align:left}.sv-ba{grid-template-columns:minmax(0,1fr)}.sv-t>summary{grid-template-columns:minmax(0,1fr) auto}.sv-t>summary span:last-child{display:none}.sv-q>strong{font-size:34px}}
#prdGPag .sv .cg-abas{margin:0 0 4px auto;justify-content:flex-end}#prdGPag .sv .cg-abas button{width:auto;height:auto;min-height:34px;box-shadow:none;animation:none;border-radius:99px}#prdGPag .sv .cg-abas button:not([aria-pressed=true]){background:none;color:var(--muted)}
.sv-corpo{display:grid;gap:14px;min-width:0}.sv-corpo>*{min-width:0}.sv .sv-top{grid-template-columns:repeat(4,minmax(0,1fr))}.sv .sv-q>strong{font-size:32px}.sv-k{display:inline-block;min-width:24px;padding:1px 6px;border-radius:8px;color:#fff;font-style:normal;font-size:14px;font-weight:900;text-align:center;opacity:1}.sv-nt td small{display:block;font-size:10.5px;color:var(--muted)}
#prdGPag .sv button.sv-eq{width:auto;height:auto;padding:3px 10px;border:1px solid var(--line);border-radius:99px;background:none;color:var(--fg);font:inherit;font-weight:800;cursor:pointer}.sv-duas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
@media (max-width:1000px){.sv .sv-top{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:700px){.sv .sv-top,.sv-duas{grid-template-columns:minmax(0,1fr)}}
.sv .sv-top{grid-template-columns:repeat(3,minmax(0,1fr))}
.sv-fams{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,1fr));gap:10px}#prdGPag .sv .sv-fams button{display:grid;gap:5px;width:auto;height:auto;white-space:normal;text-align:left;padding:12px 14px;border:1px solid var(--line);border-radius:8px 24px 10px 24px;background:var(--surface);color:var(--fg);font:inherit;cursor:pointer}#prdGPag .sv .sv-fams button[aria-pressed=true]{background:linear-gradient(155deg,#83162c,#43091a);color:#fff;border-color:transparent;box-shadow:0 14px 26px -16px rgba(67,9,26,.9)}.sv-fams span{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11.5px}.sv-fams strong{font-size:28px;line-height:1;font-variant-numeric:tabular-nums}.sv-fams strong small{font-size:13px}.sv-fams .sv-fr small{font-size:10.5px;opacity:.75}.sv-fams .sv-mini{display:flex;align-items:flex-end;gap:2px;height:28px;justify-content:flex-start}.sv-mini i{flex:1;background:#a11d38;border-radius:2px}.sv-fams [aria-pressed=true] .sv-mini i{background:#fff;opacity:.85}.sv-fams .sv-k{font-size:11px}
.sv-col>div.fds{background:var(--sunken);border-radius:8px}.sv-col>div span{height:170px}
.sv-rank{display:grid;gap:4px;max-height:420px;overflow-y:auto}#prdGPag .sv .sv-rank button{display:grid;grid-template-columns:34px 96px minmax(0,1fr) 110px;gap:10px;align-items:center;width:auto;height:auto;padding:6px 8px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;color:var(--fg);font:inherit;text-align:left;cursor:pointer}.sv-rank em{font-style:normal;color:var(--muted);font-size:12px}.sv-rank b{font-size:12.5px}.sv-rank span{position:relative;height:14px;border-radius:99px;background:var(--sunken)}.sv-rank span i{display:block;height:100%;border-radius:99px}.sv-rank span u{position:absolute;top:-3px;bottom:-3px;width:3px;background:var(--fg)}.sv-rank strong{display:grid;text-align:right;font-variant-numeric:tabular-nums}.sv-rank strong small{font-size:10.5px;color:var(--muted);font-weight:600}
.sv-serv{display:grid;gap:4px;max-height:300px;overflow-y:auto}.sv-serv>div{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 80px;gap:10px;align-items:center;font-size:12px}.sv-serv i{display:block;height:10px;border-radius:99px;background:linear-gradient(90deg,#43091a,#a11d38)}.sv-serv b{text-align:right}
.sv .sv-mx{max-height:460px;overflow:auto}.sv-mx thead th{position:sticky;top:0;z-index:2}.sv-mx tbody th{position:sticky;left:0;background:var(--surface);z-index:1;text-align:left}.sv-mx td{text-align:center;font-weight:800;font-variant-numeric:tabular-nums}
@media (max-width:700px){.sv .sv-top{grid-template-columns:minmax(0,1fr)}.sv-fams{grid-template-columns:repeat(2,minmax(0,1fr))}#prdGPag .sv .sv-rank button{grid-template-columns:30px minmax(0,1fr) 90px}.sv-rank span{display:none}}
.sv .sv-col>div small{writing-mode:horizontal-tb;transform:none;height:auto;font-size:11px;font-weight:700}.sv-fams:not(.tudo)>button:nth-child(n+11){display:none!important}#prdGPag .sv button.sv-mais{justify-self:center;width:auto;height:auto;min-height:38px;padding:0 20px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--fg);font:inherit;font-weight:800;cursor:pointer}.sv-fams{grid-template-columns:repeat(5,minmax(0,1fr))!important}@media (max-width:1100px){.sv-fams{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media (max-width:700px){.sv-fams{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
#prdGPag .sv .cg-abas.sv-vis{margin:0 auto 4px;justify-content:center}
.sv .sv-dia{max-height:520px;overflow:auto}.sv-dia thead th{position:sticky;top:0;z-index:2}.sv-dia thead small{display:block;font-size:9.5px;opacity:.8}.sv-dia tbody th{position:sticky;left:0;z-index:1;background:var(--surface);text-align:left}.sv-dia td{text-align:center;font-weight:800;min-width:40px;font-variant-numeric:tabular-nums}.sv-dia td.ok{background:#12a54c;color:#fff}.sv-dia td.qs{background:#ffb400;color:#1d1416}.sv-dia td.no{background:#e5143a;color:#fff}.sv-dia td.sm{background:var(--sunken)}.sv-dia tfoot td,.sv-dia tfoot th{position:sticky;bottom:0;background:#43091a;color:#fff}
.sv-sem{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.sv-sem>div{display:grid;gap:2px;padding:14px;border-radius:8px 28px 10px 28px;border-top:7px solid var(--c);background:var(--surface);border-left:1px solid var(--line);border-right:1px solid var(--line);border-bottom:1px solid var(--line)}.sv-sem small{font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase}.sv-sem strong{font-size:34px;color:var(--c)}
.sv .cg-abas.sv-vis{justify-content:center}.sg-c{min-width:0;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}.sg-c>h4{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;align-items:center;margin:0 0 10px;color:var(--fg);font-size:16px;font-weight:900;text-transform:uppercase}
.sg-g3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.5fr);gap:12px}.sg-g2{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px}.sg-g13{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,3fr);gap:12px}.sg-g31{display:grid;grid-template-columns:minmax(0,2.6fr) minmax(0,1fr);gap:12px}.sg-lado{display:grid;gap:12px;align-content:start;min-width:0}
.sg-kpi{display:grid;grid-template-columns:1fr 1fr;border-radius:16px;overflow:hidden;background:linear-gradient(155deg,#83162c,#43091a);color:#fff}.sg-kpi>div{display:grid;gap:4px;align-content:center;justify-items:center;padding:14px 8px;text-align:center;border:1px solid rgba(255,255,255,.12)}.sg-kpi small{font-size:11px;font-weight:800;opacity:.85}.sg-kpi b{font-size:17px}.sg-kpi .sv-b{width:80%;background:rgba(255,255,255,.2)}
.sg-rol{max-height:380px;overflow:auto;min-width:0}.sg-rol.sg-alto{max-height:640px}.sg-t{width:100%;border-collapse:collapse;font-size:12px}.sg-t thead th{position:sticky;top:0;z-index:2;background:#6a1224;color:#fff;padding:7px 8px;text-transform:uppercase;font-size:11px;white-space:nowrap}.sg-t thead small{display:block;opacity:.8}.sg-t td,.sg-t tbody th,.sg-t tfoot th{padding:5px 8px;border-bottom:1px solid var(--line);text-align:center}.sg-t tbody th{text-align:left;white-space:nowrap}.sg-t tr[data-svf]{cursor:pointer}.sg-t tr.on th,.sg-t tr.on td{background:#6a1224;color:#fff}.sg-t td small{display:block;font-size:10px;color:var(--muted)}
.sg-mx tbody th,.sg-dia tbody th,.sg-dia tfoot th{position:sticky;left:0;z-index:1;background:var(--surface)}.sg-mx td{font-weight:900;min-width:58px;border:1px solid var(--surface)}
.sg-dia td{padding:3px}.sg-dia td span{display:grid;min-width:108px;padding:5px 6px;border-radius:8px;white-space:nowrap}.sg-dia td span small{color:inherit;font-size:10px}.sg-dia span.ok{background:#12a33c;color:#fff}.sg-dia span.no{background:#e4102f;color:#fff}.sg-dia span.sm{background:#ffb000;color:#231500}.sg-dia tfoot td,.sg-dia tfoot th{position:sticky;bottom:0;background:var(--surface);border-top:2px solid #6a1224}
.sg-mini{display:flex;align-items:flex-end;justify-content:center;gap:1px;height:24px}.sg-mini i{width:3px;background:#83162c}tr.on .sg-mini i{background:#fff}#prdGPag .sv .sg-sel{width:auto;min-height:34px;padding:0 10px;border:0;border-radius:10px;background:#6a1224;color:#fff;font:inherit;font-weight:800}
.sg-caps{display:flex;gap:6px;align-items:flex-end;overflow-x:auto;padding:2px 0 6px}#prdGPag .sv .sg-caps .sg-cap{flex:1 0 46px;display:grid;justify-items:center;gap:4px;width:auto;height:auto;padding:0;border:0;background:none;color:var(--fg);font:inherit;box-shadow:none}#prdGPag .sv .sg-caps button.sg-cap{cursor:pointer}.sg-cap em{font-style:normal;font-size:10px;font-weight:900;white-space:nowrap}.sg-cap span{position:relative;display:block;width:34px;height:170px;border-radius:14px;background:var(--sunken)}.sg-cap span i{position:absolute;left:0;right:0;bottom:0;border-radius:14px;background:linear-gradient(180deg,#8d1c33,#5a0b1d)}.sg-cap span u{position:absolute;left:-3px;right:-3px;height:3px;border-radius:3px;background:var(--fg)}.sg-cap small{font-size:10px;font-weight:800;text-align:center;white-space:nowrap}.sg-vert .sg-cap small{writing-mode:vertical-rl;transform:rotate(180deg);height:92px}
.sg-arco{display:grid;justify-items:center;text-align:center;color:var(--fg)}.sg-arco svg{width:100%;max-width:240px}.sg-arco small{font-size:11.5px;color:var(--muted)}.sg-2a{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sg-lado h5{margin:8px 0 4px;font-size:11px;text-align:center}.sg-sem{display:grid;grid-template-columns:repeat(3,1fr);border-radius:12px;overflow:hidden;text-align:center}.sg-sem span{display:grid;padding:9px 2px}.sg-sem small{font-size:9.5px;font-weight:800}.sg-sem b{font-size:11.5px}.sg-sem.ok{background:#12a33c;color:#fff}.sg-sem.no{background:#e4102f;color:#fff}
.sg-acum{display:inline-grid;gap:2px;margin-bottom:8px;padding:10px 16px;border-radius:12px;background:#6a1224;color:#fff;text-align:center}.sg-acum>div{display:flex;gap:18px}.sg-acum span{display:grid;font-size:10px;font-weight:800}.sg-acum b{font-size:16px}.sg-cls{display:flex;gap:8px;margin-bottom:10px}.sg-cls span{display:flex;gap:10px;align-items:center;padding:8px 16px;border-radius:10px;color:#fff;font-weight:900}.sg-cls b{font-size:20px}
@media (max-width:1100px){.sg-g3,.sg-g2,.sg-g13,.sg-g31{grid-template-columns:minmax(0,1fr)}}
.alt{display:grid;gap:10px;min-width:0}.alt>[data-altv]{min-width:0}.alt>[data-altv][hidden]{display:none}.alt>.cg-abas{justify-self:end}
.sg-sem b{font-size:11px!important;white-space:nowrap;letter-spacing:-.02em}.sg-sem span{min-width:0}.sg-sem{grid-template-columns:1.1fr 1.1fr .8fr!important}
.vl-man{padding:6px 2px 0}.vl-man h3{margin:0;font-size:30px;line-height:1.15;font-weight:900;color:var(--fg);text-wrap:balance}.vl-man p{margin:4px 0 0;font-size:13px;color:var(--muted)}
.vl-top{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}#prdGPag .sv .vl-top button{display:grid;gap:3px;align-content:start;justify-items:start;width:auto;height:auto;padding:16px 18px;border:0;border-radius:18px;background:var(--c);color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:0 14px 26px -18px var(--c)}.vl-top small{font-size:12px;font-weight:900;text-transform:uppercase}.vl-top strong{font-size:34px;line-height:1.1}.vl-top span{font-size:12px}.vl-top i{display:block;width:100%;height:8px;border-radius:9px;background:rgba(255,255,255,.28)}.vl-top u{display:block;height:100%;border-radius:9px;background:#fff;text-decoration:none}.vl-top em{font-style:normal;font-size:11.5px;font-weight:800}.vl-top em.sem{opacity:.75}
.vl-ir{position:sticky;top:74px;z-index:6;display:flex;justify-content:center;gap:10px;flex-wrap:wrap}#prdGPag .sv .vl-ir button{width:auto;height:auto;min-height:44px;padding:0 24px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--fg);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 8px 18px -10px rgba(67,9,26,.5)}#prdGPag .sv .vl-ir button:hover{background:#83162c;border-color:#83162c;color:#fff}
.vl-p{display:grid;gap:12px;min-width:0;scroll-margin-top:136px}.vl-chips{display:grid;grid-auto-flow:column;grid-auto-columns:148px;gap:8px;overflow-x:auto;padding:2px 2px 8px}#prdGPag .sv .vl-chips button{display:grid;gap:2px;justify-items:start;width:auto;height:auto;padding:10px 12px;border:2px solid var(--line);border-radius:14px;background:var(--surface);color:var(--fg);font:inherit;text-align:left;cursor:pointer}#prdGPag .sv .vl-chips button[aria-pressed="true"]{background:#83162c;border-color:#83162c;color:#fff}.vl-chips small{font-size:10.5px;font-weight:900;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}.vl-chips b{font-size:22px}.vl-chips .sg-mini{justify-content:flex-start}.vl-chips button[aria-pressed="true"] .sg-mini i{background:#fff}
@media (max-width:1100px){.vl-top{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:700px){.vl-man h3{font-size:21px}.vl-top strong{font-size:25px}.vl-ir{position:static}}
#prdGPag .sv .vl-top button[aria-pressed="true"]{outline:4px solid var(--fg);outline-offset:2px}
.cg-mt2 .tt{position:sticky;right:0;z-index:1;min-width:66px;font-weight:900;border-left:3px solid var(--fg)}.cg-mt2 thead th.tt{background:#6e1228!important;color:#fff!important}.cg-mt2 tfoot th,.cg-mt2 tfoot td{border-top:3px solid var(--fg);font-weight:900}.cg-mt2 tbody th,.cg-mt2 tfoot th{position:sticky;left:0;z-index:1;background:var(--surface)!important;color:var(--fg)!important;white-space:nowrap}
#prdGPag .sv .vl-man h3{font-size:22px!important}#prdGPag .sv .vl-man p{font-size:12px}#prdGPag .sv .vl-top button{min-height:0!important;padding:10px 14px!important}#prdGPag .sv .vl-top small{font-size:11px}#prdGPag .sv .vl-top strong{font-size:24px!important;line-height:1.15}#prdGPag .sv .vl-top span{font-size:11px}#prdGPag .sv .vl-top em{font-size:10.5px}#prdGPag .sv .vl-ir button{font-size:12px;min-height:34px;padding:6px 14px}#prdGPag .sv .vl-p h4{font-size:13.5px!important}#prdGPag .sv .vl-chips button{min-height:0!important;padding:7px 10px!important}#prdGPag .sv .vl-chips b{font-size:16px!important}#prdGPag .sv .vl-chips small{font-size:10.5px}#prdGPag .sv .sg-vert{zoom:.82}#prdGPag .sv .sg-meses{zoom:.82}#prdGPag .sv .sg-cls b{font-size:15px}#prdGPag .sv .cg-bx{padding:12px 14px}
#prdGPag .dz svg .dz-nm{font-size:11px;cursor:pointer}#prdGPag .dz-fio{fill:none;stroke-width:1;stroke-opacity:.55}#prdGPag .dz-hv{display:none;pointer-events:none}#prdGPag .dz-hv line{stroke:#fff;stroke-width:1.5}#prdGPag .dz-hv rect{fill:#fff}#prdGPag .dz svg .dz-hv text{fill:#3d0a18;font-weight:800}
#prdGPag .dz-t{color:#d8aab5;font-weight:700}#prdGPag .dz-rk{display:grid;gap:6px}#prdGPag .dz-rk button{display:grid;grid-template-columns:34px 150px minmax(60px,1fr) 100px 110px;gap:10px;align-items:center;min-height:36px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:#fff;font:inherit;text-align:left;cursor:pointer}#prdGPag .dz-rk button:hover{background:#5a1426}#prdGPag .dz-rk i{height:16px;border-radius:8px;background:#5a1426;overflow:hidden}#prdGPag .dz-rk u{display:block;height:100%;border-radius:8px;background:var(--c)}#prdGPag .dz-rk em{font-style:normal;font-weight:800;text-align:right;font-variant-numeric:tabular-nums}#prdGPag .dz-rk small{color:#d8aab5}@media(max-width:700px){#prdGPag .dz-rk button{grid-template-columns:30px 1fr auto;row-gap:4px;padding:6px 8px}#prdGPag .dz-rk i{grid-column:1/-1;grid-row:2}#prdGPag .dz-rk small{display:none}}
#prdGPag .dz{display:grid;gap:12px;margin-bottom:12px;padding:20px;border-radius:24px;background:#3d0a18;color:#fff}#prdGPag .dz header{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:flex-end}#prdGPag .dz header div{display:grid;gap:2px}#prdGPag .dz header strong{font-size:38px;font-weight:900;line-height:1.1}#prdGPag .dz header span{font-size:13px}#prdGPag .dz small{font-size:11px;font-weight:800;text-transform:uppercase;color:#d8aab5}#prdGPag .dz header p{margin:0;font-size:11.5px;color:#d8aab5}#prdGPag .dz header p i{display:inline-block;width:9px;height:9px;margin:0 4px 0 10px;border-radius:50%;background:var(--c)}#prdGPag .dz .dz-rol{overflow-x:auto}#prdGPag .dz svg{display:block;width:100%;min-width:640px;height:auto}#prdGPag .dz svg text{fill:#d8aab5;font-size:12px;text-anchor:middle}#prdGPag .dz svg .dz-mt{fill:#fff;font-weight:800}#prdGPag .dz svg .dz-nm{fill:#fff;font-weight:700}#prdGPag .dz .dz-gr{stroke:#fff;stroke-opacity:.15}#prdGPag .dz .dz-meta{stroke:#fff;stroke-width:2;stroke-dasharray:5 5}#prdGPag .dz .dz-pt{cursor:pointer}#prdGPag .dz .dz-pt:hover{stroke:#fff;stroke-width:3}#prdGPag .dz .dz-cob{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#prdGPag .dz .dz-cob button{min-height:40px;padding:0 14px;border:1px solid rgba(244,193,93,.5);border-radius:999px;background:rgba(244,193,93,.12);color:#fff;font:inherit;font-size:12.5px;cursor:pointer}#prdGPag .dz .dz-pl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid #6b2334;padding-top:12px}#prdGPag .dz .dz-pl button{display:grid;gap:2px;justify-items:start;align-content:start;padding:0 14px;border:0;border-left:1px solid #6b2334;background:none;color:#fff;font:inherit;text-align:left;cursor:pointer}#prdGPag .dz .dz-pl button:first-child{border-left:0;padding-left:0}#prdGPag .dz .dz-pl strong{font-size:26px;font-weight:900;color:var(--c);line-height:1.2}#prdGPag .dz .dz-pl span{font-size:11.5px;color:#d8aab5}@media (max-width:700px){#prdGPag .dz .dz-pl{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0}#prdGPag .dz .dz-pl button:nth-child(3){border-left:0;padding-left:0}}
#prdGPag .pst{padding:14px;border-radius:18px;background:#3d0a18;color:#fff}#prdGPag .pst input{position:absolute;opacity:0;width:1px;height:1px}#prdGPag .pst label{display:inline-flex;align-items:center;min-height:38px;margin:0 6px 10px 0;padding:0 16px;border:1px solid #8a4456;border-radius:999px;font-size:12.5px;font-weight:700;cursor:pointer}#prdGPag .pst input:checked+label{background:#fff;color:#3d0a18;border-color:#fff}#prdGPag .pst input:focus-visible+label{outline:2px solid #f4c15d;outline-offset:2px}#prdGPag .pst .pst-l{display:none;gap:4px}#prdGPag .pst #pst0:checked~[data-k="0"]{display:grid}#prdGPag .pst #pst1:checked~[data-k="1"]{display:grid}#prdGPag .pst #pst2:checked~[data-k="2"]{display:grid}#prdGPag .pst button{display:grid;grid-template-columns:34px minmax(90px,150px) minmax(40px,1fr) minmax(86px,120px);gap:10px;align-items:center;min-height:44px;padding:3px 8px;border:0;border-radius:12px;background:none;color:#fff;font:inherit;text-align:left;cursor:pointer}#prdGPag .pst button:hover{background:rgba(255,255,255,.08)}#prdGPag .pst em{font-style:normal;font-weight:900;font-size:14px;color:#d8aab5}#prdGPag .pst span{display:grid;min-width:0}#prdGPag .pst b{font-size:13px}#prdGPag .pst small{font-size:10.5px;color:#d8aab5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#prdGPag .pst button>i{display:block;height:14px;border-radius:8px;background:#5a1426;overflow:hidden}#prdGPag .pst button>i>i{display:block;height:100%;border-radius:8px;background:#7fd8a4}#prdGPag .pst [data-k="1"] button>i>i{background:#f6a57a}#prdGPag .pst [data-k="2"] button>i>i{background:#e9a8d0}#prdGPag .pst button:nth-child(1)>i>i{background:#f4c15d}#prdGPag .pst button:nth-child(2)>i>i{background:#eadde0}#prdGPag .pst button:nth-child(3)>i>i{background:#e59a6b}#prdGPag .pst button:nth-child(1) em{color:#f4c15d;font-size:19px}#prdGPag .pst button:nth-child(2) em{color:#eadde0;font-size:17px}#prdGPag .pst button:nth-child(3) em{color:#e59a6b;font-size:16px}
#prdGPag .cx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:start;padding:12px;border-radius:18px;background:#3d0a18;color:#fff}#prdGPag .cx details{border:1px solid var(--c);border-radius:16px;min-width:0}#prdGPag .cx summary{display:grid;gap:3px;padding:14px;cursor:pointer;list-style:none}#prdGPag .cx summary::-webkit-details-marker{display:none}#prdGPag .cx small{font-size:11px;font-weight:800;text-transform:uppercase;color:#d8aab5}#prdGPag .cx strong{font-size:32px;font-weight:900;line-height:1.1;color:var(--c)}#prdGPag .cx u{text-decoration:none;font-size:13px;color:#fff}#prdGPag .cx summary span{font-size:12.5px;font-weight:700}#prdGPag .cx em{font-style:normal;font-size:11.5px;color:#d8aab5}#prdGPag .cx details>div{display:grid;gap:4px;max-height:300px;overflow:auto;padding:0 10px 10px}#prdGPag .cx button{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:38px;padding:4px 10px;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12px;cursor:pointer}#prdGPag .cx button span{color:#d8aab5;font-size:11.5px}@media (max-width:620px){#prdGPag .cx{grid-template-columns:1fr}}
#prdGPag .bl{padding:14px;border-radius:18px;background:#3d0a18;color:#fff}#prdGPag .bl p{margin:0 0 10px;font-size:13px}#prdGPag .bl p strong{font-size:30px;font-weight:900;margin-right:4px}#prdGPag .bl .bl-m{position:relative;height:380px}#prdGPag .bl .bl-m button{position:absolute;box-sizing:border-box;padding:2px;border:0;background:none;color:#fff;font:inherit;cursor:pointer;container-type:size}#prdGPag .bl .bl-m i{display:flex;flex-direction:column;justify-content:flex-start;gap:2px;height:100%;padding:8px;box-sizing:border-box;border-radius:10px;overflow:hidden;background:rgba(190,40,76,var(--o));font-style:normal;text-align:left}#prdGPag .bl .bl-m button:hover i{outline:2px solid #fff;outline-offset:-2px}#prdGPag .bl .bl-m b{font-size:clamp(10px,13cqw,20px);white-space:nowrap}#prdGPag .bl .bl-m span{font-size:clamp(10px,10cqw,15px);white-space:nowrap}#prdGPag .bl details{margin-top:10px}#prdGPag .bl summary{min-height:36px;display:flex;align-items:center;cursor:pointer;font-weight:700;font-size:12.5px}#prdGPag .bl details div{display:flex;flex-wrap:wrap;gap:6px;max-height:220px;overflow:auto}#prdGPag .bl details button{min-height:34px;padding:0 10px;border:0;border-radius:999px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:11.5px;cursor:pointer}@media (max-width:620px){#prdGPag .bl .bl-m{height:520px}}
#prdGPag .cx.gr{grid-template-columns:repeat(3,minmax(0,1fr))}#prdGPag .cx.gr p{grid-column:1/-1;display:flex;gap:3px;margin:0;height:18px}#prdGPag .cx.gr p i{background:var(--c);border-radius:6px;min-width:6px}@media (max-width:620px){#prdGPag .cx.gr{grid-template-columns:1fr}}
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

/* Visão geral: cartão da Produção CGB, com as mesmas contas da tela de Produção */
(function () {
  let html = '', ocupado = false, tentou = 0;
  async function monta() {
    if (ocupado || html || !window.CGB_DADOS || Date.now() - tentou < 15000) return;
    ocupado = true; tentou = Date.now();
    try {
      const R = await window.CGB_DADOS('', ''), C = window.CGB, T = R.medidas(R.L, R.D0);
      if (!T.mPj) return;
      const pc = v => C.pct1(v), cor = v => v >= 0.99999 ? 'ate' : v >= 0.9 ? 'par' : 'nao';
      const es = R.porEquipe(R).filter(e => e.m > 0), ok = es.filter(e => e.re >= e.m * 0.99999).length;
      const linha = (n, v) => '<div class="ic-l"><span>' + n + '</span><b>' + v + '</b></div>';
      const areas = C.AREAS.map(a => { const ls = R.L.filter(l => l.q.ar === a); if (!ls.length) return ''; const m = R.medidas(ls, R.D0); return m.mPj ? linha(R.AREA_NM[a] || a, pc(m.pPj)) : ''; }).join('');
      html = '<a class="icard" href="#prod-goman"><div class="ic-hd"><span class="ic-k">Produção CGB</span><span class="ic-m">até ' + C.dataBR(R.D0) + '</span></div><div class="ic-v ' + cor(T.pPj) + '">' + pc(T.pPj) + '</div><div><span class="pill ' + cor(T.pPj) + '">' + (T.pPj >= 0.99999 ? 'No ritmo da meta' : 'Abaixo do ritmo') + '</span></div>' +
        linha('Realizado / meta do mês', C.mil(T.rAc) + ' / ' + C.mil(T.mPj)) + areas + linha('Equipes na meta', ok + ' de ' + es.length) + '<span class="ic-go">Abrir painel →</span></a>';
      document.dispatchEvent(new Event('farol:cartao'));
    } catch (e) { console.warn('cartão da Produção CGB:', e.message); }
    finally { ocupado = false; }
  }
  window.CGB_CARD = () => { if (!html) setTimeout(monta, 800); return html; };
})();
