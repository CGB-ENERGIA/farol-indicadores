'use strict';
/* Notas rejeitadas: só os motivos da lista contam. */
const test = require('node:test'), assert = require('node:assert'), { rejeicoes, MOTIVOS } = require('../lib/rejeitadas');
const cols = ['Recurso', 'Data', 'Início', 'Cidade', 'Tipo de Atividade', 'Tipo de Atividade (2)', 'Ordem de Serviço', 'Tipo de Conclusão Não Executada', 'Número da Nota', 'Observação', 'ID da Atividade'];
const l = (mot, os = '10', nota = '') => ['MA-AAA-E001M - Fulano', '01/12/26', '08:00', 'CIDADE', 'x', 'LIGANOVA - Ligação Nova', os, mot, nota, 'texto', '1'];
test('só entram os motivos da lista, com espaço dobrado ou sem acento', () => {
  assert.equal(MOTIVOS.length, 20);
  const r = rejeicoes(cols, [l('PADRÃO INEXISTENTE'), l('ERRO DE ABERTURA DO ATENDIMENTO - CLIENTE NÃO SOLICITOU NENHUM SERVIÇO  (OC)'), l('REJEICAO PARA CANCELAMENTO'), l('SOBRAS'), l('DÉBITO PAGO'), l('PADRÃO INEXISTENTE (VISTCONX)'), l('')]);
  assert.deepEqual(r.L.map(x => MOTIVOS[x[1]]), ['PADRÃO INEXISTENTE', 'ERRO DE ABERTURA DO ATENDIMENTO - CLIENTE NÃO SOLICITOU NENHUM SERVIÇO (OC)', 'REJEIÇÃO PARA CANCELAMENTO']);
  assert.deepEqual(r.L[0], ['10', 12, 'MA-AAA-E001M', '08:00', 'CIDADE', 'LIGANOVA - Ligação Nova', '1']); assert.equal(r.X[0].obs, 'texto');
});
test('sem OS usa o número da nota; sem os dois, fica de fora; relatório sem a coluna não quebra', () => {
  assert.deepEqual(rejeicoes(cols, [l('RISCO IMINENTE', '', '77'), l('RISCO IMINENTE', '', '')]).L.map(x => x[0]), ['77']);
  assert.deepEqual(rejeicoes(['Recurso'], [['a']]), { L: [], X: [] });
});
