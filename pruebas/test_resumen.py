"""python3 -m unittest discover pruebas"""
import os, shutil, subprocess, sys, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import collect


def result(call, text, error=True, at='2026-12-24T10:00:00Z'):
    return {'type': 'user', 'timestamp': at, 'message': {'content': [{'type': 'tool_result', 'tool_use_id': call, 'is_error': error, 'content': text}]}}


def use(call, name, at='2026-12-24T09:59:59Z'):
    return {'type': 'assistant', 'timestamp': at, 'message': {'id': 'm' + call, 'model': 'x', 'content': [{'type': 'tool_use', 'id': call, 'name': name, 'input': {}}]}}


class Fails(unittest.TestCase):
    def test_a_session_keeps_its_last_failed_tools_but_not_what_the_person_turned_down(self):
        s = collect.Session()
        for e in (use('1', 'Bash'), result('1', 'Exit code 1\nnpm ERR! test failed'), use('2', 'Edit'), result('2', [{'type': 'text', 'text': 'String not found'}]),
                  use('3', 'Bash'), result('3', "The user doesn't want to proceed with this tool use."), use('4', 'Read'), result('4', 'ok', error=False)):
            s.entry(e, '')
        self.assertEqual([f[1:] for f in s.fails], [['Bash', 'Exit code 1'], ['Edit', 'String not found']])
        for i in range(20):
            s.entry(use(f'x{i}', 'Bash'), '')
            s.entry(result(f'x{i}', f'fallo {i}'), '')
        self.assertEqual((len(s.fails), s.fails[-1][2]), (8, 'fallo 19'))


@unittest.skipUnless(shutil.which('node'), 'node is not installed')
class Summary(unittest.TestCase):
    def test_what_the_summary_counts(self):
        done = subprocess.run(['node', os.path.join(HERE, 'resumen.test.js')], capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stderr)


if __name__ == '__main__':
    unittest.main()
