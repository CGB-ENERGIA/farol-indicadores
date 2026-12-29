/* =========================================================
   Central de Indicadores · CGB (o robô)
   Responde perguntas sobre equipes, indicadores e o site. Gratuito: não usa IA nem serviço de fora.
   Reconhece a pergunta por palavras (entender) e responde com os mesmos dados e contas das telas (window.FAROL_CGB).
   Só lê: não grava, não envia e não mexe nos filtros. Mudou uma tela ou regra? Atualize TELAS e EXPLICA.
   ========================================================= */
(function () {
  'use strict';
  const nk = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

  /* ---------- entender a pergunta (sem tela: testado em test/cgb.test.js) ---------- */
  const MESES = ['JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'], SEMANA = ['DOMINGO', 'SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO'];
  const mais = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), fimMes = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).toISOString().slice(0, 10);
  const mesMenos = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 - n, 1)).toISOString().slice(0, 7), menor = (a, b) => a < b ? a : b;
  /* período escrito na pergunta; null = não falou de data; { erro } = data que não existe */
  function lerPeriodo(t, hoje, ultima) {
    const p = (de, ate) => ({ de, ate: ate || de }), z = n => String(n).padStart(2, '0');
    const data = (d, m, a) => { const ano = a ? (String(a).length === 2 ? '20' + a : a) : hoje.slice(0, 4); let x = ano + '-' + z(m) + '-' + z(d); if (!a && x > hoje) x = (+ano - 1) + x.slice(4); return new Date(x + 'T12:00:00Z').toJSON() && new Date(x + 'T12:00:00Z').toISOString().slice(0, 10) === x ? x : null; };
    const par = (a, b) => a && b ? (a <= b ? p(a, b) : p(b, a)) : { erro: 1 }, DM = '(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{4}|\\d{2}))?';
    let m;
    if (m = t.match(new RegExp(DM + ' (?:A|ATE|E) (?:O DIA )?' + DM))) return par(data(m[1], m[2], m[3] || m[6]), data(m[4], m[5], m[6]));
    if (m = t.match(new RegExp('(?:DE|DO DIA|ENTRE|DIAS?) (\\d{1,2}) (?:A|ATE|E) ' + DM))) return par(data(m[1], m[3], m[4]), data(m[2], m[3], m[4]));
    if (m = t.match(new RegExp(DM))) { const d = data(m[1], m[2], m[3]); return d ? p(d) : { erro: 1 }; }
    if (/\bANTEONTEM\b/.test(t)) return p(mais(hoje, -2));
    if (/\bONTEM\b/.test(t)) return p(mais(hoje, -1));
    if (/\bHOJE\b/.test(t)) return p(hoje);
    if (/\bULTIMO DIA\b/.test(t) && ultima) return p(ultima);
    if (m = t.match(/\bULTIM[OA]S (\d{1,3}) DIAS\b/)) { const f = ultima || hoje; return p(mais(f, 1 - Math.max(1, +m[1])), f); }
    const seg = d => mais(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
    if (/\bSEMANA (PASSADA|ANTERIOR)\b/.test(t)) { const s = seg(hoje); return p(mais(s, -7), mais(s, -1)); }
    if (/\b(ESTA|ESSA|NESTA|NESSA|DA) SEMANA\b/.test(t)) return p(seg(hoje), hoje);
    if (/\bMES (PASSADO|ANTERIOR)\b/.test(t)) { const x = mesMenos(hoje.slice(0, 7), 1); return p(x + '-01', fimMes(x)); }
    const mi = MESES.findIndex(x => new RegExp('\\b' + x + '\\b').test(t));
    if (mi >= 0) {
      const a = t.match(new RegExp(MESES[mi] + '(?: DE)?(?: |\\/)(20\\d\\d)')); let x = (a ? a[1] : hoje.slice(0, 4)) + '-' + z(mi + 1); if (!a && x > hoje.slice(0, 7)) x = (+x.slice(0, 4) - 1) + x.slice(4);
      const d = t.match(new RegExp('(\\d{1,2})(?: A (\\d{1,2}))? DE ' + MESES[mi])); if (d) return par(data(d[1], mi + 1, x.slice(0, 4)), data(d[2] || d[1], mi + 1, x.slice(0, 4)));
      return p(x + '-01', menor(fimMes(x), hoje));
    }
    if (/\b(ESTE|ESSE|NESTE|NESSE|DO|NO) MES\b|\bMES ATUAL\b/.test(t)) return p(hoje.slice(0, 7) + '-01', hoje);
    if (/\bANO (PASSADO|ANTERIOR)\b/.test(t)) { const a = +hoje.slice(0, 4) - 1; return p(a + '-01-01', a + '-12-31'); }
    if (/\b(ESTE|ESSE|NESTE|NESSE|DO|NO) ANO\b|\bANO (ATUAL|TODO|INTEIRO)\b/.test(t)) return p(hoje.slice(0, 4) + '-01-01', hoje);
    if ((m = t.match(/(?:^|[^\d\/-])(20[2-4]\d)(?![\d\/-])/)) && m[1] <= hoje.slice(0, 4)) return p(m[1] + '-01-01', menor(m[1] + '-12-31', hoje));
    if (m = t.match(/\bDIA (\d{1,2})\b/)) { let x = hoje.slice(0, 7); if (z(m[1]) > hoje.slice(8)) x = mesMenos(x, 1); const d = data(m[1], x.slice(5), x.slice(0, 4)); return d ? p(d) : { erro: 1 }; }
    const s = SEMANA.findIndex(x => new RegExp('\\b' + x + '(?:[- ]FEIRA)?\\b').test(t)); if (s >= 0) { for (let i = 1; i <= 7; i++) { const d = mais(hoje, -i); if (new Date(d + 'T12:00:00Z').getUTCDay() === s) return p(d); } }
    return null;
  }
  const so = s => s.replace(/[^A-Z0-9]/g, '');
  /* prefixos citados, mesmo sem o MA- ou sem os traços */
  function lerEquipes(t, lista) {
    const T = t.replace(/[^A-Z0-9 ]/g, ' ').split(' ').filter(Boolean), C = lista.map(r => { const p = nk(r).split(/[^A-Z0-9]+/); return [so(nk(r)), r, p.map((x, i) => p.slice(i).join(''))]; }) /* inteiro e finais: MALGVE001M, LGVE001M, E001M */, usado = [], achou = [], duvida = [], falta = [];
    for (let n = 4; n >= 1; n--) for (let i = 0; i + n <= T.length; i++) {
      if (T.slice(i, i + n).some((x, k) => usado[i + k])) continue; const s = T.slice(i, i + n).join(''); if (s.length < 4 || !/[A-Z]/.test(s) || !/\d/.test(T[i + n - 1])) continue;
      const ex = C.filter(c => c[0] === s), L = ex.length ? ex : C.filter(c => c[2].includes(s)); if (!L.length) continue;
      for (let k = 0; k < n; k++) usado[i + k] = 1; if (L.length === 1) { if (!achou.includes(L[0][1])) achou.push(L[0][1]); } else duvida.push({ nome: T.slice(i, i + n).join('-'), opcoes: L.map(c => c[1]) });
    }
    T.forEach((x, i) => { if (!usado[i] && /^[A-Z]\d{3}[A-Z]?$/.test(x)) { falta.push((i && /^[A-Z]{3}$/.test(T[i - 1]) ? T[i - 1] + '-' : '') + x); usado[i] = 1; } });
    return { achou, duvida, falta, resto: T.filter((x, i) => !usado[i]).join(' ') };
  }
  const IND = [['ups', /\bUPS\b|\bCLASSES? [ABCD]\b/], ['producao', /\bPRODUCAO\b|\bPRODUZI\w*|\bFATUR\w+|\bREAIS\b|R\$/], ['aderencia', /\bADERENCIA\b|\bCHECK ?LIST\b|\bESCALA\b/], ['inicio', /\bINICIO\b|\bINICIA\w*|\bCOMECA\w*|\bCOMECOU\b|\bPRIMEIRA ATIVIDADE\b/], ['disponibilidade', /\bDISP\b|\bDISPONIB\w*|\bTURNO REAL\b/]];
  const GRUPO = [['coordenador', /\bCOORDENADOR(ES|A|AS)?\b/], ['base', /\bBASES?\b|\bCIDADES?\b/], ['setor', /\bSETOR(ES)?\b/], ['tipo', /\bTIPOS?\b|\bESTRUTURAS?\b/], ['dia', /\b(POR|CADA|A CADA) DIA\b|\bDIA A DIA\b|\bDIARIO\b|\b(PIOR|MELHOR)(ES)? DIAS?\b/], ['mes', /\b(POR|CADA) MES\b|\bMES A MES\b|\bMENSAL\b|\bEVOLUCAO\b/], ['equipe', /\bEQUIPES?\b|\bPREFIXOS?\b|\bQUEM\b|\bRANKING\b/]];
  /* assuntos fora dos cinco indicadores: [nome, palavras, resposta, tela]. O primeiro que combina ganha; resposta 'ler' = lê a tela */
  const ASSUNTOS = [
    ['pontos', /\bPONTOS?\b.*\b(VALE|VALEM|UPS|CLASSE)\b|\b(QUANTOS?|TABELA DE) PONTOS?\b|\bPONTUACAO\b/, 'tabela'], ['precos', /\bPRECOS?\b|\bQUANTO (CUSTA|VALE|PAGA)\b/, 'tabela'],
    ['notificacoes', /\bNOTIFICACAO\b|\bNOTIFICACOES\b|\bSAMS\b|\bDEBITOS\b|\bNOTAS? DE DEBITO\b/, 'notif'],
    ['medidores', /\bMEDIDOR(ES)?\b(?! DE LOCAL)|\bLABORATORIO\b|\bPRESOS? EM NOTA\b|\bFUNCAO MEDICAO\b/, 'ler', t => /\bPRESOS?\b/.test(t) ? 'fm-presos' : /\bDEVOL\w+|\bLABORATORIO\b|\bTRIAGEM\b/.test(t) ? 'fm-devol' : 'fm-medidores'],
    ['tempos', /\bTME\b|\bTMD\b|\bTEMPO MEDIO\b|\bTEMPO DE (EXECUCAO|DESLOCAMENTO|ATENDIMENTO)\b/, 'tempo'],
    ['corte', /\b(TIPOS?|LOCAL|LOCAIS|QUANTIDADE) DE CORTES?\b|\bQUANTOS CORTES\b|\bCORTES (NO|EM|DE|DA|DO|POR|FORAM|NA)\b|^CORTES\b/, 'mix'], ['mistec', /\bMISCELANEAS?\b|\bMISTEC\b/, 'mix'], ['normal', /\bOS NORMA(L|IS)\b/, 'mix'], ['normal', /\bMIX\b/, 'mix'],
    ['cadastroBlindagem', /\bCADASTR\w+ (DE )?BLINDAG\w+|\bBLINDAG\w+ CADASTRAD\w+/, 'ler', () => 'rei-consulta'], ['trafos', /\bTRAFOS?\b|\bTRANSFORMADOR(ES)?\b|\bBLINDA\w+|\bREINCID\w+/, 'trafos'],
    ['defeitos', /\bDEFEITOS?\b|\bSISCO\b/, 'defeitos'], ['causas', /\bCAUSAS?\b|\bASSISTENCIA (NR|SP)\b/, 'ler', () => 'mix-causa'],
    ['prazos', /\bPRAZOS?\b|\bVENCE(M)? HOJE\b/, 'conting'], ['contingencia', /\bCONTINGENCIA\b|\bCLIENTES AFETADOS\b|\bACIMA DE 24\b/, 'conting'],
    ['calendario', /\bCALENDARIO\b|\bQUEM (TRABALHA|FOLGA|ESTA DE FOLGA)\b|\bDE FOLGA\b|\bEQUIPES TRABALHAM\b/, 'ler', () => 'esc-equipes'],
    ['producaocgb', /\bDIAS PARADOS\b|\bPARARAM\b|\bPARADAS POR DIA\b|\bVOLUMETRIA\b|\bPOSTES?\b|\bCABOS?\b|\bRAIO ?-?X\b|\bPRECISA POR DIA\b|\bPROJE(CAO|TAD\w)\b|\bSPOT\b|\bMEPE\b|\bPRODUCAO\b.*\b(CGB|GOMAN|GERE|FISCALIZACAO|CONSTRUCAO|PODA|LINHA VIVA|MANUTENCAO)\b|\b(CGB|GOMAN|CONSTRUCAO|PODA|LINHA VIVA)\b.*\b(PRODUCAO|PRODUZI\w+|META)\b/, 'prodcgb', t => /\bPARAD|\bPARARAM\b/.test(t) ? 'prod-goman-par' : /\bVOLUMETRIA|\bPOSTE|\bCABO/.test(t) ? 'prod-goman-sv' : /\bRAIO/.test(t) ? 'prod-goman-rx' : /\bPRECISA POR DIA\b/.test(t) ? 'prod-goman-rt' : /\bEQUIPES?\b/.test(t) ? 'prod-goman-eq' : /\bAREAS?\b/.test(t) ? 'prod-goman-res' : 'prod-goman'],
    ['jornada', /\bJORNADA\b|\bEXECUCAO\b.*\b(TURNO|GOMAN|MEDIA)\b|\bTURNOS? SEM (NENHUM )?SERVICO\b|\b(INICIO|INICIA\w*|COMECA\w*)\b.*\bGOMAN\b|\bGOMAN\b.*\b(INICIO|INICIA\w*|COMECA\w*|ATRAS\w+)\b/, 'jornada', () => 'gom-jornada'],
    ['gere', /\bFISCALIZAC\w+|\bPRE ?-?INSPEC\w+|\bGERE\b|\bKAIZEN\b|\bAPROVEITAMENTO\b|\bINDISPONIBILIDADES?\b|\bEQUIPES EM CAMPO\b|\bSERVICOS? MANUA\w+|\bFALTAS?\b/, 'gere', t => /\bVALOR(ES)?\b|\bREAIS\b|\bSERVICOS?\b|\bPRE ?-?INSPEC/.test(t) ? 'gere-sv' : 'gere'],
    ['conferencia', /\bCONFERENCIA\b|\bAVISOS?\b|\bPREFIXOS? NOVOS?\b|\bRELATORIOS? FALTANDO\b|\bSEM NENHUMA ATIVIDADE\b|\bSEM ATIVIDADE\b|\bSEM CADASTRO\b/, 'ler', () => 'conferencia'],
    ['feriados', /\bFERIADOS?\b/, 'feriados'], ['deslocamento', /\bDISTANCIA\b|\bDESLOCAMENTO\b|\bQUILOMETR\w+|\bKM\b/, 'ler', () => 'ini-painel'], ['envios', /\bDIAS RECEBIDOS\b|\bQUEM ENVIOU\b|\bBASES? ENVIADAS?\b/, 'ler', () => 'atualizar'], ['quadrante', /\bQUADRANTE\b|\bFATURAMENTO X UPS\b/, 'ler', () => 'ups-painel'], ['mapa', /\bMAPA DAS BASES\b|\bSAUDE DOS INDICADORES\b|\bRESUMO (GERAL|DOS INDICADORES)\b|\bVISAO GERAL\b/, 'ler', () => 'inicio']
  ];
  /* volumetria, dias parados e serviços da Fiscalização: a tela já traz pronto, então o robô lê a tela */
  const acaoDe = (a, t) => /^(gere-sv|prod-goman-(par|sv))$/.test((a[3] && a[3](t)) || '') ? 'ler' : a[2];
  const EXPLICAVEL = ['disponibilidade', 'ups', 'producao', 'aderencia', 'inicio', 'tme', 'interjornada', 'defeitos', 'trafos', 'notificacoes', 'normal', 'mistec', 'corte', 'tempos', 'pontos', 'precos', 'contingencia', 'prazos'];
  const COMO = [['enviar', /\bENVI(O|A|AR|O AS|AMOS)\b|\bSUBIR\b|\bSUBO\b|\bIMPORT|\bCARREGAR\b|\bATUALIZ(O|AR)\b/], ['senha', /\bSENHA\b|\bLOGIN\b|\bACESSO\b|\bUSUARIO\b/], ['excel', /\bEXCEL\b|\bBAIX(O|AR)\b|\bEXPORT|\bPLANILHA\b/], ['print', /\bPRINT\b|\bIMAGEM\b|\bWHATS/], ['filtro', /\bFILTR/], ['tema', /\bMODO (ESCURO|CLARO)\b|\bTEMA\b/], ['turno', /\b(MUD|ALTER|TROC|CORRIG|CADASTR|EDIT)\w*\b.*\b(TURNO|HORARIO|PREFIXO|EQUIPE|COORDENADOR|ESCALA|FERIADO|FOLGA|METAS?)\b/], ['errado', /\bNUMERO (ERRADO|ESTRANHO)|\b(TA|ESTA|PARECE) ERRAD/], ['parcial', /\bPARCIAL\b/]];
  const frase = (t, L) => L.filter(Boolean).slice().sort((a, b) => b.length - a.length).find(x => (' ' + t + ' ').includes(' ' + nk(x).replace(/[^A-Z0-9]+/g, ' ').trim() + ' ')) || null;
  /* c: { hoje, ultima, equipes, bases, siglas, coordenadores, setores, tipos, antes } → { acao, ... } */
  function entender(texto, c) {
    const bruto = nk(texto), t = bruto.replace(/[^A-Z0-9$\/ -]/g, ' ').replace(/\s+/g, ' ').trim(), E = lerEquipes(t, c.equipes || []); let r = ' ' + E.resto + ' ';
    let grupo; const ind = (IND.find(x => x[1].test(t)) || [])[0] || null, per = lerPeriodo(t, c.hoje, c.ultima), F = {}; grupo = (GRUPO.find(x => x[1].test(r)) || [])[0] || null;
    const tira = x => { r = r.replace(' ' + nk(x).replace(/[^A-Z0-9]+/g, ' ').trim() + ' ', ' '); };
    F.base = frase(r, c.bases || []); if (F.base) tira(F.base); else { const s = Object.keys(c.siglas || {}).find(s => !['UPS', 'DIA', 'MES', 'COM', 'POR'].includes(s) && r.includes(' ' + s + ' ')); if (s) { F.base = c.siglas[s]; tira(s); } }
    F.tipo = frase(r, c.tipos || []); if (F.tipo) tira(F.tipo); F.setor = frase(r, c.setores || []); if (F.setor) tira(F.setor);
    const nomes = c.coordenadores || [], P = r.split(' ').filter(x => x.length > 3); F.coordenador = frase(r, nomes); if (!F.coordenador) { const L = nomes.filter(n => P.includes(nk(n).split(' ')[0])); if (L.length === 1) F.coordenador = L[0]; else if (L.length > 1) return { acao: 'qual', nome: nk(L[0]).split(' ')[0], opcoes: L, texto }; }
    for (const k in F) if (!F[k]) delete F[k];
    if (F.base && grupo === 'base' && /\bEQUIPES?\b|\bPREFIXOS?\b/.test(t)) grupo = 'equipe';
    const temF = Object.keys(F).length > 0, ass = ASSUNTOS.find(x => x[1].test(t)), ordem = /\bEXCEL\b|\bPLANILHA\b|\b(COMO|EU) BAIXO\b/.test(t) ? null : /\bPIOR|\bMENOR|\bBAIX[AO]S?\b|\bRUIM|\bRUINS|\bATRASAD/.test(t) ? 'pior_primeiro' : /\bMELHOR|\bMAIOR|\bTOP\b|\bDESTAQUE/.test(t) ? 'melhor_primeiro' : null, abaixo = /\bABAIXO\b|\bNAO (BATE|ATING|ATEND)|\bFORA DA META\b|\bCOBRAR\b/.test(t);
    const base = { t, equipes: E.achou, ind, periodo: per, grupo, filtros: F, ordem, abaixo };
    if (!t) return { acao: 'nada' };
    if (per && per.erro) return { acao: 'data' };
    if (/^(OI|OLA|BOM DIA|BOA TARDE|BOA NOITE|E AI|OPA)\b/.test(t) && t.split(' ').length <= 4 && !ind && !E.achou.length) return { acao: 'oi' };
    if (/^(OBRIGAD|VALEU|BLZ|BELEZA|OK\b)/.test(t) && t.split(' ').length <= 3) return { acao: 'valeu' };
    if (/\bAJUDA\b|\bO QUE VOCE (FAZ|SABE)|\bO QUE VC (FAZ|SABE)|\bQUEM E VOCE|\bCOMO TE USO/.test(t)) return { acao: 'ajuda' };
    if (/\bPREVISAO\b|\bVAI FECHAR\b|\bSUGIR|\bSUGEST|\bRECOMEND/.test(t)) return { acao: 'naofaco' };
    if (E.falta.length && !(ass && ass[0] === 'medidores')) return { acao: 'semequipe', nome: E.falta[0] };
    if (E.duvida.length && !(ass && ass[0] === 'medidores')) return { acao: 'qual', nome: E.duvida[0].nome, opcoes: E.duvida[0].opcoes, texto };
    if (/^(ABR[AEI]\w*|VA PARA|VAI PARA|IR PARA|ME LEV\w+|MOSTR\w+ A TELA)\b/.test(t)) return { acao: 'abrir', busca: t.replace(/^(ABR\w+|VA PARA|VAI PARA|IR PARA|ME LEV\w+|MOSTR\w+ A TELA)/, '').trim() };
    if (/\bATE QUANDO\b|\bDADOS ATE\b|\bULTIMA ATUALIZACAO\b|\bATUALIZADO\b|\bQUANDO ATUALIZOU\b/.test(t)) return { acao: 'situacao' };
    if (/\bCALCUL|\bCONTA (E|DA|DO)\b|\bFORMULA\b|\bO QUE (E|SIGNIFICA|QUER DIZER)\b|\bSIGNIFICA\b|\bCOMO FUNCIONA\b|\bREGRAS?\b|\bCOMO E FEIT/.test(t)) { const x = /\bTME\b|\bTMD\b/.test(t) ? 'tme' : /\bINTERJORNADA\b/.test(t) ? 'interjornada' : ass ? ass[0] : ind; if (x && EXPLICAVEL.includes(x)) return { acao: 'explicar', ind: x }; }
    if (/\b(QUAL|QUAIS|QUANTO)\b.*\bMETAS?\b/.test(t) && !abaixo && !temF && !per) return { acao: 'metas' };
    const como = !per && !ordem && !abaixo && COMO.find(x => x[1].test(t)); if (como && (/\bCOMO\b|\bONDE\b|\bQUEM\b|\bPRECISO\b|\bQUERO\b|\bESQUECI\b/.test(t) || ['errado', 'parcial', 'senha'].includes(como[0]))) return { acao: 'como', item: como[0] };
    if (/\bONDE (FICA|VEJO|ACHO|ESTA|TEM|ENCONTRO|CONSULTO)\b|\bCADE\b|\bQUAL TELA\b/.test(t)) return { acao: 'tela', busca: t.replace(/\b(ONDE|FICA|VEJO|ACHO|ESTA|TEM|ENCONTRO|CONSULTO|CADE|QUAL|TELA|EU|OS|AS|O|A|DE|DA|DO)\b/g, ' ').replace(/\s+/g, ' ').trim() };
    const qt = /\bQUANT[AO]S (SAO )?(AS )?(EQUIPES|PREFIXOS)\b/.test(t), li = /\b(LIST\w*|QUAIS)( SAO)?( TODAS)?( AS)? (EQUIPES|PREFIXOS)\b/.test(t);
    if (ass && !(E.achou.length && /^(calendario|feriados)$/.test(ass[0]) && /\bTURNO\b/.test(t))) return Object.assign(base, { acao: acaoDe(ass, t), assunto: ass[0], tela: ass[3] && ass[3](t), equipe: E.achou[0] });
    if (E.achou.length === 1 && !per && !ind && /\bTURNO\b|\bHORARIO\b|\bCOORDENADOR\w*|\bCADASTRO\b|\bQUAL (E )?(A |O )?(BASE|TIPO|SETOR|ESTRUTURA)\b|\bDE (QUEM|QUE BASE)\b/.test(t)) return Object.assign(base, { acao: 'cadastro', equipe: E.achou[0] });
    if (E.achou.length) return Object.assign(base, { acao: E.achou.length > 1 ? 'comparaEquipes' : /\bSERVICOS?\b|\bATIVIDADES\b|\bO QUE\b.*\bFEZ\b|\bATENDEU\b|\bNOTAS\b/.test(t) && !ind ? 'servicos' : 'equipe', equipe: E.achou[0], equipes: E.achou, porque: /\bPOR ?QUE\b|\bMOTIVO\b/.test(t) });
    if ((qt || li) && !ind && !ordem && !abaixo && !per) return Object.assign(base, { acao: 'cadastro', lista: li });
    if (ind) return Object.assign(base, { acao: /\bCOMPAR|\bCAIU\b|\bSUBIU\b|\bMELHOROU\b|\bPIOROU\b|\bAUMENTOU\b|\bDIMINUIU\b/.test(t) ? 'comparar' : 'indicador' });
    /* continuação: "e ontem?", "e em Bacabal?", "e as piores?" */
    const a = c.antes; if (a && (per || temF || (grupo || ordem) && /^E\b|\bPOR\b|\bCADA\b|\bEQUIPES?\b|\bBASES?\b|\bPIOR|\bMELHOR|\bMAIOR|\bMENOR|\bMAIS\b|\bMENOS\b|\bRANKING\b/.test(t)) && t.split(' ').length <= 6 && (/^E\b/.test(t) || !/\bEQUIPES?\b.*\bBASE\b/.test(t))) { if (a.acao === 'indicador' || a.acao === 'comparar') return Object.assign({}, a, { periodo: per || a.periodo, filtros: Object.assign({}, a.filtros, F), grupo: grupo || a.grupo, ordem: ordem || a.ordem }); if (['defeitos', 'tempo', 'mix', 'trafos', 'notif', 'conting', 'ler', 'gere', 'jornada', 'prodcgb', 'feriados'].includes(a.acao)) return Object.assign({}, a, { t: a.t + ' ' + t, periodo: per || a.periodo, filtros: Object.assign({}, a.filtros, F), grupo: grupo || a.grupo, ordem: ordem || a.ordem }); if (per && (a.acao === 'equipe' || a.acao === 'servicos' || a.acao === 'comparaEquipes')) return Object.assign({}, a, { periodo: per }); }
    if (abaixo || (ordem || grupo) && /\bEQUIPES?\b|\bPREFIXOS?\b|\bBASES?\b|\bCOORDENADOR|\bSETOR|\bTIPOS?\b|\bDIAS?\b|\bMES(ES)?\b|\bRANKING\b|\bMETAS?\b|\b(PIORES|MELHORES)\b/.test(t)) return Object.assign(base, { acao: 'indicador', ind: 'disponibilidade', suposto: true });
    if (temF || per) return Object.assign(base, { acao: 'geral' });
    return { acao: 'nada', t, filtros: F, equipes: [], periodo: per };
  }
  /* "e na UPS?" depois de falar de uma equipe ou de uma base: mantém o assunto e troca o indicador */
  function continuar(q, a, texto) {
    const t = nk(texto); if (!a || !/^E\b/.test(t) || q.acao !== 'indicador') return q;
    if (a.equipe && (a.acao === 'equipe' || a.acao === 'servicos')) return Object.assign({}, a, { ind: q.ind, periodo: q.periodo || a.periodo, porque: false, acao: 'equipe' });
    return Object.assign({}, q, { periodo: q.periodo || a.periodo, filtros: Object.keys(q.filtros).length ? q.filtros : a.filtros || {}, grupo: q.grupo || a.grupo, ordem: q.ordem || a.ordem, abaixo: q.abaixo || a.abaixo });
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { entender, continuar, lerPeriodo, lerEquipes, mesMenos }; return; }

  const D = window.FAROL_CGB, X = window.FAROL_EXT; if (!D || !X) return;
  const esc = X.esc, br = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const sem = d => DS[new Date(d + 'T12:00:00Z').getUTCDay()], hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const r1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10, pc = v => v == null || !isFinite(v) ? null : r1(v * 100), hm = m => m == null ? null : D.hhmm(((m % 1440) + 1440) % 1440);
  const erro = t => { throw Object.assign(new Error(t), { consulta: true }); };
  const dataOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z'));
  const uni = L => [...new Set(L.filter(Boolean))].sort();

  /* ---------- consultas ---------- */
  function siglas() { const m = { BDC: 'BARRA DO CORDA' }; for (const l of (D.ups() || {}).linhas || []) if (l.sigla && l.base) m[l.sigla] = nk(l.base); return m; }
  const FONTE = {
    disponibilidade: () => D.resumo().map(r => ({ rec: r.rec, data: r.data, base: r.base, o: r })),
    ups: () => ((D.ups() || {}).linhas || []).map(l => ({ rec: l.rec, data: l.data, base: l.base || l.sigla, coord: l.coord, o: l })),
    aderencia: () => ((D.ader() || {}).linhas || []).map(l => ({ rec: l.rec, data: l.data, base: l.base, o: l })),
    inicio: () => ((D.ini() || {}).linhas || []).map(l => ({ rec: l.rec, data: l.data, base: l.base, o: l }))
  };
  const CONTA = {
    disponibilidade: L => { const s = D.soma(L.map(x => x.o)); return { percentual: pc(s.pct), horas_reais: r1(s.real / 60), horas_previstas: r1(s.prev / 60) }; },
    ups: L => { const s = D.upsStats(L.map(x => x.o)), c = { A: 0, B: 0, C: 0, D: 0 }; for (const t of s.teams) c[t.classe]++; const n = s.teams.length; return { percentual: pc(s.pct), ups: r1(s.ups), meta: r1(s.meta), equipes_por_classe: c, indice_A_mais_B: n ? pc((c.A + c.B) / n) : null }; },
    aderencia: L => { const s = D.aderStats(L.map(x => x.o)); return { percentual: pc(s.pct), turnos_no_horario: s.ade, turnos: s.tot, sem_checklist: s.aus, atraso_medio_min: s.atraso }; },
    inicio: L => { const n = L.length, M = D.metas(), t = L.reduce((s, x) => s + x.o.t, 0), q = f => pc(L.filter(x => f(x.o.t)).length / n); return n ? { media: hm(Math.floor(t / n)), turnos: n, ate_verde: q(v => v <= M.iniOk), depois_do_amarelo: q(v => v > M.iniAt) } : { media: null, turnos: 0 }; },
    producao: L => { const real = L.reduce((s, x) => s + x.o.real, 0), meta = L.reduce((s, x) => s + x.o.meta, 0), cm = L.filter(x => x.o.meta > 0); return { percentual: meta ? pc(real / meta) : null, realizado_reais: Math.round(real * 100) / 100, meta_reais: Math.round(meta * 100) / 100, servicos: L.reduce((s, x) => s + x.o.n, 0), equipes_na_meta: cm.filter(x => x.o.real >= x.o.meta).length, equipes_com_meta: cm.length }; }
  };
  function periodo(a) { if (!dataOk(a.de) || !dataOk(a.ate)) erro('Data inválida. Use AAAA-MM-DD.'); if (a.de > a.ate) erro('A data inicial é depois da final.'); }
  function filtro(a) {
    const sg = siglas(), nb = v => sg[nk(v)] || nk(v), fb = a.base && nb(a.base), fs = a.setor && nk(a.setor), ft = a.tipo && nk(a.tipo), fc = a.coordenador && nk(a.coordenador), fe = a.equipe && nk(a.equipe).replace(/ /g, '');
    return x => !D.naoCgb(x.rec) && (!fe || nk(x.rec).replace(/ /g, '').includes(fe)) && (!fb || nb(x.base) === fb) && (!fs || nk(D.ger(x.rec)) === fs) && (!ft || nk(D.tipo(x.rec, x.data)) === ft) && (!fc || nk(x.coord || D.coord(x.rec)).includes(fc));
  }
  const semAcento = (x, sg) => sg[nk(x)] || nk(x) || '(sem base)';
  function consultar(a) {
    periodo(a); const ok = filtro(a), sg = siglas(), I = a.indicador, G = a.agrupar_por;
    let L, dias;
    if (I === 'producao') {
      const P = D.prod(); if (!P) erro('A Produção do dia ainda está carregando. Tente de novo em instantes.');
      dias = P.ds.filter(d => d >= a.de && d <= a.ate); if (!dias.length) erro('Sem produção nesse período. Há dados de ' + P.ds[0] + ' a ' + P.ult + '.');
      const linhas = ds => D.prodDias(ds).map(o => ({ rec: o.pre, data: ds[ds.length - 1], base: o.base, o })).filter(ok);
      L = linhas(dias);
      if (G === 'dia' || G === 'mes') { const g = {}; for (const d of dias) (g[G === 'dia' ? d : d.slice(0, 7)] = g[G === 'dia' ? d : d.slice(0, 7)] || []).push(d); return monta(a, I, L, Object.entries(g).map(([k, ds]) => [k, linhas(ds)]), dias); }
    } else {
      if (!FONTE[I]) erro('Indicador desconhecido.');
      L = FONTE[I]().filter(x => x.data >= a.de && x.data <= a.ate && ok(x)); dias = uni(L.map(x => x.data));
    }
    if (!L.length) erro('Não achei registro com esse período e esses filtros.');
    const ch = { base: x => semAcento(x.base, sg), setor: x => D.ger(x.rec) || '(sem setor)', tipo: x => D.tipo(x.rec, x.data) || '(sem tipo)', coordenador: x => x.coord || D.coord(x.rec), equipe: x => x.rec, dia: x => x.data, mes: x => x.data.slice(0, 7) }[G], g = {};
    if (ch) for (const x of L) { const k = ch(x); (g[k] = g[k] || []).push(x); }
    return monta(a, I, L, Object.entries(g), dias);
  }
  function monta(a, I, L, grupos, dias) {
    const C = CONTA[I], T = grupos.map(([k, l]) => Object.assign({ item: k }, a.agrupar_por !== 'equipe' ? { equipes: new Set(l.map(x => x.rec)).size } : {}, C(l)));
    const crono = a.agrupar_por === 'dia' || a.agrupar_por === 'mes', o = a.ordem || (crono ? 'nome' : 'pior_primeiro'), v = x => I === 'inicio' ? (x.media == null ? null : -(+x.media.slice(0, 2) * 60 + +x.media.slice(3))) : x.percentual;
    for (let i = T.length - 1; i >= 0; i--) if (T[i].item === '(sem base)' && v(T[i]) == null) T.splice(i, 1);
    T.sort((x, y) => { if (o === 'nome') return x.item < y.item ? -1 : 1; const p = v(x), q = v(y); if (p == null || q == null) return (p == null) - (q == null); return o === 'melhor_primeiro' ? q - p : p - q; });
    const lim = Math.max(1, Math.min(999, a.limite || 30)), u = dias[dias.length - 1], cp = u ? D.corte(u) : ''; /* o SIGA é o mesmo para todos: dia aberto num indicador está aberto nos outros */
    return { indicador: I, primeiro_dia_com_dado: dias[0], ultimo_dia_com_dado: u, dias_com_dado: dias.length, ultimo_dia_parcial: cp ? 'sim, até ' + cp : (u === hoje() ? 'sim, o dia ainda está aberto' : 'não'), equipes: new Set(L.map(x => x.rec)).size, total: C(L), itens: T.slice(0, lim), itens_fora_da_lista: Math.max(0, T.length - lim) };
  }
  const equipes = () => uni([].concat(D.resumo().map(r => r.rec), ((D.ups() || {}).cadastros || []).map(c => c.rec), ((D.prodCfg() || {}).prefixos || []).map(p => p[0]))).filter(r => !D.naoCgb(r));
  function acha(nome) {
    const q = nk(nome).replace(/[ ]/g, ''), T = equipes();
    const ex = T.find(r => nk(r) === q); if (ex) return ex;
    const L = T.filter(r => nk(r).replace(/-/g, '').includes(q.replace(/-/g, '')));
    if (L.length === 1) return L[0];
    erro(L.length ? 'Mais de uma equipe com esse nome: ' + L.slice(0, 20).join(', ') + (L.length > 20 ? ' e outras ' + (L.length - 20) : '') + '.' : 'Não existe equipe com o nome ' + nome + '.');
  }
  function ficha(a) {
    periodo(a); if ((Date.parse(a.ate) - Date.parse(a.de)) / 864e5 > 30) erro('A ficha aceita até 31 dias. Para mais tempo, pergunte por mês.');
    const rec = acha(a.equipe), p = D.pref(rec, a.ate) || {}, no = x => x.data >= a.de && x.data <= a.ate && x.rec === rec, dia = {}, de = d => dia[d] = dia[d] || { data: d, semana: sem(d) };
    const tot = {}, tira = o => { for (const k in o) if (o[k] == null || o[k] === '') delete o[k]; return o; };
    for (const I of ['disponibilidade', 'ups', 'aderencia', 'inicio']) {
      const L = FONTE[I]().filter(no); if (!L.length) continue; tot[I] = CONTA[I](L);
      for (const { data, o } of L) {
        if (I === 'disponibilidade') de(data).disponibilidade = tira({ percentual: o.prev ? pc(o.real / o.prev) : null, inicio: hm(o.ini), fim: hm(o.fim), turno_previsto: o.ti != null && o.tf != null ? hm(o.ti) + ' às ' + hm(o.tf) : null, deslocado_pela_interjornada_min: o.desl || null, minutos: { ini: o.ini, fim: o.fim, ti: o.ti, tf: o.tf }, horas_reais: r1(o.real / 60), horas_previstas: r1(o.prev / 60), horas_em_campo: o.ativo ? r1(o.disp / 60) : null, horas_dentro_do_turno: o.dentro == null ? null : r1(o.dentro / 60), almoco_min: o.alm || null, indisponibilidade_min: o.ind || null, feriado_ou_folga: o.feriado, sem_atividade_no_siga: o.ativo ? null : true, retirado_da_conta_pelo_administrador: o.exp ? true : null, parcial: o.parcial || null });
        if (I === 'ups') de(data).ups = tira({ feita: r1(o.ups), meta: r1(o.meta), sem_producao_no_arquivo: o.temUps ? null : true });
        if (I === 'aderencia') de(data).aderencia = tira({ situacao: o.st, horario_da_escala: hm(o.turno), horario_aceito: o.lim !== o.turno ? hm(o.lim) : null, checklist: hm(o.chk), primeiro_servico: hm(o.first), interjornada: o.inter || null, justificativa: o.just, registros: o.mot && o.mot.length ? o.mot.slice(0, 4).map(m => m.k) : null });
        if (I === 'inicio') de(data).primeira_atividade = tira({ hora: hm(o.t), km_da_base: r1(o.km) });
      }
    }
    const P = D.prod(); if (P) { const ds = P.ds.filter(d => d >= a.de && d <= a.ate), um = L => L.find(x => x.pre === rec), t = ds.length && um(D.prodDias(ds)); if (t) { tot.producao = CONTA.producao([{ rec, o: t }]); for (const d of ds) { const o = um(D.prodDias([d])); if (o) de(d).producao = { reais: Math.round(o.real * 100) / 100, meta: Math.round(o.meta * 100) / 100, servicos: o.n }; } } }
    if (!Object.keys(dia).length) erro('A equipe ' + rec + ' não tem registro nesse período.');
    return { equipe: rec, cadastro: tira({ base: p.b, setor: D.ger(rec), tipo: D.tipo(rec, a.ate), estrutura: p.e, coordenador: D.coord(rec), turno_cadastrado: Number.isFinite(p.ini) && Number.isFinite(p.fim) ? hm(p.ini) + ' às ' + hm(p.fim) : 'sem horário cadastrado', jornada_horas_seg_a_dom: Array.isArray(p.j) ? p.j.map(x => r1((x || 0) / 60)) : null }), total_do_periodo: tot, dias: Object.values(dia).sort((x, y) => x.data < y.data ? -1 : 1) };
  }
  async function atividades(a) {
    if (!dataOk(a.data)) erro('Data inválida. Use AAAA-MM-DD.'); const rec = acha(a.equipe), L = await D.ativ(rec, a.data);
    if (!L.length) erro('Não há serviços de ' + rec + ' em ' + br(a.data) + ' no banco do SIGA deste site.');
    /* endereço, bairro, número da OS e observação ficam de fora: podem identificar o cliente */
    return { equipe: rec, data: a.data, quantidade: L.length, servicos: L.slice(0, 80).map(x => ({ inicio: hm(x.ini), fim: hm(x.fim), tipo: x.tipo, situacao: x.st, conclusao: x.conc, cidade: x.cid, duracao: x.dur, deslocamento: x.desl, relatorio: x.f })) };
  }
  function situacao() {
    const R = D.resumo(), U = D.ups() || {}, A = D.ader() || {}, I = D.ini() || {}, P = D.prod() || {}, u = D.ultima(), rec = R.filter(r => r.data === u), M = D.metas();
    return { hoje: hoje(), dados_ate: { disponibilidade: u, disponibilidade_parcial: D.corte(u) || 'não', ups: U.ultima, producao: P.ult, aderencia: A.ultima, inicio: I.ultima }, primeiro_dia: { disponibilidade: R.length ? R.reduce((m, r) => r.data < m ? r.data : m, u) : null, producao: (P.ds || [])[0] },
      metas: { disponibilidade: { meta: pc(M.dispMeta), supera: pc(M.dispSup), parcial: pc(M.dispPar) }, ups_meta: pc(M.upsMeta), aderencia: { meta: pc(M.aderMeta), supera: pc(M.aderSup), parcial: pc(M.aderPar) }, inicio: { verde_ate: hm(M.iniOk), amarelo_ate: hm(M.iniAt) } },
      equipes_ativas: new Set(rec.map(r => r.rec)).size, bases: uni(rec.map(r => nk(r.base))), siglas_das_bases: siglas(), setores: uni(rec.map(r => D.ger(r.rec))), tipos: uni(rec.map(r => D.tipo(r.rec, u))), coordenadores: uni((U.cadastros || []).map(c => nk(c.coord))) };
  }
    const nomeTela = id => { const p = (window.visiveis ? window.visiveis() : X.PAGINAS).find(x => x.id === id); return p ? (p.g === p.nm || p.g === 'Geral' ? p.nm : p.g + ' › ' + p.nm) : ''; };
  function abrir(a) { if (!nomeTela(a.tela)) erro('Essa tela não existe ou não está liberada para este usuário.'); if (location.hash !== '#' + a.tela) location.hash = a.tela; return { aberta: nomeTela(a.tela) }; }
  /* ---------- o boneco CGB: feito com o símbolo da marca, sem mudar as cores nem o desenho dele ---------- */
  /* #fefefe e não #fff: no modo escuro o site troca o #fff dos desenhos, e o branco da marca não pode mudar */
  const olhos = (x1, x2, y, r, c) => '<g class="ia-olho" fill="' + c + '"><circle cx="' + x1 + '" cy="' + y + '" r="' + r + '"/><circle cx="' + x2 + '" cy="' + y + '" r="' + r + '"/></g>';
  /* símbolo da CGB: x, y = canto de cima à esquerda; u = 1/4 da largura (largura 4u, altura 6u) */
  function simbolo(x, y, u, borda) {
    const P = (...a) => a.map(([p, q]) => (x + p * u).toFixed(2) + ' ' + (y + q * u).toFixed(2)).join('L'), T = (c, ...a) => '<path d="M' + P(...a) + 'z" fill="' + c + '" stroke="' + c + '" stroke-width=".3"/>';
    return (borda ? '<path d="M' + P([2, 0], [4, 2], [4, 4], [2, 6], [0, 4], [0, 2]) + 'z" fill="#fefefe" stroke="#fefefe" stroke-width="' + borda + '" stroke-linejoin="round"/>' : '')
      + '<g class="ia-simb">' + T('#711424', [2, 0], [3, 1], [2, 2], [1, 1]) + T('#7d162a', [3, 1], [4, 2], [3, 3], [2, 2]) + T('#a4183e', [4, 2], [4, 4], [3, 3]) + T('#7d162a', [3, 3], [4, 4], [3, 5], [2, 4]) + T('#711424', [2, 4], [3, 5], [2, 6], [1, 5]) + T('#9f183c', [1, 3], [2, 4], [1, 5], [0, 4]) + T('#b92454', [0, 2], [1, 3], [0, 4]) + T('#9f183c', [1, 1], [2, 2], [1, 3], [0, 2]) + '</g><path d="M' + P([2, 2], [3, 3], [2, 4], [1, 3]) + 'z" fill="#fefefe"/>';
  }
  const B = { nome: 'CGB', svg: '<path d="M60 14V5" stroke="#d9cfc9" stroke-width="4"/><circle class="ia-luz" cx="60" cy="5" r="5" fill="#ffd94a"/><path d="M34 72Q16 76 16 96" fill="none" stroke="#d9cfc9" stroke-width="8" stroke-linecap="round"/><path d="M34 66q0-6 6-6h40q6 0 6 6v36q0 16-16 16H50q-16 0-16-16z" fill="#fefefe"/><rect x="22" y="13" width="76" height="47" rx="19" fill="#fefefe"/><rect x="29" y="22" width="62" height="30" rx="13" fill="#4a0b16"/>' + olhos(47, 73, 35, 4.6, '#ffd94a') + '<path class="ia-boca" d="M53 42q7 5.500 14 0" fill="none" stroke="#ffd94a" stroke-width="3" stroke-linecap="round"/>' + simbolo(44, 65, 8, 0) + '<g class="ia-braco"><path d="M86 72q18 4 18 24" fill="none" stroke="#d9cfc9" stroke-width="8" stroke-linecap="round"/><circle class="ia-mao" cx="104" cy="96" r="6.5" fill="#fefefe"/></g>' };
  const boneco = c => '<svg class="ia-bon ' + (c || '') + '" viewBox="0 0 120 120" aria-hidden="true">' + B.svg + '</svg>';

  /* ---------- visual ---------- */
  const CSS = `
.ia-bt{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:62;width:78px;height:78px;padding:0;border:0;background:none;filter:drop-shadow(0 6px 9px rgba(40,8,16,.34));transition:transform .16s ease-out}
.ia-bt:hover{transform:translateY(-4px)}.ia-bt:active{transform:scale(.96)}.ia-bt[aria-expanded="true"]{visibility:hidden}
.ia-bon{display:block;width:100%;height:100%;overflow:visible}
.ia-olho{transform-box:fill-box;transform-origin:center;animation:iaPisca 5.2s infinite}
/* passou o mouse: ele levanta o braço e acena */
.ia-braco{transform-box:view-box;transform-origin:86px 72px;transition:transform .2s ease-out}
.ia-bt:hover .ia-braco,.ia-bt:focus-visible .ia-braco{animation:iaAcena .55s ease-in-out infinite alternate}
@keyframes iaAcena{from{transform:rotate(-90deg)}to{transform:rotate(-132deg)}}
@media (prefers-reduced-motion:reduce){.ia-bt:hover .ia-braco,.ia-bt:focus-visible .ia-braco{animation:none;transform:rotate(-110deg)}}
@keyframes iaPisca{0%,95%,100%{transform:scaleY(1)}97.5%{transform:scaleY(.1)}}
/* pensando: pisca a antena e os olhos; o símbolo da marca nunca muda (manual, p. 13) */
.ia-pensa .ia-luz{animation:iaLuz .55s ease-in-out infinite alternate}@keyframes iaLuz{from{opacity:.35}to{opacity:1}}
.ia-pensa .ia-boca{animation:iaLuz .55s ease-in-out infinite alternate}
.ia-p{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:68;width:min(440px,calc(100vw - 36px));height:min(680px,calc(100vh - var(--top-h) - 36px));display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:18px;box-shadow:0 22px 54px rgba(40,8,16,.32);overflow:hidden;transform-origin:100% 100%;animation:iaAbre .26s cubic-bezier(.16,1,.3,1)}
@keyframes iaAbre{from{opacity:0;transform:translateY(10px) scale(.97)}}
.ia-h{display:grid;grid-template-columns:82px minmax(0,1fr) auto;gap:6px 12px;align-items:end;padding:12px 12px 0 14px;color:#fff;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 26px),linear-gradient(135deg,#711424,#3d0913)}
.ia-h .ia-bon{height:82px}.ia-h div{align-self:center;padding-bottom:8px}.ia-h b{display:block;font-size:22px;font-weight:800;line-height:1.15}.ia-h small{display:block;font-size:12.5px;color:rgba(255,255,255,.86)}
.ia-h nav{align-self:start;display:flex;gap:4px}.ia-h nav button{width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:rgba(255,255,255,.12);color:#fff}.ia-h nav button:hover{background:rgba(255,255,255,.24)}
.ia-h nav svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ia-m{overflow:auto;overscroll-behavior:contain;padding:16px 14px;display:flex;flex-direction:column;gap:12px;font-size:13.5px;line-height:1.5}
.ia-e{align-self:flex-end;max-width:86%;background:var(--accent-bg);color:#fff;padding:9px 13px;border-radius:14px 14px 4px 14px;white-space:pre-wrap;overflow-wrap:anywhere}
.ia-r{overflow-wrap:anywhere}.ia-r p{margin:0 0 8px}.ia-r p:last-child{margin:0}.ia-r ul,.ia-r ol{margin:0 0 8px;padding-left:20px}.ia-r a{color:var(--accent);font-weight:700;text-underline-offset:2px}.ia-r h4{margin:4px 0 4px;font-size:13.5px}
.ia-tw{overflow:auto;margin:0 0 8px;border:1px solid var(--line);border-radius:10px}.ia-r table{border-collapse:collapse;width:100%;font-size:12.5px;font-variant-numeric:tabular-nums}.ia-r th{text-align:left;background:var(--sunken);font-weight:700}.ia-r th,.ia-r td{padding:6px 9px;border-bottom:1px solid var(--line);white-space:nowrap}.ia-r tr:last-child td{border-bottom:0}
.ia-f{color:var(--muted);font-size:12.5px;display:flex;align-items:center;gap:8px}.ia-f::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ate);flex:none}.ia-f.anda::before{background:#f0a92b;animation:iaLuz .5s ease-in-out infinite alternate}
.ia-x{background:var(--nao-soft);color:var(--nao);border-radius:12px;padding:10px 12px;display:grid;gap:8px;justify-items:start}.ia-x button{min-height:36px;padding:6px 14px;border-radius:9px;border:1px solid currentColor;background:none;font-weight:700}
.ia-s{display:grid;gap:0;margin-top:2px;border-top:1px solid var(--line)}.ia-s button{text-align:left;min-height:44px;padding:8px 4px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--fg);font-weight:600}.ia-s button:hover{background:var(--accent-soft)}
.ia-i{border-top:1px solid var(--line);padding:10px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:end}
.ia-i textarea{resize:none;min-height:44px;max-height:120px;padding:11px 12px;border-radius:12px;border:1px solid var(--soft);background:var(--bg);color:var(--fg);font:inherit;font-size:14px;line-height:1.4}
.ia-i button{width:48px;height:44px;display:grid;place-items:center;border:0;border-radius:12px;background:#711424;color:#fff}.ia-i button:disabled{opacity:.45;cursor:default}.ia-i button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ia-i small{grid-column:1/-1;color:var(--muted);font-size:11.5px}
@media (max-width:600px){.ia-bt{width:66px;height:66px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px))}.ia-p{inset:env(safe-area-inset-top,0px) 0 0 0;width:auto;height:auto;border:0;border-radius:0;z-index:89}.ia-i textarea{font-size:16px}.ia-i{padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}.ia-h nav button{width:44px;height:44px}}
@media (prefers-reduced-motion:reduce){.ia-p,.ia-p *,.ia-bt,.ia-bt *{animation:none!important;transition:none!important}}
@media print{.ia-bt,.ia-p{display:none!important}}`;

  /* texto da resposta → HTML: tudo é escapado antes; link só para tela do próprio site */
  const linha = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\(([^)\s]*)\)/g, (m, a, b) => b[0] === '#' && nomeTela(b.slice(1)) ? '<a href="' + b + '">' + a + '</a>' : a);
  function texto(t) {
    const L = String(t).split(/\r?\n/), h = []; let i = 0; const cel = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => linha(c.trim()));
    while (i < L.length) {
      const l = L[i];
      if (!l.trim()) { i++; continue; }
      if (/^\s*\|/.test(l) && /^\s*\|[\s:|-]+$/.test(L[i + 1] || '')) { let x = '<div class="ia-tw"><table><thead><tr>' + cel(l).map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>'; i += 2; while (/^\s*\|/.test(L[i] || '')) x += '<tr>' + cel(L[i++]).map(c => '<td>' + c + '</td>').join('') + '</tr>'; h.push(x + '</tbody></table></div>'); continue; }
      const li = /^\s*([-*•]|\d+[.)])\s+/, num = /^\s*\d/.test(l);
      if (li.test(l)) { let x = ''; while (li.test(L[i] || '')) x += '<li>' + linha(L[i++].replace(li, '')) + '</li>'; h.push(num ? '<ol>' + x + '</ol>' : '<ul>' + x + '</ul>'); continue; }
      if (/^#{1,6}\s/.test(l)) { h.push('<h4>' + linha(l.replace(/^#+\s*/, '')) + '</h4>'); i++; continue; }
      const p = []; while ((L[i] || '').trim() && !li.test(L[i]) && !/^\s*(\||#{1,6}\s)/.test(L[i])) p.push(linha(L[i++])); if (!p.length) p.push(linha(L[i++])); h.push('<p>' + p.join('<br>') + '</p>');
    }
    return h.join('');
  }

  /* ---------- respostas ---------- */
  const TELAS = [
    ['inicio', 'Visão geral', 'resumo de todos os indicadores'],
    ['painel', 'Disponibilidade > Painel', 'disponibilidade do mês, do último dia e dos últimos 7 dias, por estrutura, base e dia'],
    ['prefixos', 'Disponibilidade > Por prefixo', 'disponibilidade equipe por equipe'],
    ['cobranca', 'Disponibilidade > Cobrança do dia', 'equipes abaixo da meta no dia, com os horários'],
    ['ups-painel', 'UPS > Painel', 'classes A a D, bases e ritmo do mês'],
    ['ups-prefixos', 'UPS > Por equipe', 'UPS, meta e classe de cada equipe'],
    ['ups-diario', 'UPS > Diário', 'UPS de cada equipe em cada dia'],
    ['ups-cobranca', 'UPS > Cobrança', 'equipes classe C e D'],
    ['ups-regras', 'UPS > Regras da UPS', 'quantos pontos vale cada atividade'],
    ['ader-painel', 'Aderência à escala > Painel', 'checklist no horário da escala; tem também a aba Primeiro serviço'],
    ['ader-ranking', 'Aderência à escala > Ranking', 'bases e equipes em ordem'],
    ['ini-painel', 'Início das atividades > Painel', 'horário da 1ª atividade depois do checklist, distância e deslocamento'],
    ['prd-dia', 'Produção do dia > Visão diária', 'meta e realizado em R$, hora a hora, por base e equipe'],
    ['prd-precos', 'Produção do dia > Preços das atividades', 'valor em R$ de cada atividade'],
    ['def-painel', 'Atualização de defeitos > Tratamento', 'total de defeitos, entrantes e resolvidos (base do SISCO)'],
    ['def-evolucao', 'Atualização de defeitos > Evolução', 'defeitos por tipo e dia a dia do mês'],
    ['def-lista', 'Atualização de defeitos > Lista de defeitos', 'cada defeito, para cobrança'],
    ['tm-geral', 'TME / TMD > Visão geral', 'tempo médio de execução e de deslocamento por mês, base e atividade'],
    ['tm-prefixo', 'TME / TMD > Por prefixo', 'tempos por equipe e tipo de atividade'],
    ['tm-detalhe', 'TME / TMD > Detalhamento', 'abrangência, conclusão e code'],
    ['mix-normal', 'Mix GSTC > OS Normal', 'quantidade de OS normal por mês, base, dia e equipe'],
    ['mix-mistec', 'Mix GSTC > Miscelânea técnica', 'R$ de miscelânea técnica por mês, base e equipe'],
    ['mix-corte', 'Mix GSTC > Tipo de corte', 'local do corte e R$ por corte'],
    ['mix-causa', 'Mix GSTC > Auditoria de causas', 'causas de emergencial e assistências'],
    ['trf-painel', 'Trafos reincidentes > Blindagem', 'efetividade dos trafos trabalhados (tela em teste)'],
    ['trf-indice', 'Trafos reincidentes > Índice de reincidência', 'reincidência mês a mês (tela em teste)'],
    ['rejeitadas', 'Notas rejeitadas', 'rejeições por dia, ranking de OS e alerta crítico (mais de 2 rejeições)'],
    ['contingencia', 'Gestão de Contingência', 'atividades em campo, clientes afetados e serviços acima de 24 h'],
    ['prazos', 'Farol de Prazos', 'prazos regulatórios; usa a base da Gestão de Contingência'],
    ['gere', 'Equipes em Campo', 'fiscalização: início do turno, indisponibilidade, faltas e horas'],
    ['gere-sv', 'Equipes em Campo > Serviços e Valores', 'quantidades e valores em R$ da fiscalização'],
    ['not-painel', 'Alerta de notificações > Painel', 'prazos e alertas de resposta'],
    ['not-lista', 'Alerta de notificações > Lista', 'cada notificação, com prazo e histórico'],
    ['fm-medidores', 'Função Medição > Medidores', 'medidores novos, retirados e notificados'],
    ['fm-presos', 'Função Medição > Medidores presos em nota', 'instalados sem baixa'],
    ['fm-devol', 'Função Medição > Medidores devolvidos', 'triagem e verificação do laboratório'],
    ['fm-bases', 'Função Medição > Base de dados', 'exportar e corrigir a base'],
    ['prod-goman', 'Produção CGB', 'produção da GOMAN, GSTC e Fiscalização (em manutenção: para cobrar, vale o Power BI)'],
    ['prod-goman-res', 'Produção CGB > Áreas', 'GOMAN, GSTC e Fiscalização: realizado, meta e quanto falta'],
    ['prod-goman-eq', 'Produção CGB > Equipes', 'produção e meta de cada equipe, da pior para a melhor'],
    ['prod-goman-sv', 'Produção CGB > Volumetria', 'postes, cabos, trafos e serviços feitos'],
    ['prod-goman-par', 'Produção CGB > Dias parados', 'equipes com meta no dia e produção zero'],
    ['prod-goman-rx', 'Produção CGB > Raio-X', 'todos os números de uma equipe'],
    ['prod-goman-rt', 'Produção CGB > Precisa por dia', 'quanto cada equipe precisa fazer por dia para fechar o mês'],
    ['prod-goman-cf', 'Produção CGB > Conferência', 'conferência dos dados da produção'],
    ['prod-goman-conf', 'Produção CGB > Destaques e avisos', 'destaques e avisos da produção'],
    ['gom-jornada', 'Produção CGB > Jornada em Campo', 'início do turno e execução'],
    ['esc-equipes', 'Produção CGB > Calendário das equipes', 'quem trabalha em cada dia (em manutenção)'],
    ['rei-painel', 'Reincidentes > Painel', 'blindagens, reincidências e causas'],
    ['rei-cadastro', 'Reincidentes > Cadastro de blindagem', 'lançar trafo e ações executadas'],
    ['rei-consulta', 'Reincidentes > Cadastros realizados', 'consultar e corrigir lançamentos'],
    ['atualizar', 'Administração > Atualizar com o SIGA', 'enviar todas as bases, num lugar só'],
    ['conferencia', 'Administração > Conferência', 'avisos do que está errado ou faltando na base'],
    ['cadastros', 'Administração > Cadastros', 'prefixos e turnos, escala, feriados, metas e faixas de cor']
  ];
  const CGB = { consultar, ficha, atividades, situacao }; window.CGB_CONSULTAS = CGB; /* usado nos testes */
  const cam = id => { const t = TELAS.find(x => x[0] === id); return t && nomeTela(id) ? '[' + t[1] + '](#' + id + ')' : ''; }, confira = (...L) => { const x = L.map(cam).filter(Boolean); return x.length ? '\n\nConfira em ' + x.join(' ou ') + '.' : ''; };
  const NOME = { disponibilidade: 'Disponibilidade', ups: 'UPS', producao: 'Produção do dia', aderencia: 'Aderência à escala', inicio: 'Início das atividades' }, TELA = { disponibilidade: 'painel', ups: 'ups-painel', producao: 'prd-dia', aderencia: 'ader-painel', inicio: 'ini-painel' }, TELAEQ = { disponibilidade: 'prefixos', ups: 'ups-prefixos', producao: 'prd-dia', aderencia: 'ader-ranking', inicio: 'ini-painel' };
  const N = (v, c) => v == null ? '–' : v.toLocaleString('pt-BR', { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }), P = v => v == null ? 'sem dado' : N(v, 1) + '%', R$ = v => 'R$ ' + N(v, 2), dm = d => br(d).slice(0, 5);
  const plural = (n, a, b) => N(n) + ' ' + (n === 1 ? a : b), min = s => +s.slice(0, 2) * 60 + +s.slice(3), dur = m => m >= 60 ? Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0') : m + ' min';
  const META = { disponibilidade: () => pc(D.metas().dispMeta), ups: () => pc(D.metas().upsMeta), aderencia: () => pc(D.metas().aderMeta), producao: () => 100 };
  const pede = (I) => { if (!nomeTela(TELA[I])) erro('Seu usuário não tem a tela ' + NOME[I] + '. Peça o acesso ao administrador.'); };
  const fim = I => (I === 'producao' ? (D.prod() || {}).ult : I === 'ups' ? (D.ups() || {}).ultima : I === 'aderencia' ? (D.ader() || {}).ultima : I === 'inicio' ? (D.ini() || {}).ultima : D.ultima()) || D.ultima();
  const per = (q, I) => { if (q.periodo) return q.periodo; const u = fim(I); if (!u) erro('Os dados ainda estão carregando. Tente de novo em instantes.'); return { de: u.slice(0, 7) + '-01', ate: u }; };
  const noPer = p => p.de === p.ate ? 'em ' + dm(p.de) + ' (' + sem(p.de) + ')' : 'de ' + dm(p.de) + ' a ' + dm(p.ate);
  const semDado = (I, p) => { const u = fim(I); if (u && p.de > u) erro('Ainda não há dados de ' + NOME[I] + ' ' + noPer(p) + '. O último dia com dados é ' + dm(u) + '.'); };
  const quem = F => { const L = []; if (F.equipe) L.push(F.equipe); if (F.base) L.push('base ' + F.base); if (F.coordenador) L.push('coordenador(a) ' + F.coordenador); if (F.setor) L.push(F.setor); if (F.tipo) L.push(F.tipo); return L.length ? ' · ' + L.join(' · ') : ''; };
  const total = { disponibilidade: c => '**' + P(c.percentual) + '**, com ' + N(c.horas_reais) + ' h feitas de ' + N(c.horas_previstas) + ' h previstas', ups: c => '**' + P(c.percentual) + '**, com ' + N(c.ups) + ' de ' + N(c.meta) + ' UPS. Classes: A ' + c.equipes_por_classe.A + ', B ' + c.equipes_por_classe.B + ', C ' + c.equipes_por_classe.C + ', D ' + c.equipes_por_classe.D, aderencia: c => '**' + P(c.percentual) + '**, com ' + N(c.turnos_no_horario) + ' de ' + N(c.turnos) + ' turnos no horário e ' + N(c.sem_checklist) + ' sem checklist', inicio: c => 'média às **' + c.media + '**, com ' + P(c.ate_verde) + ' dos ' + N(c.turnos) + ' turnos até ' + hm(D.metas().iniOk), producao: c => '**' + R$(c.realizado_reais) + '** de ' + R$(c.meta_reais) + ' (' + P(c.percentual) + '), com ' + c.equipes_na_meta + ' de ' + c.equipes_com_meta + ' equipes na meta' };
  const COL = { disponibilidade: [['%', c => P(c.percentual)], ['Horas', c => N(c.horas_reais) + ' / ' + N(c.horas_previstas)]], ups: [['%', c => P(c.percentual)], ['UPS / meta', c => N(c.ups) + ' / ' + N(c.meta)]], aderencia: [['%', c => P(c.percentual)], ['No horário', c => N(c.turnos_no_horario) + ' / ' + N(c.turnos)]], inicio: [['Média', c => c.media], ['No verde', c => P(c.ate_verde)]], producao: [['%', c => P(c.percentual)], ['Realizado', c => R$(c.realizado_reais)], ['Meta', c => R$(c.meta_reais)]] };
  const tab = (cab, L) => '\n\n| ' + cab.join(' | ') + ' |\n|' + cab.map(() => '---').join('|') + '|\n' + L.map(l => '| ' + l.join(' | ') + ' |').join('\n');
  const avisoParcial = r => r.ultimo_dia_parcial === 'não' ? '' : '\n\nO dia ' + dm(r.ultimo_dia_com_dado) + ' está parcial' + (/até/.test(r.ultimo_dia_parcial) ? ' (dados ' + r.ultimo_dia_parcial.replace('sim, ', '') + ')' : '') + ' e ainda vai mudar.';
  const real = r => ({ de: r.primeiro_dia_com_dado, ate: r.ultimo_dia_com_dado });
  const ROT = { equipe: 'Equipe', base: 'Base', setor: 'Setor', tipo: 'Tipo', coordenador: 'Coordenador', dia: 'Dia', mes: 'Mês' }, PL = { equipe: 'equipes', base: 'bases', setor: 'setores', tipo: 'tipos', coordenador: 'coordenadores', dia: 'dias', mes: 'meses' };

  function rIndicador(q) {
    const I = q.ind, F = q.filtros; pede(I); let p = per(q, I); semDado(I, p); let G = q.grupo || (q.ordem || q.abaixo ? 'equipe' : null); if (!G) G = F.base || F.coordenador ? 'equipe' : 'base';
    if (G === 'mes' && !q.periodo) p = { de: mesMenos(p.ate.slice(0, 7), 11) + '-01', ate: p.ate };
    const crono = G === 'dia' || G === 'mes', o = consultar(Object.assign({}, F, p, { indicador: I, agrupar_por: G, ordem: q.ordem || (crono ? 'nome' : 'pior_primeiro'), limite: 999 }));
    let L = o.itens, t = (q.suposto ? 'Você não disse o indicador, então olhei a Disponibilidade.\n\n' : '') + NOME[I] + ' ' + noPer(real(o)) + quem(F) + ': ' + total[I](o.total) + '.';
    if (q.abaixo && META[I] && !crono) { const M = META[I](), T = L.length; L = L.filter(x => x.percentual != null && x.percentual < M); t += '\n\n**' + plural(L.length, 'abaixo', 'abaixo') + '** da meta de ' + P(M) + ', entre ' + T + ' ' + PL[G] + '.'; }
    const max = crono ? 31 : 10, V = L.slice(0, max); if (V.length) { if (!crono && L.length > max) t += '\n\nAs 10 ' + (q.ordem === 'melhor_primeiro' ? 'primeiras' : 'piores') + ', de ' + L.length + ' ' + PL[G] + ':'; t += tab([ROT[G]].concat(COL[I].map(c => c[0])), V.map(x => [G === 'dia' ? dm(x.item) + ' ' + sem(x.item) : G === 'mes' ? x.item.slice(5) + '/' + x.item.slice(0, 4) : x.item].concat(COL[I].map(c => c[1](x))))); }
    const M = META[I] && META[I](), v = o.total.percentual; if (M && v != null && !q.abaixo && I !== 'producao') t += '\n\nMeta: ' + P(M) + '. No total, ' + (v >= M ? 'está na meta.' : 'faltam ' + N(M - v, 1) + ' pontos.');
    return t + avisoParcial(o) + confira(G === 'equipe' ? TELAEQ[I] : TELA[I]);
  }
  function rComparar(q) {
    const I = q.ind, F = q.filtros; pede(I); const p = per(q, I); semDado(I, p); const u = menor(p.ate, fim(I)), ma = mesMenos(p.de.slice(0, 7), 1), dia = d => menor(ma + '-' + d.slice(8), fimMes(ma)), umMes = p.de.slice(0, 7) === u.slice(0, 7); if (!umMes) erro('Eu comparo um período dentro do mesmo mês com os mesmos dias do mês anterior. Diga um mês ou um dia.');
    const a = { de: dia(p.de), ate: p.ate === fimMes(p.de.slice(0, 7)) && u === p.ate ? fimMes(ma) : dia(u) }, G = q.grupo && !/dia|mes/.test(q.grupo) ? q.grupo : 'base', c = x => consultar(Object.assign({}, F, x, { indicador: I, agrupar_por: G, limite: 999 })), A = c({ de: p.de, ate: u }), B = c(a);
    const val = x => I === 'inicio' ? (x.media ? min(x.media) : null) : x.percentual, d = (x, y) => { const k = val(x) - val(y); return I === 'inicio' ? (k > 0 ? '+' : k < 0 ? '−' : '') + Math.abs(k) + ' min' : (k > 0 ? '+' : k < 0 ? '−' : '') + N(Math.abs(k), 1) + ' p.p.'; }, bom = I === 'inicio' ? -1 : 1, V = x => I === 'inicio' ? x.media : P(x.percentual);
    const k = r1((val(A.total) - val(B.total)) * bom), L = A.itens.map(x => [x, B.itens.find(y => y.item === x.item)]).filter(x => x[1] && val(x[0]) != null && val(x[1]) != null).sort((x, y) => bom * ((val(x[0]) - val(x[1])) - (val(y[0]) - val(y[1])))).slice(0, 8);
    return NOME[I] + quem(F) + ' ' + (k > 0 ? 'melhorou' : k < 0 ? 'piorou' : 'ficou igual') + ': **' + V(A.total) + '** ' + noPer(real(A)) + ', contra **' + V(B.total) + '** ' + noPer(real(B)) + ' (' + d(A.total, B.total) + ').' + tab([ROT[G], 'Antes', 'Agora', 'Diferença'], L.map(([x, y]) => [x.item, V(y), V(x), d(x, y)])) + '\n\nEm cima, quem mais ' + (L.length && (val(L[0][0]) - val(L[0][1])) * bom < 0 ? 'piorou' : 'mudou') + '. O motivo da mudança não fica registrado; eu mostro só onde ela aconteceu.' + avisoParcial(A) + confira(TELA[I]);
  }
  /* o que os horários mostram sobre um dia de disponibilidade */
  function motivos(o) {
    const L = []; if (o.feriado_ou_folga) L.push('O dia está como feriado ou folga: ' + (o.feriado_ou_folga === true ? 'sim' : o.feriado_ou_folga) + '.'); if (o.sem_atividade_no_siga) { L.push('Não há atividade da equipe no SIGA nesse dia.'); return L; }
    /* minutos do próprio dia: quem fez madrugada e tarde começou antes do turno, não depois */
    const m = o.minutos, vira = (a, b) => b < a ? b + 1440 : b; if (o.turno_previsto && m.ini != null) { const a = m.ini - m.ti; if (a >= 10) L.push('Começou ' + dur(Math.round(a)) + ' depois do início do turno.'); }
    if (o.turno_previsto && m.ini != null && m.fim != null && !o.parcial) { const b = vira(m.ti, m.tf) - vira(m.ini, m.fim); if (b >= 10) L.push('Terminou ' + dur(Math.round(b)) + ' antes do fim do turno.'); }
    if (o.indisponibilidade_min >= 15) L.push('Teve ' + dur(Math.round(o.indisponibilidade_min)) + ' de indisponibilidade.'); if (o.almoco_min > 75) L.push('O almoço durou ' + dur(Math.round(o.almoco_min)) + '.');
    if (o.horas_em_campo != null && o.horas_dentro_do_turno != null && o.horas_em_campo - o.horas_dentro_do_turno >= .5) L.push('Teve registro fora do turno previsto, e isso não entra na conta.');
    if (o.deslocado_pela_interjornada_min) L.push('O turno foi empurrado em ' + dur(Math.round(o.deslocado_pela_interjornada_min)) + ' pela interjornada.'); if (o.retirado_da_conta_pelo_administrador) L.push('O dia foi retirado da conta pelo administrador.'); return L;
  }
  const SIT = { ADE: 'no horário', FORA: 'fora do horário', AUS: 'sem checklist', LIVRE: 'sem horário previsto', SEM: 'sem dado do dia' };
  function rEquipe(q) {
    const I = q.ind || 'disponibilidade'; pede(I); let p = per(q, I); semDado(I, p); if ((Date.parse(p.ate) - Date.parse(p.de)) / 864e5 > 30) return rIndicador(Object.assign({}, q, { ind: I, filtros: { equipe: q.equipe }, grupo: 'mes', ordem: null, abaixo: false }));
    const f = ficha({ equipe: q.equipe, de: p.de, ate: p.ate }), c = f.cadastro, cab = '**' + f.equipe + '** · ' + [c.base, c.tipo, c.coordenador && 'coord. ' + c.coordenador].filter(Boolean).join(' · '), pode = k => nomeTela(TELA[k]), T = f.total_do_periodo;
    if (p.de === p.ate) {
      const d = f.dias[0], o = d.disponibilidade, L = [];
      if (o && pode('disponibilidade')) { L.push('- **Disponibilidade:** ' + (o.percentual == null ? 'sem previsto no dia' : P(o.percentual) + ' (' + N(o.horas_reais, 1) + ' h de ' + N(o.horas_previstas, 1) + ' h)') + (o.parcial ? ', dia parcial' : '')); if (o.turno_previsto) L.push('- **Turno previsto:** ' + o.turno_previsto); if (o.inicio) L.push('- **Em campo:** ' + o.inicio + ' às ' + (o.fim || '?')); }
      if (d.ups && pode('ups')) L.push('- **UPS:** ' + (d.ups.sem_producao_no_arquivo ? 'sem produção no arquivo' : N(d.ups.feita, 1) + ' de ' + N(d.ups.meta, 1))); if (d.producao && pode('producao')) L.push('- **Produção:** ' + R$(d.producao.reais) + ' de ' + R$(d.producao.meta) + ', em ' + plural(d.producao.servicos, 'serviço', 'serviços'));
      if (d.aderencia && pode('aderencia')) { const a = d.aderencia; L.push('- **Checklist:** ' + (SIT[a.situacao] || a.situacao) + (a.checklist ? ', às ' + a.checklist : '') + (a.horario_da_escala ? ' (escala ' + a.horario_da_escala + ')' : '') + (a.justificativa ? '. Justificativa: ' + a.justificativa : '')); } if (d.primeira_atividade && pode('inicio')) L.push('- **1ª atividade:** ' + d.primeira_atividade.hora);
      const M = o && pode('disponibilidade') && (I === 'disponibilidade' || q.porque) ? motivos(o) : [], foco = { ups: 'UPS', producao: 'Produção', aderencia: 'Checklist', inicio: '1ª atividade' }[I]; if (foco) { const j = L.findIndex(x => x.startsWith('- **' + foco)); if (j > 0) L.unshift(L.splice(j, 1)[0]); else if (j < 0) L.unshift('- **' + NOME[I] + ':** sem dado nesse dia'); } return cab + '\n\n' + br(d.data) + ' (' + d.semana + '):\n\n' + L.join('\n') + (M.length ? '\n\n**O que os horários mostram:**\n\n' + M.map(x => '- ' + x).join('\n') : q.porque ? '\n\nOs horários não mostram um motivo claro. Veja os serviços do dia.' : '') + confira('cobranca', TELAEQ[I]);
    }
    const L = Object.keys(NOME).filter(k => T[k] && pode(k)).map(k => k === 'ups' ? '- **UPS:** ' + P(T.ups.percentual) + ', com ' + N(T.ups.ups, 1) + ' de ' + N(T.ups.meta, 1) + ' (classe ' + 'ABCD'.split('').find(x => T.ups.equipes_por_classe[x]) + ')' : k === 'producao' ? '- **Produção:** ' + R$(T.producao.realizado_reais) + ' de ' + R$(T.producao.meta_reais) + ' (' + P(T.producao.percentual) + ')' : '- **' + NOME[k] + ':** ' + total[k](T[k]).replace(/\*\*/g, ''));
    const nota = d => I === 'ups' ? d.ups && d.ups.meta ? d.ups.feita / d.ups.meta * 100 : null : I === 'producao' ? d.producao && d.producao.meta ? d.producao.reais / d.producao.meta * 100 : null : d.disponibilidade ? d.disponibilidade.percentual : null;
    const W = I === 'aderencia' || I === 'inicio' ? [] : f.dias.map(d => [d, nota(d)]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]).slice(0, 5);
    const A = I === 'aderencia' ? f.dias.filter(d => d.aderencia && /FORA|AUS/.test(d.aderencia.situacao)).slice(-8) : I === 'inicio' ? f.dias.filter(d => d.primeira_atividade).sort((a, b) => min(b.primeira_atividade.hora) - min(a.primeira_atividade.hora)).slice(0, 5) : [];
    return cab + (T[I] || !pode(I) ? '' : '\n\nNão há dado de ' + NOME[I] + ' dessa equipe no período.') + '\n\nDe ' + dm(f.dias[0].data) + ' a ' + dm(f.dias[f.dias.length - 1].data) + ':\n\n' + L.join('\n') + (W.length > 1 ? '\n\nPiores dias em ' + NOME[I] + ':' + tab(['Dia', '%', 'O que aparece'], W.map(([d, v]) => [dm(d.data) + ' ' + d.semana, P(r1(v)), I === 'disponibilidade' ? (motivos(d.disponibilidade)[0] || '–') : I === 'ups' ? N(d.ups.feita, 1) + ' de ' + N(d.ups.meta, 1) : R$(d.producao.reais)])) : '') + (A.length ? '\n\n' + (I === 'aderencia' ? 'Últimos dias fora do horário ou sem checklist:' + tab(['Dia', 'Situação', 'Escala', 'Checklist'], A.map(d => [dm(d.data) + ' ' + d.semana, SIT[d.aderencia.situacao], d.aderencia.horario_da_escala || '–', d.aderencia.checklist || '–'])) : 'Dias em que começou mais tarde:' + tab(['Dia', '1ª atividade'], A.map(d => [dm(d.data) + ' ' + d.semana, d.primeira_atividade.hora]))) : '') + confira(TELAEQ[I]);
  }
  function rEquipes(q) {
    const E = q.equipes.slice(0, 5), K = (q.ind ? [q.ind] : Object.keys(NOME)).filter(k => nomeTela(TELA[k])), p = per(q, q.ind || 'disponibilidade'), v = (k, e) => { try { const t = consultar(Object.assign({}, p, { indicador: k, equipe: e })).total; return k === 'inicio' ? t.media : P(t.percentual); } catch (x) { if (!x.consulta) throw x; return 'sem dado'; } };
    return 'Comparação ' + noPer(p) + ':' + tab(['Indicador'].concat(E), K.map(k => [NOME[k]].concat(E.map(e => v(k, e))))) + confira(TELAEQ[q.ind || 'disponibilidade']);
  }
  async function rServicos(q) {
    if (!nomeTela('ini-painel') && !nomeTela('prd-dia')) erro('Seu usuário não tem a tela dos serviços.'); const p = q.periodo && q.periodo.de === q.periodo.ate ? q.periodo : { de: D.ultima() }, a = await atividades({ equipe: q.equipe, data: p.de });
    return '**' + a.equipe + '** teve ' + plural(a.quantidade, 'serviço', 'serviços') + ' em ' + br(a.data) + ' (' + sem(a.data) + '):' + tab(['Horário', 'Serviço', 'Situação', 'Cidade'], a.servicos.slice(0, 25).map(s => [(s.inicio || '?') + ' às ' + (s.fim || '?'), s.tipo || '–', s.conclusao || s.situacao || '–', s.cidade || '–'])) + (a.quantidade > 25 ? '\n\nMostrei os 25 primeiros.' : '') + (q.periodo && q.periodo.de !== q.periodo.ate ? '\n\nOs serviços eu mostro um dia por vez. Diga o dia que quer ver.' : '');
  }
  function rGeral(q) {
    const L = []; for (const k in NOME) if (nomeTela(TELA[k])) { const p = per(q, k); try { const o = consultar(Object.assign({}, q.filtros, p, { indicador: k })); L.push('- **' + NOME[k] + '** (' + noPer(real(o)) + '): ' + total[k](o.total).replace(/\*\*/g, '')); } catch (e) { if (!e.consulta) throw e; } }
    if (!L.length) erro('Não achei dados' + (q.periodo ? ' ' + noPer(q.periodo) : '') + quem(q.filtros) + '.' + (D.ultima() ? ' O último dia com dados é ' + dm(D.ultima()) + '.' : '')); return 'Resumo' + quem(q.filtros) + ':\n\n' + L.join('\n') + confira('inicio');
  }
  function rSituacao() { const s = situacao().dados_ate, L = Object.keys(NOME).filter(k => s[k]).map(k => '- **' + NOME[k] + ':** ' + br(s[k])); return 'Dados até:\n\n' + L.join('\n') + (s.disponibilidade_parcial !== 'não' ? '\n\nO dia ' + dm(s.disponibilidade) + ' está parcial, com dados até ' + s.disponibilidade_parcial + '.' : ''); }
  function rMetas() { const M = D.metas(); return 'Metas que valem agora:\n\n- **Disponibilidade:** ' + P(pc(M.dispMeta)) + '\n- **UPS:** ' + P(pc(M.upsMeta)) + '\n- **Aderência à escala:** ' + P(pc(M.aderMeta)) + '\n- **Início das atividades:** verde até ' + hm(M.iniOk) + ', amarelo até ' + hm(M.iniAt) + '\n- **Produção do dia:** cada equipe tem a sua meta em R$' + confira('cadastros'); }
  const EXPLICA = {
    disponibilidade: () => '**Disponibilidade = horas do turno real ÷ horas previstas.**\n\n- O início é o 1º checklist do dia. O fim é o retorno à base ou a última atividade.\n- Almoço e indisponibilidade são descontados.\n- Se a equipe tem horário cadastrado, só conta o que foi feito dentro do turno. Trabalho fora do turno não soma.\n- Se a interjornada empurrou o começo, o turno previsto anda junto.\n- Feriado e folga zeram o previsto, menos no plantão que trabalha todos os dias.\n- Com o dia aberto, o previsto conta só até a hora do envio.\n\nMeta: ' + P(pc(D.metas().dispMeta)) + '. A partir de ' + P(pc(D.metas().dispPar)) + ', atende parcial.' + confira('painel'),
    ups: () => '**UPS = quantidade de serviços × pontos de cada tipo.** O percentual é a UPS feita ÷ meta.\n\n- **Classe A:** a partir de 90,95%\n- **Classe B:** a partir de 75%\n- **Classe C:** a partir de 40,95%\n- **Classe D:** abaixo disso\n\nO índice da base é a parte das equipes em A ou B. Atividade improdutiva ou sem regra não soma.' + confira('ups-regras'),
    producao: () => '**Produção do dia = valor em R$ dos serviços concluídos**, pelo preço de cada atividade, comparado com a meta diária da equipe.\n\nEquipe sem meta em R$ e equipe de disponibilidade são avaliadas por ter aberto turno.' + confira('prd-precos', 'prd-dia'),
    aderencia: () => '**Aderência = turnos com checklist no horário da escala ÷ total de turnos.**\n\n- **ADE:** no horário\n- **FORA:** fora do horário\n- **AUS:** sem checklist\n- **LIVRE** e **SEM** (sem horário previsto ou sem dado) não entram na conta\n\nO padrão aceita até 120 min antes e 30 min depois. Meta: ' + P(pc(D.metas().aderMeta)) + '.' + confira('ader-painel'),
    inicio: () => '**Início das atividades = horário da 1ª atividade depois do checklist.**\n\nAté ' + hm(D.metas().iniOk) + ' é verde, até ' + hm(D.metas().iniAt) + ' é amarelo e depois é vermelho.' + confira('ini-painel'),
    tme: () => '**TME** é a média da duração do serviço. **TMD** é a média do tempo de deslocamento.' + confira('tm-geral'),
    defeitos: () => '**Defeito em tratativa** é o que está no SISCO como Contestação parceira ou Tratamento de defeitos.\n\n- **Entrantes:** entraram na tratativa em relação ao dia anterior\n- **Resolvidos:** saíram da tratativa em relação ao dia anterior' + confira('def-painel'),
    trafos: () => '**Índice de reincidência = notas reincidentes ÷ trafos que falharam no período.**\n\n- Nota reincidente é a 2ª saída ou mais do mesmo trafo, em até 90 dias da saída anterior.\n- Só contam interrupções com 2 clientes ou mais.\n- O 1º desligamento programado depois da falha não conta como reincidência.\n- A blindagem funcionou quando o trafo não sai de novo em 90 dias depois do serviço concluído.' + confira('trf-indice'),
    notificacoes: () => '**Notificação** é aberta no SAMS e tem prazo de resposta. O painel separa as que aguardam a nossa resposta das que já estão com a EQTL. As que viram nota de débito aparecem na visão Débitos.' + confira('not-painel'),
    normal: () => '**OS Normal** é a ordem de serviço com o subtipo de causa "NORMAL ATE A MEDICAO". A tela conta a quantidade por mês, base, dia e equipe.' + confira('mix-normal'), mistec: () => '**Miscelânea técnica** soma o valor em R$ dos serviços MISTEC e MTREINC, sem os de código EXSVGDIS.' + confira('mix-mistec'), corte: () => '**Tipo de corte** mostra onde o corte foi feito: disjuntor, medidor, poste ou ramal. O local vem do tipo de conclusão da atividade.' + confira('mix-corte'),
    tempos: () => EXPLICA.tme(), pontos: () => EXPLICA.ups(), precos: () => EXPLICA.producao(),
    contingencia: () => '**Gestão de Contingência** mostra as atividades em campo do último envio: quantas são, clientes afetados e serviços em aberto vencidos há 24 h ou mais.' + confira('contingencia'), prazos: () => '**Farol de Prazos** compara a data limite de cada atividade com a hora atual: prazo vencido, vence hoje, a vencer ou concluído.' + confira('prazos'),
    interjornada: () => '**Interjornada** é o descanso obrigatório entre um turno e outro. Se ela empurra o começo do trabalho, o turno previsto da Disponibilidade anda junto, e a equipe não perde por isso.'
  };
  const COMOFAZ = {
    enviar: () => 'Todas as bases são enviadas num lugar só: **Administração > Atualizar com o SIGA**. São quatro relatórios: COI, MAN, OBRAS e FIS. Se um faltar, as equipes dele aparecem sem dados.\n\nPrecisa ser Administrador. O Operador envia só o COI do dia, e Equipes em Campo envia a base da fiscalização.' + confira('atualizar'),
    senha: () => 'Para trocar a senha ou sair, clique no seu usuário, no alto da tela, em **Minha conta**. Se esqueceu a senha ou precisa de acesso novo, fale com o administrador.',
    excel: () => 'Abra o indicador e procure **Banco de dados**, no alto da tela. Ele baixa em Excel. Nem todos os indicadores têm esse botão.',
    print: () => 'Use **Print / Enviar**, no alto da tela. Ele gera a imagem do que está aberto, pronta para mandar.',
    filtro: () => 'No alto do indicador, **Período** escolhe mês e dias, e **Filtros** escolhe base, tipo, coordenador e equipe. Dá para marcar vários de uma vez.',
    tema: () => 'O botão de sol ou lua, no alto da tela, troca entre o modo claro e o escuro.',
    turno: () => 'Prefixo, turno, escala, feriado e metas são alterados em **Administração > Cadastros**. Só o Administrador consegue mudar. Eu apenas consulto.' + confira('cadastros'),
    errado: () => 'Confira nesta ordem:\n\n1. O dia está parcial? Então o número ainda vai mudar.\n2. O horário da equipe está certo em Cadastros?\n3. O que está lançado no SIGA?\n\nSe quiser, me diga a equipe e o dia, e eu mostro os horários.' + confira('conferencia'),
    parcial: () => 'Dia parcial é o dia que foi enviado ainda aberto. O previsto conta só até a hora do envio, e o número muda quando o dia fecha.'
  };
  const IDEIAS = ['Quais equipes estão piores na Disponibilidade este mês?', 'Como está cada coordenador na UPS?', 'Como a Disponibilidade é calculada?', 'Onde eu envio as bases do SIGA?'];
  function rTela(q) {
    const VAZIAS = new Set(['TELA', 'INDICADOR', 'PARA', 'COM', 'QUE', 'DOS', 'DAS', 'CADA', 'PAINEL']); let L = TELAS.filter(t => nomeTela(t[0]));
    if (q.prefixo) L = L.filter(t => t[0].startsWith(q.prefixo)); else { const W = nk(q.busca).split(' ').filter(w => w.length > 2 && !VAZIAS.has(w)).map(w => w.replace(/S$/, '')); L = L.map(t => { const a = nk(t[1]), b = nk(t[2]); return [t, W.reduce((s, w) => s + (a.includes(w) ? 3 : b.includes(w) ? 1 : 0), 0)]; }).filter(x => x[1]).sort((a, b) => b[1] - a[1]); const m = L.length ? L[0][1] : 0; L = L.filter(x => x[1] === m).map(x => x[0]); }
    if (!L.length) return null; if (q.acao === 'abrir') { abrir({ tela: L[0][0] }); return 'Abri **' + L[0][1] + '**: ' + L[0][2] + '.'; }
    return (q.prefixo ? 'Sobre isso eu não leio os números, mas você encontra aqui:' : 'Você encontra aqui:') + '\n\n' + L.slice(0, 5).map(t => '- ' + cam(t[0]) + ': ' + t[2]).join('\n');
  }
  /* ---------- os outros assuntos do site: defeitos, tempos, Mix, trafos, notificações, contingência, regras e leitura de tela ---------- */
  const tem = (q, re) => re.test(q.t || ''), igual = (a, b) => { a = nk(a); b = nk(b); return !!a && !!b && (a === b || a.startsWith(b) || b.startsWith(a)); }, limpo = s => ' ' + nk(s).replace(/[^A-Z0-9]+/g, ' ').trim() + ' ';
  const citado = (q, L) => uni(L).sort((a, b) => b.length - a.length).find(x => limpo(x).trim().length > 2 && limpo(q.t).includes(limpo(x))) || null;
  const mm = m => MESES[+m.slice(5) - 1].slice(0, 3).toLowerCase() + '/' + m.slice(0, 4), somaPor = (L, k, v) => { const m = {}; for (const x of L) { const c = k(x) || '(em branco)'; m[c] = (m[c] || 0) + (v ? v(x) : 1); } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const tabela = (rot, L, tot, f) => tab([rot, 'Quantidade', '%'], L.slice(0, 15).map(([k, v]) => [k, f ? f(v) : N(v), tot ? P(pc(v / tot)) : '–'])) + (L.length > 15 ? '\n\nMostrei os 15 maiores, de ' + L.length + '.' : '');
  const precisa = (id, nome) => { if (!nomeTela(id)) erro('Seu usuário não tem a tela ' + nome + '. Peça o acesso ao administrador.'); }, carregando = () => erro('Esses dados ainda estão carregando. Tente de novo em instantes.');
  const espera = ms => new Promise(r => setTimeout(r, ms)), ate = async (f, n) => { for (let i = 0; i < (n || 30); i++) { const v = f(); if (v) return v; await espera(300); } return f(); };

  async function rDefeitos(q) {
    precisa('def-painel', 'Atualização de defeitos'); const R = await ate(D.def) || carregando(), F = q.filtros, p = q.periodo; if (p && p.de > R.ult) erro('Ainda não há defeitos ' + noPer(p) + '. A base do SISCO vai até ' + br(R.ult) + '.'); if (p && p.ate < R.primeira) erro('A base de defeitos começa em ' + br(R.primeira) + '.');
    const dia = p ? menor(p.ate, R.ult) : R.ult, todos = D.defEm(dia, () => true).A.map(r => r.o), mun = citado(q, todos.map(o => o.mun).filter(m => !F.base || nk(m) !== nk(F.base))), tipo = citado(q, todos.map(o => o.tipo)), pri = (q.t.match(/\bP[123]\b/) || [])[0] || (tem(q, /\bPRIORIDADE ALTA\b/) ? 'P1' : tem(q, /\bPRIORIDADE MEDIA\b/) ? 'P2' : tem(q, /\bPRIORIDADE BAIXA\b/) ? 'P3' : null), tat = tem(q, /\bTATICO\b/);
    const f = o => (!F.base || nk(o.dist) === nk(F.base)) && (!mun || nk(o.mun) === nk(mun)) && (!tipo || nk(o.tipo) === nk(tipo)) && (!pri || nk(o.pri).startsWith(pri)) && (!tat || /TATICO/.test(nk(o.tat))), S = D.defEm(dia, f), rot = [F.base && 'distrital ' + F.base, mun && 'município ' + mun, tipo && 'tipo ' + tipo, pri && 'prioridade ' + pri, tat && 'Prioridade Tático'].filter(Boolean).join(' · ');
    let t = 'Defeitos em tratativa em ' + br(dia) + (rot ? ' · ' + rot : '') + ': **' + N(S.tot) + '**. Nesse dia entraram ' + N(S.ent) + ' e saíram ' + N(S.res) + '.';
    const de = p && p.de !== p.ate ? (p.de < R.primeira ? R.primeira : p.de) : dia.slice(0, 8) + '01'; let en = 0, sa = 0; for (let d = de; d <= dia; d = mais(d, 1)) { const s = D.defEm(d, f); en += s.ent; sa += s.res; } t += '\n\nDe ' + dm(de) + ' a ' + dm(dia) + ': entraram **' + N(en) + '** e foram resolvidos **' + N(sa) + '**.';
    const ven = S.A.filter(r => r.o.venc && r.o.venc < dia).reduce((s, r) => s + r.m, 0); if (tem(q, /\bVENCID|\bATRASAD/)) t += '\n\nCom vencimento antes de ' + dm(dia) + ': **' + N(ven) + '**.';
    const G = tem(q, /\bTIPOS?\b/) && !tipo ? ['Tipo', o => o.tipo] : tem(q, /\bPRIORIDADES?\b/) && !pri && !tat ? ['Prioridade', o => o.pri] : tem(q, /\bMUNICIPIOS?\b|\bCIDADES?\b/) && !mun ? ['Município', o => o.mun] : tem(q, /\bCAUSAS?\b/) ? ['Defeito', o => o.desc] : tem(q, /\bPI\b/) ? ['PI', o => o.sigla] : F.base ? ['Tipo', o => o.tipo] : ['Distrital', o => o.dist];
    if (S.tot) t += tabela(G[0], somaPor(S.A, r => G[1](r.o), r => r.m), S.tot); return t + confira(tem(q, /\bLISTA|\bVENCID/) ? 'def-lista' : 'def-painel', 'def-evolucao');
  }

  const mesesDe = (q, L) => { const p = q.periodo; if (!p) return null; const r = L.filter(m => m >= p.de.slice(0, 7) && m <= p.ate.slice(0, 7)); if (!r.length) erro('Não há dados desse assunto nesse período. Os meses com dados vão de ' + mm(L[0]) + ' a ' + mm(L[L.length - 1]) + '.'); return r; };
  async function rTempo(q) {
    precisa('tm-geral', 'TME / TMD'); const T = await ate(D.tm) || carregando(), F = q.filtros, M = mesesDe(q, T.meses), mesmo = q.periodo && (q.periodo.de.slice(8) !== '01' || (q.periodo.ate !== fimMes(q.periodo.ate.slice(0, 7)) && q.periodo.ate < T.ult));
    const nomes = uni(T.L.map(x => x.a)), curto = a => D.tmCurto(a), SIN = [[/\bEMERGENCIA/, /^SEMFLENG/], [/\bCORTES?\b/, /^SUSPFORN/], [/\bRELIGAC\w*/, /^RELIGABT/], [/\bLIGACAO NOVA\b/, /^LIGANOVA/], [/\bINSPECAO\b/, /^INSPTECN/], [/\bMISCELANEA|\bMISTEC\b/, /^MISTEC/], [/\bDESLIGAMENTO\b/, /^DSBTPDCL/], [/\bMUDANCA DE MEDIDOR/, /^MUDMEDLC/], [/\bORCAMENTO\b/, /^ORCNXBTN/], [/\bPODAS?\b/, /PODA/i]], sn = SIN.find(x => x[0].test(q.t)), at = (sn && nomes.find(a => sn[1].test(a))) || nomes.find(a => limpo(curto(a)).trim().length > 4 && limpo(q.t).includes(limpo(curto(a)))) || null;
    const ok = x => (!M || M.includes(x.m)) && (!F.base || nk(x.b) === nk(F.base)) && (!q.equipes.length || q.equipes.includes(x.rec)) && (!F.tipo || nk(D.tipo(x.rec)) === nk(F.tipo)) && (!F.coordenador || nk(D.coord(x.rec)) === nk(F.coordenador)) && (!at || x.a === at), g = D.tmSoma(x => ok(x) ? 'g' : null).g; if (!g) erro('Não achei tempos com esses filtros.');
    const e = v => v && v[1] ? v[0] / v[1] : null, d = v => v && v[3] ? v[2] / v[3] : null, f = D.tmF, G = q.grupo === 'equipe' || (q.ordem && !q.grupo) ? ['Equipe', x => x.rec] : q.grupo === 'mes' ? ['Mês', x => x.m] : tem(q, /\bATIVIDADES?\b|\bSERVICOS?\b/) ? ['Atividade', x => curto(x.a)] : q.grupo === 'coordenador' ? ['Coordenador', x => D.coord(x.rec)] : q.grupo === 'tipo' ? ['Tipo', x => D.tipo(x.rec)] : q.equipes.length || F.base ? ['Atividade', x => curto(x.a)] : ['Base', x => nk(x.b) || '(sem base)'], tmd = tem(q, /\bTMD\b|\bDESLOCAMENTO\b/) && !tem(q, /\bTME\b/), v = tmd ? d : e;
    let L = Object.entries(D.tmSoma(x => ok(x) ? G[1](x) : null)); const minimo = G[0] === 'Equipe' ? 30 : 0; if (minimo) L = L.filter(x => x[1][1] >= minimo); L.sort((a, b) => G[0] === 'Mês' ? (a[0] < b[0] ? -1 : 1) : G[0] === 'Atividade' ? b[1][1] - a[1][1] : q.ordem === 'melhor_primeiro' ? v(a[1]) - v(b[1]) : v(b[1]) - v(a[1]));
    const quando = !M ? 'de ' + mm(T.meses[0]) + ' a ' + mm(T.meses[T.meses.length - 1]) : M.length === 1 ? 'em ' + mm(M[0]) : 'de ' + mm(M[0]) + ' a ' + mm(M[M.length - 1]), max = G[0] === 'Mês' ? 24 : 10;
    return 'Tempos ' + quando + quem(F) + (q.equipes.length ? ' · ' + q.equipes.join(', ') : '') + (at ? ' · ' + curto(at) : '') + ':\n\n- **TME (execução):** ' + f(e(g)) + '\n- **TMD (deslocamento):** ' + f(d(g)) + '\n- **Atividades:** ' + N(g[1]) + (mesmo ? '\n\nOs tempos são guardados por mês, então mostrei o mês inteiro.' : '') + tab([G[0], 'TME', 'TMD', 'Atividades'], L.slice(0, max).map(([k, x]) => [G[0] === 'Mês' ? mm(k) : k, f(e(x)), f(d(x)), N(x[1])])) + (L.length > max ? '\n\nMostrei ' + max + ' de ' + L.length + '.' : '') + (minimo ? '\n\nSó entram na lista equipes com 30 atividades ou mais.' : '') + '\n\nTempos em minutos e segundos. Base até ' + br(T.ult) + '.' + confira(q.equipes.length || G[0] === 'Equipe' ? 'tm-prefixo' : G[0] === 'Atividade' ? 'tm-detalhe' : 'tm-geral');
  }

  async function rMix(q) {
    const K = q.assunto, TL = { normal: 'mix-normal', mistec: 'mix-mistec', corte: 'mix-corte' }[K]; precisa(TL, 'Mix GSTC'); const M = await ate(D.mix) || carregando(), F = q.filtros, p = q.periodo || { de: M.ult.slice(0, 7) + '-01', ate: M.ult }; if (p.de > M.ult) erro('Ainda não há dados do Mix ' + noPer(p) + '. A base vai até ' + br(M.ult) + '.');
    const LOC = D.mixLoc, loc = K === 'corte' ? Object.keys(LOC).find(k => limpo(q.t).includes(limpo(LOC[k]))) : null, R = [], ds = M.ds.filter(d => d >= p.de && d <= p.ate); if (!ds.length) erro('Não há dados do Mix ' + noPer(p) + '.');
    for (const d of ds) { const o = M.dias[d], s = o[K === 'normal' ? 'n' : K === 'mistec' ? 'm' : 'c'] || {}; for (const r in s) { if (K === 'normal' && D.mixFora(r)) continue; const b = D.mixBase(o, r); if (!b || (F.base && nk(b) !== nk(F.base)) || (q.equipes.length && !q.equipes.includes(r)) || (F.tipo && nk(D.tipo(r)) !== nk(F.tipo)) || (F.coordenador && nk(D.coord(r)) !== nk(F.coordenador))) continue;
      if (K === 'normal') R.push({ d, r, b, q: s[r], v: 0 }); else if (K === 'mistec') for (const g in s[r]) R.push({ d, r, b, k: g, v: s[r][g][0], q: s[r][g][1] }); else for (const l in s[r]) if (loc ? l === loc : 'DMPR'.includes(l)) R.push({ d, r, b, k: LOC[l], q: s[r][l][0], v: s[r][l][1], c: s[r][l][2] }); } }
    const Q = R.reduce((s, x) => s + x.q, 0), V = R.reduce((s, x) => s + x.v, 0), C = R.reduce((s, x) => s + (x.c || 0), 0); if (!R.length) erro('Não achei registro com esse período e esses filtros.');
    const per = noPer({ de: ds[0], ate: ds[ds.length - 1] }), cab = quem(F) + (q.equipes.length ? ' · ' + q.equipes.join(', ') : '') + (loc ? ' · ' + LOC[loc] : ''), t0 = K === 'normal' ? 'OS Normal ' + per + cab + ': **' + N(Q) + '**, média de ' + N(Q / new Set(R.map(x => x.d)).size) + ' por dia com registro.' : K === 'mistec' ? 'Miscelânea técnica ' + per + cab + ': **' + R$(V) + '**, em ' + plural(Q, 'serviço', 'serviços') + '. Média de ' + R$(V / Q) + ' por serviço.' : 'Cortes ' + per + cab + ': **' + N(Q) + '**, com ' + R$(V) + (C ? ' e média de ' + R$(V / C) + ' por corte com preço' : '') + '.';
    const G = q.grupo === 'equipe' || (q.ordem && !q.grupo) ? ['Equipe', x => x.r] : q.grupo === 'dia' ? ['Dia', x => x.d] : q.grupo === 'mes' ? ['Mês', x => x.d.slice(0, 7)] : q.grupo === 'coordenador' ? ['Coordenador', x => D.coord(x.r)] : q.grupo === 'tipo' && K !== 'corte' ? ['Tipo', x => D.tipo(x.r)] : K === 'mistec' && (tem(q, /\bSERVICOS?\b|\bCODIGOS?\b/) || q.equipes.length || F.base) ? ['Serviço', x => x.k] : K === 'corte' && !loc && q.grupo !== 'base' ? ['Local do corte', x => x.k] : q.equipes.length ? ['Dia', x => x.d] : F.base ? ['Equipe', x => x.r] : ['Base', x => x.b], crono = /Dia|Mês/.test(G[0]), val = K === 'mistec' ? x => x.v : x => x.q;
    const S = {}; for (const x of R) { const k = G[1](x) || '(em branco)', e = S[k] || (S[k] = { q: 0, v: 0 }); e.q += x.q; e.v += x.v; } const L = Object.entries(S).sort((a, b) => crono ? (a[0] < b[0] ? -1 : 1) : q.ordem === 'pior_primeiro' ? val(a[1]) - val(b[1]) : val(b[1]) - val(a[1])), max = crono ? 31 : 10, T = K === 'mistec' ? V : Q;
    return t0 + tab([G[0], 'Quantidade'].concat(K === 'normal' ? [] : ['Valor']).concat('%'), L.slice(0, max).map(([k, e]) => [G[0] === 'Dia' ? dm(k) + ' ' + sem(k) : G[0] === 'Mês' ? mm(k) : k, N(e.q)].concat(K === 'normal' ? [] : [R$(e.v)]).concat(T ? P(pc(val(e) / T)) : '–'))) + (L.length > max ? '\n\nMostrei ' + max + ' de ' + L.length + '.' : '') + (K === 'corte' && !loc ? '\n\nContam os cortes em disjuntor, medidor, poste e ramal.' : '') + confira(TL);
  }

  async function rTrafos(q) {
    precisa('trf-indice', 'Trafos reincidentes'); const T = await ate(D.trf) || carregando(), F = q.filtros, teste = '\n\nEssa tela está em teste: não use para cobrança ainda. Base de interrupções até ' + br(T.ult) + '.', num = (q.t.match(/\b\d{5,8}\b/) || [])[0];
    if (num) { const id = num.padStart(7, '0'), L = T.P[id], e = T.eqs.find(x => x.t === id), b = T.bl.find(x => x.t === id); if (!L && !e) erro('Não achei o trafo ' + num + ' na base de trafos.');
      const r = (L || []).filter(n => n.re).length; return 'Trafo **' + id + '** · ' + ((L && L[L.length - 1].mun) || e.mun || 'sem município') + (T.secT[id] ? ' · ' + T.secT[id] : '') + ':\n\n- **Saídas em ' + T.ini.slice(0, 4) + ':** ' + N((L || []).length) + '\n- **Notas reincidentes:** ' + N(r) + (L ? '\n- **Última saída:** ' + br(L[L.length - 1].d) + ', causa ' + L[L.length - 1].cau : '') + '\n- **Serviço:** ' + (e ? { CONCLUIDO: 'concluído', PARCIAL: 'parcial', PENDENTE: 'pendente' }[e.st] + (e.d ? ' em ' + br(e.d) : '') + (e.eq ? ', por ' + e.eq : '') : 'nenhum registrado') + (e && e.ef ? '\n- **Depois do serviço:** ' + ({ R: 'voltou a sair em até 90 dias', A: 'em observação até ' + br(e.fimObs), N: 'não reincidiu' }[e.ef]) : '') + (b ? '\n- **Situação:** precisa de blindagem (' + b.re + ' reincidências nos últimos 90 dias)' : '') + (L ? tab(['Saída', 'Causa', 'Clientes', 'Reincidente'], L.slice(-8).reverse().map(n => [br(n.d), n.cau, N(n.cl), n.re ? 'sim' : 'não'])) : '') + teste + confira('trf-indice'); }
    const mun = citado(q, T.N.map(n => n.mun).filter(m => !F.base || !igual(m, F.base))), okT = (t, m) => (!F.base || igual(T.secT[t], F.base)) && (!mun || nk(m) === nk(mun)), rot = (F.base ? ' · seccional ' + F.base : '') + (mun ? ' · ' + mun : '');
    if (tem(q, /\bCOBRAR\b|\bFALTA\w*\b|\bBLINDAR\b|\bPRECISA\w*\b|\bPIOR|\bMAIS REINCID|\bQUAIS\b|\bTOP\b/) && !tem(q, /\bINDICE\b/)) { const L = T.bl.filter(b => okT(b.t, b.mun)); return '**' + N(L.length) + '** trafos ainda precisam de blindagem' + rot + '. São os que reincidiram nos últimos 90 dias e não tiveram serviço concluído depois da última saída.' + (L.length ? tab(['Trafo', 'Município', 'Reincidências', 'Última saída', 'Causa principal'], L.slice(0, 10).map(b => [b.t, b.mun, N(b.re), br(b.ult), b.cau])) : '') + teste + confira('trf-indice', 'trf-painel'); }
    if (tem(q, /\bBLINDA\w+|\bFUNCIONOU\b|\bEFETIV\w+|\bACOES\b/) && !tem(q, /\bINDICE\b/)) { const E = T.eqs.filter(e => okT(e.t, e.mun)), c = E.filter(e => e.st === 'CONCLUIDO'), n = k => c.filter(e => e.ef === k).length, base = n('R') + n('A') + n('N'); return 'Blindagem de trafos em ' + T.ano + rot + ':\n\n- **Trafos trabalhados:** ' + N(E.length) + '\n- **Concluídos:** ' + N(c.length) + '\n- **Não reincidiram:** ' + N(n('N')) + '\n- **Em observação:** ' + N(n('A')) + '\n- **Voltaram a sair em 90 dias:** ' + N(n('R')) + (base ? '\n- **Funcionou:** ' + P(pc((base - n('R')) / base)) + ' (sem contar como falha os que estão em observação)' : '') + teste + confira('trf-painel'); }
    const ind = (a, b, f) => { const S = T.N.filter(n => n.d >= a && n.d <= b && okT(n.t, n.mun) && (!f || f(n))), r = S.filter(n => n.re).length, k = new Set(S.map(n => n.t)).size; return { r, k, n: S.length, v: k ? r / k : null }; }, Ms = mesesDe(q, T.meses), varios = q.grupo === 'mes' || (Ms && Ms.length > 1), m = Ms ? Ms[Ms.length - 1] : T.meses[T.meses.length - 1], mi = x => ind(x + '-01', menor(fimMes(x), T.ult)), a = varios ? ind((Ms || T.meses)[0] + '-01', menor(fimMes(m), T.ult)) : mi(m), ano = ind(T.ini, T.ult);
    return 'Índice de reincidência de trafos ' + (varios ? 'de ' + mm((Ms || T.meses)[0]) + ' a ' + mm(m) : 'em ' + mm(m)) + rot + ': **' + P(pc(a.v)) + '**, com ' + N(a.r) + ' notas reincidentes e ' + N(a.k) + ' trafos que falharam.' + (varios ? '' : ' No ano, está em ' + P(pc(ano.v)) + '.') + (!varios && m === T.ult.slice(0, 7) && T.ult < fimMes(m) ? '\n\nO mês está em andamento, com dados até ' + dm(T.ult) + '.' : '')
      + (varios || F.base || mun ? tab(['Mês', 'Índice', 'Notas reincidentes', 'Trafos que falharam'], (varios ? Ms || T.meses : T.meses.slice(-6)).map(x => { const i = mi(x); return [mm(x), P(pc(i.v)), N(i.r), N(i.k)]; })) : tab(['Seccional', 'Índice', 'Notas reincidentes', 'Trafos que falharam'], uni(Object.values(T.secT)).map(s => [s, ind(m + '-01', menor(fimMes(m), T.ult), n => T.secT[n.t] === s)]).filter(x => x[1].k).sort((x, y) => y[1].v - x[1].v).map(([s, i]) => [s, P(pc(i.v)), N(i.r), N(i.k)]))) + teste + confira('trf-indice');
  }

  async function rNotif(q) {
    precisa('not-painel', 'Alerta de notificações'); const T = await ate(() => { const x = D.not(); return x.ok ? x : null; }) || carregando(), F = q.filtros, num = (q.t.match(/\b\d{3,6}[- ]20\d\d\b/) || [])[0], p = q.periodo, valor = L => L.reduce((s, n) => s + (+n.valor || 0), 0), dt = s => s ? br(String(s).slice(0, 10)) : '–';
    if (!T.L.length) erro('Ainda não há notificações na base.'); if (num) { const n = T.L.find(x => nk(x.numero) === num.replace(' ', '-')); if (!n) erro('Não achei a notificação ' + num + '.'); return 'Notificação **' + n.numero + '**:\n\n- **Status:** ' + n.status + '\n- **Etapa:** ' + T.nmEtapa[T.etapa(n)] + '\n- **Equipe:** ' + (n.equipe || '–') + '\n- **Base:** ' + (n.lideranca || '–') + '\n- **Motivo:** ' + (n.motivo || '–') + '\n- **Processo:** ' + (n.processo || '–') + '\n- **Emissão:** ' + dt(n.emissao) + '\n- **Prazo:** ' + dt(n.prazo) + '\n- **Valor:** ' + R$(+n.valor || 0) + confira('not-lista'); }
    const deb = tem(q, /\bDEBIT\w*|\bNOTAS? DE DEBITO\b/), ok = n => (!F.base || igual(n.lideranca, F.base)) && (!q.equipes.length || q.equipes.some(e => limpo(n.equipe).includes(limpo(e)))) && (!p || ((deb ? T.debEm(n) : n.emissao) || '').slice(0, 10) >= p.de && ((deb ? T.debEm(n) : n.emissao) || '').slice(0, 10) <= p.ate), A = (deb ? T.rateio(T.L.filter(T.ehDeb)) : T.L.filter(n => p || n.ativa)).filter(ok), rot = (F.base ? ' · base ' + F.base : '') + (q.equipes.length ? ' · ' + q.equipes.join(', ') : '') + (p ? (deb ? ' · emitidos ' : ' · emitidas ') + noPer(p) : '');
    if (!A.length) return 'Não há ' + (deb ? 'débitos' : p ? 'notificações' : 'notificações em aberto') + rot + '.' + confira('not-lista'); const M = tem(q, /\bMOTIVOS?\b|\bPOR ?QUE\b/) || q.equipes.length ? ['Motivo', n => n.motivo] : q.grupo === 'equipe' || q.ordem || F.base ? ['Equipe', n => n.equipe] : tem(q, /\bSTATUS\b|\bSITUACAO\b/) ? ['Status', n => n.status] : tem(q, /\bPROCESSOS?\b/) ? ['Processo', n => n.processo] : ['Base', n => n.lideranca];
    let t; if (deb) t = 'Débitos de notificações' + rot + ': **' + N(A.length) + '**, somando **' + R$(valor(A)) + '**.'; else if (p) t = 'Notificações' + rot + ': **' + N(A.length) + '**, somando **' + R$(valor(A)) + '**. Em aberto no SAMS: ' + N(A.filter(n => n.ativa).length) + '.'; else { const al = A.filter(T.nosso), x = f => al.filter(n => T.faixa(n) === f).length; t = 'Notificações em aberto no SAMS' + rot + ': **' + N(A.length) + '**, somando ' + R$(valor(A)) + '.\n\n- **Aguardando nossa resposta:** ' + N(al.length) + ', com ' + R$(valor(al)) + ' em jogo\n- **Vencidas sem resposta:** ' + N(x('venc')) + '\n- **Vencem em até 24 h:** ' + N(x('h24')) + '\n- **Vencem em 24 a 48 h:** ' + N(x('h48')) + '\n- **No prazo:** ' + N(x('ok')); }
    if (tem(q, /\bLIST|\bQUAIS\b|\bVENCID|\bVENCE/) && !deb && !p) { const L = A.filter(T.nosso).sort((a, b) => String(a.prazo) < String(b.prazo) ? -1 : 1); t += tab(['Número', 'Prazo', 'Equipe', 'Motivo'], L.slice(0, 15).map(n => [n.numero, dt(n.prazo), n.equipe || '–', n.motivo || '–'])) + (L.length > 15 ? '\n\nMostrei 15 de ' + L.length + '.' : ''); } else t += tabela(M[0], somaPor(A, M[1]), A.length);
    return t + (T.meta && T.meta.capturaEm ? '\n\nPrazos do SAMS capturados em ' + dt(T.meta.capturaEm) + '.' : '') + confira('not-painel', 'not-lista');
  }

  async function rConting(q) {
    const pz = q.assunto === 'prazos'; precisa(pz ? 'prazos' : 'contingencia', pz ? 'Farol de Prazos' : 'Gestão de Contingência'); const T = await D.ct(); if (!T.ok) erro('Não consegui falar com o banco agora. Tente de novo em instantes.'); if (!T.rows.length) erro('A base da Gestão de Contingência está vazia agora. Ela é enviada em Atualizar com o SIGA.');
    const F = q.filtros, sg = siglas(), nb = v => sg[nk(v)] || nk(v), cid = citado(q, T.rows.map(r => r.cidade).filter(c => !F.base || nk(c) !== nk(F.base))), L = T.rows.filter(r => (!F.base || nb(r.base) === nb(F.base)) && (!cid || r.cidade === cid) && (!q.equipes.length || q.equipes.includes(r.rec)) && (!F.tipo || nk(r.tEq) === nk(F.tipo))), n = f => N(L.filter(f).length), ab = L.filter(r => !r.done), rot = (F.base ? ' · base ' + F.base : '') + (cid ? ' · ' + cid : '') + (q.equipes.length ? ' · ' + q.equipes.join(', ') : ''); if (!L.length) erro('Não achei atividades com esses filtros.');
    const G = q.grupo === 'equipe' || q.ordem || q.equipes.length ? ['Equipe', r => r.rec] : tem(q, /\bCIDADES?\b|\bMUNICIPIOS?\b/) && !cid ? ['Cidade', r => r.cidade] : tem(q, /\bTIPOS?\b|\bSERVICOS?\b/) ? ['Serviço', r => r.tipo] : F.base ? ['Equipe', r => r.rec] : ['Base', r => nb(r.base)], v = k => r => T.venc(r, T.ag) === k;
    return (pz ? 'Farol de Prazos' + rot + ':\n\n- **Prazo vencido:** ' + n(v('Prazo Vencido')) + '\n- **Vence hoje:** ' + n(v('Vencimento Hoje')) + '\n- **A vencer:** ' + n(v('A Vencer')) + '\n- **Concluído:** ' + n(v('Concluído')) : 'Gestão de Contingência' + rot + ':\n\n- **Atividades:** ' + N(L.length) + '\n- **Concluídas:** ' + n(r => r.done) + ' (' + P(pc((L.length - ab.length) / L.length)) + ')\n- **Clientes afetados:** ' + N(L.reduce((s, r) => s + r.cli, 0)) + '\n- **Acima de 24 h em aberto:** ' + n(r => T.a24(r, T.ag))) + tabela(G[0] + (pz ? ' · vencidos' : ''), somaPor(pz ? L.filter(v('Prazo Vencido')) : L, G[1]), 0).replace(/ \| %/g, '').replace('|---|---|---|', '|---|---|').replace(/ \| – \|/g, ' |') + '\n\nOs prazos são contados até este momento.' + (q.periodo ? ' Essa base guarda só o último envio, então não filtrei por data.' : '') + confira(pz ? 'prazos' : 'contingencia');
  }

  /* ---------- Fiscalização, Jornada em Campo e Produção CGB: mesmas linhas e contas das telas ---------- */
  const hm2 = m => m == null || isNaN(m) ? '–' : String(Math.floor(Math.round(m) / 60) % 24).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0'), du2 = m => { if (m == null || isNaN(m)) return '–'; m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const p1 = (a, b) => b ? P(pc(a / b)) : '–', junta = (L, f) => { const m = {}; for (const x of L) { const k = f(x) || '(em branco)'; (m[k] = m[k] || []).push(x); } return Object.entries(m); }, mediaDe = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
  const semDados = (q, G, nome) => { if (!G) erro('Ainda não há dados de ' + nome + '.'); if (q.periodo && q.periodo.de > G.ult) erro('Ainda não há dados de ' + nome + ' ' + noPer(q.periodo) + '. O último dia com dados é ' + br(G.ult) + '.'); };
  /* o período mostrado começa no primeiro dia que tem dado */
  const inicioReal = G => { const d = G.L.reduce((m, x) => !m || x.d < m ? x.d : m, ''); if (d && d > mais(G.de, 6)) G.de = d; };
  const sobra = (n, max) => n > max ? '\n\nMostrei ' + max + ' de ' + n + '.' : '';

  async function rGere(q) {
    precisa('gere', 'Equipes em Campo'); const p = q.periodo, F = q.filtros, G = await window.GERE_DADOS(p && p.de, p && p.ate); semDados(q, G, 'Fiscalização'); inicioReal(G);
    const cit = f => citado(q, G.L.map(f)), sup = tem(q, /\bSUPERVISOR|\bFISCA(L|IS) DO\b/) || cit(x => x.sup) ? cit(x => x.sup) : null, L = G.L.filter(x => (!F.base || igual(x.b, F.base)) && (!q.equipes.length || q.equipes.includes(x.r)) && (!sup || x.sup === sup) && (!F.coordenador || igual(x.coo, F.coordenador))), c = G.conta(L), per = noPer({ de: G.de, ate: G.ate }), rot = (F.base ? ' · base ' + F.base : '') + (sup ? ' · supervisor(a) ' + sup : '') + (F.coordenador ? ' · coordenador(a) ' + F.coordenador : '') + (q.equipes.length ? ' · ' + q.equipes.join(', ') : '');
    if (!c.prev) erro('Não há equipe da Fiscalização prevista ' + per + rot + '.');
    const umDia = G.de === G.ate, g = q.grupo === 'dia' || (q.equipes.length === 1 && !umDia) ? ['Dia', x => x.d] : tem(q, /\bSUPERVISOR(ES)?\b/) && !sup ? ['Supervisor', x => x.sup] : q.grupo === 'coordenador' ? ['Coordenador', x => x.coo] : q.grupo === 'equipe' || q.ordem || F.base || sup || q.equipes.length ? ['Equipe', x => x.r] : ['Base', x => x.b], dia = g[0] === 'Dia', nome = k => dia ? dm(k) + ' ' + sem(k) : k, max = dia ? 31 : 12, fim = '\n\nDados até ' + br(G.ult) + '.' + confira('gere');
    if (tem(q, /\bAPROVEITAMENTO\b|\bHORAS PRODUZIDAS\b|\bPARADA\b/)) {
      const a = G.aprov(L); if (!a.n) erro('Não há jornada fechada para calcular o aproveitamento ' + per + rot + '.'); const R = junta(L, g[1]).map(([k, l]) => [k, G.aprov(l)]).filter(x => x[1].n).sort((x, y) => dia ? (x[0] < y[0] ? -1 : 1) : q.ordem === 'melhor_primeiro' ? y[1].p - x[1].p : x[1].p - y[1].p);
      return 'Aproveitamento da Fiscalização ' + per + rot + ': **' + P(pc(a.p)) + '** da jornada em serviço.\n\n- **Em serviço:** ' + du2(a.pr / a.n) + ' por dia de equipe\n- **Parada:** ' + du2(a.pa / a.n) + '\n- **Deslocamento:** ' + du2(a.m.D / a.n) + '\n- **Fiscalizações:** ' + N(a.nF) + tab([g[0], 'Aproveitamento', 'Em serviço por dia', 'Parada por dia'], R.slice(0, max).map(([k, x]) => [nome(k), P(pc(x.p)), du2(x.pr / x.n), du2(x.pa / x.n)])) + sobra(R.length, max) + fim;
    }
    if (tem(q, /\bINDISP\w*|\bFALTA\w*|\bFALTOU\b|\bMOTIVOS?\b|\bNAO (INICI\w+|SAI\w+|TRABALH\w+)\b/)) {
      const perd = L.filter(x => x.prev && x.perdeu), tb = perd.length && perd.length <= 15 ? tab(['Equipe', 'Dia', 'Motivo'], perd.map(x => [x.r, dm(x.d), x.oc.m])) : perd.length ? tabela('Motivo', somaPor(perd, x => x.oc.m), perd.length) : '', E = perd.length > 15 ? tab([g[0], 'Dias perdidos', '% do previsto'], junta(L, g[1]).map(([k, l]) => [k, G.conta(l)]).filter(x => x[1].falta + x[1].indisp).sort((x, y) => (y[1].falta + y[1].indisp) - (x[1].falta + x[1].indisp)).slice(0, max).map(([k, x]) => [nome(k), N(x.falta + x.indisp), p1(x.falta + x.indisp, x.prev)])) : '';
      return 'Fiscalização ' + per + rot + ': **' + N(c.nao) + '** de ' + N(c.prev) + ' saídas previstas não iniciaram (' + p1(c.nao, c.prev) + ').\n\n- **Falta ou indisponibilidade, sem fiscalizar:** ' + N(c.ind) + '\n- **Só outros serviços ou pré-inspeção:** ' + N(c.out) + '\n- **Sem registro no SIGA:** ' + N(c.sem) + '\n\nDias de equipe perdidos: **' + N(c.falta + c.indisp) + '**, sendo ' + plural(c.falta, 'falta', 'faltas') + ' e ' + plural(c.indisp, 'indisponibilidade', 'indisponibilidades') + '.' + tb + E + fim;
    }
    const cab = 'Início da Fiscalização ' + per + rot + ': **' + p1(c.ok, c.ini) + '** saíram até 08:30 (' + N(c.ok) + ' de ' + N(c.ini) + ').\n\n- **Horário médio da 1ª atividade:** ' + hm2(mediaDe(c.hs)) + '\n- **Atrasadas:** ' + N(c.atr) + '\n- **Previstas:** ' + N(c.prev) + '\n- **Não iniciaram:** ' + N(c.nao) + ' (' + p1(c.nao, c.prev) + ')', ST = { OK: 'no horário', ATR: 'atrasada', IND: 'falta ou indisponível', OUT: 'só outros serviços', PI: 'só pré-inspeção', SEM: 'sem registro' };
    if (q.equipes.length || umDia && (F.base || sup)) { const V = L.filter(x => x.prev).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.fs || 9e4) - (b.fs || 9e4)); return cab + tab(['Equipe', 'Dia', '1ª atividade', 'Situação'], V.slice(0, 31).map(x => [x.r, dm(x.d) + ' ' + sem(x.d), hm2(x.fs), x.st === 'IND' && x.oc ? x.oc.m : ST[x.st] || '–'])) + sobra(V.length, 31) + fim; }
    const R = junta(L, g[1]).map(([k, l]) => [k, G.conta(l)]).filter(x => x[1].prev).sort((x, y) => dia ? (x[0] < y[0] ? -1 : 1) : (q.ordem === 'melhor_primeiro' ? -1 : 1) * ((x[1].ini ? x[1].ok / x[1].ini : 0) - (y[1].ini ? y[1].ok / y[1].ini : 0)));
    return cab + tab([g[0], 'Até 08:30', 'Média', 'Iniciaram', 'Previstas'], R.slice(0, max).map(([k, x]) => [nome(k), p1(x.ok, x.ini), hm2(mediaDe(x.hs)), N(x.ini), N(x.prev)])) + sobra(R.length, max) + fim;
  }

  async function rJornada(q) {
    precisa('gom-jornada', 'Jornada em Campo'); const ar = tem(q, /\bGSTC\b/) ? 'GSTC' : tem(q, /\bGERE\b|\bFISCALIZ/) ? 'GERE' : q.equipes.length ? D.ger(q.equipes[0]) || 'GOMAN' : 'GOMAN', p = q.periodo, F = q.filtros, G = await window.GOM_DADOS(ar, p && p.de, p && p.ate); semDados(q, G, 'Jornada em Campo'); inicioReal(G);
    const tipo = citado(q, G.L.map(x => x.q.t)), ct = citado(q, G.L.map(x => x.q.ct)), L = G.L.filter(x => (!F.base || igual(x.q.b, F.base)) && (!q.equipes.length || q.equipes.includes(x.r)) && (!tipo || x.q.t === tipo) && (!ct || x.q.ct === ct)), rot = (F.base ? ' · base ' + F.base : '') + (ct ? ' · ' + ct : '') + (tipo ? ' · ' + tipo : '') + (q.equipes.length ? ' · ' + q.equipes.join(', ') : ''), per = noPer({ de: G.de, ate: G.ate }); if (!L.length) erro('Não achei turnos ' + per + rot + '.');
    const c = G.conta(L), g = q.grupo === 'dia' || (q.equipes.length === 1 && G.de !== G.ate) ? ['Dia', x => x.d] : tem(q, /\bTIPOS?\b/) && !tipo ? ['Tipo', x => x.q.t] : q.grupo === 'equipe' || q.ordem || F.base || tipo || ct || q.equipes.length ? ['Equipe', x => x.r] : ['Base', x => x.q.b], dia = g[0] === 'Dia', ini = tem(q, /\bINICI\w*|\bCOMEC\w*|\bATRAS\w*|\bHORARIO\b/), v = x => ini || !G.meta ? (x.av ? x.hr / x.av : null) : x.pm, s = q.ordem === 'melhor_primeiro' ? -1 : 1, max = dia ? 31 : 12;
    const R = junta(L, g[1]).map(([k, l]) => [k, G.conta(l)]).filter(x => dia || v(x[1]) != null).sort((x, y) => dia ? (x[0] < y[0] ? -1 : 1) : s * (v(x[1]) - v(y[1])));
    return 'Jornada em Campo da ' + ar + ' ' + per + rot + ':\n\n- **Início no prazo:** ' + p1(c.hr, c.av) + ' (' + N(c.hr) + ' de ' + N(c.av) + ' turnos)\n- **Horário médio de início:** ' + hm2(c.ini) + '\n- **1ª atividade:** ' + hm2(c.ps) + '\n- **Execução por turno:** ' + du2(c.ex) + (G.meta ? ', com meta de ' + du2(c.meta) + ' (' + (c.pm == null ? '–' : P(pc(c.pm))) + ' da meta)' : '') + '\n- **Deslocamento por turno:** ' + du2(c.dt) + '\n- **Atividades concluídas:** ' + p1(c.cc, c.pv) + '\n- **Turnos previstos sem registro:** ' + N(c.sem) + '\n- **Turnos sem nenhum serviço:** ' + N(c.ss)
      + tab([g[0], 'Início no prazo', 'Execução por turno', 'Concluídas', 'Turnos'], R.slice(0, max).map(([k, x]) => [dia ? dm(k) + ' ' + sem(k) : k, p1(x.hr, x.av), du2(x.ex), p1(x.cc, x.pv), N(x.n)])) + sobra(R.length, max) + '\n\nDados até ' + br(G.ult) + '. O dia de hoje fica fora das médias.' + (dia ? '' : ' A lista está em ordem de ' + (ini || !G.meta ? 'início no prazo' : 'execução em relação à meta') + (s < 0 ? ', da melhor para a pior.' : ', da pior para a melhor.')) + confira('gom-jornada');
  }

  const MANUT = '\n\n**Atenção:** a Produção CGB está em manutenção. Para cobrar e fechar a produção, continue usando o Power BI.';
  async function rProdCgb(q) {
    precisa('prod-goman', 'Produção CGB'); const p = q.periodo, F = q.filtros; if (p && p.ate.slice(0, 7) !== hoje().slice(0, 7)) MUDEI['pg-mes'] = { antes: hoje().slice(0, 7), pos: p.ate.slice(0, 7) }; if (p && p.de.slice(0, 7) !== p.ate.slice(0, 7)) erro('A Produção CGB é calculada mês a mês. Escolha um mês só, por exemplo "produção da GOMAN em novembro".'); const mes = p ? p.ate.slice(0, 7) : null; if (mes && (mes > hoje().slice(0, 7) || mes < '2026-01')) erro('Não há Produção CGB para ' + mm(mes) + '.');
    const ar = tem(q, /\bGOMAN\b/) ? 'GOMAN' : tem(q, /\bGSTC\b/) ? 'GSTC' : tem(q, /\bGERE\b|\bFISCALIZAC/) ? 'GERE' : q.equipes.length ? D.ger(q.equipes[0]) || '' : '', G = await window.CGB_DADOS(mes || hoje().slice(0, 7), ar), sg = siglas(), dUnico = p && p.de === p.ate ? p.de : null, corteUser = p && p.ate !== fimMes(mes) && p.ate < G.D0 ? p.ate : null, D0 = dUnico && dUnico <= hoje() ? dUnico : corteUser || G.D0, nb = x => sg[x] || x;
    const TP = [[/\bCONSTRUCAO SPOT\b|\bSPOT\b/, x => /SPOT/.test(nk(x.q.te)) || /SPOT/.test(nk(x.q.sp)), 'Spot'], [/\bCONSTRUCAO\b/, x => /CONSTRUCAO/.test(nk(x.q.te)), 'Construção'], [/\bPODAS?\b/, x => /PODA/.test(nk(x.q.te)), 'Poda'], [/\bLINHA VIVA\b/, x => nk(x.q.te) === 'LV', 'Linha viva'], [/\bTAT\b|\bEQUIPES? DE MANUTENCAO\b/, x => nk(x.q.te) === 'TAT', 'TAT'], [/\bPLANTAO\b/, x => /PLANTAO/.test(nk(x.q.te)), 'Plantão']].find(x => x[0].test(q.t));
    const L = G.L.filter(l => (!F.base || igual(nb(l.q.b), F.base)) && (!q.equipes.length || q.equipes.includes(l.q.r)) && (!TP || TP[1](l)) && (!F.coordenador || igual(l.q.co, F.coordenador))), rot = (ar ? ' · ' + G.AREA_NM[ar] : '') + (TP ? ' · ' + TP[2] : '') + (F.base ? ' · base ' + F.base : '') + (F.coordenador ? ' · coordenador(a) ' + F.coordenador : '') + (q.equipes.length ? ' · ' + q.equipes.join(', ') : ''); if (!L.length) erro('Não achei equipes na Produção CGB de ' + mm(G.mes) + rot + '.');
    const M = G.medidas(L, D0), falta = M.mPj - M.rAc, proj = tem(q, /\bPROJE\w+/), t0 = dUnico ? 'Produção CGB em ' + br(D0) + rot + ': **' + R$(M.rDia) + '** de ' + R$(M.mDia) + ' de meta (' + p1(M.rDia, M.mDia) + ').' : 'Produção CGB de ' + mm(G.mes) + ', até ' + dm(D0) + rot + ': **' + R$(M.rAc) + '** de ' + R$(M.mAc) + ' de meta (' + p1(M.rAc, M.mAc) + ').';
    const det = (dUnico ? '\n\n- **Acumulado do mês até esse dia:** ' + R$(M.rAc) + ' de ' + R$(M.mAc) + ' (' + p1(M.rAc, M.mAc) + ')' : '\n\n- **Dia ' + dm(D0) + ':** ' + R$(M.rDia) + ' de ' + R$(M.mDia) + ' (' + p1(M.rDia, M.mDia) + ')') + '\n- **Meta do mês:** ' + R$(M.mPj) + '\n- **Projeção do mês:** ' + R$(M.rPj) + ' (' + p1(M.rPj, M.mPj) + ')\n- **' + (falta > 0 ? 'Falta para a meta do mês:** ' + R$(falta) : 'Acima da meta do mês:** ' + R$(-falta));
    const pe = G.porEquipe({ L, D0 }), rt = q.tela === 'prod-goman-rt'; if (q.equipes.length === 1) { const l = L[0], o = pe[0], ds = l.ds.filter(x => x.d <= D0 && (x.m || x.r)).slice(-31); return t0 + det + '\n- **Dias com meta e sem produção:** ' + N(o.zero) + (o.resta && falta > 0 ? '\n- **Precisa fazer por dia:** ' + R$(falta / o.resta) + ', em ' + plural(o.resta, 'dia que resta', 'dias que restam') : '') + tab(['Dia', 'Realizado', 'Meta', '%'], ds.map(x => [dm(x.d) + ' ' + sem(x.d), R$(x.r), R$(x.m), p1(x.r, x.m)])) + MANUT + confira('prod-goman-rx', 'prod-goman-eq'); }
    if (rt) { const R = pe.filter(o => o.mMes > 0 && o.resta && o.mMes > o.re).map(o => [o, (o.mMes - o.re) / o.resta]).sort((a, b) => b[1] - a[1]); return t0 + det + tab(['Equipe', 'Precisa por dia', 'Falta', 'Dias que restam'], R.slice(0, 12).map(([o, v]) => [o.r, R$(v), R$(o.mMes - o.re), N(o.resta)])) + sobra(R.length, 12) + MANUT + confira('prod-goman-rt'); }
    const g = q.grupo === 'dia' ? null : q.grupo === 'equipe' || q.ordem || tem(q, /\bEQUIPES\b/) || (F.base && (ar || TP)) ? ['Equipe', l => l.q.r] : q.grupo === 'coordenador' ? ['Coordenador', l => l.q.co] : tem(q, /\bTIPOS?\b/) || (F.base && !ar) ? ['Tipo de equipe', l => l.q.te] : ar || TP || q.grupo === 'base' ? ['Base', l => nb(l.q.b)] : ['Área', l => G.AREA_NM[l.q.ar]], val = m => dUnico ? [m.rDia, m.mDia] : proj ? [m.rPj, m.mPj] : [m.rAc, m.mAc];
    if (!g) { const ds = G.D.filter(d => d <= D0); return t0 + det + tab(['Dia', 'Realizado', 'Meta', '%'], ds.map(d => { const m = G.medidas(L, d); return [dm(d) + ' ' + sem(d), R$(m.rDia), R$(m.mDia), p1(m.rDia, m.mDia)]; })) + MANUT + confira('prod-goman'); }
    let R = junta(L, g[1]).map(([k, l]) => [k, val(G.medidas(l, D0))]).filter(x => x[1][0] || x[1][1]); if (g[0] === 'Equipe') R = R.filter(x => x[1][1] > 0); if (q.abaixo) R = R.filter(x => x[1][0] < x[1][1]); R.sort((x, y) => (q.ordem === 'melhor_primeiro' ? -1 : 1) * ((x[1][1] ? x[1][0] / x[1][1] : 9) - (y[1][1] ? y[1][0] / y[1][1] : 9)));
    return t0 + det + tab([g[0], proj ? 'Projeção' : 'Realizado', 'Meta', '%'], R.slice(0, 12).map(([k, v]) => [k, R$(v[0]), R$(v[1]), p1(v[0], v[1])])) + sobra(R.length, 12) + MANUT + confira(g[0] === 'Equipe' ? 'prod-goman-eq' : 'prod-goman', 'prod-goman-res');
  }

  function rFeriados(q) {
    const c = X.cadastro(), F = Object.assign({}, (c.cfgBase || {}).feriados, (c.cad || {}).feriados), p = q.periodo && q.periodo.ate >= hoje() ? { de: q.periodo.de, ate: q.periodo.de.endsWith('-01-01') ? q.periodo.de.slice(0, 4) + '-12-31' : fimMes(q.periodo.ate.slice(0, 7)) } : q.periodo || { de: hoje().slice(0, 4) + '-01-01', ate: hoje().slice(0, 4) + '-12-31' }, L = Object.keys(F).filter(d => F[d] && d >= p.de && d <= p.ate).map(d => [d, 'todas', F[d]]).concat(Object.entries((c.cad || {}).feriadosMun || {}).map(([k, v]) => { const m = k.split('|'), d = m.find(x => /^\d{4}-/.test(x)); return [d, m.find(x => x !== d), v]; }).filter(x => x[0] && x[2] && x[0] >= p.de && x[0] <= p.ate)).sort((a, b) => a[0] < b[0] ? -1 : 1);
    return L.length ? 'Feriados cadastrados ' + noPer(p) + ': **' + N(L.length) + '**.' + tab(['Dia', 'Base', 'Feriado'], L.slice(0, 40).map(x => [br(x[0]) + ' ' + sem(x[0]), x[1], typeof x[2] === 'string' ? x[2] : (x[2] && x[2].nome) || 'municipal'])) + confira('cadastros') : 'Não há feriado cadastrado ' + noPer(p) + '.' + confira('cadastros');
  }
  const VAZIAS = new Set('FIZEMOS FIZERAM FEZ FEITO FEITOS FEITAS EXISTE EXISTEM CADASTRADAS CADASTRADOS QUAL QUAIS QUANTO QUANTOS QUANTA QUANTAS COMO ESTA ESTAO FOI FORAM ESSE ESSA ESTE NESTE NESSE NESTA PARA POR COM SEM QUE DOS DAS DE DO DA NO NA NOS NAS EM UM UMA OS AS ATE AO SER SAO TEM TEVE TER HOUVE FICOU MAIS MENOS MUITO MES DIA DIAS ANO HOJE ONTEM ONDE QUEM ME MIM MOSTRE MOSTRA LISTE LISTA DIGA FALE QUERO SABER VER EU VOCE VC CADA TOTAL AGORA ATUAL ULTIMO ULTIMA RESUMO SOBRE EQUIPE EQUIPES BASE BASES CGB SITE TELA CENTRAL INDICADOR INDICADORES NUMERO NUMEROS QUANTIDADE VALOR PASSADO PASSADA SEMANA VAI IR PELA PELO ENTRE CADE FOR'.split(' ').concat(MESES));
  const palavras = (t, min) => uni(nk(t).replace(/[^A-Z0-9]+/g, ' ').split(' ').filter(w => w.length >= (min || 3) && !/^\d{1,2}$|^20\d\d$/.test(w) && !VAZIAS.has(w))).map(w => w === 'LABORATORIO' ? 'LAB' : w.length > 4 ? w.replace(/(OES|AO)$/, '').replace(/S$/, '') : w);
  /* preços da Produção do dia e pontos da UPS */
  function rTabela(q) {
    const ups = q.assunto === 'pontos', id = ups ? 'ups-regras' : 'prd-precos'; precisa(id, ups ? 'Regras da UPS' : 'Preços das atividades'); const F = q.filtros, W = palavras(q.t, 2).filter(w => !/^(UPS|PONTO|PONTUAC|PRECO|VALE|VALEM|CUSTA|CUSTO|REAI|PAGA|PAGO|ATIVIDADE|SERVIC|REGRA|PONTUA|TABELA|CLASSE)/.test(w) && (!F.base || !limpo(F.base).includes(' ' + w)));
    const L = (ups ? D.upsPts().filter(x => !F.base || nk(x.b) === nk(F.base)).map(x => ({ n: x.c, a: x.b, b: x.e, v: x.v })) : D.precos().map(([n, det, v]) => ({ n, b: det, v }))).map(x => Object.assign(x, { s: limpo([x.n, x.b].join(' ')) })), R = W.length ? L.filter(x => W.every(w => x.s.includes(' ' + w))) : [];
    if (!R.length) return (W.length ? 'Não achei "' + W.join(' ').toLowerCase() + '" na tabela de ' + (ups ? 'pontos da UPS' : 'preços') + '. ' : '') + 'Escreva a atividade como ela aparece no SIGA. Por exemplo: ' + (ups ? '"quantos pontos vale CR POSTE em Bacabal?"' : '"qual o preço da religação?"') + confira(id);
    if (!ups) { /* a tabela repete o mesmo serviço para cada detalhe: junta por preço */
      const G = {}; for (const x of R) { const k = x.n + '|' + x.v; (G[k] = G[k] || { n: x.n, v: x.v, d: [] }).d.push(x.b || '(sem detalhe)'); } const V = Object.values(G).sort((a, b) => a.n < b.n ? -1 : a.n > b.n ? 1 : b.v - a.v);
      return 'Preços das atividades, ' + plural(R.length, 'item encontrado', 'itens encontrados') + ':' + tab(['Atividade', 'Conclusão', 'Preço'], V.slice(0, 15).map(x => [x.n, x.d[0] + (x.d.length > 1 ? ' e mais ' + (x.d.length - 1) : ''), R$(x.v)])) + (V.length > 15 ? '\n\nMostrei 15 de ' + V.length + ' preços diferentes. Escreva mais palavras para achar o item certo.' : '') + confira(id);
    }
    R.sort((a, b) => b.v - a.v); return 'Pontos da UPS, ' + plural(R.length, 'item encontrado', 'itens encontrados') + ':' + tab(['Classe', 'Base', 'Estrutura', 'Pontos'], R.slice(0, 15).map(x => [x.n, x.a, x.b, N(x.v, 2)])) + (R.length > 15 ? '\n\nMostrei os 15 de maior valor. Escreva mais palavras para achar o item certo.' : '') + confira(id);
  }
  function rCadastro(q) {
    if (q.equipe) { const u = D.ultima(), r = q.equipe, p = D.pref(r, u) || {}, h = Number.isFinite(p.ini) && Number.isFinite(p.fim) ? hm(p.ini) + ' às ' + hm(p.fim) : 'sem horário cadastrado', J = Array.isArray(p.j) ? p.j.map((x, i) => ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][i] + ' ' + (x ? N(x / 60, x % 60 ? 1 : 0) + ' h' : 'folga')).join(', ') : ''; return 'Cadastro da **' + r + '**:\n\n- **Base:** ' + (p.b || '–') + '\n- **Setor:** ' + (D.ger(r) || '–') + '\n- **Tipo:** ' + (D.tipo(r, u) || '–') + '\n- **Estrutura:** ' + (p.e || '–') + '\n- **Coordenador:** ' + (D.coord(r) || '–') + '\n- **Turno cadastrado:** ' + h + (J ? '\n- **Horas por dia:** ' + J : '') + confira('cadastros', 'prefixos'); }
    const F = q.filtros, u = D.ultima(), sg = siglas(), nb = v => sg[nk(v)] || nk(v), L = uni(D.resumo().filter(x => x.data === u).map(x => x.rec)).filter(r => !D.naoCgb(r)).map(r => ({ r, p: D.pref(r, u) || {} })).filter(x => (!F.base || nb(x.p.b) === nb(F.base)) && (!F.setor || nk(D.ger(x.r)) === nk(F.setor)) && (!F.tipo || nk(D.tipo(x.r, u)) === nk(F.tipo)) && (!F.coordenador || nk(D.coord(x.r)) === nk(F.coordenador)));
    if (!L.length) erro('Não achei equipes com esses filtros.'); const G = q.grupo === 'coordenador' ? ['Coordenador', x => D.coord(x.r)] : q.grupo === 'tipo' ? ['Tipo', x => D.tipo(x.r, u)] : q.grupo === 'setor' || F.base ? ['Setor', x => D.ger(x.r)] : ['Base', x => nb(x.p.b)];
    return 'A Disponibilidade acompanha **' + N(L.length) + '** equipes' + quem(F) + ', em ' + br(u) + '.' + (q.lista ? '\n\n' + L.slice(0, 60).map(x => x.r.replace(/^MA-/, '')).join(', ') + (L.length > 60 ? ' e outras ' + (L.length - 60) : '') + '.' : tabela(G[0], somaPor(L, G[1]), L.length)) + confira('prefixos', 'cadastros');
  }

  /* ---------- leitura de tela: serve para tudo que está escrito no site ---------- */
  const visivel = e => { const r = e.getClientRects(); return r.length > 0 && r[0].width > 1; };
  function blocos(raiz) {
    const B = [], limpa = s => String(s || '').split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x && !/^[‹›→←▲▼+×✕✖↻↺⚡Σ|·%]$/.test(x)); let tit = '';
    const anda = e => {
      if (e.nodeType !== 1 || /^(SCRIPT|STYLE|SELECT|INPUT|TEXTAREA|OPTION|LABEL|NAV|svg|DIALOG|IFRAME|CANVAS)$/i.test(e.tagName) || !visivel(e) && getComputedStyle(e).display !== 'contents') return;
      if (/\b(msel|uprint|tabs|seg|pg-abas|rg-bar|fld|filtros?|chipf|btn|ia-p|ia-bt)\b/.test(e.getAttribute('class') || '')) return;
      if (e.tagName === 'TABLE') { const cab = [...((e.tHead && e.tHead.rows[e.tHead.rows.length - 1]) || e.rows[0] || { cells: [] }).cells].map(c => limpa(c.innerText).join(' ')); for (const r of e.rows) { if (r.parentNode.tagName === 'THEAD') continue; const semBt = c => { const b = [...c.querySelectorAll('button')].map(x => x.innerText.trim()).filter(Boolean), t = limpa(c.innerText).filter(x => !b.includes(x)); return t.length ? t : limpa(c.innerText).filter(x => !/^(Cadastrar|Editar|Excluir|Remover|Ver)\b/.test(x)); }; const cel = [...r.cells].map(c => (semBt(c).join(' ') || ((c.querySelector('button[aria-label]') || { getAttribute: () => '' }).getAttribute('aria-label') || '').split(' · ').slice(2).join(' ')) || ((c.querySelector('input') || {}).value || '')); if (cel.some(Boolean)) B.push({ tp: 'lin', tit, cab: cab.length === cel.length ? cab : null, cel, s: limpo(tit + ' ' + cel.join(' ')), s0: limpo(cel.join(' ')) }); } return; }
      if (/^H[1-4]$/.test(e.tagName)) { tit = limpa(e.innerText).join(' '); return; }
      const L = limpa(e.innerText); if (!L.length) return;
      const iguais = e.parentElement && e.className ? [...e.parentElement.children].filter(x => x.tagName === e.tagName && x.className === e.className).length > 2 : false;
      if ((L.length <= (iguais ? 16 : 9) && L.join(' ').length <= (iguais ? 420 : 330) && !e.querySelector('table,h1,h2,h3')) || !e.children.length || iguais && L.length <= 60 && !e.querySelector('table,h1,h2,h3,h4')) { const li = L.filter(x => !/^(Ver|Copiar|Cadastrar|Clique|Toque|Baixar|Abrir|Exportar)\b/i.test(x)), num = x => !/[A-Za-zÀ-ú]{2}/.test(x) && /\d/.test(x); if (li.length > 16) li.length = 16; if (li.length >= 4 && li.length % 2 === 0 && li.every((x, i) => num(x) === !(i % 2))) { for (let i = 0; i < li.length / 2; i++) li.splice(i, 2, li[i + 1] + ' ' + li[i]); li.unshift(tit || 'Resumo'); } const k = li.findIndex(x => /[A-Za-zÀ-ú]{3}/.test(x.replace(/\b(mil|mi|de|vs)\b/g, '')) && x.length < 70); if (k > 0 && k < 4 && !/[A-Za-zÀ-ú]{3}/.test(li[0])) li.unshift(li.splice(k, 1)[0]); if (!li.length || /^(Como ler|Número =|Cor do fundo)/i.test(li[0])) return; if (li.some(x => /\d/.test(x)) || li.join(' ').length > 25) B.push({ tp: 'card', tit, lin: li, s: limpo(tit + ' ' + L.join(' ')), s0: limpo(L.join(' ')) }); return; }
      for (const f of e.children) anda(f);
    };
    anda(raiz); return B;
  }
  const raizes = id => { const fr = [...document.querySelectorAll('iframe')].find(visivel); if (/^fm-/.test(id)) return fr && fr.contentDocument && fr.contentDocument.body ? [fr.contentDocument.body] : []; return [...document.querySelectorAll('[data-pag]')].filter(e => visivel(e) && !e.closest('.rail')).filter((e, i, L) => !L.some(o => o !== e && o.contains(e))); };
  /* a Função Medição abre com uma base antiga embutida e depois baixa a atual: só vale ler depois disso */
  const fmPronta = async () => { for (let i = 0; i < 240; i++) { const fr = [...document.querySelectorAll('iframe')].find(visivel), w = fr && fr.contentWindow, c = w && w.document && w.document.getElementById('fm-carga'); if (w && w.BD_OK && w.BD_PRONTA && c && c.hidden) { await w.BD_PRONTA.catch(() => {}); return; } await espera(250); } erro('A Função Medição não terminou de carregar. Tente de novo em instantes.'); };
  const fimNumeros = id => raizes(id).forEach(r => r.querySelectorAll('[data-conta],[data-fim]').forEach(e => { const v = e.dataset.fim || e.dataset.conta; if (/^[^\d]*[\d.,]+[^\d]*$/.test(v) && !e.children.length) e.textContent = v; }));
  const parada = async id => { if (/^fm-/.test(id)) await fmPronta(); let a = null, t = ''; for (let i = 0; i < 24; i++) { await espera(400); fimNumeros(id); t = raizes(id).map(e => e.innerText).join('\n'); if (t.length > 150 && t === a && !raizes(id).some(r => [...r.querySelectorAll('.gm-sk,[aria-label="Carregando"],[aria-busy="true"]')].some(visivel)) && !/Lendo o SIGA|Carregando \d|Carregando…/.test(t)) return t; a = t; } return t; };
  /* muda o período só nas telas que têm o próprio calendário; devolve true se conseguiu */
  const MUDEI = {}; /* períodos que o robô trocou: a próxima pergunta sem data volta ao que estava, se a pessoa não mexeu */
  async function volta(id) { let v = false; for (const i in MUDEI) { const e = document.getElementById(i); if (e && e.value === MUDEI[i].pos) { e.value = MUDEI[i].antes; e.dispatchEvent(new Event('change', { bubbles: true })); await parada(id); v = true; } if (e) delete MUDEI[i]; } return v; }
  async function porPeriodo(id, p) {
    const S = /^gere/.test(id) ? ['ge-de', 'ge-ate'] : id === 'gom-jornada' ? ['gm-de', 'gm-ate'] : null, m = /^prod-goman/.test(id) ? 'pg-mes' : id === 'esc-equipes' ? 'es-mes' : null, poe1 = (i, v) => { const e = document.getElementById(i); if (!e || (e.max && v > e.max) || (e.min && v < e.min)) return false; if (e.value !== v) { MUDEI[i] = { antes: MUDEI[i] && MUDEI[i].pos === e.value ? MUDEI[i].antes : e.value, pos: v }; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } return true; };
    if (S) { const e = document.getElementById(S[1]), a = e && e.max && p.ate > e.max && p.de <= e.max ? e.max : p.ate, atual = document.getElementById(S[0]); if (!atual) return false; const L = p.de > e.value ? [[S[1], a], [S[0], p.de]] : [[S[0], p.de], [S[1], a]]; for (const [i, v] of L) { if (!poe1(i, v)) return false; await parada(id); } return (document.getElementById(S[0]) || {}).value === p.de && (document.getElementById(S[1]) || {}).value === a; }
    if (m && p.de.slice(0, 7) === p.ate.slice(0, 7)) { if (!poe1(m, p.de.slice(0, 7))) return false; await parada(id); return p.de.endsWith('-01') && (p.ate === fimMes(p.ate.slice(0, 7)) || p.ate >= hoje()); } return false;
  }
  const mostraBloco = (b, umaSo) => b.tp === 'lin' ? '- **' + b.cel[Math.max(0, b.cel.findIndex(Boolean))] + '**' + (b.cel.length > 1 ? ': ' + b.cel.slice(1, umaSo ? 34 : 13).map((c, i) => c && c !== '…' && !(i + 1 === b.cel.findIndex(Boolean)) ? (b.cab && b.cab[i + 1] ? b.cab[i + 1].toLowerCase() + ' ' : '') + c : '').filter(Boolean).join(' · ') : '') : '- **' + b.lin[0] + '**' + (b.lin.length > 1 ? ': ' + b.lin.slice(1).join(' · ') : '');
  async function rLer(q) {
    const id = q.tela, T = TELAS.find(t => t[0] === id); if (!nomeTela(id)) erro('A tela ' + (T ? T[1] : 'desse assunto') + ' não está liberada para o seu usuário. Peça o acesso ao administrador.');
    abrir({ tela: id }); await parada(id); if (!q.periodo) await volta(id); let nota = ''; if (q.periodo) nota = await porPeriodo(id, q.periodo) ? '\n\nMudei o período da tela para ' + (q.periodo.de === q.periodo.ate ? dm(q.periodo.de) : dm(q.periodo.de) + ' a ' + dm(q.periodo.ate)) + '.' : '\n\n**Atenção:** não consegui filtrar essa tela pelo período que você pediu. Os números abaixo são do período que está ligado nela.';
    const W0 = palavras(q.t), abas = raizes(id).flatMap(r => [...r.querySelectorAll('button[aria-pressed],button[aria-selected],[role=tab]')]).filter(visivel), padrao = { 'fm-medidores': /^NOVOS\b/, 'gere-sv': /^SERVICOS\b/ }[id], aba = abas.find(b => { const n = limpo(b.innerText.replace(/\d+/g, '')).trim(); return n.length > 4 && n.split(' ').length <= 4 && (W0.some(x => x.length > 4 && n.startsWith(x)) || /^VALOR/.test(n) && /\bVALOR|\bREAIS\b/.test(q.t || '')); }) || (padrao && abas.find(b => padrao.test(limpo(b.innerText).trim()))); if (aba && aba.getAttribute('aria-pressed') !== 'true' && aba.getAttribute('aria-selected') !== 'true') { aba.click(); await parada(id); }
    fimNumeros(id); const B = raizes(id).flatMap(blocos), cabeca = nk(T[1] + ' ' + (padrao && aba ? aba.innerText : '') + (/^gere/.test(id) ? ' FISCALIZACAO' : /^prod-goman/.test(id) ? ' GOMAN GSTC' : '')), sg = siglas(), nomeB = q.filtros.base, sB = nomeB ? [limpo(nomeB)].concat(Object.keys(sg).filter(k => sg[k] === nomeB).map(k => ' ' + k + ' ')) : null, W = W0.filter(w => !cabeca.includes(w) && (!nomeB || !limpo(nomeB).includes(' ' + w)) && !q.equipes.some(e => limpo(e).includes(' ' + w))); if (!B.length) erro('A tela abriu, mas ainda não mostrou números. Tente de novo em instantes.');
    const temE = b => (!q.equipes.length || q.equipes.some(e => b.s0.includes(limpo(e)) || b.s0.includes(limpo(e.replace(/^MA-/, ''))))) && (!sB || sB.some(x => b.s0.includes(x))), entidade = q.equipes.length || sB, pt = b => W.reduce((s, w) => s + (b.s0.includes(' ' + w) ? 2 : b.s.includes(' ' + w) || (b.cab && limpo(b.cab.join(' ')).includes(' ' + w)) ? 1 : 0), 0);
    const util = b => b.tp === 'lin' || b.lin.length > 1 && b.lin.some(x => /\d/.test(x)); let L = B.filter(b => util(b) && temE(b)).map(b => [b, pt(b)]); const mx = L.reduce((m, x) => Math.max(m, x[1]), 0); let achei = true;
    if (mx > 0) L = L.filter(x => x[1] === mx).map(x => x[0]); else if (entidade && L.length) L = L.map(x => x[0]); else { achei = (!W.length || !!aba && W.every(w => nk(aba.innerText).includes(w))) && !entidade; L = B.filter(b => b.tp === 'card' && util(b) && b.lin[0] !== 'Filtros'); if (L.length < 4) L = B.filter(util); }
    const cx0 = raizes(id).map(r => r.innerText).join('\n').split('\n').map(x => x.trim()).filter(x => x.length > 12 && x.length < 170 && (/\d{2}\/\d{2}\/\d{4}/.test(x) || new RegExp('(' + MESES.join('|') + ') DE 20\\d\\d').test(nk(x)))).filter(x => !x.includes('\t')).slice(0, 2), ctx = cx0.map(x => x.replace(/[.:]$/, '')).join('; ');
    if (L.length > 1) L = L.filter(b => b.tp === 'lin' || b.lin[0] !== 'Filtros' && !(/^\d$/.test(b.lin[0]) && /^\d$/.test(b.lin[1] || ''))); if (id === 'prod-goman-sv' && L[0] && /: 0 · média 0 /.test(mostraBloco(L[0]))) nota += '\n\n**Atenção:** a tela mostra zero nesse mês. Pode ser falta da base de serviços, e não produção zero.';
    const V = [], ja = new Set(); let ut = null; for (const b of L) { const x = (L.some(y => y.tp === 'lin') && b.tit && b.tit !== ut ? '\n**' + b.tit + '**\n\n' : '') + mostraBloco(b, L.length === 1); ut = b.tit; if (x.length > 8 && !ja.has(x)) { ja.add(x); V.push(x); } } const alvo = q.equipes.concat(nomeB || []).concat(W.map(w => w.toLowerCase())).join(', ');
    const nmAba = aba ? (aba.innerText.trim().match(/^Valores(?=Em )|^Serviços(?=Quant)/) || [aba.innerText.trim()])[0].split('\n')[0].replace(/[\d.,]+/g, '').trim() : ''; return 'Li na tela **' + T[1] + '**' + (nmAba ? ', em **' + nmAba + '**' : '') + ', que abri para você.' + (id === 'fm-medidores' && /^Novos/i.test(nmAba) ? ' Para os outros, pergunte por medidores retirados ou notificados.' : '') + nota + (achei ? '' : '\n\nNão achei "' + alvo + '" escrito nela. Este é o resumo da tela:') + '\n\n' + V.slice(0, 10).join('\n') + (V.length > 10 ? '\n\nMostrei 10 de ' + V.length + ' resultados. O restante está na tela.' : '') + (ctx ? '\n\nNa tela: ' + ctx + '.' : '') + '\n\nValem o período e os filtros que estão ligados nela.' + confira(id);
  }
  let antes = null;
  function contexto() { const s = situacao(); return { hoje: hoje(), ultima: D.ultima(), equipes: equipes(), bases: uni(s.bases.concat(Object.values(s.siglas_das_bases))), siglas: s.siglas_das_bases, coordenadores: s.coordenadores, setores: s.setores, tipos: s.tipos, antes }; }
  /* pergunta → { texto, opcoes } */
  const DADOS = ['indicador', 'comparar', 'equipe', 'comparaEquipes', 'servicos', 'geral', 'situacao', 'semequipe', 'qual', 'nada', 'defeitos', 'tempo', 'mix', 'trafos', 'notif', 'conting', 'tabela', 'cadastro', 'ler', 'gere', 'jornada', 'prodcgb'];
  async function responder(texto) {
    let q = continuar(entender(texto, contexto()), antes, texto);
    if (DADOS.includes(q.acao) && !D.ultima()) { for (let i = 0; i < 40 && !D.ultima(); i++) await new Promise(r => setTimeout(r, 500)); if (!D.ultima()) erro('Os dados ainda estão carregando. Tente de novo em instantes.'); q = continuar(entender(texto, contexto()), antes, texto); }
    const so1 = t => ({ texto: t });
    switch (q.acao) {
      case 'oi': return { texto: 'Olá! Pergunte sobre uma equipe, um indicador ou o próprio site.', opcoes: IDEIAS };
      case 'valeu': return so1('De nada. Se precisar, é só perguntar.');
      case 'ajuda': return { texto: 'Eu respondo com os dados da Central:\n\n- **Equipe:** "Como foi a LGV-E001M dia 09/12?"\n- **Indicador:** "UPS por base em novembro"\n- **Comparação:** "A Disponibilidade melhorou este mês?"\n- **Cobrança:** "Equipes abaixo da meta na Aderência ontem"\n- **Defeitos, TME, Mix e trafos:** "Defeitos em Bacabal", "TME por mês", "Trafo 1382993"\n- **Notificações e prazos:** "Quais notificações vencem primeiro?"\n- **Fiscalização, GOMAN e Produção CGB:** "Fiscalização em Pedreiras ontem"\n- **Medidores:** "Medidores fora do prazo"\n- **Preços, pontos e cadastro:** "Qual o turno da LGV-E001M?"\n- **Site:** "Onde envio as bases?"\n\nEu não uso inteligência artificial: reconheço palavras. Se eu não entender, escreva o indicador, a equipe e a data.', opcoes: IDEIAS };
      case 'naofaco': return so1('Eu não faço previsão nem sugestão. Mostro o que já está registrado na Central, como resultado, comparação e horários.');
      case 'data': return so1('Essa data não existe. Escreva como 09/12 ou 09/12/2026.');
      case 'semequipe': return so1('Não achei nenhuma equipe com o nome ' + q.nome + '. Confira o prefixo.');
      case 'qual': return { texto: 'Qual delas? Achei ' + q.opcoes.length + ' com "' + q.nome + '"' + (q.opcoes.length > 8 ? '. Estas são as 8 primeiras; se não estiver aqui, escreva o nome completo.' : '.'), opcoes: q.opcoes.slice(0, 8).map(o => troca(texto, q.nome, o)) };
      case 'explicar': return so1(EXPLICA[q.ind]()); case 'como': return so1(COMOFAZ[q.item]()); case 'metas': return so1(rMetas()); case 'situacao': return so1(rSituacao());
      case 'abrir': case 'tela': { const t = rTela(q); return t ? so1(t) : { texto: 'Não achei essa tela, ou ela não está liberada para o seu usuário.', opcoes: IDEIAS }; }
      case 'nada': { const W = palavras(q.t || ''), a = W.length ? TELAS.filter(t => nomeTela(t[0]) && !/^(atualizar|cadastros|rei-cadastro)$/.test(t[0])).map(t => { const A = limpo(t[1]), B = limpo(t[2]); return [t, W.filter(w => A.includes(' ' + w) || B.includes(' ' + w)).length]; }).sort((x, y) => y[1] - x[1])[0] : null; if (a && a[1] && a[1] >= W.length / 2) { const t = await rLer(Object.assign({ equipes: [], filtros: {} }, q, { tela: a[0][0] })); antes = null; return so1(t); } }
        return { texto: 'Não entendi. Escreva o indicador, a equipe ou a base, e a data. Por exemplo:', opcoes: IDEIAS };
    }
    /* produção e início de equipe da GOMAN ou da Fiscalização ficam nas telas próprias delas */
    if (q.acao === 'equipe' && !q.ind && /\bINICI\w*|\bCOMEC\w*|\bQUE HORAS\b|\bPRIMEIRA ATIVIDADE\b/.test(q.t || '')) q = Object.assign({}, q, { ind: 'inicio' });
    if (/^(equipe|comparaEquipes)$/.test(q.acao) && /^(producao|inicio)$/.test(q.ind) && q.equipes.length && /^(GOMAN|GERE)$/.test(D.ger(q.equipes[0]))) q = Object.assign({}, q, { acao: q.ind === 'producao' ? 'prodcgb' : D.ger(q.equipes[0]) === 'GERE' ? 'gere' : 'jornada' });
    const r = { indicador: rIndicador, comparar: rComparar, equipe: rEquipe, comparaEquipes: rEquipes, servicos: rServicos, geral: rGeral, defeitos: rDefeitos, tempo: rTempo, mix: rMix, trafos: rTrafos, notif: rNotif, conting: rConting, tabela: rTabela, cadastro: rCadastro, ler: rLer, feriados: rFeriados, gere: rGere, jornada: rJornada, prodcgb: rProdCgb }[q.acao]; const t = await r(q), hf = D.filtroGeral(); antes = q; const jaFiltra = ['indicador', 'comparar', 'equipe', 'comparaEquipes', 'servicos', 'geral', 'conting'].includes(q.acao); return so1(t + (hf ? '\n\nHá um filtro geral ligado no site (' + hf + '). ' + (jaFiltra ? 'Ele vale para estes números.' : q.acao === 'ler' ? 'Ele pode valer para esta tela.' : 'Esta resposta não usa esse filtro.') : ''));
  }
  /* repete a pergunta com o nome completo no lugar do pedaço que servia para vários */
  const troca = (texto, nome, novo) => { const re = new RegExp(nome.split('-').join('[\\s-]*'), 'i'), s = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return re.test(s) ? (re.test(texto) ? texto : s).replace(re, novo) : texto + ' ' + novo; };
  window.CGB_RESPONDER = responder; /* usado nos testes */

  /* ---------- conversa ---------- */
  let ocupado = false, vez = 0, bt, pn, corpo, campo, envia;
  const el = h => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
  const poe = e => { const fim = corpo.scrollHeight - corpo.scrollTop - corpo.clientHeight < 140; corpo.appendChild(e); if (fim) corpo.scrollTop = corpo.scrollHeight; return e; };
  const botoes = L => { const s = poe(el('<div class="ia-s">' + L.map(t => '<button type="button">' + esc(t) + '</button>').join('') + '</div>')); s.onclick = e => { const b = e.target.closest('button'); if (b) perguntar(b.textContent); }; };
  function comeco() {
    corpo.innerHTML = ''; antes = null; poe(el('<div class="ia-r"><p>Pergunte sobre uma equipe, um indicador ou o próprio site. Eu busco nos dados da Central.</p></div>')); botoes(IDEIAS);
  }
  function trava(v) { ocupado = v; pn.classList.toggle('ia-pensa', v); envia.disabled = v; corpo.setAttribute('aria-busy', v); }
  async function perguntar(t) {
    t = String(t || '').trim(); if (!t || ocupado) return; corpo.querySelectorAll('.ia-s').forEach(x => x.remove());
    campo.value = ''; campo.style.height = ''; corpo.appendChild(el('<div class="ia-e">' + esc(t) + '</div>')); corpo.scrollTop = corpo.scrollHeight;
    const eu = vez; trava(true); const f = poe(el('<div class="ia-f anda" role="status">Buscando nos dados da Central</div>')); await new Promise(r => setTimeout(r, 60)); let r, x;
    try { r = await responder(t); } catch (e) { if (!e.consulta) console.error('cgb', e); x = e.consulta ? e.message : 'Não consegui responder agora. Tente de novo em instantes.'; }
    if (eu !== vez) return; f.remove(); const a = poe(el('<div class="' + (x ? 'ia-x' : 'ia-r') + '">' + (x ? esc(x) : texto(r.texto)) + '</div>')); if (r && r.opcoes) botoes(r.opcoes);
    corpo.scrollTop = Math.max(0, a.offsetTop - corpo.offsetTop - 70); /* resposta comprida: mostra do começo */
    trava(false); if (!matchMedia('(max-width:600px)').matches && !pn.hidden) campo.focus({ preventScroll: true });
  }
  function mostra(v) { pn.hidden = !v; bt.setAttribute('aria-expanded', v); if (v) campo.focus(); else bt.focus(); }
  function montar() {
    document.head.appendChild(el('<div><style></style></div>').firstElementChild).textContent = CSS;
    bt = el('<button type="button" class="ia-bt" aria-expanded="false" aria-label="Perguntar ao ' + B.nome + ', assistente da Central" title="Pergunte ao ' + B.nome + '">' + boneco() + '</button>');
    pn = el('<section class="ia-p" role="dialog" aria-label="Conversa com o ' + B.nome + '" hidden><header class="ia-h">' + boneco() + '<div><b>' + B.nome + '</b><small>Responde sobre equipes, indicadores e o site</small></div><nav><button type="button" data-n aria-label="Começar nova conversa" title="Nova conversa"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" data-f aria-label="Fechar a conversa" title="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></nav></header><div class="ia-m" aria-live="polite"></div><form class="ia-i"><textarea rows="1" maxlength="300" aria-label="Sua pergunta" placeholder="Pergunte ao CGB"></textarea><button type="submit" aria-label="Enviar pergunta"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><small>Resposta automática, com os dados da Central.</small></form></section>');
    document.body.append(bt, pn); corpo = pn.querySelector('.ia-m'); campo = pn.querySelector('textarea'); envia = pn.querySelector('[type=submit]');
    bt.onclick = () => mostra(true); pn.querySelector('[data-f]').onclick = () => mostra(false); pn.querySelector('[data-n]').onclick = () => { vez++; trava(false); comeco(); campo.focus(); };
    pn.querySelector('form').onsubmit = e => { e.preventDefault(); perguntar(campo.value); };
    campo.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); perguntar(campo.value); } }; campo.oninput = () => { campo.style.height = 'auto'; campo.style.height = Math.min(120, campo.scrollHeight + 2) + 'px'; };
    pn.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); mostra(false); } }); comeco();
  }
  /* só aparece depois do login */
  window.claude.use('user').then(u => { if (u) montar(); }).catch(() => {});
})();
