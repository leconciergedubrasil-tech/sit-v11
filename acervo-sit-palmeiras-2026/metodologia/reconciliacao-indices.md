# Reconciliação: fórmulas do código (v0.2) × metodologia da planilha

Fonte de verdade das fórmulas: `sit-indicators.js` (v0.2), repositório `leconciergedubrasil-tech/sit-v11`.
A metodologia da planilha veio de conversa do ChatGPT. Esta nota a confronta com o código, sem alterar nenhum dos dois.

Legenda de status:
- **Divergente**: o código e a planilha definem o índice de forma diferente.
- **Dado ausente**: o código precisa de uma entrada que a planilha não tem.
- **Provisório**: pesos ou limiares marcados como PROVISÓRIO no código.

---

## 1. VPI (Value Performance Index)

**Código (seção 1):** nota 0–100 por atleta:

```
offN = min((gols·2 + assist) / max(min/90, 1) · 12, 100)
defN = max(100 − PBI·2, 0)
dispN = min(min / 3060 · 100, 100)
impN = média das notas por partida (m.v), ou VPI de fallback (padrão 70)
VPI = clip(0.40·offN + 0.25·defN + 0.20·dispN + 0.15·impN, 0, 100)
```

**Planilha:** "Vetor de métricas por 90 minutos; sem nota composta até normalização por posição/competição e calibração." Usa G+A/90, xG/90, chances/90, desarmes/90 e SOT/90.

Status:
- **Divergente.** A planilha não tem nota composta. O código tem.
- **Divergente na defesa.** O código calcula `defN` a partir do PBI, não de desarmes.
- **Dado ausente.** `PBI` por atleta (exige carga, ver seção 2).
- **Dado ausente.** `impN` usa notas por partida. A planilha diz que as notas do FlashSport são só referência externa e "não substituem dados brutos".
- **Inconsistência interna.** A seção 1 define `weights` (G 15, A 10, PD 5, D 4, FD 3, FP 2, CA 2, PE −3) e a função `bruto90`, mas `_calcAthlete` não usa nenhum dos dois. Os pesos 0,40/0,25/0,20/0,15 ficam fixos no código.
- **Provisório.** O fator `12` do ataque e os divisores `3060` e `90` não têm justificativa documentada no código.
- **Normalização não aplicada.** `normalize(bruto, μ, σ)` existe, mas não é chamada para atletas. A planilha também exige normalização por posição e competição.

## 2. PBI (Performance-to-Burn Index)

**Código (seção 2):**

```
CM = ½[min(100, 100·m7/630) + min(100, 100·m14/1260)]
IM = ½[min(100, 50·d/11) + min(100, 50·s/25)]
FAD = 100 − RV
RV = max(0, 100 − 30·[dias<3] − 20·[viagem>4h] − 20·[sono ruim] − 15·[fuso>3h])
PBI = 0,40·CM + 0,35·IM + 0,25·FAD        (pesos PROVISÓRIOS)
```

**Planilha:** minutos validados em janelas de 7, 14 e 28 dias. "Não é diagnóstico fisiológico."

Status:
- **Dado ausente.** `d` e `s` não estão definidos na planilha. O código diz "ver manual".
- **Dado ausente.** `RV` precisa de dias de descanso, viagem, sono e fuso. Nada disso está na planilha.
- **Parcial.** `m7` e `m14` podem sair de `MINUTOS_MATCHLOG`, desde que cada partida tenha data. Hoje a aba cobre 6 partidas, e a janela de 14 dias quase sempre fica incompleta.
- **Provisório.** Pesos 0,40/0,35/0,25 e divisores 630, 1260, 11 e 25.
- **Sem PBI por atleta,** `defN` e `VPI` não podem ser calculados.

## 3. KII

**Código (seção 3):**

```
H = clip(100·dias_lesionado / 365)
F = clip(20·lesoes)
KII = 0,40·H + 0,30·F + 0,20·T + 0,10·P      (T e P: default 0, PROVISÓRIO)
```

**Planilha:** "Gols + assistências e taxa por 90 como proxy observável." Mede impacto, não risco de lesão.

