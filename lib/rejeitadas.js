'use strict';
/* GSTC · Notas rejeitadas: lidas do mesmo relatório COI do SIGA que já entra no site (coleção "banco").
   A coleção "rej_dia" guarda só as rejeições de cada dia e é refeita sozinha quando o COI daquele dia é reenviado (src) ou a regra muda (VERSAO).
   L: [OS, motivo (posição em MOTIVOS), prefixo, início, cidade, tipo de atividade, ID da atividade]   ·   X: detalhes de cada linha, na mesma ordem (só vão para a tela ao abrir a OS) */
const zlib = require('zlib');
const pg = require('./pg');
const VERSAO = 1, POR_VEZ = 15, INICIO = '2026-01-01';
/* a nota é rejeitada quando a coluna "Tipo de Conclusão Não Executada" traz um destes valores, e só eles */
const MOTIVOS = [
  'ATENDIDO EM OUTRA NOTA (OC)', 'ATENDIDO EM OUTRA NOTA (VISTCONX)', 'CLIENTE DESEJA OUTRO SERVIÇO (OC)', 'DISJUNTORES FORA DA ESPECIFICAÇÃO/INEXISTENTE (OC)',
  'ELETRODUTO FORA DE PADRÃO (OC)', 'ENDEREÇO NÃO LOCALIZADO (OC)', 'ERRO DE ABERTURA DO ATENDIMENTO - CLIENTE NÃO SOLICITOU NENHUM SERVIÇO (OC)',
  'IMPEDIMENTO DE ACESSO PELO CLIENTE (OC)', 'IMPEDIMENTO DE ACESSO PELO CLIENTE (VISTCONX)', 'INSTALAÇÃO EM CONSTRUÇÃO (OC)', 'INSTALAÇÃO EM CONSTRUÇÃO (VISTCONX)',
  'OBSTÁCULO IMPEDE A EXECUÇÃO - SEM ACESSO (OC)', 'PADRÃO INEXISTENTE', 'PADRÃO INEXISTENTE (OC)', 'REJEIÇÃO PARA CANCELAMENTO', 'RISCO IMINENTE',
  'RURAL - FALTA DE REDE E FALTA DE PADRÃO (OC)', 'SEM REDE E CLIENTE ACEITA FINANCIAMENTO (OC)', 'SEM REDE E FALTA DE PADRÃO (OC)', 'SEM REDE E INSTALAÇÃO JÁ POSSUI PADRÃO (OC)'];
/* o SIGA às vezes manda o mesmo texto com espaço dobrado ou sem acento */
const norma = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
const POS = new Map(MOTIVOS.map((m, i) => [norma(m), i]));
const DET = [['obs', 'Observação'], ['st', 'Status da Atividade'], ['fim', 'Fim'], ['dur', 'Duração'], ['desl', 'Tempo de Deslocamento'], ['bai', 'Bairro'], ['end', 'Endereço'], ['nota', 'Número da Nota'], ['conta', 'Número da Conta'], ['causa', 'Tipo de Causa - Text'], ['code', 'Code'], ['grupo', 'Grupo Code']];

function rejeicoes(cols, linhas) {
  const i = n => cols.indexOf(n), U = i('Tipo de Conclusão Não Executada'), R = i('Recurso'), O = i('Ordem de Serviço'), N = i('Número da Nota'), L = [], X = [];
  if (U < 0 || R < 0) return { L, X };
  const iT = i('Tipo de Atividade (2)') >= 0 ? i('Tipo de Atividade (2)') : i('Tipo de Atividade'), g = (l, k) => k < 0 || l[k] == null ? '' : String(l[k]).trim();
  const iI = i('Início'), iC = i('Cidade'), iD = i('ID da Atividade'), D = DET.map(([k, n]) => [k, i(n)]);
  for (const l of linhas) {
    const m = POS.get(norma(l[U])); if (m === undefined) continue;
    const os = g(l, O) || g(l, N); if (!os) continue;
    L.push([os, m, g(l, R).split(/\s+/)[0].toUpperCase(), g(l, iI), g(l, iC), g(l, iT), g(l, iD)]);
    const x = {}; for (const [k, p] of D) { const v = g(l, p); if (v) x[k] = v; } X.push(x);
  }
  return { L, X };
}

