# Sathi Own Ears v1 — Licenses & Attribution

This offline browser speech recognizer runs a streaming Zipformer2-small transducer (~31.25M parameters, 36.2 MB INT8 ONNX) trained by Sathi on commercial-clean public speech corpora (CC0-1.0 and CC-BY-4.0 only; zero ShareAlike datasets, zero GPL code, zero OpenAI/Gemini pseudo-labels).

## Software & Runtime Dependencies
- **k2-fsa / icefall** (training & ONNX export): Apache-2.0 — https://github.com/k2-fsa/icefall
- **k2-fsa / sherpa-onnx v2.0.4** (WebAssembly streaming runtime): Apache-2.0 — https://github.com/k2-fsa/sherpa-onnx
- **ONNX Runtime** (WASM SIMD backend): MIT — https://github.com/microsoft/onnxruntime
- **SentencePiece** (4,096-piece Unigram tokenizer with byte fallback): Apache-2.0 — https://github.com/google/sentencepiece
- **Lhotse**: Apache-2.0 — https://github.com/lhotse-speech/lhotse

## Speech Training Datasets (170.36 h total)
1. **AI4Bharat IndicVoices (Nepali)** — **CC-BY-4.0** — https://huggingface.co/datasets/ai4bharat/IndicVoices
   - Used: 40.00 h train (20.00 h natural Nepali-English + 20.00 h pure Nepali), speaker-disjoint held-out dev/test splits. Converted to 16 kHz mono PCM/FLAC; inline English annotations normalized to native Latin tokens while preserving Nepali postpositions.
2. **Google FLEURS (`ne_np`, `en_us`, `hi_in`, `ja_jp`)** — **CC-BY-4.0** — https://huggingface.co/datasets/google/fleurs
   - Used: 32.52 h train (test sentence IDs strictly excluded), official test splits held out for evaluation. Converted to 16 kHz mono PCM/FLAC.
3. **Mozilla Common Voice 22.0 (`ne-NP`, `hi`, `ja`, `en`)** — **CC0-1.0** — https://commonvoice.mozilla.org/
   - Used: 30.07 h train/dev subsets, resampled to 16 kHz mono PCM/FLAC.
4. **LibriSpeech `train-clean-100` (OpenSLR 12)** — **CC-BY-4.0** — https://www.openslr.org/12/
   - Used: 19.49 h train subset, 16 kHz mono FLAC, lowercased text.
5. **ESPnet YODAS v3 (`hi`, `ja`)** — **CC-BY-4.0** (source CC-BY-3.0 YouTube audio) — https://huggingface.co/datasets/espnet/yodas3
   - Used: 16.27 h Hindi + 19.58 h Japanese high-bandwidth (`>=16 kHz`) segments, decoded from Opus/WebM to 16 kHz mono PCM/FLAC.
6. **Train-only code-switched splices**: 12.43 h (4,500 utterances) constructed exclusively from the above CC0/CC-BY-4.0 training splits.

## Bundled Demo Sample Clips (`samples/`)
All 5 sample clips are held-out public recordings (never seen during training), converted to 16 kHz mono 16-bit PCM WAV:
- `samples/ne_mixed.wav` — AI4Bharat IndicVoices (Nepali-English, held-out speaker), **CC-BY-4.0**, https://huggingface.co/datasets/ai4bharat/IndicVoices (resampled/encoded to 16 kHz mono PCM WAV).
- `samples/ne_pure.wav` — Google FLEURS `ne_np` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/en.wav` — Google FLEURS `en_us` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/hi.wav` — Google FLEURS `hi_in` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/ja.wav` — Google FLEURS `ja_jp` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
