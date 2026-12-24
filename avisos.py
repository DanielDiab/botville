"""Notifications of macOS when an agent needs the person or finishes, with the page closed too.

They are posted by a tiny app compiled here from nativo/aviso.m with Apple's own tools: only an app can know that its
notification was clicked, and take the person to the session. macOS asks once whether «Botville» may notify.
Without those tools, or until the person answers, the plain notification of `osascript` is used: clicking it goes
nowhere useful. The app is the one thing Botville writes outside its folder; deleting it does no harm.
"""
import hashlib, os, plistlib, select, shutil, socket, subprocess, tempfile, threading

SOURCE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nativo', 'aviso.m')
PLAIN = '''on run argv
display notification (item 2 of argv) with title (item 1 of argv)
end run'''
REGISTER = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
before = {}  # session id -> how it was, to tell once when it changes
pages = set()  # the connections of the pages that notify by themselves
one = threading.Lock()


def folder(port):
    return os.path.expanduser('~/Library/Application Support/Botville' + ('' if port == 4777 else f'-{port}'))


def build(port):
    """The app's program, compiled the first time and when its source changes; '' if this Mac has no compiler."""
    app = os.path.join(folder(port), 'Botville.app')
    program = os.path.join(app, 'Contents', 'MacOS', 'botville')
    with open(SOURCE, 'rb') as fh:
        stamp = hashlib.sha256(fh.read()).hexdigest()[:16]
    try:
        with open(os.path.join(app, 'Contents', 'Info.plist'), 'rb') as fh:
            if plistlib.load(fh).get('CFBundleVersion') == stamp and os.access(program, os.X_OK):
                return program
    except (OSError, ValueError):
        pass
    # Asked first: on a Mac without the tools, `clang` opens a window that offers to install them.
    if subprocess.run(['xcode-select', '-p'], capture_output=True, timeout=10).returncode:
        return ''
    os.makedirs(folder(port), exist_ok=True)
    work = tempfile.mkdtemp(dir=folder(port))
    try:
        new = os.path.join(work, 'Botville.app')
        os.makedirs(os.path.join(new, 'Contents', 'MacOS'))
        with open(os.path.join(new, 'Contents', 'Info.plist'), 'wb') as fh:
            plistlib.dump({'CFBundleIdentifier': 'io.github.danieldiab.botville' + ('' if port == 4777 else f'.p{port}'), 'CFBundleName': 'Botville', 'CFBundleExecutable': 'botville',
                           'CFBundlePackageType': 'APPL', 'CFBundleVersion': stamp, 'LSUIElement': True}, fh)
        done = subprocess.run(['clang', '-fobjc-arc', '-O1', f'-DPORT={port}', '-framework', 'AppKit', '-framework', 'UserNotifications', SOURCE,
                               '-o', os.path.join(new, 'Contents', 'MacOS', 'botville')], capture_output=True, timeout=90)
        if done.returncode or subprocess.run(['codesign', '-s', '-', '--force', new], capture_output=True, timeout=30).returncode:
            return ''
        shutil.rmtree(app, ignore_errors=True)
        os.rename(new, app)
        # macOS only takes notifications from an app it has heard of.
        subprocess.run([REGISTER, '-f', app], capture_output=True, timeout=30)
        return program
    finally:
        shutil.rmtree(work, ignore_errors=True)


def post(port, sid, title, text, sound):
    # The texts go as arguments, never inside a script: whatever a command says, it is only shown.
    title, text = title.lstrip('-'), text[:900]
    try:
        with one:
            program = build(port)
        if program:
            app = subprocess.Popen([program, sid, title, text, *(['sonido'] if sound else [])], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
            threading.Thread(target=app.wait, daemon=True).start()
            said = app.stdout.readline().strip() if select.select([app.stdout], [], [], 15)[0] else ''
            if said in ('ok', 'no'):
                return said
    except (OSError, subprocess.SubprocessError, ValueError):
        pass
    try:
        subprocess.run(['osascript', '-e', PLAIN, title, text], capture_output=True, timeout=15)
    except (OSError, subprocess.SubprocessError):
        return ''
    return 'simple'


def told():
    """Whether an open page notifies by itself. A closed one is noticed here, without waiting for the next write."""
    for page in list(pages):
        try:
            if page.recv(1, socket.MSG_PEEK | socket.MSG_DONTWAIT) == b'':
                pages.discard(page)
        except (BlockingIOError, InterruptedError):
            pass
        except (OSError, ValueError):
            pages.discard(page)
    return bool(pages)


def watch(agents, port, english, send=None):
    """Called with each reading. Says what it told, for the tests."""
    L, out = (lambda es, en: en if english else es), []
    for a in agents:
        now = 'needs' if a['status'] == 'waiting' else 'idle' if a['status'] == 'idle' else 'running'
        was = before.get(a['id'])
        before[a['id']] = now
        # The session that holds the panel is the one in front of the person, as for the page's own notifications.
        if a['isSelf'] or was in (None, now) or now == 'running':
            continue
        if now == 'needs':
            out.append((a['id'], L(f"{a['name']} te necesita", f"{a['name']} needs you"), a['ask']['brief']['en' if english else 'es'], True))
        else:
            out.append((a['id'], L(f"{a['name']} terminó", f"{a['name']} finished"), (a.get('task') or {}).get('title', ''), False))
    if out and told():
        return []
    for news in out:
        (send or (lambda *n: threading.Thread(target=post, args=(port, *n), daemon=True).start()))(*news)
    return out
