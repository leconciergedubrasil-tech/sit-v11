"""Testes unitários do coletor interno (sem rede). Rodar: python3 -m unittest tests/coleta_fd_interna.test.py"""
import importlib.util
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('coleta', ROOT / 'scripts' / 'coleta-fd-interna.py')
coleta = importlib.util.module_from_spec(spec)
spec.loader.exec_module(coleta)


class NormalizeMatch(unittest.TestCase):
    def test_partida_completa(self):
        m = {'id': 1, 'utcDate': '2026-12-01T20:00:00Z', 'status': 'FINISHED', 'matchday': 3,
             'homeTeam': {'id': 10, 'name': 'Palmeiras'}, 'awayTeam': {'id': 11, 'name': 'Flamengo'},
             'score': {'winner': 'HOME_TEAM', 'fullTime': {'home': 2, 'away': 1}}}
        r = coleta.normalize_match(m)
        self.assertEqual(r['home']['name'], 'Palmeiras')
        self.assertEqual((r['home_goals'], r['away_goals']), (2, 1))
        self.assertEqual(r['winner'], 'HOME_TEAM')

    def test_partida_agendada_sem_placar(self):
        m = {'id': 2, 'status': 'SCHEDULED', 'homeTeam': {'id': 10, 'name': 'A'},
             'awayTeam': {'id': 11, 'name': 'B'}, 'score': {'fullTime': {'home': None, 'away': None}}}
        r = coleta.normalize_match(m)
        self.assertIsNone(r['home_goals'])
        self.assertIsNone(r['winner'])

    def test_campos_ausentes_nao_quebram(self):
        r = coleta.normalize_match({'id': 3})
        self.assertIsNone(r['home']['name'])
        self.assertIsNone(r['home_goals'])


class ValidatePayload(unittest.TestCase):
    def test_aceita_lista(self):
        self.assertEqual(coleta.validate_payload({'matches': [{}]}), [{}])

    def test_rejeita_sem_lista(self):
        with self.assertRaises(ValueError):
            coleta.validate_payload({'message': 'erro'})


class Main(unittest.TestCase):
    def test_sem_chave_sai_com_erro(self):
        import os
        antigo = os.environ.pop('FD_API_KEY', None)
        try:
            self.assertEqual(coleta.main(['--out', '/tmp/nao-usado-sit']), 2)
        finally:
            if antigo is not None:
                os.environ['FD_API_KEY'] = antigo


if __name__ == '__main__':
    unittest.main()
