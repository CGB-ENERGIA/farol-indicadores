'use strict';
/* Total de avisos (Início e menu): a atividade fora do DE_PARA já marcada como vista não conta (função dentro do index.html) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), i = html.indexOf('async function fdpRefina(){'), src = html.slice(i, html.indexOf('\nasync function ignGravar', i));
/* tela de mentira: um cartão de "fora do DE_PARA" com um prefixo por linha e outro cartão da UPS com `outro` avisos */
async function roda(ativ, vistos, antes, outro) {
  const linhas = [...new Set(ativ.map(a => a.rec))].map(rec => ({ dataset: { fdpr: rec }, style: {}, vivo: true, remove() { this.vivo = false; }, querySelector: () => ({}) }));
  const vivas = () => linhas.filter(l => l.vivo), tb = { querySelectorAll: () => vivas() }, no = {};
  const box = { dataset: { cfN: String(linhas.length) }, querySelector: s => s === 'tbody' ? tb : s === '.tw' ? null : no }, desenhos = [];
  const f = new Function('UR', '$', 'fdpAtividades', 'IGN', 'document', 'renderRail', 'renderInicio', 'cfAplicar', 'AVI', 'ehAdm', 'nAvisosUps', src + '\nreturn fdpRefina().then(()=>nAvisosUps)');
  const n = await f({ ultima: '2026-12-22' }, () => box, async () => ativ, vistos, { querySelectorAll: () => [box, { dataset: { cfN: String(outro) } }] }, () => desenhos.push('menu'), () => desenhos.push('inicio'), () => {}, { ok: '', i: '' }, () => false, antes);
  return { n, desenhos };
}
const A = [{ rec: 'E1', chave: 'x' }, { rec: 'E2', chave: 'y' }];
test('tudo visto: o aviso sai do total e o Início e o menu são refeitos', async () => { assert.deepEqual(await roda(A, { x: 1, y: 1 }, 1, 0), { n: 0, desenhos: ['menu', 'inicio'] }); });
test('ainda falta ver: o total fica como está e nada é redesenhado', async () => { assert.deepEqual(await roda(A, { x: 1 }, 1, 0), { n: 1, desenhos: [] }); });
test('outro aviso da UPS continua contando', async () => { assert.equal((await roda(A, { x: 1, y: 1 }, 2, 3)).n, 1); });
