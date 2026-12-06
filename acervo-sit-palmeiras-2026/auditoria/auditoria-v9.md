# Auditoria da planilha V9 (somente leitura)

Arquivo: `SIT_Palmeiras_2026_Planilha_Mestra_V9.xlsx` (MD5 `41c82c19…`). Nenhum arquivo foi alterado.

## 1. Resumo

- 21 abas. Fórmulas em apenas 4: ELENCO_BASE (160), INDICES_SIT (420), JOGOS_EQUIPE (5), AUDITORIA_FONTES (1).
- **As 586 fórmulas não têm valor em cache.** Quem lê o arquivo sem recalcular vê células vazias.
- **Nenhuma linha de CARGA_POR_PARTIDA está "Validado"** (75 Parcial, 45 Pendente). A própria LEIA-ME diz que só linhas validadas entram nos cálculos. Ou seja, o cálculo por partida produz zero resultados.
- **As abas analíticas são valores fixos**: MOTOR_CRIACAO, DEPENDENCIA_OFENSIVA, ESTRUTURA_DEFENSIVA, MATRIZ_DESEMPENHO e todas as PARTIDA_*. Elas não se atualizam se ELENCO_BASE mudar.
- **Consistência entre abas: boa.** Os 20 atletas de ELENCO_BASE aparecem nas demais abas com os mesmos minutos e gols. Os totais de DEPENDENCIA_OFENSIVA (79 gols, 61 assistências) batem com a soma da base.
- **Sem #REF, sem abas inexistentes, sem duplicatas.**

## 2. Inventário por aba

| Aba | Dimensão | Fórmulas | Natureza | Situação |
|---|---|---|---|---|
| LEIA-ME | 38×2 | 0 | Texto | Atualizar: limitações, versão |
| ELENCO_BASE | 21×22 | 160 | Base + fórmulas | **Corrigir** (deslocamento, circularidade) |
| CARGA_POR_PARTIDA | 121×23 | 0 | Dados por partida | **Sem nenhuma linha validada** |
| INDICES_SIT | 21×22 | 420 | Fórmulas que leem ELENCO | Correta pelo cabeçalho, mas lê valores errados |
| JOGOS_EQUIPE | 7×20 | 5 | Coletivo | Saldo (J−D) sem cache |
| METODO_HERCLestein | 13×3 | 0 | Texto | Rever contra o código v0.2 |
| AUDITORIA_FONTES | 19×15 | 1 | Divergência entre fontes | Sem cache |
| MINUTOS_MATCHLOG | 90×18 | 0 | Minutos nominais | Valor fixo |
| RESUMO_MINUTOS | 28×10 | 0 | Resumo | Valor fixo |
| PARTIDA_28NOV_FBREF | 17×19 | 0 | Por partida | Valor fixo |
| PARTIDA_18NOV_MC | 19×16 | 0 | Por partida | Valor fixo |
| PARTIDA_05NOV_MC | 18×17 | 0 | Por partida | Valor fixo |
| PARTIDA_08NOV_JF | 18×15 | 0 | Por partida | Valor fixo |
| PENALTIS_08NOV | 14×7 | 0 | Pênaltis | Valor fixo |
| CAPTURA_EQUIPE_05_08NOV | 3×12 | 0 | Coletivo | Valor fixo |
| MATRIZ_DESEMPENHO | 24×27 | 0 | Matriz | Valor fixo |
| AUDITORIA_ANALITICA | 17×2 | 0 | Texto | Atualizar |
| DEPENDENCIA_OFENSIVA | 23×17 | 0 | Participação | Valor fixo; cita a **matriz V8** |
| MOTOR_CRIACAO | 22×13 | 0 | Perfis de criação | Valor fixo; coerente com a base |
| ESTRUTURA_DEFENSIVA | 22×8 | 0 | Defesa | Valor fixo |
| AUDITORIA_V9 | 17×2 | 0 | Texto | Atualizar |

## 3. Problemas com endereço

