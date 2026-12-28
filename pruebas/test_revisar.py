"""python3 -m unittest discover pruebas"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import revisar


def git(where, *args):
    out = subprocess.run(['git', '--no-optional-locks', '-C', where, *args], capture_output=True, text=True)
    return out.stdout if out.returncode == 0 else ''


def run(where, *args):
    subprocess.run(['git', '-C', where, *args], check=True, capture_output=True)


def write(root, path, text, mode='w'):
    os.makedirs(os.path.dirname(os.path.join(root, path)) or root, exist_ok=True)
    with open(os.path.join(root, path), mode) as fh:
        fh.write(text)


class Review(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = os.path.realpath(self.tmp.name)
        run(self.root, 'init', '-q', '-b', 'main')
        run(self.root, 'config', 'user.email', 'a@b.c')
        run(self.root, 'config', 'user.name', 'Prueba')
        write(self.root, 'a.py', 'uno\ndos\ntres\n')
        write(self.root, 'viejo.txt', 'se va\n')
        write(self.root, 'mueve.txt', 'igual\n' * 20)
        run(self.root, 'add', '.')
        run(self.root, 'commit', '-qm', 'base')

    def tearDown(self):
        self.tmp.cleanup()

    def test_nothing_changed(self):
        found = revisar.review(git, self.root)
        self.assertEqual((found['against'], found['files'], found['commits']), ('main', [], []))

    def test_a_branch_with_commits_and_work_not_committed(self):
        run(self.root, 'checkout', '-qb', 'agente')
        write(self.root, 'a.py', 'uno\nDOS\ntres\ncuatro\n')
        run(self.root, 'commit', '-qam', 'cambia a')
        run(self.root, 'rm', '-q', 'viejo.txt')
        run(self.root, 'mv', 'mueve.txt', 'movido.txt')
        write(self.root, 'a.py', 'cinco\n', 'a')  # not committed
        write(self.root, 'src/nuevo.js', 'const x=1\n')  # not followed by git
        write(self.root, 'foto.bin', '\0\1\2', 'w')
        found = revisar.review(git, os.path.join(self.root))
        by = {f['path']: f for f in found['files']}
        self.assertEqual(found['branch'], 'agente')
        self.assertEqual([c[1] for c in found['commits']], ['cambia a'])
        self.assertEqual(sorted(by), ['a.py', 'foto.bin', 'movido.txt', 'src/nuevo.js', 'viejo.txt'])
        a = by['a.py']
        self.assertEqual((a['status'], a['add'], a['del']), ('M', 3, 1))
        lines = a['hunks'][0]['lines']
        self.assertIn(['-', 2, 0, 'dos'], lines)
        self.assertIn(['+', 0, 2, 'DOS'], lines)
        self.assertIn(['+', 0, 5, 'cinco'], lines)
        self.assertIn([' ', 3, 3, 'tres'], lines)
        self.assertEqual(by['viejo.txt']['status'], 'D')
        self.assertEqual((by['movido.txt']['status'], by['movido.txt']['old']), ('R', 'mueve.txt'))
        self.assertEqual((by['src/nuevo.js']['status'], by['src/nuevo.js']['hunks'][0]['lines']), ('A', [['+', 0, 1, 'const x=1']]))
        self.assertTrue(by['foto.bin']['binary'])

    def test_it_never_touches_the_index(self):
        write(self.root, 'a.py', 'otro\n')
        index = os.path.join(self.root, '.git', 'index')
        before = os.stat(index).st_mtime_ns
        os.utime(os.path.join(self.root, 'a.py'))
        revisar.review(git, self.root)
        self.assertEqual(os.stat(index).st_mtime_ns, before)

    def test_a_new_file_that_leads_outside_is_only_named(self):
        with tempfile.TemporaryDirectory() as away:
            write(away, 'secreto', 'clave\n')
            os.symlink(os.path.join(away, 'secreto'), os.path.join(self.root, 'enlace'))
            found = revisar.review(git, self.root)
        one = next(f for f in found['files'] if f['path'] == 'enlace')
        self.assertEqual((one['binary'], one['hunks']), (True, []))

    def test_long_files_are_cut_and_told(self):
        write(self.root, 'largo.txt', 'x\n' * (revisar.LINES + 10))
        one = next(f for f in revisar.review(git, self.root)['files'] if f['path'] == 'largo.txt')
        self.assertEqual((sum(len(h['lines']) for h in one['hunks']), one['cut']), (revisar.LINES, 10))

    def test_a_name_with_spaces_comes_whole(self):
        write(self.root, 'mis notas.txt', 'uno\n')
        run(self.root, 'add', '.')
        run(self.root, 'commit', '-qm', 'notas')
        write(self.root, 'mis notas.txt', 'dos\n', 'a')
        one = revisar.review(git, self.root)['files'][0]
        self.assertEqual((one['path'], one['old']), ('mis notas.txt', 'mis notas.txt'))

    def test_paths_do_not_depend_on_how_git_is_configured(self):
        write(self.root, 'src/app.py', 'uno\n')
        run(self.root, 'add', '.')
        run(self.root, 'commit', '-qm', 'app')
        write(self.root, 'src/app.py', 'dos\n', 'a')
        for option in ('diff.noprefix', 'diff.mnemonicPrefix'):
            run(self.root, 'config', option, 'true')
            found = revisar.review(git, self.root)['files']
            self.assertEqual([f['path'] for f in found], ['src/app.py'], option)
            run(self.root, 'config', '--unset', option)

    def test_outside_git_there_is_nothing(self):
        with tempfile.TemporaryDirectory() as plain:
            self.assertIsNone(revisar.review(git, plain))


class Message(unittest.TestCase):
    def test_one_line_with_each_comment_and_its_place(self):
        text = revisar.message([{'path': 'a.py', 'line': 2, 'code': 'DOS', 'text': 'Usa minúsculas\ncomo antes'},
                                {'path': 'b.py', 'line': 7, 'gone': True, 'text': 'No la borres'}])
        self.assertNotIn('\n', text)
        self.assertIn('[a.py:2 «DOS»] Usa minúsculas como antes', text)
        self.assertIn('[b.py:7 (borrada)] No la borres', text)
        self.assertTrue(revisar.message([{'path': 'a', 'line': 1, 'text': 'x'}], english=True).startswith('Review of your changes'))


if __name__ == '__main__':
    unittest.main()
