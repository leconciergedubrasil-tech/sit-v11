# SIT Library Admin — especificação consolidada

Origem: conversa "Analisar Mundial de Clubes (3)", de 02/12/2026, com a continuação. Trechos citados pelo título da seção.
Status: **especificação, não implementada.** A conversa afirma que nada foi criado no GitHub, no D1 ou no R2.

## 1. Objetivo

Um painel único para saber o que a biblioteca tem, o que falta, onde está cada arquivo e o que já foi estudado. Cada obra tem um identificador permanente. Quando um livro é localizado ou recebido, o registro existente é atualizado, sem criar outro.

## 2. Módulos (seção "Plataforma administrativa")

| Módulo | Conteúdo |
|---|---|
| Biblioteca | Todos os livros e artigos |
| Aquisições | Fila de arquivos pendentes e estado de cada obra |
| Arquivos | Localização no R2, formato, hash |
| Leitura | Progresso e anotações |
| Pesquisa | Busca por tema, autor e disciplina |
| Indicadores | Relação de cada obra com VPI, PBI, KII, TDM e RSI |

## 3. Campos (seção "Como será o controle de cada livro")

**Bibliográficos:** `source_id` (ex.: SIT-L001), `title`, `authors`, `year`, `edition`, `isbn_doi`, `discipline`, `document_type` (livro, artigo, protocolo, tese, código), `source_url`.

**Aquisição:** `priority` (máxima, alta), `acquisition_status` (ver seção 4), `file_received` (sim/não), `format` (PDF, EPUB, físico), `duplicate_of`.

**Armazenamento:** `file_location` (R2), `repository_path` (GitHub), `sha256` (hash de integridade para o arquivo recebido).

**Estudo:** `reading_status` (não iniciado, parcial, integral), `methodology_status` (não avaliado, em avaliação, avaliado), `evidence_grade` (A, B, C ou D), `sit_relation` (VPI, PBI, KII, TDM, RSI).

Para artigos, a conversa também pede: `doi`, `access_status`, `review_status`.

## 4. Estados de aquisição (seção "Estados de aquisição")

1. **A localizar**: referência bibliográfica identificada.
2. **Localizado**: há uma fonte de aquisição ou acesso.
3. **A adquirir**: aquisição decidida, aguardando arquivo ou exemplar.
4. **Recebido**: arquivo ou exemplar recebido.
5. **Catalogado**: metadados conferidos e localização registrada.
6. **Em leitura**: estudo em andamento.
7. **Estudado**: leitura concluída e ficha técnica feita.

Pela conversa, uma obra **não pode ser marcada como estudada** só porque o título ou o resumo foram encontrados.

## 5. Ficha por obra (seção "Como o material será aproveitado")

1. Ficha bibliográfica (identificação e metadados).
2. Ficha metodológica (conceitos, variáveis, fórmulas, desenho de pesquisa).
3. Ficha de aplicabilidade (o que se transfere ao futebol e ao SIT).
4. Ficha de validação (limitações, confiabilidade, validade, condições de uso).
5. Referência cruzada (indicadores SIT estudáveis a partir da fonte).

## 6. Arquitetura (seção "Arquitetura técnica")

- **Cloudflare D1:** catálogo, autores, status e metadados.
- **Cloudflare R2:** arquivos e documentos.
- **GitHub (sit-v11):** código, estrutura, documentação, versões e backups do catálogo.
- **Zotero:** ferramenta complementar para referências, coleções, etiquetas e notas. A plataforma SIT continua sendo o painel central.

## 7. Primeiros passos (seção "O que precisamos implementar primeiro")

1. Cadastro dos registros iniciais.
2. Pesquisa, filtros e visualização por disciplina.
3. Botão para registrar aquisição e recebimento.
4. Registro da localização do arquivo no R2.
5. Controle de leitura e fichas metodológicas.
6. Exportação do catálogo em CSV e JSON.
7. Histórico de alterações, para não perder informação.

## 8. Regras para não duplicar (proposta desta nota, derivada da conversa)

Antes de cadastrar uma obra, buscar por ISBN ou DOI, depois por título normalizado e autor. Se houver correspondência, atualizar o registro existente. As seis duplicatas atuais estão em `catalogo-sit-60.csv`, na coluna `duplicate_of`.

## 9. Decisões pendentes

- Confirmar o nome e a plataforma (D1 e R2 conforme a conversa).
- Definir quem atualiza o estado de aquisição e de leitura.
- Escolher uma obra específica de sono e recuperação (L050).
- Identificar as obras L010 e L012, e a edição de L016.
- Conferir autor, ano, edição, ISBN e DOI de todos os registros nas páginas das editoras. Os dados atuais vieram da conversa e não foram verificados.

## 10. Qualidade no desenvolvimento

Quando a plataforma for construída, aplicar o prompt de qualidade de desenvolvimento do projeto: testes por camada (unitário, integração e ponta a ponta), validação de parâmetros, acesso defensivo ao DOM, fallback para falhas de API, logs nos pontos críticos e console limpo antes da entrega.
