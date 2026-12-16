'use strict';
/* Disponibilidade: turnos partidos e turnos que passam da meia-noite (a conta fica dentro do index.html) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), k = html.indexOf('function fonteDoArquivo(nome)');
const ini = html.lastIndexOf('(function (root)', k), fim = html.indexOf('})(this);', k) + 9, ctx = { module: { exports: {} } };
vm.runInNewContext(html.slice(ini, fim), ctx); const D = ctx.module.exports;
const CAB = ['Recurso', 'Data', 'Status da Atividade', 'Início', 'Fim', 'Tipo de Atividade'], CK = 'Checklist Início do Turno';
const conta = (L, turno = { ini: 900, fim: 1380 }) => {
  const r = 'MA-ZZZ-E001T', a = D.agregarArquivo([CAB, ...L.map(x => [r, '01/12/26', 'concluído', ...x])], 'COI').dias;
  return D.calcularResumo({ inicio: '2026-12-01', prefixos: { [r]: Object.assign({ b: 'BASE', g: 'GSTC', e: 'PLANTÃO', j: Array(7).fill(480) }, turno) }, folgas: {}, feriados: {} }, JSON.parse(JSON.stringify(a)), [r])[0];
};
test('atendimento de madrugada e turno à tarde: conta o que está no turno', () => {
  const x = conta([['01:30 AM', '01:31 AM', CK], ['01:43 AM', '03:03 AM', 'S'], ['03:03 AM', '03:09 AM', 'Retorno à base'], ['03:23 PM', '03:31 PM', CK], ['10:39 PM', '10:46 PM', 'S']]);
  assert.equal(x.real, 443); assert.equal(x.blocos.length, 2); assert.equal(x.noite, false);
});
test('serviço que passa da meia-noite sem retorno à base: o turno vai até o fim dele', () => {
  const x = conta([['05:19 PM', '05:21 PM', CK], ['06:49 PM', '06:56 PM', 'S'], ['10:18 PM', '12:40 AM', 'S']]);
  assert.equal(x.real, 341); assert.equal(x.fim, 40); assert.equal(x.noite, true);
  assert.equal(conta([['05:19 PM', '05:21 PM', CK], ['10:18 PM', '12:40 AM', 'S']], {}).real, 441);
});
test('turno partido com a segunda parte passando da meia-noite', () => {
  const x = conta([['01:00 AM', '01:05 AM', CK], ['02:00 AM', '02:05 AM', 'Retorno à base'], ['03:00 PM', '03:05 PM', CK], ['10:30 PM', '12:30 AM', 'S']]);
  assert.equal(x.real, 480); assert.equal(x.fim, 30); assert.equal(x.noite, true);
});
test('turno comum não muda', () => {
  const x = conta([['03:00 PM', '03:05 PM', CK], ['04:00 PM', '05:00 PM', 'S'], ['10:00 PM', '10:10 PM', 'Retorno à base']]);
  assert.equal(x.real, 420); assert.equal(x.noite, false);
});
