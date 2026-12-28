'use strict';
/* GSTC · Notas rejeitadas. Fonte: COI do SIGA que já entra no site, resumido no servidor (lib/rejeitadas.js, onde fica a lista de motivos).
   Rejeições de uma OS = todas desde janeiro/2026, para o corte do período não esconder uma OS reincidente. Mais de 2 = crítica, e sai do ranking geral. */
(function () {
  const { ctApi, cgb, coord, pag, esc, dataBR, semana, ntCols, ntColTip, ntPintaBarras, ntRosca, parseHora, topoAtualizar, prefixos, novos } = window.FAROL_REJ;
  const CRIT = 3, PAG = 50, F = { de: '', ate: '', base: '', coo: '', rec: '', mot: '', tipo: '', q: '', dia: '', niv: '' }; /* niv: 1, 2 ou c (crítica), escolhido nos cartões */
  const GUARDA = 'farol.rejeitadas'; /* cópia da última leitura, só nesta aba: a página abre pronta e é atualizada em seguida */
  let D = null, erro = '', carga = null, em0 = 0, lim = {}, atual = '';
  const zera = () => { lim = { c: PAG, g: PAG, e: 15 }; }; zera();
  const SEMC = 'Sem coordenador', nivel = n => n >= CRIT ? 'c' : String(n);
  const n0 = v => v.toLocaleString('pt-BR'), el = id => document.getElementById(id), mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const semCod = t => String(t || '').replace(/^[A-Z]+ - /, '');

  /* base do cadastro de prefixos; equipe fora do cadastro usa a base das equipes com o mesmo código (MA-PIO-…) e, sem isso, a cidade */
  let mapa = null, mapaDe = null;
  function baseDe(rec, cid) {
    const c = prefixos();
    if (c && mapaDe !== c) { mapa = { r: {}, c: {} }; for (const k in c) { const b = c[k].base; if (!b) continue; mapa.r[k] = b; const s = k.split('-')[1]; if (s) mapa.c[s] = mapa.c[s] || b; } mapaDe = c; }
    return (mapa && (mapa.r[rec] || mapa.c[rec.split('-')[1]])) || cid || 'Sem base';
  }

  async function carregar() {
    await claude.use('db'); /* só responde depois do login */
    if (!D) try { const g = JSON.parse(sessionStorage.getItem(GUARDA) || 'null'); if (g && g.motivos) { aplicar(g); pintar(); } } catch (e) { /* sem cópia na aba */ }
    let j, voltas = 0;
    do {
      j = await ctApi('rejeitadas');
      /* os dias vêm do mais novo para o mais antigo: já mostra o que chegou enquanto o resto do histórico é preparado */
      if (j.falta && (!D || D.falta)) { aplicar(j); pintar(); }
    } while (j.falta && ++voltas < 60);
    aplicar(j); em0 = Date.now();
    if (!j.falta) try { sessionStorage.setItem(GUARDA, JSON.stringify(j)); } catch (e) { /* sem espaço na aba: só não guarda */ }
  }
  function aplicar(j) {
    const botao = D && ['mes', '30', '90', 'ano'].find(p => { const [a, z] = faixa(p); return a === F.de && z === F.ate; });
    const L = [];
    for (const d in j.dias) for (const r of j.dias[d]) L.push({ d, os: r[0], mot: j.motivos[r[1]], rec: r[2], ini: r[3], cid: r[4], tipo: semCod(r[5]) });
    const ult = Object.keys(j.dias).sort().pop() || '';
    D = { L, em: j.em, ult, pri: Object.keys(j.dias).sort()[0] || '', falta: j.falta || 0 }; erro = '';
    /* começa no mês; se chegou um dia novo, o período escolhido nos botões acompanha */
    if (ult && (!F.ate || botao)) [F.de, F.ate] = faixa(F.ate ? botao : 'mes');
  }
  function buscar() {
    if (!carga && (!D || Date.now() - em0 > 300000)) carga = carregar().catch(e => { console.error('rejeitadas', e); erro = e.message || String(e); }).finally(() => { carga = null; pintar(); try { novos(); topoAtualizar(); } catch (e) { /* topo ainda não montado */ } });
  }
  function mostrar() { buscar(); pintar(); }
  function aviso(t) { const x = el('rjMsg'); if (x) x.textContent = t; }

  function montar() {
    const p = el('rejPag'); if (p.dataset.ok) return; p.dataset.ok = '1';
    p.innerHTML = '<div class="ubar"><div class="ubar-t"><h2>Notas rejeitadas</h2><span>OS do COI (SIGA) com conclusão não executada nos motivos de rejeição</span></div><button class="btn" type="button" id="b-rjXls" style="color:var(--fg)">Baixar Excel</button></div>'
      + '<div class="panel" style="padding:14px 16px"><div class="cad-fil" style="margin:0">'
      + '<div class="fld"><label id="rjPerL">Período</label><div class="seg" id="rjPer" role="group" aria-labelledby="rjPerL"><button type="button" data-p="mes">Mês</button><button type="button" data-p="30">30 dias</button><button type="button" data-p="90">90 dias</button><button type="button" data-p="ano">Ano</button></div></div>'
      + '<div class="fld"><label for="rjDe">De</label><input type="date" id="rjDe"></div><div class="fld"><label for="rjAte">Até</label><input type="date" id="rjAte"></div>'
      + '<div class="fld"><label for="rjBase">Base</label><select id="rjBase"></select></div><div class="fld"><label for="rjCoo">Coordenador</label><select id="rjCoo" style="max-width:230px"></select></div><div class="fld"><label for="rjRec">Prefixo</label><select id="rjRec"></select></div><div class="fld"><label for="rjMot">Motivo</label><select id="rjMot" style="max-width:260px"></select></div><div class="fld"><label for="rjTipo">Tipo de serviço</label><select id="rjTipo" style="max-width:220px"></select></div>'
      + '<div class="fld"><label for="rjQ">Buscar</label><input type="search" id="rjQ" placeholder="Número da OS"></div><button type="button" class="btn" id="b-rjLimpa" style="align-self:end">Limpar filtros</button></div></div>'
      + '<div class="panel" id="rjVazio"><div class="empty" id="rjMsg">Carregando…</div></div>'
      + '<div id="rjCorpo" style="display:grid;gap:16px;min-width:0" hidden>'
      + '<div class="dcard"><div class="dch"><div><h4>Notas rejeitadas por dia</h4><small id="rjDiaS"></small></div></div><div id="rjDias"></div></div>'
      + '<div class="rj-k" id="rjK"></div>'
      + '<div class="rj-g"><div class="dcard rj-crit"><div class="dch"><div><h4>Alerta crítico: mais de 2 rejeições</h4><small id="rjCS"></small></div></div><div id="rjC"></div></div>'
      + '<div class="dcard"><div class="dch"><div><h4>Ranking de rejeições</h4><small id="rjGS"></small></div></div><div id="rjG"></div></div></div>'
      + '<div class="dcard"><div class="dch"><div><h4>Equipes que mais rejeitam</h4><small id="rjES"></small></div></div><div id="rjE"></div></div>'
      + '<div class="nt-g2"><div class="dcard"><div class="dch"><div><h4>Por motivo</h4><small>Rejeições do período · clique para filtrar</small></div></div><div id="rjBM"></div></div><div class="dcard"><div class="dch"><div><h4>Por base</h4><small>Rejeições do período · clique para filtrar</small></div></div><div id="rjBB"></div></div></div></div>';
    const st = document.createElement('style');
    st.textContent = '.rj-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.rj-crit{border-top:4px solid var(--nao)}.rj-k{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}.rj-k>button{font:inherit;color:var(--fg);text-align:left;cursor:pointer;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;display:grid;gap:2px;align-content:start;min-width:0;transition:box-shadow .15s,opacity .15s}.rj-k>button:hover{border-color:var(--accent)}.rj-k>button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.rj-k>button.on{box-shadow:0 0 0 2px var(--accent);border-color:var(--accent)}.rj-k>button.of{opacity:.55}.rj-k b.t{font-size:clamp(15px,1.3vw,19px);line-height:1.6;white-space:nowrap}.rj-k>button>*{min-width:0;overflow:hidden;text-overflow:ellipsis}.rj-e tr.nt-apag td{opacity:.4}.rj-e tr.nt-on td{background:var(--accent-soft)}.rj-b{display:flex;align-items:center;gap:10px}.rj-b i{height:10px;border-radius:6px;background:var(--ntbar);min-width:3px}.rj-b span{flex:1;min-width:70px}.rj-b b{min-width:34px;text-align:right}.rj-k small{color:var(--muted);font-size:12.5px}.rj-k b{font-size:26px;font-weight:900;line-height:1.15}.rj-k .al{border-color:var(--nao)}.rj-k .al b{color:var(--nao)}'
      + '.rj-os{background:none;border:0;padding:0;font:inherit;font-weight:800;color:var(--accent);text-decoration:underline;text-underline-offset:3px;cursor:pointer}.rj-os:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.rj-n{display:inline-block;min-width:28px;text-align:center;padding:2px 8px;border-radius:999px;font-weight:800;background:var(--sunken)}.rj-n.c{background:var(--nao);color:#fff}.rj-t{max-height:520px;overflow:auto}.rj-t thead th{position:sticky;top:0;z-index:1}.rj-t td{vertical-align:top}.rj-t td small{display:block;color:var(--muted)}'
      + '#rjCorpo .hb{grid-template-columns:minmax(0,1.3fr) minmax(40px,1fr) auto}#rjCorpo .hb-k{min-width:0;max-width:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rjCorpo .dcard{min-width:0}#rjCorpo .nt-g2{align-items:start}.rj-tl li{padding-bottom:18px}.rj-tl .nt-dl{margin:8px 0;padding:0;border:0;gap:8px 16px}#modalRej .modal-bd{max-height:80vh;overflow:auto}@media(max-width:1100px){.rj-g{grid-template-columns:1fr}.rj-k{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(st);
    const m = document.createElement('div'); m.className = 'modal'; m.id = 'modalRej'; m.hidden = true;
    m.innerHTML = '<div class="modal-c mnt" role="dialog" aria-modal="true" aria-labelledby="rjmT"><div class="modal-hd"><h3 id="rjmT"></h3><button class="fecha" id="b-rjmX" type="button" aria-label="Fechar"><svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="modal-bd" id="rjmC"></div></div>';
    document.body.appendChild(m);
    const fecha = () => { m.hidden = true; atual = ''; }; el('b-rjmX').onclick = fecha; m.addEventListener('click', e => { if (e.target === m) fecha(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) fecha(); });

    const muda = () => { F.dia = ''; zera(); pintar(); };
    el('rjPer').onclick = e => { const b = e.target.closest('[data-p]'); if (!b || !D) return; [F.de, F.ate] = faixa(b.dataset.p); muda(); };
    el('rjDe').onchange = e => { F.de = e.target.value || D.pri; if (F.de > F.ate) F.ate = F.de; muda(); }; el('rjAte').onchange = e => { F.ate = e.target.value || D.ult; if (F.de > F.ate) F.de = F.ate; muda(); };
    [['rjBase', 'base'], ['rjMot', 'mot'], ['rjTipo', 'tipo'], ['rjCoo', 'coo'], ['rjRec', 'rec']].forEach(([i, k]) => { el(i).onchange = e => { F[k] = e.target.value; if (k === 'base' || k === 'coo') F.rec = ''; zera(); pintar(); }; });
    el('rjQ').oninput = e => { F.q = e.target.value.trim().toUpperCase(); zera(); pintar(); };
    el('b-rjLimpa').onclick = () => { if (!D) return; Object.assign(F, { base: '', coo: '', rec: '', mot: '', tipo: '', q: '', niv: '' }); el('rjQ').value = ''; [F.de, F.ate] = faixa('mes'); muda(); };
    el('b-rjXls').onclick = baixar;
    el('rjCorpo').addEventListener('click', e => {
      const o = e.target.closest('[data-os]'); if (o) return abrir(o.dataset.os);
      const v = e.target.closest('[data-mais]'); if (v) { lim[v.dataset.mais] += 100; return pintar(); }
      const b = e.target.closest('[data-fk]'); if (!b) return; const k = b.dataset.fk;
      if (k === '*') { F.niv = F.dia = F.rec = ''; } else F[k] = F[k] === b.dataset.k ? '' : b.dataset.k;
      if (k === 'base') F.rec = '';
      zera(); pintar();
    });
    el('rjCorpo').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-fk]:not(button)')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  }
  const faixa = p => p === 'mes' ? [D.ult.slice(0, 8) + '01', D.ult] : p === 'ano' ? [D.ult.slice(0, 5) + '01-01', D.ult] : [mais(D.ult, 1 - +p), D.ult];

  /* todas as linhas visíveis para este usuário/hierarquia, já com a base, e as rejeições de cada OS */
  function preparar() {
    const T = D.L.filter(x => cgb(x.rec)), O = new Map();
    for (const x of T) { x.base = baseDe(x.rec, x.cid); x.coo = coord(x.rec) || SEMC; const a = O.get(x.os); if (a) a.push(x); else O.set(x.os, [x]); }
    const ok = (x, ex) => x.d >= F.de && x.d <= F.ate && (ex === 'dia' || ex === '*' || !F.dia || x.d === F.dia) && (ex === 'base' || !F.base || x.base === F.base) && (!F.coo || x.coo === F.coo) && (ex === 'rec' || ex === '*' || !F.rec || x.rec === F.rec) && (ex === 'niv' || ex === '*' || !F.niv || nivel(O.get(x.os).length) === F.niv) && (ex === 'mot' || !F.mot || x.mot === F.mot) && (!F.tipo || x.tipo === F.tipo) && (!F.q || x.os.includes(F.q));
    return { T, O, ok, S: T.filter(x => ok(x)) };
  }
  const quando = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (parseHora(a.ini) || 0) - (parseHora(b.ini) || 0);
  function ranking(P) {
    return [...new Set(P.S.map(x => x.os))].map(os => { const L = P.O.get(os).slice().sort(quando); return { os, L, n: L.length, u: L[L.length - 1] }; }).sort((a, b) => b.n - a.n || (a.u.d < b.u.d ? 1 : a.u.d > b.u.d ? -1 : 0));
  }
  function tabela(R, k) {
    if (!R.length) return '<div class="empty">' + (k === 'c' ? 'Nenhuma OS crítica neste filtro.' : 'Nenhuma OS neste filtro.') + '</div>';
    return '<div class="tw rj-t"><table class="utab"><thead><tr><th class="n">#</th><th>OS</th><th>Rejeições</th><th style="width:42%">Última rejeição</th><th>Base e prefixo</th></tr></thead><tbody>'
      + R.slice(0, lim[k]).map((r, i) => '<tr><td class="n">' + (i + 1) + '</td><td><button type="button" class="rj-os" data-os="' + esc(r.os) + '" title="Ver todas as rejeições desta OS">' + esc(r.os) + '</button></td><td><span class="rj-n ' + k + '">' + r.n + '</span></td><td style="white-space:normal">' + dataBR(r.u.d) + '<small>' + esc(r.u.mot) + '</small></td><td style="white-space:normal">' + esc(r.u.base) + '<small>' + esc([...new Set(r.L.map(x => x.rec))].join(', ')) + '</small></td></tr>').join('')
      + '</tbody></table></div>' + (R.length > lim[k] ? '<button type="button" class="btn sm" data-mais="' + k + '" style="margin-top:10px">Mostrar mais (' + n0(R.length - lim[k]) + ' restantes)</button>' : '');
  }
  function barras(L, k) {
    const c = {}; for (const x of L) c[x[k]] = (c[x[k]] || 0) + 1; const e = Object.entries(c).sort((a, b) => b[1] - a[1]), mx = e.length ? e[0][1] : 1;
    return e.length ? '<div class="hb">' + e.map(([t, n]) => '<div class="hb-r' + (F[k] ? F[k] === t ? ' nt-on' : ' nt-apag' : '') + '" data-fk="' + k + '" data-k="' + esc(t) + '" tabindex="0" role="button" aria-pressed="' + (F[k] === t) + '"><span class="hb-k" title="' + esc(t) + '">' + esc(t) + '</span><span class="hb-t"><i style="width:' + Math.max(2, n / mx * 100).toFixed(1) + '%"></i></span><span class="hb-v"><b>' + n0(n) + '</b><small>' + Math.round(n / L.length * 100) + '%</small></span></div>').join('') + '</div>' : '<div class="empty">Nada neste filtro.</div>';
  }
  /* ranking de equipes: rejeições que cada prefixo deu no período; as OS críticas são as que ele rejeitou ao menos uma vez */
  function equipes(P) {
    const M = new Map(); let t = 0;
    for (const x of P.T) { if (!P.ok(x, 'rec')) continue; t++; let e = M.get(x.rec); if (!e) M.set(x.rec, e = { rec: x.rec, base: x.base, coo: x.coo, n: 0, os: new Set(), cr: new Set(), m: {} }); e.n++; e.os.add(x.os); if (P.O.get(x.os).length >= CRIT) e.cr.add(x.os); e.m[x.mot] = (e.m[x.mot] || 0) + 1; }
    return [...M.values()].map(e => { const m = Object.entries(e.m).sort((a, b) => b[1] - a[1])[0]; return Object.assign(e, { p: e.n / t, mot: m[0], motN: m[1] }); }).sort((a, b) => b.n - a.n || (a.rec < b.rec ? -1 : 1));
  }
  function tabEquipes(E) {
    if (!E.length) return '<div class="empty">Nenhuma equipe neste filtro.</div>'; const mx = E[0].n;
    return '<div class="tw rj-t"><table class="utab rj-e"><thead><tr><th class="n">#</th><th>Equipe</th><th>Base</th><th style="width:28%">Rejeições</th><th class="n">Do total</th><th class="n">OS</th><th class="n">OS críticas</th><th>Motivo mais usado</th></tr></thead><tbody>'
      + E.map((e, i) => [e, i]).filter(([e, i]) => i < lim.e || e.rec === F.rec).map(([e, i]) => '<tr class="' + (F.rec ? F.rec === e.rec ? 'nt-on' : 'nt-apag' : '') + '"><td class="n">' + (i + 1) + '</td><td><button type="button" class="rj-os" data-fk="rec" data-k="' + esc(e.rec) + '" aria-pressed="' + (F.rec === e.rec) + '" title="Filtrar a tela por esta equipe">' + esc(e.rec) + '</button></td><td>' + esc(e.base) + '</td><td><div class="rj-b"><b>' + n0(e.n) + '</b><span><i style="display:block;width:' + (e.n / mx * 100).toFixed(1) + '%"></i></span></div></td><td class="n">' + (e.p * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%</td><td class="n">' + n0(e.os.size) + '</td><td class="n">' + (e.cr.size ? '<span class="rj-n c">' + e.cr.size + '</span>' : '—') + '</td><td style="white-space:normal">' + esc(e.mot) + '<small>' + n0(e.motN) + ' de ' + n0(e.n) + '</small></td></tr>').join('')
      + '</tbody></table></div>' + (E.length > lim.e ? '<button type="button" class="btn sm" data-mais="e" style="margin-top:10px">Mostrar todas (' + n0(E.length - lim.e) + ' restantes)</button>' : '');
  }
  function opcoes(id, vals, v, todos) { el(id).innerHTML = '<option value="">' + todos + '</option>' + [...new Set(vals)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR')).map(x => '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join(''); el(id).value = v; }

  function pintar() {
    if (pag().id !== 'rejeitadas') return; montar();
    const tem = D && D.L.length; el('rjVazio').hidden = !!tem && !D.falta; el('rjCorpo').hidden = !tem;
    if (!tem) { if (carga || (!D && !erro)) { aviso('Carregando…'); } else aviso(erro ? 'Não foi possível carregar: ' + erro : 'Nenhuma nota rejeitada na base ainda. Envie o COI em Atualizar com o SIGA.'); return; }
    if (D.falta) aviso('Completando o histórico do SIGA: faltam ' + D.falta + ' dia(s). Os totais por OS ainda podem subir.');
    const P = preparar(), R = ranking(P), C = R.filter(r => r.n >= CRIT), G = R.filter(r => r.n < CRIT);
    el('rjDe').value = F.de; el('rjAte').value = F.ate; el('rjPer').querySelectorAll('button').forEach(b => { const [a, z] = faixa(b.dataset.p); b.setAttribute('aria-pressed', a === F.de && z === F.ate); });
    opcoes('rjBase', P.T.map(x => x.base), F.base, 'Todas'); opcoes('rjMot', P.T.map(x => x.mot), F.mot, 'Todos'); opcoes('rjTipo', P.T.map(x => x.tipo), F.tipo, 'Todos'); opcoes('rjCoo', P.T.map(x => x.coo), F.coo, 'Todos');
    opcoes('rjRec', P.T.filter(x => (!F.base || x.base === F.base) && (!F.coo || x.coo === F.coo)).map(x => x.rec), F.rec, 'Todos');

    const cd = {}; for (const x of P.T) if (P.ok(x, 'dia')) cd[x.d] = (cd[x.d] || 0) + 1;
    const dias = []; for (let d = F.de, i = 0; d <= F.ate && i < 400; d = mais(d, 1), i++) dias.push(d);
    const tot = Object.values(cd).reduce((a, b) => a + b, 0), comR = Object.keys(cd).length, pico = Object.entries(cd).sort((a, b) => b[1] - a[1])[0];
    el('rjDiaS').textContent = dataBR(F.de) + ' a ' + dataBR(F.ate) + (F.dia ? ' · mostrando só ' + dataBR(F.dia) + ' (clique de novo no dia para voltar)' : ' · média de ' + (comR ? (tot / comR).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : 0) + ' por dia com rejeição · clique em um dia para filtrar a página');
    el('rjDias').innerHTML = ntCols(dias.map(d => ({ k: d, lb: d.slice(8) + '/' + d.slice(5, 7), n: cd[d] || 0, tip: '<b>' + dataBR(d) + ' · ' + semana(d) + '</b><small>' + (cd[d] || 0) + (cd[d] === 1 ? ' nota rejeitada' : ' notas rejeitadas') + '</small>' })), { sel: F.dia, clica: true, rot: 'Notas rejeitadas por dia' });
    ntColTip(el('rjDias'), d => { F.dia = F.dia === d || !cd[d] ? '' : d; zera(); pintar(); });

    const semNiv = P.T.filter(x => P.ok(x, 'niv')), osN = { 1: new Set(), 2: new Set(), c: new Set() }; for (const x of semNiv) osN[nivel(P.O.get(x.os).length)].add(x.os);
    const EQ = equipes(P), eq1 = EQ[0], livre = !F.niv && !F.dia && !F.rec, tudo = P.T.filter(x => P.ok(x, '*')), rj = n => n0(n) + (n === 1 ? ' rejeição' : ' rejeições');
    const cartao = (fk, k, t, v, sub, cls, on) => '<button type="button" class="' + (cls || '') + (on ? ' on' : fk !== '*' && F[fk] ? ' of' : '') + '" data-fk="' + fk + '" data-k="' + esc(k) + '" aria-pressed="' + on + '" title="' + (fk === '*' ? 'Mostrar todas' : on ? 'Clique para tirar o filtro' : 'Clique para filtrar a tela') + '"><small>' + t + '</small><b' + (fk === 'rec' ? ' class="t"' : '') + '>' + v + '</b><small>' + sub + '</small></button>';
    el('rjK').innerHTML = cartao('*', '', 'Todas as rejeições', n0(tudo.length), 'em ' + n0(new Set(tudo.map(x => x.os)).size) + ' OS', '', livre)
      + cartao('niv', '1', 'OS com 1 rejeição', n0(osN[1].size), 'rejeitadas uma vez', '', F.niv === '1') + cartao('niv', '2', 'OS com 2 rejeições', n0(osN[2].size), 'mais uma e ficam críticas', '', F.niv === '2') + cartao('niv', 'c', 'OS em alerta crítico', n0(osN.c.size), 'mais de 2 rejeições', osN.c.size ? 'al' : '', F.niv === 'c')
      + (pico ? cartao('dia', F.dia || pico[0], F.dia && F.dia !== pico[0] ? 'Dia escolhido' : 'Dia com mais rejeições', dataBR(F.dia || pico[0]).slice(0, 5), rj(cd[F.dia || pico[0]] || 0), '', !!F.dia) : '')
      + (eq1 ? (r => cartao('rec', r.rec, F.rec && F.rec !== eq1.rec ? 'Equipe escolhida' : 'Equipe que mais rejeita', esc(r.rec), rj(r.n) + ' · ' + esc(r.base), '', !!F.rec))(EQ.find(x => x.rec === F.rec) || eq1) : '');
    const desde = dataBR(D.pri).slice(3);
    el('rjCS').textContent = n0(C.length) + ' OS · conta todas as rejeições desde ' + desde + ' · clique no número da OS'; el('rjGS').textContent = n0(G.length) + ' OS com 1 ou 2 rejeições · clique no número da OS';
    el('rjC').innerHTML = tabela(C, 'c'); el('rjG').innerHTML = tabela(G, 'g');
    el('rjES').textContent = n0(EQ.length) + ' equipe(s) no filtro · clique na equipe para ver só ela'; el('rjE').innerHTML = tabEquipes(EQ);
    el('rjBM').innerHTML = barras(P.T.filter(x => P.ok(x, 'mot')), 'mot'); { const c = {}; for (const x of P.T) if (P.ok(x, 'base')) (c[x.base] = c[x.base] || { q: 0 }).q++; el('rjBB').innerHTML = ntRosca(c, F.base, 'rj', { rot: 'REJEIÇÕES' }); el('rjBB').querySelectorAll('[data-k]').forEach(e => { e.dataset.fk = 'base'; }); }
    try { ntPintaBarras(el('rjBM')); } catch (e) { /* cores são só enfeite */ }
  }

  async function abrir(os) {
    const L = D.L.filter(x => x.os === os && cgb(x.rec)).sort(quando); if (!L.length) return; atual = os;
    const crit = L.length >= CRIT, a = L[0], u = L[L.length - 1], nd = Math.round((Date.parse(u.d) - Date.parse(a.d)) / 864e5);
    el('rjmT').innerHTML = 'OS ' + esc(os) + '<span class="nt-stb"' + (crit ? ' style="background:var(--nao);color:#fff"' : '') + '>' + L.length + (L.length > 1 ? ' rejeições' : ' rejeição') + (crit ? ' · crítica' : '') + '</span>';
    const topo = '<div class="nt-dl">' + [['Tipo de serviço', u.tipo], ['Cidade', u.cid], ['Base', [...new Set(L.map(x => x.base || baseDe(x.rec, x.cid)))].join(', ')], ['Prefixos que foram', [...new Set(L.map(x => x.rec))].join(', ')], ['Primeira rejeição', dataBR(a.d)], ['Última rejeição', dataBR(u.d)], ['Tempo entre elas', L.length > 1 ? nd + ' dia(s)' : '—']].map(cel).join('') + '</div>';
    el('rjmC').innerHTML = topo + '<p class="muted">Carregando as observações…</p>'; el('modalRej').hidden = false; setTimeout(() => el('b-rjmX').focus(), 20);
    let X; try { X = (await ctApi('rejeitadas-os?os=' + encodeURIComponent(os) + '&dias=' + [...new Set(L.map(x => x.d))].join(','))).itens; } catch (e) { if (atual === os) el('rjmC').innerHTML = topo + '<div class="nt-msg mal">Não foi possível carregar os detalhes: ' + esc(e.message || e) + '</div>'; return; }
    if (atual !== os) return;
    X = X.filter(x => cgb(x.rec)).map(x => Object.assign(x, { d: x.data })).sort(quando);
    el('rjmC').innerHTML = topo + '<h5 style="margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:.04em">Linha do tempo das rejeições</h5><ol class="nt-tl rj-tl">' + X.map((x, i) => '<li class="gst"><b>' + (i + 1) + 'ª rejeição · ' + esc(x.motivo) + '</b><span>' + dataBR(x.d) + ' (' + semana(x.d) + ')' + (x.ini ? ' · ' + esc(x.ini) + (x.fim ? ' às ' + esc(x.fim) : '') : '') + (i ? ' · ' + Math.round((Date.parse(x.d) - Date.parse(X[i - 1].d)) / 864e5) + ' dia(s) depois' : '') + '</span>'
      + '<div class="nt-dl">' + [['Prefixo', x.rec], ['Base', baseDe(x.rec, x.cid)], ['Coordenador', coord(x.rec)], ['Cidade e bairro', [x.cid, x.bai].filter(Boolean).join(' · ')], ['Endereço', x.end], ['Status', x.st], ['Duração', x.dur], ['Deslocamento', x.desl], ['Conta', x.conta], ['Causa', x.causa], ['Code', [x.grupo, x.code].filter(Boolean).join(' · ')], ['ID da atividade', x.id]].filter(c => c[1]).map(cel).join('') + '</div>'
      + '<div class="nt-tx"><b style="display:inline">Observação:</b> ' + (x.obs ? esc(x.obs) : '<span class="muted">a equipe não escreveu observação.</span>') + '</div></li>').join('') + '</ol>';
  }
  const cel = ([k, v]) => '<div><small>' + k + '</small><b>' + esc(v || '—') + '</b></div>';

  function baixar() {
    if (!D) return; const P = preparar();
    const wb = XLSX.utils.book_new(), rk = ranking(P);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rk.map((r, i) => ({ '#': i + 1, 'OS': r.os, 'Rejeições': r.n, 'Situação': r.n >= CRIT ? 'Crítica' : 'Normal', 'Última rejeição': dataBR(r.u.d), 'Último motivo': r.u.mot, 'Base': r.u.base, 'Prefixos': [...new Set(r.L.map(x => x.rec))].join(', ') }))), 'Ranking');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(P.S.slice().sort(quando).map(x => ({ 'Data': dataBR(x.d), 'OS': x.os, 'Motivo': x.mot, 'Prefixo': x.rec, 'Base': x.base, 'Coordenador': x.coo, 'Cidade': x.cid, 'Tipo de serviço': x.tipo, 'Início': x.ini }))), 'Rejeições');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(equipes(P).filter(e => !F.rec || e.rec === F.rec).map((e, i) => ({ '#': i + 1, 'Equipe': e.rec, 'Base': e.base, 'Coordenador': e.coo, 'Rejeições': e.n, '% do total': Math.round(e.p * 1000) / 10, 'OS': e.os.size, 'OS críticas': e.cr.size, 'Motivo mais usado': e.mot }))), 'Equipes');
    XLSX.writeFile(wb, 'notas-rejeitadas-' + F.de + '-a-' + F.ate + '.xlsx');
  }
  window.REJ = { mostrar, pintar, em: () => D && D.em, recs: () => D ? D.L.map(x => x.rec) : [] };
  if (pag().id === 'rejeitadas') mostrar(); /* aberta direto pelo endereço: o menu é montado antes desta tela existir */
  else claude.use('db').then(() => setTimeout(buscar, 3000)).catch(() => {}); /* depois do login, já deixa os dados prontos sem atrapalhar a tela aberta */
})();
