"""Each agent in its own copy of the repository: a git worktree with its own branch, so two agents never step on
each other's files. The copies live beside the repository, in «<repo>-agentes/<branch>».

A copy is only removed by git itself and never forced: git refuses one with changes not committed or locked, and this
refuses first, as it does one where a session still works. Its branch stays, with all its commits.
"""
import os, subprocess


def run(where, *args):
    """git's exit code and answer; nothing it does takes optional locks."""
    try:
        out = subprocess.run(['git', '--no-optional-locks', '-C', where, *args], capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError) as e:
        return 1, '', str(e)
    return out.returncode, out.stdout, out.stderr


def main_of(folder):
    """The repository's main checkout, the same for all its worktrees; '' outside git."""
    code, out, _ = run(folder, 'rev-parse', '--path-format=absolute', '--git-common-dir')
    return os.path.dirname(out.strip().rstrip('/')) if code == 0 and out.strip() else ''


def place_for(root, branch):
    return os.path.join(os.path.dirname(root), os.path.basename(root) + '-agentes', branch.replace('/', '-'))


def create(folder, branch):
    """A new worktree with a new branch that starts where the folder's checkout is now: its folder, or why not."""
    branch = (branch or '').strip()
    code, top, _ = run(folder, 'rev-parse', '--show-toplevel')
    root = main_of(folder)
    if code or not root:
        return '', 'nogit'
    if not branch or branch.startswith('-') or run(folder, 'check-ref-format', '--branch', branch)[0]:
        return '', 'badname'
    place = place_for(root, branch)
    if run(folder, 'rev-parse', '--verify', '--quiet', 'refs/heads/' + branch)[0] == 0 or os.path.exists(place):
        return '', 'exists'
    code, _, err = run(top.strip(), 'worktree', 'add', '-b', branch, place, 'HEAD')
    if code:
        return '', 'git: ' + (err.strip().splitlines() or ['?'])[-1][:200]
    return place, ''


def listing(repo):
    """The worktrees of a repository as git lists them; the first one is the main checkout."""
    code, out, _ = run(repo, 'worktree', 'list', '--porcelain')
    found = []
    for block in out.strip().split('\n\n') if code == 0 else []:
        one = {'path': '', 'branch': '', 'head': '', 'main': not found, 'locked': False, 'prunable': False}
        for line in block.splitlines():
            key, _, value = line.partition(' ')
            if key == 'worktree':
                one['path'] = value
            elif key == 'branch':
                one['branch'] = value.removeprefix('refs/heads/')
            elif key == 'HEAD':
                one['head'] = value[:9]
            elif key in ('locked', 'prunable'):
                one[key] = True
        if one['path']:
            found.append(one)
    return found


def state(path):
    """How much a copy holds that git does not keep: changes not committed (new files too) and ignored files."""
    code, out, _ = run(path, '-c', 'diff.autoRefreshIndex=false', 'status', '--porcelain', '--untracked-files=all', '--ignored')
    if code:
        return None
    lines = out.splitlines()
    return {'changes': sum(1 for l in lines if not l.startswith('!!')), 'ignored': sum(1 for l in lines if l.startswith('!!'))}


def inside(path, folder):
    path, folder = os.path.realpath(path), os.path.realpath(folder)
    return folder == path or folder.startswith(path + os.sep)


def copies(repo, live):
    """The repository's own copies, beside the main one: each with its branch, what it holds and who works in it."""
    out = []
    for one in listing(repo):
        if one['main']:
            continue
        held = state(one['path']) if os.path.isdir(one['path']) else None
        out.append({**one, 'changes': held['changes'] if held else 0, 'ignored': held['ignored'] if held else 0,
                    'missing': held is None, 'agents': [name for name, cwd in live if inside(one['path'], cwd)]})
    return out


def remove(repo, path, live, really=False):
    """Removes a copy whose work is all committed and where no session works. Says why not, and what it held; asked
    without `really`, it only says whether it could, for the person to confirm first."""
    one = next((w for w in listing(repo) if os.path.realpath(w['path']) == os.path.realpath(path)), None)
    if one is None:
        return {'error': 'notfound'}
    held = state(one['path']) if os.path.isdir(one['path']) else None
    told = {'path': one['path'], 'branch': one['branch'], **(held or {'changes': 0, 'ignored': 0})}
    why = ('main' if one['main'] else 'busy' if any(inside(one['path'], cwd) for _, cwd in live) else 'locked' if one['locked']
           else 'unreadable' if held is None else 'dirty' if held['changes'] else '')
    if why or not really:
        return {**told, 'error': why}
    # Without --force, git itself refuses again if anything changed in between.
    code, _, err = run(repo, 'worktree', 'remove', one['path'])
    return {**told, 'error': '' if code == 0 else 'git: ' + (err.strip().splitlines() or ['?'])[-1][:200]}
