// Gera supabase/seed/catalogo-sit-60.sql a partir do CSV de catálogo.
// Uso: node scripts/gerar-seed-biblioteca.js [entrada.csv] [saida.sql]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const B = require('../biblioteca-core.js');

const entrada = process.argv[2] || path.join(__dirname, '../supabase/seed/catalogo-sit-60.csv');
const saida = process.argv[3] || path.join(__dirname, '../supabase/seed/catalogo-sit-60.sql');

const COLS = ['source_id','title','authors','year','edition','isbn_doi','discipline','document_type',
  'application','acquisition_status','duplicate_of','pending_note','file_location','repository_path',
  'reading_status','methodology_status','evidence_grade'];

const lit = v => {
  if (v === undefined || v === null || String(v).trim() === '') return 'null';
  return "'" + String(v).replace(/'/g, "''") + "'";
};

// O banco só aceita os estados oficiais. Duplicata, pendência e artigo entram como
// 'A localizar'; a situação real fica em duplicate_of, pending_note e document_type.
function statusParaBanco(v) {
  return /^(Mesmo registro|Pendente|Artigo)/.test(String(v || '')) ? 'A localizar' : (v || 'A localizar');
}

function gerar(rows) {
  rows = rows.map(r => ({ ...r, acquisition_status: statusParaBanco(r.acquisition_status) }));
  const erros = rows.map(r => [r.source_id, B.validateItem({ ...r, year: r.year || '' })]).filter(([, e]) => e.length);
  if (erros.length) throw new Error('registros inválidos: ' + JSON.stringify(erros));
  const values = rows.map(r => '  (' + COLS.map(c => c === 'year' ? (r.year ? Number(r.year) : 'null') : lit(r[c])).join(', ') + ')');
  return [
    '-- Gerado por scripts/gerar-seed-biblioteca.js. Não editar à mão.',
    `insert into public.sit_library_items (${COLS.join(', ')}) values`,
    values.join(',\n'),
    'on conflict (source_id) do nothing;',
    '',
  ].join('\n');
}

if (require.main === module) {
  const rows = B.parseCSV(fs.readFileSync(entrada, 'utf8'));
  fs.writeFileSync(saida, gerar(rows), 'utf8');
  console.log(`seed gerado: ${rows.length} registros -> ${saida}`);
}
module.exports = { gerar, COLS, statusParaBanco };
