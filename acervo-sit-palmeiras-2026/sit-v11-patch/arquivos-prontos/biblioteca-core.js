// biblioteca-core.js — lógica pura do SIT Library Admin (sem DOM, sem rede).
// Regras vêm da especificação em biblioteca/especificacao-sit-library-admin.md.
'use strict';

const STATUS = Object.freeze([
  'A localizar',
  'Localizado',
  'A adquirir',
  'Recebido',
  'Catalogado',
  'Em leitura',
  'Estudado',
]);

const DOC_TYPES = Object.freeze(['livro', 'artigo', 'protocolo', 'tese', 'código']);
const PRIORITIES = Object.freeze(['máxima', 'alta', 'média', 'baixa']);
const READING = Object.freeze(['Não iniciado', 'Parcial', 'Integral']);
const METHOD = Object.freeze(['Não avaliado', 'Em avaliação', 'Avaliado']);
const EVIDENCE = Object.freeze(['A', 'B', 'C', 'D', '']);

const ID_RE = /^SIT-L\d{3}$/;

// Transição só avança uma etapa por vez. Voltar exige ação explícita fora daqui.
function nextStatus(current) {
  const i = STATUS.indexOf(current);
  if (i < 0) return { ok: false, error: `estado desconhecido: ${current}` };
  if (i === STATUS.length - 1) return { ok: false, error: 'já está no último estado' };
  return { ok: true, value: STATUS[i + 1] };
}

function canTransition(from, to) {
  const a = STATUS.indexOf(from), b = STATUS.indexOf(to);
  return a >= 0 && b === a + 1;
}

// Valida um registro antes de gravar. Devolve lista de erros (vazia = válido).
function validateItem(item) {
  const errs = [];
  if (!item || typeof item !== 'object') return ['registro ausente'];
  if (!ID_RE.test(item.source_id || '')) errs.push('source_id deve seguir SIT-Lnnn');
  if (!String(item.title || '').trim()) errs.push('título obrigatório');
  if (!String(item.authors || '').trim()) errs.push('autor obrigatório');
  if (item.year !== undefined && item.year !== null && item.year !== '') {
    const y = Number(item.year);
    if (!Number.isInteger(y) || y < 1400 || y > 2100) errs.push('ano inválido');
  }
  if (item.document_type && !DOC_TYPES.includes(item.document_type)) errs.push('tipo de documento inválido');
  if (item.priority && !PRIORITIES.includes(item.priority)) errs.push('prioridade inválida');
  if (item.acquisition_status && !STATUS.includes(item.acquisition_status) && !/^(Mesmo registro|Pendente|Artigo)/.test(item.acquisition_status)) {
    errs.push('situação de aquisição inválida');
  }
  if (item.reading_status && !READING.includes(item.reading_status)) errs.push('status de leitura inválido');
  if (item.methodology_status && !METHOD.includes(item.methodology_status)) errs.push('status metodológico inválido');
  if (item.evidence_grade !== undefined && !EVIDENCE.includes(item.evidence_grade)) errs.push('grau de evidência inválido');
  if (item.isbn_doi && !/^(\d{10}|\d{13}|97[89]\d{10}|10\.\d{4,9}\/\S+)$/.test(String(item.isbn_doi).replace(/[-\s]/g, ''))) {
    errs.push('ISBN ou DOI com formato inválido');
  }
  return errs;
}

// Chave para detectar duplicata: título normalizado + sobrenome do primeiro autor.
function normalizeText(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeKey(item) {
  const first = String(item.authors || '').split(/,| e | and |;/i)[0].trim();
  const surname = normalizeText(first).split(' ').filter(Boolean).pop() || '';
  return `${normalizeText(item.title)}|${surname}`;
}

// Agrupa registros que parecem a mesma obra. Ignora o próprio registro canônico.
function findDuplicates(items) {
  const groups = new Map();
  for (const it of items) {
    const k = dedupeKey(it);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it.source_id);
  }
  return [...groups.values()].filter(g => g.length > 1);
}

// Escapa um campo para CSV (RFC 4180).
function csvField(v) {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCSV(items, columns) {
  const cols = columns || Object.keys(items[0] || {});
  const lines = [cols.join(',')];
  for (const it of items) lines.push(cols.map(c => csvField(it[c])).join(','));
  return lines.join('\n') + '\n';
}

// Monta a linha de evento de auditoria para uma mudança de estado.
function buildEvent(sourceId, from, to, actor, nowIso) {
  return {
    source_id: sourceId,
    event: 'status',
    from_value: from,
    to_value: to,
    actor: actor || 'desconhecido',
    created_at: nowIso,
  };
}

// Lê CSV (RFC 4180) e devolve array de objetos, usando a primeira linha como cabeçalho.
function parseCSV(text) {
  const rows = []; let row = []; let field = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const API = { parseCSV, STATUS, DOC_TYPES, PRIORITIES, nextStatus, canTransition, validateItem, normalizeText, dedupeKey, findDuplicates, csvField, toCSV, buildEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.BIB = API;
