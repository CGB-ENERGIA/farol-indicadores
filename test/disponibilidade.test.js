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

/* Dia em andamento (parcial): previsto só até a hora do envio */
const parcial = (L, corte, turno = { ini: 420, fim: 960 }) => {
  const r = 'MA-ZZZ-E001T', a = L.length ? D.agregarArquivo([CAB, ...L.map(x => [r, '01/12/26', 'concluído', ...x])], 'COI').dias : {};
  return D.calcularResumo({ inicio: '2026-12-01', corte: { '2026-12-01': corte }, prefixos: { [r]: Object.assign({ b: 'BASE', g: 'GSTC', e: 'LEVE', j: Array(7).fill(480) }, turno) }, folgas: {}, feriados: {} }, Object.keys(a).length ? JSON.parse(JSON.stringify(a)) : { '2026-12-01': {} }, [r])[0];
};
test('dia parcial: equipe ainda em campo às 12:00 conta até o corte e fica em 100%', () => {
  const x = parcial([['07:10 AM', '07:15 AM', CK], ['08:00 AM', '11:30 AM', 'S']], 720);
  assert.equal(x.parcial, true); assert.equal(x.prev, 267); assert.equal(x.real, 267);
});
test('dia parcial: equipe que voltou à base às 10:00 fica abaixo', () => {
  const x = parcial([['07:10 AM', '07:15 AM', CK], ['08:00 AM', '09:40 AM', 'S'], ['10:00 AM', '10:05 AM', 'Retorno à base']], 720);
  assert.equal(x.prev, 267); assert.equal(x.real, 170);
});
test('dia parcial: antes do turno começar não há previsto', () => {
  const x = parcial([], 390);
  assert.equal(x.prev, 0); assert.equal(x.ativo, false);
});
test('dia parcial: equipe sem atividade às 12:00 aparece com o previsto até o corte', () => {
  const x = parcial([], 720);
  assert.equal(x.prev, 267); assert.equal(x.real, 0); assert.equal(x.parcial, true);
});
test('dia parcial: atividade parada há mais de 2 h não conta até o corte', () => {
  const x = parcial([['07:10 AM', '07:15 AM', CK], ['08:00 AM', '09:00 AM', 'S']], 720);
  assert.equal(x.real, 110);
});
test('dia fechado (sem corte) não muda', () => {
  const x = conta([['03:00 PM', '03:05 PM', CK], ['04:00 PM', '05:00 PM', 'S'], ['10:00 PM', '10:10 PM', 'Retorno à base']]);
  assert.equal(x.parcial, false);
});
test('dia parcial: almoço planejado para depois do corte não desconta', () => {
  const x = parcial([['07:10 AM', '07:15 AM', CK], ['08:00 AM', '09:00 AM', 'S'], ['11:00 AM', '01:00 PM', 'Intervalo para almoço']], 600);
  assert.equal(x.alm, 0); assert.equal(x.prev, 160); assert.equal(x.real, 160);
});
test('dia parcial: GOMAN com serviço iniciado: está em campo e o almoço padrão só desconta depois das 11h', () => {
  const r = 'MA-ZZZ-O001M', a = D.agregarArquivo([CAB, [r, '01/12/26', 'concluído', '07:10 AM', '07:15 AM', CK], [r, '01/12/26', 'iniciado', '08:00 AM', '04:00 PM', 'S']], 'OBRAS').dias;
  const c = { inicio: '2026-12-01', corte: { '2026-12-01': 600 }, prefixos: { [r]: { b: 'BASE', g: 'GOMAN', e: 'CONSTRUÇÃO', j: Array(7).fill(480), ini: 420, fim: 960 } }, folgas: {}, feriados: {} };
  const x = D.calcularResumo(c, JSON.parse(JSON.stringify(a)), [r])[0];
  assert.equal(x.alm, 0); assert.ok(x.real >= x.prev - 1, x.real + ' de ' + x.prev);
});
test('interjornada antes do checklist não desconta das horas trabalhadas', () => {
  const x = conta([['08:00 AM', '02:07 PM', 'Indisponibilidade'], ['02:06 PM', '02:08 PM', CK], ['03:12 PM', '08:10 PM', 'S']], { ini: 480, fim: 1080 });
  assert.equal(x.ind, 1); assert.ok(x.real > 230 && x.real <= 234);
});
test('indisponibilidade no meio do turno continua descontando', () => {
  const x = conta([['08:00 AM', '08:05 AM', CK], ['10:00 AM', '11:00 AM', 'Indisponibilidade'], ['04:00 PM', '05:00 PM', 'S']], { ini: 480, fim: 1080 });
  assert.equal(x.ind, 60); assert.equal(x.real, 480);
});
test('dia inteiro de indisponibilidade, sem checklist, continua zerado', () => {
  const x = conta([['08:00 AM', '11:31 PM', 'Indisponibilidade']], { ini: 480, fim: 1080 });
  assert.equal(x.real, 0);
});
/* interjornada: o turno previsto anda junto com o descanso */
const contaIj = (L, turno) => {
  const r = 'MA-ZZZ-E001T', a = D.agregarArquivo([[...CAB, 'Tipo de Indisponibilidade'], ...L.map(x => [r, '01/12/26', 'concluído', x[0], x[1], x[2], x[3] || ''])], 'COI').dias;
  return D.calcularResumo({ inicio: '2026-12-01', prefixos: { [r]: Object.assign({ b: 'BASE', g: 'GSTC', e: 'PLANTÃO', j: Array(7).fill(480) }, turno) }, folgas: {}, feriados: {} }, JSON.parse(JSON.stringify(a)), [r])[0];
};
const T8 = { ini: 480, fim: 1080 }, IJ = 'Interjornada';
test('interjornada empurra o turno previsto e conta o trabalho depois das 18:00', () => {
  const x = contaIj([['08:00 AM', '02:00 PM', 'Indisponibilidade', IJ], ['02:00 PM', '02:02 PM', CK], ['04:00 PM', '10:00 PM', 'S']], T8);
  assert.equal(x.real, 480); assert.equal(x.desl, 360); assert.equal(x.ti, 840); assert.equal(x.tf, 1440);
});
test('atraso depois do fim da interjornada não é perdoado', () => {
  const x = contaIj([['08:00 AM', '10:00 AM', 'Indisponibilidade', IJ], ['01:00 PM', '01:02 PM', CK], ['04:00 PM', '10:00 PM', 'S']], T8);
  assert.equal(x.desl, 120); assert.equal(x.real, 420);
});
test('outro tipo de indisponibilidade não desloca o turno', () => {
  const x = contaIj([['08:00 AM', '02:00 PM', 'Indisponibilidade', 'Problemas mecânicos'], ['02:00 PM', '02:02 PM', CK], ['04:00 PM', '10:00 PM', 'S']], T8);
  assert.equal(x.desl, 0); assert.equal(x.real, 240);
});
test('interjornada no fim do dia ou o dia todo não desloca', () => {
  assert.equal(contaIj([['08:00 AM', '08:02 AM', CK], ['09:00 AM', '05:00 PM', 'S'], ['06:00 PM', '11:00 PM', 'Indisponibilidade', IJ]], T8).desl, 0);
  assert.equal(contaIj([['08:00 AM', '11:31 PM', 'Indisponibilidade', IJ]], T8).real, 0);
});
