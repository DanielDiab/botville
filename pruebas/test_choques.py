"""python3 -m unittest discover pruebas"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import choques, copias


def git(where, *args):
    out = subprocess.run(['git', '--no-optional-locks', '-C', where, *args], capture_output=True, text=True)
    return out.stdout if out.returncode == 0 else ''


def run(where, *args):
    subprocess.run(['git', '-C', where, *args], check=True, capture_output=True)


def write(root, path, text):
    with open(os.path.join(root, path), 'w') as fh:
        fh.write(text)


def code(where, *args):
    return copias.run(where, *args)[:2]


class Clashes(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = os.path.join(os.path.realpath(self.tmp.name), 'app')
        os.makedirs(self.repo)
        run(self.repo, 'init', '-q', '-b', 'main')
        run(self.repo, 'config', 'user.email', 'a@b.c')
        run(self.repo, 'config', 'user.name', 'Prueba')
        write(self.repo, 'a.py', 'uno\ndos\ntres\n')
        write(self.repo, 'b.py', 'b\n')
        run(self.repo, 'add', '.')
        run(self.repo, 'commit', '-qm', 'base')
        self.one, _ = copias.create(self.repo, 'agente/uno')
        self.two, _ = copias.create(self.repo, 'agente/dos')

    def tearDown(self):
        self.tmp.cleanup()

    def look(self):
        return choques.clashes(git, code, self.repo, [(self.one, 'agente/uno', ['Uno']), (self.two, 'agente/dos', ['Dos'])])

    def test_different_files_do_not_clash(self):
        write(self.one, 'a.py', 'uno\nDOS\ntres\n')
        write(self.two, 'b.py', 'B\n')
        self.assertEqual(self.look(), [])

    def test_the_same_file_not_committed_yet_is_told_without_a_verdict_of_conflict(self):
        write(self.one, 'a.py', 'uno\nDOS\ntres\n')
        write(self.two, 'a.py', 'uno\ndos\nTRES\n')
        write(self.two, 'nuevo.py', 'x\n')
        [c] = self.look()
        self.assertEqual((c['files'], c['count'], c['conflicts'], c['known']), (['a.py'], 1, [], True))
        self.assertEqual([s['agents'] for s in c['sides']], [['Uno'], ['Dos']])

    def test_commits_on_the_same_lines_would_conflict(self):
        for where, text in ((self.one, 'uno\nUNO\ntres\n'), (self.two, 'uno\nOTRO\ntres\n')):
            write(where, 'a.py', text)
            run(where, 'commit', '-qam', 'cambio')
        [c] = self.look()
        self.assertEqual(c['conflicts'], ['a.py'])

    def test_commits_on_other_lines_of_the_same_file_merge_cleanly(self):
        write(self.one, 'a.py', 'UNO\ndos\ntres\n')
        run(self.one, 'commit', '-qam', 'cambio')
        write(self.two, 'a.py', 'uno\ndos\nTRES\n')
        run(self.two, 'commit', '-qam', 'cambio')
        [c] = self.look()
        self.assertEqual((c['files'], c['conflicts']), (['a.py'], []))

    def test_the_same_branch_or_no_branch_is_not_a_clash(self):
        write(self.one, 'a.py', 'x\n')
        write(self.two, 'a.py', 'y\n')
        self.assertEqual(choques.clashes(git, code, self.repo, [(self.one, 'x', ['Uno']), (self.two, 'x', ['Dos'])]), [])
        self.assertEqual(choques.clashes(git, code, self.repo, [(self.one, '', ['Uno']), (self.two, 'agente/dos', ['Dos'])]), [])


if __name__ == '__main__':
    unittest.main()
