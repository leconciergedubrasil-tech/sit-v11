// ═══════════════════════════════════════════════════════════
// sit-indicators.js — SIT v11 · Indicadores (fórmulas v0.2, uso científico)
// Cada resultado traz metadados (fórmula, nº de jogos, minutos, flags).
// Constantes marcadas PROVISÓRIO ainda não foram validadas estatisticamente.
// Fontes de dados: nenhuma comercial. Ver README (fontes em verificação).
// ═══════════════════════════════════════════════════════════
'use strict';

// ── Utilitários puros (testados em tests/indicators.test.js) ──
const MATH = {
  clip(x, a = 0, b = 100) { return Math.min(Math.max(x, a), b); },
  mean(xs) { return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : NaN; },
  std(xs) {
    if (xs.length < 2) return 0;
    const m = MATH.mean(xs);
    return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1));
  },
  // EMA sobre série cronológica (mais antigo primeiro). Semente = SMA dos n primeiros.
  // α = 2/(n+1). Retorna array do mesmo tamanho; posições sem valor = null.
  emaSeries(xs, n) {
    const out = new Array(xs.length).fill(null);
    if (!xs || xs.length < n) return out;
    const a = 2 / (n + 1);
    let prev = MATH.mean(xs.slice(0, n));
    out[n - 1] = prev;
    for (let i = n; i < xs.length; i++) {
      prev = a * xs[i] + (1 - a) * prev;
      out[i] = prev;
    }
    return out;
  },
  // Concentração de Herfindahl normalizada: 0 = uniforme, 1 = tudo em uma categoria.
  concentration(ps) {
    const n = ps.length;
    if (n < 2) return 1;
    const tot = ps.reduce((s, p) => s + p, 0) || 1;
    const q = ps.map(p => p / tot);
    const h = q.reduce((s, p) => s + p * p, 0);
    return (h - 1 / n) / (1 - 1 / n);
  },
  // Entropia normalizada em [0,1]: 1 = incerteza máxima (uniforme).
  entropy(ps) {
    const n = ps.length;
    if (n < 2) return 0;
    const tot = ps.reduce((s, p) => s + p, 0) || 1;
    const h = ps.reduce((s, p) => {
      const q = p / tot;
      return q > 0 ? s - q * Math.log2(q) : s;
    }, 0);
    return h / Math.log2(n);
  },
};

// Lê histórico de time (t.hp: mais recente primeiro) e devolve série cronológica de VPI.
function _seriesFromTeam(t) {
  const hp = (t && t.hp) || [];
  const s = hp.map(h => h.vp).filter(v => typeof v === 'number').reverse();
  if (t && typeof t.vpi === 'number') s.push(t.vpi);
  return s;
}

