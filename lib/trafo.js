'use strict';
/* Ação lançada no site em Trafos reincidentes: confere e limpa os campos antes de gravar.
   Quem pode: Administrador e Operador, só para inserir. Editar e excluir seguem pela rota de documentos (Administrador). */
const SERVICOS = ['Espaçadores', 'Vãos', 'Check de elo', 'Objetos retirados', 'Podas BT', 'Podas MT', 'Podas BT/MT', 'Gambiarras retiradas', 'TAP alterado', 'Balanceamento', 'Para-raios BT'];
const BASES = ['BCB', 'BDC', 'ITM', 'PDS', 'PDT', 'STI'], SITUACOES = ['CONCLUIDO', 'PARCIAL', 'PENDENTE'];
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e7 ? n : 0; };
const diaOk = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const x = new Date(d + 'T00:00:00Z'); return !isNaN(x) && x.toISOString().slice(0, 10) === d; };

function validar(b, hoje) {
  b = b && typeof b === 'object' ? b : {};
  const t = String(b.t || '').trim().toUpperCase(), d = String(b.d || ''), st = String(b.st || ''), bs = String(b.bs || '');
  if (!/^[0-9A-Z]{5,12}$/.test(t)) return { erro: 'Trafo inválido.' };
  if (!BASES.includes(bs)) return { erro: 'Base inválida.' };
  if (!SITUACOES.includes(st)) return { erro: 'Situação inválida.' };
  if (d ? !diaOk(d) : st !== 'PENDENTE') return { erro: 'Informe o dia da execução (só ação pendente fica sem data).' };
  if (d > hoje && st !== 'PENDENTE') return { erro: 'O dia da execução está no futuro.' };
  const sv = {}, s = b.sv && typeof b.sv === 'object' ? b.sv : {};
  for (const k of SERVICOS) if (num(s[k])) sv[k] = num(s[k]);
  return { acao: { a: (d || hoje).slice(0, 4), t, loc: txt(b.loc, 80), eq: txt(b.eq, 40).toUpperCase(), d, st, chi: num(b.chi), cli: num(b.cli), r90: num(b.r90), al: txt(b.al, 30), sv, bs, man: 1 } };
}
module.exports = { validar, SERVICOS };
