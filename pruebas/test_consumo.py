"""python3 -m unittest discover pruebas"""
import json, os, shutil, subprocess, sys, unittest
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import collect


def answer(uuid, msg, sid, cwd, at, used, side=False):
    return json.dumps({'type': 'assistant', 'uuid': uuid, 'sessionId': sid, 'cwd': cwd, 'timestamp': at, 'isSidechain': side, 'requestId': 'r' + msg,
                       'message': {'id': msg, 'model': 'claude-x', 'usage': used, 'content': []}}, separators=(',', ':')).encode()


USE = {'input_tokens': 10, 'cache_creation_input_tokens': 100, 'cache_read_input_tokens': 5000, 'output_tokens': 1}
NOW = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')


class Spend(unittest.TestCase):
    def setUp(self):
        self.kept = {k: collect.tally[k] for k in collect.tally}
        for k in ('read', 'models', 'days', 'sessions', 'spend', 'projects'):
            collect.tally[k] = {}
        collect.tally['seen'], collect.tally['asked'], collect.tally['ready'] = set(), set(), True

    def tearDown(self):
        collect.tally.update(self.kept)

    def test_by_session_project_and_day_counting_each_answer_once(self):
        for line in (answer('u1', 'm1', 'A', '/nada/app', NOW, USE), answer('u2', 'm1', 'A', '/nada/app', NOW, USE),  # the same answer, another block
                     answer('u3', 'm2', 'A', '/nada/app', NOW, USE, side=True),  # its subagent
                     answer('u4', 'm3', 'B', '/nada/web', '2026-01-02T10:00:00Z', USE)):
            collect.count_line(line)
        spend = collect.tally['spend']
        self.assertEqual((spend['A']['tokens'], spend['B']['tokens']), (222, 111))
        self.assertEqual(collect.tally['projects']['/nada/app']['tokens'], 222)
        self.assertEqual(spend['B']['days'], {'2026-01-02': 111})
        with unittest.mock.patch.object(collect, 'count'):
            got = collect.stats()['spend']
        self.assertEqual([(r['sid'], r['tokens'], r['today']) for r in got['agents']], [('A', 222, 222), ('B', 111, 0)])
        self.assertEqual(got['days'][datetime.now().date().isoformat()], 222)

    def test_a_live_session_tells_what_it_spent_today(self):
        s = collect.Session()
        for e in (json.loads(answer('u1', 'm1', 'A', '/x', NOW, USE)), json.loads(answer('u2', 'm1', 'A', '/x', NOW, USE)),
                  json.loads(answer('u3', 'm2', 'A', '/x', '2026-01-02T10:00:00Z', USE))):
            s.entry(e, '')
        info = {'sessionId': 'A', 'cwd': '/x', 'pid': 1}
        with unittest.mock.patch.object(collect, 'locate', return_value={'kind': ''}), unittest.mock.patch.object(collect, 'repo_of', return_value='/x'):
            self.assertEqual(s.view(info)['today'], 111)


@unittest.skipUnless(shutil.which('node'), 'node is not installed')
class Limit(unittest.TestCase):
    def test_who_goes_past_the_limit(self):
        done = subprocess.run(['node', os.path.join(HERE, 'consumo.test.js')], capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stderr)


import unittest.mock  # noqa: E402

if __name__ == '__main__':
    unittest.main()
