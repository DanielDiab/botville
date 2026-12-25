"""Clashes between branches before they meet: two agents of one repository, each on its own branch, touching the same
files. What each one touched is what its checkout changed since it left the default branch, committed or not.

When both branches already hold commits on those files, git is asked whether merging them would conflict, with
`merge-tree`: it merges in memory and leaves no checkout nor branch touched (it may store the merged objects, unreachable,
which git's own cleaning removes).
"""
import revisar

SHOWN = 20  # files named of each clash; the rest are counted


def touched(git, top):
    """The files a checkout changed since it left its base branch: its commits, its changes and its new files."""
    _, start = revisar.base(git, top)
    quiet = ('-c', 'diff.autoRefreshIndex=false', '-c', 'core.quotePath=false')
    names = git(top, *quiet, 'diff', '--name-only', '-z', start, '--').split('\0')
    names += git(top, *quiet, 'ls-files', '--others', '--exclude-standard', '-z').split('\0')
    return {n for n in names if n}


def merge_conflicts(run, repo, one, other):
    """The files that would conflict merging two branches as committed now: none when clean, None when git cannot say.
    `run` gives git's exit code and answer."""
    code, out = run(repo, 'merge-tree', '--write-tree', '--name-only', '--no-messages', one, other)
    if code == 0:
        return set()
    return {l for l in out.splitlines()[1:] if l} if code == 1 else None


def clashes(git, run, repo, checkouts):
    """Each pair of checkouts of a repository on different branches that touch the same files.
    `checkouts` holds (folder, branch, agents' names)."""
    seen = [(top, branch, names, touched(git, top)) for top, branch, names in checkouts if branch]
    found = []
    for i, (top, branch, names, files) in enumerate(seen):
        for top2, branch2, names2, files2 in seen[i + 1:]:
            shared = files & files2
            if not shared or branch == branch2:
                continue
            sure = merge_conflicts(run, repo, branch, branch2)
            found.append({'repo': repo, 'files': sorted(shared)[:SHOWN], 'count': len(shared),
                          'conflicts': sorted(sure or [])[:SHOWN], 'known': sure is not None,
                          'sides': [{'branch': branch, 'path': top, 'agents': names}, {'branch': branch2, 'path': top2, 'agents': names2}]})
    return found
