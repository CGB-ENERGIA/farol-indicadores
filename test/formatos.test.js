'use strict';
/* numBR e hojeSP (farol-web.js) precisam escrever exatamente o mesmo texto do toLocaleString que substituíram */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'farol-web.js'), 'utf8'), w = {};
new Function('window', src.slice(src.indexOf('  var FORMATOS'), src.indexOf('  var fetch0')))(w);
test('numBR escreve igual ao toLocaleString', () => {
  const N = [0, -0, 1, -1, .05, .005, 1.005, 2.5, 99.95, 999.999, 1234.5, -9876543.215, 1e9, NaN, Infinity];
  for (let i = 0; i < 3000; i++) N.push((Math.random() - .3) * Math.pow(10, i % 9));
  for (const [a, b] of [[undefined, undefined], [1, 1], [2, 2], [undefined, 0]]) for (const v of N) assert.equal(w.numBR(v, a, b), v.toLocaleString('pt-BR', { minimumFractionDigits: a, maximumFractionDigits: b }));
});
test('hojeSP escreve o dia de Brasília em aaaa-mm-dd', () => {
  assert.equal(w.hojeSP(), new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })); assert.match(w.hojeSP(), /^\d{4}-\d{2}-\d{2}$/);
});
