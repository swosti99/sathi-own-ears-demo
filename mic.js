// AudioWorkletProcessor emitting 100 ms mono Float32 chunks + peak level
class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunkLen = Math.max(160, Math.round(sampleRate / 10));
    this.buf = new Float32Array(this.chunkLen);
    this.idx = 0;
    this.peak = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      const av = v < 0 ? -v : v;
      if (av > this.peak) this.peak = av;
      this.buf[this.idx++] = v;
      if (this.idx === this.chunkLen) {
        this.port.postMessage({ samples: this.buf, peak: this.peak }, [this.buf.buffer]);
        this.buf = new Float32Array(this.chunkLen);
        this.idx = 0;
        this.peak = 0;
      }
    }
    return true;
  }
}
registerProcessor("mic-processor", MicProcessor);
