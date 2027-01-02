"""Check the locally rendered audio for every stage with python tests/test_bank.py."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import unittest
import wave

import numpy as np


BANK = Path(__file__).resolve().parents[1] / "bank"
LOOPS = {"surf", "breeze", "pennant", "drips", "crickets", "traffic", "relay", "wind", "skate", "glacier", "magma", "fumarole", "sandstorm"}
EVENTS = set("jump dash sail spring click open ring kite flag start return win splash gull bloom boing boost launch gate crash ski flake drift crack crumble melt vent thermal scarab whirlwind quicksand".split())
SURFACES = {f"{act}-{mat}" for act in ("step", "land") for mat in ("grass", "wood", "stone", "cap", "moss", "alloy", "grid", "snow", "ice", "basalt", "crust", "sand", "sandstone")}


class BankTests(unittest.TestCase):
    def check_loop(self, audio):
        # A natural splice can cross a nonzero value. Compare its slope with
        # ordinary frame-to-frame changes instead of requiring silent ends.
        slope = np.std(np.diff(audio, axis=0), axis=0)
        self.assertTrue(np.all(abs(audio[0] - audio[-1]) < 6 * slope))

    def test_effects(self):
        manifest = json.loads((BANK / "bay.json").read_text())
        self.assertEqual(manifest["rate"], 44100)
        clips = manifest["clips"]
        required = EVENTS | SURFACES | LOOPS | {"ir-bay", "ir-cave"}
        self.assertEqual(required - clips.keys(), set(), "Missing clips")
        pcm = np.fromfile(BANK / "bay.pcm", "<i2")
        cursor = 0
        decay = {}
        for name, rows in clips.items():
            room = name.startswith("ir-")
            self.assertGreaterEqual(len(rows), 1 if room else 2, name)
            takes = []
            for offset, frames, channels in rows:
                self.assertEqual(offset, cursor, name)
                self.assertEqual(channels, 2 if room else 1, name)
                self.assertGreater(frames, 0, name)
                cursor += frames * channels
                x = pcm[offset:cursor].reshape(frames, channels).astype(float) / 32768
                with self.subTest(clip=name, offset=offset):
                    self.assertLess(np.max(abs(x)), .99)
                    self.assertGreater(np.min(np.mean(x*x, axis=0)), 1e-6 if room else 1e-4)
                    self.assertLess(np.max(abs(x.mean(axis=0))), .005)
                    if name in LOOPS:
                        self.check_loop(x)
                    else:
                        self.assertLess(np.max(abs(x[[0, -1]])), .001)
                        self.assertLess(np.max(abs(x[-441:])), .03)
                    if room:
                        self.assertLess(abs(np.corrcoef(x.T)[0, 1]), .9)
                        decay[name] = np.sum(x[8820:]**2) / np.sum(x**2)
                    else:
                        takes.append(x[:, 0])
            if takes:
                # Catch gain-only copies as well as byte-identical takes.
                n = min(map(len, takes))
                corr = np.corrcoef([a[:n] for a in takes])
                self.assertLess(np.max(abs(corr - np.eye(len(takes)))), .999, name)
        self.assertEqual(cursor * 2, (BANK / "bay.pcm").stat().st_size)
        self.assertGreater(decay["ir-cave"], decay["ir-bay"])

    def test_dispatch(self):
        self.check_speech("dispatch")

    def test_voyage(self):
        self.check_speech("voyage")

    def test_voice_coverage(self):
        # Count every alternate reply, retort, radio story and ending turn.
        # A repeated line may reuse a take, but a different line must never
        # get the same samples, even when packed at a different offset.
        expected = {
            "dispatch": {"Gale": 694, "Pip": 344},
            "voyage": {"Gale": 264, "Pip": 132},
            "secrets": {"Gale": 76, "Pip": 14},
        }

        def turns(node):
            if isinstance(node, dict):
                if "offset" in node:
                    yield node
                for child in node.values():
                    yield from turns(child)
            elif isinstance(node, list):
                for child in node:
                    yield from turns(child)

        recordings = {}
        for name, counts in expected.items():
            cast = Counter()
            manifest = json.loads((BANK / f"{name}.json").read_text(encoding="utf-8"))
            pcm = np.fromfile(BANK / f"{name}.pcm", "<i2")
            for line in turns(manifest):
                speaker = line.get("speaker", "Pip" if "comebacks" in line else "Gale")
                cast[speaker] += 1
                start = line["offset"]
                digest = sha256(pcm[start:start+line["frames"]]).digest()
                role = (speaker, line["text"])
                self.assertEqual(recordings.setdefault(digest, role), role, name)
            self.assertEqual(cast, counts, name)

    def test_victory(self):
        with wave.open(str(BANK / "victory.wav")) as audio:
            self.assertEqual((audio.getnchannels(), audio.getsampwidth(), audio.getframerate()), (2, 2, 32000))
            # Playback seeks directly to the island's 3.8-second slot.
            pcm = np.frombuffer(audio.readframes(audio.getnframes()), "<i2")
        tracks = pcm.reshape(16, 121600, 2).astype(float) / 32768
        self.assertLess(np.max(abs(tracks)), .9)
        self.assertTrue(np.all(tracks[:, [0, -1]] == 0))
        energy = np.sqrt(np.mean(tracks[:, :32000]**2, axis=(1, 2)))
        self.assertTrue(np.all((energy > .04) & (energy < .21)))
        correlation = np.corrcoef(tracks.mean(axis=2))
        self.assertLess(np.max(abs(correlation - np.eye(16))), .8)

    def check_voice_take(self, line, pcm, cursor, rate, max_seconds):
        self.assertEqual(line["offset"], cursor)
        end = cursor + line["frames"]
        x = pcm[cursor:end].astype(float) / 32768
        self.assertTrue(.45 < len(x)/rate < max_seconds)
        self.assertLess(np.max(abs(x)), .91)
        self.assertTrue(.07 < np.sqrt(np.mean(x*x)) < .16)
        self.assertEqual(x[0], 0)
        self.assertEqual(x[-1], 0)
        return end

    def test_secret_radio(self):
        meta = json.loads((BANK / "secrets.json").read_text())
        self.assertEqual(meta["rate"], 24000)
        self.assertEqual(set(meta["clips"]), {"brass", "ferry", "snow", "pocket", "wish", "slice"})
        pcm = np.fromfile(BANK / "secrets.pcm", "<i2")
        cursor = 0
        for story, turns in meta["clips"].items():
            self.assertEqual([line["speaker"] for line in turns], ["Gale", "Pip", "Gale"], story)
            for line in turns:
                with self.subTest(story=story, line=line["text"]):
                    self.assertTrue(line["text"].strip())
                    cursor = self.check_voice_take(line, pcm, cursor, meta["rate"], 5)
        self.assertEqual(set(meta["reactions"]), {"meant", "occupational", "nap"})
        for patch, turns in meta["reactions"].items():
            self.assertEqual([line["speaker"] for line in turns], ["Gale", "Pip"], patch)
            for line in turns:
                cursor = self.check_voice_take(line, pcm, cursor, meta["rate"], 5)
        for play, calls in meta["commentary"].items():
            self.assertGreaterEqual(len(calls), 2, play)
            for line in calls:
                with self.subTest(play=play, line=line["text"]):
                    self.assertTrue(line["text"].strip())
                    cursor = self.check_voice_take(line, pcm, cursor, meta["rate"], 2.5)
        self.assertEqual(set(meta["ending"]), {"home", "festival"})
        for scene, turns in meta["ending"].items():
            speakers = ["Gale", "Pip"]*3 + ["Gale"] if scene == "home" else ["Pip", "Gale"]*2
            self.assertEqual([turn["speaker"] for turn in turns], speakers)
            for turn in turns:
                self.assertTrue(turn["text"].strip())
                cursor = self.check_voice_take(turn, pcm, cursor, meta["rate"], 5)
        self.assertEqual(cursor, len(pcm))

    def check_speech(self, name):
        meta = json.loads((BANK / (name+".json")).read_text())
        self.assertEqual(meta["rate"], 24000)
        pcm = np.fromfile(BANK / (name+".pcm"), "<i2")
        cursor, texts = 0, set()
        for cue, lines in meta["clips"].items():
            self.assertGreaterEqual(len(lines), 2, cue)
            turns = []
            for call in lines:
                self.assertTrue(call["replies"], call["text"])
                turns.append(call)
                for reply in call["replies"]:
                    self.assertTrue(reply["comebacks"], reply["text"])
                    turns.append(reply)
                    for closing in reply["comebacks"]:
                        self.assertEqual(set(closing), {"text", "frames", "offset"})
                        self.assertLessEqual(len(closing["text"]), 40)
                        self.assertLess(closing["frames"]/meta["rate"], 3.0)
                        turns.append(closing)
            for line in turns:
                pip = "comebacks" in line
                text = line["text"]
                with self.subTest(cue=cue, line=text):
                    self.assertTrue(0 < len(text) <= (40 if pip else 58))
                    self.assertNotIn(text, texts)
                    texts.add(text)
                    cursor = self.check_voice_take(line, pcm, cursor, meta["rate"], 3.1 if pip else 4.2)
        self.assertEqual(cursor, len(pcm))

    def final_pitch_ratio(self, y, rate):
        # Walk back from the last voiced sound, ignoring pauses and
        # unvoiced consonants such as the 'p' at the end of "stop".
        voiced = []
        for i in range(len(y)-1200, 0, -240):
            frame = y[i:i+1200] * np.hanning(1200)
            corr = np.correlate(frame, frame, mode="full")[1199:]
            lag = np.argmax(corr[80:320])+80
            if corr[0] > .12 and corr[lag] > .48*corr[0]:
                voiced.append(rate/lag)
            if len(voiced) == 20:
                break
        self.assertEqual(len(voiced), 20)
        return np.median(voiced[:6]) / np.median(voiced[-6:])

    def test_dialogue_delivery(self):
        # Measure the final audio, including post-processing. In the bet
        # exchange the radio goes quiet before the confession, and Pip's
        # last voiced syllable rises when he hears it.
        meta = json.loads((BANK / "dispatch.json").read_text())
        pcm = np.fromfile(BANK / "dispatch.pcm", "<i2").astype(float) / 32768
        def samples(clip):
            i = clip["offset"]
            return pcm[i:i+clip["frames"]]

        call = next(t for t in meta["clips"]["chain"] if "fiver" in t["text"])
        x = samples(call)
        energy = np.mean(x[:len(x)//120*120].reshape(-1, 120)**2, axis=1)
        gap = np.max(np.diff(np.flatnonzero(energy > .008**2))-1)*.005
        self.assertTrue(.26 < gap < .5, gap)
        self.assertGreater(self.final_pitch_ratio(samples(call["replies"][0]), meta["rate"]), 1.18)

    def test_question_and_deadpan_answer(self):
        meta = json.loads((BANK / "voyage.json").read_text())
        pcm = np.fromfile(BANK / "voyage.pcm", "<i2").astype(float) / 32768

        def turn(line):
            start = line["offset"]
            return self.final_pitch_ratio(pcm[start:start+line["frames"]], meta["rate"])

        # Pip's alarm turns up. Gale's "Just my heart." falls away.
        reply = next(reply for call in meta["clips"]["clockFall"] for reply in call["replies"]
                     if reply["text"] == "Did the clock stop?")
        self.assertGreater(turn(reply), 1.18)
        self.assertLess(turn(reply["comebacks"][0]), .95)

    def check_music(self, theme, layer):
        mix = np.zeros((60 * 32000, 2))
        for name, target in ((theme, -17), (layer, -22)):
            with wave.open(str(BANK / f"{name}.wav"), "rb") as src:
                self.assertEqual(src.getparams()[:4], (2, 2, 32000, len(mix)))
                x = np.frombuffer(src.readframes(len(mix)), "<i2").reshape(mix.shape) / 32768
            self.check_loop(x)
            self.assertAlmostEqual(10*np.log10(np.mean(x*x)), target, delta=2)
            self.assertLess(abs(np.corrcoef(x.T)[0, 1]), .99)
            self.assertLess(np.max(abs(x)), .99)
            mix += x
        self.assertLess(np.max(abs(mix)), 1, "No headroom with both stems at unity")
        self.check_loop(mix)

    def test_picnic_music(self):
        self.check_music("picnic", "scurry")

    def test_dragon_music(self):
        self.check_music("dragon", "crown")

    def test_clock_music(self):
        self.check_music("clock", "chime")

    def test_reef_music(self):
        self.check_music("reef", "current")

    def test_lantern_music(self):
        self.check_music("lantern", "festival")

    def test_ridge_music(self):
        self.check_music("ridge", "sails")

    def test_orbit_music(self):
        self.check_music("orbit", "nova")

    def test_haunt_music(self):
        self.check_music("haunt", "wisp")

    def test_cake_music(self):
        self.check_music("cake", "sprinkles")

    def test_jungle_music(self):
        self.check_music("jungle", "cascade")

    def test_desert_music(self):
        self.check_music("desert", "sirocco")

    def test_cinder_music(self):
        self.check_music("cinder", "eruption")

    def test_frost_music(self):
        self.check_music("frost", "flurry")

    def test_neon_music(self):
        self.check_music("neon", "turbo")

    def test_bay_music(self):
        self.check_music("score", "lift")

    def test_hollow_music(self):
        self.check_music("hollow", "bloom")


if __name__ == "__main__":
    unittest.main()
