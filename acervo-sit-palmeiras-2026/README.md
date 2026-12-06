# SIT — Palmeiras 2026: organização da planilha-mestra e das conversas

Este diretório organiza os 18 arquivos recebidos (11 planilhas xlsx e 7 PDFs de conversas).
Nenhum original foi alterado. O mapeamento de cada arquivo para o nome original está em `MANIFEST.csv`.

## Estrutura

```
planilha-mestra/
  V9_atual/          versão canônica (a mais completa; 21 abas)
  historico/         V2, V4, V5, V6, V7, V8 + ramificações V7_1 e V8_1
  variante/          planilha sem versão, com estrutura diferente (3 abas)
  duplicatas/        V9_1, byte a byte igual à V9
conversas-chatgpt/   5 conversas únicas (exportações completas)
  duplicatas/        2 exportações byte a byte iguais a outras
MANIFEST.csv         nome original, UUID de upload, MD5, tamanho, destino, status
```

## Cadeia de versões

| Versão | Abas | O que muda em relação à anterior |
|---|---|---|
| V2 | 6 | Base inicial: elenco, carga por partida, índices SIT, método |
| V3 | — | **Não recebida.** A V4 (e a própria LEIA-ME da V9) citam a V3. |
| V4 | 9 | + AUDITORIA_FONTES, MINUTOS_MATCHLOG, RESUMO_MINUTOS |
| V5 | 10 | + PARTIDA_28NOV_FBREF (minutos corrigidos pelo FBref) |
| V6 | 11 | + PARTIDA_18NOV_MC (Cruzeiro 2–1 Palmeiras, Matchcalendar) |
| V7 | 15 | + PARTIDA_05NOV_MC, PARTIDA_08NOV_JF, PENALTIS_08NOV, CAPTURA_EQUIPE_05_08NOV |
| V7_1 | 13 | **Ramificação.** Troca JF por DATAFC no jogo de 08/11 e remove as abas de pênaltis e captura |
| V8 | 17 | + MATRIZ_DESEMPENHO, AUDITORIA_ANALITICA; volta ao 08/11 com JF |
| V8_1 | 17 | **Ramificação.** Mesmas abas da V8, com MATRIZ_DESEMPENHO e AUDITORIA_ANALITICA diferentes |
| V9 | 21 | + DEPENDENCIA_OFENSIVA, MOTOR_CRIACAO, ESTRUTURA_DEFENSIVA, AUDITORIA_V9 |

A V7_1 e a V8_1 são ramificações, não versões seguintes. Antes de descartar qualquer uma, compare as duas com a linha principal.
A planilha "sem versão" tem outra estrutura (Elenco - base, Metodologia, Últimos 5 - equipe). Parece ser uma versão inicial paralela.

## Problemas encontrados na V9 (a corrigir antes de usar na biblioteca)

1. **Fórmulas deslocadas uma coluna em ELENCO_BASE.** Cada fórmula está uma coluna à esquerda do seu cabeçalho.
   Por exemplo, a fórmula de G+A (`=E2+F2`) está na coluna L, sob "Gols sofridos (GK)". A coluna M, rotulada "G+A", contém o G+A/90.
   Assim, a coluna "Gols−xG" (T) fica vazia e a coluna "SOT/90" (S) contém "Gols−xG".
2. **Referência circular.** As 20 células de G+A/90 (coluna M) usam a própria célula: `=IFERROR(M2*90/D2,"")`.
   A intenção parece ser `L*90/D`.
3. **INDICES_SIT lê as colunas erradas.** Por causa do deslocamento, "G+A/90" recebe Gols/90, "xG/90" recebe Chances/90 e assim por diante.
4. **Nenhuma fórmula tem valor em cache (586 de 586).** O arquivo foi gerado sem recálculo. Quem lê os valores com pandas, openpyxl ou um site recebe células vazias até que alguém abra e recalcule no Excel ou LibreOffice.

## Antes de publicar no repositório

- **Conversas (conversas-chatgpt/):** são exportações completas de conversas pessoais e de trabalho, com trechos sobre a biblioteca de livros.
  Não as inclua no repositório público. Mantenha-as em um repositório privado ou fora do Git.
- **Dados de terceiros:** a base usa Statz.ai, FotMob/Opta, FBref, Matchcalendar, Jogos Futebol e FlashSport. Antes de redistribuir publicamente, confira os termos de cada fonte. Um caminho seguro é publicar o código e o esquema, e deixar os dados brutos de fora.
- **Cobertura:** a amostra mistura Brasileirão e Copa do Brasil. A própria LEIA-ME avisa para não agregar as fontes por média.

## Sugestão de destino no repositório

Repositório identificado: `leconciergedubrasil-tech/sit-v11` (público, com permissão de push).
Sugestão de estrutura: `data/planilha-mestra/` (somente V9 e o esquema), `docs/metodologia/` (LEIA-ME e Método Herclestein), `site/`.

## Transcrição das conversas (conversas-chatgpt/transcricao/)

Cada conversa única foi transcrita integralmente, sem resumo, a partir do PDF original. Os rodapés do exportador foram removidos.

| Arquivo | Conteúdo principal |
|---|---|
| `2026-12-01_1112_Analisar_Mundial_de_Clubes.md` | Início: coleta de dados, xG/xGA, criação da primeira planilha |
| `2026-12-01_1722_Analisar_Mundial_de_Clubes_1.md` | Método Herclestein, evolução das versões V2 a V6 |
| `2026-12-02_0941_Analisar_Mundial_de_Clubes_2.md` | V7, arquivamento das conversas |
| `2026-12-02_0945_Analisar_Mundial_de_Clubes_2.md` | Continuação da V7 e captura de partidas |
| `2026-12-02_2131_Analisar_Mundial_de_Clubes_3.md` | Deploy/GitHub, Dossiê 01, **fase dos livros e criação da biblioteca científica** (a partir da linha ~2229) |

Observações:
- A fase dos livros está inteira na transcrição de 02/12 às 21:31: política da biblioteca, escopo do acervo, catálogo de livros e a estrutura `03_BIBLIOTECA/`.
- Algumas mensagens do usuário já vinham cortadas com "…" no PDF original. Esses trechos não puderam ser recuperados a partir do arquivo.
- Se houver outras conversas sobre livros que não estão nesta pasta, elas precisam ser enviadas separadamente.

## Biblioteca (pasta biblioteca/)

- `catalogo-sit-60.csv`: 60 registros no formato da plataforma (campos da especificação). Pronto para importação no D1 quando a plataforma existir. 54 obras únicas: 6 registros são duplicatas (`duplicate_of`). 4 pendentes, 1 artigo.
- `catalogo-sit-60-registros.md`: a mesma lista, em formato de leitura, com resumo e ajustes.
- `especificacao-sit-library-admin.md`: campos, estados de aquisição, módulos, arquitetura e decisões pendentes, extraídos da conversa.

Transcrições: `conversas-chatgpt/transcricao/` contém as 5 conversas e a continuação (L031–L060).
Metodologia: `metodologia/reconciliacao-indices.md`. Código de referência: `codigo-v0.2/`.
