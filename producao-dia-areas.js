/* Produção do dia por área: botões GSTC / GOMAN / Fiscalização na própria tela.
   A GSTC continua como era. GOMAN e Fiscalização usam as contas da Produção CGB (window.CGB_DADOS) e as mesmas peças visuais da tela. */
(function () {
  const sec = document.querySelector('section[data-pag="prd-dia"]'); if (!sec) return;
  const AREAS = [['GSTC', 'GSTC'], ['GOMAN', 'GOMAN'], ['GERE', 'Fiscalização']];
  const BASES = { BCB: 'BACABAL', ITM: 'ITAPECURU MIRIM', PDS: 'PEDREIRAS', PDT: 'PRESIDENTE DUTRA', STI: 'SANTA INES', BDC: 'BARRA DO CORDA' };
  const css = document.createElement('style');
  css.textContent = '.pda-nav{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 4px}.pda-nav button{border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;padding:9px 18px;font:700 14px inherit;font-family:inherit;cursor:pointer;min-height:40px}.pda-nav button.on{background:var(--accent);border-color:var(--accent);color:#fff}' +
    '.pda-outra>:not(.pda-nav):not(.pda){display:none!important}.pda{display:none}.pda-outra>.pda{display:grid;gap:16px;min-width:0}.pda select{min-height:38px;border-radius:9px;padding:4px 10px}.pda table{width:100%;border-collapse:collapse;font-size:13px}.pda td,.pda th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.pda td:first-child,.pda th:first-child{text-align:left}.pda .pda-tw{overflow:auto}.pda .pda-h{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px}.pda .pda-h div{text-align:center;border:1px solid var(--line);border-radius:8px;padding:6px 2px;font-size:11px}.pda .pda-h b{display:block;font-size:15px}.pda .pz-st{margin-top:10px}';
  document.head.appendChild(css);
  const nav = document.createElement('nav'); nav.className = 'pda-nav'; nav.setAttribute('aria-label', 'Área da Produção do dia');
  nav.innerHTML = AREAS.map(([k, t]) => '<button type="button" data-pda="' + k + '">' + t + '</button>').join('');
  const box = document.createElement('div'); box.className = 'pda';
  sec.prepend(nav); sec.appendChild(box);
  let area = 'GSTC', dia = '', vez = 0;
  const hojeISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
  const cor = p => p >= 0.99999 ? '#2a8f30' : p >= 0.85 ? '#d98a00' : '#c8102e';

  async function desenha() {
    nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.pda === area));
    sec.classList.toggle('pda-outra', area !== 'GSTC');
    if (area === 'GSTC') return;
    const meu = ++vez, C = window.CGB, H = hojeISO(), mes = (dia || H).slice(0, 7);
    if (!box.firstChild) box.innerHTML = '<div class="empty">Carregando…</div>';
    let R; try { R = await window.CGB_DADOS(mes, area); } catch (e) { box.innerHTML = '<div class="empty">Não foi possível carregar: ' + C.esc(e.message) + '</div>'; return; }
    if (meu !== vez) return;
    const comProd = [...new Set(R.L.flatMap(l => l.ds.filter(x => x.r > 0 && x.d <= H).map(x => x.d)))].sort();
    /* abre no último dia com um bom número de equipes lançadas (domingo ou feriado com uma ou duas não serve de abertura) */
    const qtd = {}; R.L.forEach(l => l.ds.forEach(x => { if (x.r > 0) qtd[x.d] = (qtd[x.d] || 0) + 1; })); const corte = Math.max(1, ...Object.values(qtd)) * 0.3;
    const d = dia && R.D.includes(dia) ? dia : comProd.filter(x => qtd[x] >= corte).pop() || comProd[comProd.length - 1] || H;
    const T = R.L.map(l => { const x = l.ds.find(y => y.d === d) || { r: 0, m: 0 }; return { r: l.q.r, b: BASES[l.q.b] || l.q.b || 'SEM BASE', te: l.q.te, real: x.r, meta: x.m }; }).filter(t => t.meta > 0 || t.real > 0);
    const real = T.reduce((a, t) => a + t.real, 0), meta = T.reduce((a, t) => a + t.meta, 0), pc = meta ? real / meta : 0, dif = real - meta;
    const G = {}; T.forEach(t => (G[t.b] = G[t.b] || []).push(t));
    const bases = Object.keys(G).map(b => { const L = G[b], r = L.reduce((a, t) => a + t.real, 0), m = L.reduce((a, t) => a + t.meta, 0); return { b, L, r, m, p: m ? r / m : 0, ok: L.filter(t => t.meta && t.real >= t.meta - 0.5).length, n: L.filter(t => t.meta).length }; }).sort((a, b) => b.p - a.p);
    const bm = Math.max(1.2, ...bases.map(b => b.p)), X = v => (v / bm * 100).toFixed(2);
    const semDia = d !== H, nome = AREAS.find(a => a[0] === area)[1];
    let horas = '';
    if (area === 'GERE') {
      try {
        const j = await (await fetch('/api/gere?de=' + d + '&ate=' + d, { credentials: 'same-origin' })).json();
        if (meu !== vez) return;
        const dias = j.dias || j, e = (dias[d] && dias[d].eq) || j.eq || {}, h = {};
        Object.values(e).forEach(v => (v[9] || []).forEach(a => { if (a[0] === 0 && a[4]) { const k = Math.floor((a[2] || a[1]) / 60); h[k] = (h[k] || 0) + 1; } }));
        const ks = Object.keys(h).map(Number);
        if (ks.length) { let s = ''; for (let i = Math.min(...ks); i <= Math.max(...ks); i++) s += '<div><b>' + (h[i] || 0) + '</b>' + String(i).padStart(2, '0') + 'h</div>'; horas = '<div class="pc"><div class="pch"><div><h4>Quadro hora a hora</h4><small>Quantidade de fiscalizações concluídas em cada hora</small></div></div><div class="pda-h">' + s + '</div></div>'; }
      } catch (e) { /* sem o relatório do dia, a tela segue sem o quadro */ }
    }
    box.innerHTML = '<div class="pz"><div class="pz-top"><div class="pz-tt"><h2>Produção do dia · ' + nome + '</h2><span>' + C.dSem(d) + (semDia ? ' · último dia com lançamento' : ' · hoje') + '</span></div>' +
      '<div class="pz-act"><select data-pda-dia aria-label="Dia">' + comProd.slice().reverse().map(x => '<option value="' + x + '"' + (x === d ? ' selected' : '') + '>' + C.dSem(x) + '</option>').join('') + '</select></div></div>' +
      '<div class="pz-main"><div class="pz-v"><small>Realizado</small><b>' + C.brl0(real) + '</b><span>de ' + C.brl0(meta) + ' de meta' + (meta ? ' · <em style="font-style:normal;font-weight:800">' + C.pct1(pc) + '</em>' : '') + '</span></div>' +
      '<div class="pz-st"><div><small>Diferença</small><b class="' + (dif >= 0 ? 'ok' : 'mal') + '">' + (dif >= 0 ? '+' : '−') + C.brl0(Math.abs(dif)) + '</b></div><div><small>Equipes na meta</small><b>' + T.filter(t => t.meta && t.real >= t.meta - 0.5).length + ' de ' + T.filter(t => t.meta).length + '</b></div></div></div></div>' +
      horas +
      '<div class="pc"><div class="pch"><div><h4>Bases</h4><small>Realizado × meta · faixas: até 85%, 85–100% e acima da meta</small></div></div><div class="bus">' + bases.map(b => '<div class="bu"><span class="bu-n"><b>' + C.esc(b.b) + '</b><small>' + b.ok + '/' + b.n + ' na meta</small></span><span class="bu-g"><i class="q1" style="width:' + X(0.85) + '%"></i><i class="q2" style="left:' + X(0.85) + '%;width:' + (X(1) - X(0.85)) + '%"></i><i class="q3" style="left:' + X(1) + '%;right:0"></i><i class="bu-v" style="width:' + X(Math.min(b.p, bm)) + '%;background:' + cor(b.p) + '"></i><i class="bu-m" style="left:' + X(1) + '%"></i></span><span class="bu-p"><b>' + (b.m ? Math.round(b.p * 100) + '%' : '—') + '</b><small>' + C.brl0(b.r) + '</small></span></div>').join('') + '</div></div>' +
      '<div class="pc"><div class="pch"><div><h4>Mural das equipes</h4><small>% da meta do dia · verde bateu, âmbar perto, vermelho atrás · cinza: sem meta, mostra o valor</small></div></div><div class="mus">' + bases.map(b => '<div class="mu-g"><div class="mu-h"><b>' + C.esc(b.b) + '</b><small>' + b.L.length + ' equipes</small></div><div class="mu-t">' + b.L.slice().sort((a, c) => (c.meta ? c.real / c.meta : -1) - (a.meta ? a.real / a.meta : -1)).map(t => '<div class="mu" style="--c:' + (t.meta ? cor(t.real / t.meta) : '#8a7f82') + ';--a:1"><b>' + C.esc(t.r.replace(/^MA-/, '')) + '</b><small>' + (t.meta ? Math.round(t.real / t.meta * 100) + '%' : C.brl0(t.real)) + '</small></div>').join('') + '</div></div>').join('') + '</div></div>' +
      '<div class="pc"><div class="pch"><div><h4>Visão diária por equipe</h4><small>' + T.length + ' equipes · do maior para o menor</small></div></div><div class="pda-tw"><table><thead><tr><th>Equipe</th><th>Base</th><th>Realizado</th><th>Meta</th><th>%</th></tr></thead><tbody>' + T.slice().sort((a, b) => b.real - a.real).map(t => '<tr><td>' + C.esc(t.r) + '</td><td>' + C.esc(t.b) + '</td><td>' + C.brl(t.real) + '</td><td>' + (t.meta ? C.brl(t.meta) : '—') + '</td><td style="font-weight:800;color:' + (t.meta ? cor(t.real / t.meta) : 'inherit') + '">' + (t.meta ? C.pct1(t.real / t.meta) : '—') + '</td></tr>').join('') + '</tbody></table></div></div>';
  }
  nav.addEventListener('click', e => { const b = e.target.closest('[data-pda]'); if (!b) return; area = b.dataset.pda; dia = ''; box.innerHTML = ''; desenha(); });
  box.addEventListener('change', e => { if (e.target.matches('[data-pda-dia]')) { dia = e.target.value; desenha(); } });
  desenha();
})();
