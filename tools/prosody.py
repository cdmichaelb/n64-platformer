"""Offline dialogue direction for the local Kokoro v1.0 int8 export."""
import re
import numpy as np
import onnx
import onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer
from onnx import helper, TensorProto

# Tensors in the version pinned in docs/audio.md. One duration tick spans
# 600 samples. The model predicts pitch at twice that resolution.
LENGTHS = '/encoder/Div_output_0'
DURATION = '/encoder/Gather_output_0'
PITCH = '/encoder/F0_proj/Conv_output_0'


class Studio:
    def __init__(self, path):
        model = onnx.load(path / 'kokoro-v1.0.int8.onnx')
        graph = model.graph
        # Expose the predictions and feed directed values to the next stage
        # of inference. Only this in-memory copy changes. Keep the original
        # decoder so it renders articulation and harmonics at the new pitch.
        wires = {DURATION: 'timing', PITCH: 'melody'}
        found = set()
        for node in graph.node:
            for i, name in enumerate(node.input):
                if name in wires:
                    node.input[i] = wires[name]
                    found.add(name)
        if found != set(wires):
            raise ValueError('Expected the Kokoro v1.0 int8 graph listed in docs/audio.md')
        tensor = helper.make_tensor_value_info
        graph.input.extend([tensor('timing', TensorProto.INT64, [None]),
                            tensor('melody', TensorProto.FLOAT, [1, 1, None])])
        graph.output.extend([tensor(LENGTHS, TensorProto.FLOAT, [1, None]),
                             tensor(PITCH, TensorProto.FLOAT, [1, 1, None])])
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 3
        def stage(name):
            # Keep just the ancestors of this output. Nothing on the decoder
            # path needs to run while predicting timing or intonation.
            wanted = {name}
            keep = []
            for node in reversed(graph.node):
                if any(out in wanted for out in node.output):
                    keep.append(node)
                    wanted.update(node.input)
            subgraph = helper.make_graph(keep[::-1], name,
                [x for x in graph.input if x.name in wanted],
                [x for x in graph.output if x.name == name],
                [x for x in graph.initializer if x.name in wanted])
            part = helper.make_model(subgraph, opset_imports=model.opset_import, ir_version=model.ir_version)
            session = ort.InferenceSession(part.SerializeToString(), opts, providers=['CPUExecutionProvider'])
            keys = [x.name for x in session.get_inputs()]
            return lambda args: session.run(None, {k: args[k] for k in keys})[0].ravel()

        self.lengths = stage(LENGTHS)
        self.contour = stage(PITCH)
        self.audio = stage('audio')
        self.tokenizer = Tokenizer()
        with np.load(path / 'voices-v1.0.bin') as v:
            self.voices = [.72*v['bm_george'] + .28*v['bm_daniel'],
                           .58*v['am_fenrir'] + .42*v['bm_fable']]

    def prepare(self, words, pip):
        phones = self.tokenizer.phonemize(words, 'en-us' if pip else 'en-gb')
        if 'used to' in words.lower():
            phones = phones.replace('jˈuːzd t', 'jˈuːs t')
        if words == 'Please use the other entrance.':
            phones = phones.replace('jˈuːs ', 'jˈuːz ')
        ids = self.tokenizer.tokenize(phones)
        inputs = dict(tokens=np.array([[0, *ids, 0]], 'int64'),
                      style=self.voices[pip][len(ids)-1], speed=np.ones(1, 'f'))
        lengths = self.lengths(inputs)
        return ' ' + phones + ' ', lengths, inputs

    def pitch(self, inputs, ticks):
        inputs['timing'] = np.maximum(1, np.rint(ticks)).astype('int64')
        return self.contour(inputs)

    def decode(self, inputs, pitch):
        inputs['melody'] = pitch.astype('f').reshape(1, 1, -1)
        return self.audio(inputs)

    def deliver(self, words, pip, reading):
        phones, lengths, inputs = self.prepare(words, pip)
        groups = list(re.finditer(r'[^ .,!?;:]+', phones))
        # Work in the unit of the exported duration predictor (25 ms).
        ticks = lengths / reading.rate
        stops = [i for i in range(1, groups[-1].start())
                 if phones[i] in '.?!' and phones[i+1] == ' ']
        if not stops and reading.beat:
            stops = [i for i in range(1, groups[-1].start()) if phones[i] == ',']
        if stops and reading.aside:
            # Quieter, slightly quicker continuation after a reveal.
            ticks[stops[0]+2:] *= .965

        def nucleus(word):
            start, end = word.span()
            # The phonemizer marks a stressed syllable before its vowel.
            return max(start, phones.find(chr(0x2C8), start, end))

        if reading.focus:
            word = groups[reading.focus-1 if reading.focus > 0 else reading.focus]
            accent = nucleus(word)
            ticks[accent:min(accent+3, word.end())] *= 1.18
        if reading.rise:
            start = nucleus(groups[-1])
            ticks[start:groups[-1].end()] += 1.75 / (groups[-1].end()-start)

        pitch = self.pitch(inputs, ticks)
        edges = np.r_[0, inputs['timing'].cumsum()*2]
        frame = np.arange(len(pitch))
        gain = np.ones(len(pitch))
        shift = np.zeros(len(pitch))
        if reading.focus:
            # Approach a stressed vowel from below, then relax after it.
            # Centre the gesture on the vowel, not the start of its consonant.
            centre = edges[accent] + 5
            x = frame - centre
            stress = np.exp(-.5*(x/6.5)**2)
            approach = np.exp(-.5*((x+10)/5)**2)
            shift += (3.3 if pip else 2.55)*stress - 1.2*approach
            gain += .15*stress
        # Give a cheer a second wind. Let a following deadpan phrase
        # return to the speaker's ordinary register after the break.
        for match in re.finditer('!', phones):
            i = match.start()
            if i and phones[i-1] == '?':
                continue
            last = next(g for g in reversed(groups) if g.end() <= i)
            centre = edges[nucleus(last)] + 6
            shape = np.exp(-.5*((frame-centre)/11)**2)
            shift += (3.5 if pip else 2.75) * shape
            gain += .10 * shape
        if stops and reading.aside:
            tail = np.interp(frame-edges[stops[0]+1], [-3, 4], [0, 1])
            shift -= 1.4 * tail
            gain *= 1-(1-reading.aside)*tail
        melody = pitch * 2**(shift/12)

        if reading.rise:
            # End the gesture on the last voiced sound, before trailing
            # consonants. Never turn a breath, sibilant or silence into a note.
            voiced = pitch > 65
            end = np.flatnonzero(voiced)[-1]
            # Fit the turn to the vowel. A short "stop?" should turn
            # quicker than "ocean?", without lifting the previous word.
            span = np.clip(end - edges[start] + 3, 13, 28)
            phase = (frame - end) / span
            amount = np.interp(phase, [-1.25, -.75, -.25, 0], [0, .52, .95, .90])
            curve = np.interp(phase, [-1, -.65, -.38, -.13, 0],
                              [123, .67*reading.rise, .91*reading.rise,
                               1.05*reading.rise, 1.02*reading.rise])
            melody[voiced] += (amount*(curve-melody))[voiced]
            gain *= np.interp(phase, [-1, -.35, 0, .25], [1, 1.48, 1.42, 1])

        audio = self.decode(inputs, melody)
        audio *= np.interp(np.arange(len(audio))/300, frame, gain).astype('f')
        # Extending the punctuation token itself can make a plosive ring or
        # introduce a phantom vowel. Add room in the quiet part of the break.
        if reading.beat:
            for i in reversed(stops):
                centre = edges[i+1]*300
                start, stop = max(0, centre-2400), min(len(audio), centre+2100)
                # Lowest energy 12 ms window nearest this punctuation mark.
                energy = np.cumsum(np.r_[0., audio[start:stop].astype(float)**2])
                level = np.sqrt(np.maximum(0, energy[288:]-energy[:-288])/288)
                distance = np.abs(np.arange(len(level))+144+start-centre)
                j = np.argmin(level + distance*1.e-6)
                if level[j] > .012:
                    continue   # Don't break a connected phrase mid-sound.
                cut = start+j+144
                audio[cut-144:cut] *= np.linspace(1, 0, 144)
                audio[cut:cut+144] *= np.linspace(0, 1, 144)
                audio = np.concatenate((audio[:cut], np.zeros(24*reading.beat, 'f'), audio[cut:]))
        return audio
