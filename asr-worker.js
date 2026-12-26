// Sathi Own Ears — Off-main-thread streaming WASM recognizer (sherpa-onnx)
"use strict";
importScripts("sherpa-onnx-asr.js");

const TAIL_SEC = 0.8;
let recognizer = null;
let session = null;

const CONFIG = {
  featConfig: { sampleRate: 16000, featureDim: 80 },
  modelConfig: {
    transducer: {
      encoder: "./encoder.onnx",
      decoder: "./decoder.onnx",
      joiner: "./joiner.onnx",
    },
    paraformer: { encoder: "", decoder: "" },
    zipformer2Ctc: { model: "" },
    nemoCtc: { model: "" },
    toneCtc: { model: "" },
    tokens: "./tokens.txt",
    numThreads: 1,
    provider: "cpu",
    debug: 0,
    modelType: "",
    modelingUnit: "",
    bpeVocab: "",
  },
  decodingMethod: "modified_beam_search",
  maxActivePaths: 4,
  enableEndpoint: 1,
  rule1MinTrailingSilence: 2.4,
  rule2MinTrailingSilence: 0.9,
  rule3MinUtteranceLength: 1e6,
  hotwordsFile: "",
  hotwordsScore: 1.5,
  ctcFstDecoderConfig: { graph: "", maxActive: 3000 },
  ruleFsts: "",
  ruleFars: "",
};

class StreamSession {
  constructor(id, rate) {
    this.id = id;
    this.rate = rate;
    this.stream = recognizer.createStream();
    this.fedSec = 0;
    this.computeMs = 0;
    this.tStart = performance.now();
    this.firstWordMs = null;
  }
  decode() {
    const t0 = performance.now();
    while (recognizer.isReady(this.stream)) {
      recognizer.decode(this.stream);
    }
    this.computeMs += performance.now() - t0;
  }
  partial() {
    const text = (recognizer.getResult(this.stream).text || "").trim();
    if (text && this.firstWordMs === null) {
      this.firstWordMs = Math.round(performance.now() - this.tStart);
    }
    return text;
  }
  closeSegment() {
    const text = this.partial();
    this.stream.free();
    this.stream = recognizer.createStream();
    return text;
  }
  feed(samples) {
    this.stream.acceptWaveform(this.rate, samples);
    this.fedSec += samples.length / this.rate;
    this.decode();
    return recognizer.isEndpoint(this.stream) ? this.closeSegment() : "";
  }
  finish() {
    this.stream.acceptWaveform(this.rate, new Float32Array(Math.round(TAIL_SEC * this.rate)));
    this.stream.inputFinished();
    this.decode();
    const text = this.closeSegment();
    this.free();
    return text;
  }
  free() {
    if (this.stream) {
      this.stream.free();
      this.stream = null;
    }
  }
}

self.onmessage = ({ data: m }) => {
  const id = m.id;
  try {
    if (m.cmd === "start") {
      if (session) session.free();
      session = new StreamSession(id, m.rate);
    } else if (!session || session.id !== id) {
      return;
    } else if (m.cmd === "audio") {
      const step = Math.max(1, Math.round(session.rate / 10));
      const done = [];
      for (let i = 0; i < m.samples.length; i += step) {
        const seg = session.feed(m.samples.subarray(i, i + step));
        if (seg) done.push(seg);
      }
      postMessage({
        ev: "partial",
        id,
        done,
        text: session.partial(),
        secs: session.fedSec,
        computeSec: session.computeMs / 1000,
        firstWordMs: session.firstWordMs,
      });
    } else if (m.cmd === "end") {
      const s = session;
      session = null;
      const tail = s.finish();
      postMessage({
        ev: "final",
        id,
        done: tail ? [tail] : [],
        secs: s.fedSec,
        computeSec: s.computeMs / 1000,
        firstWordMs: s.firstWordMs,
      });
    } else if (m.cmd === "cancel") {
      session.free();
      session = null;
    }
  } catch (e) {
    if (session) {
      try { session.free(); } catch (_) {}
      session = null;
    }
    postMessage({ ev: "error", id, message: String((e && e.message) || e) });
  }
};

var Module = {
  locateFile: (p) => p,
  print: () => {},
  printErr: (t) => console.warn(t),
  setStatus: (s) => {
    const m = /\((\d+(?:\.\d+)?)\/(\d+)\)/.exec(s || "");
    if (m) postMessage({ ev: "progress", loaded: +m[1], total: +m[2] });
  },
  onRuntimeInitialized: () => {
    try {
      recognizer = createOnlineRecognizer(Module, CONFIG);
      postMessage({ ev: "ready" });
    } catch (e) {
      postMessage({ ev: "error", message: String((e && e.message) || e) });
    }
  },
  onAbort: (what) => {
    postMessage({ ev: "error", message: `Speech engine stopped (${what})` });
  },
};

importScripts("sherpa-onnx-wasm-main-asr.js");
