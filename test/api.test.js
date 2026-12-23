'use strict';
/* API de ponta a ponta num banco de teste em memória (PGlite): login, níveis de acesso, listas em partes, usuários e blindagem.
   Não usa rede nem o banco real. Sem o pacote @electric-sql/pglite instalado, estes testes são pulados. */
const test = require('node:test'), assert = require('node:assert'), Module = require('module');
let PGlite = null; try { ({ PGlite } = require('@electric-sql/pglite')); } catch (e) { /* pacote só de teste */ }

test('API', { skip: !PGlite && 'pacote @electric-sql/pglite não instalado' }, async t => {
  const db = new PGlite(), orig = Module._load;
  Module._load = function (req, ...r) {
    return req === '@neondatabase/serverless' ? { neon: () => ({ query: async (s, p) => (await db.query(s, p || [])).rows }) } : orig.call(this, req, ...r);
  };
  process.env.DATABASE_URL = 'postgres://teste'; process.env.SECRET_KEY = 'segredo-de-teste';
  const auth = require('../lib/auth'), pg = require('../lib/pg'), srv = require('../servidor').criarServidor();
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  t.after(async () => { srv.close(); Module._load = orig; await db.close(); });
  const base = 'http://127.0.0.1:' + srv.address().port, SENHA = 'senha-de-teste-1', hash = auth.hashSenha(SENHA), CK = {};
  const pede = async (quem, rota, method, body) => {
    const r = await fetch(base + rota, { method: method || 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, quem ? { cookie: CK[quem] || quem } : {}), body: body ? JSON.stringify(body) : undefined });
    return { s: r.status, j: await r.json().catch(() => ({})), ck: r.headers.get('set-cookie') };
  };
  const st = async (...a) => (await pede(...a)).s, hoje = auth.datasEnvio(null)[0];
  for (const n of Object.keys(auth.NIVEIS)) await pg.q("insert into usuarios (usuario,nome,senha_hash,nivel,status) values ($1,$2,$3,$4,'ATIVO')", [n.toLowerCase(), 'Teste ' + n, hash, n]);

  await t.test('login: certo entra, errado não, e trava depois de 5 erros', async () => {
    for (const n of Object.keys(auth.NIVEIS)) { const r = await pede(null, '/api/login', 'POST', { usuario: n.toLowerCase(), senha: SENHA }); assert.equal(r.s, 200); assert.match(r.ck, /HttpOnly/); CK[n] = r.ck.split(';')[0]; }
    for (let i = 0; i < 5; i++) assert.equal(await st(null, '/api/login', 'POST', { usuario: 'fulano', senha: 'errada' }), 401);
    assert.equal(await st(null, '/api/login', 'POST', { usuario: 'fulano', senha: 'errada' }), 429);
  });
  await t.test('sem login, com cookie falso ou corrompido: tudo recusado com 401', async () => {
    for (const r of ['/api/doc?c=config', '/api/usuarios', '/api/mudancas?c=dias', '/api/contingencia', '/api/arquivo?nome=config.json'])
      for (const c of ['', 'farol_sessao=abc.def', 'farol_sessao=%E0%A4%A']) assert.equal(await st(c, r), 401, r + ' ' + c);
  });
  await t.test('cada nível só grava o que pode', async () => {
    const doc = (id) => ({ id, dados: { x: 1 } });
    for (const n of ['GERENTE', 'COORDENADOR', 'SUPERVISOR']) {
      assert.equal(await st(n, '/api/doc?c=config', 'POST', doc('prefixos')), 403); assert.equal(await st(n, '/api/doc?c=config&id=x', 'DELETE'), 403);
      assert.equal(await st(n, '/api/trafo-acao', 'POST', {}), 403); assert.equal(await st(n, '/api/doc?c=config'), 200);
    }
    for (const n of Object.keys(auth.NIVEIS)) for (const r of ['/api/usuarios', '/api/aprovacoes', '/api/blindagem']) assert.equal(await st(n, r), n === 'ADMINISTRADOR' ? 200 : 403, n + ' ' + r);
    assert.equal(await st('OPERADOR', '/api/doc?c=dias', 'POST', doc(hoje + '_COI')), 200);
    for (const [c, id] of [['dias', hoje + '_MAN'], ['dias', '2020-01-01_COI'], ['config', 'prefixos'], ['usuarios', 'x']]) assert.equal(await st('OPERADOR', '/api/doc?c=' + c, 'POST', doc(id)), 403, c + ' ' + id);
    assert.equal(await st('OPERADOR', '/api/doc?c=dias', 'POST', { lote: [doc('a')] }), 403); assert.equal(await st('OPERADOR', '/api/doc?c=dias&id=' + hoje + '_COI', 'DELETE'), 403);
    assert.equal(await st('CAMPO', '/api/doc?c=gere_faltas', 'POST', doc('2026-12')), 200);
    assert.equal(await st('CAMPO', '/api/doc?c=dias', 'POST', doc(hoje + '_COI')), 403); assert.equal(await st('CAMPO', '/api/doc?c=gere_faltas&id=2026-12', 'DELETE'), 403);
  });
  await t.test('lista em partes: vem tudo, na ordem, sem repetir e sem passar do limite do Vercel', async () => {
    const grande = 'ç'.repeat(700000);
    await pg.q("insert into documentos (colecao,id,dados) select 'muitos', 'd' || g, jsonb_build_object('n', g) from generate_series(1,4500) g"); /* mesmo horário em todos: desempata pelo id */
    for (let i = 0; i < 9; i++) await pg.q("insert into documentos (colecao,id,dados,atualizado) values ('grandes',$1,$2::jsonb,now() + ($3 || ' seconds')::interval)", ['g' + i, JSON.stringify({ t: grande + i }), String(i)]);
    for (const [c, total, max] of [['muitos', 4500, 3], ['grandes', 9, 5], ['vazia', 0, 1]]) {
      const ids = []; let cur = '', n = 0;
      for (;;) {
        const { j } = await pede('SUPERVISOR', '/api/doc?c=' + c + cur); n++; ids.push(...j.docs.map(d => d.id)); if (!j.proximo) break;
        assert.ok(j.docs.length, 'parte vazia'); assert.ok(n < 50); const u = j.docs[j.docs.length - 1]; cur = '&a=' + encodeURIComponent(u.atualizado) + '&i=' + encodeURIComponent(u.id);
      }
      assert.equal(ids.length, total, c); assert.equal(new Set(ids).size, total, c); assert.ok(n <= max, c + ': ' + n + ' pedidos');
    }
  });
  await t.test('documento: grava, lê, avisa a mudança, troca e exclui', async () => {
    const A = 'ADMINISTRADOR', ler = async () => (await pede(A, '/api/doc?c=teste&id=um')).j;
    assert.equal(await st(A, '/api/doc?c=teste', 'POST', { id: 'um', dados: { v: 1 } }), 200); assert.deepEqual((await ler()).dados, { v: 1 });
    const antes = (await pede(A, '/api/mudancas?c=teste')).j.ultimo.teste; await pede(A, '/api/doc?c=teste', 'POST', { id: 'um', dados: { v: 2 } });
    assert.ok((await pede(A, '/api/mudancas?c=teste')).j.ultimo.teste > antes); assert.deepEqual((await ler()).dados, { v: 2 });
    assert.equal(await st(A, '/api/doc?c=teste', 'POST', { lote: [{ id: 'a', dados: {} }, { id: 'b', dados: {} }] }), 200); assert.equal((await pede(A, '/api/doc?c=teste')).j.docs.length, 3);
    assert.equal(await st(A, '/api/doc?c=teste&id=um', 'DELETE'), 200); assert.equal((await ler()).existe, false);
    for (const b of [{ id: 'a/b', dados: {} }, { id: 'x' }, { lote: [{}] }]) assert.equal(await st(A, '/api/doc?c=teste', 'POST', b), 400);
  });
  await t.test('usuários: pedido de acesso, aprovação, edição e trava do último administrador', async () => {
    const A = 'ADMINISTRADOR', novo = { nome: 'Pessoa Teste', matricula: '99999', setor: 'Teste', usuario: 'pessoa.teste', senha: SENHA }, entra = () => st(null, '/api/login', 'POST', { usuario: 'pessoa.teste', senha: SENHA });
    assert.equal(await st(null, '/api/primeiro-acesso', 'POST', novo), 200); assert.equal(await entra(), 403); assert.equal(await st(null, '/api/primeiro-acesso', 'POST', novo), 409);
    const id = (await pede(A, '/api/aprovacoes')).j.pendentes[0].id; assert.equal(await st(A, '/api/aprovacoes', 'POST', { id, acao: 'aprovar', nivel: 'SUPERVISOR' }), 200); assert.equal(await entra(), 200);
    assert.equal(await st(A, '/api/usuarios', 'PATCH', { id, ativo: false }), 200); assert.equal(await entra(), 403); assert.equal(await st(A, '/api/usuarios?id=' + id, 'DELETE'), 200);
    const us = (await pede(A, '/api/usuarios')).j.usuarios, eu = us.find(u => u.nivel === A); assert.ok(us.every(u => !('senha_hash' in u)));
    assert.equal(await st(A, '/api/usuarios', 'PATCH', { id: eu.id, nivel: 'GERENTE' }), 400); assert.equal(await st(A, '/api/usuarios?id=' + eu.id, 'DELETE'), 400);
  });
  await t.test('blindagem e ação de trafo: cadastra, recusa errado e repetido', async () => {
    const A = 'ADMINISTRADOR', b = { seccional: 'BCB', municipio: 'Bacabal', componente: 'T12345', inspecionado: true, dia_execucao: '2026-12-01', status: 'CONCLUIDO', acoes: [{ tipo: 'CHECK DE ELO', qtd: 1 }] };
    const r = await pede(A, '/api/blindagem', 'POST', b); assert.equal(r.s, 200); assert.equal(await st(A, '/api/blindagem', 'POST', b), 409); assert.equal(await st(A, '/api/blindagem', 'POST', {}), 422);
    assert.equal(await st(A, '/api/blindagem', 'PUT', Object.assign({ id: r.j.id }, b, { status: 'PARCIAL' })), 200); assert.equal((await pede(A, '/api/blindagem')).j.registros[0].status, 'PARCIAL');
    assert.equal(await st(A, '/api/blindagem?id=' + r.j.id, 'DELETE'), 200);
    const ac = { t: 'T12345', bs: 'BCB', st: 'CONCLUIDO', d: '2026-12-01', sv: {} };
    assert.equal(await st('OPERADOR', '/api/trafo-acao', 'POST', ac), 200); assert.equal(await st('OPERADOR', '/api/trafo-acao', 'POST', Object.assign({}, ac, { bs: 'XXX' })), 400);
    assert.equal(JSON.parse((await pede(A, '/api/doc?c=trafo&id=acoes_manual')).j.dados.rows).length, 1);
  });
  await t.test('trocar a senha derruba a sessão aberta', async () => {
    assert.equal(await st('GERENTE', '/api/trocar-senha', 'POST', { atual: 'errada', nova: 'outra-senha-2' }), 400);
    assert.equal(await st('GERENTE', '/api/trocar-senha', 'POST', { atual: SENHA, nova: 'outra-senha-2' }), 200); assert.equal(await st('GERENTE', '/api/doc?c=config'), 401);
  });
});
