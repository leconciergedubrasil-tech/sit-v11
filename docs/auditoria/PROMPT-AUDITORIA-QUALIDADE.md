# Prompt de auditoria de qualidade — SIT (Sport Intelligence Terminal)

Uso: colar este arquivo inteiro numa nova sessão de revisão, junto com o repositório, ou executar item a item. Cada achado deve citar arquivo e linha. Nada é "corrigido" sem teste que prove a correção.

## 1. Escopo e restrições do projeto

- Projeto científico e interno. Sem apostas, sem recomendação de compra ou venda, sem comercialização.
- Só dados de fontes com licença de uso confirmada e atribuição registrada. Fontes sem licença verificada (FBref, FotMob, Statz) não entram no site nem no repositório.
- Nenhum número pode aparecer como dado real se for placeholder, projeção sem método ou série gerada por função matemática.
- Escopo atual: **Mundial de Clubes 2026** e os quatro times dele (SE Palmeiras, Toluca, Mamelodi Sundowns, Paris Saint-Germain). Conteúdo de Copa do Mundo de seleções foi removido em 02/12/2026.

## 2. Regras obrigatórias de código

Estas regras vêm do padrão de desenvolvimento do responsável pelo projeto e valem para toda mudança:

1. **Testes em cada camada**: unitário (lógica pura, indicadores), integração (funções que chamam o Supabase ou APIs, com resposta simulada), e2e (cada página carrega, sem exceção, sem redirecionar para login).
2. **Programação defensiva**: validar parâmetros de entrada; acesso ao DOM sempre com verificação de existência; nenhum `undefined` renderizado como texto.
3. **Sem `onclick` dentro de template strings**. Usar `addEventListener` ou delegação com `data-*`.
4. **Fallback obrigatório**: se uma API ou tabela falhar, a tela mostra mensagem clara ("dados indisponíveis agora") e não quebra. Nenhum valor padrão pode se passar por dado calculado.
5. **Logs de depuração** nos pontos críticos (carga de dados, falha de rede, fallback ativado), sem vazar segredo.
6. **Módulos pequenos**; uma responsabilidade por arquivo.
7. **Console limpo** antes de entregar: zero erros e zero avisos evitáveis em cada página.

## 3. Checklist de auditoria

### 3.1 Estrutura e navegação
- [ ] Todo link interno aponta para arquivo existente (`grep -o 'href="[^"]*"'` e conferir).
- [ ] Comandos de busca (`sit-core.js`, `SIT.go`) apontam só para páginas que existem.
- [ ] `manifest.json` e `sw.js` referenciam apenas arquivos existentes.
- [ ] Nenhuma página do escopo antigo (Copa do Mundo) sobrou.

### 3.2 Código
- [ ] Contar `onclick=` por arquivo e eliminar os que estão dentro de template strings.
- [ ] Listar `|| <valor>` que usam valor padrão para dado de mercado (ex.: VPI 70, PBI 22, RSI 50). Substituir por "—" ou ausência de dado.
- [ ] Remover `console.log` de produção ou trocar por nível controlado.
- [ ] Verificar que `sit-supabase.js` não contém chaves de escrita (`sb_secret_`, `service_role`).

### 3.3 Dados e honestidade científica
- [ ] `sit-db.js`: marcar como **MOCK** o objeto `DB` (valores VPI, rating, market_value etc. escritos à mão). Nenhum mock deve aparecer como dado real.
- [ ] `sit-db.js`: manchetes de `NEWS` que não têm fonte e data verificadas devem sair.
- [ ] `fx.html`: a série "Histórico simulado USD/BRL" é gerada por seno e cosseno. Remover ou rotular como ilustração sem dado.
- [ ] Toda tela com número deve mostrar fonte e data de atualização.
- [ ] Atribuição da Football-Data.org presente onde os dados dela aparecem.

### 3.4 Segurança
- [ ] Chave da Football-Data.org é lida do `localStorage` do navegador (`sit_fd_apikey`, em `sit-indicators.js`). Quem usa o site fornece a própria chave. Avaliar mover a chamada para um servidor (Cloudflare Worker) para não expor a chave ao navegador.
- [ ] Chave da GNews em `sit-news.js`: revogar e mover para servidor.
- [ ] RLS ativo nas tabelas `usuarios` e `atletas` do Supabase (verificar sem ler linhas).
- [ ] Chave `anon` no código: aceitável apenas se o RLS estiver correto.
- [ ] Acesso ao site protegido por Cloudflare Access.

### 3.5 Testes
- [ ] `node --test` (indicadores) passa.
- [ ] `tests/static.test.js` passa.
- [ ] `tests/e2e/pages.test.js` passa com `mundial.html` no lugar de `copa.html`.
- [ ] Criar teste de conteúdo: a página do Mundial mostra exatamente os quatro times.
- [ ] Criar teste de regressão para o limite de carga do ranking (`_fromSupabase`), que hoje é 200 e precisa acompanhar o número de linhas de `sit_ranking_vpi`.

## 4. Achados medidos em 02/12/2026

| Item | Medida | Impacto |
|---|---|---|
| `onclick=` inline | 157 ocorrências em 24 arquivos (maior: `mon.html` 21, `mrkt.html` 18, `team.html` 15) | Viola a regra 3; quebra quando a variável não existe (erro `inp is not defined`) |
| Valores padrão `||` em `sit-supabase.js` | 15 ocorrências | Valor fictício pode parecer dado real (ex.: "● 70%" do Palmeiras, que tem `vpi` nulo) |
| Limite de carga do ranking | `getRanking(null, 200)`; eram 100 com 132 linhas | Times fora dos primeiros 100 não apareciam (causou o "Time PAL não encontrado") |
| `sit-news.js` | `Uncaught SyntaxError` em `sit-news.js:2:9` no navegador | Não reproduzido localmente; provável resposta não-JS do servidor. Confirmar pelo Network |
| Testes e2e | Apenas carregamento e ausência de exceção | Não detectam conteúdo errado nem valor fictício |
| Console | `console.log` em `sit-panels.js` (1) e `sit-supabase.js` (4) | Pouco, mas deve seguir a regra 5 |
| Mock `sit-db.js` | Valores escritos à mão para ~100 times | Precisa de rótulo MOCK ou substituição por dado de `sit_teams` |

## 5. Critério de aceite

Uma mudança só é aceita se:
1. os testes da camada afetada passam;
2. `scripts/verify.sh` passa do início ao fim;
3. no navegador, o console fica sem erro na página alterada;
4. nenhum dado novo entra sem fonte, licença e data registradas em `docs/dados/`.

## 6. Formato do relatório de auditoria

Para cada achado: **arquivo:linha · problema · evidência (trecho ou contagem) · correção proposta · teste que prova a correção · prioridade (alta, média, baixa)**.
