'use strict';
/* Tempos e movimentos: o que conta como executado, ligação nova junto com ORCNXBTN, tipo da equipe por data e a conta da UPS. Números inventados. */
const test = require('node:test'), assert = require('node:assert'), T = require('../lib/tempos'), C = require('../tempos-farol');
const cols = ['Recurso', 'Status da Atividade', 'Duração', 'Tempo de Deslocamento', 'Tipo de Atividade (2)', 'Tipo de Conclusão Executada', 'Tipo de Conclusão Não Executada', 'Code', 'Abrangência'];
const l = (K, o = {}) => [(o.rec || 'MA-AAA-C001M') + ' - Fulano', o.st || 'concluído', o.E || '00:30', o.D || '00:10', K, o.ex || '', o.nx || '', o.code || '', o.ab || ''];
const um = (K, o) => Object.values(T.resumirDia(cols, [l(K, o)]))[0];
test('corte: débito pago conta; sobras, rajada e sem conclusão ficam fora', () => {
  assert.deepEqual(um('SUSPFORN - Corte', { st: 'não concluído', nx: 'DÉBITO PAGO' }).slice(2, 5), ['DÉBITO PAGO', '', 0]);
  assert.equal(um('SUSPFORN - Corte', { nx: 'SOBRAS' }), undefined); assert.equal(um('SUSPFORN - Corte', { ex: 'BAIXA POR RAJADA' }), undefined); assert.equal(um('SUSPFORN - Corte'), undefined);
  assert.equal(um('Checklist Veicular'), undefined); assert.equal(um('SEMFLENG - X', { st: 'cancelado' }), undefined);
});
test('ligação nova junta ORCNXBTN, com o nome antigo da conclusão e o code', () => {
  const r = um('ORCNXBTN - Orçamento de Conexão BT', { ex: 'VISTORIA/CONEXÃO APROVADA COM CONEXÃO', code: 'OCDF' });
  assert.deepEqual(r.slice(1, 5), [T.LIGA, 'EXECUÇÃO VISTORIA COM LIGAÇÃO', 'ORCNXBTN · OCDF\nVISTORIA/CONEXÃO APROVADA COM CONEXÃO', 0]);
  assert.equal(um('MISTEC - Miscelanea Técnica', { ex: 'NÃO EXECUTADO', code: 'PODABT' })[4], 1);
});
test('tipo da equipe muda na data do cadastro; equipe sem cadastro não entra', () => {
  const dia = Object.values(T.resumirDia(cols, [l('SEMFLENG - X', { ab: 'Chave' }), l('SEMFLENG - X', { rec: 'MA-ZZZ-X001M' })]));
  const cad = { 'MA-AAA-C001M': { e: 'CORTE E RELIGAÇÃO', per: [{ de: '', ate: '2026-01-10', e: 'PLANTÃO LEVE 8 HORAS TRIO CARRO 4X4' }, { de: '2026-01-11', ate: '', e: 'CORTE E RELIGAÇÃO' }] } };
  const M = { '2026-01': T.resumirMes({ '2026-01-10': dia, '2026-01-11': dia }, cad) }, L = C.linhas(M, ['2026-01']);
  assert.deepEqual(L.map(x => [x.rec, x.t, x.n, x.E, x.D]).sort(), [['MA-AAA-C001M', 'CORTE LEVE', 1, 30, 10], ['MA-AAA-C001M', 'PLANTÃO 8 HORAS', 1, 30, 10]]);
});
test('UPS por equipe/dia: conta da planilha; plantão 16 h junta manhã e tarde e divide por 2', () => {
  const x = (rec, t) => ({ rec, t, K: 'SEMFLENG - X', s: '', cd: '', sit: 0, n: 252, E: 252 * 30, D: 252 * 10 });
  const A = C.agrupar([x('MA-AAA-P001M', 'PLANTÃO 16 HORAS'), x('MA-AAA-P001T', 'PLANTÃO 16 HORAS')], y => y.K);
  assert.equal(A[0].eq, 1); assert.equal(A[0].u, 4); assert.equal(C.totais(A, 12, 'PLANTÃO 16 HORAS').up, 4); assert.equal(C.totais(A, 12, 'GERAL').up, 8);
  assert.equal(C.meses({ '2026-02': { nd: 26 }, '2026-03': { nd: 15.5 } }, ['2026-02', '2026-03']), 1.5);
});
test('planilha original: separa os quadros e ignora referência que copia o próprio tempo', () => {
  const v = x => ({ t: typeof x === 'number' ? 'n' : 's', v: x }), aba = { '!ref': 'B1:Q20' }, por = (r, a) => a.forEach((x, i) => { if (x != null) aba['BCDEF'[i] + r] = v(x); });
  por(7, ['Atividades', 'TME']); por(8, ['SUSPFORN - Corte', 0.01, 0.005, 2, 100]); por(12, ['Atividades', 'TME']); por(13, ['DÉBITO PAGO', 0.01, 0.005, 2, 60]); por(14, [null, 0.01, 0.005, 2, 40]); aba.K13 = { t: 'n', v: 0.01, f: 'C13' }; aba.M13 = v(0.02);
  const r = C.lerReferencia({ GERAL: aba, 'CORTE LEVE': aba, 'LGN MULTI': aba, 'PLANTÃO 16 HORAS': aba, 'PLANTÃO 8 HORAS': aba });
  assert.equal(r.GERAL.at.length, 1); assert.deepEqual(r.GERAL.sub.SUSPFORN.map(x => [x[0], x[4], x[5]]), [['DÉBITO PAGO', 60, null], ['(sem informação)', 40, null]]); assert.ok(Math.abs(r.GERAL.sub.SUSPFORN[0][6] - 28.8) < 1e-9);
  assert.throws(() => C.lerReferencia({}), /GERAL/);
});
