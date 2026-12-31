'use strict';
/* TME / TMD · Tempos e movimentos (UPS): lido do mesmo relatório COI do SIGA que já entra no site (coleção "banco").
   "tmov_dia" guarda o resumo de cada dia e "tmov_mes" o de cada mês; os dois se refazem sozinhos quando o COI é reenviado, a regra muda (VERSAO)
   ou o tipo de alguma equipe muda no cadastro. O dia de hoje não entra: ainda está em andamento.
   Os números da planilha de comparação ficam só no banco (coleção "tmov", documento "ref"), nunca aqui: o código é público. */
const zlib = require('zlib'), crypto = require('crypto');
const pg = require('./pg');
const VERSAO = 1, POR_VEZ = 15, INICIO = '2026-01-01';
const TIPOS = { 'CORTE E RELIGAÇÃO': 'CORTE LEVE', 'LIGAÇÃO NOVA MULTI 4X4': 'LGN MULTI', 'PLANTÃO 16 HORAS 4X4': 'PLANTÃO 16 HORAS', 'PLANTÃO LEVE 8 HORAS TRIO CARRO 4X4': 'PLANTÃO 8 HORAS' };
const LIGA = 'LIGANOVA - Ligação Nova (com ORCNXBTN)';
const SEM = '(sem informação)';
const EXEC = 0, NAO = 1, SEMCOD = 2; /* situação: executada, visita não executada, atividade sem código de serviço */

const min = v => { if (typeof v === 'number') return v < 5 ? v * 1440 : v; const p = String(v == null ? '' : v).trim().split(':'); if (p.length < 2) return 0; const n = +p[0] * 60 + +p[1] + (+p[2] || 0) / 60; return isNaN(n) ? 0 : n; };

/* nomes de conclusão que mudaram do sistema antigo para o atual, juntos sob o nome antigo */
function conclusaoLiga(s) {
  if (/(CONEX.O|LIGA..O) E FINANCIAMENTO/.test(s)) return 'EXECUÇÃO VISTORIA C/ LIGAÇÃO E FINANCIAMENTO DO PADRÃO';
  if (/APROVADA COM CONEX|VISTORIA COM LIGA/.test(s)) return 'EXECUÇÃO VISTORIA COM LIGAÇÃO';
  if (/^POSSUI REDE - VISTORIA/.test(s)) return 'POSSUI REDE - VISTORIA PROGRAMADA (OC)';
  return s;
}

/* uma linha do COI → [prefixo, atividade, detalhe, code (só ligação nova), situação, minutos de execução, minutos de deslocamento]; null = não conta */
function classificar(a) {
  if (a.st !== 'concluído' && a.st !== 'não concluído') return null;
  if (/^(Checklist|Intervalo|Retorno|Indispon)/i.test(a.K)) return null;
  const rec = a.rec.split(/\s+/)[0].toUpperCase(); if (!rec) return null;
  if (!/^[A-Z]{6,9} - /.test(a.K)) return [rec, a.K, '', '', SEMCOD, a.E, a.D];
  let s = (/^SEMFLENG/.test(a.K) ? a.ab : /^MISTEC/.test(a.K) ? a.code : a.ex || a.nx) || SEM, sit, K = a.K, cd = '';
  const corte = /^SUSPFORN/.test(a.K);
  if (corte && a.nx === 'DÉBITO PAGO' && a.E > 0 && !a.ex) { sit = EXEC; s = 'DÉBITO PAGO'; } /* visita de corte com débito pago conta, como na planilha original */
  else if (a.st === 'concluído') {
    if (corte && (!a.ex || /RAJADA/.test(a.ex))) return null; /* sobras, baixa por rajada: não houve visita */
    sit = /N[AÃ]O EXECUTAD/i.test(a.ex) || (!a.ex && a.nx) ? NAO : EXEC;
  } else sit = NAO;
  if (/^(ORCNXBTN|LIGANOVA)/.test(K)) { cd = K.slice(0, 8) + ' · ' + (a.code || '(sem code)') + '\n' + s; K = LIGA; s = conclusaoLiga(s); }
  return sit === EXEC ? [rec, K, s, cd, sit, a.E, a.D] : [rec, K, '', '', sit, a.E, a.D];
}

