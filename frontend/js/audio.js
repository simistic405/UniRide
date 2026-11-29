// frontend/js/audio.js
// Web Audio API Synthesizer for High-Priority SOS Emergency Siren & Notification Chimes

class EmergencyAudioSynth {
  constructor() {
    this.audioCtx = null;
    this.sirenOscillator = null;
    this.gainNode = null;
    this.isPlaying = false;
    this.sirenInterval = null;
  }

  initContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  // Play two-tone pulsing emergency alarm siren
  startSiren() {
    if (this.isPlaying) return;
    this.initContext();
    if (!this.audioCtx) return;

    this.isPlaying = true;
    this.gainNode = this.audioCtx.createGain();
    this.gainNode.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
    this.gainNode.connect(this.audioCtx.destination);

    this.sirenOscillator = this.audioCtx.createOscillator();
    this.sirenOscillator.type = 'sawtooth';
    this.sirenOscillator.frequency.setValueAtTime(800, this.audioCtx.currentTime);
    this.sirenOscillator.connect(this.gainNode);
    this.sirenOscillator.start();

    let high = true;
    this.sirenInterval = setInterval(() => {
      if (!this.isPlaying || !this.sirenOscillator || !this.audioCtx) return;
      const targetFreq = high ? 960 : 640;
      this.sirenOscillator.frequency.setTargetAtTime(targetFreq, this.audioCtx.currentTime, 0.08);
      high = !high;
    }, 450);
  }

  stopSiren() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.sirenInterval) {
      clearInterval(this.sirenInterval);
      this.sirenInterval = null;
    }
    if (this.sirenOscillator) {
      try {
        this.sirenOscillator.stop();
        this.sirenOscillator.disconnect();
      } catch (e) {}
      this.sirenOscillator = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch (e) {}
      this.gainNode = null;
    }
  }

  // Soft chime for standard in-app notifications
  playNotificationChime() {
    this.initContext();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, this.audioCtx.currentTime); // D5
    osc.frequency.setValueAtTime(880, this.audioCtx.currentTime + 0.1); // A5

    gain.gain.setValueAtTime(0.15, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.6);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.6);
  }
}

export const sound = new EmergencyAudioSynth();
