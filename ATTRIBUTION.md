# Sathi Own Ears v2 — Licenses & Attribution

This offline browser speech recognizer runs a streaming Zipformer2 transducer (`69.3M` exported parameters, `79 MB` INT8 ONNX, 320 ms causal chunks, unified 4,096-piece SentencePiece Unigram vocabulary, zero language selector) trained by Sathi on commercial-clean public speech corpora (`CC0-1.0`, `CC-BY-4.0`, and `CC-BY-3.0` source audio; zero ShareAlike datasets, zero Non-Commercial datasets, zero GPL code, zero OpenAI/Gemini labels).

## Software, Pretrained Weights & Teacher Distillation
- **k2-fsa / icefall** (training & ONNX export): **Apache-2.0** — https://github.com/k2-fsa/icefall
- **k2-fsa / sherpa-onnx v2.0.4** (WebAssembly streaming runtime): **Apache-2.0** — https://github.com/k2-fsa/sherpa-onnx
- **ONNX Runtime** (WASM SIMD backend): **MIT** — https://github.com/microsoft/onnxruntime
- **SentencePiece** (4,096-piece Unigram tokenizer with byte fallback): **Apache-2.0** — https://github.com/google/sentencepiece
- **Lhotse**: **Apache-2.0** — https://github.com/lhotse-speech/lhotse
- **Pretrained streaming encoder initialization**: `Zengwei/icefall-asr-librispeech-streaming-zipformer-2023-05-17` (`exp/pretrained.pt`, trained on LibriSpeech 960 h **CC-BY-4.0**) — **Apache-2.0** — https://huggingface.co/Zengwei/icefall-asr-librispeech-streaming-zipformer-2023-05-17
- **Teacher pseudo-labeling base model**: `nvidia/nemotron-3.5-asr-streaming-0.6b` — **OpenMDW-1.1** (unrestricted commercial use; zero restrictions on model outputs — https://openmdw.ai/license/1-1/). Fine-tuned cleanly by Sathi on CC0/CC-BY speech (`nemotron-sathi-v2`) and used solely to produce strictly filtered pseudo-labels for YODAS v3 audio.

## Speech Training Datasets (739.93 h total — 67.4% human, 27.1% teacher-filtered, 5.5% train-only splices)
1. **AI4Bharat IndicVoices (Nepali)** — **CC-BY-4.0** — https://huggingface.co/datasets/ai4bharat/IndicVoices
   - Used: `146.21 h` train (including natural Nepali-English code-switched speech), speaker-disjoint held-out dev/test splits. Converted to 16 kHz mono PCM/FLAC; inline English annotations normalized to native Latin tokens while preserving Nepali postpositions.
2. **Mozilla Common Voice 22.0 (`en`, `ja`, `hi`, `ne-NP`)** — **CC0-1.0** — https://commonvoice.mozilla.org/
   - Used: `321.98 h` train (`163.75 h` English, `140.73 h` Japanese, `16.36 h` Hindi, `1.14 h` Nepali), resampled to 16 kHz mono PCM/FLAC.
3. **Google FLEURS (`ne_np`, `en_us`, `hi_in`, `ja_jp`)** — **CC-BY-4.0** — https://huggingface.co/datasets/google/fleurs
   - Used: `30.63 h` train (`10.26 h` Nepali, `7.15 h` English, `7.05 h` Japanese, `6.17 h` Hindi; official test sentence IDs strictly excluded), official test splits held out for evaluation. Converted to 16 kHz mono PCM/FLAC.
4. **ESPnet YODAS v3 (`hi`, `ja`, `en`, `ne`)** — **CC-BY-3.0** (original YouTube audio license) / **CC-BY-4.0** (dataset card) — https://huggingface.co/datasets/espnet/yodas3
   - Used: `200.42 h` (`104.81 h` Hindi, `50.71 h` Japanese, `27.55 h` English, `17.35 h` Nepali) high-bandwidth (`>=16 kHz`) segments decoded from Opus/WebM to 16 kHz mono PCM/FLAC, cleanly re-labeled by Sathi's commercial teacher `nemotron-sathi-v2` and filtered for script consistency, speaking-rate bounds, repetition loops, and length alignment.
5. **Train-only code-switched splices**: `40.69 h` (`15,000` utterances across all 10 language pairs of `ne`/`en`/`hi`/`ja`) constructed exclusively from the above training splits (excluding all dev/test speakers).

## Bundled Demo Sample Clips (`samples/`)
All 5 sample clips are held-out public recordings (never seen during training), converted to 16 kHz mono 16-bit PCM WAV:
- `samples/ne_mixed.wav` — AI4Bharat IndicVoices (Nepali-English, held-out speaker), **CC-BY-4.0**, https://huggingface.co/datasets/ai4bharat/IndicVoices (resampled/encoded to 16 kHz mono PCM WAV).
- `samples/ne_pure.wav` — Google FLEURS `ne_np` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/en.wav` — Google FLEURS `en_us` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/hi.wav` — Google FLEURS `hi_in` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
- `samples/ja.wav` — Google FLEURS `ja_jp` test split, **CC-BY-4.0**, https://huggingface.co/datasets/google/fleurs (converted to 16 kHz mono PCM WAV).
