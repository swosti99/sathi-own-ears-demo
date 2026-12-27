"use strict";

const $ = (id) => document.getElementById(id);
const offlineBadge = $("offlineBadge");
const modelBadge = $("modelBadge");
const progressWrap = $("progressWrap");
const progressBar = $("progressBar");
const progressText = $("progressText");
const micBtn = $("micBtn");
const micLabel = $("micLabel");
const meterBar = $("meterBar");
const statsEl = $("stats");
const transcriptEl = $("transcript");
const sampleListEl = $("sampleList");
const fileInput = $("fileInput");

let worker = null;
let ready = false;
let recording = false;
let jobId = 0;
let doneSentences = [];
let livePartial = "";

let audioCtx = null;
let micStream = null;
let micNode = null;
let micSource = null;

function setBadge(el, text, cls) {
  el.textContent = text;
  el.className = `badge ${cls}`;
}

function renderTranscript() {
  if (!doneSentences.length && !livePartial) {
    transcriptEl.innerHTML =
      '<span class="placeholder">Tap the microphone and speak in Nepali, English, Hindi, Japanese, or mix them in one sentence…</span>';
    return;
  }
  transcriptEl.innerHTML = "";
  if (doneSentences.length) {
    const s = document.createElement("span");
    s.className = "done";
    s.textContent = doneSentences.join("\n") + (livePartial ? "\n" : "");
    transcriptEl.appendChild(s);
  }
  if (livePartial) {
    const s = document.createElement("span");
    s.className = "live";
    s.textContent = livePartial;
    transcriptEl.appendChild(s);
  }
  transcriptEl.scrollTop = transcriptEl.scrollHeight;
}

