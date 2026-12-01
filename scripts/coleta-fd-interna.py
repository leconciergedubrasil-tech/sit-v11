#!/usr/bin/env python3
"""
coleta-fd-interna.py — coleta interna de partidas (uso científico, não comercial).

Puxa da Football-Data.org apenas: Brasileirão (BSA), Ligue 1 (FL1) e Champions (CL),
temporada 2026, e salva os JSON FORA do repositório.

Uso:
  set -a; . ~/.config/sit/fd.env; set +a
  python3 scripts/coleta-fd-interna.py [--season 2026] [--out ~/sit-dados/fd]

Atribuição obrigatória (termos da Football-Data.org):
  "Football data provided by the Football-Data.org API"

Limite do plano gratuito: 10 requisições/minuto. O script espera 6,5 s entre chamadas.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API = 'https://api.football-data.org/v4'
COMPETITIONS = {'BSA': 'Brasileirão Série A', 'FL1': 'Ligue 1', 'CL': 'UEFA Champions League'}
ATTRIBUTION = 'Football data provided by the Football-Data.org API'
DELAY_S = 6.5


def fetch_json(path, key, timeout=20):
    """GET na API. Devolve (status, corpo_dict). Nunca imprime a chave."""
    req = urllib.request.Request(f'{API}/{path}', headers={'X-Auth-Token': key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode('utf-8'))
        except Exception:
            body = {}
        return e.code, body
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return 0, {}


def normalize_match(m):
    """Reduz uma partida ao essencial para análise. Campos ausentes viram None."""
    score = (m.get('score') or {})
    full = score.get('fullTime') or {}
    home = (m.get('homeTeam') or {})
    away = (m.get('awayTeam') or {})
    return {
        'id': m.get('id'),
        'utcDate': m.get('utcDate'),
        'status': m.get('status'),
        'matchday': m.get('matchday'),
        'stage': m.get('stage'),
        'home': {'id': home.get('id'), 'name': home.get('name')},
        'away': {'id': away.get('id'), 'name': away.get('name')},
        'home_goals': full.get('home'),
        'away_goals': full.get('away'),
        'winner': score.get('winner'),
    }


def validate_payload(data):
    """Confirma que a resposta tem a forma esperada antes de gravar."""
    if not isinstance(data, dict) or not isinstance(data.get('matches'), list):
        raise ValueError('resposta sem lista "matches"')
    return data['matches']


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--season', type=int, default=2026)
    ap.add_argument('--out', default=os.path.expanduser('~/sit-dados/fd'))
    args = ap.parse_args(argv)

    key = os.environ.get('FD_API_KEY', '').strip()
    if not key:
        print('Erro: FD_API_KEY não definida. Carregue ~/.config/sit/fd.env antes de rodar.', file=sys.stderr)
        return 2

    out = Path(args.out).expanduser()
    out.mkdir(parents=True, exist_ok=True)
    resumo = {'coletado_em': datetime.now(timezone.utc).isoformat(),
              'atribuicao': ATTRIBUTION, 'season': args.season, 'competicoes': {}}
    falhas = 0

    for code, nome in COMPETITIONS.items():
        status, data = fetch_json(f'competitions/{code}/matches?season={args.season}', key)
        if status != 200:
            print(f'[{code}] falha HTTP {status or "sem resposta"}', file=sys.stderr)
            resumo['competicoes'][code] = {'nome': nome, 'erro': status}
            falhas += 1
        else:
            try:
                partidas = [normalize_match(m) for m in validate_payload(data)]
            except ValueError as e:
                print(f'[{code}] resposta inválida: {e}', file=sys.stderr)
                falhas += 1
                partidas = []
            arq = out / f'{code}_{args.season}.json'
            arq.write_text(json.dumps({'competicao': nome, 'atribuicao': ATTRIBUTION,
                                       'partidas': partidas}, ensure_ascii=False, indent=2),
                           encoding='utf-8')
            resumo['competicoes'][code] = {'nome': nome, 'partidas': len(partidas), 'arquivo': arq.name}
            print(f'[{code}] {len(partidas)} partidas -> {arq}')
        time.sleep(DELAY_S)

    (out / 'resumo.json').write_text(json.dumps(resumo, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Resumo: {out / "resumo.json"}')
    return 1 if falhas else 0


if __name__ == '__main__':
    sys.exit(main())
