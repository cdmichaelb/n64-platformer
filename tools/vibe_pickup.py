"""Generate a raw VibeVoice pickup with the game's synthetic voice references."""
import argparse
import os
from pathlib import Path
import sys
import wave

import numpy as np

from voice_bank import ROOT, BANKS, RATE, cues, index_for

# Context is spoken too. Trim it from both sides before staging the final take.
READS = {
    "Gale": [
        (18, 1.20, "Oh, look at that!", "Well, here we go."),
        (7, 1.29, "Now listen to this.", "That should do it."),
        (25, 1.29, "Here we go!", "Off we go."),
    ],
    "Pip": [
        (7, 1.29, "Oh, wait.", "Well, here we go."),
        (18, 1.29, "Whoa, wait a minute!", "Hang on."),
        (25, 1.20, "Wait a minute.", "I mean, look at it!"),
    ],
}


def render(home, who, text, out, takes):
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HOME=str(home / "hf"))
    # The model's preprocessor configuration references Qwen/Qwen2.5-1.5B.
    os.chdir(home)
    sys.path.insert(0, str(home / "src"))
    import torch
    from vibevoice.modular.modeling_vibevoice_inference import VibeVoiceForConditionalGenerationInference
    from vibevoice.processor.vibevoice_processor import VibeVoiceProcessor

    with wave.open(str(ROOT / "tools" / "voice-references" / f"{who}.wav"), "rb") as ref:
        if ref.getparams()[:3] != (1, 2, RATE):
            raise ValueError("Unexpected voice reference format")
        voice = np.frombuffer(ref.readframes(ref.getnframes()), "<i2").astype("float32") / 32768

    proc = VibeVoiceProcessor.from_pretrained("model", local_files_only=True)
    model = VibeVoiceForConditionalGenerationInference.from_pretrained(
        "model", local_files_only=True, torch_dtype=torch.bfloat16,
        device_map="cuda", attn_implementation="sdpa").eval()
    model.set_ddpm_inference_steps(num_steps=10)
    out.mkdir(parents=True, exist_ok=True)
    with torch.inference_mode():
        for i, (seed, guidance, before, after) in enumerate(READS[who][:takes], 1):
            torch.manual_seed(seed)
            line = f"Speaker 1: {before} {text} {after}"
            inputs = proc(text=[line], voice_samples=[[voice]], padding=True,
                          return_tensors="pt", return_attention_mask=True)
            inputs = {k: v.to("cuda") if torch.is_tensor(v) else v for k, v in inputs.items()}
            result = model.generate(**inputs, tokenizer=proc.tokenizer,
                                    generation_config={"do_sample": False}, max_new_tokens=110,
                                    cfg_scale=guidance, verbose=False, show_progress_bar=False)
            audio = result.speech_outputs[0].flatten().float().cpu().numpy()
            if not np.isfinite(audio).all() or np.max(abs(audio)) < .015:
                raise ValueError(f"Empty or invalid take {i}")
            audio *= .86 / np.max(abs(audio))
            path = out / f"raw-{i}.wav"
            with wave.open(str(path), "wb") as wav:
                wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
                wav.writeframes(np.rint(audio * 32767).astype("<i2").tobytes())
            print(path, line)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cue", help="cue name from python tools/voice_bank.py")
    parser.add_argument("--home", type=Path, default=ROOT / ".voice-tools" / "vibe-test")
    parser.add_argument("--out", type=Path, default=ROOT / ".voice-tools" / "pickups")
    parser.add_argument("--reading", help="optional spoken spelling, e.g. for a place name")
    parser.add_argument("--takes", type=int, choices=(1, 2, 3), default=3)
    args = parser.parse_args()
    for name in BANKS:
        for key, who, clip, _ in cues(name, index_for(ROOT / "bank", name)):
            if key == args.cue:
                render(args.home.resolve(), who, args.reading or clip["text"],
                       args.out.resolve() / key, args.takes)
                return
    parser.error(f"Unknown cue {args.cue!r}")


if __name__ == "__main__":
    main()