/* linhas do relatório → resumo do dia: [prefixo, atividade, detalhe, code, situação, quantidade, minutos exec., minutos desl.] */
function resumirDia(cols, linhas, ac = {}) {
  const i = n => cols.indexOf(n), P = { rec: i('Recurso'), st: i('Status da Atividade'), E: i('Duração'), D: i('Tempo de Deslocamento'), ab: i('Abrangência'), ex: i('Tipo de Conclusão Executada'), nx: i('Tipo de Conclusão Não Executada'), code: i('Code'), K: i('Tipo de Atividade (2)') >= 0 ? i('Tipo de Atividade (2)') : i('Tipo de Atividade') };
  if (P.rec < 0 || P.st < 0 || P.E < 0 || P.D < 0 || P.K < 0) return ac;
  const g = (l, k) => k < 0 || l[k] == null ? '' : String(l[k]).trim();
  for (const l of linhas) {
    const r = classificar({ rec: g(l, P.rec), st: g(l, P.st), K: g(l, P.K), E: min(l[P.E]), D: min(l[P.D]), ab: g(l, P.ab), ex: g(l, P.ex), nx: g(l, P.nx), code: g(l, P.code) });
    if (!r) continue;
    const k = r.slice(0, 5).join('\t'), e = ac[k] || (ac[k] = r.slice(0, 5).concat([0, 0, 0]));
    e[5]++; e[6] += r[5]; e[7] += r[6];
  }
  return ac;
}

/* tipo da equipe na data (o cadastro guarda períodos) */
function tipoEm(c, d) { if (!c) return null; const p = (c.per || []).find(x => (!x.de || d >= x.de) && (!x.ate || d <= x.ate)), e = (p || c).e; return e ? TIPOS[e] || e : null; }

/* dias → mês: textos numa lista só (S) e as linhas apontando para ela; Q = dias com atividade de cada equipe */
function resumirMes(dias, cad) {
  const S = [], pos = new Map(), t = v => { if (!pos.has(v)) { pos.set(v, S.length); S.push(v); } return pos.get(v); }, R = {}, Q = {};
  for (const d in dias) {
    const visto = new Set();
    for (const [rec, K, s, cd, sit, n, E, D] of dias[d]) {
      const tp = tipoEm(cad[rec], d); if (!tp) continue; /* fora do cadastro ou não CGB */
      if (!visto.has(rec)) { visto.add(rec); const q = rec + '\t' + tp; Q[q] = (Q[q] || 0) + 1; }
      if (sit === SEMCOD) continue;
      const k = [rec, tp, K, s, cd, sit].join('\t'), e = R[k] || (R[k] = [t(rec), t(tp), t(K), t(s), t(cd), sit, 0, 0, 0]);
      e[6] += n; e[7] += E; e[8] += D;
    }
  }
  const r2 = x => Math.round(x * 100) / 100;
  return { nd: Object.keys(dias).length, S, R: Object.values(R).map(e => { e[7] = r2(e[7]); e[8] = r2(e[8]); return e; }), Q: Object.entries(Q).map(([k, n]) => { const [rec, tp] = k.split('\t'); return [t(rec), t(tp), n]; }) };
}

const hash = s => crypto.createHash('md5').update(s).digest('hex');
const gravar = (col, G) => pg.q("insert into documentos (colecao, id, dados, atualizado) select $1, x.id, x.dados, clock_timestamp() from jsonb_to_recordset($2::jsonb) as x(id text, dados jsonb) on conflict (colecao, id) do update set dados = excluded.dados, atualizado = clock_timestamp()", [col, JSON.stringify(G)]);

