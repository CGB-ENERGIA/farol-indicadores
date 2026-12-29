'use strict';
/* Resposta JSON igual no servidor local (node:http) e nas funções do Vercel. */
const zlib = require('zlib');

/* Vai compactada quando o navegador aceita: o Vercel cobra o que sai da função (Fast Origin Transfer).
   Nada é guardado em cache público: os dados exigem login. */
function json(res, status, obj, cache) {
  let corpo = JSON.stringify(obj);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  const aceita = String((res.req && res.req.headers['accept-encoding']) || '');
  if (corpo.length > 1024 && /\bgzip\b/.test(aceita)) {
    corpo = zlib.gzipSync(corpo, { level: 5 });
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
  }
  res.end(corpo);
}

module.exports = { json };
