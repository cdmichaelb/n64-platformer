#!/usr/bin/env python3
"""Prepare a native Linux package. The installed game never downloads code."""
import hashlib
import os
from pathlib import Path, PurePosixPath
import shutil
import stat
import sys
import tarfile
import tempfile
import urllib.request
import zipfile

VERSION = '44.13.3'
RUNTIME = f'electron-v{VERSION}-linux-x64.zip'
BASE = f'https://github.com/electron/electron/releases/download/v{VERSION}/'
EXECUTABLES = {'electron', 'chrome-sandbox', 'chrome_crashpad_handler'}
INSTRUCTIONS = """Kitewake • Steam Deck preview
Extract this entire folder under Home in Desktop Mode. Keep it on a Linux filesystem.
Open a terminal in the extracted folder and run
    python3 Prepare-Kitewake
This one-time step downloads Electron from its official GitHub release, verifies the
SHA-256 checksum, and creates linux-x64 beside this file. No sudo or system changes.
In Dolphin, right-click linux-x64/kitewake and choose Add to Steam.
Leave Force compatibility off. Choose the Gamepad template. Start in Gaming Mode.
The game runs offline. Keep linux-x64 together. Saves stay under the user's config
directory in Kitewake/Profiles/guest. This preview has no Steam achievements or Cloud.
"""


def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def fetch(name, tmp):
    # CI or disconnected builds can supply both official release files locally.
    cache = os.environ.get('KITEWAKE_ELECTRON_CACHE')
    if cache:
        return Path(cache) / name
    print('Downloading', name, flush=True)
    dest = tmp / name
    with urllib.request.urlopen(BASE + name, timeout=90) as response, dest.open('xb') as out:
        if not response.geturl().startswith('https://'):
            raise ValueError('Refusing an insecure redirect')
        shutil.copyfileobj(response, out)
    return dest


def unpack(runtime, hashes, target):
    rows = [line.split() for line in hashes.read_text(encoding='utf8').splitlines()]
    expected = [row[0] for row in rows if len(row) == 2 and row[1].lstrip('*') == RUNTIME]
    if expected != [sha256(runtime)]:
        raise ValueError('Missing or mismatched SHA-256 for ' + RUNTIME)
    with zipfile.ZipFile(runtime) as src:
        for entry in src.infolist():
            name = entry.filename
            rel = PurePosixPath(name)
            if (rel.is_absolute() or '..' in rel.parts or '\\' in name or ':' in name
                    or stat.S_ISLNK(entry.external_attr >> 16)):
                raise ValueError('Unexpected runtime entry ' + name)
            if entry.is_dir() or name == 'resources/default_app.asar':
                continue
            file = target / rel
            file.parent.mkdir(parents=True, exist_ok=True)
            with src.open(entry) as data, file.open('xb') as out:
                shutil.copyfileobj(data, out)
            file.chmod(0o755 if name in EXECUTABLES else 0o644)
    if (target / 'version').read_text().strip().lstrip('v') != VERSION:
        raise ValueError('Incorrect Electron version')
    with (target / 'electron').open('rb') as exe:
        header = exe.read(20)
    if header[:6] != b'\x7fELF\x02\x01' or header[18:20] != b'\x3e\x00':
        raise ValueError('Expected Linux x86-64 Electron')
    (target / 'electron').rename(target / 'kitewake')


def package(app):
    parent = app.parent
    dest = parent / 'linux-x64'
    if dest.exists():
        raise FileExistsError('Already prepared. Use a fresh folder for a new build.')
    with tempfile.TemporaryDirectory(dir=parent) as work:
        tmp = Path(work)
        stage = tmp / 'runtime'
        hashes = fetch('SHASUMS256.txt', tmp)
        runtime = fetch(RUNTIME, tmp)
        unpack(runtime, hashes, stage)
        shutil.copytree(app, stage / 'resources' / 'app')
        stage.rename(dest)
    print('Ready to add to Steam:', dest / 'kitewake')


def archive(app, preview):
    root = 'Kitewake-Deck' if preview else 'Kitewake'
    folder = app if preview else app.parent / 'linux-x64'
    dest = app.parent / ('Kitewake-Deck-Preview.tar.gz' if preview else 'Kitewake-Linux-x64.tar.gz')
    def permissions(info):
        exe = info.name in ('Kitewake-Deck/Prepare-Kitewake', 'Kitewake/kitewake',
                            'Kitewake/chrome-sandbox', 'Kitewake/chrome_crashpad_handler')
        info.mode = 0o755 if exe or info.isdir() else 0o644
        info.uid = info.gid = info.mtime = 0
        info.uname = info.gname = ''
        return info
    with tarfile.open(dest, 'x:gz', compresslevel=2) as tar:
        tar.add(folder, root + '/app' if preview else root, filter=permissions)
        if preview:
            note = app.parent / 'README.txt'
            note.write_text(INSTRUCTIONS, encoding='utf8')
            tar.add(note, root + '/README.txt', filter=permissions)
            tar.add(__file__, root + '/Prepare-Kitewake', filter=permissions)
    print('Package:', dest)
    print('SHA-256:', sha256(dest))


if __name__ == '__main__':
    if Path(__file__).name == 'Prepare-Kitewake':
        package(Path(__file__).resolve().parent / 'app')
    else:
        application, command = Path(sys.argv[1]).resolve(), sys.argv[2]
        if command == 'package':
            package(application)
        elif command in ('preview', 'archive'):
            archive(application, command == 'preview')
        else:
            sys.exit('Expected preview, package or archive')
