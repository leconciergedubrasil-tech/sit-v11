#!/usr/bin/env python3
"""
backup-supabase.py — exporta as tabelas do SIT do Supabase para JSON, FORA do repositório.

Uso (a chave fica só no ambiente, nunca no código nem no chat):
  export SUPABASE_URL=https://<projeto>.supabase.co
  export SUPABASE_SERVICE_KEY=...        # chave de serviço (sb_secret_... ou JWT service_role)
  python3 scripts/backup-supabase.py            # grava em ~/sit-dados/backup/<data-hora>/
  python3 scripts/backup-supabase.py --listar   # só mostra o que seria exportado (não usa rede)

O backup é obrigatório antes de qualquer DELETE ou UPDATE em massa: o plano Free não tem backup automático.
Não imprime o conteúdo das linhas; imprime apenas contagens.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

TABELAS = [
    'sit_teams', 'sit_ranking_vpi', 'sit_screener', 'sit_matches', 'sit_athletes',
    'sit_ranking_athletes', 'sit_fx', 'sit_ligas', 'sit_logs', 'sit_maestro',
    'sit_news', 'sit_copa_nations', 'sit_vpi_history', 'atletas', 'usuarios',
]
PAGINA = 1000


def baixar(url, chave, tabela):
    linhas, offset = [], 0
    while True:
        q = urllib.parse.urlencode({'select': '*', 'limit': PAGINA, 'offset': offset})
        req = urllib.request.Request(f'{url}/rest/v1/{tabela}?{q}', headers={'apikey': chave})
        if not chave.startswith('sb_'):
            req.add_header('Authorization', f'Bearer {chave}')
        with urllib.request.urlopen(req, timeout=60) as r:
            lote = json.loads(r.read().decode('utf-8'))
        linhas += lote
        if len(lote) < PAGINA:
            return linhas
        offset += PAGINA


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--destino', default=str(Path.home() / 'sit-dados' / 'backup'))
    ap.add_argument('--listar', action='store_true')
    args = ap.parse_args(argv)

    if args.listar:
        print('Tabelas que seriam exportadas:')
        for t in TABELAS:
            print(' -', t)
        return 0

    url = os.environ.get('SUPABASE_URL', '').rstrip('/')
    chave = os.environ.get('SUPABASE_SERVICE_KEY', '')
    if not url or not chave:
        print('Defina SUPABASE_URL e SUPABASE_SERVICE_KEY no ambiente.', file=sys.stderr)
        return 2

    pasta = Path(args.destino) / datetime.now().strftime('%Y-%m-%d_%H%M')
    pasta.mkdir(parents=True, exist_ok=True)
    resumo, falhas = {}, []
    for t in TABELAS:
        try:
            linhas = baixar(url, chave, t)
        except urllib.error.HTTPError as e:
            falhas.append(t)
            print(f'{t}: HTTP {e.code} (tabela ausente ou sem permissão)', file=sys.stderr)
            continue
        (pasta / f'{t}.json').write_text(json.dumps(linhas, ensure_ascii=False, indent=1), encoding='utf-8')
        resumo[t] = len(linhas)
        print(f'{t}: {len(linhas)} linhas')
    (pasta / 'MANIFESTO.json').write_text(json.dumps({'criado_em': datetime.now().isoformat(),
                                                    'contagens': resumo, 'falhas': falhas}, indent=1), encoding='utf-8')
    print(f'Backup em: {pasta}')
    return 0 if not falhas else 1


if __name__ == '__main__':
    sys.exit(main())