Status:
- **Divergente, com o mesmo nome.** O código mede propensão a lesão. A planilha mede impacto ofensivo. Renomear um deles antes de configurar.
- **Dado ausente.** A planilha não tem histórico de lesões (`inj[].dur`).
- **Saturação.** Com 5 lesões, `F` já chega a 100. Não há cálculo para distinguir 5 de 10 lesões.
- **Provisório.** `T` e `P` estão zerados.

## 4. RSI(14)

**Código (seção 4):** RSI de Wilder sobre a série de VPI do time (`hp`, mais recente primeiro). Exige ao menos 10 variações (PROVISÓRIO).

**Planilha:** "Não calculado nesta versão: exige amostra comparável por jogo e ajuste por posição e adversário."

Status:
- **Dado ausente.** Série de VPI por partida. A planilha não tem VPI por jogo.
- **Problema conceitual no atleta.** `calcAllAthlete` monta a série com as notas por partida (`m.v`, padrão 70) e depois acrescenta o VPI do atleta. Notas e VPI estão em escalas conceitualmente diferentes e não deveriam ser misturadas numa mesma série.

## 5. TDM

**Código (seção 5):** MACD sobre a série de VPI do time: `TDM = EMA7 − EMA14`, `SINAL = EMA5(TDM)`, `HIST = TDM − SINAL`. Rótulos: GOLDEN, DEATH, ACTIVE, RISING, STABLE, N/A.

**Planilha:** "Diferença entre taxas recentes e referência da temporada, condicionada a dados de partida validados."

Status:
- **Divergente.** MACD sobre VPI e diferença de taxas são métodos diferentes.
- **Dado ausente.** Série de VPI por partida.
- **Provisório.** Limiares de `|TDM| < 1` (STABLE) e a escala de EMAs.

## 6. JUNG (perfil psicométrico)

**Código (seção 10):** tipo de quatro letras:
- E/I: pelo texto de `style` (contém "press" → E).
- S/N: `kii < 10` → N, senão S.
- T/F: `pbi < 20` → T, senão F.
- J/P: desvio-padrão do VPI por partida `< 3` → J, senão P.

Pontuação e arquétipo a partir do tipo. O próprio código diz que não é diagnóstico nem avaliação médica.

**Planilha:** não tem JUNG.

Status:
- **Dado ausente.** `style` do time, sem fonte na planilha.
- **Dependência do KII renomeado.** Com o KII de lesões, o eixo S/N deixa de significar o que a planilha quer dizer.
- **Limiares arbitrários.** `kii < 10`, `pbi < 20` e `vpiStd < 3` não têm justificativa documentada.

## 7. Entradas que o código exige e a planilha não tem

| Entrada no código | Usada por | Na planilha V9? |
|---|---|---|
| `gols`, `ass`, `min` | VPI | Sim (ELENCO_BASE, E, F, D) |
| `pbi` por atleta | VPI (defN), JUNG | **Não** |
| `load {m7, m14, d, s, rv}` | PBI | **Parcial** (só m7 e m14, com 6 partidas) |
| `matches[].v` (notas por partida) | VPI (impN), RSI | **Não** (planilha exclui notas do SIT) |
| `inj[].dur` (lesões) | KII | **Não** |
| `hp[].pl` e `hp[].vp` (resultado e VPI por partida) | VPI do time, RSI, TDM, JUNG | **Não** (sem VPI por partida) |
| `style` do time | JUNG | **Não** |

Consequência: nenhum índice do código pode ser calculado com os dados atuais da planilha. As fórmulas por 90 minutos da planilha são as únicas que rodam hoje.

---

## Decisões necessárias antes de configurar

1. **KII.** Renomear o índice de impacto da planilha, por exemplo para "Impacto Ofensivo", ou manter o nome de lesões? Os dois não podem ter o mesmo nome.
2. **VPI do atleta.** Usar a nota composta do código, com os pesos 0,40/0,25/0,20/0,15, ou a normalização por posição com μ e σ? A planilha pede a segunda opção.
3. **Notas por partida.** Entram no VPI do SIT ou ficam só como referência externa, como diz a planilha? O código depende delas.
4. **Pesos provisórios.** Quem define os pesos do PBI, do RSI e dos limiares do TDM e do JUNG, e com que base?
5. **Fonte de dados.** Planilha, Supabase ou arquivo de partidas? Qual vai alimentar `pbi`, `load`, `inj` e `hp`?
