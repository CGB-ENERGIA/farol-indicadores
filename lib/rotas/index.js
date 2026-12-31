'use strict';
/* Todas as rotas /api/* num só lugar (no Vercel é a função api/index.js; no PC, o servidor.js chama o mesmo código).
   Mesmo desenho do gerenciador-equipes: tudo exige login, exceto /api/status, /api/login e /api/sessao. */
const pg = require('../pg');
const auth = require('../auth');
const { json } = require('../http');
const contingencia = require('../contingencia');
const blindagem = require('../blindagem');
const gere = require('../gere');
const rejeitadas = require('../rejeitadas');
const tempos = require('../tempos');

const MAX_CORPO = 4 * 1024 * 1024; // o Vercel recusa corpo acima de 4,5 MB
/* arquivos de dados do site servidos só a quem fez login (nada disso fica público) */
const ARQUIVO_OK = /^(config|ader_config|def_config|ini_config|prod_config|ups_config)\.json$/;
const LISTA_MAX = 2000, LISTA_BYTES = 3000000; // lista de documentos: no máximo 2000 por resposta e ~3 MB
const COLECAO_OK = /^[a-z][a-z0-9_]{0,40}$/;
const ID_OK = /^[^/\\]{1,200}$/;

async function lerCorpo(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let txt = typeof req.body === 'string' ? req.body : '';
  if (!txt) {
    const partes = []; let n = 0;
    for await (const p of req) { n += p.length; if (n > MAX_CORPO) throw Object.assign(new Error('Arquivo grande demais para um envio (limite 4 MB).'), { status: 413 }); partes.push(p); }
    txt = Buffer.concat(partes).toString('utf8');
  }
  if (!txt) return {};
  try { return JSON.parse(txt); } catch (e) { throw Object.assign(new Error('Corpo da requisição inválido.'), { status: 400 }); }
}
const erroHttp = (res, status, msg) => json(res, status, { erro: msg });
const ESCALA_CACHE = new Map(); /* escala da Jornada por período, guardada 5 min (a Gestão Administrativa não precisa ser consultada a cada clique) */

