import { EpochId } from '../data/types';
import { UserSettings } from '../state/worldState';

/**
 * Original procedural WebAudio engine.
 * Synthesizes period-appropriate harmonic motifs and environmental soundscapes
 * with zero external audio files or network dependencies.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private uiGain: GainNode | null = null;

  private activeOscillators: OscillatorNode[] = [];
  private activeNoiseNode: AudioNode | null = null;
  private motifTimer: number | null = null;
  private currentEpoch: EpochId = 'ainulindale';
  private unlocked = false;
  private settings: UserSettings;

  constructor(settings: UserSettings) {
    this.settings = settings;
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.unlocked = true;
      this.applySettings(this.settings);
      this.playEpochSoundscape(this.currentEpoch);
    } catch {
      // Browser blocked or unsupported AudioContext; stay silent safely.
    }
  }

  public applySettings(settings: UserSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambientGain || !this.uiGain) return;
    const now = this.ctx.currentTime;
    const migraineAtten = settings.migraineMode ? 0.45 : 1.0;
    const master = settings.muted ? 0 : settings.masterVolume * migraineAtten;
    this.masterGain.gain.setTargetAtTime(master, now, 0.08);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.08);
    this.ambientGain.gain.setTargetAtTime(settings.ambientVolume, now, 0.08);
    this.uiGain.gain.setTargetAtTime(settings.uiVolume, now, 0.08);
  }

  public playEpochSoundscape(epochId: EpochId): void {
    this.currentEpoch = epochId;
    if (!this.ctx || !this.musicGain || !this.ambientGain) return;
    this.stopCurrentLoop();

    // Deliberate silence / minimal resonance for darkened or ruined states
    const profile = this.getEpochProfile(epochId);
    if (profile.notes.length === 0) return;

    let step = 0;
    const triggerNote = () => {
      if (!this.ctx || !this.musicGain) return;
      if (this.ctx.state !== 'running') return;
      const freq = profile.notes[step % profile.notes.length];
      step++;
      this.spawnPadNote(freq, profile.wave, profile.duration, profile.gain);
    };

    triggerNote();
    this.motifTimer = window.setInterval(triggerNote, profile.intervalMs);

    if (profile.ambientNoise > 0) {
      this.spawnFilteredNoise(profile.ambientFilterFreq, profile.ambientNoise);
    }
  }

  public playUiClick(pitch = 520): void {
    if (!this.ctx || !this.uiGain || this.settings.muted || this.settings.uiVolume <= 0.01) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.15, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.uiGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private getEpochProfile(epochId: EpochId): {
    notes: number[];
    wave: OscillatorType;
    duration: number;
    intervalMs: number;
    gain: number;
    ambientNoise: number;
    ambientFilterFreq: number;
  } {
    switch (epochId) {
      case 'ainulindale':
        return { notes: [146.83, 220.0, 293.66, 329.63, 233.08], wave: 'sine', duration: 4.5, intervalMs: 2800, gain: 0.08, ambientNoise: 0, ambientFilterFreq: 300 };
      case 'trees_bloom':
        return { notes: [261.63, 329.63, 392.0, 493.88, 392.0], wave: 'sine', duration: 4.8, intervalMs: 3200, gain: 0.07, ambientNoise: 0.015, ambientFilterFreq: 420 };
      case 'trees_darkened':
        // Deliberate near-silence after the Unlight
        return { notes: [110.0], wave: 'sine', duration: 5.5, intervalMs: 6500, gain: 0.025, ambientNoise: 0.01, ambientFilterFreq: 180 };
      case 'beleriand_high':
        return { notes: [196.0, 293.66, 349.23, 293.66], wave: 'triangle', duration: 4.2, intervalMs: 3000, gain: 0.055, ambientNoise: 0.02, ambientFilterFreq: 380 };
      case 'beleriand_sunken':
      case 'numenor_downfall':
        return { notes: [130.81, 196.0, 155.56], wave: 'sine', duration: 5.2, intervalMs: 4200, gain: 0.05, ambientNoise: 0.045, ambientFilterFreq: 260 };
      case 'numenor_zenith':
        return { notes: [174.61, 261.63, 349.23, 440.0], wave: 'triangle', duration: 4.0, intervalMs: 2900, gain: 0.06, ambientNoise: 0.035, ambientFilterFreq: 340 };
      case 'third_age_peace':
        return { notes: [220.0, 261.63, 329.63, 293.66], wave: 'sine', duration: 4.5, intervalMs: 3400, gain: 0.05, ambientNoise: 0.02, ambientFilterFreq: 440 };
      case 'war_of_the_ring':
        return { notes: [110.0, 146.83, 164.81, 116.54], wave: 'triangle', duration: 4.0, intervalMs: 3200, gain: 0.055, ambientNoise: 0.03, ambientFilterFreq: 220 };
      case 'fourth_age_havens':
        return { notes: [293.66, 392.0, 440.0], wave: 'sine', duration: 5.5, intervalMs: 4400, gain: 0.045, ambientNoise: 0.03, ambientFilterFreq: 320 };
      default:
        return { notes: [164.81, 246.94, 293.66], wave: 'sine', duration: 4.5, intervalMs: 3600, gain: 0.05, ambientNoise: 0.02, ambientFilterFreq: 300 };
    }
  }

  private spawnPadNote(freq: number, wave: OscillatorType, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
    this.activeOscillators.push(osc);
    osc.onended = () => {
      this.activeOscillators = this.activeOscillators.filter((o) => o !== osc);
    };
  }

  private spawnFilteredNoise(cutoffHz: number, level: number): void {
    if (!this.ctx || !this.ambientGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;

    const gain = this.ctx.createGain();
    gain.gain.value = level;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    source.start();
    this.activeNoiseNode = source;
  }

  private stopCurrentLoop(): void {
    if (this.motifTimer !== null) {
      clearInterval(this.motifTimer);
      this.motifTimer = null;
    }
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.activeOscillators = [];
    if (this.activeNoiseNode) {
      try {
        (this.activeNoiseNode as AudioBufferSourceNode).stop();
        this.activeNoiseNode.disconnect();
      } catch {
        // ignore
      }
      this.activeNoiseNode = null;
    }
  }

  public dispose(): void {
    this.stopCurrentLoop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