async function verifyOfflineCache() {
  try {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
    const cache = await caches.open("sathi-own-ears-v2");
    const required = [
      "./index.html",
      "./ATTRIBUTION.md",
      "./app.js",
      "./asr-worker.js",
      "./sherpa-onnx-asr.js",
      "./sherpa-onnx-wasm-main-asr.js",
      "./sherpa-onnx-wasm-main-asr.wasm",
      "./sherpa-onnx-wasm-main-asr.data",
      "./samples/clips.json",
      "./samples/ne_mixed.wav",
      "./samples/ne_pure.wav",
      "./samples/en.wav",
      "./samples/hi.wav",
      "./samples/ja.wav",
    ];
    for (const url of required) {
      const hit = await cache.match(url, { ignoreSearch: true });
      if (!hit) return false;
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function setupOfflineCache() {
  if (!("serviceWorker" in navigator) || !("caches" in window)) {
    setBadge(offlineBadge, "Online only", "badge-wait");
    return;
  }
  const updateBadge = async () => {
    const ok = await verifyOfflineCache();
    if (ok) {
      setBadge(offlineBadge, "Ready offline", "badge-ok");
    } else {
      setBadge(offlineBadge, "Caching…", "badge-wait");
    }
  };
  try {
    const reg = await navigator.serviceWorker.register("./sw.js");
    if (reg.installing) {
      reg.installing.addEventListener("statechange", () => { updateBadge(); });
    }
    navigator.serviceWorker.addEventListener("controllerchange", () => { updateBadge(); });
    await navigator.serviceWorker.ready;
    await updateBadge();
  } catch (err) {
    console.warn("SW error:", err);
    setBadge(offlineBadge, "Offline cache failed", "badge-err");
  }
}

function startWorker() {
  worker = new Worker("./asr-worker.js");
  worker.onmessage = ({ data: m }) => {
    if (m.ev === "progress") {
      const pct = m.total > 0 ? Math.min(100, Math.round((100 * m.loaded) / m.total)) : 0;
      const mbLoaded = (m.loaded / 1048576).toFixed(1);
      const mbTotal = (m.total / 1048576).toFixed(1);
      progressBar.style.width = `${pct}%`;
      progressText.textContent = `Downloading model (${mbLoaded} / ${mbTotal} MB · ${pct}%)`;
      setBadge(modelBadge, `${pct}%`, "badge-wait");
    } else if (m.ev === "ready") {
      ready = true;
      progressWrap.classList.add("hidden");
      setBadge(modelBadge, "Model ready", "badge-ok");
      micBtn.disabled = false;
      micLabel.textContent = "Tap to Speak";
      statsEl.textContent = "Ready. Audio stays strictly on this device.";
    } else if (m.ev === "partial") {
      if (m.id !== jobId) return;
      if (m.done && m.done.length) doneSentences.push(...m.done);
      livePartial = m.text || "";
      renderTranscript();
      const rtf = m.secs > 0.2 ? (m.computeSec / m.secs).toFixed(2) : "—";
      const ttfw = m.firstWordMs !== null ? ` · first word ${m.firstWordMs} ms` : "";
      statsEl.textContent = `Live: ${m.secs.toFixed(1)}s audio · ${rtf}× RTF${ttfw}`;
    } else if (m.ev === "final") {
      if (m.id !== jobId) return;
      if (m.done && m.done.length) doneSentences.push(...m.done);
      livePartial = "";
      renderTranscript();
      const rtf = m.secs > 0.05 ? (m.computeSec / m.secs).toFixed(2) : "—";
      statsEl.textContent = `Done: ${m.secs.toFixed(1)}s audio decoded in ${m.computeSec.toFixed(2)}s (${rtf}× RTF, offline)`;
    } else if (m.ev === "error") {
      setBadge(modelBadge, "Error", "badge-err");
      progressText.textContent = `Error: ${m.message}`;
      statsEl.textContent = `Error: ${m.message}`;
    }
  };
}

async function startMic() {
  if (!ready || recording) return;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextCtor();
    await audioCtx.resume();

    jobId += 1;
    const currentId = jobId;
    worker.postMessage({ cmd: "start", id: currentId, rate: audioCtx.sampleRate });

    micSource = audioCtx.createMediaStreamSource(micStream);
    if (audioCtx.audioWorklet) {
      await audioCtx.audioWorklet.addModule("./mic.js");
      micNode = new AudioWorkletNode(audioCtx, "mic-processor");
      micNode.port.onmessage = ({ data }) => {
        if (!recording || currentId !== jobId) return;
        const pct = Math.min(100, Math.round(data.peak * 220));
        meterBar.style.width = `${pct}%`;
        worker.postMessage({ cmd: "audio", id: currentId, samples: data.samples }, [data.samples.buffer]);
      };
      micSource.connect(micNode);
    } else {
      // Fallback for older mobile browsers without AudioWorklet
      const proc = audioCtx.createScriptProcessor(4096, 1, 1);
      proc.onaudioprocess = (ev) => {
        if (!recording || currentId !== jobId) return;
        const ch = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(ch.length);
        let pk = 0;
        for (let i = 0; i < ch.length; i++) {
          copy[i] = ch[i];
          const a = ch[i] < 0 ? -ch[i] : ch[i];
          if (a > pk) pk = a;
        }
        meterBar.style.width = `${Math.min(100, Math.round(pk * 220))}%`;
        worker.postMessage({ cmd: "audio", id: currentId, samples: copy }, [copy.buffer]);
      };
      micSource.connect(proc);
      proc.connect(audioCtx.destination);
      micNode = proc;
    }

    recording = true;
    micBtn.classList.add("recording");
    micLabel.textContent = "Listening… Tap to Stop";
    statsEl.textContent = `Listening (${audioCtx.sampleRate} Hz, on-device)…`;
  } catch (err) {
    statsEl.textContent = `Mic blocked: ${err.message || err}`;
  }
}

function stopMic() {
  if (!recording) return;
  recording = false;
  micBtn.classList.remove("recording");
  micLabel.textContent = "Tap to Speak";
  meterBar.style.width = "0%";
  if (micNode) { try { micNode.disconnect(); } catch (_) {} micNode = null; }
  if (micSource) { try { micSource.disconnect(); } catch (_) {} micSource = null; }
  if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
  if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
  worker.postMessage({ cmd: "end", id: jobId });
}

async function decodeAudioBuffer(buf) {
  if (!ready) return;
  if (recording) stopMic();
  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioContextCtor();
  const decoded = await ctx.decodeAudioData(buf);
  const samples = new Float32Array(decoded.getChannelData(0));
  const rate = decoded.sampleRate;
  await ctx.close();

  jobId += 1;
  const currentId = jobId;
  worker.postMessage({ cmd: "start", id: currentId, rate });
  const step = Math.round(rate * 0.2);
  for (let i = 0; i < samples.length; i += step) {
    const slice = samples.slice(i, i + step);
    worker.postMessage({ cmd: "audio", id: currentId, samples: slice }, [slice.buffer]);
  }
  worker.postMessage({ cmd: "end", id: currentId });
}

async function loadSamples() {
  try {
    const resp = await fetch("./samples/clips.json");
    if (!resp.ok) return;
    const clips = await resp.json();
    sampleListEl.innerHTML = "";
    for (const c of clips) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-btn";
      btn.innerHTML = `<strong>${c.label}</strong><small>${c.secs}s · ${c.source}</small>`;
      btn.onclick = async () => {
        statsEl.textContent = `Streaming sample: ${c.label}…`;
        const r = await fetch(`./samples/${c.file}`);
        const buf = await r.arrayBuffer();
        await decodeAudioBuffer(buf);
      };
      sampleListEl.appendChild(btn);
    }
  } catch (_) {}
}

micBtn.addEventListener("click", () => (recording ? stopMic() : startMic()));
$("copyBtn").addEventListener("click", async () => {
  const txt = [...doneSentences, livePartial].filter(Boolean).join("\n");
  if (!txt) return;
  try { await navigator.clipboard.writeText(txt); statsEl.textContent = "Copied to clipboard."; } catch (_) {}
});
$("clearBtn").addEventListener("click", () => {
  doneSentences = [];
  livePartial = "";
  renderTranscript();
});
fileInput.addEventListener("change", async (ev) => {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  statsEl.textContent = `Decoding ${f.name} offline…`;
  await decodeAudioBuffer(await f.arrayBuffer());
  fileInput.value = "";
});

setupOfflineCache();
startWorker();
loadSamples();
