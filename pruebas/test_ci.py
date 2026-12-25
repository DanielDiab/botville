"""python3 -m unittest discover pruebas"""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import ci, collect

LOG = '\n'.join([
    'pruebas\tRun tests\t2026-12-23T19:01:55.1171778Z ##[group]Run python -m unittest',
    'pruebas\tRun tests\t2026-12-23T19:01:55.1172663Z \x1b[36;1mpython -m unittest\x1b[0m',
    'pruebas\tRun tests\t2026-12-23T19:01:55.7306035Z ##[endgroup]',
    'pruebas\tRun tests\t2026-12-23T19:01:56.0000000Z FAIL: test_divide (test_calc.Calc)',
    'pruebas\tRun tests\t2026-12-23T19:01:56.0000001Z AssertionError: 2 != 3',
    'pruebas\tRun tests\t2026-12-23T19:01:56.0000002Z ',
    'pruebas\tRun tests\t2026-12-23T19:01:56.7551841Z ##[error]Process completed with exit code 1.',
])


class Failed(unittest.TestCase):
    def test_only_failed_checks_with_their_job(self):
        checks = [{'name': 'pruebas', 'workflowName': 'CI', 'status': 'COMPLETED', 'conclusion': 'FAILURE',
                   'detailsUrl': 'https://github.com/a/b/actions/runs/51/job/159'},
                  {'name': 'lint', 'status': 'COMPLETED', 'conclusion': 'SUCCESS', 'detailsUrl': 'https://github.com/a/b/actions/runs/51/job/160'},
                  {'context': 'otro-ci', 'state': 'ERROR', 'targetUrl': 'https://ci.example/9'},
                  {'name': 'e2e', 'status': 'IN_PROGRESS'}]
        self.assertEqual(ci.failed(checks, collect.verdict), [
            {'name': 'pruebas', 'workflow': 'CI', 'url': 'https://github.com/a/b/actions/runs/51/job/159', 'job': '159'},
            {'name': 'otro-ci', 'workflow': '', 'url': 'https://ci.example/9', 'job': ''}])

    def test_the_log_without_times_colours_nor_markers(self):
        found = ci.cut(LOG)
        self.assertEqual(found['lines'], ['python -m unittest', 'FAIL: test_divide (test_calc.Calc)', 'AssertionError: 2 != 3', 'Process completed with exit code 1.'])
        self.assertEqual(found['errors'], ['Process completed with exit code 1.'])
        self.assertEqual(ci.cut('\n'.join(f'j\ts\t2026-01-01T00:00:00Z línea {i}' for i in range(100)))['more'], 100 - ci.TAIL)

    def test_the_message_is_one_line_with_where_and_why(self):
        text = ci.message(7, {'name': 'pruebas', **ci.cut(LOG)})
        self.assertNotIn('\n', text)
        self.assertTrue(text.startswith('El CI de tu PR #7 falla en «pruebas». Process completed with exit code 1. Últimas líneas'))
        self.assertIn('AssertionError: 2 != 3', text)
        self.assertTrue(ci.message(7, {'name': 'x', 'lines': ['a' * 9000]}, english=True).endswith('…'))
        self.assertLessEqual(len(ci.message(7, {'name': 'x', 'lines': ['a' * 9000]})), 3900)

    def test_a_job_that_is_not_a_number_is_never_asked(self):
        self.assertIsNone(ci.log('.', '1; rm -rf /'))


if __name__ == '__main__':
    unittest.main()
