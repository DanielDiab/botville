"""Why the CI of a pull request fails: the log of each failed GitHub Actions job, by `gh`, cut to what matters.

Only the jobs' steps that failed are read (`gh run view --job <id> --log-failed`). A failed job's log does not change,
so each one is asked once. Checks from other CIs are named with their link alone.
"""
import re, subprocess

JOB = re.compile(r'/actions/runs/(\d+)/job/(\d+)')
STAMP = re.compile(r'^\d{4}-\d\d-\d\dT[\d:.]+Z ?')
ANSI = re.compile(r'(?:\x1b|\^\[)\[[0-9;]*[A-Za-z]')
TAIL = 60  # last lines of a failed job that come to the page
ERRORS = 8
logs = {}  # job id -> its cut log


def failed(checks, verdict):
    """The failed checks of gh's statusCheckRollup, each with its link and, for GitHub Actions, its job."""
    out = []
    for c in checks or []:
        if verdict(c) != 'fail':
            continue
        url = c.get('detailsUrl') or c.get('targetUrl') or ''
        m = JOB.search(url)
        out.append({'name': c.get('name') or c.get('context') or '?', 'workflow': c.get('workflowName') or '', 'url': url, 'job': m[2] if m else ''})
    return out


def cut(text):
    """gh's failed log («job TAB step TAB time line») as the lines alone, without colours nor GitHub's own markers."""
    lines, errors = [], []
    for raw in text.splitlines():
        parts = raw.split('\t', 2)
        body = ANSI.sub('', STAMP.sub('', parts[-1])).rstrip()
        if body.startswith(('##[group]', '##[endgroup]')) or not body.strip():
            continue
        if body.startswith('##[error]'):
            body = body[len('##[error]'):]
            errors.append(body)
        lines.append(body)
    return {'lines': lines[-TAIL:], 'errors': errors[-ERRORS:], 'more': max(0, len(lines) - TAIL)}


def log(where, job):
    """The cut log of a failed job, asked to GitHub once; None when gh cannot give it."""
    if not job.isdigit():
        return None
    if job not in logs:
        try:
            out = subprocess.run(['gh', 'run', 'view', '--job', job, '--log-failed'], cwd=where, capture_output=True, text=True, timeout=40)
        except (OSError, subprocess.SubprocessError):
            return None
        if out.returncode:
            return None
        if len(logs) > 60:
            logs.clear()
        logs[job] = cut(out.stdout)
    return logs[job]


def message(number, job, english=False):
    """What is sent to the agent that made the pull request: where it fails and the end of the error, in one line."""
    said = ' · '.join(job.get('errors') or []).rstrip('. ')
    tail = ' ⏎ '.join(l.strip() for l in (job.get('lines') or [])[-15:] if l.strip())
    if english:
        text = f"The CI of your PR #{number} fails in «{job['name']}». {said + '. ' if said else ''}Last lines of its log: {tail}. Look at the error and fix it."
    else:
        text = f"El CI de tu PR #{number} falla en «{job['name']}». {said + '. ' if said else ''}Últimas líneas de su log: {tail}. Revisa el error y arréglalo."
    return text if len(text) <= 3900 else text[:3899] + '…'
