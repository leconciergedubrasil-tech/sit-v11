# CHANGELOG — V10.3

Base: V10.2 (copia de trabalho; V10.2 preservada em planilha-mestra/V10_2/).

## Decisões aplicadas (confirmadas pelo usuário em 06/12/2026)
- Limiar mínimo de minutos por jogador: 900 min (dez jogos completos). Registrado em PARAMETROS_V10 (linha 7). Ainda não aplicado em fórmula.
- N mínimo por célula (competição × temporada × posição × métrica): 30. Registrado em PARAMETROS_V10 (linha 8). Bloqueia normalização abaixo deste N; ainda não aplicado.

## Correções
- PARAMETROS_V10!B6: "Validado; Parcial" -> "Validado" (critério A).
- INDICES_SIT colunas I, J, K (Min 7d, 14d, 28d): removido o termo "Parcial" de cada fórmula (60 células).
- INDICES_SIT colunas I, J, K: quando não há registro Validado, a célula retorna "" (vazio) em vez de 0. Regra: vazio não é zero.
- Colunas L, M, P já usavam somente "Validado"; não alteradas.

## Não alterado (pendências registradas)
- INDICES_SIT coluna U: divisor fixo "/6" (número de partidas) continua fixo; deve passar a contar partidas reais.
- Colunas L a Q (últimos 5 jogos, RSI, KII): mantidas como na V10.2; continuam bloqueadas.
- Nenhuma linha promovida a Validado. Nenhuma coleta externa nesta versão.

## Verificação
- Recalculado no LibreOffice headless: 0 células com erro (#VALUE!, #REF! etc.).
- Janelas de 7/14/28 dias: vazias, pois não há registro Validado (esperado).
