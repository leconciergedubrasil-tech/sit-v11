# SIT — Protocolo de Coleta da População de Referência (V0.3)

**Data-base:** 05/12/2026  
**Origem:** Planilha-Mestra V10.1 — Controle de Integridade  
**Natureza:** especificação operacional; não contém população internacional coletada.

## Escopo
Brasileirão Série A, Premier League, La Liga, Bundesliga, Serie A italiana e Ligue 1. Temporada e datas exatas devem ser registradas; não misturar temporadas sem ajuste documentado.

## Unidade e posição
Uma observação por jogador × partida × competição × temporada × provedor × métrica. Preservar cada provedor separadamente. Grupos: goleiro; zagueiro; lateral/ala; volante; meio central/ofensivo; ponta; centroavante. Preservar posição original e mapeamento SIT versionado.

## Inclusão e métricas
Exigir ID estável, minutos rastreáveis, definição documentada e cobertura coincidente. Limiar mínimo de minutos e N mínimo ainda não foram fixados; normalização bloqueada até decisão documentada.

Métricas possíveis, se comparáveis: G/90, A/90, xG/90, xA/90, finalizações no alvo/90, chances criadas/90, desarmes/90, interceptações/90 e ações progressivas/90.

`taxa_90 = eventos_observados * 90 / minutos_correspondentes`

## Independência e validação
Páginas distintas não são necessariamente fontes independentes. Confirmar fornecedor/backend original. Backend desconhecido = independência não comprovada. Validado exige duas fontes independentes concordantes no mesmo campo e definição.

## Normalização
`z_robusto = (x - mediana) / (1.4826 * MAD)`

Calcular por métrica e grupo comparável. Se MAD=0, não dividir. Percentil empírico é alternativa separada, nunca rotulada como Z-score. Registrar N efetivo e bloquear células abaixo do N mínimo predefinido.

## Ausências e proveniência
Distinguir zero observado, não aplicável, não reportado, não coletado, inválido, parcial e validado. Nulo nunca vira zero. Registrar URL/ID, fonte, backend, extração, competição, temporada, partida, atleta, métrica, unidade, definição, cobertura e responsável.

## Bloqueios
1. Nenhuma população internacional foi carregada.
2. Limiar mínimo de minutos e N mínimo pendentes.
3. Independência dos provedores da V10.1 não comprovada apenas pelos domínios.
4. Nenhuma linha promovida a Validado.
5. `PARAMETROS_V10!B6` admite “Validado; Parcial”, em conflito com o critério A. Fórmulas de `INDICES_SIT` podem incluir parciais. Sinalizado, não alterado nesta versão.

VPI/KII compostos e pesos permanecem bloqueados até calibração e validação documentadas.
