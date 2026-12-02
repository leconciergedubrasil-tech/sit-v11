// Testes e2e: abre cada página HTML num navegador headless e falha em exceção de execução.
// Requer o pacote 'playwright' instalado (ex.: npm install -g playwright). Sem ele, os testes são pulados.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const PORT = Number(process.env.E2E_PORT || 8765);
const BASE = `http://localhost:${PORT}/`;

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { chromium = null; }
const skip = chromium ? false : 'playwright não instalado';

let server, browser;

// Redirecionamentos internos (ex.: index -> mon, team sem parâmetros -> team?team=FLA) são normais.
// Falha só se a página acabar no login (index.html) quando não deveria, ou fora do conjunto de páginas.
function assertNaoVoltouParaLogin(name, url) {
  const arquivo = new URL(url).pathname.split('/').pop() || 'index.html';
  assert.ok(pages.includes(arquivo), `terminou em arquivo inexistente: ${url}`);
  if (name !== 'index.html') assert.notEqual(arquivo, 'index.html', `voltou para o login: ${url}`);
}
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();

// Sem sessão, as páginas do terminal redirecionam para o login: o teste cria uma sessão de teste.
async function openPage(name) {
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => {
    try { localStorage.setItem('sit_session', JSON.stringify({ user: 'teste-e2e', loginAt: Date.now(), lastTeam: 'FLA' })); } catch (_) {}
  });
  const pg = await ctx.newPage();
  const exc = [];
  pg.on('pageerror', e => exc.push(e.message));
  await pg.goto(BASE + name, { waitUntil: 'load', timeout: 15000 });
  await pg.waitForTimeout(800);
  return { pg, exc, url: pg.url() };
}

test.before(async () => {
  if (skip) return;
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  browser = await chromium.launch();
});

test.after(async () => {
  if (browser) await browser.close();
  if (server) server.kill();
});

for (const name of pages) {
  test(`página ${name} carrega sem exceção de execução`, { skip }, async () => {
    const { pg, exc, url } = await openPage(name);
    await pg.context().close();
    assertNaoVoltouParaLogin(name, url);
    assert.deepEqual(exc, []);
  });
}

test('sit-news expõe window.NEWS com a API usada pelas telas', { skip }, async () => {
  const { pg, exc, url } = await openPage('mundial.html');
  assertNaoVoltouParaLogin('mundial.html', url);
  const tipos = await pg.evaluate(() => ({
    buscarTime: typeof window.NEWS?.buscarTime,
    buscarAtleta: typeof window.NEWS?.buscarAtleta,
    renderPainel: typeof window.NEWS?.renderPainel,
  }));
  await pg.context().close();
  assert.deepEqual(exc, []);
  assert.deepEqual(tipos, { buscarTime: 'function', buscarAtleta: 'function', renderPainel: 'function' });
});

test('site aberto: página abre sem nenhuma sessão, sem voltar ao login', { skip }, async () => {
  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  const exc = [];
  pg.on('pageerror', e => exc.push(e.message));
  await pg.goto(BASE + 'mon.html', { waitUntil: 'load', timeout: 15000 });
  await pg.waitForTimeout(800);
  const url = pg.url();
  const sessao = await pg.evaluate(() => localStorage.getItem('sit_session'));
  await ctx.close();
  assert.ok(url.endsWith('/mon.html'), `redirecionou para ${url}`);
  assert.ok(sessao && sessao.includes('visitante'), 'sessão pública não criada');
  assert.deepEqual(exc, []);
});
