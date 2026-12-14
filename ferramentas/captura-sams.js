/*
 * Captura de notificações do SAMS (Auditoria de Serviços — Equatorial) para o Farol.
 *
 * Como usar:
 *   1. Entre no SAMS com o seu login e abra a tela Notificação > Notificações.
 *   2. Aperte F12, vá na aba Console, cole este arquivo inteiro e aperte Enter.
 *   3. Será baixado o arquivo notificacoes-SAMS-AAAA-MM-DD-hhmm.json.
 *      Envie-o no Farol (Alerta de notificações > Painel > Escolher arquivos).
 *   Atalho: no Farol há o botão "Capturar notificações" para arrastar à barra de favoritos;
 *   ele leva uma cópia deste script (index.html, NT_CAPTURA). Ao mudar este arquivo, atualize a cópia.
 *
 * O script só LÊ dados, usando a mesma consulta que a própria tela usa
 * e a sessão já aberta no navegador. Não grava nada no SAMS e não guarda senha.
 * Não coloque dados ou credenciais neste arquivo (o repositório é público).
 */
(async () => {
  const URL_LISTA = '/api/NotificacaoReorientacao/listar-notificacao';
  const POR_PAGINA = 200;
  const URL_ND = '/api/NotaDebito/';
  const ND_DESDE = '2026-01-01';

  if (!/auditoriadeservicos\.equatorialenergia\.com\.br$/.test(location.hostname)) {
    alert('Abra o SAMS (auditoriadeservicos.equatorialenergia.com.br) antes de rodar a captura.');
    return;
  }
  let token = localStorage.getItem('auth-token') || '';
  try { const t = JSON.parse(token); token = typeof t === 'string' ? t : (t.token || t.accessToken || ''); } catch (e) { /* já é texto */ }
  if (!token) { alert('Sessão do SAMS não encontrada. Faça o login e tente de novo.'); return; }

  const filtro = (skip) => ({
    id: null, regionalId: null, liderancaId: null, equipeId: null, fornecedorId: null,
    tipoStatusAcao: null, numero: null, tipoNotificacao: null, motivoNotificacaoId: null,
    dataEmissaoInicio: null, dataEmissaoFim: null, gerencias: null, skip, take: POR_PAGINA
  });

  const brutos = [];
  let total = Infinity;
  for (let skip = 0; skip < total; skip += POR_PAGINA) {
    const r = await fetch(URL_LISTA, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(filtro(skip))
    });
    if (r.status === 401 || r.status === 403) { alert('Sessão do SAMS expirada. Faça o login de novo.'); return; }
    if (!r.ok) { alert('O SAMS respondeu com erro ' + r.status + '. Tente de novo em instantes.'); return; }
    const j = await r.json();
    const lista = j.lista || [];
    total = Number(j.totalRegistros) || 0;
    brutos.push(...lista);
    if (!lista.length) break;
  }
  if (!brutos.length) {
    alert('O SAMS não devolveu nenhuma notificação. Normalmente é a sessão que expirou: aperte F5, faça o login se pedir e tente de novo.');
    return;
  }

  const tit = (o) => (o && (o.titulo || o.nome)) || null;
  const itens = brutos.map((n) => {
    const hist = (n.notificacaoReorientacaoStatus || [])
      .map((h) => ({ status: h.tipoStatusDescricao, cod: h.tipoStatus, data: h.data, expira: h.dataExpiracao || null, justificativa: h.justificativa || null }))
      .sort((a, b) => String(a.data).localeCompare(String(b.data)));
    /* resposta da CGB = etapa 'Aceita' ou 'Contestada pelo fornecedor'; parecer = 'Deferido'/'Indeferido pelo gestor' */
    const resp = hist.slice().reverse().find((h) => /fornecedor/i.test(h.status || ''));
    const par = hist.slice().reverse().find((h) => /deferid/i.test(h.status || ''));
    const em = n.emissor || {};
    return {
      id: n.id,
      numero: n.numero,
      status: n.tipoStatusAcaoDescricao,
      statusCod: n.tipoStatusAcao,
      tipo: n.tipoNotificacaoDescricao,
      fiscalizacao: n.tipoFiscalizacaoDescricao,
      processo: n.tipoProcessoOSDescricao,
      motivo: tit(n.motivoNotificacao),
      regional: tit(n.regional),
      lideranca: tit(n.lideranca),
      seccional: tit(n.seccional),
      equipe: n.equipeDescricao || null,
      tipoNota: (n.motivoNotificacao && n.motivoNotificacao.tipoNotaDescricao) || null,
      os: (n.osAuditoria && n.osAuditoria.codigoOs) || null,
      detalhamento: n.detalhamento || null,
      justificativa: ((hist.slice().reverse().find((h) => h.justificativa)) || {}).justificativa || null,
      fornecedor: tit(n.fornecedor),
      emissor: em.nome || null,
      emissorMat: em.usuarioRede || null,
      dataInspecao: n.dataInspecao || null,
      resposta: (resp && resp.justificativa) || null,
      respostaTipo: (resp && resp.status) || null,
      respostaEm: (resp && resp.data) || null,
      parecer: (par && par.justificativa) || null,
      parecerTipo: (par && par.status) || null,
      parecerEm: (par && par.data) || null,
      valor: n.valor,
      dataEmissao: n.dataEmissao,
      prazoFinal: n.prazoFinalParaResposta || null,
      prazoResposta: n.prazoResposta || null,
      alteracoesPrazo: n.numeroalteracoesdataresposta || 0,
      pediuProrrogacao: !!n.fornecedorPedirProrrogacao,
      historico: hist
    };
  });

  /* notas de débito (só as emitidas a partir de 2026). Se falhar, segue só com as notificações. */
  let notasDebito = null;
  try {
    const nd = [];
    let totNd = Infinity;
    for (let skip = 0; skip < totNd; skip += POR_PAGINA) {
      const r = await fetch(URL_ND + '?take=' + POR_PAGINA + '&skip=' + skip, { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const lista = j.lista || [];
      totNd = Number(j.totalRegistros) || 0;
      nd.push(...lista);
      if (!lista.length) break;
    }
    notasDebito = nd
      .filter((x) => String(x.dataEmissaoNotaDebito || '') >= ND_DESDE)
      .map((x) => ({
        id: x.notaDebitoId,
        numero: x.numeroNotaDebito,
        tipo: x.tipoNotificacaoNotaDebito || null,
        status: x.tipoStatusNotaDebito || null,
        valor: +x.valorReajustado || 0,
        emissao: x.dataEmissaoNotaDebito || null,
        lancamento: x.dataLancamento || null,
        docCompensacao: (x.documentoCompensacao || '').trim() || null,
        notaAtribuida: x.notaAtribuida || null,
        notificacoes: String(x.listaNotificacoes || '').split(/[,;\s]+/).filter(Boolean),
        justificativa: x.justificativaEmissao || null,
        emitidaPor: x.nomeUsuarioEmissao || null,
        cancelamento: x.dataCancelamento ? { data: x.dataCancelamento, justificativa: x.justificativaCancelamento || null } : null
      }));
  } catch (e) { console.warn('Notas de débito não capturadas:', e); }

  const agora = new Date();
  const p2 = (x) => String(x).padStart(2, '0');
  const carimbo = agora.getFullYear() + '-' + p2(agora.getMonth() + 1) + '-' + p2(agora.getDate()) + '-' + p2(agora.getHours()) + p2(agora.getMinutes());
  const pacote = {
    fonte: 'SAMS',
    versao: 4,
    capturadoEm: agora.toISOString(),
    empresa: localStorage.getItem('empresa-selection'),
    total: itens.length,
    itens,
    notasDebito
  };

  window.__capturaSAMS = pacote;
  if (window.SAMS_TESTE) { console.log('Captura (teste):', pacote.total, 'notificações,', notasDebito ? notasDebito.length : 'sem', 'notas de débito'); return; }

  const blob = new Blob([JSON.stringify(pacote, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'notificacoes-SAMS-' + carimbo + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  alert('Captura concluída: ' + itens.length + ' notificações' + (notasDebito ? ' e ' + notasDebito.length + ' notas de débito de 2026' : ' (notas de débito não vieram)') + '. Arquivo ' + a.download + ' baixado.');
})();
