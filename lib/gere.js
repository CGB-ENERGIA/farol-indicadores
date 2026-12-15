'use strict';
/* GERE · Kaizen e Indisponibilidade: resumo por dia e equipe, lido do mesmo relatório FIS do SIGA que já entra no site
   (coleção "banco"). Não existe base própria: a coleção "gere_dia" guarda só o resultado pronto de cada dia e é refeita
   sozinha quando o FIS daquele dia é reenviado (src) ou quando a regra muda (VERSAO).
   Por equipe: [1ª fiscalização, qtd, 1º serviço, qtd, 1ª pré-inspeção, qtd, checklist, [[início, fim, motivo]], cidade da 1ª fiscalização,
   linha do dia [[tipo, início, fim, deslocamento, 1 se concluído]]: 0 fiscalização, 1 pré-inspeção, 2 outro serviço, 3 almoço, 4 retorno à base] (horas em minutos) */
const zlib = require('zlib');
const pg = require('./pg');
const VERSAO = 4;
const APOIO = new Set(['Pré-Inspeção', 'Checklist Início do Turno', 'Intervalo para almoço', 'Retorno à base', 'Indisponibilidade', '']);
const EQUIPE = /^MA-[A-Z]{3}-[FJ]\d{3}[A-Z]$/;

function minutos(v) {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?/i.exec(String(v == null ? '' : v).trim());
  if (!m) return null;
  let h = +m[1]; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0);
  return h * 60 + +m[2];
}
const noTurno = t => t != null && t >= 300 && t <= 1380; // 05:00 às 23:00, como no "Início das atividades"

function resumir(cols, linhas, eq = {}) {
  const i = n => cols.indexOf(n), R = i('Recurso'), S = i('Status da Atividade'), T = i('Tipo de Atividade (2)'), I = i('Início'), F = i('Fim'), O = i('Observação'), C = i('Cidade'), K = i('Tempo de Deslocamento');
  if ([R, S, T, I].some(x => x < 0)) return eq;
  for (const l of linhas) {
    const r = String(l[R] || '').replace(/\s+/g, '').toUpperCase(); if (!EQUIPE.test(r)) continue;
    const e = eq[r] || (eq[r] = [null, 0, null, 0, null, 0, null, [], '', []]);
    const st = String(l[S] || '').toLowerCase(), tp = String(l[T] || '').trim(), t = minutos(l[I]);
    /* linha do dia: só o que tem início e fim de verdade (pendente, iniciado e em deslocamento trazem horário estimado) */
    if ((st === 'concluído' || st === 'não concluído') && noTurno(t)) {
      const f = F < 0 ? null : minutos(l[F]), q = tp === 'Fiscalização' ? 0 : tp === 'Pré-Inspeção' ? 1 : tp === 'Intervalo para almoço' ? 3 : tp === 'Retorno à base' ? 4 : APOIO.has(tp) ? -1 : 2;
      if (f != null && q >= 0) e[9].push([q, t, f, K < 0 ? 0 : minutos(l[K]) || 0, st === 'concluído' ? 1 : 0]);
    }
    if (st !== 'concluído' && st !== 'iniciado') continue;
    if (tp === 'Indisponibilidade') { e[7].push([t, F < 0 ? null : minutos(l[F]), O < 0 ? '' : String(l[O] || '').trim().slice(0, 160)]); continue; }
    if (!noTurno(t)) continue;
    if (tp === 'Checklist Início do Turno') { if (e[6] == null || t < e[6]) e[6] = t; continue; }
    if (tp === 'Pré-Inspeção') { e[5]++; if (e[4] == null || t < e[4]) e[4] = t; continue; }
    if (APOIO.has(tp)) continue;
    e[3]++; if (e[2] == null || t < e[2]) e[2] = t;
    if (tp === 'Fiscalização') { e[1]++; if (e[0] == null || t < e[0]) { e[0] = t; e[8] = C < 0 ? '' : String(l[C] || ''); } }
  }
  /* em ordem, com as pré-inspeções curtas e coladas (até 2 min entre elas) viradas em um bloco só; as de 30 min ou mais ficam separadas, para conferência */
  for (const r in eq) {
    const o = [];
    for (const x of eq[r][9].sort((a, b) => a[1] - b[1] || a[2] - b[2])) { const u = o[o.length - 1], c = x[0] === 1 && x[2] >= x[1] && x[2] - x[1] < 30; if (c && u && u.c && x[1] >= u[2] && x[1] - u[2] <= 2) u[2] = x[2]; else { x.c = c; o.push(x); } }
    eq[r][9] = o;
  }
  return eq;
}

async function periodo(de, ate) {
  /* só os ids: ler dados->>'data' obrigaria o banco a abrir cada relatório inteiro */
  const ids = await pg.q("select id, atualizado::text as at from documentos where colecao = 'banco' and id >= $1 and id < $2", ['FIS_' + de, 'FIS_' + ate + '_z']);
  const dias = {};
  for (const x of ids) { const m = /^FIS_(\d{4}-\d{2}-\d{2})_\d+$/.exec(x.id); if (m) (dias[m[1]] = dias[m[1]] || []).push(x); }
  const lista = Object.keys(dias).sort(), src = {};
  for (const d of lista) src[d] = dias[d].map(x => x.id + '@' + x.at).sort().join('|');
  const out = {}, falta = [];
  if (lista.length) for (const x of await pg.q("select id, dados from documentos where colecao = 'gere_dia' and id = any($1::text[])", [lista])) if (x.dados.v === VERSAO && x.dados.src === src[x.id]) out[x.id] = { em: x.dados.em, eq: x.dados.eq };
  for (const d of lista) if (!out[d]) falta.push(d);
  for (let k = 0; k < falta.length; k += 12) {
    const parte = falta.slice(k, k + 12), nomes = parte.flatMap(d => dias[d].map(x => x.id)), eqs = {}, em = {};
    for (const x of await pg.q("select id, dados from documentos where colecao = 'banco' and id = any($1::text[])", [nomes])) {
      const d = x.dados.data;
      resumir(x.dados.cols || [], JSON.parse(zlib.gunzipSync(Buffer.from(x.dados.z, 'base64')).toString('utf8')), eqs[d] = eqs[d] || {});
      if (!em[d] || String(x.dados.enviadoEm) > em[d]) em[d] = String(x.dados.enviadoEm || '');
    }
    const L = parte.filter(d => eqs[d]).map(d => ({ id: d, dados: { v: VERSAO, src: src[d], em: em[d], eq: eqs[d] } }));
    for (const x of L) out[x.id] = { em: x.dados.em, eq: x.dados.eq };
    if (L.length) await pg.q("insert into documentos (colecao, id, dados, atualizado) select 'gere_dia', x.id, x.dados, clock_timestamp() from jsonb_to_recordset($1::jsonb) as x(id text, dados jsonb) on conflict (colecao, id) do update set dados = excluded.dados, atualizado = clock_timestamp()", [JSON.stringify(L)]);
  }
  return out;
}
module.exports = { periodo, resumir, minutos };
