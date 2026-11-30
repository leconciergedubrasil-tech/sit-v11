// Testes de unidade — fórmulas v0.2 (sit-indicators.js)
// Rodar: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const IND = require('../sit-indicators.js');
const M = IND.MATH;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `esperado ${b}, obtido ${a}`);

test('EMA: semente = SMA e recorrência α=2/(n+1)', () => {
  const e = M.emaSeries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3);
  near(e[2], 2);          // SMA(1,2,3)
  near(e[3], 3);          // 0.5*4 + 0.5*2
  assert.equal(e[0], null);
});

test('EMA: série curta devolve nulos', () => {
  assert.deepEqual(M.emaSeries([1, 2], 5), [null, null]);
});

test('concentração: uniforme = 0, tudo em uma = 1', () => {
  near(M.concentration([1, 1, 1, 1]), 0);
  near(M.concentration([1, 0, 0, 0]), 1);
});

test('entropia normalizada: uniforme = 1, degenerada = 0', () => {
  near(M.entropy([1, 1, 1, 1]), 1);
  near(M.entropy([1, 0, 0, 0]), 0);
});

test('VPI bruto por 90: abaixo de 900 min é insuficiente', () => {
  const r = IND.VPI.bruto90({ G: 1 }, 600);
  assert.equal(r.insufficient, true);
  assert.equal(r.value, null);
});

test('VPI bruto por 90: pesos e normalização', () => {
  const r = IND.VPI.bruto90({ G: 1, A: 1 }, 900);      // (15+10)·90/900 = 2.5
  near(r.value, 25 / 10);
  near(IND.VPI.normalize(10, 10, 2), 50);              // na média → 50
  near(IND.VPI.normalize(10 + 2 * 10, 10, 2), 100);    // +10σ satura em 100
});

test('PBI v0.2: carga máxima + sem descanso = 100', () => {
  // IM satura em d=22 (50·22/11=100) e s=50 (50·50/25=100)
  near(IND.PBI.v02({ m7: 630, m14: 1260, d: 22, s: 50, rv: 0 }), 100);
});

test('PBI v0.2: sem carga = 0 (FAD=0 quando RV=100)', () => {
  near(IND.PBI.v02({ m7: 0, m14: 0, d: 0, s: 0, rv: 100 }), 0);
});

test('RV: penalidades acumulam e são limitadas em [0,100]', () => {
  near(IND.PBI.rv({ diasDescanso: 1, viagemH: 5, sonoRuim: true, fusoH: 4 }), 15); // 100−30−20−20−15
  near(IND.PBI.rv({ diasDescanso: 7 }), 100);
});

test('PBI sem dados de carga: neutro e insuficiente', () => {
  const r = IND.PBI.calc({ min: 900 });
  assert.equal(r.insufficient, true);
  assert.equal(r.value, 50);
});

test('KII v0.2: 365 dias e 5 lesões = 0,4·100 + 0,3·100 = 70', () => {
  near(IND.KII.v02({ dias: 365, lesoes: 5 }), 70);
});

test('RSI: série crescente = 100; série plana = 50; curta = insuficiente', () => {
  const up = Array.from({ length: 16 }, (_, i) => 50 + i);
  near(IND.RSI.calc(up).value, 100);
  const flat = new Array(16).fill(60);
  near(IND.RSI.calc(flat).value, 50);
  assert.equal(IND.RSI.calc([1, 2, 3]).insufficient, true);
});

test('RSI: série com quedas e altas fica entre 0 e 100', () => {
  const s = [60, 62, 58, 61, 59, 63, 57, 64, 60, 62, 58, 61, 66, 59, 62, 60];
  const v = IND.RSI.calc(s).value;
  assert.ok(v > 0 && v < 100, `valor ${v}`);
});

test('TDM: série plana = STABLE; série curta = N/A insuficiente', () => {
  const flat = new Array(30).fill(70);
  const d = IND.TDM.detail(flat);
  assert.equal(d.label, 'STABLE');
  assert.equal(IND.TDM.detail([60, 61]).insufficient, true);
});

test('TDM: tendência de alta contínua gera TDM>0', () => {
  const up = Array.from({ length: 30 }, (_, i) => 40 + i);
  const d = IND.TDM.detail(up);
  assert.ok(d.tdm > 0, `tdm ${d.tdm}`);
});

test('SINAL: exige 1800 min (20 jogos) ', () => {
  assert.equal(IND.SINAL.calc(new Array(19).fill(1).map((_, i) => 60 + i % 3)).insufficient, true);
  const r = IND.SINAL.calc(Array.from({ length: 25 }, (_, i) => 60 + i % 3));
  assert.equal(r.insufficient, false);
  assert.ok(r.value >= 0 && r.value <= 100);
});

test('REVERSÃO: último acima da média reduz o score (sinal invertido)', () => {
  const serie = [...new Array(12).fill(60), 80];
  const r = IND.REVERSAO.calc(serie);
  assert.ok(r.z > 0);
  assert.ok(r.value < 50, `valor ${r.value}`);
});

test('MOMENTUM: série crescente atinge 100', () => {
  const up = Array.from({ length: 30 }, (_, i) => 40 + i);
  near(IND.MOMENTUM.calc(up).value, 100);
});

test('HMM: série constante em 90 converge para o estado 90', () => {
  const r = IND.HMM.calc(new Array(30).fill(90));
  assert.ok(r.value > 85, `valor ${r.value}`);
  near(r.posterior.reduce((s, p) => s + p, 0), 1, 1e-9);
});

test('SIT-QUANT: componentes insuficientes saem e pesos são renormalizados', () => {
  const t = { vpi: 70, hp: Array.from({ length: 11 }, (_, i) => ({ vp: 60 + (i % 4), pl: '1-0' })) };
  const q = IND.SIT_QUANT.calc(t);
  assert.equal(q.insufficient, true);
  assert.ok(!q.used.includes('SINAL'));
  assert.ok(q.score >= 0 && q.score <= 100);
});

test('calcAll: traz metadados e JUNG como projeção', () => {
  const t = { vpi: 72, pbi: 20, rating: 'HOLD', hp: [], athletes: [] };
  const r = IND.calcAll(t);
  assert.equal(typeof r.jung, 'object');
  assert.equal(r.meta.formula_version, 'v0.2');
  assert.ok(r.meta.insufficient.includes('quant'));
  assert.deepEqual(r.meta.provisional.sort(), ['blackrock', 'buffett', 'feynmann', 'graham', 'jung', 'nash', 'schro']);
  assert.equal(typeof r.quant.score, 'number');
});

test('API: getFX, getStandings, getTeamInfo e checkConnectivity existem', () => {
  for (const k of ['getFX', 'getStandings', 'getTeamInfo', 'checkConnectivity']) {
    assert.equal(typeof IND.API[k], 'function', k);
  }
});
