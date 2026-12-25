"""python3 -m unittest discover pruebas"""
import os, shutil, subprocess, unittest

HERE = os.path.dirname(os.path.abspath(__file__))


@unittest.skipUnless(shutil.which('node'), 'node is not installed')
class Chain(unittest.TestCase):
    def test_chained_missions(self):
        done = subprocess.run(['node', os.path.join(HERE, 'cadena.test.js')], capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stderr)


if __name__ == '__main__':
    unittest.main()
