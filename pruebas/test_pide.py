"""python3 -m unittest discover pruebas"""
import json, os, socket, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import avisos, pide

R = '/Users/x/proj'
COMMANDS = [
    ('npm test', []), ('rm -rf build', ['borra']), ('rm -rf /tmp/x', ['borra', 'fuera']), ('/bin/rm x', ['borra']), ('sudo rm /etc/x', ['borra', 'fuera']),
    ("bash -c 'rm -rf ~'", ['borra']), ('xargs rm < l', ['borra']), ('find . -name x -delete', ['borra']), ('psql -c "DROP TABLE users"', ['borra']),
    ('git clean -fd', ['borra']), ('git reset --hard HEAD~1', ['borra']), ('git reset HEAD', []), ('git branch -D x', ['borra']), ('git branch --show-current', []),
    ('git checkout -- .', ['borra']), ('git checkout main', []), ('git checkout -b nuevo', []), ('git push origin --delete x', ['borra']), ('git push origin :x', ['borra']),
    ('git push --force', ['fuerza']), ('git push -f origin main', ['fuerza']), ('git -C . push origin +main', ['fuerza']), ('git push --force-with-lease', ['fuerza']),
    ('git commit -m "x" && git push \\\n --force', ['fuerza']), ('git push origin main', []), ('git push -u origin feat-force', []), ('git push origin fix-f', []),
    ('echo hola > out.txt', []), ('echo hola > ../out.txt', ['fuera']), ('echo hola >> ~/.zshrc', ['fuera']), ('echo x &> /tmp/l', ['fuera']), ('tee "$HOME/x"', ['fuera']),
    ('ls 2>&1 | tail', []), ('ls >/dev/null 2>&1', []), ('cp a.txt /etc/x', ['fuera']), ('cp /etc/hosts .', []), ('cd /tmp && touch a', ['fuera']), ('cat /etc/hosts', []),
    ('sed -i "" s/a/b/ ../z', ['fuera']), ('curl -o /tmp/a http://x', ['fuera']), ('mkdir -p src/a', []), ('npm run format', []), ('gh pr create --title "remove form"', []), ('echo "a', []),
]


def info(why='permission prompt', **more):
    return {'sessionId': 's', 'status': 'waiting', 'waitingFor': why, 'statusUpdatedAt': 100_000, 'cwd': R, **more}


class Risks(unittest.TestCase):
    def test_commands(self):
        for command, marks in COMMANDS:
            with self.subTest(command):
                self.assertEqual([r[0] for r in pide.risks('Bash', {'command': command}, R, R)], marks)

    def test_files(self):
        for path, marks in ((R + '/a.py', []), ('a.py', []), ('/etc/a', ['fuera']), (R + '/../b', ['fuera']), ('/Users/x/proj2/a', ['fuera'])):
            self.assertEqual([r[0] for r in pide.risks('Edit', {'file_path': path}, R, R)], marks, path)
        self.assertEqual(pide.risks('Read', {'file_path': '/etc/a'}, R, R), [])

    def test_a_folder_that_leads_outside(self):
        with tempfile.TemporaryDirectory() as root, tempfile.TemporaryDirectory() as away:
            os.symlink(away, os.path.join(root, 'enlace'))
            self.assertEqual(pide.risks('Write', {'file_path': 'enlace/a'}, root, root)[0][0], 'fuera')


