// sit-db.js — SIT · camada de dados (escopo atual: Mundial de Clubes 2026)
// Nenhum dado de mercado é escrito aqui. Os dados vêm do Supabase (sit_teams, sit_ranking_vpi, sit_matches)
// e são carregados apenas para os times de SCOPE.times. Mocks anteriores (100+ times, manchetes, chamadas,
// histórico ANR, ECO e FX) foram removidos em 02/12/2026 por estarem desatualizados e sem fonte verificada.
const SCOPE = {
  campeonato: 'Mundial de Clubes 2026',
  times: ['PAL', 'TOL', 'SUN', 'PSG'],   // TOL e SUN ainda sem dados no SIT
};
const DB = {};             // preenchido pelo LOADER (sit-supabase.js) apenas com SCOPE.times
const NEWS = [];
const MAESTRO = [];
const ANR_HISTORY = {};
const ECO_DATA = {};
const FX_BASE = {};

if (typeof window !== 'undefined') {
  window.SIT_DB = { SCOPE, DB, NEWS, MAESTRO, ANR_HISTORY, ECO_DATA, FX_BASE };
}
