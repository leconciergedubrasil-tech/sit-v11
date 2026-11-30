#!/usr/bin/env python3
"""
SIT v11 — Coletor (versão científica, sem fontes comerciais)

Fontes atuais:
  • open.er-api.com  → câmbio (sem chave)

Removidos nesta versão (licença incompatível com análise científica/sem lucro):
  • football-data.org (FD_API_KEY)
  • API-Football via RapidAPI (RAPID_API_KEY)

Próxima fonte prevista: StatsBomb Open Data (licença de uso aberto com atribuição),
a ser ligada somente após verificação do LICENSE e da lista de competições.
"""
import os, json, time, sys
from datetime import datetime, timezone
import urllib.request, urllib.error

SUPABASE_URL = os.environ.get('SUPABASE_URL', '')
SUPABASE_KEY = os.environ.get('SUPABASE_KEY', '')
NOW          = datetime.now(timezone.utc).isoformat()
START        = time.time()


# ── HTTP ──────────────────────────────────────────────────
def fetch(url, headers=None, timeout=12):
    h = {'Accept': 'application/json', 'User-Agent': 'SIT-v11/1.0'}
    if headers:
        h.update(headers)
    try:
        req = urllib.request.Request(url, headers=h)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        print(f'  HTTP {e.code}: {url[:60]}')
        return None
    except Exception as e:
        print(f'  ERR: {e}')
        return None


# ── Supabase ──────────────────────────────────────────────
def sb_upsert(table, rows, conflict=None):
    if not SUPABASE_URL or not SUPABASE_KEY:
        return False
    if isinstance(rows, dict):
        rows = [rows]
    if not rows:
        return True
    url = f'{SUPABASE_URL}/rest/v1/{table}'
    if conflict:
        url += f'?on_conflict={conflict}'
    for i in range(0, len(rows), 100):
        body = json.dumps(rows[i:i + 100]).encode()
        req = urllib.request.Request(url, data=body, method='POST', headers={
            'Content-Type':  'application/json',
            'apikey':        SUPABASE_KEY,
            'Authorization': f'Bearer {SUPABASE_KEY}',
            'Prefer':        'resolution=merge-duplicates,return=minimal',
        })
        try:
            with urllib.request.urlopen(req, timeout=15):
                pass
        except urllib.error.HTTPError as e:
            print(f'  ✗ Supabase {table} HTTP {e.code}: {e.read().decode()[:200]}')
            return False
        except Exception as e:
            print(f'  ✗ Supabase {table}: {e}')
            return False
    return True


# ── FX ────────────────────────────────────────────────────
def collect_fx():
    print('\n[FX] Coletando câmbio...')
    d = fetch('https://open.er-api.com/v6/latest/USD')
    if not d:
        return False
    r = d.get('rates', {})
    brl = r.get('BRL', 5.15)
    src = 'open.er-api.com'
    rows = [
        {'pair': 'USDBRL', 'rate': round(brl, 4), 'flag': '🇺🇸🇧🇷', 'updated_at': NOW, 'source': src},
        {'pair': 'EURBRL', 'rate': round(brl / r.get('EUR', 0.92), 4), 'flag': '🇪🇺🇧🇷', 'updated_at': NOW, 'source': src},
        {'pair': 'GBPBRL', 'rate': round(brl / r.get('GBP', 0.79), 4), 'flag': '🇬🇧🇧🇷', 'updated_at': NOW, 'source': src},
        {'pair': 'EURUSD', 'rate': round(1 / r.get('EUR', 0.92), 4), 'flag': '🇪🇺🇺🇸', 'updated_at': NOW, 'source': src},
        {'pair': 'SARBRL', 'rate': round(brl / r.get('SAR', 3.75), 4), 'flag': '🇸🇦🇧🇷', 'updated_at': NOW, 'source': src},
    ]
    ok = sb_upsert('sit_fx', rows, 'pair')
    print(f'  {"✓" if ok else "✗"} USD/BRL={round(brl, 4)} · {len(rows)} pares')
    return ok


# ── Dados de competição (pendente) ────────────────────────
def collect_competitions():
    """Placeholder: ligar StatsBomb Open Data após verificação de licença.
    Competições em escopo: Brasileirão, UEFA Champions League, Copa Libertadores."""
    print('\n[COMP] Fonte de partidas não configurada (aguardando verificação de licença).')
    return 0


# ── Log ───────────────────────────────────────────────────
def main():
    print('=' * 54)
    print('  SIT v11 — Coletor científico')
    print(f'  {datetime.now().strftime("%d/%m/%Y %H:%M UTC")}')
    print(f'  Supabase:  {"✓" if SUPABASE_URL else "✗ AUSENTE"}')
    print('=' * 54)

    erros = 0
    if not collect_fx():
        erros += 1
    n_comp = collect_competitions()

    duration = round(time.time() - START, 1)
    sb_upsert('sit_logs', [{
        'collected_at':   NOW,
        'teams_count':    0,
        'athletes_count': n_comp,
        'fx_ok':          erros == 0,
        'errors':         erros,
        'duration_s':     duration,
        'fd_api':         False,
        'notes':          'fontes comerciais removidas · FX apenas',
    }])

    print(f'\n  ✗ Erros: {erros} · ⏱ {duration}s\n')
    sys.exit(1 if erros > 3 else 0)


if __name__ == '__main__':
    main()