class Asking(unittest.TestCase):
    def test_note(self):
        ask = pide.asking(info(), [], R, {'tool': 'Bash', 'input': {'command': 'git push --force'}, 'at': 100})
        self.assertTrue(ask['sure'])
        self.assertEqual(ask['items'][0]['text'], 'git push --force')
        self.assertEqual(ask['brief'], {'es': '⚠ PUSH --FORCE — Bash: git push --force', 'en': '⚠ PUSH --FORCE — Bash: git push --force'})

    def test_only_a_note_of_this_wait_counts(self):
        with tempfile.TemporaryDirectory() as home:
            folder = os.path.join(home, 'plugins', 'data', 'agentes-x', 'pide')
            os.makedirs(folder)
            for at, counts in ((100, True), (99.5, True), (90, False)):
                with open(os.path.join(folder, 's.json'), 'w') as fh:
                    json.dump({'at': at, 'tool': 'Bash', 'input': {'command': 'ls'}}, fh)
                self.assertEqual(bool(pide.noted(home, info())), counts, at)
            for broken in ('', '{', '[]', '{"at": 100}', '{"at": 100, "tool": "Bash", "input": "x"}'):
                with open(os.path.join(folder, 's.json'), 'w') as fh:
                    fh.write(broken)
                self.assertIsNone(pide.noted(home, info()))

    def test_transcript(self):
        bash, late, agent = ('Bash', {'command': 'ls'}, 99.9), ('Bash', {'command': 'ls'}, 10), ('Agent', {}, 50)
        question = ('AskUserQuestion', {'questions': [{'question': '¿A?', 'options': [{'label': 'Sí', 'description': 'd'}, {'label': 'No'}]}]}, 99.9)
        self.assertTrue(pide.asking(info(), [bash], R)['sure'])
        self.assertFalse(pide.asking(info(), [late], R)['sure'])
        self.assertFalse(pide.asking(info(), [bash, bash], R)['sure'])
        self.assertEqual(pide.asking(info(), [agent], R)['why'], 'subagente')
        self.assertEqual(pide.asking(info('input needed'), [question], R)['brief']['es'], '¿A? (Sí · No)')
        for unknown in (pide.asking(info(), [], R), pide.asking(info('input needed'), [bash], R), pide.asking(info('algo nuevo'), [bash], R)):
            self.assertEqual(unknown['items'], [])
            self.assertIn('No se puede saber', unknown['brief']['es'])
            self.assertIn('cannot be told', unknown['brief']['en'])
        self.assertIsNone(pide.asking({'status': 'busy'}, [bash], R))

    def test_nothing_hides_in_the_text(self):
        self.assertEqual(pide.seen('ls \u202efdp\x1b[8m\nrm x\r'), ('ls \\u202efdp\\u001b[8m\nrm x\\u000d', 0))
        text, cut = pide.seen('a' * 7000)
        self.assertEqual((len(text), cut), (6000, 1000))


class Notifications(unittest.TestCase):
    def setUp(self):
        avisos.before.clear()
        avisos.pages.clear()
        self.sent = []

    def see(self, status, english=False, **more):
        agent = {'id': 's', 'name': 'Dev', 'isSelf': False, 'status': status, 'task': {'title': 'La tarea'}, 'ask': {'brief': {'es': 'pide X', 'en': 'asks X'}}, **more}
        avisos.watch([agent], 4793, english, lambda *n: self.sent.append(n[1:3]))

    def test_once_per_change_in_both_languages(self):
        for status in ('busy', 'waiting', 'waiting', 'busy', 'shell', 'idle', 'idle'):
            self.see(status)
        self.assertEqual(self.sent, [('Dev te necesita', 'pide X'), ('Dev terminó', 'La tarea')])
        self.see('waiting', True)
        self.see('idle', True)
        self.assertEqual(self.sent[2:], [('Dev needs you', 'asks X'), ('Dev finished', 'La tarea')])

    def test_quiet_at_the_start_and_for_its_own_session(self):
        self.see('waiting')
        self.see('busy', isSelf=True)
        self.see('waiting', isSelf=True)
        self.assertEqual(self.sent, [])

    def test_quiet_while_a_page_notifies(self):
        here, there = socket.socketpair()
        avisos.pages.add(here)
        self.see('busy')
        self.see('waiting')
        self.assertEqual(self.sent, [])
        there.close()
        self.see('idle')
        self.assertEqual(self.sent, [('Dev terminó', 'La tarea')])
        here.close()


if __name__ == '__main__':
    unittest.main()
