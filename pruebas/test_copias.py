"""python3 -m unittest discover pruebas"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import copias


def run(where, *args):
    return subprocess.run(['git', '-C', where, *args], check=True, capture_output=True, text=True).stdout


class Copies(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = os.path.join(os.path.realpath(self.tmp.name), 'app')
        os.makedirs(self.repo)
        run(self.repo, 'init', '-q', '-b', 'main')
        run(self.repo, 'config', 'user.email', 'a@b.c')
        run(self.repo, 'config', 'user.name', 'Prueba')
        with open(os.path.join(self.repo, '.gitignore'), 'w') as fh:
            fh.write('node_modules/\n')
        run(self.repo, 'add', '.')
        run(self.repo, 'commit', '-qm', 'base')

    def tearDown(self):
        self.tmp.cleanup()

    def test_a_copy_has_its_own_branch_beside_the_repository(self):
        place, why = copias.create(self.repo, 'agente/uno')
        self.assertEqual((place, why), (os.path.join(os.path.dirname(self.repo), 'app-agentes', 'agente-uno'), ''))
        self.assertEqual(run(place, 'branch', '--show-current').strip(), 'agente/uno')
        # From inside another copy, the next one also goes beside the main checkout.
        self.assertEqual(os.path.dirname(copias.create(place, 'agente/dos')[0]), os.path.dirname(place))
        self.assertEqual(sorted(c['branch'] for c in copias.copies(self.repo, [])), ['agente/dos', 'agente/uno'])

    def test_what_cannot_be_made(self):
        self.assertEqual(copias.create(self.repo, 'mal nombre')[1], 'badname')
        self.assertEqual(copias.create(self.repo, '-x')[1], 'badname')
        self.assertEqual(copias.create(self.repo, 'main')[1], 'exists')
        copias.create(self.repo, 'agente/uno')
        self.assertEqual(copias.create(self.repo, 'agente/uno')[1], 'exists')
        with tempfile.TemporaryDirectory() as plain:
            self.assertEqual(copias.create(plain, 'x')[1], 'nogit')

    def test_it_is_never_removed_with_work_not_committed_or_someone_in_it(self):
        place, _ = copias.create(self.repo, 'agente/uno')
        with open(os.path.join(place, 'nuevo.py'), 'w') as fh:
            fh.write('x = 1\n')
        self.assertEqual(copias.remove(self.repo, place, [], really=True)['error'], 'dirty')
        self.assertTrue(os.path.exists(os.path.join(place, 'nuevo.py')))
        run(place, 'add', '.')
        run(place, 'commit', '-qm', 'trabajo')
        live = [('Agente', os.path.join(place, 'sub'))]
        self.assertEqual(copias.remove(self.repo, place, live, really=True)['error'], 'busy')
        self.assertEqual(copias.copies(self.repo, live)[0]['agents'], ['Agente'])
        self.assertEqual(copias.remove(self.repo, self.repo, [], really=True)['error'], 'main')
        self.assertTrue(os.path.isdir(place))

    def test_asked_first_it_only_tells_then_it_removes_and_the_branch_stays(self):
        place, _ = copias.create(self.repo, 'agente/uno')
        os.makedirs(os.path.join(place, 'node_modules'))
        with open(os.path.join(place, 'node_modules', 'a.js'), 'w') as fh:
            fh.write('//\n')
        told = copias.remove(self.repo, place, [])
        self.assertEqual((told['error'], told['branch'], told['ignored'], os.path.isdir(place)), ('', 'agente/uno', 1, True))
        self.assertEqual(copias.remove(self.repo, place, [], really=True)['error'], '')
        self.assertFalse(os.path.exists(place))
        self.assertIn('agente/uno', run(self.repo, 'branch', '--list', 'agente/uno'))
        self.assertEqual(copias.copies(self.repo, []), [])

    def test_a_locked_copy_stays(self):
        place, _ = copias.create(self.repo, 'agente/uno')
        run(self.repo, 'worktree', 'lock', place)
        self.assertEqual(copias.remove(self.repo, place, [], really=True)['error'], 'locked')


if __name__ == '__main__':
    unittest.main()