/* o preparo do histórico é feito em partes (POR_VEZ dias por pedido, do mais novo ao mais antigo): a tela pede de novo enquanto "falta" for maior que zero */
async function resumo(hoje) {
  hoje = hoje || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const dias = {}, src = {}; let em = '';
  /* só os ids: ler o conteúdo obrigaria o banco a abrir cada relatório inteiro */
  for (const x of await pg.q("select id, atualizado::text as at from documentos where colecao = 'banco' and id >= $1 and id < 'COI_a'", ['COI_' + INICIO])) { const m = /^COI_(\d{4}-\d{2}-\d{2})_\d+$/.exec(x.id); if (m && m[1] < hoje) { (dias[m[1]] = dias[m[1]] || []).push(x); if (x.at > em) em = x.at; } }
  for (const d in dias) src[d] = hash(VERSAO + '|' + dias[d].map(x => x.id + '@' + x.at).sort().join('|'));
  const pronto = new Set();
  for (const x of await pg.q("select id, dados->>'src' as src from documentos where colecao = 'tmov_dia'")) if (src[x.id] === x.src) pronto.add(x.id);
  const falta = Object.keys(dias).filter(d => !pronto.has(d)).sort().reverse(), parte = falta.slice(0, POR_VEZ);
  if (parte.length) {
    const ac = {}; for (const d of parte) ac[d] = {};
    for (const x of await pg.q("select id, dados from documentos where colecao = 'banco' and id = any($1::text[]) order by id", [parte.flatMap(d => dias[d].map(y => y.id))])) {
      const b = x.dados; resumirDia(b.cols || [], JSON.parse(b.z ? zlib.gunzipSync(Buffer.from(b.z, 'base64')).toString('utf8') : b.j || '[]'), ac[x.id.slice(4, 14)]);
    }
    await gravar('tmov_dia', parte.map(d => ({ id: d, dados: { src: src[d], L: Object.values(ac[d]) } })));
    parte.forEach(d => pronto.add(d));
  }
  /* cadastro: só o tipo de equipe e os períodos */
  const cad = {};
  for (const x of await pg.q("select k.key as p, k.value->>'e' as e, k.value->'per' as per from documentos, jsonb_each(dados->'itens') k where colecao = 'config' and id = 'prefixos' and jsonb_typeof(k.value) = 'object'")) cad[x.p] = { e: x.e, per: (x.per || []).map(y => ({ de: y.de, ate: y.ate, e: y.e })) };
  const sig = hash(JSON.stringify(Object.keys(cad).sort().map(p => [p, cad[p]])));
  const porMes = {}; for (const d of [...pronto].sort()) if (dias[d]) (porMes[d.slice(0, 7)] = porMes[d.slice(0, 7)] || []).push(d);
  const ms = {}; for (const m in porMes) ms[m] = hash(sig + '|' + porMes[m].map(d => src[d]).join('|'));
  const out = {}; for (const x of await pg.q("select id, dados from documentos where colecao = 'tmov_mes'")) if (ms[x.id] && x.dados.src === ms[x.id]) out[x.id] = x.dados;
  const novos = [];
  /* mês com dia ainda por preparar espera ficar completo (evita refazer o mesmo mês várias vezes) */
  const espera = new Set(falta.slice(POR_VEZ).map(d => d.slice(0, 7)));
  const faz = Object.keys(porMes).filter(m => !out[m] && !espera.has(m));
  if (faz.length) {
    const L = {}; for (const x of await pg.q("select id, dados->'L' as l from documentos where colecao = 'tmov_dia' and id = any($1::text[])", [faz.flatMap(m => porMes[m])])) (L[x.id.slice(0, 7)] = L[x.id.slice(0, 7)] || {})[x.id] = x.l;
    for (const m of faz) { out[m] = Object.assign({ src: ms[m], ult: porMes[m][porMes[m].length - 1] }, resumirMes(L[m] || {}, cad)); novos.push({ id: m, dados: out[m] }); }
    await gravar('tmov_mes', novos);
  }
  const ref = (await pg.q("select dados from documentos where colecao = 'tmov' and id = 'ref'"))[0];
  return { em, falta: Math.max(0, falta.length - parte.length), total: Object.keys(dias).length, meses: out, ref: ref ? ref.dados : null };
}
module.exports = { classificar, resumirDia, resumirMes, resumo, LIGA, SEM };
