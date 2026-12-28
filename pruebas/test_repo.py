"""python3 -m unittest discover pruebas"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import collect


class Status(unittest.TestCase):
    def test_a_repository_with_no_commits_yet_names_its_branch(self):
        with tempfile.TemporaryDirectory() as root:
            subprocess.run(['git', 'init', '-q', '-b', 'main', root], check=True, capture_output=True)
            self.assertEqual(collect.status(root)['branch'], 'main')


if __name__ == '__main__':
    unittest.main()