module.exports = async function rotear(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const rota = url.pathname.replace(/\/+$/, '') || '/', q = url.searchParams, m = req.method;

    if (rota === '/api/status') {
      let banco_ok = false; try { await pg.q('select 1'); banco_ok = true; } catch (e) { /* sem banco */ }
      return json(res, 200, { ok: true, banco: banco_ok });
    }
    if (rota === '/api/login' && m === 'POST') { const [s, c] = await auth.login(req, res, await lerCorpo(req)); return json(res, s, c); }
    if (rota === '/api/primeiro-acesso' && m === 'POST') { const [s, c] = await auth.primeiroAcesso(req, await lerCorpo(req)); return json(res, s, c); }
    if (rota === '/api/logout' && m === 'POST') { auth.definirCookie(res, '', true); return json(res, 200, { ok: true }); }

    const u = await auth.usuarioLogado(req);
    if (rota === '/api/sessao') {
      const adm = u && (auth.NIVEIS[u.nivel] || {}).usuarios;
      return json(res, 200, { usuario: u ? auth.publico(u) : null, semUsuarios: u ? false : Number((await pg.q('select count(*) as n from usuarios'))[0].n) === 0, pendentes: adm ? Number((await pg.q("select count(*) as n from usuarios where status = 'PENDENTE'"))[0].n) : 0 });
    }
    if (!u) return erroHttp(res, 401, 'Faça login para continuar.');
    const nivel = auth.NIVEIS[u.nivel] || {};

    /* Função Medição · Observações de "Notificados" e "Presos em nota": qualquer usuário logado registra.
       Grava só a observação de um medidor (novos) ou de uma nota (presos), sem mexer no resto do documento. */
    if (rota === '/api/fm-obs' && m === 'POST') {
      const b = await lerCorpo(req), t = String(b.t || ''), k = String(b.k || ''), v = String(b.v == null ? '' : b.v).trim();
      if (!['novos', 'presos'].includes(t) || !/^[A-Za-z0-9_-]{1,80}$/.test(k) || v.length > 1000) return erroHttp(res, 400, 'Observação inválida.');
      await pg.q("insert into documentos (colecao, id, dados, atualizado) values ('fm_trat', $1, jsonb_build_object($2::text, $3::text), clock_timestamp()) on conflict (colecao, id) do update set dados = documentos.dados || jsonb_build_object($2::text, $3::text), atualizado = clock_timestamp()", [t, k, v]);
      return json(res, 200, { ok: true });
    }

    /* Trafos reincidentes · inserir ação: Administrador e Operador. Só acrescenta uma ação na lista, no próprio banco
       (duas pessoas lançando juntas não apagam uma à outra); não edita nem exclui. */
    if (rota === '/api/trafo-acao' && m === 'POST') {
      if (!nivel.editar && !nivel.enviar) return erroHttp(res, 403, 'Seu nível não pode inserir ações.');
      const v = require('../trafo').validar(await lerCorpo(req), new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }));
      if (v.erro) return erroHttp(res, 400, v.erro);
      const em = new Date().toISOString(), acao = Object.assign({ id: require('crypto').randomBytes(8).toString('hex') }, v.acao, { por: u.usuario, em });
      await pg.q("insert into documentos (colecao, id, dados, atualizado) values ('trafo', 'acoes_manual', jsonb_build_object('rows', jsonb_build_array($1::jsonb)::text, 'enviadoEm', $2::text), clock_timestamp()) on conflict (colecao, id) do update set dados = documentos.dados || jsonb_build_object('rows', (coalesce((documentos.dados->>'rows')::jsonb, '[]'::jsonb) || jsonb_build_array($1::jsonb))::text, 'enviadoEm', $2::text), atualizado = clock_timestamp()", [JSON.stringify(acao), em]);
      return json(res, 200, { ok: true, acao });
    }

    /* Gestão de Contingência: qualquer usuário logado (de qualquer nível) lê e importa. Só esta rota é aberta assim. */
    if (rota === '/api/contingencia') {
      if (m === 'GET') {
        res.setHeader('Cache-Control', 'no-store');
        if (q.get('schema')) return json(res, 200, { colunas: contingencia.esquema() });
        return json(res, 200, q.get('meta') ? await contingencia.meta() : await contingencia.ler());
      }
      if (m === 'POST') {
        const r = contingencia.validar(await lerCorpo(req));
        if (!r.ok) return json(res, 422, { erro: 'Não foi possível importar a planilha. Foram identificados os seguintes problemas:', problemas: r.problemas, total: r.total });
        return json(res, 200, { ok: true, meta: await contingencia.substituir(r.dados, u) });
      }
      return erroHttp(res, 405, 'Método não permitido.');
    }

    /* GERE · Kaizen e Indisponibilidade: resumo por equipe e dia, lido do FIS do SIGA já salvo */
    /* Calendário das equipes: escala da Jornada (Gestão Administrativa), por prefixo e dia, só números. Qualquer usuário logado lê.
       A chave fica só no servidor (ADM_URL e ESCALA_CHAVE na Vercel); sem elas, a tela usa só a jornada do cadastro de prefixos. */
    if (rota === '/api/escala-equipes' && m === 'GET') {
      const de = String(q.get('de') || ''), ate = String(q.get('ate') || ''), okd = /^\d{4}-\d{2}-\d{2}$/;
      if (!okd.test(de) || !okd.test(ate) || de > ate) return erroHttp(res, 400, 'Período inválido.');
      res.setHeader('Cache-Control', 'no-store');
      const base = String(process.env.ADM_URL || '').replace(/\/+$/, ''), chave = process.env.ESCALA_CHAVE || '';
      if (!/^https?:\/\//.test(base) || !chave) return json(res, 200, { ligado: false });
      const k = de + '|' + ate, c = ESCALA_CACHE.get(k);
      if (c && Date.now() - c.t < 5 * 60e3 && q.get('novo') !== '1') return json(res, 200, c.v);
      try {
        const r = await fetch(base + '/api/escala-equipes?de=' + de + '&ate=' + ate, { headers: { 'x-chave': chave }, signal: AbortSignal.timeout(20000) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return json(res, 200, { ligado: true, erro: j.erro || ('A Gestão Administrativa respondeu ' + r.status + '.') });
        const v = Object.assign({ ligado: true }, j); ESCALA_CACHE.set(k, { t: Date.now(), v }); if (ESCALA_CACHE.size > 40) ESCALA_CACHE.delete(ESCALA_CACHE.keys().next().value);
        return json(res, 200, v);
      } catch (e) { return json(res, 200, { ligado: true, erro: 'Não consegui falar com a Gestão Administrativa agora.' }); }
    }

    if (rota === '/api/gere' && m === 'GET') {
      const de = String(q.get('de') || ''), ate = String(q.get('ate') || ''), ok = /^\d{4}-\d{2}-\d{2}$/;
      if (!ok.test(de) || !ok.test(ate) || de > ate) return erroHttp(res, 400, 'Período inválido.');
      res.setHeader('Cache-Control', 'no-store');
      return json(res, 200, { dias: await gere.periodo(de, ate) });
    }

    /* Notas rejeitadas (GSTC): lista leve do ano e, ao abrir uma OS, os detalhes de cada rejeição dela */
    if (rota === '/api/rejeitadas' && m === 'GET') return json(res, 200, await rejeitadas.resumo());
    /* TME / TMD · Tempos e movimentos: resumo por mês, equipe e atividade, com os números da planilha de comparação */
    if (rota === '/api/tempos' && m === 'GET') return json(res, 200, await tempos.resumo());
    if (rota === '/api/rejeitadas-os' && m === 'GET') {
      const os = String(q.get('os') || ''), dias = String(q.get('dias') || '').split(',');
      if (!os || os.length > 40 || dias.length > 100 || dias.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d))) return erroHttp(res, 400, 'OS inválida.');
      return json(res, 200, { itens: await rejeitadas.detalhe(os, dias) });
    }

    if (rota === '/api/gere-versao' && m === 'GET') {
      const de = String(q.get('de') || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(de)) return erroHttp(res, 400, 'Período inválido.');
      res.setHeader('Cache-Control', 'no-store'); return json(res, 200, await gere.versoes(de));
    }
    /* nível "Equipes em Campo" (e administrador): envia o FIS do dia de hoje pela tela da GERE. Nenhum outro relatório nem outro dia */
    if (rota === '/api/gere-siga' && m === 'POST') {
      if (!nivel.editar && !nivel.campo) return erroHttp(res, 403, 'Seu nível não envia o SIGA da GERE.');
      try { return json(res, 200, Object.assign({ ok: true }, await gere.gravarHoje(await lerCorpo(req), auth.datasEnvio(null)[0], u))); }
      catch (e) { if (e.status) return erroHttp(res, e.status, e.message); throw e; }
    }

    if (rota === '/api/arquivo' && m === 'GET') {
      const nome = String(q.get('nome') || '');
      if (!ARQUIVO_OK.test(nome)) return erroHttp(res, 404, 'Arquivo não encontrado.');
      /* os dados ficam só no Neon (coleção "arquivos") */
      const r = await pg.q("select dados from documentos where colecao = 'arquivos' and id = $1", [nome]);
      if (!r[0]) return erroHttp(res, 404, 'Arquivo de configuração não encontrado no banco.');
      return json(res, 200, r[0].dados, 'private, max-age=300');
    }

    /* Nível "Operador": só grava o que o envio do COI do dia atual precisa, e só com data de hoje (horário de Brasília; aos sábados, sexta também para quem está em auth.ENVIO_SABADO_SEXTA). Nada de regras, cadastros, escala, histórico nem exclusões. */
    const COL_ENVIO = new Set(['dias', 'ups', 'ader', 'inicio', 'banco', 'prod', 'tm', 'mix']);
    const envioOk = (c, id) => { id = String(id || ''); if (/^fm(_[a-z0-9_]+)?$/.test(c)) return true; /* Função Medição: o Operador também atualiza as bases e tratativas */ if (c === 'config') return id === 'bancoIdx' || id === 'upsHoje'; if (!COL_ENVIO.has(c) || !auth.datasEnvio(u).some(d => id.includes(d))) return false; /* só COI: os documentos que carregam a fonte no id precisam ser do COI */ if (c === 'dias' || c === 'inicio') return id.endsWith('_COI'); if (c === 'banco') return id.startsWith('COI_'); return true; };
    /* Reincidentes · cadastro de blindagem: por enquanto só o administrador (a página também só aparece para ele) */
    if (rota === '/api/blindagem') {
      if (!nivel.usuarios) return erroHttp(res, 403, 'Só o administrador acessa o cadastro de blindagem.');
      try {
        if (m === 'GET') return json(res, 200, { acoes: blindagem.ACOES, registros: await blindagem.listar() });
        if (m === 'POST') return json(res, 200, { ok: true, id: await blindagem.criar(await lerCorpo(req), u) });
        if (m === 'PUT') { const b = await lerCorpo(req); return json(res, 200, { ok: true, id: await blindagem.editar(b.id, b, u) }); }
        if (m === 'DELETE') { await blindagem.excluir(q.get('id')); return json(res, 200, { ok: true }); }
        return erroHttp(res, 405, 'Método não permitido.');
      } catch (e) {
        if (e.problemas) return json(res, 422, { erro: e.message, problemas: e.problemas });
        if (e.status) return erroHttp(res, e.status, e.message);
        throw e;
      }
    }

    /* uma consulta só diz quais coleções mudaram (a tela só baixa essas): evita um pedido por coleção a cada ciclo */
    if (rota === '/api/mudancas' && m === 'GET') {
      const cs = String(q.get('c') || '').split(',').filter(c => COLECAO_OK.test(c)).slice(0, 40);
      const r = cs.length ? await pg.q('select colecao, max(atualizado)::text as at from documentos where colecao = any($1::text[]) group by colecao', [cs]) : [];
      const o = {}; for (const x of r) o[x.colecao] = x.at;
      return json(res, 200, { ultimo: o });
    }
    if (rota === '/api/doc') {
      const c = String(q.get('c') || ''), id = q.get('id');
      if (!COLECAO_OK.test(c)) return erroHttp(res, 400, 'Coleção inválida.');
      if (m === 'GET') {
        if (id) { const r = await pg.q('select dados from documentos where colecao = $1 and id = $2', [c, id]); return r[0] ? json(res, 200, { existe: true, dados: r[0].dados }) : json(res, 200, { existe: false }); }
        /* lista paginada por cursor (atualizado, id): cada resposta fica abaixo de ~3 MB (o Vercel recusa respostas acima de 4,5 MB) */
        const a = q.get('a'), i = q.get('i');
        /* a primeira parte só olha o tamanho de cada documento; o conteúdo é lido só dos que cabem na resposta.
           Coleção com muitos documentos pequenos (defeitos) vem em poucos pedidos, e a de documentos grandes não é lida à toa */
        const r = await pg.q(`with fila as (
            select id, atualizado, pg_column_size(dados) as tam from documentos
            where colecao = $1 and ($2::timestamptz is null or (atualizado, id) > ($2::timestamptz, $3))
            order by atualizado, id limit ${LISTA_MAX}),
          soma as (select id, atualizado, sum(tam) over (order by atualizado, id) - tam as antes, count(*) over () as total from fila)
          select d.id, d.dados, d.atualizado::text as at, s.total from soma s join documentos d on d.colecao = $1 and d.id = s.id
          where s.antes < ${LISTA_BYTES} order by d.atualizado, d.id`, [c, a || null, i || '']);
        const docs = []; let bytes = 0;
        for (const x of r) {
          const t = JSON.stringify(x.dados).length;
          if (docs.length && bytes + t > LISTA_BYTES) break;
          docs.push({ id: x.id, dados: x.dados, atualizado: x.at }); bytes += t;
        }
        const total = r.length ? Number(r[0].total) : 0, proximo = docs.length < total || total === LISTA_MAX;
        return json(res, 200, { docs, proximo });
      }
      const soEnvio = !nivel.editar && !!nivel.enviar;
      /* nível "Equipes em Campo": grava só os meses de serviços manuais e de faltas; não exclui documento nem envia em lote */
      const soCampo = !nivel.editar && !!nivel.campo, campoOk = id => ['gere_manual', 'gere_faltas'].includes(c) && /^\d{4}-\d{2}$/.test(String(id || ''));
      if (!nivel.editar && !soEnvio && !soCampo) return erroHttp(res, 403, 'Seu nível é só de visualização.');
      if (soCampo && m !== 'POST') return erroHttp(res, 403, 'Seu nível não pode excluir.');
      if (m === 'POST') {
        const b = await lerCorpo(req);
        if (soCampo && (b.lote || !campoOk(b.id))) return erroHttp(res, 403, 'Seu nível só envia serviços manuais e lança faltas.');
        if (Array.isArray(b.lote)) { /* vários documentos de uma vez (defeitos: milhares de linhas) */
          if (soEnvio) return erroHttp(res, 403, 'Seu nível não pode enviar em lote.');
          const L = b.lote.slice(0, 500);
          if (!L.length || L.some(x => !x || !ID_OK.test(String(x.id || '')) || !x.dados || typeof x.dados !== 'object')) return erroHttp(res, 400, 'Documento inválido.');
          await pg.q('insert into documentos (colecao, id, dados, atualizado) select $1, x.id, x.dados, clock_timestamp() from jsonb_to_recordset($2::jsonb) as x(id text, dados jsonb) on conflict (colecao, id) do update set dados = excluded.dados, atualizado = clock_timestamp()', [c, JSON.stringify(L.map(x => ({ id: String(x.id), dados: x.dados })))]);
          return json(res, 200, { ok: true, n: L.length });
        }
        if (soEnvio && !envioOk(c, b.id)) return erroHttp(res, 403, 'Seu nível só envia o COI do dia atual.');
        if (!ID_OK.test(String(b.id || '')) || !b.dados || typeof b.dados !== 'object') return erroHttp(res, 400, 'Documento inválido.');
        await pg.q('insert into documentos (colecao, id, dados, atualizado) values ($1,$2,$3::jsonb, clock_timestamp()) on conflict (colecao, id) do update set dados = excluded.dados, atualizado = clock_timestamp()', [c, String(b.id), JSON.stringify(b.dados)]);
        return json(res, 200, { ok: true });
      }
      if (m === 'DELETE') {
        if (soEnvio && !(c === 'banco' && envioOk(c, id))) return erroHttp(res, 403, 'Seu nível não pode excluir.');
        if (!ID_OK.test(String(id || ''))) return erroHttp(res, 400, 'Documento inválido.');
        await pg.q('delete from documentos where colecao = $1 and id = $2', [c, id]);
        return json(res, 200, { ok: true });
      }
    }

    if (rota === '/api/trocar-senha' && m === 'POST') {
      const b = await lerCorpo(req);
      if (!auth.senhaConfere(String(b.atual || ''), u.senha_hash)) return erroHttp(res, 400, 'A senha atual não confere.');
      const e = auth.validarSenha(b.nova); if (e) return erroHttp(res, 400, e);
      await pg.q('update usuarios set senha_hash = $1 where id = $2', [auth.hashSenha(b.nova), u.id]);
      auth.definirCookie(res, '', true); // a senha mudou: entra de novo
      return json(res, 200, { ok: true });
    }

    if (rota === '/api/aprovacoes') {
      if (!nivel.usuarios) return erroHttp(res, 403, 'Só o administrador aprova cadastros.');
      if (m === 'GET') return json(res, 200, { niveis: Object.entries(auth.NIVEIS).map(([k, v]) => ({ nivel: k, rotulo: v.rotulo, editar: v.editar, enviar: !!v.enviar, campo: !!v.campo })), pendentes: (await pg.q("select * from usuarios where status = 'PENDENTE' order by criado_em")).map(auth.publico), recusados: (await pg.q("select * from usuarios where status = 'RECUSADO' order by decidido_em desc limit 20")).map(auth.publico) });
      if (m === 'POST') {
        const b = await lerCorpo(req), alvo = (await pg.q('select * from usuarios where id = $1', [Number(b.id)]))[0];
        if (!alvo || !['PENDENTE', 'RECUSADO'].includes(alvo.status)) return erroHttp(res, 404, 'Cadastro não encontrado ou já decidido.');
        if (b.acao === 'aprovar') {
          if (!auth.NIVEIS[b.nivel]) return erroHttp(res, 400, 'Escolha o nível de acesso.');
          await pg.q("update usuarios set status = 'ATIVO', ativo = true, nivel = $1, decidido_por = $2, decidido_em = now() where id = $3", [b.nivel, u.usuario, alvo.id]);
        } else if (b.acao === 'recusar') {
          await pg.q("update usuarios set status = 'RECUSADO', ativo = false, decidido_por = $1, decidido_em = now() where id = $2", [u.usuario, alvo.id]);
        } else return erroHttp(res, 400, 'Ação inválida.');
        return json(res, 200, { ok: true });
      }
    }

    if (rota === '/api/usuarios') {
      if (!nivel.usuarios) return erroHttp(res, 403, 'Só o administrador gerencia usuários.');
      const niveis = Object.entries(auth.NIVEIS).map(([k, v]) => ({ nivel: k, rotulo: v.rotulo, editar: v.editar, enviar: !!v.enviar, campo: !!v.campo }));
      if (m === 'GET') return json(res, 200, { niveis, usuarios: (await pg.q('select * from usuarios order by nome')).map(auth.publico) });
      if (m === 'DELETE') {
        const alvo = (await pg.q('select * from usuarios where id = $1', [Number(q.get('id'))]))[0];
        if (!alvo) return erroHttp(res, 404, 'Usuário não encontrado.');
        if (alvo.id === u.id) return erroHttp(res, 400, 'Você não pode excluir o seu próprio usuário.');
        if (alvo.nivel === 'ADMINISTRADOR' && alvo.ativo && Number((await pg.q("select count(*) as n from usuarios where nivel = 'ADMINISTRADOR' and ativo = true"))[0].n) <= 1) return erroHttp(res, 400, 'Esse é o único administrador ativo.');
        await pg.q('delete from usuarios where id = $1', [alvo.id]);
        return json(res, 200, { ok: true });
      }
      const b = await lerCorpo(req);
      const txt = v => (v == null ? '' : String(v).trim().replace(/\s+/g, ' '));
      if (m === 'POST') {
        const usuario = txt(b.usuario).toLowerCase(), nome = txt(b.nome), matricula = txt(b.matricula) || null, setor = txt(b.setor) || null;
        if (!/^[a-z0-9._-]{3,40}$/.test(usuario) || !nome || !auth.NIVEIS[b.nivel]) return erroHttp(res, 400, 'Informe usuário (3 a 40 letras, números, ponto, hífen ou _), nome e nível.');
        if (matricula && !/^\d{3,10}$/.test(matricula)) return erroHttp(res, 400, 'A matrícula deve ter só números.');
        const e = auth.validarSenha(b.senha); if (e) return erroHttp(res, 400, e);
        if ((await pg.q('select 1 from usuarios where lower(usuario) = $1 or ($2::text is not null and matricula = $2)', [usuario, matricula])).length) return erroHttp(res, 409, 'Já existe um usuário com esse login ou matrícula.');
        await pg.q("insert into usuarios (usuario, nome, senha_hash, nivel, matricula, setor, status) values ($1,$2,$3,$4,$5,$6,'ATIVO')", [usuario, nome, auth.hashSenha(b.senha), b.nivel, matricula, setor]);
        return json(res, 200, { ok: true });
      }
      if (m === 'PATCH') {
        const alvo = (await pg.q('select * from usuarios where id = $1', [Number(b.id)]))[0];
        if (!alvo) return erroHttp(res, 404, 'Usuário não encontrado.');
        const nome = b.nome != null ? txt(b.nome) : alvo.nome, niv = b.nivel != null ? b.nivel : alvo.nivel, ativo = b.ativo != null ? !!b.ativo : alvo.ativo;
        const matricula = b.matricula != null ? (txt(b.matricula) || null) : alvo.matricula, setor = b.setor != null ? (txt(b.setor) || null) : alvo.setor;
        if (!nome || !auth.NIVEIS[niv]) return erroHttp(res, 400, 'Nome ou nível inválido.');
        if (matricula && !/^\d{3,10}$/.test(matricula)) return erroHttp(res, 400, 'A matrícula deve ter só números.');
        if (alvo.id === u.id && (niv !== 'ADMINISTRADOR' || !ativo)) return erroHttp(res, 400, 'Você não pode tirar o próprio acesso de administrador.');
        if (matricula && (await pg.q('select 1 from usuarios where matricula = $1 and id <> $2', [matricula, alvo.id])).length) return erroHttp(res, 409, 'Essa matrícula já está em outro usuário.');
        /* troca do login (só o administrador chega aqui); a sessão é pelo id, então quem está logado continua logado */
        const login = b.usuario != null ? txt(b.usuario).toLowerCase() : alvo.usuario;
        if (login !== alvo.usuario) {
          if (!/^[a-z0-9._-]{3,40}$/.test(login)) return erroHttp(res, 400, 'O usuário deve ter de 3 a 40 letras, números, ponto, hífen ou _.');
          if ((await pg.q('select 1 from usuarios where lower(usuario) = $1 and id <> $2', [login, alvo.id])).length) return erroHttp(res, 409, 'Esse usuário já existe.');
        }
        let hash = alvo.senha_hash;
        if (b.senha) { const e = auth.validarSenha(b.senha); if (e) return erroHttp(res, 400, e); hash = auth.hashSenha(b.senha); }
        await pg.q("update usuarios set nome = $1, nivel = $2, ativo = $3, senha_hash = $4, matricula = $5, setor = $6, usuario = $8, status = case when $3 and status in ('PENDENTE','RECUSADO') then 'ATIVO' else status end where id = $7", [nome, niv, ativo, hash, matricula, setor, alvo.id, login]);
        return json(res, 200, { ok: true });
      }
    }
    return erroHttp(res, 404, 'Rota não encontrada.');
  } catch (e) {
    console.error('[api]', e);
    json(res, e.status || (e.pendencias ? 503 : 500), { erro: e.message, pendencias: e.pendencias });
  }
};
