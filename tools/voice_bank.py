"""List dialogue cues or stage new 24 kHz takes, preserving all untouched lines."""
import argparse
import json
from pathlib import Path
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
BANKS = ("dispatch", "voyage", "secrets")
RATE = 24000


def cues(name, index):
    """Use script positions instead of PCM offsets, which change after each edit."""
    for section, groups in index.items():
        if section == "rate":
            continue
        for group, lines in groups.items():
            for i, line in enumerate(lines):
                key = f"{name}/{section}-{group}-{i}"
                if name == "secrets":
                    yield key, line.get("speaker", "Gale"), line, 2.5 if section == "commentary" else 5
                    continue
                yield key, "Gale", line, 4.2
                for j, reply in enumerate(line["replies"]):
                    yield f"{key}-{j}", "Pip", reply, 3.1
                    for k, closing in enumerate(reply["comebacks"]):
                        yield f"{key}-{j}-{k}", "Gale", closing, 3


def index_for(source, name):
    data = json.loads((source / f"{name}.json").read_text(encoding="utf-8"))
    if data["rate"] != RATE:
        raise ValueError(f"Unexpected rate for {name}")
    return data


def load_take(path, limit):
    with wave.open(str(path), "rb") as audio:
        if audio.getparams()[:3] != (1, 2, RATE):
            raise ValueError(f"{path} must be 24 kHz mono PCM16")
        frames = audio.getnframes()
        raw = audio.readframes(frames)
    if len(raw) != frames * 2 or not .45 < frames / RATE < limit:
        raise ValueError(f"{path} needs a complete take between 0.45 and {limit} seconds")
    x = np.frombuffer(raw, dtype="<i2").astype(float) / 32768
    if x[0] or x[-1] or np.max(abs(x)) >= .91 or not .07 < np.sqrt(np.mean(x*x)) < .16:
        raise ValueError(f"Check fades, peak and RMS on {path}")
    return raw


def stage(source, out, takes):
    if out.resolve() in (source.resolve(), (ROOT / "bank").resolve()):
        raise ValueError("Select a separate staging directory")
    remaining = dict(takes)
    if not remaining:
        raise ValueError("No replacement takes")
    prepared = {}
    for name in BANKS:
        index = index_for(source, name)
        new_pcm = bytearray()
        with (source / f"{name}.pcm").open("rb") as old:
            for key, _, clip, limit in cues(name, index):
                if old.tell() != clip["offset"] * 2:
                    raise ValueError(f"Non-contiguous source at {key}")
                raw = old.read(clip["frames"] * 2)
                if len(raw) != clip["frames"] * 2:
                    raise ValueError(f"Source truncated at {key}")
                if key in remaining:
                    raw = load_take(remaining.pop(key), limit)
                clip.update(offset=len(new_pcm)//2, frames=len(raw)//2)
                new_pcm.extend(raw)
            if old.read(1):
                raise ValueError(f"Unindexed audio in {name}")
        prepared[name] = (index, new_pcm)
    if remaining:
        raise ValueError(f"Unknown cues: {sorted(remaining)}")
    out.mkdir(parents=True, exist_ok=True)
    for name, (index, pcm) in prepared.items():
        (out / f"{name}.pcm").write_bytes(pcm)
        (out / f"{name}.json").write_text(json.dumps(index, indent=2) + "\n",
                                           encoding="utf-8", newline="\n")
    print(f"Staged {len(takes)} replacements in {out}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "bank")
    parser.add_argument("--takes", type=Path, help="folder with WAV files named by cue")
    parser.add_argument("--out", type=Path, default=ROOT / ".voice-tools" / "staged")
    args = parser.parse_args()
    if args.takes:
        stage(args.source, args.out, {
            p.relative_to(args.takes).with_suffix("").as_posix(): p
            for p in args.takes.rglob("*.wav")
        })
    else:
        for name in BANKS:
            for key, who, clip, _ in cues(name, index_for(args.source, name)):
                print(f"{key}\t{who}\t{clip['text']}")


if __name__ == "__main__":
    main()
