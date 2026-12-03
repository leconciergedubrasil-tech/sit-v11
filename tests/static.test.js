// Testes estáticos: todo JS e todo script inline compila; charset nos primeiros 1024 bytes.
// Não executa código: usa vm.Script apenas para checar sintaxe.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const files = (ext) => fs.readdirSync(ROOT).filter(f => f.endsWith(ext)).sort();
const compiles = (src) => { try { new vm.Script(src); return null; } catch (e) { return e.message; } };

test('todo arquivo .js compila', () => {
  const erros = files('.js').map(f => [f, compiles(fs.readFileSync(path.join(ROOT, f), 'utf8'))]).filter(([, e]) => e);
  assert.deepEqual(erros, []);
});

test('todo script inline de .html compila', () => {
  const erros = [];
  for (const f of files('.html')) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
    let m, k = 0;
    while ((m = re.exec(html))) {
      const e = compiles(m[1]);
      if (e) erros.push(`${f}#${k}: ${e}`);
      k++;
    }
  }
  assert.deepEqual(erros, []);
});

test('charset UTF-8 aparece nos primeiros 1024 bytes de cada .html', () => {
  const sem = files('.html').filter(f => {
    const head = fs.readFileSync(path.join(ROOT, f)).subarray(0, 1024).toString('latin1');
    return !/<meta[^>]+charset=["']?utf-8/i.test(head);
  });
  assert.deepEqual(sem, []);
});
