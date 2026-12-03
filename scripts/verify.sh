#!/usr/bin/env bash
# Verificação do SIT: sintaxe, testes unitários, testes estáticos e e2e de navegador.
# Uso: bash scripts/verify.sh   (e2e pula se o pacote 'playwright' não estiver instalado)
set -uo pipefail
cd "$(dirname "$0")/.."
falhas=0
run() { echo "## $1"; shift; if "$@"; then echo "OK"; else echo "FALHOU"; falhas=$((falhas+1)); fi; echo; }
run "unitários: indicadores"  node --test tests/indicators.test.js
run "estáticos: sintaxe e charset" node --test tests/static.test.js
run "e2e: páginas no navegador" node --test tests/e2e/*.test.js
if [ "$falhas" -gt 0 ]; then echo "RESULTADO: $falhas etapa(s) falharam"; exit 1; fi
echo "RESULTADO: todas as etapas passaram"
