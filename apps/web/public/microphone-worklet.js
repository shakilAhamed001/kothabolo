// Runs beside the page, so that a busy page cannot make the sound stutter.
// Turns the microphone's sound into what Gemini expects: 16,000 whole numbers a second.
const RATE = 16000;
const CHUNK = RATE / 20; // Send 20 times a second.

class Microphone extends AudioWorkletProcessor {
  sum = 0;
  count = 0;
  phase = 0;
  filled = 0;
  chunk = new Int16Array(CHUNK);

  process([input]) {
    for (const sample of input[0] ?? []) {
      this.sum += sample;
      this.count += 1;
      this.phase += RATE;
      while (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        const average = this.count ? this.sum / this.count : sample;
        this.chunk[this.filled++] = Math.max(-1, Math.min(1, average)) * 32767;
        this.sum = this.count = 0;
        if (this.filled === CHUNK) {
          this.port.postMessage(this.chunk.buffer, [this.chunk.buffer]);
          this.chunk = new Int16Array(CHUNK);
          this.filled = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor("microphone", Microphone);