1. **ELENCO_BASE, colunas L a S.** Cada fórmula está uma coluna à esquerda do cabeçalho. L (`=E2+F2`) fica sob "Gols sofridos (GK)", e M (G+A/90) sob "G+A". A coluna T (Gols−xG) está vazia. Vale para as 20 linhas.
2. **ELENCO_BASE, M2:M21.** Referência circular: `=IFERROR(M2*90/D2,"")`. A intenção, pelo cabeçalho, é `=L*90/D`.
3. **ELENCO_BASE, linha do goleiro (linha 2).** A própria AUDITORIA_ANALITICA diz que há deslocamento entre colunas e que a linha não deve ser usada. Os valores "Desarmes 19" e "Clean sheets 36" são suspeitos: 36 clean sheets em 48 jogos não é plausível. Não é possível dizer só pela planilha em qual coluna cada valor deveria estar.
4. **INDICES_SIT, colunas D a H.** A estrutura está certa pelo cabeçalho (G+A/90, xG/90, Chances/90, Desarmes/90, SOT/90), mas lê as colunas deslocadas de ELENCO_BASE. Depois da correção em 1, os valores passam a ser os esperados.
5. **CARGA_POR_PARTIDA, coluna "Status validação".** Zero linhas "Validado". Enquanto isso, nenhum cálculo por partida é possível.
6. **DEPENDENCIA_OFENSIVA, linha 2.** A descrição usa "matriz V8" como base. Isso mistura versões.
7. **Abas analíticas com valor fixo.** MOTOR_CRIACAO, DEPENDENCIA_OFENSIVA e ESTRUTURA_DEFENSIVA precisam virar fórmulas ou ser geradas por script, senão ficam desatualizadas.

## 4. Dados ausentes (campos vazios que não são zero)

- xG, xA, chances criadas, desarmes e interceptações **individuais por partida**: pendentes na maioria dos jogos.
- PBI: não há dados de carga (descanso, viagem, sono, fuso).
- Lesões: não há histórico de indisponibilidade.
- VPI por partida: não existe na planilha. Sem ele, RSI e TDM não são calculáveis.
- Notas por partida (FlashSport): só referência externa, por regra da própria planilha.

Pela regra da LEIA-ME, "vazio = não coletado" e "zero = confirmado como inexistente". Nas abas, a diferença está respeitada, o que é correto.

## 5. Mapeamento para a nova estrutura proposta

| Aba proposta | Base na V9 | Ação |
|---|---|---|
| ELENCO_BASE | ELENCO_BASE | Corrigir colunas e circularidade; reverter a linha do goleiro |
| MATCHLOG | MINUTOS_MATCHLOG + abas PARTIDA_* | Unificar; adicionar data e fonte por jogo |
| PLAYER_MATCH | CARGA_POR_PARTIDA | Validar linhas; é aqui que o cálculo nasce |
| PLAYER_METRICS | ELENCO_BASE (colunas per-90) | Criar, com fórmulas e cache |
| VPI_NORMALIZADO | — | Criar: mediana, MAD, Z robusto e percentil por métrica |
| PBI | — | Reformular; hoje não há dados |
| KII | — | Reformular para impacto; hoje o código usa lesão |
| HBI | — | Criar para lesões, quando documentadas |
| TEAM_METRICS | JOGOS_EQUIPE, CAPTURA_EQUIPE | Criar a partir delas |
| RSI_TDM | — | Reformular; precisa de 11 observações de VPI, o que o Palmeiras ainda não tem |
| SOURCE_REGISTER | AUDITORIA_FONTES | Criar |

## 6. Próximos passos

1. Decidir a fonte de verdade dos índices e a população de referência da normalização.
2. Corrigir os itens 1 a 4 da seção 3 numa cópia de trabalho. A V9 fica intacta.
3. Validar as linhas de CARGA_POR_PARTIDA com fonte conferida.
4. Converter as abas de valor fixo em fórmulas ou em geração por script.
5. Reprocessar e comparar com a V9 linha a linha, registrando cada diferença.

## 7. Achados adicionais (revisão final)

- **INDICES_SIT, colunas I, J e K (minutos 7, 14 e 28 dias).** Incluíam linhas "Parcial", contrariando a regra da LEIA-ME de que só linhas validadas entram nos cálculos. Também dependiam de `TODAY()`, então o resultado mudava a cada dia e não era reproduzível. **Corrigido na V10.**
- **Vazio versus zero.** Janelas sem dado validado mostravam zero, o que contraria a regra "vazio = não coletado". **Corrigido na V10.**
- **U2 de INDICES_SIT (cobertura).** Divide por 6 fixo. Se o número de partidas mudar, a cobertura fica errada. **Pendente.**
