"""Collect the already rendered partner assets into a private, checked archive."""
from csv import DictReader
from hashlib import sha256
from pathlib import Path
import re
from tempfile import mkdtemp
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output'
ART = OUT / 'store-art'
ACH = OUT / 'steam-assets'
DOC = ROOT / 'docs/store'


def collect():
    files = {}
    for name in ('README.md', 'rights.md', 'listing.md'):
        files['review/' + name] = DOC / name
    files['review/preview.jpg'] = ART / 'preview.jpg'
    for folder, names in {
        'store': ['header.png', 'small.png', 'main.png', 'vertical.png', 'background.png'],
        'library': ['header.png', 'capsule.png', 'hero.png', 'logo.png'],
        'icons': ['shortcut.png', 'app.jpg'],
    }.items():
        for name in names:
            files[folder + '/' + name] = ART / folder / name
    shots = sorted((ART / 'screenshots').glob('*.png'))
    if len(shots) != 8:
        raise ValueError('Stage the eight approved shots with docs/store/stage-media.ps1 first.')
    for shot in shots:
        files['screenshots/' + shot.name] = shot
    master = OUT / 'Kitewake-Gameplay-Trailer.mp4'
    files['trailer/' + master.name] = master
    # This export can be prepared before an App ID exists. A later export
    # with partner IDs must never be mixed with these files.
    def csv(kind):
        name = 'kitewake-achievements-' + kind + '.csv'
        files['achievements/' + name] = ACH / name
        with (ACH / name).open(encoding='utf8', newline='') as source:
            return list(DictReader(source))
    definitions = csv('definitions')
    ids = {row['api_name'] for row in definitions}
    if (len(definitions) != 49 or len(ids) != 49 or
            sum(row['spoiler'] == 'true' for row in definitions) != 10):
        raise ValueError('Expected 49 distinct patches including ten secrets.')
    labels = csv('localization')
    expected = {(name, field) for name in ids for field in ('name', 'description')}
    if len(labels) != len(expected) or expected != {
            (row['api_name'], row['field']) for row in labels if row['english'].strip()}:
        raise ValueError('Check achievement localization.')
    for name in sorted(ids):
        if not re.fullmatch(r'[A-Za-z0-9_-]+', name):
            raise ValueError('Unexpected achievement ID.')
        for suffix in ('_ACHIEVED.png', '_UNACHIEVED.png'):
            path = ACH / (name + suffix)
            files['achievements/' + path.name] = path
    return files


if __name__ == '__main__':
    files = collect()
    dest = Path(mkdtemp(prefix='materials-', dir=OUT)) / 'Kitewake-Steam-Materials.zip'
    digests = []
    with ZipFile(dest, 'x') as archive:
        for name, file in files.items():
            data = file.read_bytes()
            if not data or file.is_symlink():
                raise ValueError('Missing or linked source ' + name)
            if name.startswith('achievements/') and name.endswith('.png'):
                if data[:8] != b'\x89PNG\r\n\x1a\n' or data[16:24] != (256).to_bytes(4, 'big') * 2:
                    raise ValueError('Invalid achievement icon ' + name)
            digests.append(sha256(data).hexdigest() + '  ' + name)
            archive.writestr(name, data, compress_type=ZIP_DEFLATED if name.endswith(('.md', '.csv')) else ZIP_STORED)
        archive.writestr('SHA256SUMS.txt', '\n'.join(digests) + '\n')
    with ZipFile(dest) as archive:
        if archive.testzip() is not None or len(archive.namelist()) != len(files) + 1:
            raise ValueError('Archive verification failed.')
    print('Verified', len(files), 'materials plus checksums in', dest)
