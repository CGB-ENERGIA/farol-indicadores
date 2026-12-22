'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { validar } = require('../lib/trafo');
const H = '2026-12-22', B = { t: '118735x', d: '2026-12-20', st: 'CONCLUIDO', bs: 'BCB', eq: 'ma-bcb-e003m', cli: 30, sv: { 'Podas BT': 4, 'Outro': 9, 'Vãos': -1 } };
test('ação válida entra limpa, só com serviços conhecidos', () => {
  const { acao } = validar(B, H);
  assert.equal(acao.t, '118735X'); assert.equal(acao.a, '2026'); assert.equal(acao.eq, 'MA-BCB-E003M'); assert.deepEqual(acao.sv, { 'Podas BT': 4 });
});
test('marcas de edição ou exclusão enviadas junto são descartadas', () => {
  const { acao } = validar(Object.assign({}, B, { ori: '0786462||BCB', del: 1, id: 'x' }), H);
  assert.ok(!('ori' in acao) && !('del' in acao) && !('id' in acao));
});
test('só pendente fica sem data', () => {
  assert.ok(validar(Object.assign({}, B, { d: '' }), H).erro);
  assert.ok(validar(Object.assign({}, B, { d: '', st: 'PENDENTE' }), H).acao);
});
test('recusa trafo, base, situação e data inválidos', () => {
  for (const x of [{ t: '' }, { t: '<b>' }, { bs: 'XXX' }, { st: 'OUTRA' }, { d: '2026-02-31' }, { d: '2026-12-23' }]) assert.ok(validar(Object.assign({}, B, x), H).erro, JSON.stringify(x));
});
