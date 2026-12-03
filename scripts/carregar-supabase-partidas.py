#!/usr/bin/env python3
"""
carregar-supabase-partidas.py — carrega partidas da Football-Data.org (docs/dados/football-data)
na tabela sit_matches do Supabase.

Padrão: SIMULAÇÃO. Nada é gravado sem --executar.

Uso:
  python3 scripts/carregar-supabase-partidas.py                       # simulação, imprime amostra
  export SUPABASE_URL=https://<projeto>.supabase.co
  export SUPABASE_SERVICE_KEY=...                                     # chave de escrita, só no ambiente
  python3 scripts/carregar-supabase-partidas.py --executar

Atribuição: Football data provided by the Football-Data.org API (gravada em cada linha: campo `fonte`).

ATENÇÃO: o esquema de sit_matches não foi confirmado nesta sessão (o host do Supabase está
bloqueado aqui). Os nomes de colunas abaixo seguem o que o site usa (team_key, match_date);
o restante deve ser conferido com a simulação antes de --executar.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DADOS = ROOT / 'docs' / 'dados' / 'football-data'
FONTE = 'Football data provided by the Football-Data.org API'
NS_SIT = uuid.UUID('6f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f')  # namespace fixo para ids determinísticos

# Times que o site acompanha. Chave = nome exato da Football-Data.org; valor = team_key em sit_teams.
# PSG confirmado no Supabase: team_key 'PSG', fd_id 524.
# Palmeiras cadastrado em sit_teams em 02/12/2026 (team_key 'PAL', fd_id 1769).
TIMES_SIT = {
    'SE Palmeiras': 'PAL',
    'Paris Saint-Germain FC': 'PSG',
}


def linhas_de_partida(partida, competicao):
    """Gera uma linha por time acompanhado presente na partida. Ignora partidas sem placar final."""
    if partida.get('status') != 'FINISHED':
        return []
    hg, ag = partida.get('home_goals'), partida.get('away_goals')
    if hg is None or ag is None:
        return []
    out = []
    for lado, adv_lado, gf, gc, mando in (
        ('home', 'away', hg, ag, 'casa'),
        ('away', 'home', ag, hg, 'fora'),
    ):
        nome = partida[lado]['name']
        if nome not in TIMES_SIT:
            continue
        if TIMES_SIT[nome] is None:
            continue  # time ainda não cadastrado em sit_teams
        if gf > gc:
            resultado = 'V'
        elif gf == gc:
            resultado = 'E'
        else:
            resultado = 'D'
        out.append({
            'id': str(uuid.uuid5(NS_SIT, f"{TIMES_SIT[nome]}:{partida['id']}")),
            'team_key': TIMES_SIT[nome],
            'match_date': partida['utcDate'][:10],
            'opponent': partida[adv_lado]['name'],
            'score': f'{gf}-{gc}',
            'is_home': mando == 'casa',
            'vpi_match': None,
            'vpi_change': None,
            'competition': competicao,
            'created_at': datetime.now(timezone.utc).isoformat(),
        })
    return out


def carregar_local(pasta):
    linhas = []
    for arq in sorted(Path(pasta).glob('*_2026.json')):
        dados = json.loads(arq.read_text(encoding='utf-8'))
        for p in dados['partidas']:
            linhas += linhas_de_partida(p, dados['competicao'])
    return linhas


def enviar(url, chave, tabela, linhas):
    corpo = json.dumps(linhas).encode('utf-8')
    cabecalhos = {
        'apikey': chave,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates',
    }
    # Chaves JWT (formato antigo) vão também em Authorization; chaves sb_secret_ só em apikey.
    if not chave.startswith('sb_'):
        cabecalhos['Authorization'] = f'Bearer {chave}'
    req = urllib.request.Request(
        f'{url}/rest/v1/{tabela}?on_conflict=id',
        data=corpo, method='POST', headers=cabecalhos,
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status
    except urllib.error.HTTPError as e:
        detalhe = e.read().decode('utf-8', 'replace')[:500]
        print(f'Erro HTTP {e.code} ao gravar em {tabela}: {detalhe}', file=sys.stderr)
        return e.code


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--pasta', default=str(DADOS))
    ap.add_argument('--executar', action='store_true', help='grava no Supabase (sem isso, só simula)')
    args = ap.parse_args(argv)

    linhas = carregar_local(args.pasta)
    print(f'{len(linhas)} linhas preparadas para sit_matches')
    if not args.executar:
        print('SIMULAÇÃO — nada foi gravado. Amostra:')
        for l in linhas[:3]:
            print(json.dumps(l, ensure_ascii=False))
        return 0

    url = os.environ.get('SUPABASE_URL', '').rstrip('/')
    chave = os.environ.get('SUPABASE_SERVICE_KEY', '')
    if not url or not chave:
        print('Defina SUPABASE_URL e SUPABASE_SERVICE_KEY no ambiente.', file=sys.stderr)
        return 2
    status = enviar(url, chave, 'sit_matches', linhas)
    print('Gravado.' if status in (200, 201, 204) else f'Falha: HTTP {status}')
    return 0 if status in (200, 201, 204) else 1


if __name__ == '__main__':
    sys.exit(main())