/* o preparo do histórico é feito em partes (POR_VEZ dias por pedido, do mais novo ao mais antigo): a tela pede de novo enquanto "falta" for maior que zero */
async function resumo() {
  /* só os ids: ler o conteúdo obrigaria o banco a abrir cada relatório inteiro */
  const dias = {}, src = {};
  for (const x of await pg.q("select id, atualizado::text as at from documentos where colecao = 'banco' and id >= $1 and id < 'COI_a'", ['COI_' + INICIO])) { const m = /^COI_(\d{4}-\d{2}-\d{2})_\d+$/.exec(x.id); if (m) (dias[m[1]] = dias[m[1]] || []).push(x); }
  for (const d in dias) src[d] = dias[d].map(x => x.id + '@' + x.at).sort().join('|');
  const prontos = {};
  for (const x of await pg.q("select id, dados->>'v' as v, dados->>'src' as src, dados->>'em' as em, dados->'L' as l from documentos where colecao = 'rej_dia'")) if (+x.v === VERSAO && src[x.id] && x.src === src[x.id]) prontos[x.id] = { em: x.em, L: x.l };
  const falta = Object.keys(dias).filter(d => !prontos[d]).sort().reverse(), parte = falta.slice(0, POR_VEZ);
  if (parte.length) {
    const ac = {};
    for (const x of await pg.q("select id, dados from documentos where colecao = 'banco' and id = any($1::text[]) order by id", [parte.flatMap(d => dias[d].map(y => y.id))])) {
      const b = x.dados, d = x.id.slice(4, 14), r = rejeicoes(b.cols || [], JSON.parse(b.z ? zlib.gunzipSync(Buffer.from(b.z, 'base64')).toString('utf8') : b.j || '[]')), a = ac[d] || (ac[d] = { L: [], X: [], em: '' });
      a.L.push(...r.L); a.X.push(...r.X); if (String(b.enviadoEm || '') > a.em) a.em = String(b.enviadoEm);
    }
    const G = parte.filter(d => ac[d]).map(d => ({ id: d, dados: Object.assign({ v: VERSAO, src: src[d] }, ac[d]) }));
    for (const x of G) prontos[x.id] = { em: x.dados.em, L: x.dados.L };
    if (G.length) await pg.q("insert into documentos (colecao, id, dados, atualizado) select 'rej_dia', x.id, x.dados, clock_timestamp() from jsonb_to_recordset($1::jsonb) as x(id text, dados jsonb) on conflict (colecao, id) do update set dados = excluded.dados, atualizado = clock_timestamp()", [JSON.stringify(G)]);
  }
  const o = { motivos: MOTIVOS, dias: {}, em: '', falta: Math.max(0, falta.length - parte.length) };
  for (const d of Object.keys(prontos).sort()) { o.dias[d] = prontos[d].L; if (String(prontos[d].em || '') > o.em) o.em = prontos[d].em; }
  return o;
}

/* todas as informações de cada rejeição de uma OS */
async function detalhe(os, dias) {
  const out = [];
  for (const x of await pg.q("select id, dados->'L' as l, dados->'X' as x from documentos where colecao = 'rej_dia' and id = any($1::text[]) order by id", [dias]))
    x.l.forEach((r, k) => { if (r[0] === os) out.push(Object.assign({ data: x.id, os: r[0], motivo: MOTIVOS[r[1]], rec: r[2], ini: r[3], cid: r[4], tipo: r[5], id: r[6] }, x.x[k])); });
  return out;
}
module.exports = { MOTIVOS, rejeicoes, resumo, detalhe };