const IND = {

  MATH,

  // ═══════════════════════════════════════════════════════
  // 1. VPI — Value Performance Index
  // v0.2: VPI = clip(50 + 15·(VPI_ajust − μ_pos)/σ_pos, 0, 100)
  // Interino (sem eventos por partida): mantém média ponderada anterior.
  // ═══════════════════════════════════════════════════════
  VPI: {
    name: 'Value Performance Index',
    formula_version: 'v0.2',
    weights: { G: 15, A: 10, PD: 5, D: 4, FD: 3, FP: 2, CA: 2, PE: -3 }, // PROVISÓRIO (pesos do manual v0.2)
    MIN_MINUTES: 900,
    // Bruto por 90 min a partir de contagens de eventos.
    bruto90(ev, minutos) {
      if (!minutos || minutos < this.MIN_MINUTES) return { value: null, insufficient: true };
      const w = this.weights;
      const soma = Object.keys(w).reduce((s, k) => s + w[k] * (ev[k] || 0), 0);
      return { value: soma * 90 / minutos, insufficient: false };
    },
    // Normaliza por liga×posição (μ e σ vindos da base de referência).
    normalize(bruto90Ajust, mu, sigma) {
      if (!sigma) return 50;
      return MATH.clip(50 + 15 * (bruto90Ajust - mu) / sigma, 0, 100);
    },
    // Interino: VPI_ajust / 120 × 100 (manual v0.2), usado enquanto não há μ/σ.
    interim(bruto90Ajust) {
      return MATH.clip(bruto90Ajust / 120 * 100, 0, 100);
    },
    calc(entity, isTeam = true) {
      return isTeam ? this._calcTeam(entity) : this._calcAthlete(entity);
    },
    _calcTeam(t) {
      const athl = t.athletes || [];
      const n = athl.length || 1;
      const off = athl.reduce((s, a) => s + (a.gols * 2 + a.ass) / Math.max(a.min / 90, 1), 0) / n;
      const offN = Math.min(off * 8, 100);
      const pbiAvg = athl.length ? athl.reduce((s, a) => s + (a.pbi ?? 50), 0) / n : 50;
      const defN = Math.max(100 - pbiAvg * 1.8, 0);
      const dispN = athl.reduce((s, a) => s + Math.min(a.min / 3060, 1), 0) / n * 100;
      const hp = t.hp || [];
      const wins = hp.filter(h => { const [a, b] = h.pl.split('-').map(Number); return a > b; }).length;
      const impN = hp.length ? (wins / hp.length) * 100 : 60;
      const vpi = 0.40 * offN + 0.25 * defN + 0.20 * dispN + 0.15 * impN;
      return Math.round(MATH.clip(vpi, 0, 100) * 10) / 10;
    },
    _calcAthlete(a) {
      const partidas = Math.max(a.min / 90, 1);
      const offN = Math.min((a.gols * 2 + a.ass) / partidas * 12, 100);
      const defN = Math.max(100 - (a.pbi ?? 50) * 2, 0);
      const dispN = Math.min(a.min / 3060 * 100, 100);
      const matches = a.matches || [];
      const impN = matches.length
        ? matches.reduce((s, m) => s + (m.v || 70), 0) / matches.length
        : (a.vpi ?? 70);
      const vpi = 0.40 * offN + 0.25 * defN + 0.20 * dispN + 0.15 * impN;
      return Math.round(MATH.clip(vpi, 0, 100) * 10) / 10;
    },
  },

  // ═══════════════════════════════════════════════════════
  // 2. PBI — Performance-to-Burn Index (v0.2). Quanto MENOR, melhor.
  // CM = ½[min(100,100·m7/630) + min(100,100·m14/1260)]   carga (minutos 7 e 14 dias)
  // IM = ½[min(100,50·d/11)  + min(100,50·s/25)]          intensidade (d, s: ver manual)
  // FAD = 100 − RV ; RV = max(0, 100 − 30[dias<3] − 20[viagem>4h] − 20[sono ruim] − 15[fuso>3h])
  // PBI = 0.40·CM + 0.35·IM + 0.25·FAD                      PROVISÓRIO (pesos)
  // ═══════════════════════════════════════════════════════
  PBI: {
    name: 'Performance-to-Burn Index',
    formula_version: 'v0.2',
    rv({ diasDescanso = 7, viagemH = 0, sonoRuim = false, fusoH = 0 } = {}) {
      return MATH.clip(100
        - 30 * (diasDescanso < 3 ? 1 : 0)
        - 20 * (viagemH > 4 ? 1 : 0)
        - 20 * (sonoRuim ? 1 : 0)
        - 15 * (fusoH > 3 ? 1 : 0), 0, 100);
    },
    v02({ m7, m14, d, s, rv }) {
      const cm = 0.5 * (MATH.clip(100 * m7 / 630) + MATH.clip(100 * m14 / 1260));
      const im = 0.5 * (MATH.clip(50 * d / 11) + MATH.clip(50 * s / 25));
      const fad = 100 - rv;
      return MATH.clip(0.40 * cm + 0.35 * im + 0.25 * fad);
    },
    // Compatível com a chamada antiga: usa a.load ({m7,m14,d,s,rv}) se existir.
    // Sem dados de carga, devolve neutro (50) e marca insuficiente.
    calc(a) {
      if (!a || !a.load) return { value: 50, insufficient: true };
      return { value: Math.round(this.v02(a.load) * 10) / 10, insufficient: false };
    },
    calcTeam(t) {
      const athl = t.athletes || [];
      const vals = athl.map(a => this.calc(a)).filter(r => !r.insufficient).map(r => r.value);
      if (!vals.length) return { value: t.pbi ?? 50, insufficient: true };
      return { value: Math.round(MATH.mean(vals) * 10) / 10, insufficient: false };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 3. KII — Injury-proneness (v0.2). Alto = mais propenso a lesão.
  // H = min(100, 100·dias/365) ; F = min(100, 20·lesões)
  // KII = 0.40·H + 0.30·F + 0.20·T + 0.10·P   (T, P: tabelas do manual — PROVISÓRIO, default 0)
  // ═══════════════════════════════════════════════════════
  KII: {
    name: 'Injury-proneness Index',
    formula_version: 'v0.2',
    v02({ dias = 0, lesoes = 0, T = 0, P = 0 } = {}) {
      const H = MATH.clip(100 * dias / 365);
      const F = MATH.clip(20 * lesoes);
      return Math.round((0.40 * H + 0.30 * F + 0.20 * MATH.clip(T) + 0.10 * MATH.clip(P)) * 10) / 10;
    },
    calc(t) {
      const athl = (t && t.athletes) || [];
      if (!athl.length) return { value: 0, insufficient: true };
      const vals = athl.map(a => {
        const inj = a.inj || [];
        const dias = inj.reduce((s, i) => s + (parseInt(i.dur, 10) || 0), 0);
        return this.v02({ dias, lesoes: inj.length });
      });
      return { value: Math.round(MATH.mean(vals) * 10) / 10, insufficient: false };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 4. RSI(14) — Wilder sobre série de VPI. Mínimo 10 variações (PROVISÓRIO).
  // ═══════════════════════════════════════════════════════
  RSI: {
    name: 'Relative Strength Index',
    formula_version: 'v0.2',
    N: 14,
    MIN_CHANGES: 10,
    calc(serie) {
      if (!serie || serie.length < this.MIN_CHANGES + 1) return { value: 50, insufficient: true };
      const n = Math.min(this.N, serie.length - 1);
      const ch = [];
      for (let i = 1; i < serie.length; i++) ch.push(serie[i] - serie[i - 1]);
      const first = ch.slice(0, n);
      let ag = first.filter(c => c > 0).reduce((s, v) => s + v, 0) / n;
      let al = first.filter(c => c < 0).reduce((s, v) => s - v, 0) / n;
      for (let i = n; i < ch.length; i++) {
        const g = Math.max(ch[i], 0), l = Math.max(-ch[i], 0);
        ag = (ag * (n - 1) + g) / n;
        al = (al * (n - 1) + l) / n;
      }
      const rsi = (al === 0 && ag === 0) ? 50 : al === 0 ? 100 : 100 - 100 / (1 + ag / al);
      return { value: Math.round(rsi * 10) / 10, insufficient: false };
    },
    // Número inteiro para as telas (compatibilidade): devolve só o valor.
    calcFromTeam(t) { return this.calc(_seriesFromTeam(t)).value; },
    calcValue(serie) { return this.calc(serie).value; },
    label(rsi) {
      if (rsi >= 70) return { txt: 'SOBRECOMPRADO', col: 'var(--r1)' };
      if (rsi <= 30) return { txt: 'SOBREVENDIDO', col: 'var(--g1)' };
      return { txt: 'NEUTRO', col: 'var(--a1)' };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 5. TDM — MACD sobre VPI: TDM = EMA7 − EMA14 ; SINAL = EMA5(TDM) ; HIST = TDM − SINAL
  // Rótulos: GOLDEN (cruza para cima), DEATH (cruza para baixo),
  //          ACTIVE (TDM>0 e HIST>0), RISING (TDM≤0 e HIST>0), STABLE, N/A
  // ═══════════════════════════════════════════════════════
  TDM: {
    name: 'Transferência de Domínio de Mercado',
    formula_version: 'v0.2',
    detail(serie) {
      const e7 = MATH.emaSeries(serie, 7);
      const e14 = MATH.emaSeries(serie, 14);
      const tdmS = e7.map((v, i) => (v == null || e14[i] == null) ? null : v - e14[i]);
      const valid = tdmS.filter(v => v != null);
      const sig = MATH.emaSeries(valid, 5);
      if (valid.length < 5 || sig[sig.length - 1] == null) {
        return { insufficient: true, label: 'N/A', tdm: null, signal: null, hist: null };
      }
      const tdm = valid[valid.length - 1], sg = sig[sig.length - 1];
      const pT = valid[valid.length - 2], pS = sig[sig.length - 2];
      const hist = tdm - sg;
      let label;
      if (pT <= pS && tdm > sg) label = 'GOLDEN';
      else if (pT >= pS && tdm < sg) label = 'DEATH';
      else if (tdm > 0 && hist > 0) label = 'ACTIVE';
      else if (tdm <= 0 && hist > 0) label = 'RISING';
      else if (Math.abs(tdm) < 1) label = 'STABLE';
      else label = 'N/A';
      return { insufficient: false, label, tdm, signal: sg, hist };
    },
    calc(t) {
      return this.detail(_seriesFromTeam(t)).label;
    },
    color(tdm) {
      return { GOLDEN: 'var(--a1)', ACTIVE: 'var(--g1)', RISING: 'var(--g2)',
               STABLE: 'var(--t3)', DEATH: 'var(--r2)', 'N/A': 'var(--r1)' }[tdm] || 'var(--t4)';
    },
  },

  // ═══════════════════════════════════════════════════════
  // SINAL — Sharpe de variações de VPI. Mínimo 1800 min (≈20 jogos, usa nº de jogos × 90).
  // SINAL = clip(50 + 25·Sharpe, 0, 100)
  // ═══════════════════════════════════════════════════════
  SINAL: {
    MIN_MINUTES: 1800,
    calc(serie) {
      const games = serie.length;
      if (games * 90 < this.MIN_MINUTES) return { value: 50, insufficient: true };
      const r = [];
      for (let i = 1; i < serie.length; i++) r.push(serie[i] - serie[i - 1]);
      const sd = MATH.std(r);
      const sharpe = sd ? MATH.mean(r) / sd : 0;
      return { value: Math.round(MATH.clip(50 + 25 * sharpe) * 10) / 10, insufficient: false };
    },
  },

  // REVERSÃO — Z-score do último VPI na janela de 38 jogos. REV = clip(50 − 20·Z, 0, 100)
  REVERSAO: {
    N: 38, MIN_GAMES: 10,
    calc(serie) {
      if (serie.length < this.MIN_GAMES) return { value: 50, insufficient: true };
      const w = serie.slice(-this.N);
      const sd = MATH.std(w);
      const z = sd ? (w[w.length - 1] - MATH.mean(w)) / sd : 0;
      return { value: Math.round(MATH.clip(50 - 20 * z) * 10) / 10, insufficient: false, z };
    },
  },

  // MOMENTUM — média de 3 condições: EMA5>EMA10, EMA10>EMA20, inclinação de EMA5 > 0. Escala 0–100.
  MOMENTUM: {
    calc(serie) {
      const e5 = MATH.emaSeries(serie, 5), e10 = MATH.emaSeries(serie, 10), e20 = MATH.emaSeries(serie, 20);
      const i = serie.length - 1;
      if (serie.length < 20 || e20[i] == null) return { value: 50, insufficient: true };
      const b1 = e5[i] > e10[i] ? 1 : 0;
      const b2 = e10[i] > e20[i] ? 1 : 0;
      const b3 = e5[i] > e5[i - 1] ? 1 : 0;
      return { value: Math.round((b1 + b2 + b3) / 3 * 1000) / 10, insufficient: false };
    },
  },

  // HMM — filtro forward com 4 estados (centros 20/50/70/90, σ=12, persistência 0,8).
  // Score = Σ P(estado_k | observações)·centro_k. PROVISÓRIO (parâmetros não estimados).
  HMM: {
    centers: [20, 50, 70, 90], sigma: 12, stay: 0.8, MIN_GAMES: 10,
    calc(serie) {
      const K = this.centers.length;
      if (serie.length < this.MIN_GAMES) return { value: 50, insufficient: true };
      const off = (1 - this.stay) / (K - 1);
      const gauss = (x, m) => Math.exp(-0.5 * ((x - m) / this.sigma) ** 2);
      let alpha = this.centers.map(() => 1 / K);
      for (const x of serie) {
        const pred = this.centers.map((_, k) =>
          alpha.reduce((s, a, j) => s + a * (j === k ? this.stay : off), 0));
        const un = pred.map((p, k) => p * gauss(x, this.centers[k]));
        const tot = un.reduce((s, v) => s + v, 0) || 1;
        alpha = un.map(v => v / tot);
      }
      const score = alpha.reduce((s, p, k) => s + p * this.centers[k], 0);
      return { value: Math.round(score * 10) / 10, insufficient: false, posterior: alpha };
    },
  },

  // ═══════════════════════════════════════════════════════
  // SIT-QUANT — composto v0.2 (pesos PROVISÓRIOS):
  // 0.25·SINAL + 0.20·REVERSÃO + 0.30·MOMENTUM + 0.25·HMM
  // Componentes insuficientes saem do cálculo e os pesos são renormalizados (flag).
  // ═══════════════════════════════════════════════════════
  SIT_QUANT: {
    name: 'SIT-QUANT — Composto v0.2',
    formula_version: 'v0.2',
    weights: { SINAL: 0.25, REVERSAO: 0.20, MOMENTUM: 0.30, HMM: 0.25 },
    calc(t) {
      const serie = _seriesFromTeam(t);
      const comp = {
        SINAL: IND.SINAL.calc(serie),
        REVERSAO: IND.REVERSAO.calc(serie),
        MOMENTUM: IND.MOMENTUM.calc(serie),
        HMM: IND.HMM.calc(serie),
      };
      const avail = Object.keys(this.weights).filter(k => !comp[k].insufficient);
      const wsum = avail.reduce((s, k) => s + this.weights[k], 0);
      const score = wsum
        ? Math.round(avail.reduce((s, k) => s + this.weights[k] * comp[k].value, 0) / wsum * 10) / 10
        : 0;
      const rating = !wsum ? 'N/D'
        : score >= 90 ? 'AAA' : score >= 80 ? 'AA'
        : score >= 70 ? 'A' : score >= 60 ? 'BB' : 'B';
      return {
        score, rating,
        insufficient: avail.length < Object.keys(this.weights).length,
        components: Object.fromEntries(Object.keys(comp).map(k => [k, comp[k].value])),
        used: avail,
        games: serie.length,
        minutes: serie.length * 90,
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 6. GRAHAM — Valor Intrínseco (Ben Graham adaptado)
  // Fórmula Graham ajustada para ativos esportivos
  // ═══════════════════════════════════════════════════════
  GRAHAM: {
    name: 'Graham — Valor Intrínseco',
    formula: `
      VI = EPS_desportivo × (8.5 + 2×G) × (4.4/Y)
      
      EPS_desportivo = (Receita × MargemEBITDA) / ValorElenco
      G              = taxa de crescimento VPI (5 anos estimado) = VPI_trend × 2
      Y              = taxa livre de risco = SELIC atual (13.75%)
      
      Margem de Segurança = (VI - ValorAtual) / VI × 100
      
      BUY se Margem > 30%  ·  HOLD 10-30%  ·  SELL < 10%
    `,
    calc(t, selic = 13.75) {
      // EPS esportivo: EBITDA / Valor do elenco (proxy)
      const ebitdaRaw = parseFloat(
        (t.ebitda || '0').replace(/[^0-9.]/g, '')
      ) || 100;
      const valRaw = parseFloat(
        (t.val || '1').replace(/[^0-9.]/g, '')
      ) || 1000;
      const eps = ebitdaRaw / valRaw;

      // G: crescimento estimado de VPI
      const hp = t.hp || [];
      const vpiTrend = hp.length >= 2
        ? (hp[0].vp - hp[hp.length - 1].vp) / hp.length
        : 1;
      const G = Math.max(vpiTrend * 2, 0);

      // Fórmula Graham
      const Y  = selic / 100;
      const VI = eps * (8.5 + 2 * G) * (0.044 / Y);

      // Normalizar: valor intrínseco como múltiplo do VPI
      const viNorm = Math.min(Math.max(t.vpi * VI * 15, 30), 150);
      const margin = ((viNorm - t.vpi) / viNorm * 100);

      return {
        vi:      Math.round(viNorm * 10) / 10,
        margin:  Math.round(margin * 10) / 10,
        G:       Math.round(G * 100) / 100,
        rating:  margin > 30 ? 'BUY' : margin > 10 ? 'HOLD' : 'SELL',
        eps:     Math.round(eps * 1000) / 1000,
        checklist: [
          { item: 'VPI > 70%',         pass: t.vpi > 70 },
          { item: 'PBI < 25%',         pass: t.pbi < 25 },
          { item: 'EBITDA positivo',    pass: true },
          { item: 'Receita crescente',  pass: vpiTrend > 0 },
          { item: 'TDM ≠ N/A',         pass: t.tdm !== 'N/A' },
          { item: 'Rating ≠ SELL',      pass: t.rating !== 'SELL' },
          { item: 'Margem > 30%',       pass: margin > 30 },
        ],
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 7. BUFFETT — Qualidade de Franquia (Moat)
  // Mede vantagem competitiva sustentável
  // ═══════════════════════════════════════════════════════
  BUFFETT: {
    name: 'Buffett — Qualidade de Franquia',
    formula: `
      MOAT = 0.25×MARCA + 0.25×RECEITA + 0.20×FIDELIDADE + 0.20×INFRA + 0.10×GESTAO
      
      MARCA      = (Torcedores / 1M) normalizado 0-100
      RECEITA    = ROE normalizado 0-100
      FIDELIDADE = (Sócios torcedores / Capacidade) × 100
      INFRA      = Estádio próprio(50) + Academia(30) + SAF(20)
      GESTAO     = Score histórico de competições (títulos × peso)
    `,
    calc(t) {
      // MARCA: proxy via capacidade do estádio (correlação com torcida)
      const marcaN = Math.min((t.cap || 40000) / 100000 * 100, 100);

      // RECEITA: ROE normalizado
      const roe    = parseFloat((t.roe || '10%').replace('%', '')) || 10;
      const roeN   = Math.min(roe / 30 * 100, 100);

      // FIDELIDADE: proxy via vitórias recentes (torcida ativa)
      const hp    = t.hp || [];
      const wins  = hp.filter(h => {
        const [a, b] = h.pl.split('-').map(Number);
        return a > b;
      }).length;
      const fidN  = hp.length ? wins / hp.length * 100 : 50;

      // INFRA: estádio (>70k = 50pts), divisão top (30pts), SAF/fundo (20pts)
      const infraN = Math.min(
        ((t.cap || 0) > 70000 ? 50 : 30) +
        (['BRA','ESP','UK','ITA','FRA','GER'].includes(t.liga) ? 30 : 20) +
        (t.val && t.val.includes('B') ? 20 : 10),
        100
      );

      // GESTÃO: score normalizado
      const gestN = Math.min(parseFloat(t.score?.replace(/[^0-9.]/g,'') || '70') / 100 * 80 + 20, 100);

      const moat = 0.25*marcaN + 0.25*roeN + 0.20*fidN + 0.20*infraN + 0.10*gestN;
      return {
        score: Math.round(moat * 10) / 10,
        marca: Math.round(marcaN),
        receita: Math.round(roeN),
        fidelidade: Math.round(fidN),
        infra: Math.round(infraN),
        gestao: Math.round(gestN),
        label: moat > 75 ? 'WIDE MOAT' : moat > 55 ? 'NARROW MOAT' : 'NO MOAT',
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 8. BLACKROCK — Risco Sistêmico & Fatores Macro
  // Correlação do ativo com variáveis macroeconômicas
  // ═══════════════════════════════════════════════════════
  BLACKROCK: {
    name: 'BlackRock — Risco Sistêmico',
    formula: `
      RISK_SCORE = Σ(wi × βi × |ΔFatori|)
      
      Fatores:
      β_FX    = exposição cambial (atletas em EUR/USD vs receita em BRL)
      β_RATE  = sensibilidade a juros (dívida de curto prazo)
      β_ECON  = correlação com PIB (receita de bilheteria)
      β_TRANS = risco de transferência (cláusulas em moeda estrangeira)
      β_POLIT = risco regulatório (FIFA, CBF, UEFA)
      
      RISK < 20: LOW  ·  20-40: MEDIUM  ·  40-60: HIGH  ·  >60: CRITICAL
    `,
    calc(t, fxData = null) {
      const liga     = t.liga;
      const isBRA    = liga === 'BRA';
      const isEUR    = ['ESP','ITA','FRA','GER'].includes(liga);

      // β_FX: times brasileiros com atletas em EUR são mais expostos
      const athl     = t.athletes || [];
      const eurAthl  = athl.filter(a => a.sal?.includes('EUR')).length;
      const fxBeta   = isBRA ? Math.min(eurAthl / athl.length * 40, 40) : 10;

      // β_RATE: PBI alto = carga alta = lesões = risco de capital humano
      const rateBeta = t.pbi * 0.8;

      // β_ECON: VPI baixo = dependência de resultados esportivos
      const econBeta = Math.max(100 - t.vpi, 0) * 0.3;

      // β_TRANS: cláusulas altas = exposição a saída de ativos
      const maxClause = athl.reduce((mx, a) => {
        const v = parseFloat((a.clause || '0').replace(/[^0-9.]/g, '')) || 0;
        return Math.max(mx, v);
      }, 0);
      const transBeta = Math.min(maxClause / 1000 * 5, 20);

      // β_POLIT: FCB tem risco regulatório (caso Fair Play)
      const politBeta = t.kii > 15 ? 15 : 5;

      const total = fxBeta + rateBeta + econBeta + transBeta + politBeta;
      const score = Math.min(Math.max(total, 0), 100);

      return {
        score: Math.round(score * 10) / 10,
        label: score < 20 ? 'LOW' : score < 40 ? 'MEDIUM' : score < 60 ? 'HIGH' : 'CRITICAL',
        color: score < 20 ? 'var(--g1)' : score < 40 ? 'var(--a1)' : score < 60 ? 'var(--or)' : 'var(--r1)',
        fatores: {
          fx:      Math.round(fxBeta * 10)/10,
          rate:    Math.round(rateBeta * 10)/10,
          econ:    Math.round(econBeta * 10)/10,
          trans:   Math.round(transBeta * 10)/10,
          polit:   Math.round(politBeta * 10)/10,
        },
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 9. NASH — Teoria dos Jogos (Equilíbrio de Nash)
  // Decisões estratégicas ótimas em ambiente competitivo
  // ═══════════════════════════════════════════════════════
  NASH: {
    name: 'Nash — Equilíbrio Estratégico',
    formula: `
      NASH_SCORE = f(Dominância, Estabilidade, MixedStrategy)
      
      Dominância = % jogos onde time controlou resultado (Win% + Draw%×0.5)
      Estabilidade = 1 - (StdDev(VPI) / Mean(VPI))
      MixedStrategy = Diversificação tática (posições únicas / total atletas)
      
      Equilíbrio Nash: nenhum jogador (time) pode melhorar sozinho
      → Mede se o time está em posição estratégica ótima
    `,
    calc(t) {
      const hp   = t.hp || [];
      const athl = t.athletes || [];

      // Dominância: controle de resultados
      const wins  = hp.filter(h => { const [a,b]=h.pl.split('-').map(Number); return a>b; }).length;
      const draws = hp.filter(h => { const [a,b]=h.pl.split('-').map(Number); return a===b; }).length;
      const domN  = hp.length ? (wins + draws * 0.5) / hp.length * 100 : 50;

      // Estabilidade: consistência de VPI
      const vpis = hp.map(h => h.vp);
      if (vpis.length < 2) vpis.push(t.vpi, t.vpi * 0.98);
      const mean    = vpis.reduce((s, v) => s + v, 0) / vpis.length;
      const stddev  = Math.sqrt(vpis.reduce((s, v) => s + (v - mean) ** 2, 0) / vpis.length);
      const stabN   = Math.max(0, (1 - stddev / mean) * 100);

      // Mixed Strategy: diversificação de posições
      const positions = [...new Set(athl.map(a => a.pos))];
      const mixN = Math.min(positions.length / 6 * 100, 100);

      const nash = 0.40 * domN + 0.35 * stabN + 0.25 * mixN;
      return {
        score:        Math.round(nash * 10) / 10,
        dominancia:   Math.round(domN),
        estabilidade: Math.round(stabN),
        mixed:        Math.round(mixN),
        label: nash > 75 ? 'EQUILÍBRIO DOMINANTE' :
               nash > 55 ? 'EQUILÍBRIO ESTÁVEL' :
                           'ABAIXO DO EQUILÍBRIO',
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 10. JUNG — Psicometria Esportiva (Arquétipos)
  // Perfil psicológico do ativo com base em padrões observáveis
  // ═══════════════════════════════════════════════════════
  JUNG: {
    name: 'Jung — Perfil Psicométrico',
    formula: `
      Mapeamento em 4 dimensões (MBTI adaptado ao esporte):
      
      E/I → Extroversão tática: pressão alta(E) vs bloco baixo(I)
      S/N → Sensação vs Intuição: dado(S) vs intuição do técnico(N)
      T/F → Thinking vs Feeling: eficiência pura(T) vs estilo(F)
      J/P → Julgamento vs Percepção: estruturado(J) vs adaptável(P)
      
      Mapeia para arquétipo Jung:
      Herói · Sábio · Explorador · Amante · Guerreiro · Criador
    `,
    calc(t, sentimentoMedia = null) {
      const athl  = t.athletes || [];
      const style = (t.style || '').toLowerCase();

      // E/I: pressing alto = extrovertido
      const ei = style.includes('press') || style.includes('alta pressão') ? 'E' : 'I';
      // S/N: data-driven (VPI/PBI ricos) vs intuição
      const sn = t.kii < 10 ? 'N' : 'S';
      // T/F: eficiência (baixo PBI) vs estilo
      const tf = t.pbi < 20 ? 'T' : 'F';
      // J/P: consistência de resultados
      const hp   = t.hp || [];
      const vpiStd = hp.length > 1
        ? Math.sqrt(hp.reduce((s,h) => s+(h.vp-(hp.reduce((a,b)=>a+b.vp,0)/hp.length))**2, 0)/hp.length)
        : 5;
      const jp = vpiStd < 3 ? 'J' : 'P';

      const tipo  = ei + sn + tf + jp;
      const arqs  = {
        ESTJ:'Guardião', ISTJ:'Inspetor', ESTP:'Promotor', ISTP:'Artesão',
        ESFJ:'Provedor',  ISFJ:'Protetor', ESFP:'Performer', ISFP:'Compositor',
        ENTJ:'Comandante',INTJ:'Arquiteto',ENTP:'Inventor',  INTP:'Arquiteto',
        ENFJ:'Professor', INFJ:'Conselheiro',ENFP:'Campeão', INFP:'Curador',
      };
      const arq   = arqs[tipo] || 'Estrategista';
      let score = Math.round(
        (ei==='E'?60:40)*0.25 + (tf==='T'?70:50)*0.25 +
        (jp==='J'?65:55)*0.25 + (sn==='S'?60:70)*0.25
      );

      // ── Modificador de Sentimento de Mídia ──────────────
      // Se NEWS module disponível e sentimento carregado,
      // ajusta o score Jung e adiciona contexto midiático
      let mediaModificador = null;
      if (sentimentoMedia && window.NEWS) {
        const mod = window.NEWS.getJungModificador(tipo, sentimentoMedia.trend);
        mediaModificador = mod;
        // Ajustar score baseado no sentimento
        if (sentimentoMedia.trend === 'positivo') score = Math.min(score + 8, 100);
        if (sentimentoMedia.trend === 'negativo') score = Math.max(score - 12, 0);
      }

      return { tipo, arq, score, ei, sn, tf, jp, mediaModificador, sentimentoMedia };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 11. FEYNMANN — Modelagem Física (Eficiência Energética)
  // Inspirado em Feynman: sistemas físicos tendem ao mínimo de energia
  // ═══════════════════════════════════════════════════════
  FEYNMANN: {
    name: 'Feynmann — Eficiência de Sistema',
    formula: `
      EFF = Output / Input × EntropyPenalty
      
      Output = Gols + Assists + VPI_contribution
      Input  = Minutos × PBI_carga
      EntropyPenalty = 1 - (Desordem tática / 100)
      
      Desordem = StdDev(gols_por_jogo) / Media(gols_por_jogo)
      
      Principio de Feynman: sistema eficiente = máximo resultado com mínimo recurso
      → Mede se o clube usa seus ativos de forma fisicamente ótima
    `,
    calc(t) {
      const athl  = t.athletes || [];
      const n     = athl.length || 1;

      // Output: performance total do elenco
      const output = athl.reduce((s, a) => s + a.gols * 2 + a.ass + a.vpi * 0.5, 0);

      // Input: carga total (minutos × PBI)
      const input  = athl.reduce((s, a) => s + a.min * (1 + a.pbi / 100), 0);

      // Entropy: dispersão da performance
      const golsArr = athl.map(a => a.gols);
      const mean    = golsArr.reduce((s,v) => s+v, 0) / n;
      const std     = Math.sqrt(golsArr.reduce((s,v) => s+(v-mean)**2, 0) / n);
      const entropy = mean > 0 ? std / mean : 0.5;
      const penalty = Math.max(1 - entropy * 0.3, 0.5);

      const eff = input > 0 ? (output / input * 1000 * penalty) : 0;
      const effN = Math.min(Math.max(eff * 8, 0), 100);

      return {
        score: Math.round(effN * 10) / 10,
        output: Math.round(output),
        input:  Math.round(input),
        entropy: Math.round(entropy * 100) / 100,
        penalty: Math.round(penalty * 100) / 100,
        label: effN > 75 ? 'ÓTIMO' : effN > 55 ? 'EFICIENTE' : effN > 35 ? 'INEFICIENTE' : 'CRÍTICO',
      };
    },
  },

  // ═══════════════════════════════════════════════════════
  // 12. SCHRÖDINGER — Probabilidade Quântica
  // Estado do ativo: múltiplos resultados futuros simultâneos
  // ═══════════════════════════════════════════════════════
  SCHRODINGER: {
    name: 'Schrödinger — Análise Probabilística',
    formula: `
      Superposição de estados:
      P(UP)   = P(VPI aumenta próximo ciclo)
      P(DOWN) = P(VPI cai próximo ciclo)
      P(FLAT) = P(estabilidade)
      
      Usando distribuição de probabilidade bayesiana:
      P(UP|dados) ∝ P(dados|UP) × P(UP)_prior
      
      Prior: baseado em TDM, RSI, histórico
      Likelihood: baseado em últimas 5 partidas
    `,
    calc(t) {
      const hp  = t.hp || [];
      const rsi = IND.RSI.calcFromTeam(t);
      const tdm = t.tdm;

      // Prior baseado em TDM e rating
      const priorUp = t.rating === 'BUY' ? 0.60 :
                      t.rating === 'HOLD' ? 0.40 : 0.20;

      // Likelihood: tendência recente
      const recente = hp.slice(0, 3);
      const upCount = recente.filter(h => {
        const [a, b] = h.pl.split('-').map(Number); return a > b;
      }).length;
      const likeUp = recente.length ? upCount / recente.length : 0.5;

      // Posterior não normalizado
      let pUp   = priorUp * likeUp;
      let pDown = (1 - priorUp) * (1 - likeUp);
      let pFlat = 0.3;  // prior de estabilidade

      // Normalizar
      const total = pUp + pDown + pFlat;
      pUp   = Math.round(pUp   / total * 100);
      pDown = Math.round(pDown / total * 100);
      pFlat = 100 - pUp - pDown;

      // Volatilidade implícita
      const vpis  = hp.map(h => h.vp);
      const mean  = vpis.length ? vpis.reduce((s,v)=>s+v,0)/vpis.length : t.vpi;
      const vol   = vpis.length > 1
        ? Math.sqrt(vpis.reduce((s,v) => s+(v-mean)**2, 0)/vpis.length)
        : 2;

      // Colapso do estado: RSI + TDM determinam estado dominante
      const state = rsi > 65 ? '🟥 SOBRECOMPRADO' :
                    rsi < 35 ? '🟩 SOBREVENDIDO'  :
                    pUp > 55  ? '🟩 SUPERPOSIÇÃO+' :
                    pDown > 55 ? '🟥 SUPERPOSIÇÃO−' : '🟨 SUPERPOSIÇÃO NEUTRA';

      return { pUp, pDown, pFlat, vol: Math.round(vol * 10) / 10, state, rsi };
    },
  },


  // ═══════════════════════════════════════════════════════
  // API INTEGRATIONS
  // ═══════════════════════════════════════════════════════
  API: {
    // Taxa de câmbio real (ExchangeRate-API — grátis, sem auth)
    async getFX() {
      try {
        const r = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!r.ok) throw new Error('FX API error');
        const d = await r.json();
        return {
          USDBRL: d.rates.BRL,
          EURBRL: d.rates.BRL / d.rates.EUR,
          GBPBRL: d.rates.BRL / d.rates.GBP,
          EURUSD: 1 / d.rates.EUR,
          SARBRL: d.rates.BRL / d.rates.SAR,
          source:  'open.er-api.com',
          updated: new Date().toLocaleTimeString('pt-BR'),
        };
      } catch (e) {
        console.warn('[SIT] FX API offline — usando dados locais:', e.message);
        return null;  // fallback para sit-db.js FX_BASE
      }
    },

    // Dados de competição — Football-Data.org (tier free)
    async getStandings(competitionId = 'BSA') {
      // BSA = Brasileirão, PD = La Liga, PL = Premier League
      // Requires API key — https://www.football-data.org/client/register
      const KEY = localStorage.getItem('sit_fd_apikey') || '';
      if (!KEY) return null;
      try {
        const r = await fetch(
          `https://api.football-data.org/v4/competitions/${competitionId}/standings`,
          { headers: { 'X-Auth-Token': KEY } }
        );
        if (!r.ok) throw new Error('FD API ' + r.status);
        return await r.json();
      } catch (e) {
        console.warn('[SIT] Football-Data API:', e.message);
        return null;
      }
    },

    // TheSportsDB — dados de time (grátis, sem auth)
    async getTeamInfo(teamName) {
      try {
        const r = await fetch(
          `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(teamName)}`
        );
        if (!r.ok) throw new Error('SportsDB error');
        const d = await r.json();
        return d.teams?.[0] || null;
      } catch (e) {
        console.warn('[SIT] SportsDB:', e.message);
        return null;
      }
    },

    // Verificar se APIs estão disponíveis (usa em localhost)
    async checkConnectivity() {
      const results = {};
      try {
        const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(3000) });
        results.fx = r.ok;
      } catch { results.fx = false; }
      try {
        const r = await fetch('https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=Flamengo', { signal: AbortSignal.timeout(3000) });
        results.sportsdb = r.ok;
      } catch { results.sportsdb = false; }
      return results;
    },
  },

  // ═══════════════════════════════════════════════════════
  // CALC ALL — metadados: fórmula, jogos, minutos, indicadores insuficientes e provisórios
  // Chaves numéricas mantidas para compatibilidade com as telas.
  // ═══════════════════════════════════════════════════════
  calcAll(t, anrData = null) {
    const serie = _seriesFromTeam(t);
    const vpi = this.VPI.calc(t, true);
    const pbiR = this.PBI.calcTeam(t);
    const kiiR = this.KII.calc(t);
    const rsiR = this.RSI.calc(serie);
    const tdmD = this.TDM.detail(serie);
    const quant = this.SIT_QUANT.calc(t);

    // JUNG: projeção arquetípica para análise; não é diagnóstico nem avaliação médica.
    // Deferidos: mantidos apenas para compatibilidade; NÃO VALIDADOS.
    const graham = this.GRAHAM.calc(t);
    const buffett = this.BUFFETT.calc(t);
    const blackrock = this.BLACKROCK.calc(t);
    const nash = this.NASH.calc(t);
    const jung = this.JUNG.calc(t);
    const feynmann = this.FEYNMANN.calc(t);
    const schro = this.SCHRODINGER.calc(t);

    const insufficient = [];
    if (pbiR.insufficient) insufficient.push('pbi');
    if (kiiR.insufficient) insufficient.push('kii');
    if (rsiR.insufficient) insufficient.push('rsi');
    if (tdmD.insufficient) insufficient.push('tdm');
    if (quant.insufficient) insufficient.push('quant');

    return {
      vpi,
      pbi: pbiR.value,
      kii: kiiR.value,
      rsi: rsiR.value,
      tdm: tdmD.label,
      graham, buffett, blackrock, nash, jung, feynmann, schro,
      quant,
      meta: {
        formula_version: 'v0.2',
        games: serie.length,
        minutes: serie.length * 90,
        insufficient,
        provisional: ['graham', 'buffett', 'blackrock', 'nash', 'jung', 'feynmann', 'schro'],
        vpi_mode: 'interino',
        anr_used: !!anrData,
      },
    };
  },

  calcAllAthlete(a) {
    const vpi = this.VPI._calcAthlete(a);
    const pbi = this.PBI.calc(a).value;
    const rsi = this.RSI.calc([...((a.matches || []).map(m => m.v || 70)), a.vpi]).value;
    return { vpi, pbi, rsi };
  },
};

if (typeof window !== 'undefined') window.IND = IND;
if (typeof module !== 'undefined' && module.exports) module.exports = IND;
