"""Offline tests for the Deck bootstrap and Linux release archives."""
from contextlib import redirect_stdout
from hashlib import sha256
from io import StringIO
import os
from pathlib import Path
import runpy
import stat
import subprocess
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools import linux


# Only the ELF identification and x86-64 machine fields are used. Never run the fixture.
ELF = b'\x7fELF\x02\x01' + bytes(12) + b'\x3e\x00' + bytes(44)


class LinuxPackageTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory(prefix='Kitewake Linux ')
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.cache = self.root / 'release cache'
        self.cache.mkdir()
        self.runtime = self.cache / linux.RUNTIME
        self.hashes = self.cache / 'SHASUMS256.txt'
        self.app = self.root / 'app'
        self.dest = self.root / 'linux-x64'
        self.game = self.app / 'game'
        self.game.mkdir(parents=True)
        self.enterContext(patch.dict(os.environ, KITEWAKE_ELECTRON_CACHE=str(self.cache)))
        self.enterContext(patch('urllib.request.urlopen', side_effect=AssertionError('Network access')))
        self.enterContext(redirect_stdout(StringIO()))
        for name in ['main.cjs', 'slots.cjs', 'preload.cjs', 'Kitewake.png']:
            (self.app / name).write_bytes(b'fixture')
        (self.app / 'package.json').write_text('{"main":"main.cjs"}')
        track = self.asset('score', 'mp3', b'music')
        impulse = self.asset('ir-bay', 'pcm', b'impulse')
        module = self.asset('kitewake', 'js', f'const media=["{track}","{impulse}"]'.encode())
        (self.game / 'index.html').write_text(f'<script type="module" src="./{module}"></script>')

    def asset(self, name, ext, data):
        filename = f'{name}-{sha256(data).hexdigest()[:12]}.{ext}'
        (self.game / filename).write_bytes(data)
        return filename

    def release(self, *, version=linux.VERSION, header=ELF, extra=None):
        with zipfile.ZipFile(self.runtime, 'w', zipfile.ZIP_DEFLATED) as archive:
            archive.writestr('version', 'v' + version + '\n')
            archive.writestr('electron', header)
            archive.writestr('resources/', b'')
            archive.writestr('resources/default_app.asar', b'omit me')
            for name in ['LICENSE', 'LICENSES.chromium.html', 'chrome-sandbox', 'chrome_crashpad_handler',
                         'chrome_100_percent.pak', 'chrome_200_percent.pak', 'icudtl.dat', 'libEGL.so',
                         'libGLESv2.so', 'libffmpeg.so', 'resources.pak', 'v8_context_snapshot.bin',
                         'locales/en-US.pak', 'libvk_swiftshader.so', 'libvulkan.so.1',
                         'vk_swiftshader_icd.json', 'snapshot_blob.bin']:
                archive.writestr(name, b'fixture')
            if extra is not None:
                archive.writestr(extra, b'fixture')
        digest = sha256(self.runtime.read_bytes()).hexdigest()
        self.hashes.write_text(f'{"0"*64}  unrelated.zip\n{digest} *{linux.RUNTIME}\n', encoding='utf8')
        return digest

    def test_invalid_checksums_leave_no_partial_install(self):
        digest = self.release()
        row = f'{digest}  {linux.RUNTIME}\n'
        for text in ['', row.replace('x64', 'arm64'), row.replace(digest, '0'*64), row + row]:
            with self.subTest(text=text):
                self.hashes.write_text(text)
                with self.assertRaisesRegex(ValueError, 'SHA-256'):
                    linux.package(self.app)
                self.assertFalse(self.dest.exists())
                self.assertEqual(set(self.root.iterdir()), {self.app, self.cache})
        self.hashes.write_text(row)
        linux.package(self.app)
        self.assertEqual((self.dest / 'kitewake').read_bytes(), ELF)

    def test_unsafe_runtime_entries(self):
        link = zipfile.ZipInfo('resources/alias')
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        for name in ['../escape', 'resources/../escape', '/absolute', 'C:/absolute', link]:
            with self.subTest(name=name):
                self.release(extra=name)
                with self.assertRaisesRegex(ValueError, 'Unexpected runtime entry'):
                    linux.package(self.app)
                self.assertFalse(self.dest.exists())
                self.assertEqual(set(self.root.iterdir()), {self.app, self.cache})

    def test_runtime_version_and_architecture(self):
        self.release(version='0.0.0')
        with self.assertRaisesRegex(ValueError, 'Incorrect Electron version'):
            linux.package(self.app)
        for header in [b'MZ', ELF[:10], ELF[:4] + b'\x01' + ELF[5:],
                       ELF[:5] + b'\x02' + ELF[6:], ELF[:18] + b'\xb7\x00' + ELF[20:]]:
            with self.subTest(header=header):
                self.release(header=header)
                with self.assertRaisesRegex(ValueError, 'x86-64'):
                    linux.package(self.app)
                self.assertFalse(self.dest.exists())

    def test_complete_package_passes_depot_check_and_preserves_modes(self):
        self.release()
        linux.package(self.app)
        self.assertFalse((self.dest / 'electron').exists())
        self.assertFalse((self.dest / 'resources/default_app.asar').exists())
        for path in self.app.rglob('*'):
            if path.is_file():
                installed = self.dest / 'resources/app' / path.relative_to(self.app)
                self.assertEqual(installed.read_bytes(), path.read_bytes())
        if os.name != 'nt':
            for name in ['kitewake', 'chrome-sandbox', 'chrome_crashpad_handler']:
                self.assertEqual(stat.S_IMODE((self.dest / name).stat().st_mode), 0o755)
        check = subprocess.run(['node', str(ROOT / 'tools/steam-depot.js'), '--platform', 'linux',
                                '--content', str(self.dest), '--check'], capture_output=True, timeout=20)
        self.assertEqual(check.returncode, 0, check.stderr)
        self.assertIn(b'local only', check.stdout)
        with self.assertRaises(FileExistsError):
            linux.package(self.app)
        linux.archive(self.app, False)
        with tarfile.open(self.root / 'Kitewake-Linux-x64.tar.gz') as archive:
            executables = {'Kitewake/kitewake', 'Kitewake/chrome-sandbox', 'Kitewake/chrome_crashpad_handler'}
            self.assertTrue(executables.issubset(archive.getnames()))
            self.assertIn('Kitewake/resources/app/game/index.html', archive.getnames())
            for entry in archive:
                self.assertEqual(entry.name.split('/')[0], 'Kitewake')
                self.assertEqual(entry.mode, 0o755 if entry.isdir() or entry.name in executables else 0o644)
                self.assertEqual((entry.uid, entry.gid, entry.mtime), (0, 0, 0))
                self.assertEqual((entry.uname, entry.gname), ('', ''))

    def test_preview_bootstrap_from_extracted_folder(self):
        self.release()
        linux.archive(self.app, True)
        location = self.root / 'extracted'
        with tarfile.open(self.root / 'Kitewake-Deck-Preview.tar.gz') as archive:
            self.assertEqual(archive.getmember('Kitewake-Deck/Prepare-Kitewake').mode, 0o755)
            self.assertEqual(archive.getmember('Kitewake-Deck/README.txt').mode, 0o644)
            self.assertTrue(all(name.startswith('Kitewake-Deck/app') or name in
                                ['Kitewake-Deck/README.txt', 'Kitewake-Deck/Prepare-Kitewake']
                                for name in archive.getnames()))
            archive.extractall(location, filter='data')
        deck = location / 'Kitewake-Deck'
        self.assertIn('python3 Prepare-Kitewake', (deck / 'README.txt').read_text(encoding='utf8'))
        runpy.run_path(str(deck / 'Prepare-Kitewake'), run_name='__main__')
        built = deck / 'linux-x64'
        self.assertEqual((built / 'kitewake').read_bytes(), ELF)
        self.assertEqual((built / 'resources/app/game/index.html').read_bytes(),
                         (self.game / 'index.html').read_bytes())
        self.assertFalse(self.dest.exists())


if __name__ == '__main__':
    unittest.main()
