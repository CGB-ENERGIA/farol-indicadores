'use strict';
/* Robô CGB: o que ele entende de cada jeito de perguntar. */
const test = require('node:test'), assert = require('node:assert'), { entender, continuar } = require('../cgb-farol');
const C = { hoje: '2026-12-27', ultima: '2026-12-23', equipes: ['MA-LGV-E001M', 'MA-STL-E001T', 'MA-STI-E003M', 'MA-BCB-E001M', 'MA-BCB-C003M'], bases: ['BACABAL', 'SANTA INES', 'BARRA DO CORDA'], siglas: { BCB: 'BACABAL', BDC: 'BARRA DO CORDA' }, coordenadores: ['PAULO SILVA', 'AFONSO COSTA'], setores: ['GSTC', 'GOMAN'], tipos: ['PLANTAO 8H', 'CORTE E RELIGACAO'] };
const e = (t, antes) => continuar(entender(t, Object.assign({ antes }, C)), antes, t);
const tem = (t, o, antes) => { const r = e(t, antes); for (const k in o) assert.deepEqual(r[k], o[k], t + ' → ' + k + ': ' + JSON.stringify(r)); };
const P = (de, ate) => ({ de, ate: ate || de });

test('equipe, com ou sem MA- e traços', () => {
  for (const t of ['Como foi a LGV-E001M dia 09/12?', 'como foi a lgv e001m dia 09/12', 'MA-LGV-E001M 09/12', 'lgve001m em 9/12/26']) tem(t, { acao: 'equipe', equipe: 'MA-LGV-E001M', periodo: P('2026-12-09') });
  tem('Por que a LGV-E001M ficou baixa dia 09/12?', { acao: 'equipe', porque: true }); tem('quais serviços a STL-E001T fez ontem', { acao: 'servicos', periodo: P('2026-12-26') });
  tem('como está a E001M', { acao: 'qual', opcoes: ['MA-LGV-E001M', 'MA-BCB-E001M'] }); tem('como está a XYZ-E009M', { acao: 'semequipe', nome: 'XYZ-E009M' }); tem('compare LGV-E001M e STL-E001T', { acao: 'comparaEquipes', equipes: ['MA-LGV-E001M', 'MA-STL-E001T'] });
});
test('indicador, agrupamento, ordem e filtro', () => {
  tem('Quais equipes estão piores na Disponibilidade este mês?', { acao: 'indicador', ind: 'disponibilidade', grupo: 'equipe', ordem: 'pior_primeiro', periodo: P('2026-12-01', '2026-12-27') });
  tem('Como está cada coordenador na UPS?', { acao: 'indicador', ind: 'ups', grupo: 'coordenador', filtros: {} }); tem('ups por base em novembro', { ind: 'ups', grupo: 'base', periodo: P('2026-11-01', '2026-11-30') });
  tem('produção de Bacabal ontem', { ind: 'producao', filtros: { base: 'BACABAL' }, periodo: P('2026-12-26') }); tem('ups do Afonso', { ind: 'ups', grupo: null, filtros: { coordenador: 'AFONSO COSTA' } });
  tem('disponibilidade BDC', { filtros: { base: 'BARRA DO CORDA' } }); tem('equipes abaixo da meta na aderência', { ind: 'aderencia', abaixo: true, grupo: 'equipe' }); tem('disponibilidade do plantão 8h', { filtros: { tipo: 'PLANTAO 8H' } });
  tem('a disponibilidade melhorou este mês?', { acao: 'comparar' }); tem('como está Bacabal', { acao: 'geral', filtros: { base: 'BACABAL' } }); tem('quem são as piores?', { acao: 'indicador', suposto: true });
});
test('datas', () => {
  const d = (t, p) => tem('ups ' + t, { periodo: p });
  d('hoje', P('2026-12-27')); d('anteontem', P('2026-12-25')); d('de 01/12 a 10/12', P('2026-12-01', '2026-12-10')); d('de 01 a 10/12', P('2026-12-01', '2026-12-10')); d('mês passado', P('2026-11-01', '2026-11-30')); d('últimos 7 dias', P('2026-12-17', '2026-12-23')); d('semana passada', P('2026-12-14', '2026-12-20'));
  d('dia 9', P('2026-12-09')); d('dia 30', P('2026-11-30')); d('5 de novembro', P('2026-11-05')); d('30/12', P('2025-12-30')); d('último dia', P('2026-12-23')); d('na sexta', P('2026-12-25')); d('fevereiro de 2026', P('2026-02-01', '2026-02-28')); d('', null);
  tem('ups 31/02', { acao: 'data' });
});
test('dúvidas do site', () => {
  tem('Como a Disponibilidade é calculada?', { acao: 'explicar', ind: 'disponibilidade' }); tem('o que é UPS', { acao: 'explicar', ind: 'ups' }); tem('o que é TME', { acao: 'explicar', ind: 'tme' }); tem('Onde eu envio as bases do SIGA?', { acao: 'como', item: 'enviar' }); tem('esqueci minha senha', { acao: 'como', item: 'senha' });
  tem('como baixo em excel', { acao: 'como', item: 'excel' }); tem('como mudo o turno da equipe', { acao: 'como', item: 'turno' }); tem('onde vejo os defeitos', { acao: 'tela' }); tem('abrir contingência', { acao: 'abrir' }); tem('qual a meta da UPS?', { acao: 'metas' }); tem('até quando tem dados', { acao: 'situacao' });
  tem('trafos reincidentes', { acao: 'trafos' }); tem('vai fechar o mês na meta?', { acao: 'naofaco' }); tem('oi', { acao: 'oi' }); tem('qual o placar do jogo', { acao: 'nada' }); tem('', { acao: 'nada' });
});
test('continuação da conversa', () => {
  const a = e('ups por base em novembro'); tem('e em dezembro?', { acao: 'indicador', ind: 'ups', grupo: 'base', periodo: P('2026-12-01', '2026-12-27') }, a); tem('e na aderência?', { ind: 'aderencia', grupo: 'base', periodo: P('2026-11-01', '2026-11-30') }, a);
  const b = e('como foi a LGV-E001M dia 09/12'); tem('e dia 10/12?', { acao: 'equipe', equipe: 'MA-LGV-E001M', periodo: P('2026-12-10') }, b); tem('e na ups?', { acao: 'equipe', equipe: 'MA-LGV-E001M', ind: 'ups', periodo: P('2026-12-09') }, b);
});

