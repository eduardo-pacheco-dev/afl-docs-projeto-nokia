import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const source = resolve('dist/index.html');
const destination = resolve('server/Index.html');

const html = readFileSync(source, 'utf8');

/*
 * O HtmlService (modo IFRAME) aceita data URIs, mas alguns filtros antigos
 * esperam a URL entre aspas. O Vite gera url(data:...) sem aspas; aqui
 * normalizamos para url("data:...") antes de enviar ao Apps Script.
 */
const safeHtml = html.replace(
  /url\((data:[^()\s'"]+)\)/g,
  'url("$1")'
);

mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, safeHtml, 'utf8');

const sizeMb = (Buffer.byteLength(safeHtml, 'utf8') / 1024 / 1024).toFixed(2);
console.log(`[gas] HTML gerado em ${destination} (${sizeMb} MB)`);
