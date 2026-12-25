"""python3 -m unittest discover pruebas"""
import json, os, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import buscar

A, B = '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'


def human(text, at, cwd='/x/app'):
    return {'type': 'user', 'timestamp': at, 'cwd': cwd, 'message': {'content': text}}


def agent(text, at):
    return {'type': 'assistant', 'timestamp': at, 'message': {'model': 'm', 'content': [{'type': 'text', 'text': text}]}}


def tool_output(text, at):
    return {'type': 'user', 'timestamp': at, 'message': {'content': [{'type': 'tool_result', 'tool_use_id': 't', 'content': text}]}}


class Search(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name
        self.write('-x-app', A, [human('Arregla el Jardín de la oficina', '2026-12-20T10:00:00Z'), tool_output('jardín en un archivo leído', '2026-12-20T10:00:01Z'),
                                 agent('Listo, el jardín ya tiene puerta', '2026-12-20T10:00:02Z')] + [agent(f'relleno {i} ' + 'x' * 200, '2026-12-20T10:01:00Z') for i in range(300)]
                   + [agent('Otra vez el JARDÍN… y el jardín', '2026-12-21T09:00:00Z')])
        self.write('-x-web', B, [human('Nada que ver aquí', '2026-12-22T10:00:00Z', '/x/web'), agent('El jardín del otro proyecto', '2026-12-22T10:00:01Z')])

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, folder, sid, entries):
        os.makedirs(os.path.join(self.root, folder), exist_ok=True)
        with open(os.path.join(self.root, folder, sid + '.jsonl'), 'w') as fh:
            for e in entries:
                fh.write(json.dumps(e, ensure_ascii=False) + '\n')

    def all(self, *args, **kw):
        hits, cursor, rounds = [], None, 0
        while True:
            r = buscar.search(self.root, *args, cursor=cursor, **kw)
            hits += r['hits']
            rounds += 1
            if r['done']:
                return hits, rounds
            cursor = r['cursor']

    def test_text_in_any_case_but_never_in_what_tools_returned(self):
        hits, _ = self.all('jardín')
        self.assertEqual(sorted((h['sid'][0], h['who'], h['hit']) for h in hits),
                         [('1', 'agent', 'JARDÍN'), ('1', 'agent', 'jardín'), ('1', 'human', 'Jardín'), ('2', 'agent', 'jardín')])
        one = next(h for h in hits if h['who'] == 'human')
        self.assertEqual((one['before'], one['after'], one['cwd']), ('Arregla el ', ' de la oficina', '/x/app'))

    def test_by_project_and_by_date(self):
        self.assertEqual({h['sid'] for h in self.all('jardín', project='-x-web')[0]}, {B})
        since = buscar.stamp('2026-12-21T00:00:00Z')
        self.assertEqual(sorted(h['hit'] for h in self.all('jardín', project='-x-app', since=since)[0]), ['JARDÍN'])

    def test_it_goes_on_from_its_cursor_in_small_steps(self):
        old = buscar.BLOCK
        buscar.BLOCK = 4096
        try:
            hits, rounds = self.all('jardín', budget=0)
        finally:
            buscar.BLOCK = old
        self.assertGreater(rounds, 5)
        self.assertEqual(len(hits), 4)

    def test_a_cursor_that_names_another_file_starts_over(self):
        r = buscar.search(self.root, 'jardín', cursor={'f': '/etc/passwd', 'at': 0})
        self.assertEqual(len(r['hits']), 4)

    def test_capitals_with_accents_are_found_too(self):
        self.write('-x-app', '33333333-3333-3333-3333-333333333333', [human('EL JARDÍN', '2026-12-23T10:00:00Z')])
        self.assertIn('JARDÍN', [h['hit'] for h in self.all('jardín')[0]])

    def test_too_short_is_not_searched(self):
        self.assertEqual(buscar.search(self.root, ' a ')['hits'], [])

    def test_projects_by_their_folder(self):
        self.assertEqual(sorted(p['cwd'] for p in buscar.projects(self.root)), ['/x/app', '/x/web'])


if __name__ == '__main__':
    unittest.main()
