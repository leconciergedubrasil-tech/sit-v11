# V10 rascunho — mudanças em relação à V9

Base: V9 (`11805d77…`). A V9 original não foi alterada. Esta versão ainda não é final.

## Corrigido
1. **ELENCO_BASE, colunas L:T.** Fórmulas reposicionadas para os cabeçalhos corretos (M = G+A … T = Gols−xG). Coluna L deixa de ter fórmula.
2. **Circularidade removida.** G+A/90 (N) agora usa M (G+A) e não ela mesma.
3. **Dados textuais reposicionados.** Confiança (grau A–D) foi para U e Fonte foi para V, conforme os cabeçalhos. Nenhum valor foi perdido: 20 de 20 linhas conferidas.
4. **INDICES_SIT, colunas I, J e K (minutos 7, 14 e 28 dias).**
   - Passaram a contar só linhas "Validado". Antes contavam também "Parcial", contrariando a regra da LEIA-ME.
   - Trocado TODAY() por uma data de corte fixa (DECISOES_V10, célula B25), para o resultado ser reproduzível.
   - Retornam vazio quando não há nenhuma linha validada, em vez de zero.
5. **INDICES_SIT, colunas L, M, P, N, O, Q, R.** Mesmo critério: vazio sem dado validado.

## Recalculado
- Todas as fórmulas foram recalculadas (LibreOffice). Não há resultado com erro (#).

## Adicionado
- **DECISOES_V10:** fonte de verdade (código v0.2), população de referência (principais ligas, mesma posição), critério de validação (duas fontes independentes), quadro de partidas e pendências.

## Não alterado (ainda)
- CARGA_POR_PARTIDA: nenhuma linha foi marcada "Validado". Isso depende de segunda fonte por jogador.
- Abas analíticas de valor fixo (MOTOR_CRIACAO, DEPENDENCIA_OFENSIVA, ESTRUTURA_DEFENSIVA, MATRIZ_DESEMPENHO, PARTIDA_*).
- Abas novas do plano (PLAYER_METRICS, VPI_NORMALIZADO, HBI, TEAM_METRICS, SOURCE_REGISTER, PBI e RSI_TDM reformulados). Dependem da população de referência e de dados ainda não coletados.
- A linha do goleiro (linha 2 de ELENCO_BASE) permanece como na V9, pois os valores são suspeitos e a própria planilha manda não usá-la.