test('todos os assuntos do site têm resposta', () => {
  const P = { defeitos: ['quantos defeitos temos em tratativa?', 'defeitos por tipo', 'defeitos em Bacabal'], tempo: ['TME geral por mês', 'qual o TMD da LGV-E001M'], mix: ['OS normal em novembro', 'miscelânea técnica por base', 'quantos cortes no disjuntor'], trafos: ['trafo 1382993', 'a blindagem funcionou?', 'índice de reincidência por mês'],
    notif: ['notificações em aberto', 'débitos em dezembro'], conting: ['clientes afetados', 'prazos vencidos'], tabela: ['quantos pontos vale CR POSTE em Bacabal', 'qual o preço da religação'], cadastro: ['qual o turno da LGV-E001M', 'quantas equipes temos em Bacabal'], feriados: ['feriados de 2026'],
    gere: ['fiscalização em Pedreiras', 'quantas equipes da fiscalização não iniciaram'], jornada: ['jornada da GOMAN'], prodcgb: ['produção da GOMAN', 'projeção da produção'], ler: ['medidores fora do prazo', 'serviços da fiscalização', 'dias parados', 'quantos postes fizemos', 'avisos da conferência'] };
  for (const a in P) for (const p of P[a]) assert.strictEqual(entender(p, C).acao, a, p);
  const an = entender('dias parados da GOMAN', C);
  assert.strictEqual(e('quem vai ganhar o jogo', an).acao, 'nada');
  assert.strictEqual(e('e em novembro?', an).acao, an.acao);
  assert.deepStrictEqual(entender('cortes em 2026', C).periodo.de, '2026-01-01');
  assert.strictEqual(entender('trafo 2026111', C).periodo, null);
  assert.strictEqual(entender('notificação 5218-2026', C).periodo, null);
  assert.strictEqual(entender('qual a melhor equipe da base de Bacabal na UPS', C).grupo, 'equipe');
  for (const p of ['quem vai ganhar o jogo do Brasil', 'qual a capital da França']) assert.strictEqual(entender(p, C).acao, 'nada', p);
});
